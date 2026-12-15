import type { RequestHandler, Response } from "express";
import type { Contexto } from "../contexto.ts";
import { ErrorApi } from "../errores.ts";
import { NOMBRE_COOKIE, resolverSesion, type UsuarioSesion } from "../modulos/identidad/sesiones.ts";

/** Carga el usuario de la cookie (si hay) en res.locals.usuario. */
export const cargarSesion =
  (ctx: Contexto): RequestHandler =>
  async (req, res, next) => {
    res.locals.usuario = await resolverSesion(ctx, req.cookies?.[NOMBRE_COOKIE]);
    next();
  };

export function usuarioDe(res: Response): UsuarioSesion | null {
  return (res.locals.usuario as UsuarioSesion | null) ?? null;
}

export const exigirSesion: RequestHandler = (_req, res, next) => {
  if (!usuarioDe(res)) throw new ErrorApi(401, "SIN_SESION", "Entra con tu alias para continuar.");
  next();
};

export const exigirRol =
  (...roles: UsuarioSesion["rol"][]): RequestHandler =>
  (_req, res, next) => {
    const u = usuarioDe(res);
    if (!u) throw new ErrorApi(401, "SIN_SESION", "Entra con tu alias para continuar.");
    if (!roles.includes(u.rol)) throw new ErrorApi(403, "SIN_PERMISO", "Esta acción no está disponible para tu cuenta.");
    next();
  };

/** D-96: Mi diario, Cartas al futuro y Juegos son herramientas personales; la cuenta de administración no las usa. */
export const sinAdmin: RequestHandler = exigirRol("usuario", "psicologo");
