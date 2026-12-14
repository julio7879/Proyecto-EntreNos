// Clasificador principal con DeepSeek (D-56): SOLO demo y pruebas con textos de ejemplo.
// Sus términos (consultados el 2026-12-11): datos procesados y guardados en China, no pensado para datos de salud,
// menores solo con consentimiento de un tutor (que EntreNos no puede comprobar) → las cuentas 14–17 no pasan por aquí.
// API compatible con OpenAI; se llama con fetch para no sumar dependencias. Nunca lanza: ante cualquier fallo, null.
import { z } from "zod";
import { mensajeUsuario, PROMPT_SISTEMA } from "./prompt.ts";
import type { Clasificador, ResultadoModelo } from "./tipos.ts";

export const MODELO_DEEPSEEK = process.env.DEEPSEEK_MODELO || "deepseek-flash";
const URL_BASE = "https://api.deepseek.com";
const ESPERA_MAXIMA_MS = 3000;

// El modo JSON de DeepSeek exige mencionar «json» y dar un ejemplo del formato.
const INSTRUCCION_JSON = `

Responde únicamente con un objeto json con este formato exacto, sin texto adicional:
{"clasificacion": "SEGURO", "motivo": "", "reescritura": null}`;

const EsquemaClasificacion = z.object({
  clasificacion: z.enum(["SEGURO", "REQUIERE_REESCRITURA", "RIESGO_DE_CRISIS"]),
  motivo: z.string(),
  reescritura: z.string().nullable(),
});

export function interpretarRespuestaDeepSeek(contenido: string | undefined | null): ResultadoModelo | null {
  if (!contenido || !contenido.trim()) return null; // puede devolver solo espacios si el JSON falla
  try {
    const r = EsquemaClasificacion.safeParse(JSON.parse(contenido));
    return r.success ? r.data : null;
  } catch {
    return null;
  }
}

export function crearClasificadorDeepSeek(apiKey: string, hacerFetch: typeof fetch = fetch): Clasificador {
  return {
    exigeMayoresDeEdad: true,
    async clasificar(texto: string): Promise<ResultadoModelo | null> {
      try {
        const r = await hacerFetch(`${URL_BASE}/chat/completions`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
          body: JSON.stringify({
            model: MODELO_DEEPSEEK,
            // Solo el texto delimitado: sin alias, sin cuenta, sin foro (RNF-16).
            messages: [
              { role: "system", content: PROMPT_SISTEMA + INSTRUCCION_JSON },
              { role: "user", content: mensajeUsuario(texto) },
            ],
            response_format: { type: "json_object" },
            temperature: 0,
            max_tokens: 600,
            stream: false,
          }),
          signal: AbortSignal.timeout(ESPERA_MAXIMA_MS),
        });
        if (!r.ok) {
          console.warn("[filtro] DeepSeek no disponible:", r.status);
          return null;
        }
        const datos = (await r.json()) as { choices?: { message?: { content?: string } }[] };
        return interpretarRespuestaDeepSeek(datos.choices?.[0]?.message?.content);
      } catch (e) {
        console.warn("[filtro] DeepSeek no disponible:", e instanceof Error ? e.name : "desconocido");
        return null;
      }
    },
  };
}
