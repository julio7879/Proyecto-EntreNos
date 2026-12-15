// Identidad anónima: registro (RF-01, RF-02, RF-03) y sesión (RF-05).
import { randomUUID } from "node:crypto";
import { hash, verify } from "@node-rs/argon2";
import { eq } from "drizzle-orm";
import { Router, type CookieOptions, type Response } from "express";
import type { Contexto } from "../../contexto.ts";
import { perfilesPsicologo, sesiones, usuarios } from "../../db/esquema.ts";
import { ErrorApi } from "../../errores.ts";
import { EsquemaEliminarCuenta, EsquemaRecuperacion, EsquemaRegistro, EsquemaSesion, type Yo } from "../../compartido/esquemas.ts";
import { eliminarCuenta } from "./eliminar.ts";
import { exigirSesion, usuarioDe } from "../../middleware/sesion.ts";
import { HORA, mensajeIntentos, mensajeRegistros } from "../../middleware/limites.ts";
import { forosModeradosDe } from "../comunidad/permisos.ts";
import { lineasAyuda } from "../crisis/lineas.ts";
import { claveAlias, problemaDeAlias, sugerirAlias } from "./alias.ts";
import { generarFrase, normalizarFrase } from "./frase.ts";
import { cerrarSesion, crearSesion, NOMBRE_COOKIE } from "./sesiones.ts";

// Huella de relleno para que «alias inexistente» tarde lo mismo que «contraseña incorrecta» (RT-11).
const HUELLA_RELLENO = hash("relleno-para-igualar-tiempos");

function esErrorUnico(e: unknown): boolean {
  const err = e as { code?: string; message?: string; cause?: { code?: string; message?: string } } | null;
  const texto = `${err?.code ?? ""} ${err?.cause?.code ?? ""} ${err?.message ?? ""} ${err?.cause?.message ?? ""}`;
  return texto.includes("SQLITE_CONSTRAINT") || texto.includes("UNIQUE constraint failed");
}

