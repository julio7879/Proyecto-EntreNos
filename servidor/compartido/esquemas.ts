// Esquemas compartidos entre la API y la interfaz (mismas reglas en ambos lados).
import { z } from "zod";

export const RANGOS_EDAD = ["menos_de_14", "14_17", "18_mas"] as const;
export type RangoEdad = (typeof RANGOS_EDAD)[number];

export const ALIAS_MIN = 3;
export const ALIAS_MAX = 24;
export const CONTRASENA_MIN = 8;
export const CONTRASENA_MAX = 128;

export const EsquemaRegistro = z.object({
  alias: z.string().trim().min(ALIAS_MIN).max(ALIAS_MAX),
  contrasena: z.string().min(CONTRASENA_MIN).max(CONTRASENA_MAX),
  rangoEdad: z.enum(RANGOS_EDAD),
  aceptaciones: z.object({
    normas: z.boolean(),
    noClinico: z.boolean(),
    datosSensibles: z.boolean(),
  }),
});
export type DatosRegistro = z.infer<typeof EsquemaRegistro>;

export const EsquemaSesion = z.object({
  alias: z.string().trim().min(1).max(ALIAS_MAX),
  contrasena: z.string().min(1).max(CONTRASENA_MAX),
  recordar: z.boolean().default(false),
});

export type Yo = {
  alias: string;
  rol: "usuario" | "psicologo" | "admin";
  rangoEdad: "14_17" | "18_mas" | null;
};

export type LineaAyudaPublica = {
  id: string;
  nombre: string;
  descripcion: string;
  numero: string;
  marcacion: string;
  horario: string;
  verificada: boolean;
  verificadaEn: string | null;
};

export type LineasAyuda = { generales: LineaAyudaPublica[]; juveniles: LineaAyudaPublica[] };
