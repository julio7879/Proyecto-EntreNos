// Clasificador principal con Gemini (D-54: capa gratuita SOLO para la demo y pruebas con textos de ejemplo).
// Términos de la API de Gemini: usuarios de 18 años o más → las cuentas 14–17 nunca pasan por aquí (D-55).
// Nunca lanza: si no responde en 3 s, bloquea o devuelve algo no válido, entrega null y decide el respaldo local.
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { mensajeUsuario, PROMPT_SISTEMA } from "./prompt.ts";
import type { Clasificador, ResultadoModelo } from "./tipos.ts";

export const MODELO_GEMINI = process.env.GEMINI_MODELO || "gemini-3.5-flash-lite";
export const ESPERA_MAXIMA_GEMINI_MS = 3000;

const EsquemaClasificacion = z.object({
  clasificacion: z.enum(["SEGURO", "REQUIERE_REESCRITURA", "RIESGO_DE_CRISIS"]),
  motivo: z.string(),
  reescritura: z.string().nullable(),
});

/** Esquema JSON equivalente para la salida estructurada de Gemini. */
const ESQUEMA_JSON = {
  type: "object",
  properties: {
    clasificacion: { type: "string", enum: ["SEGURO", "REQUIERE_REESCRITURA", "RIESGO_DE_CRISIS"] },
    motivo: { type: "string" },
    reescritura: { type: ["string", "null"] },
  },
  required: ["clasificacion", "motivo", "reescritura"],
  additionalProperties: false,
};

/** Interpreta el texto devuelto; cualquier cosa fuera del esquema es «sin respuesta». */
export function interpretarRespuestaGemini(texto: string | undefined): ResultadoModelo | null {
  if (!texto) return null;
  try {
    const r = EsquemaClasificacion.safeParse(JSON.parse(texto));
    return r.success ? r.data : null;
  } catch {
    return null;
  }
}

export function crearClasificadorGemini(apiKey: string): Clasificador {
  const ai = new GoogleGenAI({ apiKey });
  return {
    exigeMayoresDeEdad: true,
    async clasificar(texto: string): Promise<ResultadoModelo | null> {
      try {
        const respuesta = await ai.models.generateContent({
          model: MODELO_GEMINI,
          // Solo el texto delimitado: sin alias, sin cuenta, sin foro (RNF-16).
          contents: mensajeUsuario(texto),
          config: {
            systemInstruction: PROMPT_SISTEMA,
            responseMimeType: "application/json",
            responseJsonSchema: ESQUEMA_JSON,
            temperature: 0,
            maxOutputTokens: 600,
            abortSignal: AbortSignal.timeout(ESPERA_MAXIMA_GEMINI_MS),
          },
        });
        return interpretarRespuestaGemini(respuesta.text);
      } catch (e) {
        // Tiempo agotado, bloqueo por seguridad (HTTP 400), cuota o credenciales: decide el respaldo local.
        const estado = (e as { status?: number }).status;
        console.warn("[filtro] Gemini no disponible:", e instanceof Error ? e.name : "desconocido", estado ?? "");
        return null;
      }
    },
  };
}
