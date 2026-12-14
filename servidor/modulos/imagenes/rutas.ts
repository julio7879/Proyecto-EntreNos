// Imágenes profesionales (D-74, D-75, RN-21; RF-47 a RF-49): foto del psicólogo verificado,
// portada de evento, reportes con ocultamiento al umbral y revisión del admin.
// Las personas anónimas nunca suben imágenes (RN-02).
import { randomUUID } from "node:crypto";
import { and, asc, countDistinct, eq, inArray, or } from "drizzle-orm";
import express, { Router, type NextFunction, type Request, type Response } from "express";
import type { Contexto } from "../../contexto.ts";
import { eventos, imagenes, perfilesPsicologo, reportesImagen } from "../../db/esquema.ts";
import { ErrorApi } from "../../errores.ts";
import {
  EsquemaMotivoModeracion,
  EsquemaReporte,
  IMAGEN_MAX_BYTES,
  TIPOS_IMAGEN,
  type ImagenReportada,
  type ImagenSubida,
  type MotivoReporte,
  type UsoImagen,
} from "../../compartido/esquemas.ts";
import { DIA, HORA, mensajeReportes } from "../../middleware/limites.ts";
import { exigirRol, exigirSesion, usuarioDe } from "../../middleware/sesion.ts";
import { registrarEvento } from "../auditoria/registrar.ts";
import { esPsicologoVerificado } from "../comunidad/permisos.ts";
import { avisarImagenOculta } from "../notificaciones/avisar.ts";
import { procesarImagen } from "./procesar.ts";

const SUBIDAS_POR_HORA = 20;
const mensajeSubidas = (min: number) => `Cambiaste varias imágenes seguidas. Podrás subir otra en ${min} ${min === 1 ? "minuto" : "minutos"}.`;

export const urlImagen = (id: string) => `/api/imagenes/${id}`;

/** Imágenes visibles de un uso, por objeto (para el directorio, el perfil y los eventos). */
export function imagenesVisibles(ctx: Contexto, uso: UsoImagen, objetoIds: string[]): Map<string, string> {
  if (objetoIds.length === 0) return new Map();
  return new Map(
    ctx.bd
      .select({ id: imagenes.id, objetoId: imagenes.objetoId })
      .from(imagenes)
      .where(and(eq(imagenes.uso, uso), eq(imagenes.estado, "visible"), inArray(imagenes.objetoId, objetoIds)))
      .all()
      .map((f) => [f.objetoId, urlImagen(f.id)]),
  );
}

/** Admin, o el psicólogo verificado que es ponente del evento. */
export function puedeEditarPortada(ctx: Contexto, u: { id: string; rol: string }, ponentePsicologoId: string | null): boolean {
  if (u.rol === "admin") return true;
  return u.rol === "psicologo" && ponentePsicologoId === u.id && esPsicologoVerificado(ctx, u.id);
}

/** Cuerpo binario de hasta 2 MB; el exceso responde con un mensaje propio de imágenes. */
const cuerpoImagen = (req: Request, res: Response, next: NextFunction) => {
  if (!req.is([...TIPOS_IMAGEN])) {
    next(new ErrorApi(415, "IMAGEN_NO_RECONOCIDA", "Solo se pueden subir fotos JPG, PNG o WebP."));
    return;
  }
  express.raw({ type: [...TIPOS_IMAGEN], limit: IMAGEN_MAX_BYTES })(req, res, (err?: unknown) => {
    if ((err as { type?: string } | undefined)?.type === "entity.too.large") {
      next(new ErrorApi(413, "IMAGEN_MUY_GRANDE", "La foto pesa más de 2 MB. Prueba con una más liviana."));
      return;
    }
    next(err);
  });
};

