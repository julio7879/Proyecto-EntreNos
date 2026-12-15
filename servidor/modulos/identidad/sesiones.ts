// Sesiones (RF-05): token aleatorio de 32 bytes en cookie HttpOnly; en la base solo su huella SHA-256.
// Sin «recordar»: expira tras N minutos de inactividad. Con «recordar»: dura N días.
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import type { Contexto } from "../../contexto.ts";
import { perfilesPsicologo, sesiones, usuarios } from "../../db/esquema.ts";

export const NOMBRE_COOKIE = "entrenos_sesion";

export type UsuarioSesion = {
  id: string;
  alias: string;
  rol: "usuario" | "psicologo" | "admin";
  rangoEdad: "14_17" | "18_mas" | null;
};

const huella = (token: string) => createHash("sha256").update(token).digest("hex");

function vencimiento(ctx: Contexto, recordar: boolean, desde: Date): Date {
  const { inactividadMinutos, recordarDias } = ctx.parametros.sesion;
  const ms = recordar ? recordarDias * 24 * 60 * 60 * 1000 : inactividadMinutos * 60 * 1000;
  return new Date(desde.getTime() + ms);
}

export async function crearSesion(ctx: Contexto, usuarioId: string, recordar: boolean) {
  const token = randomBytes(32).toString("base64url");
  const ahora = ctx.ahora();
  const expira = vencimiento(ctx, recordar, ahora);
  await ctx.bd
    .insert(sesiones)
    .values({
      id: randomUUID(),
      hashToken: huella(token),
      usuarioId,
      recordar,
      ultimaActividad: ahora.toISOString(),
      expiraEn: expira.toISOString(),
    })
    .run();
  return { token, expira, recordar };
}

/** Devuelve el usuario de la sesión o null. Renueva la ventana de inactividad. */
export async function resolverSesion(ctx: Contexto, token: string | undefined): Promise<UsuarioSesion | null> {
  if (!token) return null;
  const fila = await ctx.bd
    .select({
      sesionId: sesiones.id,
      recordar: sesiones.recordar,
      expiraEn: sesiones.expiraEn,
      id: usuarios.id,
      alias: usuarios.alias,
      rol: usuarios.rol,
      rangoEdad: usuarios.rangoEdad,
      estadoPsicologo: perfilesPsicologo.estado,
    })
    .from(sesiones)
    .innerJoin(usuarios, eq(usuarios.id, sesiones.usuarioId))
    .leftJoin(perfilesPsicologo, eq(perfilesPsicologo.usuarioId, usuarios.id))
    .where(eq(sesiones.hashToken, huella(token)))
    .get();
  if (!fila) return null;
  // D-98: una cuenta de psicólogo/a sin verificar no tiene sesión (incluye sesiones abiertas antes del cambio).
  if (fila.rol === "psicologo" && fila.estadoPsicologo !== "VERIFICADO") {
    await ctx.bd.delete(sesiones).where(eq(sesiones.id, fila.sesionId)).run();
    return null;
  }
  const ahora = ctx.ahora();
  if (new Date(fila.expiraEn) <= ahora) {
    await ctx.bd.delete(sesiones).where(eq(sesiones.id, fila.sesionId)).run();
    return null;
  }
  const cambios: { ultimaActividad: string; expiraEn?: string } = { ultimaActividad: ahora.toISOString() };
  if (!fila.recordar) cambios.expiraEn = vencimiento(ctx, false, ahora).toISOString();
  await ctx.bd.update(sesiones).set(cambios).where(eq(sesiones.id, fila.sesionId)).run();
  return { id: fila.id, alias: fila.alias, rol: fila.rol, rangoEdad: fila.rangoEdad };
}

export async function cerrarSesion(ctx: Contexto, token: string | undefined) {
  if (token) await ctx.bd.delete(sesiones).where(eq(sesiones.hashToken, huella(token))).run();
}
