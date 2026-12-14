// Permisos de comunidad (matriz RBAC del SRS §3).
import { and, eq } from "drizzle-orm";
import type { Contexto } from "../../contexto.ts";
import { moderadoresForo, perfilesPsicologo } from "../../db/esquema.ts";
import type { UsuarioSesion } from "../identidad/sesiones.ts";

export function forosModeradosDe(ctx: Contexto, usuarioId: string): string[] {
  return ctx.bd
    .select({ foroId: moderadoresForo.foroId })
    .from(moderadoresForo)
    .where(eq(moderadoresForo.usuarioId, usuarioId))
    .all()
    .map((f) => f.foroId);
}

export function esPsicologoVerificado(ctx: Contexto, usuarioId: string): boolean {
  const perfil = ctx.bd
    .select({ estado: perfilesPsicologo.estado })
    .from(perfilesPsicologo)
    .where(eq(perfilesPsicologo.usuarioId, usuarioId))
    .get();
  return perfil?.estado === "VERIFICADO";
}

/** Responder y reaccionar: usuarios, psicólogos verificados y el admin (SRS §3, D-72). */
export function puedeParticipar(ctx: Contexto, u: UsuarioSesion): boolean {
  return u.rol === "usuario" || u.rol === "admin" || (u.rol === "psicologo" && esPsicologoVerificado(ctx, u.id));
}

/** RN-08 (D-72): quién puede responder en una historia sensible. */
export function respondeSensibles(ctx: Contexto, u: UsuarioSesion): boolean {
  return u.rol === "admin" || (u.rol === "psicologo" && esPsicologoVerificado(ctx, u.id));
}

/** Moderar una publicación: admin, o moderador de su foro que no sea su autor (RN-13). */
export function puedeModerar(ctx: Contexto, u: UsuarioSesion, foroId: string, autorId: string): boolean {
  if (u.rol === "admin") return true;
  if (u.id === autorId) return false;
  return (
    ctx.bd
      .select({ foroId: moderadoresForo.foroId })
      .from(moderadoresForo)
      .where(and(eq(moderadoresForo.foroId, foroId), eq(moderadoresForo.usuarioId, u.id)))
      .get() !== undefined
  );
}