export function rutasIdentidad(ctx: Contexto) {
  const r = Router();
  const limitador = ctx.limitador!;
  const { limites } = ctx.parametros;
  const CUARTO_DE_HORA = 15 * 60 * 1000;
  const origen = (ip: string | undefined) => `origen:${ip ?? "desconocido"}`;

  /** Estado de verificación del psicólogo y, si fue rechazado, el motivo que dejó el admin (D-96). */
  const estadoPsicologoDe = async (id: string): Promise<Pick<Yo, "estadoPsicologo" | "motivoRechazo">> => {
    const p = await ctx.bd
      .select({ estado: perfilesPsicologo.estado, motivo: perfilesPsicologo.motivoEstado })
      .from(perfilesPsicologo)
      .where(eq(perfilesPsicologo.usuarioId, id))
      .get();
    return { estadoPsicologo: p?.estado ?? null, motivoRechazo: p?.estado === "RECHAZADO" ? (p.motivo ?? null) : null };
  };

  const aliasOcupado = async (alias: string) =>
    (await ctx.bd.select({ id: usuarios.id }).from(usuarios).where(eq(usuarios.aliasClave, claveAlias(alias))).get()) !== undefined;

  const sugerirLibres = async (cantidad: number) => {
    const libres = new Set<string>();
    for (let i = 0; i < 50 && libres.size < cantidad; i++) {
      const a = sugerirAlias();
      if (!(await aliasOcupado(a))) libres.add(a);
    }
    return [...libres];
  };

  const ponerCookie = (res: Response, sesion: Awaited<ReturnType<typeof crearSesion>>) => {
    const opciones: CookieOptions = { httpOnly: true, sameSite: "lax", secure: ctx.produccion, path: "/" };
    if (sesion.recordar) opciones.expires = sesion.expira;
    res.cookie(NOMBRE_COOKIE, sesion.token, opciones);
  };

  r.get("/alias-sugerido", async (_req, res) => {
    res.json({ alias: (await sugerirLibres(1))[0] ?? sugerirAlias() });
  });

  r.post("/registro", async (req, res) => {
    const datos = EsquemaRegistro.parse(req.body);
    const claveRegistro = `registro:${origen(req.ip)}`;
    limitador.comprobar(claveRegistro, limites.registrosPorHoraPorOrigen, HORA, mensajeRegistros);

    if (datos.rangoEdad === "menos_de_14") {
      // RN-03: no se crea cuenta ni se guarda nada; se ofrecen las líneas juveniles.
      throw new ErrorApi(422, "EDAD_MINIMA", "EntreNos es para personas desde los 14 años.", {
        lineasJuveniles: lineasAyuda(ctx.parametros).juveniles,
      });
    }

    const faltan = Object.entries(datos.aceptaciones)
      .filter(([, aceptada]) => !aceptada)
      .map(([nombre]) => nombre);
    if (faltan.length > 0) {
      throw new ErrorApi(422, "FALTA_ACEPTACION", "Para crear tu cuenta hace falta aceptar las tres condiciones.", { faltan });
    }

    const problema = problemaDeAlias(datos.alias);
    if (problema === "datos") {
      throw new ErrorApi(422, "ALIAS_CON_DATOS", "Ese alias parece un correo o un número. Elige uno que no diga quién eres.");
    }
    if (problema === "formato") {
      throw new ErrorApi(422, "ALIAS_FORMATO", "Usa solo letras, números o guion bajo, entre 3 y 24 caracteres.");
    }
    if (await aliasOcupado(datos.alias)) {
      throw new ErrorApi(409, "ALIAS_OCUPADO", "Ese alias ya tiene dueño. ¿Te sirve alguno de estos?", {
        sugerencias: await sugerirLibres(2),
      });
    }

    const frase = generarFrase();
    const [hashContrasena, hashFrase] = await Promise.all([hash(datos.contrasena), hash(normalizarFrase(frase))]);
    const id = randomUUID();
    try {
      await ctx.bd
        .insert(usuarios)
        .values({
          id,
          alias: datos.alias.trim(),
          aliasClave: claveAlias(datos.alias),
          hashContrasena,
          hashFrase,
          rol: "usuario",
          rangoEdad: datos.rangoEdad,
          aceptoCondicionesEn: ctx.ahora().toISOString(),
        })
        .run();
    } catch (e) {
      if (esErrorUnico(e)) {
        throw new ErrorApi(409, "ALIAS_OCUPADO", "Ese alias ya tiene dueño. ¿Te sirve alguno de estos?", {
          sugerencias: await sugerirLibres(2),
        });
      }
      throw e;
    }

    limitador.registrar(claveRegistro);
    ponerCookie(res, await crearSesion(ctx, id, false));
    res.status(201).json({ alias: datos.alias.trim(), fraseRecuperacion: frase });
  });

  r.post("/sesion", async (req, res) => {
    const datos = EsquemaSesion.parse(req.body);
    // Fuerza bruta: 5 intentos fallidos por alias y conexión cada 15 min (RT-12).
    const claveIntentos = `sesion:${claveAlias(datos.alias)}:${origen(req.ip)}`;
    limitador.comprobar(claveIntentos, limites.intentosFallidosPorCuartoDeHora, CUARTO_DE_HORA, mensajeIntentos);
    const u = await ctx.bd.select().from(usuarios).where(eq(usuarios.aliasClave, claveAlias(datos.alias))).get();
    const valida = await verify(u?.hashContrasena ?? (await HUELLA_RELLENO), datos.contrasena);
    if (!u || !valida) {
      limitador.registrar(claveIntentos);
      throw new ErrorApi(401, "CREDENCIALES", "El alias o la contraseña no coinciden.");
    }
    // D-98: la cuenta de psicólogo/a solo se activa cuando el admin verifica la solicitud.
    // El estado se dice solo tras comprobar la contraseña, para no revelar qué alias existen.
    if (u.rol === "psicologo") {
      const { estadoPsicologo, motivoRechazo } = await estadoPsicologoDe(u.id);
      if (estadoPsicologo === "PENDIENTE") {
        throw new ErrorApi(403, "SOLICITUD_PENDIENTE", "Tu solicitud de psicólogo/a está en espera de que la administración la valide. Podrás entrar cuando la aprueben.");
      }
      if (estadoPsicologo !== "VERIFICADO") {
        throw new ErrorApi(403, "SOLICITUD_RECHAZADA", "Tu solicitud de psicólogo/a no fue aprobada, así que esta cuenta no está activa.", {
          motivo: motivoRechazo,
        });
      }
    }
    ponerCookie(res, await crearSesion(ctx, u.id, datos.recordar));
    const creadoEn = (await ctx.bd.select({ creadoEn: usuarios.creadoEn }).from(usuarios).where(eq(usuarios.id, u.id)).get())!.creadoEn;
    const yo: Yo = {
      alias: u.alias,
      rol: u.rol,
      rangoEdad: u.rangoEdad,
      forosModerados: await forosModeradosDe(ctx, u.id),
      ...(await estadoPsicologoDe(u.id)),
      creadoEn,
    };
    res.json({ yo });
  });

  // RF-04: alias + frase permiten definir una contraseña nueva; la frase usada se invalida y se entrega otra.
  r.post("/recuperacion", async (req, res) => {
    const datos = EsquemaRecuperacion.parse(req.body);
    const claveIntentos = `recuperacion:${claveAlias(datos.alias)}:${origen(req.ip)}`;
    limitador.comprobar(claveIntentos, limites.intentosFallidosPorCuartoDeHora, CUARTO_DE_HORA, mensajeIntentos);
    const u = await ctx.bd.select().from(usuarios).where(eq(usuarios.aliasClave, claveAlias(datos.alias))).get();
    const valida = await verify(u?.hashFrase ?? (await HUELLA_RELLENO), normalizarFrase(datos.frase));
    if (!u || !u.hashFrase || !valida) {
      limitador.registrar(claveIntentos);
      throw new ErrorApi(401, "CREDENCIALES", "El alias o la frase no coinciden. Revisa que estén las 5 palabras.");
    }
    const fraseNueva = generarFrase();
    const [hashContrasena, hashFrase] = await Promise.all([hash(datos.nuevaContrasena), hash(normalizarFrase(fraseNueva))]);
    await ctx.bd.update(usuarios).set({ hashContrasena, hashFrase }).where(eq(usuarios.id, u.id)).run();
    // Se cierran las sesiones abiertas: si alguien más tenía la cuenta, la pierde.
    await ctx.bd.delete(sesiones).where(eq(sesiones.usuarioId, u.id)).run();
    ponerCookie(res, await crearSesion(ctx, u.id, false));
    res.json({ fraseNueva });
  });

  // RF-38: eliminar mi cuenta, confirmando con la contraseña. No se puede deshacer.
  r.delete("/cuenta", exigirSesion, async (req, res) => {
    const yo = usuarioDe(res)!;
    if (yo.rol === "admin") throw new ErrorApi(403, "SIN_PERMISO", "La cuenta de administración no se elimina desde aquí.");
    const { contrasena } = EsquemaEliminarCuenta.parse(req.body);
    const u = (await ctx.bd.select().from(usuarios).where(eq(usuarios.id, yo.id)).get())!;
    if (!(await verify(u.hashContrasena, contrasena))) throw new ErrorApi(401, "CREDENCIALES", "La contraseña no coincide.");
    await eliminarCuenta(ctx, u.id, u.alias);
    res.clearCookie(NOMBRE_COOKIE, { path: "/" });
    res.status(204).end();
  });

  r.delete("/sesion", async (req, res) => {
    await cerrarSesion(ctx, req.cookies?.[NOMBRE_COOKIE]);
    res.clearCookie(NOMBRE_COOKIE, { path: "/" });
    res.status(204).end();
  });

  r.get("/yo", exigirSesion, async (_req, res) => {
    const u = usuarioDe(res)!;
    const creadoEn = (await ctx.bd.select({ creadoEn: usuarios.creadoEn }).from(usuarios).where(eq(usuarios.id, u.id)).get())!.creadoEn;
    const yo: Yo = {
      alias: u.alias,
      rol: u.rol,
      rangoEdad: u.rangoEdad,
      forosModerados: await forosModeradosDe(ctx, u.id),
      ...(await estadoPsicologoDe(u.id)),
      creadoEn,
    };
    res.json(yo);
  });

  return r;
}
