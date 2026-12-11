// Foros, publicación con filtro, respuestas, reacciones y reportes.
// RF-07, RF-08, RF-09, RF-10, RF-12, RF-13 a RF-15, RF-19, RF-21, RF-24, RF-25, RF-35.
import { randomUUID } from "node:crypto";
import { and, asc, count, countDistinct, desc, eq, inArray, isNull, lt } from "drizzle-orm";
import { Router } from "express";
import type { Contexto } from "../../contexto.ts";
import { categorias, foros, perfilesPsicologo, publicaciones, reacciones, reportes, usuarios } from "../../db/esquema.ts";
import { ErrorApi } from "../../errores.ts";
import {
  EsquemaPreferencia,
  EsquemaPublicar,
  EsquemaReporte,
  TIPOS_REACCION,
  type CategoriaConForos,
  type Novedad,
  type ForoDetalle,
  type HistoriaPublica,
  type ReaccionesPublicas,
  type RespuestaPublica,
  type RespuestaPublicar,
  type TipoReaccion,
} from "../../compartido/esquemas.ts";
import { DIA, HORA, mensajePublicar, mensajeReportes } from "../../middleware/limites.ts";
import { exigirSesion, usuarioDe } from "../../middleware/sesion.ts";
import { registrarEvento } from "../auditoria/registrar.ts";
import { esPsicologoVerificado, puedeParticipar } from "../comunidad/permisos.ts";
import { lineasAyuda } from "../crisis/lineas.ts";
import { detectarDatos } from "../filtro/datos.ts";
import { evaluarLocal } from "../filtro/reglasLocales.ts";
import type { UsuarioSesion } from "../identidad/sesiones.ts";

const POR_PAGINA = 20;
const VIGENCIA_SUGERENCIA_MS = 10 * 60 * 1000;

type SugerenciaPendiente = { autorId: string; foroId: string; padreId: string | null; texto: string; vence: number };
type Fila = {
  id: string;
  padreId: string | null;
  contenido: string;
  creadoEn: string;
  sensible: boolean;
  estado: "visible" | "oculta_provisional" | "oculta";
  esEjemplo: boolean;
  preferencia: "todo" | "solo_reacciones" | "solo_lectura";
  reescrita: boolean;
  autorId: string;
  alias: string;
  rol: "usuario" | "psicologo" | "admin";
  estadoPsicologo: "PENDIENTE" | "VERIFICADO" | "RECHAZADO" | null;
};

const reaccionesVacias = (): ReaccionesPublicas => ({
  me_identifico: { total: 0, mia: false },
  te_apoyo: { total: 0, mia: false },
  gracias: { total: 0, mia: false },
});

