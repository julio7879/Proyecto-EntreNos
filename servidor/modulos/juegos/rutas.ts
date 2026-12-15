// Base común de los juegos (D-84 a D-86; RF-58, RF-59): progreso guardado, partidas y ranking semanal.
// El servidor no simula los juegos: valida la forma del estado y rechaza puntajes imposibles (D-85).
import { randomUUID } from "node:crypto";
import { and, desc, eq, max, ne } from "drizzle-orm";
import { Router, type Request } from "express";
import type { Contexto } from "../../contexto.ts";
import { partidas, progresoJuegos, usuarios } from "../../db/esquema.ts";
import { ErrorApi } from "../../errores.ts";
import {
  ESTADO_MAX_BYTES,
  EsquemaPartida,
  JUEGOS,
  type IdJuego,
  type ProgresoJuego,
  type RankingJuego,
  type RespuestaPartida,
} from "../../compartido/juegos.ts";
import { HORA } from "../../middleware/limites.ts";
import { exigirSesion, usuarioDe } from "../../middleware/sesion.ts";
import { lunesColombia } from "../jardin/gotas.ts";

const PARTIDAS_POR_HORA = 120;
const TOP = 20;
const mensajePartidas = (min: number) => `Jugaste muchísimas partidas seguidas. Podrás guardar más puntajes en ${min} ${min === 1 ? "minuto" : "minutos"}.`;

export function rutasJuegos(ctx: Contexto) {
  const r = Router();
  const limitador = ctx.limitador!;

  const juegoDe = (req: Request) => {
    const id = String(req.params.juego);
    if (!Object.hasOwn(JUEGOS, id)) throw new ErrorApi(404, "NO_ENCONTRADO", "Ese juego no existe.");
    return id as IdJuego;
  };
  const fila = (usuarioId: string, juego: IdJuego) =>
    ctx.bd.select().from(progresoJuegos).where(and(eq(progresoJuegos.usuarioId, usuarioId), eq(progresoJuegos.juego, juego))).get();

  r.get("/juegos/:juego/progreso", exigirSesion, async (req, res) => {
    const yo = usuarioDe(res)!;
    const f = await fila(yo.id, juegoDe(req));
    const respuesta: ProgresoJuego = { estado: f ? JSON.parse(f.estado) : null, mejorMarca: f?.mejorMarca ?? 0 };
    res.json(respuesta);
  });

  r.put("/juegos/:juego/progreso", exigirSesion, async (req, res) => {
    const yo = usuarioDe(res)!;
    const juego = juegoDe(req);
    const estado = JUEGOS[juego].esquema.parse(req.body?.estado);
    const texto = JSON.stringify(estado);
    if (Buffer.byteLength(texto) > ESTADO_MAX_BYTES) throw new ErrorApi(413, "ESTADO_MUY_GRANDE", "No pudimos guardar tu progreso.");
    const ahora = ctx.ahora().toISOString();
    await ctx.bd
      .insert(progresoJuegos)
      .values({ usuarioId: yo.id, juego, estado: texto, actualizadoEn: ahora })
      .onConflictDoUpdate({ target: [progresoJuegos.usuarioId, progresoJuegos.juego], set: { estado: texto, actualizadoEn: ahora } })
      .run();
    res.json({ guardado: true });
  });

  r.post("/juegos/:juego/partidas", exigirSesion, async (req, res) => {
    const yo = usuarioDe(res)!;
    const juego = juegoDe(req);
    const { puntaje } = EsquemaPartida.parse(req.body);
    if (puntaje > JUEGOS[juego].maxPuntaje) {
      throw new ErrorApi(422, "PUNTAJE_IMPOSIBLE", "Ese puntaje no es posible en este juego, así que no lo guardamos.");
    }
    limitador.consumir(`partidas:${yo.id}`, PARTIDAS_POR_HORA, HORA, mensajePartidas);
    await ctx.bd
      .insert(partidas)
      .values({ id: randomUUID(), usuarioId: yo.id, juego, puntaje, semana: lunesColombia(ctx.ahora()), creadoEn: ctx.ahora().toISOString() })
      .run();
    const anterior = await fila(yo.id, juego);
    const nuevoRecord = puntaje > (anterior?.mejorMarca ?? 0);
    if (nuevoRecord) {
      if (anterior) await ctx.bd.update(progresoJuegos).set({ mejorMarca: puntaje }).where(and(eq(progresoJuegos.usuarioId, yo.id), eq(progresoJuegos.juego, juego))).run();
      // Sin progreso guardado aún: la marca queda con un estado vacío que el juego completará.
      else await ctx.bd.insert(progresoJuegos).values({ usuarioId: yo.id, juego, estado: "null", mejorMarca: puntaje }).run();
    }
    const respuesta: RespuestaPartida = { mejorMarca: Math.max(puntaje, anterior?.mejorMarca ?? 0), nuevoRecord };
    res.status(201).json(respuesta);
  });

  r.get("/juegos/:juego/ranking", exigirSesion, async (req, res) => {
    const yo = usuarioDe(res)!;
    const juego = juegoDe(req);
    const semana = lunesColombia(ctx.ahora());
    const mejor = max(partidas.puntaje);
    const top = (
      await ctx.bd
        .select({ alias: usuarios.alias, puntaje: mejor })
        .from(partidas)
        .innerJoin(usuarios, eq(usuarios.id, partidas.usuarioId))
        .where(and(eq(partidas.juego, juego), eq(partidas.semana, semana), eq(usuarios.apareceEnRanking, true), ne(usuarios.rol, "admin")))
        .groupBy(usuarios.id)
        .orderBy(desc(mejor), usuarios.alias)
        .limit(TOP)
        .all()
    ).map((f) => ({ alias: f.alias, puntaje: f.puntaje ?? 0 }));
    const miSemana = (
      await ctx.bd
        .select({ m: mejor })
        .from(partidas)
        .where(and(eq(partidas.juego, juego), eq(partidas.semana, semana), eq(partidas.usuarioId, yo.id)))
        .get()
    )?.m;
    const aparece = (await ctx.bd.select({ a: usuarios.apareceEnRanking }).from(usuarios).where(eq(usuarios.id, yo.id)).get())!.a;
    const ranking: RankingJuego = { semanaDesde: semana, top, miMejorSemana: miSemana ?? 0, miMejorMarca: (await fila(yo.id, juego))?.mejorMarca ?? 0, apareceEnRanking: aparece };
    res.json(ranking);
  });

  return r;
}
