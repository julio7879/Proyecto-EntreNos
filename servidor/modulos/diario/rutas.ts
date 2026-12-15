// «Mi diario» (D-80, RF-54) y Carta a mi yo del futuro (D-80, RF-55). Todo es privado:
// solo lo ve su dueño. Los textos pasan por el filtro para cuidar ante una crisis (RN-07).
import { randomUUID } from "node:crypto";
import { and, asc, count, eq, gte, like, lte } from "drizzle-orm";
import { Router } from "express";
import type { Contexto } from "../../contexto.ts";
import { enSerie } from "../../db/conexion.ts";
import { cartasFuturo, diario, notificaciones } from "../../db/esquema.ts";
import { ErrorApi } from "../../errores.ts";
import {
  CARTAS_FUTURO_PENDIENTES,
  EsquemaCartaFuturo,
  EsquemaDiario,
  type CartaFuturo,
  type CartaFuturoResumen,
  type MesDiario,
  type RegistroDiario,
  type RespuestaCartaFuturo,
  type RespuestaDiario,
} from "../../compartido/esquemas.ts";
import { exigirSesion, usuarioDe } from "../../middleware/sesion.ts";
import { registrarEvento } from "../auditoria/registrar.ts";
import { diaColombia, mesColombia, sumarGota } from "../jardin/gotas.ts";
import type { UsuarioSesion } from "../identidad/sesiones.ts";

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const fechaLegible = (dia: string) => `${Number(dia.slice(8, 10))} de ${MESES[Number(dia.slice(5, 7)) - 1]}`;

/** Medianoche de Colombia del mismo día, `meses` después (el 31 pasa al último día si el mes es más corto). */
export function fechaDeEntrega(dia: string, meses: number) {
  const [a, m, d] = dia.split("-").map(Number) as [number, number, number];
  const total = a * 12 + (m - 1) + meses;
  const anio = Math.floor(total / 12);
  const mes = (total % 12) + 1;
  const ultimo = new Date(Date.UTC(anio, mes, 0)).getUTCDate();
  const dd = String(Math.min(d, ultimo)).padStart(2, "0");
  return `${anio}-${String(mes).padStart(2, "0")}-${dd}T05:00:00.000Z`;
}

/** Entrega las cartas vencidas al consultar la campana; el aviso nunca copia el texto (D-70). */
export async function entregarCartasFuturo(ctx: Contexto, usuarioId: string) {
  const vencidas = await ctx.bd
    .select({ id: cartasFuturo.id, creadoEn: cartasFuturo.creadoEn })
    .from(cartasFuturo)
    .where(and(eq(cartasFuturo.autorId, usuarioId), eq(cartasFuturo.entregada, false), lte(cartasFuturo.entregarEn, ctx.ahora().toISOString())))
    .all();
  for (const c of vencidas) {
    await ctx.bd.transaction(async (tx) => {
      await tx.update(cartasFuturo).set({ entregada: true }).where(eq(cartasFuturo.id, c.id)).run();
      await tx
        .insert(notificaciones)
        .values({
          id: randomUUID(),
          usuarioId,
          tipo: "carta_futuro",
          texto: `Llegó tu carta del ${fechaLegible(diaColombia(new Date(c.creadoEn)))}.`,
          enlace: `/diario/cartas/${c.id}`,
          clave: `carta:${c.id}`,
          creadoEn: ctx.ahora().toISOString(),
        })
        .run();
    });
  }
}

