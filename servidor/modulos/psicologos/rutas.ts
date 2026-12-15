// Psicólogos verificados: solicitud (RF-29), verificación por el admin (RF-30) y directorio (RF-31).
import { randomUUID } from "node:crypto";
import { hash } from "@node-rs/argon2";
import { and, asc, desc, eq } from "drizzle-orm";
import { Router } from "express";
import type { Contexto } from "../../contexto.ts";
import { cargarOpcionesPsicologo } from "../../config.ts";
import { eventos, perfilesPsicologo, seguimientos, usuarios } from "../../db/esquema.ts";
import { ErrorApi } from "../../errores.ts";
import {
  EsquemaDecision,
  EsquemaPerfilPsicologo,
  EsquemaSolicitudPsicologo,
  type CharlaResumen,
  type DatosPerfilPsicologo,
  type OpcionesPsicologo,
  type PerfilPsicologo,
  type PsicologoDirectorio,
  type SolicitudPsicologo,
} from "../../compartido/esquemas.ts";
import { HORA, mensajeRegistros } from "../../middleware/limites.ts";
import { exigirRol, usuarioDe } from "../../middleware/sesion.ts";
import { detectarDatos } from "../filtro/datos.ts";
import { evaluarLocal } from "../filtro/reglasLocales.ts";
import { avisarSolicitudPsicologo, avisarVerificacion, seguidoresDe } from "../notificaciones/avisar.ts";
import { imagenesVisibles } from "../imagenes/rutas.ts";
import { registrarEvento } from "../auditoria/registrar.ts";
import { claveAlias, problemaDeAlias } from "../identidad/alias.ts";
import { esPsicologoVerificado } from "../comunidad/permisos.ts";
import { validarSolicitud } from "../../compartido/validacion.ts";

const sinTildes = (t: string) => t.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
/** Los perfiles de la siembra de demostración usan tarjetas «EJEMPLO-…» (RN-17). */
const esEjemplo = (tarjeta: string) => tarjeta.startsWith("EJEMPLO-");

