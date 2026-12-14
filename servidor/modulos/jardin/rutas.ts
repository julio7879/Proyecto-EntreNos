// El jardín de EntreNos (D-79; RF-52, RF-53, RN-22) y el Frasco de gratitud (D-77, RF-51).
import { randomUUID } from "node:crypto";
import { and, asc, count, desc, eq, gte, isNotNull, like, lt, ne } from "drizzle-orm";
import { Router } from "express";
import type { Contexto } from "../../contexto.ts";
import { foros, gotas, gratitudes, usuarios } from "../../db/esquema.ts";
import { ErrorApi } from "../../errores.ts";
import {
  ETAPAS_JARDIN,
  EsquemaGota,
  EsquemaGratitud,
  EsquemaRanking,
  GRATITUDES_POR_DIA,
  type EstadoJardin,
  type FrascoDelDia,
  type Gratitud,
  type RankingJardin,
  type RespuestaFrasco,
  type RespuestaGota,
} from "../../compartido/esquemas.ts";
import { analizarConCupo } from "../filtro/cupo.ts";
import { exigirSesion, usuarioDe } from "../../middleware/sesion.ts";
import { registrarEvento } from "../auditoria/registrar.ts";
import { diaColombia, gotasDeHoy, lunesColombia, mesColombia, sumarGota } from "./gotas.ts";

