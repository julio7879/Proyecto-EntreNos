// Seguir a psicólogos verificados (D-68, D-69) y campana de avisos (D-70, D-71).
import { and, asc, count, desc, eq } from "drizzle-orm";
import { Router, type Request, type Response } from "express";
import type { Contexto } from "../../contexto.ts";
import { notificaciones, perfilesPsicologo, seguimientos, usuarios } from "../../db/esquema.ts";
import { ErrorApi } from "../../errores.ts";
import type { EstadoSeguimiento, Notificaciones, PsicologoSeguido } from "../../compartido/esquemas.ts";
import { exigirSesion, usuarioDe } from "../../middleware/sesion.ts";
import { claveAlias } from "../identidad/alias.ts";
import { crearRecordatorios, seguidoresDe } from "./avisar.ts";
import { entregarCartasFuturo } from "../diario/rutas.ts";

const LIMITE = 50;

export function rutasNotificaciones(ctx: Contexto) {
  const r = Router();

  const psicologoVerificado = (alias: string) =>
    ctx.bd
      .select({ id: usuarios.id })
      .from(usuarios)
      .innerJoin(perfilesPsicologo, eq(perfilesPsicologo.usuarioId, usuarios.id))
      .where(and(eq(usuarios.aliasClave, claveAlias(alias)), eq(perfilesPsicologo.estado, "VERIFICADO")))
      .get();

  const seguir = (activar: boolean) => async (req: Request, res: Response) => {
    const yo = usuarioDe(res)!;
    if (yo.rol === "admin") throw new ErrorApi(403, "SIN_PERMISO", "La cuenta de administración no sigue a nadie.");
    const psi = await psicologoVerificado(String(req.params.alias));
    if (!psi) throw new ErrorApi(404, "NO_ENCONTRADO", "No encontramos a ese psicólogo verificado.");
    if (psi.id === yo.id) throw new ErrorApi(422, "PROPIO", "No puedes seguirte a ti mismo.");
    if (activar) {
      await ctx.bd.insert(seguimientos).values({ seguidorId: yo.id, psicologoId: psi.id, creadoEn: ctx.ahora().toISOString() }).onConflictDoNothing().run();
    } else {
      await ctx.bd.delete(seguimientos).where(and(eq(seguimientos.seguidorId, yo.id), eq(seguimientos.psicologoId, psi.id))).run();
    }
    const estado: EstadoSeguimiento = { siguiendo: activar, seguidores: (await seguidoresDe(ctx, [psi.id])).get(psi.id) ?? 0 };
    res.json(estado);
  };
  r.put("/psicologos/:alias/seguir", exigirSesion, seguir(true));
  r.delete("/psicologos/:alias/seguir", exigirSesion, seguir(false));

  // Solo la propia persona ve a quién sigue (D-69).
  r.get("/yo/siguiendo", exigirSesion, async (_req, res) => {
    const yo = usuarioDe(res)!;
    const lista: PsicologoSeguido[] = await ctx.bd
      .select({ alias: usuarios.alias, nombre: perfilesPsicologo.nombre, especialidad: perfilesPsicologo.especialidad, ciudad: perfilesPsicologo.ciudad })
      .from(seguimientos)
      .innerJoin(usuarios, eq(usuarios.id, seguimientos.psicologoId))
      .innerJoin(perfilesPsicologo, eq(perfilesPsicologo.usuarioId, seguimientos.psicologoId))
      .where(and(eq(seguimientos.seguidorId, yo.id), eq(perfilesPsicologo.estado, "VERIFICADO")))
      .orderBy(asc(perfilesPsicologo.nombre))
      .all();
    res.json(lista);
  });

  const sinLeer = async (usuarioId: string) =>
    (
      await ctx.bd
        .select({ n: count() })
        .from(notificaciones)
        .where(and(eq(notificaciones.usuarioId, usuarioId), eq(notificaciones.leida, false)))
        .get()
    )!.n;

  r.get("/notificaciones/sin-leer", exigirSesion, async (_req, res) => {
    const yo = usuarioDe(res)!;
    await crearRecordatorios(ctx, yo.id);
    await entregarCartasFuturo(ctx, yo.id);
    res.json({ sinLeer: await sinLeer(yo.id) });
  });

  r.get("/notificaciones", exigirSesion, async (_req, res) => {
    const yo = usuarioDe(res)!;
    await crearRecordatorios(ctx, yo.id);
    await entregarCartasFuturo(ctx, yo.id);
    const lista = await ctx.bd
      .select({
        id: notificaciones.id,
        tipo: notificaciones.tipo,
        texto: notificaciones.texto,
        enlace: notificaciones.enlace,
        leida: notificaciones.leida,
        creadoEn: notificaciones.creadoEn,
      })
      .from(notificaciones)
      .where(eq(notificaciones.usuarioId, yo.id))
      .orderBy(desc(notificaciones.creadoEn))
      .limit(LIMITE)
      .all();
    const respuesta: Notificaciones = { lista, sinLeer: await sinLeer(yo.id) };
    res.json(respuesta);
  });

  r.post("/notificaciones/leidas", exigirSesion, async (_req, res) => {
    const yo = usuarioDe(res)!;
    await ctx.bd.update(notificaciones).set({ leida: true }).where(and(eq(notificaciones.usuarioId, yo.id), eq(notificaciones.leida, false))).run();
    res.json({ sinLeer: 0 });
  });

  return r;
}
