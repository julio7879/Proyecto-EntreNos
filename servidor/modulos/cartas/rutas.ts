// Cartas a un desconocido (D-81, D-90, RN-23; RF-56, RF-57). Es la única vía de texto entre dos personas
// fuera de los foros, así que va muy cuidada: sin alias, reparto por grupo de edad, una sola respuesta,
// filtro en todo lo que se escribe, nada de invitaciones a hablar por fuera y reporte con revisión del admin.
import { randomUUID } from "node:crypto";
import { and, asc, count, desc, eq, inArray, isNull, ne, or } from "drizzle-orm";
import { Router, type Request, type Response } from "express";
import type { Contexto } from "../../contexto.ts";
import { enSerie } from "../../db/conexion.ts";
import { cartasDesconocido, notificaciones, perfilesPsicologo, reportesCarta } from "../../db/esquema.ts";
import { ErrorApi } from "../../errores.ts";
import {
  CARTAS_ESCRITAS_POR_DIA,
  CARTAS_RECIBIDAS_POR_DIA,
  DIAS_DE_PAUSA,
  OCULTACIONES_PARA_PAUSA,
  EsquemaCarta,
  EsquemaMotivoModeracion,
  EsquemaReporteCarta,
  type CartaEscrita,
  type CartaRecibida,
  type CartaReportada,
  type MotivoReporte,
  type PermisoCartas,
  type RespuestaEnvioCarta,
} from "../../compartido/esquemas.ts";
import { DIA, mensajeReportes } from "../../middleware/limites.ts";
import { exigirRol, exigirSesion, usuarioDe } from "../../middleware/sesion.ts";
import { registrarEvento } from "../auditoria/registrar.ts";
import { esPsicologoVerificado } from "../comunidad/permisos.ts";
import { analizarConCupo } from "../filtro/cupo.ts";
import type { UsuarioSesion } from "../identidad/sesiones.ts";
import { diaColombia, sumarGota } from "../jardin/gotas.ts";

type Grupo = "menor" | "adulto" | "psicologo";

/**
 * Invitaciones a seguir hablando por fuera de EntreNos: el patrón clásico de quien busca contactar a un menor.
 * Se revisa sin tildes ni mayúsculas.
 */