export function rutasJardin(ctx: Contexto) {
  const r = Router();

  // ---------- Gotas por check-in y ejercicios (RF-52) ----------
  r.post("/jardin/gotas", exigirSesion, (req, res) => {
    const yo = usuarioDe(res)!;
    const datos = EsquemaGota.parse(req.body);
    const dia = diaColombia(ctx.ahora());
    // Cada juego y el check-in suman una sola vez al día: repetir no riega más.
    const referencia = datos.origen === "checkin" ? `checkin:${dia}` : `ejercicio:${datos.juego}:${dia}`;
    const sumada = sumarGota(ctx, yo, { origen: datos.origen, referencia });
    const respuesta: RespuestaGota = { sumada, misGotasHoy: gotasDeHoy(ctx, yo.id) };
    res.json(respuesta);
  });

  // ---------- Estado del jardín del mes ----------
  r.get("/jardin", exigirSesion, (_req, res) => {
    const yo = usuarioDe(res)!;
    const mes = mesColombia(ctx.ahora());
    const delMes = like(gotas.dia, `${mes}-%`);
    const total = ctx.bd.select({ n: count() }).from(gotas).where(delMes).get()!.n;
    const miAporte = ctx.bd.select({ n: count() }).from(gotas).where(and(delMes, eq(gotas.usuarioId, yo.id))).get()!.n;
    let etapa = 0;
    ETAPAS_JARDIN.forEach((e, i) => {
      if (total >= e.desde) etapa = i;
    });
    const siguiente = ETAPAS_JARDIN[etapa + 1];
    const aparece = ctx.bd.select({ a: usuarios.apareceEnRanking }).from(usuarios).where(eq(usuarios.id, yo.id)).get()!.a;
    const estado: EstadoJardin = {
      mes,
      total,
      etapa,
      nombreEtapa: ETAPAS_JARDIN[etapa]!.nombre,
      faltan: siguiente ? siguiente.desde - total : null,
      miAporte,
      misGotasHoy: gotasDeHoy(ctx, yo.id),
      apareceEnRanking: aparece,
    };
    res.json(estado);
  });

  // ---------- Rankings de la semana (RF-53): voluntario, sin cifras ----------
  r.get("/jardin/ranking", exigirSesion, (_req, res) => {
    const desde = lunesColombia(ctx.ahora());
    const jardineros = ctx.bd
      .select({ alias: usuarios.alias, n: count() })
      .from(gotas)
      .innerJoin(usuarios, eq(usuarios.id, gotas.usuarioId))
      .where(and(gte(gotas.dia, desde), eq(usuarios.apareceEnRanking, true), ne(usuarios.rol, "admin")))
      .groupBy(usuarios.id)
      .orderBy(desc(count()), asc(usuarios.alias))
      .limit(10)
      .all()
      .map((f) => f.alias);
    const porForo = ctx.bd
      .select({ slug: foros.slug, titulo: foros.titulo, n: count() })
      .from(gotas)
      .innerJoin(foros, eq(foros.id, gotas.foroId))
      .where(and(gte(gotas.dia, desde), eq(gotas.origen, "gesto"), isNotNull(gotas.foroId)))
      .groupBy(foros.id)
      .orderBy(desc(count()), asc(foros.titulo))
      .limit(5)
      .all()
      .map(({ slug, titulo }) => ({ slug, titulo }));
    const ranking: RankingJardin = { semanaDesde: desde, jardineros, foros: porForo };
    res.json(ranking);
  });

  // ---------- Casilla voluntaria (RN-22): por defecto, no aparezco ----------
  r.put("/yo/ranking", exigirSesion, (req, res) => {
    const yo = usuarioDe(res)!;
    const { visible } = EsquemaRanking.parse(req.body);
    if (yo.rol === "admin") throw new ErrorApi(403, "SIN_PERMISO", "La cuenta de administración no participa en el ranking.");
    ctx.bd.update(usuarios).set({ apareceEnRanking: visible }).where(eq(usuarios.id, yo.id)).run();
    res.json({ visible });
  });

  // ---------- Frasco de gratitud (RF-51) ----------
  const deHoy = (autorId: string) =>
    ctx.bd
      .select({ n: count() })
      .from(gratitudes)
      .where(and(eq(gratitudes.autorId, autorId), eq(gratitudes.dia, diaColombia(ctx.ahora()))))
      .get()!.n;

  r.get("/frasco", exigirSesion, (_req, res) => {
    const yo = usuarioDe(res)!;
    const hoy = diaColombia(ctx.ahora());
    const sel = { id: gratitudes.id, contenido: gratitudes.contenido, creadoEn: gratitudes.creadoEn };
    const frasco: FrascoDelDia = {
      hoy: ctx.bd.select(sel).from(gratitudes).where(and(eq(gratitudes.autorId, yo.id), eq(gratitudes.dia, hoy))).orderBy(asc(gratitudes.creadoEn)).all(),
      anteriores: ctx.bd.select(sel).from(gratitudes).where(and(eq(gratitudes.autorId, yo.id), lt(gratitudes.dia, hoy))).orderBy(desc(gratitudes.creadoEn)).limit(30).all(),
      quedanHoy: Math.max(0, GRATITUDES_POR_DIA - deHoy(yo.id)),
    };
    res.json(frasco);
  });

  r.post("/frasco", exigirSesion, async (req, res) => {
    const yo = usuarioDe(res)!;
    const { texto } = EsquemaGratitud.parse(req.body);
    if (deHoy(yo.id) >= GRATITUDES_POR_DIA) {
      throw new ErrorApi(422, "FRASCO_LLENO", "Hoy ya guardaste tres cosas buenas. Mañana hay espacio para más.");
    }
    // Es privado, pero igual se revisa: ante una crisis, la ayuda aparece primero (RN-07, D-07).
    // Sin cupo de análisis se revisa con las reglas locales y se guarda igual.
    const resultado = await analizarConCupo(ctx, yo, texto, { exigirCupo: false });
    // Otra vez justo antes de guardar, sin esperas en medio: peticiones simultáneas no pasan el tope.
    if (deHoy(yo.id) >= GRATITUDES_POR_DIA) {
      throw new ErrorApi(422, "FRASCO_LLENO", "Hoy ya guardaste tres cosas buenas. Mañana hay espacio para más.");
    }
    const gratitud: Gratitud = { id: randomUUID(), contenido: texto, creadoEn: ctx.ahora().toISOString() };
    ctx.bd.insert(gratitudes).values({ ...gratitud, autorId: yo.id, dia: diaColombia(ctx.ahora()) }).run();
    const crisis = resultado.clasificacion === "RIESGO_DE_CRISIS";
    if (crisis) registrarEvento(ctx, { tipo: "crisis detectada", actor: "sistema", objetoTipo: "frasco" });
    sumarGota(ctx, yo, { origen: "ejercicio", referencia: `ejercicio:frasco:${diaColombia(ctx.ahora())}` });
    const respuesta: RespuestaFrasco = { estado: crisis ? "crisis" : "guardada", gratitud, quedanHoy: Math.max(0, GRATITUDES_POR_DIA - deHoy(yo.id)) };
    res.status(201).json(respuesta);
  });

  r.delete("/frasco/:id", exigirSesion, (req, res) => {
    const yo = usuarioDe(res)!;
    // Una gratitud ajena responde igual que una inexistente.
    const borrada = ctx.bd.delete(gratitudes).where(and(eq(gratitudes.id, String(req.params.id)), eq(gratitudes.autorId, yo.id))).run();
    if (borrada.changes === 0) throw new ErrorApi(404, "NO_ENCONTRADO", "No encontramos esa nota.");
    res.status(204).end();
  });

  return r;
}
