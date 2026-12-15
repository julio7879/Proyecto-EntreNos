// Permisos de comunidad (matriz RBAC del SRS §3).
import { and, eq } from "drizzle-orm";
import type { Contexto } from "../../contexto.ts";
import { moderadoresForo, perfilesPsicologo } from "../../db/esquema.ts";
import type { UsuarioSesion } from "../identidad/sesiones.ts";

export async function forosModeradosDe(ctx: Contexto, usuarioId: string): Promise<string[]> {
  return (
    await ctx.bd
      .select({ foroId: moderadoresForo.foroId })
      .from(moderadoresForo)
      .where(eq(moderadoresForo.usuarioId, usuarioId))
      .all()
  ).map((f) => f.foroId);
}

export async function esPsicologoVerificado(ctx: Contexto, usuarioId: string): Promise<boolean> {
  const perfil = await ctx.bd
    .select({ estado: perfilesPsicologo.estado })
    .from(perfilesPsicologo)
    .where(eq(perfilesPsicologo.usuarioId, usuarioId))
    .get();
  return perfil?.estado === "VERIFICADO";
}

/** Responder y reaccionar: usuarios, psicólogos verificados y el admin (SRS §3, D-72). */
export async function puedeParticipar(ctx: Contexto, u: UsuarioSesion): Promise<boolean> {
  return u.rol === "usuario" || u.rol === "admin" || (u.rol === "psicologo" && (await esPsicologoVerificado(ctx, u.id)));
}

/** RN-08 (D-72): quién puede responder en una historia sensible. */
export async function respondeSensibles(ctx: Contexto, u: UsuarioSesion): Promise<boolean> {
  return u.rol === "admin" || (u.rol === "psicologo" && (await esPsicologoVerificado(ctx, u.id)));
}

/** Moderar una publicación: admin, o moderador de su foro que no sea su autor (RN-13). */
export async function puedeModerar(ctx: Contexto, u: UsuarioSesion, foroId: string, autorId: string): Promise<boolean> {
  if (u.rol === "admin") return true;
  if (u.id === autorId) return false;
  return (
    (await ctx.bd
      .select({ foroId: moderadoresForo.foroId })
      .from(moderadoresForo)
      .where(and(eq(moderadoresForo.foroId, foroId), eq(moderadoresForo.usuarioId, u.id)))
      .get()) !== undefined
  );
}
