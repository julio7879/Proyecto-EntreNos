// Foros y publicación con filtro (RF-07, RF-08, RF-09, RF-13). Las decisiones tras la sugerencia
// y tras la crisis (RF-14, RF-19) se completan en J3.
import { randomUUID } from "node:crypto";
import { and, asc, count, desc, eq, isNull, lt } from "drizzle-orm";
import { Router } from "express";
import type { Contexto } from "../../contexto.ts";
import { categorias, foros, publicaciones, usuarios } from "../../db/esquema.ts";
import { ErrorApi } from "../../errores.ts";
import {
  EsquemaPublicar,
  type CategoriaConForos,
  type ForoDetalle,
  type HistoriaPublica,
  type RespuestaPublicar,
} from "../../compartido/esquemas.ts";
import { exigirRol, exigirSesion, usuarioDe } from "../../middleware/sesion.ts";
import { registrarEvento } from "../auditoria/registrar.ts";
import { lineasAyuda } from "../crisis/lineas.ts";
import { detectarDatos } from "../filtro/datos.ts";
import { evaluarLocal } from "../filtro/reglasLocales.ts";

const POR_PAGINA = 20;
const VIGENCIA_SUGERENCIA_MS = 10 * 60 * 1000;

type SugerenciaPendiente = { autorId: string; foroId: string; texto: string; vence: number };

