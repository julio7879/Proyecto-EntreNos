// Gotas de cuidado (D-79, RN-22). El día, la semana y el mes se cuentan en hora de Colombia (UTC−5, sin horario de verano).
import { randomUUID } from "node:crypto";
import { and, count, eq } from "drizzle-orm";
import type { Contexto } from "../../contexto.ts";
import { gotas, reacciones } from "../../db/esquema.ts";
import { TOPE_GOTAS_DIA } from "../../compartido/esquemas.ts";

const DESFASE_MS = 5 * 3600_000;
const enColombia = (d: Date) => new Date(d.getTime() - DESFASE_MS);
export const diaColombia = (d: Date) => enColombia(d).toISOString().slice(0, 10);
export const mesColombia = (d: Date) => enColombia(d).toISOString().slice(0, 7);
/** Lunes de la semana en curso, «AAAA-MM-DD». */
export function lunesColombia(d: Date) {
  const local = enColombia(d);
  const diasDesdeLunes = (local.getUTCDay() + 6) % 7;
  return new Date(local.getTime() - diasDesdeLunes * 86_400_000).toISOString().slice(0, 10);
}

export async function gotasDeHoy(ctx: Contexto, usuarioId: string) {
  return (
    await ctx.bd
      .select({ n: count() })
      .from(gotas)
      .where(and(eq(gotas.usuarioId, usuarioId), eq(gotas.dia, diaColombia(ctx.ahora()))))
      .get()
  )!.n;
}

/**
 * Suma una gota si la cuenta no llegó al tope del día y si esa misma acción no sumó antes.
 * La cuenta de administración no suma: es el equipo, no la comunidad.
 */
export async function sumarGota(
  ctx: Contexto,
  u: { id: string; rol: string },
  g: { origen: "gesto" | "checkin" | "ejercicio"; referencia: string; foroId?: string | null },
): Promise<boolean> {
  if (u.rol === "admin") return false;
  if ((await gotasDeHoy(ctx, u.id)) >= TOPE_GOTAS_DIA) return false;
  const r = await ctx.bd
    .insert(gotas)
    .values({
      id: randomUUID(),
      usuarioId: u.id,
      origen: g.origen,
      foroId: g.foroId ?? null,
      referencia: g.referencia,
      dia: diaColombia(ctx.ahora()),
      creadoEn: ctx.ahora().toISOString(),
    })
    .onConflictDoNothing()
    .run();
  return r.rowsAffected > 0;
}

/** Gesto de apoyo dado (una gota por publicación, nunca por lo propio). */
export async function gotaPorGesto(ctx: Contexto, u: { id: string; rol: string }, pub: { id: string; autorId: string; foroId: string }) {
  if (pub.autorId === u.id) return;
  await sumarGota(ctx, u, { origen: "gesto", referencia: `gesto:${pub.id}`, foroId: pub.foroId });
}

/** Al quitar el último gesto propio de una publicación, su gota se resta. */
export async function quitarGotaPorGesto(ctx: Contexto, usuarioId: string, publicacionId: string) {
  const quedan = (
    await ctx.bd
      .select({ n: count() })
      .from(reacciones)
      .where(and(eq(reacciones.publicacionId, publicacionId), eq(reacciones.usuarioId, usuarioId)))
      .get()
  )!.n;
  if (quedan === 0) await ctx.bd.delete(gotas).where(and(eq(gotas.usuarioId, usuarioId), eq(gotas.referencia, `gesto:${publicacionId}`))).run();
}
