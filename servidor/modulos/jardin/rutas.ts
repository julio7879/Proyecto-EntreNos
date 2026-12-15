// El jardín de EntreNos (D-79; RF-52, RF-53, RN-22) y el Frasco de gratitud (D-77, RF-51).
import { randomUUID } from "node:crypto";
import { and, asc, count, desc, eq, gte, isNotNull, like, lt, ne } from "drizzle-orm";
import { Router } from "express";
import type { Contexto } from "../../contexto.ts";
import { enSerie } from "../../db/conexion.ts";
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
import { exigirSesion, usuarioDe } from "../../middleware/sesion.ts";
import { registrarEvento } from "../auditoria/registrar.ts";
import { diaColombia, gotasDeHoy, lunesColombia, mesColombia, sumarGota } from "./gotas.ts";

export function rutasJardin(ctx: Contexto) {
  const r = Router();

  // ---------- Gotas por check-in y ejercicios (RF-52) ----------
  r.post("/jardin/gotas", exigirSesion, async (req, res) => {
    const yo = usuarioDe(res)!;
    const datos = EsquemaGota.parse(req.body);
    const dia = diaColombia(ctx.ahora());
    // Cada juego y el check-in suman una sola vez al día: repetir no riega más.
    const referencia = datos.origen === "checkin" ? `checkin:${dia}` : `ejercicio:${datos.juego}:${dia}`;
    const sumada = await sumarGota(ctx, yo, { origen: datos.origen, referencia });
    const respuesta: RespuestaGota = { sumada, misGotasHoy: await gotasDeHoy(ctx, yo.id) };
    res.json(respuesta);
  });

  // ---------- Estado del jardín del mes ----------
  r.get("/jardin", exigirSesion, async (_req, res) => {
    const yo = usuarioDe(res)!;
    const mes = mesColombia(ctx.ahora());
    const delMes = like(gotas.dia, `${mes}-%`);
    const total = (await ctx.bd.select({ n: count() }).from(gotas).where(delMes).get())!.n;
    const miAporte = (await ctx.bd.select({ n: count() }).from(gotas).where(and(delMes, eq(gotas.usuarioId, yo.id))).get())!.n;
    let etapa = 0;
    ETAPAS_JARDIN.forEach((e, i) => {
      if (total >= e.desde) etapa = i;
    });
    const siguiente = ETAPAS_JARDIN[etapa + 1];
    const aparece = (await ctx.bd.select({ a: usuarios.apareceEnRanking }).from(usuarios).where(eq(usuarios.id, yo.id)).get())!.a;
    const estado: EstadoJardin = {
      mes,
      total,
      etapa,
      nombreEtapa: ETAPAS_JARDIN[etapa]!.nombre,
      faltan: siguiente ? siguiente.desde - total : null,
      miAporte,
      misGotasHoy: await gotasDeHoy(ctx, yo.id),
      apareceEnRanking: aparece,
    };
    res.json(estado);
  });

  // ---------- Rankings de la semana (RF-53): voluntario, sin cifras ----------
  r.get("/jardin/ranking", exigirSesion, async (_req, res) => {
    const desde = lunesColombia(ctx.ahora());
    const jardineros = (
      await ctx.bd
        .select({ alias: usuarios.alias, n: count() })
        .from(gotas)
        .innerJoin(usuarios, eq(usuarios.id, gotas.usuarioId))
        .where(and(gte(gotas.dia, desde), eq(usuarios.apareceEnRanking, true), ne(usuarios.rol, "admin")))
        .groupBy(usuarios.id)
        .orderBy(desc(count()), asc(usuarios.alias))
        .limit(10)
        .all()
    ).map((f) => f.alias);
    const porForo = (
      await ctx.bd
        .select({ slug: foros.slug, titulo: foros.titulo, n: count() })
        .from(gotas)
        .innerJoin(foros, eq(foros.id, gotas.foroId))
        .where(and(gte(gotas.dia, desde), eq(gotas.origen, "gesto"), isNotNull(gotas.foroId)))
        .groupBy(foros.id)
        .orderBy(desc(count()), asc(foros.titulo))
        .limit(5)
        .all()
    ).map(({ slug, titulo }) => ({ slug, titulo }));
    const ranking: RankingJardin = { semanaDesde: desde, jardineros, foros: porForo };
    res.json(ranking);
  });

  // ---------- Casilla voluntaria (RN-22): por defecto, no aparezco ----------
  r.put("/yo/ranking", exigirSesion, async (req, res) => {
    const yo = usuarioDe(res)!;
    const { visible } = EsquemaRanking.parse(req.body);
    if (yo.rol === "admin") throw new ErrorApi(403, "SIN_PERMISO", "La cuenta de administración no participa en el ranking.");
    await ctx.bd.update(usuarios).set({ apareceEnRanking: visible }).where(eq(usuarios.id, yo.id)).run();
    res.json({ visible });
  });

  // ---------- Frasco de gratitud (RF-51) ----------
  const deHoy = async (autorId: string) =>
    (
      await ctx.bd
        .select({ n: count() })
        .from(gratitudes)
        .where(and(eq(gratitudes.autorId, autorId), eq(gratitudes.dia, diaColombia(ctx.ahora()))))
        .get()
    )!.n;

  r.get("/frasco", exigirSesion, async (_req, res) => {
    const yo = usuarioDe(res)!;
    const hoy = diaColombia(ctx.ahora());
    const sel = { id: gratitudes.id, contenido: gratitudes.contenido, creadoEn: gratitudes.creadoEn };
    const frasco: FrascoDelDia = {
      hoy: await ctx.bd.select(sel).from(gratitudes).where(and(eq(gratitudes.autorId, yo.id), eq(gratitudes.dia, hoy))).orderBy(asc(gratitudes.creadoEn)).all(),
      anteriores: await ctx.bd.select(sel).from(gratitudes).where(and(eq(gratitudes.autorId, yo.id), lt(gratitudes.dia, hoy))).orderBy(desc(gratitudes.creadoEn)).limit(30).all(),
      quedanHoy: Math.max(0, GRATITUDES_POR_DIA - (await deHoy(yo.id))),
    };
    res.json(frasco);
  });

  r.post("/frasco", exigirSesion, async (req, res) => {
    const yo = usuarioDe(res)!;
    const { texto } = EsquemaGratitud.parse(req.body);
    if ((await deHoy(yo.id)) >= GRATITUDES_POR_DIA) {
      throw new ErrorApi(422, "FRASCO_LLENO", "Hoy ya guardaste tres cosas buenas. Mañana hay espacio para más.");
    }
    // Es privado (D-92): se revisa solo con las reglas locales, nunca sale a la IA externa; ante una crisis la ayuda aparece primero (RN-07, D-07).
    const resultado = await ctx.filtro.analizar(texto, { menor: yo.rangoEdad === "14_17", soloLocal: true });
    const { gratitud, quedanHoy } = await enSerie(`frasco:${yo.id}`, async () => {
      if ((await deHoy(yo.id)) >= GRATITUDES_POR_DIA) {
        throw new ErrorApi(422, "FRASCO_LLENO", "Hoy ya guardaste tres cosas buenas. Mañana hay espacio para más.");
      }
      const nueva: Gratitud = { id: randomUUID(), contenido: texto, creadoEn: ctx.ahora().toISOString() };
      await ctx.bd.insert(gratitudes).values({ ...nueva, autorId: yo.id, dia: diaColombia(ctx.ahora()) }).run();
      return { gratitud: nueva, quedanHoy: Math.max(0, GRATITUDES_POR_DIA - (await deHoy(yo.id))) };
    });
    const crisis = resultado.clasificacion === "RIESGO_DE_CRISIS";
    if (crisis) await registrarEvento(ctx, { tipo: "crisis detectada", actor: "sistema", objetoTipo: "frasco" });
    await sumarGota(ctx, yo, { origen: "ejercicio", referencia: `ejercicio:frasco:${diaColombia(ctx.ahora())}` });
    const respuesta: RespuestaFrasco = { estado: crisis ? "crisis" : "guardada", gratitud, quedanHoy };
    res.status(201).json(respuesta);
  });

  r.delete("/frasco/:id", exigirSesion, async (req, res) => {
    const yo = usuarioDe(res)!;
    // Una gratitud ajena responde igual que una inexistente.
    const borrada = await ctx.bd.delete(gratitudes).where(and(eq(gratitudes.id, String(req.params.id)), eq(gratitudes.autorId, yo.id))).run();
    if (borrada.rowsAffected === 0) throw new ErrorApi(404, "NO_ENCONTRADO", "No encontramos esa nota.");
    res.status(204).end();
  });

  return r;
}
