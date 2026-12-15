// Moderación: cola del moderador (RF-26) y asignación de moderadores por el admin (RF-27).
import { and, asc, eq, inArray, or } from "drizzle-orm";
import { Router } from "express";
import type { Contexto } from "../../contexto.ts";
import { categorias, foros, moderadoresForo, publicaciones, reportes, usuarios } from "../../db/esquema.ts";
import { ErrorApi } from "../../errores.ts";
import {
  EsquemaMotivoModeracion,
  type ElementoCola,
  type ForoConModeradores,
  type MotivoReporte,
} from "../../compartido/esquemas.ts";
import { exigirRol, exigirSesion, usuarioDe } from "../../middleware/sesion.ts";
import { registrarEvento } from "../auditoria/registrar.ts";
import { claveAlias } from "../identidad/alias.ts";
import { forosModeradosDe, puedeModerar } from "../comunidad/permisos.ts";

export function rutasModeracion(ctx: Contexto) {
  const r = Router();

  // ---------- Cola (RF-26): solo los foros asignados; el admin ve todos ----------
  r.get("/moderacion/cola", exigirSesion, async (_req, res) => {
    const yo = usuarioDe(res)!;
    const misForos = yo.rol === "admin" ? null : await forosModeradosDe(ctx, yo.id);
    if (misForos !== null && misForos.length === 0) throw new ErrorApi(403, "SIN_PERMISO", "No moderas ningún foro.");

    const conReportes = (
      await ctx.bd
        .selectDistinct({ id: reportes.publicacionId })
        .from(reportes)
        .where(eq(reportes.resuelto, false))
        .all()
    ).map((x) => x.id);

    const filas = await ctx.bd
      .select({
        id: publicaciones.id,
        foroId: publicaciones.foroId,
        foroTitulo: foros.titulo,
        autorId: publicaciones.autorId,
        alias: usuarios.alias,
        contenido: publicaciones.contenido,
        padreId: publicaciones.padreId,
        sensible: publicaciones.sensible,
        estado: publicaciones.estado,
        creadoEn: publicaciones.creadoEn,
      })
      .from(publicaciones)
      .innerJoin(foros, eq(foros.id, publicaciones.foroId))
      .innerJoin(usuarios, eq(usuarios.id, publicaciones.autorId))
      .where(
        and(
          misForos ? inArray(publicaciones.foroId, misForos) : undefined,
          or(eq(publicaciones.estado, "oculta_provisional"), conReportes.length ? inArray(publicaciones.id, conReportes) : undefined),
        ),
      )
      .orderBy(asc(publicaciones.creadoEn))
      .all();

    const motivos = filas.length
      ? await ctx.bd
          .select({ id: reportes.publicacionId, motivo: reportes.motivo })
          .from(reportes)
          .where(and(inArray(reportes.publicacionId, filas.map((f) => f.id)), eq(reportes.resuelto, false)))
          .all()
      : [];

    const cola: ElementoCola[] = [];
    for (const f of filas) {
      const propios = motivos.filter((m) => m.id === f.id);
      const conteo: Partial<Record<MotivoReporte, number>> = {};
      for (const m of propios) conteo[m.motivo as MotivoReporte] = (conteo[m.motivo as MotivoReporte] ?? 0) + 1;
      cola.push({
        id: f.id,
        foro: { id: f.foroId, titulo: f.foroTitulo },
        alias: f.alias,
        contenido: f.contenido,
        esRespuesta: f.padreId !== null,
        sensible: f.sensible,
        estado: f.estado,
        creadoEn: f.creadoEn,
        reportes: propios.length,
        motivos: conteo,
        puedoModerar: await puedeModerar(ctx, yo, f.foroId, f.autorId),
      });
    }
    res.json(cola);
  });

  // ---------- Ocultar y restaurar con motivo obligatorio (RF-26, RN-13) ----------
  function moderar(accion: "ocultar" | "restaurar") {
    return async (req: import("express").Request, res: import("express").Response) => {
      const yo = usuarioDe(res)!;
      const { motivo } = EsquemaMotivoModeracion.parse(req.body);
      const pub = await ctx.bd.select().from(publicaciones).where(eq(publicaciones.id, String(req.params.id))).get();
      if (!pub) throw new ErrorApi(404, "NO_ENCONTRADO", "No encontramos esta publicación.");
      if (!(await puedeModerar(ctx, yo, pub.foroId, pub.autorId))) {
        throw new ErrorApi(403, "SIN_PERMISO", "Solo puedes moderar los foros que tienes asignados, y nunca tu propio contenido.");
      }
      await ctx.bd
        .update(publicaciones)
        .set({ estado: accion === "ocultar" ? "oculta" : "visible", motivoEstado: motivo })
        .where(eq(publicaciones.id, pub.id))
        .run();
      await ctx.bd.update(reportes).set({ resuelto: true }).where(eq(reportes.publicacionId, pub.id)).run();
      await registrarEvento(ctx, {
        tipo: accion === "ocultar" ? "contenido ocultado" : "contenido restaurado",
        actor: yo.alias,
        objetoTipo: "publicación",
        objetoId: pub.id,
        motivo,
      });
      res.json({ estado: accion === "ocultar" ? "oculta" : "visible" });
    };
  }
  r.post("/moderacion/publicaciones/:id/ocultar", exigirSesion, moderar("ocultar"));
  r.post("/moderacion/publicaciones/:id/restaurar", exigirSesion, moderar("restaurar"));

  // ---------- Asignación de moderadores por el admin (RF-27) ----------
  r.get("/admin/foros", exigirRol("admin"), async (_req, res) => {
    const lista = await ctx.bd
      .select({ id: foros.id, slug: foros.slug, titulo: foros.titulo, categoria: categorias.nombre, orden: categorias.orden })
      .from(foros)
      .innerJoin(categorias, eq(categorias.id, foros.categoriaId))
      .orderBy(asc(categorias.orden), asc(foros.creadoEn), asc(foros.slug))
      .all();
    const asignaciones = await ctx.bd
      .select({ foroId: moderadoresForo.foroId, alias: usuarios.alias })
      .from(moderadoresForo)
      .innerJoin(usuarios, eq(usuarios.id, moderadoresForo.usuarioId))
      .all();
    const respuesta: ForoConModeradores[] = lista.map((f) => ({
      id: f.id,
      slug: f.slug,
      titulo: f.titulo,
      categoria: f.categoria,
      moderadores: asignaciones.filter((a) => a.foroId === f.id).map((a) => a.alias),
    }));
    res.json(respuesta);
  });

  const buscarForoYUsuario = async (foroId: string, alias: string) => {
    const foro = await ctx.bd.select({ id: foros.id }).from(foros).where(eq(foros.id, foroId)).get();
    if (!foro) throw new ErrorApi(404, "NO_ENCONTRADO", "No encontramos este foro.");
    const u = await ctx.bd.select().from(usuarios).where(eq(usuarios.aliasClave, claveAlias(alias))).get();
    if (!u || u.rol !== "usuario") throw new ErrorApi(404, "NO_ENCONTRADO", "No encontramos una cuenta de usuario con ese alias.");
    return { foro, u };
  };

  r.put("/admin/foros/:id/moderadores/:alias", exigirRol("admin"), async (req, res) => {
    const yo = usuarioDe(res)!;
    const { foro, u } = await buscarForoYUsuario(String(req.params.id), String(req.params.alias));
    await ctx.bd
      .insert(moderadoresForo)
      .values({ foroId: foro.id, usuarioId: u.id, asignadoPor: yo.id, asignadoEn: ctx.ahora().toISOString() })
      .onConflictDoNothing()
      .run();
    await registrarEvento(ctx, { tipo: "moderador asignado", actor: yo.alias, objetoTipo: "foro", objetoId: foro.id, motivo: u.alias });
    res.status(204).end();
  });

  r.delete("/admin/foros/:id/moderadores/:alias", exigirRol("admin"), async (req, res) => {
    const yo = usuarioDe(res)!;
    const { foro, u } = await buscarForoYUsuario(String(req.params.id), String(req.params.alias));
    await ctx.bd
      .delete(moderadoresForo)
      .where(and(eq(moderadoresForo.foroId, foro.id), eq(moderadoresForo.usuarioId, u.id)))
      .run();
    await registrarEvento(ctx, { tipo: "moderador revocado", actor: yo.alias, objetoTipo: "foro", objetoId: foro.id, motivo: u.alias });
    res.status(204).end();
  });

  return r;
}