export function rutasContenido(ctx: Contexto) {
  const r = Router();
  const limitador = ctx.limitador!;
  const { limites, moderacion } = ctx.parametros;
  // Sugerencias de reescritura pendientes de decisión (RF-14); viven en memoria 10 minutos.
  const sugerencias = new Map<string, SugerenciaPendiente>();

  const seleccionFila = {
    id: publicaciones.id,
    padreId: publicaciones.padreId,
    contenido: publicaciones.contenido,
    creadoEn: publicaciones.creadoEn,
    sensible: publicaciones.sensible,
    estado: publicaciones.estado,
    esEjemplo: publicaciones.esEjemplo,
    preferencia: publicaciones.preferencia,
    reescrita: publicaciones.reescrita,
    autorId: publicaciones.autorId,
    alias: usuarios.alias,
    rol: usuarios.rol,
    estadoPsicologo: perfilesPsicologo.estado,
  };
  const consultaFilas = () =>
    ctx.bd
      .select(seleccionFila)
      .from(publicaciones)
      .innerJoin(usuarios, eq(usuarios.id, publicaciones.autorId))
      .leftJoin(perfilesPsicologo, eq(perfilesPsicologo.usuarioId, publicaciones.autorId));

  /** Reacciones agregadas y las mías, para un conjunto de publicaciones. */
  function reaccionesDe(ids: string[], yoId: string): Map<string, ReaccionesPublicas> {
    const mapa = new Map<string, ReaccionesPublicas>();
    if (ids.length === 0) return mapa;
    for (const id of ids) mapa.set(id, reaccionesVacias());
    const totales = ctx.bd
      .select({ id: reacciones.publicacionId, tipo: reacciones.tipo, n: count() })
      .from(reacciones)
      .where(inArray(reacciones.publicacionId, ids))
      .groupBy(reacciones.publicacionId, reacciones.tipo)
      .all();
    for (const t of totales) mapa.get(t.id)![t.tipo].total = t.n;
    const mias = ctx.bd
      .select({ id: reacciones.publicacionId, tipo: reacciones.tipo })
      .from(reacciones)
      .where(and(inArray(reacciones.publicacionId, ids), eq(reacciones.usuarioId, yoId)))
      .all();
    for (const m of mias) mapa.get(m.id)![m.tipo].mia = true;
    return mapa;
  }

  function aRespuesta(f: Fila, yo: UsuarioSesion, rx: Map<string, ReaccionesPublicas>): RespuestaPublica {
    return {
      id: f.id,
      alias: f.alias,
      // El contenido oculto no sale del servidor, tampoco para su autor (RF-25, RF-26).
      contenido: f.estado === "visible" ? f.contenido : "",
      creadoEn: f.creadoEn,
      sensible: f.sensible,
      estado: f.estado,
      esMia: f.autorId === yo.id,
      esPsicologo: f.rol === "psicologo" && f.estadoPsicologo === "VERIFICADO",
      reescrita: f.reescrita,
      reacciones: rx.get(f.id) ?? reaccionesVacias(),
    };
  }

  /** RN-08: en una historia sensible solo responden psicólogos verificados. */
  function puedeResponderA(historia: { estado: string; sensible: boolean; preferencia: string }, participa: boolean, esPsiVerificado: boolean) {
    if (historia.estado !== "visible" || !participa) return false;
    // RF-11, RN-09: el autor decidió no recibir respuestas.
    if (historia.preferencia !== "todo") return false;
    return historia.sensible ? esPsiVerificado : true;
  }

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
    const raices = consultaFilas()
      .where(and(eq(publicaciones.foroId, foro.id), isNull(publicaciones.padreId), antesDe ? lt(publicaciones.creadoEn, antesDe) : undefined))
      .orderBy(desc(publicaciones.creadoEn))
      .limit(POR_PAGINA + 1)
      .all() as Fila[];
    const pagina = raices.slice(0, POR_PAGINA);
    const respuestas =
      pagina.length === 0
        ? []
        : (consultaFilas()
            .where(inArray(publicaciones.padreId, pagina.map((p) => p.id)))
            .orderBy(asc(publicaciones.creadoEn))
            .all() as Fila[]);
    const rx = reaccionesDe([...pagina, ...respuestas].map((f) => f.id), yo.id);
    const participa = puedeParticipar(ctx, yo);
    const esPsiVerificado = yo.rol === "psicologo" && esPsicologoVerificado(ctx, yo.id);

    const respuesta: ForoDetalle = {
      foro: { id: foro.id, slug: foro.slug, titulo: foro.titulo, descripcion: foro.descripcion, categoria: { slug: foro.catSlug, nombre: foro.catNombre } },
      historias: pagina.map((h) => ({
        ...aRespuesta(h, yo, rx),
        esEjemplo: h.esEjemplo,
        preferencia: h.preferencia,
        respuestas: respuestas.filter((x) => x.padreId === h.id).map((x) => aRespuesta(x, yo, rx)),
        puedeResponder: puedeResponderA(h, participa, esPsiVerificado),
        puedeReaccionar: h.estado === "visible" && participa && h.preferencia !== "solo_lectura",
      })),
      hayMas: raices.length > POR_PAGINA,
    };
    res.json(respuesta);
  });

  r.post("/publicaciones", exigirSesion, async (req, res) => {
    const yo = usuarioDe(res)!;
    const datos = EsquemaPublicar.parse(req.body);
    const foro = ctx.bd.select({ id: foros.id }).from(foros).where(eq(foros.id, datos.foroId)).get();
    if (!foro) throw new ErrorApi(404, "NO_ENCONTRADO", "No encontramos este foro.");

    // Historias: solo usuarios. Respuestas: usuarios y psicólogos verificados (SRS §3).
    const padre = datos.padreId
      ? ctx.bd.select().from(publicaciones).where(and(eq(publicaciones.id, datos.padreId), eq(publicaciones.foroId, foro.id))).get()
      : null;
    if (datos.padreId) {
      if (!padre || padre.padreId !== null) throw new ErrorApi(404, "NO_ENCONTRADO", "No encontramos la historia a la que respondes.");
      const esPsiVerificado = yo.rol === "psicologo" && esPsicologoVerificado(ctx, yo.id);
      if (!puedeResponderA(padre, puedeParticipar(ctx, yo), esPsiVerificado)) {
        throw new ErrorApi(403, "SIN_PERMISO", "Esta historia no recibe respuestas de tu cuenta.");
      }
    } else if (yo.rol !== "usuario") {
      throw new ErrorApi(403, "SIN_PERMISO", "Esta acción no está disponible para tu cuenta.");
    }

    // RF-35: límites de publicaciones y de análisis por cuenta.
    limitador.comprobar(`publicar:${yo.id}`, limites.publicacionesPorHora, HORA, mensajePublicar);
    limitador.consumir(`analizar:${yo.id}`, limites.analisisPorHora, HORA, mensajePublicar);

    const padreId = padre?.id ?? null;
    const publicar = (opciones: { sensible?: boolean; reescrita?: boolean; fuente: "principal" | "respaldo" }) => {
      const id = randomUUID();
      const creadoEn = ctx.ahora().toISOString();
      const sensible = opciones.sensible ?? false;
      ctx.bd
        .insert(publicaciones)
        .values({
          id,
          foroId: foro.id,
          autorId: yo.id,
          padreId,
          contenido: datos.texto,
          fuenteClasificacion: opciones.fuente,
          sensible,
          preferencia: padreId ? "todo" : (datos.preferencia ?? "todo"),
          reescrita: opciones.reescrita ?? false,
          creadoEn,
        })
        .run();
      limitador.registrar(`publicar:${yo.id}`);
      const base: RespuestaPublica = {
        id,
        alias: yo.alias,
        contenido: datos.texto,
        creadoEn,
        sensible,
        estado: "visible",
        esMia: true,
        esPsicologo: yo.rol === "psicologo",
        reescrita: opciones.reescrita ?? false,
        reacciones: reaccionesVacias(),
      };
      const historia: HistoriaPublica | RespuestaPublica = padreId
        ? base
        : {
            ...base,
            esEjemplo: false,
            preferencia: datos.preferencia ?? "todo",
            respuestas: [],
            puedeResponder: !sensible && (datos.preferencia ?? "todo") === "todo",
            puedeReaccionar: (datos.preferencia ?? "todo") !== "solo_lectura",
          };
      const respuesta: RespuestaPublicar = { estado: "publicada", historia, padreId };
      res.status(201).json(respuesta);
    };

    // RF-14: «Usar sugerencia» solo publica el texto exacto que el filtro propuso a esta persona.
    if (datos.confirmacion === "usar_sugerencia") {
      const pendiente = datos.idSugerencia ? sugerencias.get(datos.idSugerencia) : undefined;
      const valida =
        pendiente &&
        pendiente.autorId === yo.id &&
        pendiente.foroId === foro.id &&
        pendiente.padreId === padreId &&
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
    const resultado = await ctx.filtro.analizar(datos.texto, { menor: yo.rangoEdad === "14_17" });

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
            padreId,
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

  // ---------- Novedades (RF-45): 20 historias visibles más recientes de todos los foros ----------
  r.get("/novedades", exigirSesion, (_req, res) => {
    const yo = usuarioDe(res)!;
    const filas = ctx.bd
      .select({
        id: publicaciones.id,
        alias: usuarios.alias,
        contenido: publicaciones.contenido,
        creadoEn: publicaciones.creadoEn,
        sensible: publicaciones.sensible,
        esEjemplo: publicaciones.esEjemplo,
        autorId: publicaciones.autorId,
        foroSlug: foros.slug,
        foroTitulo: foros.titulo,
      })
      .from(publicaciones)
      .innerJoin(usuarios, eq(usuarios.id, publicaciones.autorId))
      .innerJoin(foros, eq(foros.id, publicaciones.foroId))
      .where(and(isNull(publicaciones.padreId), eq(publicaciones.estado, "visible")))
      .orderBy(desc(publicaciones.creadoEn))
      .limit(20)
      .all();
    const novedades: Novedad[] = filas.map(({ autorId, foroSlug, foroTitulo, ...n }) => ({
      ...n,
      esMia: autorId === yo.id,
      foro: { slug: foroSlug, titulo: foroTitulo },
    }));
    res.json(novedades);
  });

  // ---------- Reacciones (RF-12) ----------
  const publicacionVisible = (id: string) =>
    ctx.bd.select().from(publicaciones).where(and(eq(publicaciones.id, id), eq(publicaciones.estado, "visible"))).get();

  const responderReacciones = (publicacionId: string, yoId: string) => reaccionesDe([publicacionId], yoId).get(publicacionId)!;

  r.put("/publicaciones/:id/reacciones/:tipo", exigirSesion, (req, res) => {
    const yo = usuarioDe(res)!;
    const tipo = String(req.params.tipo) as TipoReaccion;
    if (!TIPOS_REACCION.includes(tipo)) throw new ErrorApi(404, "NO_ENCONTRADO", "Ese gesto no existe.");
    const pub = publicacionVisible(String(req.params.id));
    if (!pub) throw new ErrorApi(404, "NO_ENCONTRADO", "No encontramos esta publicación.");
    if (!puedeParticipar(ctx, yo)) throw new ErrorApi(403, "SIN_PERMISO", "Esta acción no está disponible para tu cuenta.");
    const raiz = pub.padreId ? ctx.bd.select().from(publicaciones).where(eq(publicaciones.id, pub.padreId)).get() : pub;
    if (raiz?.preferencia === "solo_lectura") throw new ErrorApi(403, "SIN_PERMISO", "Quien la escribió solo quiere que la lean.");
    ctx.bd.insert(reacciones).values({ publicacionId: pub.id, usuarioId: yo.id, tipo }).onConflictDoNothing().run();
    res.json(responderReacciones(pub.id, yo.id));
  });

  r.delete("/publicaciones/:id/reacciones/:tipo", exigirSesion, (req, res) => {
    const yo = usuarioDe(res)!;
    const tipo = String(req.params.tipo) as TipoReaccion;
    if (!TIPOS_REACCION.includes(tipo)) throw new ErrorApi(404, "NO_ENCONTRADO", "Ese gesto no existe.");
    ctx.bd
      .delete(reacciones)
      .where(and(eq(reacciones.publicacionId, String(req.params.id)), eq(reacciones.usuarioId, yo.id), eq(reacciones.tipo, tipo)))
      .run();
    res.json(responderReacciones(String(req.params.id), yo.id));
  });

  // ---------- Preferencia de interacción (RF-11): solo el autor la cambia ----------
  r.patch("/publicaciones/:id/preferencia", exigirSesion, (req, res) => {
    const yo = usuarioDe(res)!;
    const { preferencia } = EsquemaPreferencia.parse(req.body);
    const pub = ctx.bd.select().from(publicaciones).where(eq(publicaciones.id, String(req.params.id))).get();
    if (!pub || pub.autorId !== yo.id || pub.padreId !== null) throw new ErrorApi(404, "NO_ENCONTRADO", "No encontramos esa historia entre las tuyas.");
    ctx.bd.update(publicaciones).set({ preferencia }).where(eq(publicaciones.id, pub.id)).run();
    res.json({ preferencia });
  });

  // ---------- Reportes (RF-24) y ocultamiento provisional (RF-25) ----------
  r.post("/publicaciones/:id/reportes", exigirSesion, (req, res) => {
    const yo = usuarioDe(res)!;
    const { motivo } = EsquemaReporte.parse(req.body);
    if (yo.rol === "psicologo" && !esPsicologoVerificado(ctx, yo.id)) {
      throw new ErrorApi(403, "SIN_PERMISO", "Esta acción no está disponible para tu cuenta.");
    }
    const pub = ctx.bd.select().from(publicaciones).where(eq(publicaciones.id, String(req.params.id))).get();
    if (!pub) throw new ErrorApi(404, "NO_ENCONTRADO", "No encontramos esta publicación.");
    if (pub.autorId === yo.id) throw new ErrorApi(422, "PROPIO", "No puedes reportar algo que escribiste tú.");

    // RN-14: un reporte por cuenta y contenido; repetir no suma ni consume cupo.
    const ya = ctx.bd
      .select({ id: reportes.id })
      .from(reportes)
      .where(and(eq(reportes.publicacionId, pub.id), eq(reportes.reportanteId, yo.id)))
      .get();
    if (ya) {
      res.json({ yaReportado: true });
      return;
    }
    limitador.consumir(`reportar:${yo.id}`, limites.reportesPorDia, DIA, mensajeReportes);
    ctx.bd.insert(reportes).values({ id: randomUUID(), publicacionId: pub.id, reportanteId: yo.id, motivo, creadoEn: ctx.ahora().toISOString() }).run();

    const cuentas = ctx.bd
      .select({ n: countDistinct(reportes.reportanteId) })
      .from(reportes)
      .where(and(eq(reportes.publicacionId, pub.id), eq(reportes.resuelto, false)))
      .get()!.n;
    if (pub.estado === "visible" && cuentas >= moderacion.umbralReportes) {
      ctx.bd
        .update(publicaciones)
        .set({ estado: "oculta_provisional", motivoEstado: "Reportes de la comunidad" })
        .where(eq(publicaciones.id, pub.id))
        .run();
      registrarEvento(ctx, {
        tipo: "contenido ocultado provisionalmente",
        actor: "comunidad",
        objetoTipo: "publicación",
        objetoId: pub.id,
        motivo: `${cuentas} reportes de cuentas distintas`,
      });
    }
    res.status(201).json({ yaReportado: false });
  });

  return r;
}
