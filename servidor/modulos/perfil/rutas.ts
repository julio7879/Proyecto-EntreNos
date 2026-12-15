// «Mi actividad» (D-63): historial propio de historias, comentarios y respuestas.
// Lista de cuentas para el admin (D-62): datos de la cuenta y conteos, nunca los textos por persona (RN-01).
import { and, count, desc, eq, inArray, isNotNull, isNull, ne } from "drizzle-orm";
import { Router } from "express";
import type { Contexto } from "../../contexto.ts";
import { foros, perfilesPsicologo, publicaciones, reacciones, usuarios } from "../../db/esquema.ts";
import type { CuentaAdmin, ElementoActividad } from "../../compartido/esquemas.ts";
import { exigirRol, exigirSesion, usuarioDe } from "../../middleware/sesion.ts";

const LIMITE_ACTIVIDAD = 100;

export function rutasPerfil(ctx: Contexto) {
  const r = Router();

  r.get("/yo/actividad", exigirSesion, async (_req, res) => {
    const yo = usuarioDe(res)!;
    const filas = await ctx.bd
      .select({
        id: publicaciones.id,
        padreId: publicaciones.padreId,
        respondeAId: publicaciones.respondeAId,
        contenido: publicaciones.contenido,
        estado: publicaciones.estado,
        sensible: publicaciones.sensible,
        creadoEn: publicaciones.creadoEn,
        foroSlug: foros.slug,
        foroTitulo: foros.titulo,
      })
      .from(publicaciones)
      .innerJoin(foros, eq(foros.id, publicaciones.foroId))
      // D-99: lo que eliminó ya no es actividad suya.
      .where(and(eq(publicaciones.autorId, yo.id), ne(publicaciones.estado, "eliminada")))
      .orderBy(desc(publicaciones.creadoEn))
      .limit(LIMITE_ACTIVIDAD)
      .all();
    const ids = filas.map((f) => f.id);
    const gestos = new Map(
      ids.length === 0
        ? []
        : (
            await ctx.bd
              .select({ id: reacciones.publicacionId, n: count() })
              .from(reacciones)
              .where(inArray(reacciones.publicacionId, ids))
              .groupBy(reacciones.publicacionId)
              .all()
          ).map((g) => [g.id, g.n]),
    );
    const idsHistorias = filas.filter((f) => f.padreId === null).map((f) => f.id);
    const comentarios = new Map(
      idsHistorias.length === 0
        ? []
        : (
            await ctx.bd
              .select({ id: publicaciones.padreId, n: count() })
              .from(publicaciones)
              .where(and(inArray(publicaciones.padreId, idsHistorias), eq(publicaciones.estado, "visible")))
              .groupBy(publicaciones.padreId)
              .all()
          ).map((c) => [c.id!, c.n]),
    );
    const lista: ElementoActividad[] = filas.map((f) => ({
      id: f.id,
      tipo: f.padreId === null ? "historia" : f.respondeAId ? "respuesta" : "comentario",
      foro: { slug: f.foroSlug, titulo: f.foroTitulo },
      // Lo ocultado por moderación no sale del servidor, tampoco para su autor (RF-25, RF-26).
      contenido: f.estado === "visible" ? f.contenido : "",
      estado: f.estado,
      sensible: f.sensible,
      creadoEn: f.creadoEn,
      gestos: gestos.get(f.id) ?? 0,
      comentarios: comentarios.get(f.id) ?? 0,
    }));
    res.json(lista);
  });

  r.get("/admin/cuentas", exigirRol("admin"), async (_req, res) => {
    const conteo = async (soloHistorias: boolean) =>
      new Map(
        (
          await ctx.bd
            .select({ id: publicaciones.autorId, n: count() })
            .from(publicaciones)
            .where(soloHistorias ? isNull(publicaciones.padreId) : isNotNull(publicaciones.padreId))
            .groupBy(publicaciones.autorId)
            .all()
        ).map((c) => [c.id, c.n]),
      );
    const historias = await conteo(true);
    const comentarios = await conteo(false);
    const lista: CuentaAdmin[] = (
      await ctx.bd
        .select({
          id: usuarios.id,
          alias: usuarios.alias,
          rol: usuarios.rol,
          rangoEdad: usuarios.rangoEdad,
          creadoEn: usuarios.creadoEn,
          estadoPsicologo: perfilesPsicologo.estado,
        })
        .from(usuarios)
        .leftJoin(perfilesPsicologo, eq(perfilesPsicologo.usuarioId, usuarios.id))
        .orderBy(desc(usuarios.creadoEn))
        .all()
    )
      // D-98: una solicitud de psicólogo/a sin aprobar no es una cuenta activa; se gestiona en «Solicitudes».
      .filter((c) => c.rol !== "psicologo" || c.estadoPsicologo === "VERIFICADO")
      .map(({ id, ...c }) => ({ ...c, historias: historias.get(id) ?? 0, comentarios: comentarios.get(id) ?? 0 }));
    res.json(lista);
  });

  return r;
}
