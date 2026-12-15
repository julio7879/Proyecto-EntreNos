// Carga de parámetros configurables (RN-19, D-26) y variables de entorno.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { z } from "zod";

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const EsquemaLinea = z.object({
  id: z.string(),
  nombre: z.string(),
  descripcion: z.string(),
  numero: z.string(),
  marcacion: z.string(),
  horario: z.string(),
  rangos: z.array(z.enum(["general", "juvenil"])).min(1),
  verificadaEn: z.string().nullable(),
  fuente: z.string().nullable(),
});
export type LineaAyuda = z.infer<typeof EsquemaLinea>;

const EsquemaParametros = z.object({
  sesion: z.object({
    inactividadMinutos: z.number().int().positive(),
    recordarDias: z.number().int().positive(),
  }),
  moderacion: z.object({ umbralReportes: z.number().int().min(1) }),
  limites: z.object({
    publicacionesPorHora: z.number().int().positive(),
    analisisPorHora: z.number().int().positive(),
    registrosPorHoraPorOrigen: z.number().int().positive(),
    reportesPorDia: z.number().int().positive(),
    intentosFallidosPorCuartoDeHora: z.number().int().positive(),
  }),
  lineasAyuda: z.array(EsquemaLinea).min(1),
});
export type Parametros = z.infer<typeof EsquemaParametros>;

export const EsquemaCategoria = z.object({
  slug: z.string(),
  nombre: z.string(),
  descripcion: z.string(),
  sensible: z.boolean(),
  orden: z.number().int(),
});
export const EsquemaForo = z.object({
  slug: z.string(),
  categoria: z.string(),
  titulo: z.string(),
  descripcion: z.string(),
});

function leerJson(relativo: string): unknown {
  return JSON.parse(readFileSync(path.join(RAIZ, relativo), "utf8"));
}

export function cargarParametros(): Parametros {
  return EsquemaParametros.parse(leerJson("config/parametros.json"));
}

export function cargarCategorias() {
  return z.array(EsquemaCategoria).parse(leerJson("config/categorias.json"));
}

/** D-98: ciudades y especialidades que se ofrecen en la solicitud de psicólogo/a. */
export function cargarOpcionesPsicologo() {
  return z.object({ ciudades: z.array(z.string()), especialidades: z.array(z.string()) }).parse(leerJson("config/opciones-psicologo.json"));
}

export function cargarForos() {
  return z.array(EsquemaForo).parse(leerJson("config/foros.json"));
}

export const entorno = {
  // Render asigna el puerto en PORT; en local se usa PUERTO.
  puerto: Number(process.env.PUERTO ?? process.env.PORT ?? 3000),
  rutaBd: process.env.BD_RUTA ?? path.join(RAIZ, "datos", "entrenos.sqlite"),
  // Turso (D-95): si TURSO_DATABASE_URL está definida, se usa SQLite gestionado persistente.
  tursoUrl: process.env.TURSO_DATABASE_URL?.trim() || undefined,
  tursoToken: process.env.TURSO_AUTH_TOKEN?.trim() || undefined,
  produccion: process.env.NODE_ENV === "production",
  adminAlias: process.env.ADMIN_ALIAS,
  adminContrasena: process.env.ADMIN_CONTRASENA,
};