const INVITACION_CONTACTO = [
  /\b(insta|instagram|ig|tiktok|snap|snapchat|discord|telegram|whatsapp|wasap|wpp|wsp|wsap|whats|guasap|facebook|face|fb|twitter|threads|kik|line|signal|tlg|tg|dc)\b/,
  /\b(escribeme|buscame|agregame|anademe|sigueme|contactame|hablame|llamame|textea(me)?)\b/,
  /\b(mi (numero|cel|celular|correo|mail|usuario|user|nick|arroba|tlg|tg|wsp|wpp|ig|insta|snap|discord|telegram))\b/,
  /\b(hablemos|sigamos hablando|sigamos en contacto|nos escribimos|nos vemos|veamonos|conozcamonos)\b/,
  // Revisión de seguridad (post J17): mensajes directos y «pásame tu…».
  /\b(dm|md|inbox)\b/,
  /\b(al|por|x|en el) (priv|privado|dm|md|inbox|interno)\b/,
  /\b(mandame|enviame|pasame|dame|escribeme)( un| una| tu| el)? (mensaje|mensajito|msj|numero|cel|correo|user|usuario|contacto)\b/,
  /\b(cual es|tienes|tenes) (tu )?(numero|cel|correo|user|usuario|insta|ig|whatsapp|wsp|wpp|telegram|tlg|discord|snap)\b/,
  // Alusiones a una red sin nombrarla: «la app del fantasmita amarillo», «el pajarito azul», «por otra app».
  /\b(app|red|aplicacion)\b.{0,25}\b(fantasm|pajar|camarit|logo|amarill|azul)/,
  /\bfantasm\w* amarill/,
  /\b(por|en) (otra|otro) (app|red|aplicacion|chat|sitio|medio)\b/,
  /\b(por fuera|fuera de (aqui|aca|entrenos|esta app|la app))\b/,
];
/** Plataformas con nombre largo y distintivo: se buscan también en el texto «pegado» («i n s t a g r a m», «d1sc0rd»). */
const PLATAFORMAS_PEGADAS = ["instagram", "tiktok", "snapchat", "discord", "telegram", "whatsapp", "facebook", "twitter"];
const LEET: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", $: "s" };
/** Letras de otros alfabetos que se ven iguales a las latinas («іnstа» con і y а cirílicas). */
const PARECIDAS: Record<string, string> = {
  а: "a", в: "b", е: "e", ё: "e", к: "k", м: "m", н: "h", о: "o", р: "p", с: "c", т: "t", у: "y", х: "x", і: "i", ї: "i", ј: "j", ѕ: "s", ԁ: "d", ԛ: "q", ԝ: "w", г: "r",
  α: "a", β: "b", ε: "e", η: "n", ι: "i", κ: "k", ν: "v", ο: "o", ρ: "p", τ: "t", υ: "u", χ: "x", ω: "w", ѡ: "w",
};
/** Une las letras sueltas: «b u s c a m e» → «buscame». */
const unirLetrasSueltas = (t: string) => t.replace(/(?:\b[a-z]\b[\s.\-_*]*){3,}/g, (m) => `${m.replace(/[^a-z]/g, "")} `);
/** Usuarios de redes escritos tal cual: «juanito_23», «luna.23», «sol123». */
const PARECE_USUARIO = [/\b[a-z][a-z0-9.]*_[a-z0-9_.]+\b/, /\b[a-z]{3,}[._]?\d{2,}\b/];
export function invitaAContacto(texto: string) {
  const t = texto
    .normalize("NFKC") // letras «decoradas» o de ancho completo: «𝐢𝐧𝐬𝐭𝐚», «ｉｎｓｔａ»
    .replace(/[\u200b-\u200d\u2060\ufeff\u00ad]/g, "") // caracteres invisibles entre letras
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[\u0370-\u03ff\u0400-\u052f]/g, (c) => PARECIDAS[c] ?? c);
  if (PARECE_USUARIO.some((r) => r.test(t))) return true;
  const sinLeet = t.replace(/[01345@$7]/g, (c) => LEET[c] ?? c);
  const variantes = [t, sinLeet, unirLetrasSueltas(sinLeet)];
  if (variantes.some((v) => INVITACION_CONTACTO.some((r) => r.test(v)))) return true;
  // Panel de usuarios (J17): quien quiere evadir la regla separa las letras, usa números o alude a la red sin nombrarla.
  const pegado = sinLeet.replace(/[^a-z]/g, "");
  if (PLATAFORMAS_PEGADAS.some((p) => pegado.includes(p))) return true;
  // Un texto que mezcla letras latinas con otros alfabetos no es una carta normal: se trata como evasión.
  if (/\p{Script=Latin}/u.test(texto) && /[\p{Script=Cyrillic}\p{Script=Greek}]/u.test(texto)) return true;
  return /\b(mi )?(user|usuario)\b.{0,30}\b(red|app|aplicacion)\b/.test(sinLeet);
}

/** RN-23: quién puede recibir cartas de quién. */
const PUEDE_RECIBIR_DE: Record<Grupo, Grupo[]> = {
  menor: ["menor", "psicologo"],
  adulto: ["adulto", "psicologo"],
  psicologo: ["menor", "adulto", "psicologo"],
};