export function rutasImagenes(ctx: Contexto) {
  const r = Router();
  const limitador = ctx.limitador!;
  const { limites, moderacion } = ctx.parametros;

  async function guardar(req: Request, res: Response, uso: UsoImagen, objetoId: string) {
    const yo = usuarioDe(res)!;
    limitador.comprobar(`subir-imagen:${yo.id}`, SUBIDAS_POR_HORA, HORA, mensajeSubidas);
    const cuerpo = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    const img = await procesarImagen(cuerpo, uso);
    limitador.registrar(`subir-imagen:${yo.id}`);
    const id = randomUUID();
    // Cambiarla es subir una nueva: la anterior y sus reportes desaparecen (D-75).
    ctx.bd.transaction((tx) => {
      tx.delete(imagenes).where(and(eq(imagenes.uso, uso), eq(imagenes.objetoId, objetoId))).run();
      tx.insert(imagenes)
        .values({ id, duenoId: yo.id, uso, objetoId, datos: img.datos, ancho: img.ancho, alto: img.alto, creadoEn: ctx.ahora().toISOString() })
        .run();
    });
    const respuesta: ImagenSubida = { url: urlImagen(id), ancho: img.ancho, alto: img.alto };
    res.status(201).json(respuesta);
  }

  const quitar = (uso: UsoImagen, objetoId: string) =>
    ctx.bd.delete(imagenes).where(and(eq(imagenes.uso, uso), eq(imagenes.objetoId, objetoId))).run();

  // ---------- Servir una imagen visible ----------
  r.get("/imagenes/:id", (req, res) => {
    const img = ctx.bd
      .select({ datos: imagenes.datos, estado: imagenes.estado })
      .from(imagenes)
      .where(eq(imagenes.id, String(req.params.id)))
      .get();
    if (!img || img.estado !== "visible") throw new ErrorApi(404, "NO_ENCONTRADO", "Esta imagen ya no está disponible.");
    // El contenido de una dirección nunca cambia, pero el admin puede ocultarla: la caché dura poco
    // para que una imagen ocultada deje de verse pronto también en los navegadores que ya la tenían.
    res.set("Cache-Control", "public, max-age=300, must-revalidate");
    res.type("image/webp").send(img.datos);
  });

  // ---------- Foto del psicólogo verificado (RF-47) ----------
  const exigirPsicologoVerificado = (_req: Request, res: Response, next: NextFunction) => {
    const yo = usuarioDe(res)!;
    if (!esPsicologoVerificado(ctx, yo.id)) throw new ErrorApi(403, "SIN_PERMISO", "La foto se activa cuando tu cuenta esté verificada.");
    next();
  };
  r.put("/yo/foto", exigirRol("psicologo"), exigirPsicologoVerificado, cuerpoImagen, (req, res) => guardar(req, res, "foto_psicologo", usuarioDe(res)!.id));
  r.delete("/yo/foto", exigirRol("psicologo"), (_req, res) => {
    quitar("foto_psicologo", usuarioDe(res)!.id);
    res.status(204).end();
  });

  // ---------- Portada de evento (RF-48) ----------
  const exigirPortada = (req: Request, res: Response, next: NextFunction) => {
    const ev = ctx.bd.select({ ponente: eventos.ponentePsicologoId }).from(eventos).where(eq(eventos.id, String(req.params.id))).get();
    if (!ev) throw new ErrorApi(404, "NO_ENCONTRADO", "No encontramos esa charla.");
    if (!puedeEditarPortada(ctx, usuarioDe(res)!, ev.ponente)) {
      throw new ErrorApi(403, "SIN_PERMISO", "Solo el equipo de EntreNos y el ponente pueden cambiar esta portada.");
    }
    next();
  };
  r.put("/eventos/:id/portada", exigirSesion, exigirPortada, cuerpoImagen, (req, res) => guardar(req, res, "portada_evento", String(req.params.id)));
  r.delete("/eventos/:id/portada", exigirSesion, exigirPortada, (req, res) => {
    quitar("portada_evento", String(req.params.id));
    res.status(204).end();
  });

  // ---------- Reportar una imagen (RF-49, RN-14) ----------
  r.post("/imagenes/:id/reportes", exigirSesion, (req, res) => {
    const yo = usuarioDe(res)!;
    const { motivo } = EsquemaReporte.parse(req.body);
    if (yo.rol === "psicologo" && !esPsicologoVerificado(ctx, yo.id)) {
      throw new ErrorApi(403, "SIN_PERMISO", "Esta acción no está disponible para tu cuenta.");
    }
    const img = ctx.bd.select().from(imagenes).where(eq(imagenes.id, String(req.params.id))).get();
    if (!img) throw new ErrorApi(404, "NO_ENCONTRADO", "Esta imagen ya no está disponible.");
    if (img.duenoId === yo.id) throw new ErrorApi(422, "PROPIO", "No puedes reportar una imagen que subiste tú.");

    const ya = ctx.bd
      .select({ id: reportesImagen.id })
      .from(reportesImagen)
      .where(and(eq(reportesImagen.imagenId, img.id), eq(reportesImagen.reportanteId, yo.id)))
      .get();
    if (ya) {
      res.json({ yaReportado: true });
      return;
    }
    // El cupo diario de reportes es uno solo para publicaciones e imágenes.
    limitador.consumir(`reportar:${yo.id}`, limites.reportesPorDia, DIA, mensajeReportes);
    ctx.bd.insert(reportesImagen).values({ id: randomUUID(), imagenId: img.id, reportanteId: yo.id, motivo, creadoEn: ctx.ahora().toISOString() }).run();

    const cuentas = ctx.bd
      .select({ n: countDistinct(reportesImagen.reportanteId) })
      .from(reportesImagen)
      .where(and(eq(reportesImagen.imagenId, img.id), eq(reportesImagen.resuelto, false)))
      .get()!.n;
    if (img.estado === "visible" && cuentas >= moderacion.umbralReportes) {
      ctx.bd.update(imagenes).set({ estado: "oculta_provisional", motivoEstado: "Reportes de la comunidad" }).where(eq(imagenes.id, img.id)).run();
      registrarEvento(ctx, {
        tipo: "imagen ocultada provisionalmente",
        actor: "comunidad",
        objetoTipo: "imagen",
        objetoId: img.id,
        motivo: `${cuentas} reportes de cuentas distintas`,
      });
      avisarImagenOculta(ctx, img);
    }
    res.status(201).json({ yaReportado: false });
  });

  // ---------- Revisión del admin ----------
  r.get("/admin/imagenes/reportadas", exigirRol("admin"), (_req, res) => {
    const conReportes = ctx.bd
      .selectDistinct({ id: reportesImagen.imagenId })
      .from(reportesImagen)
      .where(eq(reportesImagen.resuelto, false))
      .all()
      .map((x) => x.id);
    const filas = ctx.bd
      .select({ id: imagenes.id, uso: imagenes.uso, objetoId: imagenes.objetoId, estado: imagenes.estado, creadoEn: imagenes.creadoEn })
      .from(imagenes)
      .where(or(eq(imagenes.estado, "oculta_provisional"), conReportes.length ? inArray(imagenes.id, conReportes) : undefined))
      .orderBy(asc(imagenes.creadoEn))
      .all();
    const motivos = filas.length
      ? ctx.bd
          .select({ id: reportesImagen.imagenId, motivo: reportesImagen.motivo })
          .from(reportesImagen)
          .where(and(inArray(reportesImagen.imagenId, filas.map((f) => f.id)), eq(reportesImagen.resuelto, false)))
          .all()
      : [];
    const nombreDe = (uso: UsoImagen, objetoId: string) =>
      uso === "foto_psicologo"
        ? (ctx.bd.select({ n: perfilesPsicologo.nombre }).from(perfilesPsicologo).where(eq(perfilesPsicologo.usuarioId, objetoId)).get()?.n ?? "Psicólogo")
        : (ctx.bd.select({ n: eventos.titulo }).from(eventos).where(eq(eventos.id, objetoId)).get()?.n ?? "Charla");
    const lista: ImagenReportada[] = filas.map((f) => {
      const propios = motivos.filter((m) => m.id === f.id);
      const conteo: Partial<Record<MotivoReporte, number>> = {};
      for (const m of propios) conteo[m.motivo as MotivoReporte] = (conteo[m.motivo as MotivoReporte] ?? 0) + 1;
      // El admin necesita verla aunque esté oculta: la recibe como datos en línea.
      const datos = ctx.bd.select({ d: imagenes.datos }).from(imagenes).where(eq(imagenes.id, f.id)).get()!.d;
      return {
        id: f.id,
        url: `data:image/webp;base64,${datos.toString("base64")}`,
        uso: f.uso,
        de: nombreDe(f.uso, f.objetoId),
        estado: f.estado,
        reportes: propios.length,
        motivos: conteo,
        creadoEn: f.creadoEn,
      };
    });
    res.json(lista);
  });

  function decidir(accion: "ocultar" | "restaurar") {
    return (req: Request, res: Response) => {
      const yo = usuarioDe(res)!;
      const { motivo } = EsquemaMotivoModeracion.parse(req.body);
      const img = ctx.bd.select().from(imagenes).where(eq(imagenes.id, String(req.params.id))).get();
      if (!img) throw new ErrorApi(404, "NO_ENCONTRADO", "Esta imagen ya no está disponible.");
      const estado = accion === "ocultar" ? "oculta" : "visible";
      ctx.bd.update(imagenes).set({ estado, motivoEstado: motivo }).where(eq(imagenes.id, img.id)).run();
      ctx.bd.update(reportesImagen).set({ resuelto: true }).where(eq(reportesImagen.imagenId, img.id)).run();
      registrarEvento(ctx, { tipo: accion === "ocultar" ? "imagen ocultada" : "imagen restaurada", actor: yo.alias, objetoTipo: "imagen", objetoId: img.id, motivo });
      if (accion === "ocultar" && img.estado === "visible") avisarImagenOculta(ctx, img);
      res.json({ estado });
    };
  }
  r.post("/admin/imagenes/:id/ocultar", exigirRol("admin"), decidir("ocultar"));
  r.post("/admin/imagenes/:id/restaurar", exigirRol("admin"), decidir("restaurar"));

  return r;
}
