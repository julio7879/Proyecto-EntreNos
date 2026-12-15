// D-96: un psicólogo verificado pone en seguimiento, de forma discreta, las historias públicas de una cuenta.
// Reglas: solo cuentas de usuario adultas (nunca menores, otros psicólogos ni el admin); solo historias visibles
// en los foros, nunca comentarios, textos de «Solo para mí», diario ni cartas; la cuenta seguida no recibe aviso
// y nadie más que el propio psicólogo ve a quién sigue.
import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import { Router, type NextFunction, type Request, type Response } from "express";
import type { Contexto } from "../../contexto.ts";
import { foros, publicaciones, seguimientosCuenta, usuarios } from "../../db/esquema.ts";
import { ErrorApi } from "../../errores.ts";
import { HISTORIAS_POR_CUENTA_SEGUIDA, type CuentaEnSeguimiento } from "../../compartido/esquemas.ts";
import { exigirRol, usuarioDe } from "../../middleware/sesion.ts";
import { esPsicologoVerificado } from "../comunidad/permisos.ts";
import { claveAlias } from "../identidad/alias.ts";

type CuentaSeguible = { id: string; rol: string; rangoEdad: string | null };

/** ¿Puede un psicólogo verificado seguir a esta cuenta? */
export const esSeguible = (c: CuentaSeguible, psicologoId: string) => c.rol === "usuario" && c.rangoEdad === "18_mas" && c.id !== psicologoId;

/** Ids de las cuentas que sigue un psicólogo, para marcar las historias del foro. */
export async function cuentasSeguidasPor(ctx: Contexto, psicologoId: string): Promise<Set<string>> {
  const filas = await ctx.bd.select({ id: seguimientosCuenta.cuentaId }).from(seguimientosCuenta).where(eq(seguimientosCuenta.psicologoId, psicologoId)).all();
  return new Set(filas.map((f) => f.id));
}

export function rutasSeguimientoCuentas(ctx: Contexto) {
  const r = Router();

  const exigirVerificado = async (_req: Request, res: Response, next: NextFunction) => {
    if (!(await esPsicologoVerificado(ctx, usuarioDe(res)!.id))) {
      throw new ErrorApi(403, "SIN_PERMISO", "El seguimiento de cuentas se activa cuando el equipo verifique tu cuenta.");
    }
    next();
  };
  const soloPsicologoVerificado = [exigirRol("psicologo"), exigirVerificado];

  const seguir = (activar: boolean) => async (req: Request, res: Response) => {
    const yo = usuarioDe(res)!;
    const cuenta = await ctx.bd
      .select({ id: usuarios.id, rol: usuarios.rol, rangoEdad: usuarios.rangoEdad })
      .from(usuarios)
      .where(eq(usuarios.aliasClave, claveAlias(String(req.params.alias))))
      .get();
    if (!cuenta) throw new ErrorApi(404, "NO_ENCONTRADO", "No encontramos esa cuenta.");
    if (activar) {
      if (!esSeguible(cuenta, yo.id)) throw new ErrorApi(422, "NO_SEGUIBLE", "Esta cuenta no se puede poner en seguimiento.");
      await ctx.bd.insert(seguimientosCuenta).values({ psicologoId: yo.id, cuentaId: cuenta.id, creadoEn: ctx.ahora().toISOString() }).onConflictDoNothing().run();
    } else {
      await ctx.bd.delete(seguimientosCuenta).where(and(eq(seguimientosCuenta.psicologoId, yo.id), eq(seguimientosCuenta.cuentaId, cuenta.id))).run();
    }
    res.json({ enSeguimiento: activar });
  };
  r.put("/cuentas/:alias/seguimiento", ...soloPsicologoVerificado, seguir(true));
  r.delete("/cuentas/:alias/seguimiento", ...soloPsicologoVerificado, seguir(false));

  r.get("/yo/cuentas-en-seguimiento", ...soloPsicologoVerificado, async (_req, res) => {
    const yo = usuarioDe(res)!;
    const cuentas = await ctx.bd
      .select({ id: usuarios.id, alias: usuarios.alias, desde: seguimientosCuenta.creadoEn })
      .from(seguimientosCuenta)
      .innerJoin(usuarios, eq(usuarios.id, seguimientosCuenta.cuentaId))
      .where(eq(seguimientosCuenta.psicologoId, yo.id))
      .orderBy(desc(seguimientosCuenta.creadoEn))
      .all();
    const ids = cuentas.map((c) => c.id);
    const historias =
      ids.length === 0
        ? []
        : await ctx.bd
            .select({
              id: publicaciones.id,
              autorId: publicaciones.autorId,
              contenido: publicaciones.contenido,
              sensible: publicaciones.sensible,
              creadoEn: publicaciones.creadoEn,
              foroSlug: foros.slug,
              foroTitulo: foros.titulo,
            })
            .from(publicaciones)
            .innerJoin(foros, eq(foros.id, publicaciones.foroId))
            // Solo historias visibles: lo ocultado por moderación nunca sale del servidor (RF-25, RF-26).
            .where(and(inArray(publicaciones.autorId, ids), isNull(publicaciones.padreId), eq(publicaciones.estado, "visible")))
            .orderBy(desc(publicaciones.creadoEn))
            .all();
    const lista: CuentaEnSeguimiento[] = cuentas.map((c) => ({
      alias: c.alias,
      desde: c.desde,
      historias: historias
        .filter((h) => h.autorId === c.id)
        .slice(0, HISTORIAS_POR_CUENTA_SEGUIDA)
        .map((h) => ({ id: h.id, foro: { slug: h.foroSlug, titulo: h.foroTitulo }, contenido: h.contenido, sensible: h.sensible, creadoEn: h.creadoEn })),
    }));
    res.json(lista);
  });

  return r;
}