export function rutasContenido(ctx: Contexto) {
  const r = Router();
  // Sugerencias de reescritura pendientes de decisión (RF-14); viven en memoria 10 minutos.
  const sugerencias = new Map<string, SugerenciaPendiente>();

  r.get("/categorias", exigirSesion, (_req, res) => {
    const cats = ctx.bd.select().from(categorias).orderBy(asc(categorias.orden)).all();
    const conteos = new Map(
      ctx.bd
        .select({ foroId: publicaciones.foroId, n: count() })
        .from(publicaciones)
        .where(and(isNull(publicaciones.padreId), eq(publicaciones.estado, "visible")))
        .groupBy(publicaciones.foroId)
        .all()
        .map((f) => [f.foroId, f.n]),
    );
    const todos = ctx.bd.select().from(foros).orderBy(asc(foros.creadoEn), asc(foros.slug)).all();
    const respuesta: CategoriaConForos[] = cats.map((c) => ({
      id: c.id,
      slug: c.slug,
      nombre: c.nombre,
      descripcion: c.descripcion,
      foros: todos
        .filter((f) => f.categoriaId === c.id)
        .map((f) => ({ id: f.id, slug: f.slug, titulo: f.titulo, descripcion: f.descripcion, historias: conteos.get(f.id) ?? 0 })),
    }));
    res.json(respuesta);
  });

  r.get("/foros/:slug", exigirSesion, (req, res) => {
    const yo = usuarioDe(res)!;
    const foro = ctx.bd
      .select({ id: foros.id, slug: foros.slug, titulo: foros.titulo, descripcion: foros.descripcion, catSlug: categorias.slug, catNombre: categorias.nombre })
      .from(foros)
      .innerJoin(categorias, eq(categorias.id, foros.categoriaId))
      .where(eq(foros.slug, String(req.params.slug)))
      .get();
    if (!foro) throw new ErrorApi(404, "NO_ENCONTRADO", "No encontramos este foro.");

    const antesDe = typeof req.query.antesDe === "string" ? req.query.antesDe : undefined;
    const filas = ctx.bd
      .select({
        id: publicaciones.id,
        contenido: publicaciones.contenido,
        creadoEn: publicaciones.creadoEn,
        sensible: publicaciones.sensible,
        esEjemplo: publicaciones.esEjemplo,
        autorId: publicaciones.autorId,
        alias: usuarios.alias,
      })
      .from(publicaciones)
      .innerJoin(usuarios, eq(usuarios.id, publicaciones.autorId))
      .where(
        and(
          eq(publicaciones.foroId, foro.id),
          isNull(publicaciones.padreId),
          eq(publicaciones.estado, "visible"),
          antesDe ? lt(publicaciones.creadoEn, antesDe) : undefined,
        ),
      )
      .orderBy(desc(publicaciones.creadoEn))
      .limit(POR_PAGINA + 1)
      .all();

    const respuesta: ForoDetalle = {
      foro: {
        id: foro.id,
        slug: foro.slug,
        titulo: foro.titulo,
        descripcion: foro.descripcion,
        categoria: { slug: foro.catSlug, nombre: foro.catNombre },
      },
      // Nunca se expone el identificador del autor: solo su alias y si es mía (RNF-01).
      historias: filas.slice(0, POR_PAGINA).map(({ autorId, ...h }) => ({ ...h, esMia: autorId === yo.id })),
      hayMas: filas.length > POR_PAGINA,
    };
    res.json(respuesta);
  });

  r.post("/publicaciones", exigirRol("usuario"), async (req, res) => {
    const yo = usuarioDe(res)!;
    const datos = EsquemaPublicar.parse(req.body);
    const foro = ctx.bd.select({ id: foros.id }).from(foros).where(eq(foros.id, datos.foroId)).get();
    if (!foro) throw new ErrorApi(404, "NO_ENCONTRADO", "No encontramos este foro.");

    const publicar = (opciones: { sensible?: boolean; reescrita?: boolean; fuente: "principal" | "respaldo" }) => {
      const id = randomUUID();
      const creadoEn = ctx.ahora().toISOString();
      ctx.bd
        .insert(publicaciones)
        .values({
          id,
          foroId: foro.id,
          autorId: yo.id,
          contenido: datos.texto,
          fuenteClasificacion: opciones.fuente,
          sensible: opciones.sensible ?? false,
          reescrita: opciones.reescrita ?? false,
          creadoEn,
        })
        .run();
      const historia: HistoriaPublica = {
        id,
        alias: yo.alias,
        contenido: datos.texto,
        creadoEn,
        sensible: opciones.sensible ?? false,
        esEjemplo: false,
        esMia: true,
      };
      const respuesta: RespuestaPublicar = { estado: "publicada", historia };
      res.status(201).json(respuesta);
    };

    // RF-14: «Usar sugerencia» solo publica el texto exacto que el filtro propuso a esta persona.
    if (datos.confirmacion === "usar_sugerencia") {
      const pendiente = datos.idSugerencia ? sugerencias.get(datos.idSugerencia) : undefined;
      const valida =
        pendiente &&
        pendiente.autorId === yo.id &&
        pendiente.foroId === foro.id &&
        pendiente.vence > ctx.ahora().getTime() &&
        pendiente.texto === datos.texto;
      if (!valida) {
        throw new ErrorApi(409, "SUGERENCIA_NO_DISPONIBLE", "Esa sugerencia ya no está disponible. Vuelve a publicar tu texto para revisarlo.");
      }
      sugerencias.delete(datos.idSugerencia!);
      // Aun así, la sugerencia vuelve a pasar por las reglas locales de crisis y de datos.
      if (detectarDatos(datos.texto).length === 0 && evaluarLocal(datos.texto).crisis.length === 0) {
        publicar({ reescrita: true, fuente: "principal" });
        return;
      }
    }

    // El servidor clasifica siempre: el cliente no puede saltarse el filtro (RT-09).
    const resultado = await ctx.filtro.analizar(datos.texto);

    if (resultado.fuente === "respaldo" && (resultado.clasificacion === "SEGURO" || resultado.clasificacion === "REQUIERE_REESCRITURA")) {
      registrarEvento(ctx, { tipo: "respaldo local usado", actor: "sistema", objetoTipo: "foro", objetoId: foro.id });
    }

    let respuesta: RespuestaPublicar;
    switch (resultado.clasificacion) {
      case "RIESGO_DE_CRISIS": {
        // RF-19 / RN-08: tras ver el panel, la persona puede elegir publicarlo con aviso de cuidado.
        if (datos.confirmacion === "publicar_con_aviso") {
          const tipos = detectarDatos(datos.texto);
          if (tipos.length > 0) {
            respuesta = { estado: "datos_identificables", tipos };
            res.status(200).json(respuesta);
            return;
          }
          publicar({ sensible: true, fuente: resultado.fuente });
          return;
        }
        registrarEvento(ctx, { tipo: "crisis detectada", actor: "sistema", objetoTipo: "foro", objetoId: foro.id });
        respuesta = { estado: "crisis", lineas: lineasAyuda(ctx.parametros) };
        res.status(200).json(respuesta);
        return;
      }
      case "DATOS_IDENTIFICABLES": {
        registrarEvento(ctx, { tipo: "datos identificables detectados", actor: "sistema", objetoTipo: "foro", objetoId: foro.id });
        respuesta = { estado: "datos_identificables", tipos: resultado.detalles };
        res.status(200).json(respuesta);
        return;
      }
      case "REQUIERE_REESCRITURA": {
        registrarEvento(ctx, { tipo: "filtro activado", actor: "sistema", objetoTipo: "foro", objetoId: foro.id });
        let idSugerencia: string | null = null;
        if (resultado.reescritura) {
          idSugerencia = randomUUID();
          sugerencias.set(idSugerencia, {
            autorId: yo.id,
            foroId: foro.id,
            texto: resultado.reescritura,
            vence: ctx.ahora().getTime() + VIGENCIA_SUGERENCIA_MS,
          });
        }
        respuesta = { estado: "requiere_decision", motivo: resultado.motivo, sugerencia: resultado.reescritura, idSugerencia };
        res.status(200).json(respuesta);
        return;
      }
      case "SEGURO":
        publicar({ fuente: resultado.fuente });
    }
  });

  return r;
}
