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

// ---------- Contenido (RF-07, RF-08, RF-09) ----------
export const TEXTO_MIN = 5;
export const TEXTO_MAX = 2000;

export const EsquemaPublicar = z.object({
  foroId: z.string().min(1),
  texto: z.string().trim().min(TEXTO_MIN).max(TEXTO_MAX),
  confirmacion: z.enum(["usar_sugerencia", "publicar_con_aviso"]).optional(),
  idSugerencia: z.string().optional(),
});

export type ForoResumen = { id: string; slug: string; titulo: string; descripcion: string; historias: number };
export type CategoriaConForos = { id: string; slug: string; nombre: string; descripcion: string; foros: ForoResumen[] };

export type HistoriaPublica = {
  id: string;
  alias: string;
  contenido: string;
  creadoEn: string;
  sensible: boolean;
  esEjemplo: boolean;
  esMia: boolean;
};

export type ForoDetalle = {
  foro: { id: string; slug: string; titulo: string; descripcion: string; categoria: { slug: string; nombre: string } };
  historias: HistoriaPublica[];
  hayMas: boolean;
};

export type RespuestaPublicar =
  | { estado: "publicada"; historia: HistoriaPublica }
  | { estado: "requiere_decision"; motivo: string; sugerencia: string | null; idSugerencia: string | null }
  | { estado: "datos_identificables"; tipos: string[] }
  | { estado: "crisis"; lineas: LineasAyuda };

// ---------- Solo para mí (RF-20) ----------
export const EsquemaTextoPrivado = z.object({ contenido: z.string().trim().min(1).max(TEXTO_MAX) });
export type TextoPrivado = { id: string; contenido: string; creadoEn: string; actualizadoEn: string };
