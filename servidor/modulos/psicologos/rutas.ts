// Psicólogos verificados: solicitud (RF-29), verificación por el admin (RF-30) y directorio (RF-31).
import { randomUUID } from "node:crypto";
import { hash } from "@node-rs/argon2";
import { asc, eq } from "drizzle-orm";
import { Router } from "express";
import type { Contexto } from "../../contexto.ts";
import { perfilesPsicologo, usuarios } from "../../db/esquema.ts";
import { ErrorApi } from "../../errores.ts";
import {
  EsquemaDecision,
  EsquemaSolicitudPsicologo,
  type PsicologoPublico,
  type SolicitudPsicologo,
} from "../../compartido/esquemas.ts";
import { HORA, mensajeRegistros } from "../../middleware/limites.ts";
import { exigirRol, usuarioDe } from "../../middleware/sesion.ts";
import { registrarEvento } from "../auditoria/registrar.ts";
import { claveAlias, problemaDeAlias } from "../identidad/alias.ts";
import { crearSesion, NOMBRE_COOKIE } from "../identidad/sesiones.ts";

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

  // ---------- Directorio público (RF-31): solo VERIFICADO ----------
  r.get("/psicologos", (req, res) => {
    const ciudad = typeof req.query.ciudad === "string" ? sinTildes(req.query.ciudad) : "";
    const lista: PsicologoPublico[] = ctx.bd
      .select(seleccionPublica)
      .from(perfilesPsicologo)
      .innerJoin(usuarios, eq(usuarios.id, perfilesPsicologo.usuarioId))
      .where(eq(perfilesPsicologo.estado, "VERIFICADO"))
      .orderBy(asc(perfilesPsicologo.nombre))
      .all()
      .filter((p) => !ciudad || sinTildes(p.ciudad).includes(ciudad))
      .map(({ usuarioId: _u, estado: _e, creadoEn: _c, ...p }) => ({ ...p, esEjemplo: esEjemplo(p.tarjetaProfesional) }));
    res.json(lista);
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
    const ocupado = ctx.bd.select({ id: usuarios.id }).from(usuarios).where(eq(usuarios.aliasClave, claveAlias(datos.alias))).get();
    if (ocupado) throw new ErrorApi(409, "ALIAS_OCUPADO", "Ese alias ya tiene dueño. Elige otro.");
    const tarjetaUsada = ctx.bd
      .select({ id: perfilesPsicologo.usuarioId })
      .from(perfilesPsicologo)
      .where(eq(perfilesPsicologo.tarjetaProfesional, datos.tarjetaProfesional))
      .get();
    if (tarjetaUsada) throw new ErrorApi(409, "TARJETA_REGISTRADA", "Ya existe una solicitud con esa tarjeta profesional.");

    const id = randomUUID();
    const ahora = ctx.ahora().toISOString();
    const hashContrasena = await hash(datos.contrasena);
    ctx.bd.transaction((tx) => {
      tx.insert(usuarios)
        .values({ id, alias: datos.alias, aliasClave: claveAlias(datos.alias), hashContrasena, rol: "psicologo", aceptoCondicionesEn: ahora, creadoEn: ahora })
        .run();
      tx.insert(perfilesPsicologo)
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
    const sesion = crearSesion(ctx, id, false);
    res.cookie(NOMBRE_COOKIE, sesion.token, { httpOnly: true, sameSite: "lax", secure: ctx.produccion, path: "/" });
    res.status(201).json({ estado: "PENDIENTE" });
  });

  // ---------- Verificación por el admin (RF-30) ----------
  r.get("/admin/solicitudes", exigirRol("admin"), (_req, res) => {
    const lista: SolicitudPsicologo[] = ctx.bd
      .select(seleccionPublica)
      .from(perfilesPsicologo)
      .innerJoin(usuarios, eq(usuarios.id, perfilesPsicologo.usuarioId))
      .where(eq(perfilesPsicologo.estado, "PENDIENTE"))
      .orderBy(asc(usuarios.creadoEn))
      .all()
      .map(({ estado: _e, ...p }) => ({ ...p, esEjemplo: esEjemplo(p.tarjetaProfesional) }));
    res.json(lista);
  });

  const decidir = (estado: "VERIFICADO" | "RECHAZADO") => (req: import("express").Request, res: import("express").Response) => {
    const yo = usuarioDe(res)!;
    const { motivo } = EsquemaDecision.parse(req.body);
    const perfil = ctx.bd.select().from(perfilesPsicologo).where(eq(perfilesPsicologo.usuarioId, String(req.params.id))).get();
    if (!perfil) throw new ErrorApi(404, "NO_ENCONTRADO", "No encontramos esa solicitud.");
    ctx.bd
      .update(perfilesPsicologo)
      .set({ estado, motivoEstado: motivo, revisadoPor: yo.id, revisadoEn: ctx.ahora().toISOString() })
      .where(eq(perfilesPsicologo.usuarioId, perfil.usuarioId))
      .run();
    registrarEvento(ctx, {
      tipo: estado === "VERIFICADO" ? "psicólogo aprobado" : "psicólogo rechazado",
      actor: yo.alias,
      objetoTipo: "psicólogo",
      objetoId: perfil.usuarioId,
      motivo,
    });
    res.json({ estado });
  };
  r.post("/admin/solicitudes/:id/aprobar", exigirRol("admin"), decidir("VERIFICADO"));
  r.post("/admin/solicitudes/:id/rechazar", exigirRol("admin"), decidir("RECHAZADO"));

  return r;
}
