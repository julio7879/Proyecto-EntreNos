// Tipos del filtro preventivo (RF-13, Arquitectura §3–§4).
export type Clasificacion = "SEGURO" | "REQUIERE_REESCRITURA" | "DATOS_IDENTIFICABLES" | "RIESGO_DE_CRISIS";

export const GRAVEDAD: Record<Clasificacion, number> = {
  SEGURO: 0,
  REQUIERE_REESCRITURA: 1,
  DATOS_IDENTIFICABLES: 2,
  RIESGO_DE_CRISIS: 3,
};

export type ResultadoFiltro = {
  clasificacion: Clasificacion;
  motivo: string;
  reescritura: string | null;
  /** «principal» si respondió Claude; «respaldo» si decidió solo la regla local. */
  fuente: "principal" | "respaldo";
  /** Familias o tipos detectados por las reglas locales (nunca el texto). */
  detalles: string[];
};

export type ResultadoModelo = {
  clasificacion: "SEGURO" | "REQUIERE_REESCRITURA" | "RIESGO_DE_CRISIS";
  motivo: string;
  reescritura: string | null;
};

/** El clasificador principal: devuelve null si no responde, tarda, rechaza o devuelve algo no válido. */
export interface Clasificador {
  clasificar(texto: string): Promise<ResultadoModelo | null>;
  /** Si el proveedor exige usuarios de 18 o más (Gemini, D-55), las cuentas 14–17 usan solo el respaldo local. */
  exigeMayoresDeEdad?: boolean;
}

export const MOTIVO_POR_DEFECTO = "Así como está, podría herir a quien lo lea.";
