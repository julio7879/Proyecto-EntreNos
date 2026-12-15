// Foros, publicación con filtro, respuestas, reacciones y reportes.
// RF-07, RF-08, RF-09, RF-10, RF-12, RF-13 a RF-15, RF-19, RF-21, RF-24, RF-25, RF-35.
import { randomUUID } from "node:crypto";
import { and, asc, count, countDistinct, desc, eq, inArray, isNull, lt, or } from "drizzle-orm";
import { Router } from "express";
import type { Contexto } from "../../contexto.ts";
import { categorias, foros, perfilesPsicologo, publicaciones, reacciones, reportes, usuarios } from "../../db/esquema.ts";
import { ErrorApi } from "../../errores.ts";
import {
  EsquemaPreferencia,
  EsquemaPublicar,
  EsquemaReporte,
  COMENTARIOS_POR_PAGINA,
  HISTORIAS_POR_PAGINA,
  TIPOS_REACCION,
  type CategoriaConForos,
  type ComentarioPublico,
  type PaginaComentarios,
  type Novedad,
  type ForoDetalle,
  type HistoriaPublica,
  type ReaccionesPublicas,
  type RespuestaPublica,
  type RespuestaPublicar,
  type TipoReaccion,
  type ResultadoEliminar,
} from "../../compartido/esquemas.ts";
import type { IdIlustracion } from "../../compartido/ilustraciones.ts";
import { DIA, HORA, mensajePublicar, mensajeReportes } from "../../middleware/limites.ts";
import { exigirSesion, usuarioDe } from "../../middleware/sesion.ts";
import { registrarEvento } from "../auditoria/registrar.ts";
import { esPsicologoVerificado, forosModeradosDe, puedeModerar, puedeParticipar, respondeSensibles } from "../comunidad/permisos.ts";
import { cuentasSeguidasPor, esSeguible } from "../psicologos/seguimientoCuentas.ts";
import { lineasAyuda } from "../crisis/lineas.ts";
import { analizarConCupo } from "../filtro/cupo.ts";
import { detectarDatos } from "../filtro/datos.ts";
import { evaluarLocal } from "../filtro/reglasLocales.ts";
import { avisarComentario, avisarGesto } from "../notificaciones/avisar.ts";
import { gotaPorGesto, quitarGotaPorGesto } from "../jardin/gotas.ts";
import type { UsuarioSesion } from "../identidad/sesiones.ts";

const POR_PAGINA = HISTORIAS_POR_PAGINA;
const VIGENCIA_SUGERENCIA_MS = 10 * 60 * 1000;