export function rutasDiario(ctx: Contexto) {
  const r = Router();

  /** Clasifica un texto privado (D-92): solo reglas locales, nunca sale a la IA externa ni consume cupo. */
  async function hayCrisis(yo: UsuarioSesion, texto: string, objetoTipo: string) {
    const r = await ctx.filtro.analizar(texto, { menor: yo.rangoEdad === "14_17", soloLocal: true });
    const crisis = r.clasificacion === "RIESGO_DE_CRISIS";
    // Se audita el hecho, nunca el texto (RN-15).
    if (crisis) await registrarEvento(ctx, { tipo: "crisis detectada", actor: "sistema", objetoTipo });
    return crisis;
  }

  // ---------- Mi diario (RF-54) ----------
  r.get("/diario", exigirSesion, async (req, res) => {
    const yo = usuarioDe(res)!;
    const mes = typeof req.query.mes === "string" && /^\d{4}-\d{2}$/.test(req.query.mes) ? req.query.mes : mesColombia(ctx.ahora());
    const registros: RegistroDiario[] = await ctx.bd
      .select({ dia: diario.dia, animo: diario.animo, nota: diario.nota })
      .from(diario)
      .where(and(eq(diario.usuarioId, yo.id), like(diario.dia, `${mes}-%`)))
      .orderBy(asc(diario.dia))
      .all();
    const hoy = diaColombia(ctx.ahora());
    const desde = new Date(`${hoy}T12:00:00Z`);
    desde.setUTCDate(desde.getUTCDate() - 13);
    const recientes = await ctx.bd
      .select({ dia: diario.dia, animo: diario.animo })
      .from(diario)
      .where(and(eq(diario.usuarioId, yo.id), gte(diario.dia, desde.toISOString().slice(0, 10)), lte(diario.dia, hoy)))
      .all();
    const respuesta: MesDiario = { mes, hoy, registros, recientes };
    res.json(respuesta);
  });

  // Solo se escribe el día de hoy: un registro por día, que se puede corregir ese mismo día (G-37).
  r.put("/diario/hoy", exigirSesion, async (req, res) => {
    const yo = usuarioDe(res)!;
    const { animo, nota } = EsquemaDiario.parse(req.body);
    // Sin «nota» (el check-in del inicio) se conserva la que ya hubiera; «nota» vacía la borra a propósito.
    const texto = nota === undefined ? undefined : nota || null;
    const crisis = texto ? await hayCrisis(yo, texto, "diario") : false;
    const dia = diaColombia(ctx.ahora());
    const ahora = ctx.ahora().toISOString();
    await ctx.bd
      .insert(diario)
      .values({ id: randomUUID(), usuarioId: yo.id, dia, animo, nota: texto ?? null, creadoEn: ahora, actualizadoEn: ahora })
      .onConflictDoUpdate({ target: [diario.usuarioId, diario.dia], set: texto === undefined ? { animo, actualizadoEn: ahora } : { animo, nota: texto, actualizadoEn: ahora } })
      .run();
    const guardada = (await ctx.bd.select({ nota: diario.nota }).from(diario).where(and(eq(diario.usuarioId, yo.id), eq(diario.dia, dia))).get())!.nota;
    // El check-in del día riega el jardín una vez (RN-22).
    await sumarGota(ctx, yo, { origen: "checkin", referencia: `checkin:${dia}` });
    const respuesta: RespuestaDiario = { estado: crisis || animo === "muy_mal" ? "crisis" : "guardado", registro: { dia, animo, nota: guardada } };
    res.json(respuesta);
  });

  // ---------- Carta a mi yo del futuro (RF-55) ----------
  const resumen = (c: typeof cartasFuturo.$inferSelect): CartaFuturoResumen => ({
    id: c.id,
    escritaEl: diaColombia(new Date(c.creadoEn)),
    entregarEl: diaColombia(new Date(c.entregarEn)),
    entregada: c.entregada,
  });

  r.get("/cartas-futuro", exigirSesion, async (_req, res) => {
    const yo = usuarioDe(res)!;
    await entregarCartasFuturo(ctx, yo.id);
    const filas = await ctx.bd.select().from(cartasFuturo).where(eq(cartasFuturo.autorId, yo.id)).orderBy(asc(cartasFuturo.entregarEn)).all();
    res.json(filas.map(resumen));
  });

  r.post("/cartas-futuro", exigirSesion, async (req, res) => {
    const yo = usuarioDe(res)!;
    const { texto, meses } = EsquemaCartaFuturo.parse(req.body);
    const exigirTope = async () => {
      const pendientes = (
        await ctx.bd
          .select({ n: count() })
          .from(cartasFuturo)
          .where(and(eq(cartasFuturo.autorId, yo.id), eq(cartasFuturo.entregada, false)))
          .get()
      )!.n;
      if (pendientes >= CARTAS_FUTURO_PENDIENTES) {
        throw new ErrorApi(422, "MUCHAS_CARTAS", "Ya tienes cinco cartas esperando. Cuando llegue alguna, podrás escribir otra.");
      }
    };
    await exigirTope();
    const crisis = await hayCrisis(yo, texto, "carta al futuro");
    const fila = await enSerie(`cartas-futuro:${yo.id}`, async () => {
      await exigirTope();
      const nueva = {
        id: randomUUID(),
        autorId: yo.id,
        contenido: texto,
        sensible: crisis,
        entregarEn: fechaDeEntrega(diaColombia(ctx.ahora()), meses),
        entregada: false,
        creadoEn: ctx.ahora().toISOString(),
      };
      await ctx.bd.insert(cartasFuturo).values(nueva).run();
      return nueva;
    });
    const respuesta: RespuestaCartaFuturo = { estado: crisis ? "crisis" : "guardada", carta: resumen(fila) };
    res.status(201).json(respuesta);
  });

  // Solo su dueño y solo cuando ya llegó; antes responde como si no existiera.
  r.get("/cartas-futuro/:id", exigirSesion, async (req, res) => {
    const yo = usuarioDe(res)!;
    await entregarCartasFuturo(ctx, yo.id);
    const c = await ctx.bd.select().from(cartasFuturo).where(and(eq(cartasFuturo.id, String(req.params.id)), eq(cartasFuturo.autorId, yo.id))).get();
    if (!c || !c.entregada) throw new ErrorApi(404, "NO_ENCONTRADO", "Esta carta todavía no ha llegado.");
    const carta: CartaFuturo = { ...resumen(c), contenido: c.contenido, sensible: c.sensible };
    res.json(carta);
  });

  r.delete("/cartas-futuro/:id", exigirSesion, async (req, res) => {
    const yo = usuarioDe(res)!;
    const borrada = await ctx.bd.delete(cartasFuturo).where(and(eq(cartasFuturo.id, String(req.params.id)), eq(cartasFuturo.autorId, yo.id))).run();
    if (borrada.rowsAffected === 0) throw new ErrorApi(404, "NO_ENCONTRADO", "No encontramos esa carta.");
    res.status(204).end();
  });

  return r;
}