export function rutasCartas(ctx: Contexto) {
  const r = Router();
  const limitador = ctx.limitador!;
  const { limites } = ctx.parametros;

  /** Solo personas de la comunidad y psicólogos verificados; nunca el admin ni un psicólogo pendiente. */
  async function grupoDe(u: UsuarioSesion): Promise<Grupo> {
    if (u.rol === "psicologo" && (await esPsicologoVerificado(ctx, u.id))) return "psicologo";
    if (u.rol === "usuario") return u.rangoEdad === "14_17" ? "menor" : "adulto";
    throw new ErrorApi(403, "SIN_PERMISO", "Las cartas son para la comunidad y los psicólogos verificados.");
  }
  const yoYGrupo = async (res: Response) => {
    const yo = usuarioDe(res)!;
    return { yo, grupo: await grupoDe(yo) };
  };

  /** Revisa un texto que va a leer otra persona. Devuelve por qué no puede enviarse, o null si puede. */
  async function revisar(yo: UsuarioSesion, texto: string, objeto: string): Promise<Exclude<RespuestaEnvioCarta, { estado: "enviada" }> | null> {
    const r = await analizarConCupo(ctx, yo, texto, { exigirCupo: true });
    if (r.clasificacion === "RIESGO_DE_CRISIS") {
      // Una carta en crisis no se entrega a un desconocido: primero la ayuda (RN-07).
      await registrarEvento(ctx, { tipo: "crisis detectada", actor: "sistema", objetoTipo: objeto });
      return { estado: "crisis" };
    }
    if (r.clasificacion === "DATOS_IDENTIFICABLES") {
      await registrarEvento(ctx, { tipo: "datos identificables detectados", actor: "sistema", objetoTipo: objeto });
      return { estado: "datos_identificables", tipos: r.detalles };
    }
    if (invitaAContacto(texto)) {
      await registrarEvento(ctx, { tipo: "datos identificables detectados", actor: "sistema", objetoTipo: objeto, motivo: "invitación a contacto privado" });
      return { estado: "contacto_privado" };
    }
    if (r.clasificacion === "REQUIERE_REESCRITURA") {
      await registrarEvento(ctx, { tipo: "filtro activado", actor: "sistema", objetoTipo: objeto });
      return { estado: "requiere_cambios", motivo: r.motivo, sugerencia: r.reescritura };
    }
    return null;
  }

  const avisar = (usuarioId: string, tipo: "carta_gesto" | "carta_respuesta", texto: string) =>
    ctx.bd.insert(notificaciones).values({ id: randomUUID(), usuarioId, tipo, texto, enlace: "/cartas", creadoEn: ctx.ahora().toISOString() }).run();

  /** D-91: con 2 textos propios ocultados por el admin, 30 días sin escribir cartas ni respuestas desde la última ocultación. */
  async function permiso(usuarioId: string): Promise<PermisoCartas> {
    const propias = (
      await ctx.bd
        .select({ en: cartasDesconocido.ocultadaPorAdminEn })
        .from(cartasDesconocido)
        .where(and(eq(cartasDesconocido.autorId, usuarioId), eq(cartasDesconocido.estado, "oculta")))
        .all()
    ).map((x) => x.en);
    const respuestas = (
      await ctx.bd
        .select({ en: cartasDesconocido.respuestaOcultadaPorAdminEn })
        .from(cartasDesconocido)
        .where(and(eq(cartasDesconocido.destinatarioId, usuarioId), eq(cartasDesconocido.respuestaEstado, "oculta")))
        .all()
    ).map((x) => x.en);
    const fechas = [...propias, ...respuestas].filter((x): x is string => x !== null).sort();
    if (fechas.length < OCULTACIONES_PARA_PAUSA) return { puedeEscribir: true, hasta: null };
    const hasta = new Date(new Date(fechas[fechas.length - 1]!).getTime() + DIAS_DE_PAUSA * 86_400_000);
    return hasta > ctx.ahora() ? { puedeEscribir: false, hasta: hasta.toISOString() } : { puedeEscribir: true, hasta: null };
  }
  const exigirPermiso = async (usuarioId: string) => {
    const p = await permiso(usuarioId);
    if (!p.puedeEscribir) {
      const fecha = new Date(p.hasta!).toLocaleDateString("es-CO", { timeZone: "America/Bogota", day: "numeric", month: "long" });
      throw new ErrorApi(403, "CARTAS_EN_PAUSA", `Por ahora no puedes escribir cartas ni respuestas: el equipo ocultó dos textos tuyos. Podrás volver a escribir el ${fecha}. Mientras tanto, puedes recibir cartas y usar el resto de EntreNos.`);
    }
  };

  r.get("/cartas/permiso", exigirSesion, async (_req, res) => {
    const { yo } = await yoYGrupo(res);
    res.json(await permiso(yo.id));
  });

  const escritasHoy = async (autorId: string) =>
    (
      await ctx.bd
        .select({ n: count() })
        .from(cartasDesconocido)
        .where(and(eq(cartasDesconocido.autorId, autorId), eq(cartasDesconocido.diaEscrita, diaColombia(ctx.ahora()))))
        .get()
    )!.n;

  // ---------- Escribir (RF-56) ----------
  r.post("/cartas", exigirSesion, async (req, res) => {
    const { yo, grupo } = await yoYGrupo(res);
    const { texto } = EsquemaCarta.parse(req.body);
    await exigirPermiso(yo.id);
    const exigirTope = async () => {
      if ((await escritasHoy(yo.id)) >= CARTAS_ESCRITAS_POR_DIA) throw new ErrorApi(429, "LIMITE", "Hoy ya escribiste tres cartas. Mañana puedes escribir más.");
    };
    await exigirTope();
    const problema = await revisar(yo, texto, "carta");
    if (problema) {
      res.json(problema satisfies RespuestaEnvioCarta);
      return;
    }
    const quedanHoy = await enSerie(`cartas:${yo.id}`, async () => {
      await exigirTope();
      await exigirPermiso(yo.id);
      await ctx.bd
        .insert(cartasDesconocido)
        .values({ id: randomUUID(), autorId: yo.id, grupoAutor: grupo, contenido: texto, diaEscrita: diaColombia(ctx.ahora()), creadoEn: ctx.ahora().toISOString() })
        .run();
      return CARTAS_ESCRITAS_POR_DIA - (await escritasHoy(yo.id));
    });
    const respuesta: RespuestaEnvioCarta = { estado: "enviada", quedanHoy };
    res.status(201).json(respuesta);
  });

  r.get("/cartas/mias", exigirSesion, async (_req, res) => {
    const { yo } = await yoYGrupo(res);
    const filas = await ctx.bd.select().from(cartasDesconocido).where(eq(cartasDesconocido.autorId, yo.id)).orderBy(desc(cartasDesconocido.creadoEn)).all();
    const lista: CartaEscrita[] = [];
    for (const c of filas) {
      lista.push({
        respuestaDePsicologo: c.respuesta !== null && c.destinatarioId !== null && (await esPsicologoVerificado(ctx, c.destinatarioId)),
        id: c.id,
        contenido: c.contenido,
        creadoEn: c.creadoEn,
        estado: c.estado,
        entregada: c.entregadaEn !== null,
        gesto: c.gesto,
        respuesta: c.respuestaEstado === "visible" ? c.respuesta : null,
        respuestaEstado: c.respuestaEstado,
      });
    }
    res.json(lista);
  });

  // ---------- Recibir (RF-56, RN-23; G-39) ----------
  const aRecibida = async (c: typeof cartasDesconocido.$inferSelect): Promise<CartaRecibida> => ({
    id: c.id,
    contenido: c.estado === "visible" ? c.contenido : "",
    entregadaEn: c.entregadaEn!,
    // Solo si sigue verificado: si el admin lo rechazó después, la etiqueta ya no sería cierta.
    esDePsicologo: c.grupoAutor === "psicologo" && (await esPsicologoVerificado(ctx, c.autorId)),
    estado: c.estado,
    gesto: c.gesto,
    respuesta: c.respuesta,
  });

  r.post("/cartas/recibir", exigirSesion, async (_req, res) => {
    const { yo, grupo } = await yoYGrupo(res);
    const hoy = diaColombia(ctx.ahora());
    const recibidasHoy = await ctx.bd
      .select()
      .from(cartasDesconocido)
      .where(and(eq(cartasDesconocido.destinatarioId, yo.id), eq(cartasDesconocido.diaEntrega, hoy)))
      .all();
    if (recibidasHoy.length >= CARTAS_RECIBIDAS_POR_DIA) {
      res.json({ carta: await aRecibida(recibidasHoy[0]!), mensaje: "Hoy ya recibiste una carta. Mañana puedes pedir otra." });
      return;
    }
    // Se toman las 20 más antiguas elegibles y se elige una al azar: nadie espera indefinidamente ni se adivina el orden.
    const candidatas = await ctx.bd
      .select()
      .from(cartasDesconocido)
      .where(
        and(
          isNull(cartasDesconocido.destinatarioId),
          // Si quien la recibió antes eliminó su cuenta, destinatarioId queda en NULL pero entregadaEn sigue llena: no vuelve a repartirse.
          isNull(cartasDesconocido.entregadaEn),
          eq(cartasDesconocido.estado, "visible"),
          ne(cartasDesconocido.autorId, yo.id),
          inArray(cartasDesconocido.grupoAutor, PUEDE_RECIBIR_DE[grupo]),
          // Una carta «de psicólogo» solo se reparte si su autor sigue verificado (un rechazo posterior la detiene).
          or(
            ne(cartasDesconocido.grupoAutor, "psicologo"),
            inArray(
              cartasDesconocido.autorId,
              ctx.bd.select({ id: perfilesPsicologo.usuarioId }).from(perfilesPsicologo).where(eq(perfilesPsicologo.estado, "VERIFICADO")),
            ),
          ),
        ),
      )
      .orderBy(asc(cartasDesconocido.creadoEn))
      .limit(20)
      .all();
    if (candidatas.length === 0) {
      res.json({ carta: null, mensaje: "Hoy no hay cartas para ti; vuelve más tarde." });
      return;
    }
    const elegida = candidatas[Math.floor(Math.random() * candidatas.length)]!;
    const ahora = ctx.ahora().toISOString();
    await ctx.bd.update(cartasDesconocido).set({ destinatarioId: yo.id, entregadaEn: ahora, diaEntrega: hoy }).where(eq(cartasDesconocido.id, elegida.id)).run();
    const c = (await ctx.bd.select().from(cartasDesconocido).where(eq(cartasDesconocido.id, elegida.id)).get())!;
    res.json({ carta: await aRecibida(c), mensaje: null });
  });

  r.get("/cartas/recibidas", exigirSesion, async (_req, res) => {
    const { yo } = await yoYGrupo(res);
    const filas = await ctx.bd.select().from(cartasDesconocido).where(eq(cartasDesconocido.destinatarioId, yo.id)).orderBy(desc(cartasDesconocido.entregadaEn)).all();
    res.json(await Promise.all(filas.map(aRecibida)));
  });

  /** La carta, solo si yo soy quien la recibió y sigue visible. Ajena o inexistente responde igual. */
  async function recibidaPorMi(req: Request, yoId: string) {
    const c = await ctx.bd.select().from(cartasDesconocido).where(eq(cartasDesconocido.id, String(req.params.id))).get();
    if (!c || c.destinatarioId !== yoId) throw new ErrorApi(404, "NO_ENCONTRADO", "No encontramos esa carta.");
    if (c.estado !== "visible") throw new ErrorApi(409, "NO_DISPONIBLE", "Esta carta está en revisión.");
    return c;
  }

  // ---------- Gesto (RF-57, D-90) ----------
  r.put("/cartas/:id/gesto", exigirSesion, async (req, res) => {
    const { yo } = await yoYGrupo(res);
    const c = await recibidaPorMi(req, yo.id);
    if (!c.gesto) {
      await ctx.bd.update(cartasDesconocido).set({ gesto: true }).where(eq(cartasDesconocido.id, c.id)).run();
      await avisar(c.autorId, "carta_gesto", "Tu carta llegó a alguien y le dio un 💚.");
      await sumarGota(ctx, yo, { origen: "gesto", referencia: `gesto-carta:${c.id}` });
    }
    res.json({ gesto: true });
  });

  // ---------- Una sola respuesta (RF-57; G-40) ----------
  r.post("/cartas/:id/respuesta", exigirSesion, async (req, res) => {
    const { yo } = await yoYGrupo(res);
    const c = await recibidaPorMi(req, yo.id);
    if (c.respuesta !== null) throw new ErrorApi(409, "YA_RESPONDIDA", "Ya respondiste esta carta. Cada carta admite una sola respuesta.");
    const { texto } = EsquemaCarta.parse(req.body);
    await exigirPermiso(yo.id);
    const problema = await revisar(yo, texto, "respuesta a carta");
    if (problema) {
      res.json(problema satisfies RespuestaEnvioCarta);
      return;
    }
    // La condición evita dos respuestas si llegan dos peticiones a la vez.
    const hecho = await ctx.bd
      .update(cartasDesconocido)
      .set({ respuesta: texto, respuestaEn: ctx.ahora().toISOString(), respuestaEstado: "visible" })
      .where(and(eq(cartasDesconocido.id, c.id), isNull(cartasDesconocido.respuesta)))
      .run();
    if (hecho.rowsAffected === 0) throw new ErrorApi(409, "YA_RESPONDIDA", "Ya respondiste esta carta. Cada carta admite una sola respuesta.");
    await avisar(c.autorId, "carta_respuesta", "Alguien respondió tu carta.");
    res.status(201).json({ estado: "enviada", quedanHoy: 0 } satisfies RespuestaEnvioCarta);
  });

  // ---------- Reportar (RF-57) ----------
  // Cada texto tiene un solo lector, así que un reporte basta para ocultarlo mientras el admin revisa.
  r.post("/cartas/:id/reportes", exigirSesion, async (req, res) => {
    const { yo } = await yoYGrupo(res);
    const { motivo, objeto } = EsquemaReporteCarta.parse(req.body);
    const c = await ctx.bd.select().from(cartasDesconocido).where(eq(cartasDesconocido.id, String(req.params.id))).get();
    const lector = objeto === "carta" ? c?.destinatarioId : c?.autorId;
    if (!c || lector !== yo.id || (objeto === "respuesta" && c.respuesta === null)) throw new ErrorApi(404, "NO_ENCONTRADO", "No encontramos esa carta.");
    const ya = await ctx.bd
      .select({ id: reportesCarta.id })
      .from(reportesCarta)
      .where(and(eq(reportesCarta.cartaId, c.id), eq(reportesCarta.reportanteId, yo.id), eq(reportesCarta.objeto, objeto)))
      .get();
    if (ya) {
      res.json({ yaReportado: true });
      return;
    }
    limitador.consumir(`reportar:${yo.id}`, limites.reportesPorDia, DIA, mensajeReportes);
    await ctx.bd.insert(reportesCarta).values({ id: randomUUID(), cartaId: c.id, reportanteId: yo.id, objeto, motivo, creadoEn: ctx.ahora().toISOString() }).run();
    await ctx.bd
      .update(cartasDesconocido)
      .set(objeto === "carta" ? { estado: "oculta_provisional" } : { respuestaEstado: "oculta_provisional" })
      .where(eq(cartasDesconocido.id, c.id))
      .run();
    await registrarEvento(ctx, { tipo: "carta ocultada provisionalmente", actor: "comunidad", objetoTipo: objeto === "carta" ? "carta" : "respuesta a carta", objetoId: c.id, motivo });
    res.status(201).json({ yaReportado: false });
  });

  // ---------- Revisión del admin ----------
  r.get("/admin/cartas/reportadas", exigirRol("admin"), async (_req, res) => {
    const reportes = await ctx.bd.select().from(reportesCarta).where(eq(reportesCarta.resuelto, false)).all();
    const ids = [...new Set(reportes.map((x) => x.cartaId))];
    const cartas = ids.length
      ? await ctx.bd
          .select()
          .from(cartasDesconocido)
          .where(inArray(cartasDesconocido.id, ids))
          .all()
      : [];
    const lista: CartaReportada[] = [];
    for (const c of cartas)
      for (const objeto of ["carta", "respuesta"] as const) {
        const propios = reportes.filter((x) => x.cartaId === c.id && x.objeto === objeto);
        if (propios.length === 0) continue;
        const motivos: Partial<Record<MotivoReporte, number>> = {};
        for (const p of propios) motivos[p.motivo as MotivoReporte] = (motivos[p.motivo as MotivoReporte] ?? 0) + 1;
        lista.push({
          id: c.id,
          objeto,
          texto: objeto === "carta" ? c.contenido : (c.respuesta ?? ""),
          estado: objeto === "carta" ? c.estado : (c.respuestaEstado ?? "visible"),
          reportes: propios.length,
          motivos,
          creadoEn: objeto === "carta" ? c.creadoEn : (c.respuestaEn ?? c.creadoEn),
        });
      }
    res.json(lista.sort((a, b) => a.creadoEn.localeCompare(b.creadoEn)));
  });

  function decidir(accion: "ocultar" | "restaurar") {
    return async (req: Request, res: Response) => {
      const admin = usuarioDe(res)!;
      const { motivo } = EsquemaMotivoModeracion.parse(req.body);
      const objeto = req.body?.objeto === "respuesta" ? "respuesta" : "carta";
      const c = await ctx.bd.select().from(cartasDesconocido).where(eq(cartasDesconocido.id, String(req.params.id))).get();
      if (!c) throw new ErrorApi(404, "NO_ENCONTRADO", "No encontramos esa carta.");
      const estado = accion === "ocultar" ? "oculta" : "visible";
      const yaOculta = (objeto === "carta" ? c.estado : c.respuestaEstado) === "oculta";
      const cuando = accion === "ocultar" ? ctx.ahora().toISOString() : null;
      // Quién escribió el texto: el autor de la carta, o quien la recibió si es la respuesta.
      const escritor = objeto === "carta" ? c.autorId : c.destinatarioId;
      const antes = escritor ? (await permiso(escritor)).puedeEscribir : true;
      await ctx.bd
        .update(cartasDesconocido)
        .set(objeto === "carta" ? { estado, ocultadaPorAdminEn: cuando } : { respuestaEstado: estado, respuestaOcultadaPorAdminEn: cuando })
        .where(eq(cartasDesconocido.id, c.id))
        .run();
      if (accion === "ocultar" && escritor && !yaOculta) {
        const ahoraPermiso = await permiso(escritor);
        if (antes && !ahoraPermiso.puedeEscribir) {
          await ctx.bd
            .insert(notificaciones)
            .values({
              id: randomUUID(),
              usuarioId: escritor,
              tipo: "cartas_pausa",
              texto: `El equipo ocultó dos textos tuyos en Cartas. Durante ${DIAS_DE_PAUSA} días no podrás escribir cartas ni respuestas; lo demás sigue igual.`,
              enlace: "/cartas",
              creadoEn: ctx.ahora().toISOString(),
            })
            .run();
          await registrarEvento(ctx, { tipo: "cartas en pausa", actor: admin.alias, objetoTipo: "cuenta", motivo: `${DIAS_DE_PAUSA} días por ${OCULTACIONES_PARA_PAUSA} textos ocultados` });
        } else {
          // D-93: aviso calmado antes de la pausa (sin copiar el texto ni revelar quién reportó).
          const queEs = objeto === "carta" ? "una carta tuya" : "una respuesta tuya en Cartas";
          const detalle = ahoraPermiso.puedeEscribir
            ? ` Si ocurre con ${OCULTACIONES_PARA_PAUSA} textos, la escritura de cartas se pausa ${DIAS_DE_PAUSA} días.`
            : "";
          await ctx.bd
            .insert(notificaciones)
            .values({
              id: randomUUID(),
              usuarioId: escritor,
              tipo: "carta_oculta",
              texto: `El equipo ocultó ${queEs} para cuidar el espacio.${detalle}`,
              enlace: "/cartas",
              creadoEn: ctx.ahora().toISOString(),
            })
            .run();
        }
      }
      await ctx.bd.update(reportesCarta).set({ resuelto: true }).where(and(eq(reportesCarta.cartaId, c.id), eq(reportesCarta.objeto, objeto))).run();
      await registrarEvento(ctx, {
        tipo: accion === "ocultar" ? "carta ocultada" : "carta restaurada",
        actor: admin.alias,
        objetoTipo: objeto === "carta" ? "carta" : "respuesta a carta",
        objetoId: c.id,
        motivo,
      });
      res.json({ estado });
    };
  }
  r.post("/admin/cartas/:id/ocultar", exigirRol("admin"), decidir("ocultar"));
  r.post("/admin/cartas/:id/restaurar", exigirRol("admin"), decidir("restaurar"));

  return r;
}
