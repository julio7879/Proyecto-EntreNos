// Clasificador principal con Claude Haiku 5.5 (D-22, Arquitectura §4.1).
// Nunca lanza: si no responde en 3 s, se niega o devuelve algo no válido, entrega null y decide el respaldo local.
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { mensajeUsuario, PROMPT_SISTEMA } from "./prompt.ts";
import type { Clasificador, ResultadoModelo } from "./tipos.ts";

export const MODELO = "claude-haiku-5-5";
export const ESPERA_MAXIMA_MS = 3000;

const EsquemaClasificacion = z.object({
  clasificacion: z.enum(["SEGURO", "REQUIERE_REESCRITURA", "RIESGO_DE_CRISIS"]),
  motivo: z.string(),
  reescritura: z.string().nullable(),
});

export function crearClasificadorClaude(cliente = new Anthropic({ timeout: ESPERA_MAXIMA_MS, maxRetries: 0 })): Clasificador {
  return {
    async clasificar(texto: string): Promise<ResultadoModelo | null> {
      try {
        const respuesta = await cliente.messages.parse({
          model: MODELO,
          max_tokens: 600,
          // En Haiku 5.5 se puede desactivar el razonamiento con esfuerzo high o menor: menos latencia.
          thinking: { type: "disabled" },
          output_config: { effort: "low", format: zodOutputFormat(EsquemaClasificacion) },
          system: PROMPT_SISTEMA,
          // Solo el texto: sin alias, sin cuenta, sin foro (RNF-16).
          messages: [{ role: "user", content: mensajeUsuario(texto) }],
        });
        if (respuesta.stop_reason === "refusal") return null;
        return respuesta.parsed_output ?? null;
      } catch (e) {
        // Tiempo agotado, red, cuota o credenciales: el respaldo local se encarga (RNF-06).
        console.warn("[filtro] clasificador principal no disponible:", e instanceof Error ? e.name : "desconocido");
        return null;
      }
    },
  };
}

/** Solo se crea el clasificador si hay credenciales; si no, el filtro funciona con el respaldo local. */
export function clasificadorDesdeEntorno(): Clasificador | null {
  if (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN) {
    console.warn("[filtro] Sin ANTHROPIC_API_KEY: se usará solo el respaldo local.");
    return null;
  }
  return crearClasificadorClaude();
}