type SugerenciaPendiente = { autorId: string; foroId: string; padreId: string | null; respondeAId: string | null; texto: string; vence: number };
type Fila = {
  id: string;
  padreId: string | null;
  respondeAId: string | null;
  contenido: string;
  creadoEn: string;
  sensible: boolean;
  estado: "visible" | "oculta_provisional" | "oculta" | "eliminada";
  esEjemplo: boolean;
  ilustracion: string | null;
  preferencia: "todo" | "solo_reacciones" | "solo_lectura";
  reescrita: boolean;
  autorId: string;
  foroId: string;
  alias: string;
  rol: "usuario" | "psicologo" | "admin";
  estadoPsicologo: "PENDIENTE" | "VERIFICADO" | "RECHAZADO" | null;
  rangoEdad: "14_17" | "18_mas" | null;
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
    respondeAId: publicaciones.respondeAId,
    contenido: publicaciones.contenido,
    creadoEn: publicaciones.creadoEn,
    sensible: publicaciones.sensible,
    estado: publicaciones.estado,
    esEjemplo: publicaciones.esEjemplo,
    ilustracion: publicaciones.ilustracion,
    preferencia: publicaciones.preferencia,
    reescrita: publicaciones.reescrita,
    autorId: publicaciones.autorId,
    foroId: publicaciones.foroId,
    alias: usuarios.alias,
    rol: usuarios.rol,
    estadoPsicologo: perfilesPsicologo.estado,
    rangoEdad: usuarios.rangoEdad,
  };

  /**
   * D-99: quién puede eliminar. Siempre su autor; el admin y quien modera el foro; y, si es un comentario
   * o una respuesta, quien escribió la historia. Un comentario ya eliminado no se vuelve a eliminar.
   */
  type Gestion = { moderados: Set<string> | "todos"; autoresHistoria: Map<string, string> };
  async function gestionDe(yo: UsuarioSesion, historiaIds: string[]): Promise<Gestion> {
    const moderados = yo.rol === "admin" ? ("todos" as const) : new Set(await forosModeradosDe(ctx, yo.id));
    const autoresHistoria = new Map(
      historiaIds.length === 0
        ? []
        : (await ctx.bd.select({ id: publicaciones.id, autorId: publicaciones.autorId }).from(publicaciones).where(inArray(publicaciones.id, historiaIds)).all()).map((h) => [h.id, h.autorId]),
    );
    return { moderados, autoresHistoria };
  }
  const puedeEliminar = (f: Pick<Fila, "autorId" | "foroId" | "padreId" | "estado">, yo: UsuarioSesion, g: Gestion) =>
    f.estado !== "eliminada" &&
    (f.autorId === yo.id || g.moderados === "todos" || g.moderados.has(f.foroId) || (f.padreId !== null && g.autoresHistoria.get(f.padreId) === yo.id));
  const consultaFilas = () =>
    ctx.bd
      .select(seleccionFila)
      .from(publicaciones)
      .innerJoin(usuarios, eq(usuarios.id, publicaciones.autorId))
      .leftJoin(perfilesPsicologo, eq(perfilesPsicologo.usuarioId, publicaciones.autorId));

  /** Reacciones agregadas y las mías, para un conjunto de publicaciones. */
  async function reaccionesDe(ids: string[], yoId: string): Promise<Map<string, ReaccionesPublicas>> {
    const mapa = new Map<string, ReaccionesPublicas>();
    if (ids.length === 0) return mapa;
    for (const id of ids) mapa.set(id, reaccionesVacias());
    const totales = await ctx.bd
      .select({ id: reacciones.publicacionId, tipo: reacciones.tipo, n: count() })
      .from(reacciones)
      .where(inArray(reacciones.publicacionId, ids))
      .groupBy(reacciones.publicacionId, reacciones.tipo)
      .all();
    for (const t of totales) mapa.get(t.id)![t.tipo].total = t.n;
    const mias = await ctx.bd
      .select({ id: reacciones.publicacionId, tipo: reacciones.tipo })
      .from(reacciones)
      .where(and(inArray(reacciones.publicacionId, ids), eq(reacciones.usuarioId, yoId)))
      .all();
    for (const m of mias) mapa.get(m.id)![m.tipo].mia = true;
    return mapa;
  }

  function aRespuesta(f: Fila, yo: UsuarioSesion, rx: Map<string, ReaccionesPublicas>, g: Gestion): RespuestaPublica {
    // D-99: de un comentario eliminado no queda ni el texto ni quién lo escribió.
    const eliminada = f.estado === "eliminada";
    return {
      id: f.id,
      alias: eliminada ? "" : f.alias,
      // El contenido oculto no sale del servidor, tampoco para su autor (RF-25, RF-26).
      contenido: f.estado === "visible" ? f.contenido : "",
      creadoEn: f.creadoEn,
      sensible: f.sensible,
      estado: f.estado,
      esMia: !eliminada && f.autorId === yo.id,
      esPsicologo: !eliminada && f.rol === "psicologo" && f.estadoPsicologo === "VERIFICADO",
      esEquipo: !eliminada && f.rol === "admin",
      reescrita: f.reescrita,
      reacciones: rx.get(f.id) ?? reaccionesVacias(),
      puedeEliminar: puedeEliminar(f, yo, g),
    };
  }

  /**
   * D-66 y D-67: comentarios de varias historias, cada uno con sus respuestas, desde la posición `desde`.
   * Una respuesta cuyo comentario ya no existe se muestra como comentario.
   */
  async function comentariosDe(historiaIds: string[], yo: UsuarioSesion, desde = 0) {
    const resultado = new Map<string, { comentarios: ComentarioPublico[]; total: number; hayMas: boolean }>();
    if (historiaIds.length === 0) return resultado;
    const filas = (await consultaFilas()
      .where(inArray(publicaciones.padreId, historiaIds))
      .orderBy(asc(publicaciones.creadoEn), asc(publicaciones.id))
      .all()) as Fila[];
    const ids = new Set(filas.map((f) => f.id));
    const esComentario = (f: Fila) => !f.respondeAId || !ids.has(f.respondeAId);
    const paginas = new Map<string, { pagina: Fila[]; total: number }>();
    for (const hid of historiaIds) {
      const todos = filas.filter((f) => f.padreId === hid && esComentario(f));
      paginas.set(hid, { pagina: todos.slice(desde, desde + COMENTARIOS_POR_PAGINA), total: todos.length });
    }
    const incluidas = [...paginas.values()].flatMap((p) => p.pagina);
    const idsPagina = new Set(incluidas.map((f) => f.id));
    const respuestas = filas.filter((f) => !esComentario(f) && idsPagina.has(f.respondeAId!));
    const rx = await reaccionesDe([...incluidas, ...respuestas].map((f) => f.id), yo.id);
    const g = await gestionDe(yo, historiaIds);
    for (const [hid, { pagina, total }] of paginas) {
      resultado.set(hid, {
        total,
        hayMas: desde + pagina.length < total,
        comentarios: pagina.map((c) => ({
          ...aRespuesta(c, yo, rx, g),
          respuestas: respuestas.filter((x) => x.respondeAId === c.id).map((x) => aRespuesta(x, yo, rx, g)),
        })),
      });
    }
    return resultado;
  }

  /** RN-08 (D-72): en una historia sensible solo responden psicólogos verificados y el equipo de EntreNos. */
  function puedeResponderA(historia: { estado: string; sensible: boolean; preferencia: string }, participa: boolean, esPsiVerificado: boolean) {
    if (historia.estado !== "visible" || !participa) return false;
    // RF-11, RN-09: el autor decidió no recibir respuestas.
    if (historia.preferencia !== "todo") return false;
    return historia.sensible ? esPsiVerificado : true;
  }

  r.get("/categorias", exigirSesion, async (_req, res) => {
    const cats = await ctx.bd.select().from(categorias).orderBy(asc(categorias.orden)).all();
    const conteos = new Map(
      (
        await ctx.bd
          .select({ foroId: publicaciones.foroId, n: count() })
          .from(publicaciones)
          .where(and(isNull(publicaciones.padreId), eq(publicaciones.estado, "visible")))
          .groupBy(publicaciones.foroId)
          .all()
      ).map((f) => [f.foroId, f.n]),
    );
    const todos = await ctx.bd.select().from(foros).orderBy(asc(foros.creadoEn), asc(foros.slug)).all();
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

  r.get("/foros/:slug", exigirSesion, async (req, res) => {
    const yo = usuarioDe(res)!;
    const foro = await ctx.bd
      .select({ id: foros.id, slug: foros.slug, titulo: foros.titulo, descripcion: foros.descripcion, catSlug: categorias.slug, catNombre: categorias.nombre })
      .from(foros)
      .innerJoin(categorias, eq(categorias.id, foros.categoriaId))
      .where(eq(foros.slug, String(req.params.slug)))
      .get();
    if (!foro) throw new ErrorApi(404, "NO_ENCONTRADO", "No encontramos este foro.");

    // Cursor (fecha, id): dos historias con la misma fecha no se saltan entre páginas (D-67).
    const antesDe = typeof req.query.antesDe === "string" ? req.query.antesDe : undefined;
    const antesId = typeof req.query.antesId === "string" ? req.query.antesId : undefined;
    const cursor = antesDe
      ? antesId
        ? or(lt(publicaciones.creadoEn, antesDe), and(eq(publicaciones.creadoEn, antesDe), lt(publicaciones.id, antesId)))
        : lt(publicaciones.creadoEn, antesDe)
      : undefined;
    const raices = (await consultaFilas()
      .where(and(eq(publicaciones.foroId, foro.id), isNull(publicaciones.padreId), cursor))
      .orderBy(desc(publicaciones.creadoEn), desc(publicaciones.id))
      .limit(POR_PAGINA + 1)
      .all()) as Fila[];
    const pagina = raices.slice(0, POR_PAGINA);
    const comentarios = await comentariosDe(pagina.map((p) => p.id), yo);
    const rx = await reaccionesDe(pagina.map((f) => f.id), yo.id);
    const participa = await puedeParticipar(ctx, yo);
    const esPsiVerificado = await respondeSensibles(ctx, yo);
    // D-96: solo un psicólogo verificado ve si puede poner al autor en seguimiento.
    const sigoA = yo.rol === "psicologo" && esPsiVerificado ? await cuentasSeguidasPor(ctx, yo.id) : null;
    const gestion = await gestionDe(yo, []);

    const respuesta: ForoDetalle = {
      foro: { id: foro.id, slug: foro.slug, titulo: foro.titulo, descripcion: foro.descripcion, categoria: { slug: foro.catSlug, nombre: foro.catNombre } },
      historias: pagina.map((h) => ({
        ...aRespuesta(h, yo, rx, gestion),
        esEjemplo: h.esEjemplo,
        ilustracion: h.estado === "visible" ? (h.ilustracion as IdIlustracion | null) : null,
        preferencia: h.preferencia,
        respuestas: comentarios.get(h.id)!.comentarios,
        totalComentarios: comentarios.get(h.id)!.total,
        puedeResponder: puedeResponderA(h, participa, esPsiVerificado),
        puedeReaccionar: h.estado === "visible" && participa && h.preferencia !== "solo_lectura",
        ...(sigoA && esSeguible({ id: h.autorId, rol: h.rol, rangoEdad: h.rangoEdad }, yo.id)
          ? { seguimientoAutor: sigoA.has(h.autorId) ? ("activo" as const) : ("disponible" as const) }
          : {}),
      })),
      hayMas: raices.length > POR_PAGINA,
    };
    res.json(respuesta);
  });

  // ---------- «Ver más comentarios» (D-67) ----------
  r.get("/publicaciones/:id/comentarios", exigirSesion, async (req, res) => {
    const yo = usuarioDe(res)!;
    const historia = await ctx.bd.select({ id: publicaciones.id, padreId: publicaciones.padreId }).from(publicaciones).where(eq(publicaciones.id, String(req.params.id))).get();
    if (!historia || historia.padreId !== null) throw new ErrorApi(404, "NO_ENCONTRADO", "No encontramos esta historia.");
    const desde = Math.max(0, Math.min(10_000, Number.parseInt(String(req.query.desde ?? "0"), 10) || 0));
    const { comentarios, hayMas } = (await comentariosDe([historia.id], yo, desde)).get(historia.id)!;
    const respuesta: PaginaComentarios = { comentarios, hayMas };
    res.json(respuesta);
  });

  r.post("/publicaciones", exigirSesion, async (req, res) => {
    const yo = usuarioDe(res)!;
    const datos = EsquemaPublicar.parse(req.body);
    const foro = await ctx.bd.select({ id: foros.id }).from(foros).where(eq(foros.id, datos.foroId)).get();
    if (!foro) throw new ErrorApi(404, "NO_ENCONTRADO", "No encontramos este foro.");

    // Historias: solo usuarios. Respuestas: usuarios y psicólogos verificados (SRS §3).
    const padre = datos.padreId
      ? await ctx.bd.select().from(publicaciones).where(and(eq(publicaciones.id, datos.padreId), eq(publicaciones.foroId, foro.id))).get()
      : null;
    if (datos.padreId) {
      if (!padre || padre.padreId !== null) throw new ErrorApi(404, "NO_ENCONTRADO", "No encontramos la historia a la que respondes.");
      const esPsiVerificado = await respondeSensibles(ctx, yo);
      if (!puedeResponderA(padre, await puedeParticipar(ctx, yo), esPsiVerificado)) {
        throw new ErrorApi(403, "SIN_PERMISO", "Esta historia no recibe respuestas de tu cuenta.");
      }
    } else if (yo.rol !== "usuario") {
      throw new ErrorApi(403, "SIN_PERMISO", "Esta acción no está disponible para tu cuenta.");
    }
    // RF-46: las ilustraciones acompañan historias, no comentarios.
    if (padre && datos.ilustracion) throw new ErrorApi(422, "SOLO_HISTORIAS", "Solo las historias pueden llevar una ilustración.");
    // D-66: se responde a un comentario visible de la misma historia; no se anida más.
    if (datos.respondeAId) {
      const comentario = padre
        ? await ctx.bd.select().from(publicaciones).where(and(eq(publicaciones.id, datos.respondeAId), eq(publicaciones.padreId, padre.id))).get()
        : undefined;
      if (!comentario || comentario.respondeAId !== null || comentario.estado !== "visible") {
        throw new ErrorApi(404, "NO_ENCONTRADO", "No encontramos el comentario al que respondes.");
      }
    }
    const respondeAId = datos.respondeAId ?? null;

    // RF-35: límites de publicaciones y de análisis por cuenta (sin bloquear nunca una crisis, RN-07).
    let limitePublicar: unknown = null;
    try {
      limitador.comprobar(`publicar:${yo.id}`, limites.publicacionesPorHora, HORA, mensajePublicar);
    } catch (e) {
      limitePublicar = e;
    }

    const padreId = padre?.id ?? null;
    const publicar = async (opciones: { sensible?: boolean; reescrita?: boolean; fuente: "principal" | "respaldo" }) => {
      const id = randomUUID();
      const creadoEn = ctx.ahora().toISOString();
      const sensible = opciones.sensible ?? false;
      await ctx.bd
        .insert(publicaciones)
        .values({
          id,
          foroId: foro.id,
          autorId: yo.id,
          padreId,
          respondeAId,
          contenido: datos.texto,
          ilustracion: padreId ? null : (datos.ilustracion ?? null),
          fuenteClasificacion: opciones.fuente,
          sensible,
          preferencia: padreId ? "todo" : (datos.preferencia ?? "todo"),
          reescrita: opciones.reescrita ?? false,
          creadoEn,
        })
        .run();
      limitador.registrar(`publicar:${yo.id}`);
      if (padreId) await avisarComentario(ctx, { foroId: foro.id, padreId, respondeAId, autorId: yo.id, alias: yo.alias });
      const base: RespuestaPublica = {
        id,
        alias: yo.alias,
        contenido: datos.texto,
        creadoEn,
        sensible,
        estado: "visible",
        esMia: true,
        esPsicologo: yo.rol === "psicologo",
        esEquipo: yo.rol === "admin",
        reescrita: opciones.reescrita ?? false,
        reacciones: reaccionesVacias(),
        puedeEliminar: true,
      };
      const historia: HistoriaPublica | RespuestaPublica = padreId
        ? base
        : {
            ...base,
            esEjemplo: false,
            ilustracion: datos.ilustracion ?? null,
            preferencia: datos.preferencia ?? "todo",
            respuestas: [],
            totalComentarios: 0,
            puedeResponder: !sensible && (datos.preferencia ?? "todo") === "todo",
            puedeReaccionar: (datos.preferencia ?? "todo") !== "solo_lectura",
          };
      const historiaOComentario: HistoriaPublica | RespuestaPublica | ComentarioPublico = padreId && !respondeAId ? { ...base, respuestas: [] } : historia;
      const respuesta: RespuestaPublicar = { estado: "publicada", historia: historiaOComentario, padreId, respondeAId };
      res.status(201).json(respuesta);
    };

    // RF-14: «Usar sugerencia» solo publica el texto exacto que el filtro propuso a esta persona.
    if (datos.confirmacion === "usar_sugerencia") {
      if (limitePublicar !== null) throw limitePublicar;
      const pendiente = datos.idSugerencia ? sugerencias.get(datos.idSugerencia) : undefined;
      const valida =
        pendiente &&
        pendiente.autorId === yo.id &&
        pendiente.foroId === foro.id &&
        pendiente.padreId === padreId &&
        pendiente.respondeAId === respondeAId &&
        pendiente.vence > ctx.ahora().getTime() &&
        pendiente.texto === datos.texto;
      if (!valida) {
        throw new ErrorApi(409, "SUGERENCIA_NO_DISPONIBLE", "Esa sugerencia ya no está disponible. Vuelve a publicar tu texto para revisarlo.");
      }
      sugerencias.delete(datos.idSugerencia!);
      // Aun así, la sugerencia vuelve a pasar por las reglas locales de crisis y de datos.
      if (detectarDatos(datos.texto).length === 0 && evaluarLocal(datos.texto).crisis.length === 0) {
        await publicar({ reescrita: true, fuente: "principal" });
        return;
      }
    }

    if (limitePublicar !== null) {
      if (datos.confirmacion !== "publicar_con_aviso" && evaluarLocal(datos.texto).crisis.length > 0) {
        await registrarEvento(ctx, { tipo: "crisis detectada", actor: "sistema", objetoTipo: "foro", objetoId: foro.id });
        const respuesta: RespuestaPublicar = { estado: "crisis", lineas: lineasAyuda(ctx.parametros) };
        res.status(200).json(respuesta);
        return;
      }
      throw limitePublicar;
    }

    // El servidor clasifica siempre: el cliente no puede saltarse el filtro (RT-09).
    const resultado = await analizarConCupo(ctx, yo, datos.texto, { exigirCupo: true });

    if (resultado.fuente === "respaldo" && (resultado.clasificacion === "SEGURO" || resultado.clasificacion === "REQUIERE_REESCRITURA")) {
      await registrarEvento(ctx, { tipo: "respaldo local usado", actor: "sistema", objetoTipo: "foro", objetoId: foro.id });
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
          await publicar({ sensible: true, fuente: resultado.fuente });
          return;
        }
        await registrarEvento(ctx, { tipo: "crisis detectada", actor: "sistema", objetoTipo: "foro", objetoId: foro.id });
        respuesta = { estado: "crisis", lineas: lineasAyuda(ctx.parametros) };
        res.status(200).json(respuesta);
        return;
      }
      case "DATOS_IDENTIFICABLES": {
        await registrarEvento(ctx, { tipo: "datos identificables detectados", actor: "sistema", objetoTipo: "foro", objetoId: foro.id });
        respuesta = { estado: "datos_identificables", tipos: resultado.detalles };
        res.status(200).json(respuesta);
        return;
      }
      case "REQUIERE_REESCRITURA": {
        await registrarEvento(ctx, { tipo: "filtro activado", actor: "sistema", objetoTipo: "foro", objetoId: foro.id });
        let idSugerencia: string | null = null;
        if (resultado.reescritura) {
          idSugerencia = randomUUID();
          sugerencias.set(idSugerencia, {
            autorId: yo.id,
            foroId: foro.id,
            padreId,
            respondeAId,
            texto: resultado.reescritura,
            vence: ctx.ahora().getTime() + VIGENCIA_SUGERENCIA_MS,
          });
        }
        respuesta = { estado: "requiere_decision", motivo: resultado.motivo, sugerencia: resultado.reescritura, idSugerencia };
        res.status(200).json(respuesta);
        return;
      }
      case "SEGURO":
        await publicar({ fuente: resultado.fuente });
    }
  });

  // ---------- Novedades (RF-45): 20 historias visibles más recientes de todos los foros ----------
  r.get("/novedades", exigirSesion, async (_req, res) => {
    const yo = usuarioDe(res)!;
    const filas = await ctx.bd
      .select({
        id: publicaciones.id,
        alias: usuarios.alias,
        contenido: publicaciones.contenido,
        creadoEn: publicaciones.creadoEn,
        sensible: publicaciones.sensible,
        esEjemplo: publicaciones.esEjemplo,
        ilustracion: publicaciones.ilustracion,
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
    const novedades: Novedad[] = filas.map(({ autorId, foroSlug, foroTitulo, ilustracion, ...n }) => ({
      ...n,
      ilustracion: ilustracion as IdIlustracion | null,
      esMia: autorId === yo.id,
      foro: { slug: foroSlug, titulo: foroTitulo },
    }));
    res.json(novedades);
  });

  // ---------- Reacciones (RF-12) ----------
  const publicacionVisible = (id: string) =>
    ctx.bd.select().from(publicaciones).where(and(eq(publicaciones.id, id), eq(publicaciones.estado, "visible"))).get();

  const responderReacciones = async (publicacionId: string, yoId: string) => (await reaccionesDe([publicacionId], yoId)).get(publicacionId)!;

  r.put("/publicaciones/:id/reacciones/:tipo", exigirSesion, async (req, res) => {
    const yo = usuarioDe(res)!;
    const tipo = String(req.params.tipo) as TipoReaccion;
    if (!TIPOS_REACCION.includes(tipo)) throw new ErrorApi(404, "NO_ENCONTRADO", "Ese gesto no existe.");
    const pub = await publicacionVisible(String(req.params.id));
    if (!pub) throw new ErrorApi(404, "NO_ENCONTRADO", "No encontramos esta publicación.");
    if (!(await puedeParticipar(ctx, yo))) throw new ErrorApi(403, "SIN_PERMISO", "Esta acción no está disponible para tu cuenta.");
    const raiz = pub.padreId ? await ctx.bd.select().from(publicaciones).where(eq(publicaciones.id, pub.padreId)).get() : pub;
    if (raiz?.preferencia === "solo_lectura") throw new ErrorApi(403, "SIN_PERMISO", "Quien la escribió solo quiere que la lean.");
    const nueva = await ctx.bd.insert(reacciones).values({ publicacionId: pub.id, usuarioId: yo.id, tipo }).onConflictDoNothing().run();
    if (nueva.rowsAffected > 0) {
      await avisarGesto(ctx, pub.id, yo.id);
      await gotaPorGesto(ctx, yo, pub); // RN-22: cuidar riega el jardín
    }
    res.json(await responderReacciones(pub.id, yo.id));
  });

  r.delete("/publicaciones/:id/reacciones/:tipo", exigirSesion, async (req, res) => {
    const yo = usuarioDe(res)!;
    const tipo = String(req.params.tipo) as TipoReaccion;
    if (!TIPOS_REACCION.includes(tipo)) throw new ErrorApi(404, "NO_ENCONTRADO", "Ese gesto no existe.");
    await ctx.bd
      .delete(reacciones)
      .where(and(eq(reacciones.publicacionId, String(req.params.id)), eq(reacciones.usuarioId, yo.id), eq(reacciones.tipo, tipo)))
      .run();
    await quitarGotaPorGesto(ctx, yo.id, String(req.params.id));
    res.json(await responderReacciones(String(req.params.id), yo.id));
  });

  // ---------- Preferencia de interacción (RF-11): solo el autor la cambia ----------
  // ---------- Eliminar una historia, un comentario o una respuesta (D-99) ----------
  r.delete("/publicaciones/:id", exigirSesion, async (req, res) => {
    const yo = usuarioDe(res)!;
    const pub = await ctx.bd
      .select({ id: publicaciones.id, autorId: publicaciones.autorId, foroId: publicaciones.foroId, padreId: publicaciones.padreId, respondeAId: publicaciones.respondeAId, estado: publicaciones.estado })
      .from(publicaciones)
      .where(eq(publicaciones.id, String(req.params.id)))
      .get();
    if (!pub || pub.estado === "eliminada") throw new ErrorApi(404, "NO_ENCONTRADO", "No encontramos esta publicación; quizá ya se eliminó.");
    const g = await gestionDe(yo, pub.padreId ? [pub.padreId] : []);
    // puedeModerar cubre al admin y a quien modera el foro sin ser el autor (RN-13).
    const permitido = puedeEliminar(pub, yo, g) && (pub.autorId === yo.id || (pub.padreId !== null && g.autoresHistoria.get(pub.padreId) === yo.id) || (await puedeModerar(ctx, yo, pub.foroId, pub.autorId)));
    if (!permitido) throw new ErrorApi(403, "SIN_PERMISO", "Solo quien lo escribió, quien escribió la historia o el equipo de moderación pueden eliminarlo.");

    let resultado: ResultadoEliminar["resultado"] = "borrada";
    await ctx.bd.transaction(async (tx) => {
      if (pub.padreId === null) {
        // Una historia se va con todo lo que cuelga de ella. Gestos y reportes se borran en cascada.
        await tx.delete(publicaciones).where(eq(publicaciones.padreId, pub.id)).run();
        await tx.delete(publicaciones).where(eq(publicaciones.id, pub.id)).run();
        return;
      }
      const respuestasDeOtros = pub.respondeAId === null ? await tx.select({ n: count() }).from(publicaciones).where(eq(publicaciones.respondeAId, pub.id)).get() : null;
      if (respuestasDeOtros && respuestasDeOtros.n > 0) {
        // Las respuestas de otras personas se quedan; del comentario no queda el texto (RN-01).
        await tx.update(publicaciones).set({ estado: "eliminada", contenido: "", motivoEstado: null, sensible: false, reescrita: false }).where(eq(publicaciones.id, pub.id)).run();
        await tx.delete(reacciones).where(eq(reacciones.publicacionId, pub.id)).run();
        await tx.delete(reportes).where(eq(reportes.publicacionId, pub.id)).run();
        resultado = "reemplazada";
        return;
      }
      await tx.delete(publicaciones).where(eq(publicaciones.id, pub.id)).run();
      // Si era la última respuesta de un comentario ya eliminado, ese aviso tampoco hace falta.
      if (pub.respondeAId) {
        const padre = await tx.select({ estado: publicaciones.estado }).from(publicaciones).where(eq(publicaciones.id, pub.respondeAId)).get();
        const quedan = (await tx.select({ n: count() }).from(publicaciones).where(eq(publicaciones.respondeAId, pub.respondeAId)).get())!.n;
        if (padre?.estado === "eliminada" && quedan === 0) await tx.delete(publicaciones).where(eq(publicaciones.id, pub.respondeAId)).run();
      }
    });
    // Si lo elimina otra persona queda en la auditoría (sin el texto); lo que alguien borra de lo suyo, no.
    if (pub.autorId !== yo.id) {
      await registrarEvento(ctx, { tipo: "contenido eliminado", actor: yo.alias, objetoTipo: pub.padreId ? "comentario" : "historia", objetoId: pub.id });
    }
    const r: ResultadoEliminar = { resultado };
    res.json(r);
  });

  r.patch("/publicaciones/:id/preferencia", exigirSesion, async (req, res) => {
    const yo = usuarioDe(res)!;
    const { preferencia } = EsquemaPreferencia.parse(req.body);
    const pub = await ctx.bd.select().from(publicaciones).where(eq(publicaciones.id, String(req.params.id))).get();
    if (!pub || pub.autorId !== yo.id || pub.padreId !== null) throw new ErrorApi(404, "NO_ENCONTRADO", "No encontramos esa historia entre las tuyas.");
    await ctx.bd.update(publicaciones).set({ preferencia }).where(eq(publicaciones.id, pub.id)).run();
    res.json({ preferencia });
  });

  // ---------- Reportes (RF-24) y ocultamiento provisional (RF-25) ----------
  r.post("/publicaciones/:id/reportes", exigirSesion, async (req, res) => {
    const yo = usuarioDe(res)!;
    const { motivo } = EsquemaReporte.parse(req.body);
    if (yo.rol === "psicologo" && !(await esPsicologoVerificado(ctx, yo.id))) {
      throw new ErrorApi(403, "SIN_PERMISO", "Esta acción no está disponible para tu cuenta.");
    }
    const pub = await ctx.bd.select().from(publicaciones).where(eq(publicaciones.id, String(req.params.id))).get();
    if (!pub) throw new ErrorApi(404, "NO_ENCONTRADO", "No encontramos esta publicación.");
    if (pub.autorId === yo.id) throw new ErrorApi(422, "PROPIO", "No puedes reportar algo que escribiste tú.");

    // RN-14: un reporte por cuenta y contenido; repetir no suma ni consume cupo.
    const ya = await ctx.bd
      .select({ id: reportes.id })
      .from(reportes)
      .where(and(eq(reportes.publicacionId, pub.id), eq(reportes.reportanteId, yo.id)))
      .get();
    if (ya) {
      res.json({ yaReportado: true });
      return;
    }
    limitador.consumir(`reportar:${yo.id}`, limites.reportesPorDia, DIA, mensajeReportes);
    await ctx.bd.insert(reportes).values({ id: randomUUID(), publicacionId: pub.id, reportanteId: yo.id, motivo, creadoEn: ctx.ahora().toISOString() }).run();

    const cuentas = (
      await ctx.bd
        .select({ n: countDistinct(reportes.reportanteId) })
        .from(reportes)
        .where(and(eq(reportes.publicacionId, pub.id), eq(reportes.resuelto, false)))
        .get()
    )!.n;
    if (pub.estado === "visible" && cuentas >= moderacion.umbralReportes) {
      await ctx.bd
        .update(publicaciones)
        .set({ estado: "oculta_provisional", motivoEstado: "Reportes de la comunidad" })
        .where(eq(publicaciones.id, pub.id))
        .run();
      await registrarEvento(ctx, {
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