export function rutasPsicologos(ctx: Contexto) {
  const r = Router();
  const limitador = ctx.limitador!;

  const seleccionPublica = {
    usuarioId: perfilesPsicologo.usuarioId,
    alias: usuarios.alias,
    nombre: perfilesPsicologo.nombre,
    tarjetaProfesional: perfilesPsicologo.tarjetaProfesional,
    ciudad: perfilesPsicologo.ciudad,
    especialidad: perfilesPsicologo.especialidad,
    contacto: perfilesPsicologo.contacto,
    estado: perfilesPsicologo.estado,
    creadoEn: usuarios.creadoEn,
  };

  /** D-68 y D-69: total de seguidores y si yo lo sigo (sin sesión: no). */
  async function datosSeguimiento(res: import("express").Response, ids: string[]) {
    const yo = usuarioDe(res);
    const totales = await seguidoresDe(ctx, ids);
    const mios = new Set(
      yo ? (await ctx.bd.select({ id: seguimientos.psicologoId }).from(seguimientos).where(eq(seguimientos.seguidorId, yo.id)).all()).map((s) => s.id) : [],
    );
    return (id: string) => ({ seguidores: totales.get(id) ?? 0, siguiendo: mios.has(id), puedoSeguir: !!yo && yo.rol !== "admin" && yo.id !== id });
  }

  // ---------- Opciones de la solicitud (D-98) ----------
  // Las ciudades de la lista más las de psicólogos ya verificados, sin repetir y en orden alfabético.
  r.get("/psicologos/opciones", async (_req, res) => {
    const base = cargarOpcionesPsicologo();
    const activas = await ctx.bd.select({ ciudad: perfilesPsicologo.ciudad }).from(perfilesPsicologo).where(eq(perfilesPsicologo.estado, "VERIFICADO")).all();
    const ciudades = new Map<string, string>();
    for (const c of [...base.ciudades, ...activas.map((a) => a.ciudad.trim())]) if (c && !ciudades.has(sinTildes(c))) ciudades.set(sinTildes(c), c);
    const opciones: OpcionesPsicologo = {
      ciudades: [...ciudades.values()].sort((a, b) => a.localeCompare(b, "es")),
      especialidades: base.especialidades,
    };
    res.json(opciones);
  });

  // ---------- Directorio público (RF-31): solo VERIFICADO ----------
  r.get("/psicologos", async (req, res) => {
    const ciudad = typeof req.query.ciudad === "string" ? sinTildes(req.query.ciudad) : "";
    const filas = (
      await ctx.bd
        .select(seleccionPublica)
        .from(perfilesPsicologo)
        .innerJoin(usuarios, eq(usuarios.id, perfilesPsicologo.usuarioId))
        .where(eq(perfilesPsicologo.estado, "VERIFICADO"))
        .orderBy(asc(perfilesPsicologo.nombre))
        .all()
    ).filter((p) => !ciudad || sinTildes(p.ciudad).includes(ciudad));
    const ids = filas.map((f) => f.usuarioId);
    const seg = await datosSeguimiento(res, ids);
    const fotos = await imagenesVisibles(ctx, "foto_psicologo", ids);
    const lista: PsicologoDirectorio[] = filas.map(({ usuarioId, estado: _e, creadoEn: _c, ...p }) => ({
      ...p,
      esEjemplo: esEjemplo(p.tarjetaProfesional),
      ...seg(usuarioId),
      fotoUrl: fotos.get(usuarioId) ?? null,
    }));
    res.json(lista);
  });

  // ---------- Perfil público (D-64): solo VERIFICADO ----------
  r.get("/psicologos/:alias", async (req, res) => {
    const fila = await ctx.bd
      .select({ ...seleccionPublica, presentacion: perfilesPsicologo.presentacion, aniosExperiencia: perfilesPsicologo.aniosExperiencia })
      .from(perfilesPsicologo)
      .innerJoin(usuarios, eq(usuarios.id, perfilesPsicologo.usuarioId))
      .where(and(eq(usuarios.aliasClave, claveAlias(String(req.params.alias))), eq(perfilesPsicologo.estado, "VERIFICADO")))
      .get();
    if (!fila) throw new ErrorApi(404, "NO_ENCONTRADO", "No encontramos a ese psicólogo verificado.");
    const ahora = ctx.ahora().getTime();
    const charlas = await ctx.bd
      .select({ id: eventos.id, titulo: eventos.titulo, iniciaEn: eventos.iniciaEn, duracionMin: eventos.duracionMin, patrocinador: eventos.patrocinador })
      .from(eventos)
      .where(and(eq(eventos.ponentePsicologoId, fila.usuarioId), eq(eventos.estado, "PUBLICADO")))
      .orderBy(desc(eventos.iniciaEn))
      .all();
    const termino = (c: CharlaResumen) => new Date(c.iniciaEn).getTime() + c.duracionMin * 60_000 <= ahora;
    const { usuarioId: _u, estado: _e, creadoEn: _c, ...p } = fila;
    const seg = await datosSeguimiento(res, [fila.usuarioId]);
    const fotos = await imagenesVisibles(ctx, "foto_psicologo", [fila.usuarioId]);
    const perfil: PerfilPsicologo = {
      ...p,
      esEjemplo: esEjemplo(p.tarjetaProfesional),
      ...seg(fila.usuarioId),
      fotoUrl: fotos.get(fila.usuarioId) ?? null,
      charlasProximas: charlas.filter((c) => !termino(c)).reverse(),
      charlasPasadas: charlas.filter(termino),
    };
    res.json(perfil);
  });

  // ---------- El psicólogo edita su presentación (D-64) ----------
  r.get("/yo/perfil-psicologo", exigirRol("psicologo"), async (_req, res) => {
    const yo = usuarioDe(res)!;
    const p = await ctx.bd
      .select({ presentacion: perfilesPsicologo.presentacion, aniosExperiencia: perfilesPsicologo.aniosExperiencia })
      .from(perfilesPsicologo)
      .where(eq(perfilesPsicologo.usuarioId, yo.id))
      .get();
    const datos: DatosPerfilPsicologo = { presentacion: p?.presentacion ?? "", aniosExperiencia: p?.aniosExperiencia ?? null };
    res.json(datos);
  });

  r.put("/yo/perfil-psicologo", exigirRol("psicologo"), async (req, res) => {
    const yo = usuarioDe(res)!;
    // D-96: mientras espera la validación del admin, el psicólogo solo lee.
    if (!(await esPsicologoVerificado(ctx, yo.id))) throw new ErrorApi(403, "SIN_PERMISO", "Podrás editar tu perfil profesional cuando el equipo verifique tu cuenta.");
    const datos = EsquemaPerfilPsicologo.parse(req.body);
    // Es texto público: sin insultos ni datos de terceros (el contacto profesional ya tiene su campo).
    if (datos.presentacion && evaluarLocal(datos.presentacion).dano.length > 0) {
      throw new ErrorApi(422, "PRESENTACION_NO_VALIDA", "Revisa tu presentación: tiene palabras que pueden herir a alguien.");
    }
    if (datos.presentacion && detectarDatos(datos.presentacion).length > 0) {
      throw new ErrorApi(422, "PRESENTACION_NO_VALIDA", "Deja los datos de contacto en el campo «Contacto»; la presentación no debe llevarlos.");
    }
    await ctx.bd
      .update(perfilesPsicologo)
      .set({ presentacion: datos.presentacion || null, aniosExperiencia: datos.aniosExperiencia })
      .where(eq(perfilesPsicologo.usuarioId, yo.id))
      .run();
    res.json(datos);
  });

  // ---------- Solicitud (RF-29): queda PENDIENTE ----------
  r.post("/psicologos/solicitud", async (req, res) => {
    const datos = EsquemaSolicitudPsicologo.parse(req.body);
    const claveRegistro = `registro:origen:${req.ip ?? "desconocido"}`;
    limitador.comprobar(claveRegistro, ctx.parametros.limites.registrosPorHoraPorOrigen, HORA, mensajeRegistros);
    if (!datos.aceptaciones.normas || !datos.aceptaciones.noClinico) {
      throw new ErrorApi(422, "FALTA_ACEPTACION", "Para enviar la solicitud hace falta aceptar las condiciones.");
    }
    if (problemaDeAlias(datos.alias) === "formato") {
      throw new ErrorApi(422, "ALIAS_FORMATO", "Usa solo letras, números o guion bajo, entre 3 y 24 caracteres.");
    }
    // D-97: las mismas reglas que el formulario muestra campo por campo.
    const errores = validarSolicitud(datos);
    if (Object.keys(errores).length > 0) {
      throw new ErrorApi(422, "SOLICITUD_INCOMPLETA", "Revisa los campos marcados de la solicitud.", { errores });
    }
    const ocupado = await ctx.bd.select({ id: usuarios.id }).from(usuarios).where(eq(usuarios.aliasClave, claveAlias(datos.alias))).get();
    if (ocupado) throw new ErrorApi(409, "ALIAS_OCUPADO", "Ese alias ya tiene dueño. Elige otro.");
    const tarjetaUsada = await ctx.bd
      .select({ id: perfilesPsicologo.usuarioId })
      .from(perfilesPsicologo)
      .where(eq(perfilesPsicologo.tarjetaProfesional, datos.tarjetaProfesional))
      .get();
    if (tarjetaUsada) throw new ErrorApi(409, "TARJETA_REGISTRADA", "Ya existe una solicitud con esa tarjeta profesional.");

    const id = randomUUID();
    const ahora = ctx.ahora().toISOString();
    const hashContrasena = await hash(datos.contrasena);
    await ctx.bd.transaction(async (tx) => {
      await tx
        .insert(usuarios)
        .values({ id, alias: datos.alias, aliasClave: claveAlias(datos.alias), hashContrasena, rol: "psicologo", aceptoCondicionesEn: ahora, creadoEn: ahora })
        .run();
      await tx
        .insert(perfilesPsicologo)
        .values({
          usuarioId: id,
          nombre: datos.nombre,
          tarjetaProfesional: datos.tarjetaProfesional,
          ciudad: datos.ciudad,
          especialidad: datos.especialidad,
          contacto: datos.contacto,
          estado: "PENDIENTE",
        })
        .run();
    });
    limitador.registrar(claveRegistro);
    await avisarSolicitudPsicologo(ctx, datos.alias);
    // D-98: no se abre sesión; la cuenta se activa cuando la administración verifica los datos.
    res.status(201).json({ estado: "PENDIENTE" });
  });

  // ---------- Verificación por el admin (RF-30) ----------
  r.get("/admin/solicitudes", exigirRol("admin"), async (_req, res) => {
    const lista: SolicitudPsicologo[] = (
      await ctx.bd
        .select(seleccionPublica)
        .from(perfilesPsicologo)
        .innerJoin(usuarios, eq(usuarios.id, perfilesPsicologo.usuarioId))
        .where(eq(perfilesPsicologo.estado, "PENDIENTE"))
        .orderBy(asc(usuarios.creadoEn))
        .all()
    ).map(({ estado: _e, ...p }) => ({ ...p, esEjemplo: esEjemplo(p.tarjetaProfesional) }));
    res.json(lista);
  });

  const decidir = (estado: "VERIFICADO" | "RECHAZADO") => async (req: import("express").Request, res: import("express").Response) => {
    const yo = usuarioDe(res)!;
    const { motivo } = EsquemaDecision.parse(req.body);
    const perfil = await ctx.bd.select().from(perfilesPsicologo).where(eq(perfilesPsicologo.usuarioId, String(req.params.id))).get();
    if (!perfil) throw new ErrorApi(404, "NO_ENCONTRADO", "No encontramos esa solicitud.");
    await ctx.bd
      .update(perfilesPsicologo)
      .set({ estado, motivoEstado: motivo, revisadoPor: yo.id, revisadoEn: ctx.ahora().toISOString() })
      .where(eq(perfilesPsicologo.usuarioId, perfil.usuarioId))
      .run();
    await registrarEvento(ctx, {
      tipo: estado === "VERIFICADO" ? "psicólogo aprobado" : "psicólogo rechazado",
      actor: yo.alias,
      objetoTipo: "psicólogo",
      objetoId: perfil.usuarioId,
      motivo,
    });
    // D-98: si se rechaza no puede entrar a leerlo; el motivo se le muestra al intentar entrar.
    if (estado === "VERIFICADO") await avisarVerificacion(ctx, perfil.usuarioId, estado);
    res.json({ estado });
  };
  r.post("/admin/solicitudes/:id/aprobar", exigirRol("admin"), decidir("VERIFICADO"));
  r.post("/admin/solicitudes/:id/rechazar", exigirRol("admin"), decidir("RECHAZADO"));

  return r;
}
