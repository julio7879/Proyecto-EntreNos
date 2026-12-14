// Cupo de análisis por cuenta (RF-35) sin perder nunca una crisis (RN-07).
// Si se agotó el cupo, el texto igual pasa por las reglas locales: una crisis siempre abre la ayuda.
import type { Contexto } from "../../contexto.ts";
import { HORA, mensajePublicar } from "../../middleware/limites.ts";
import type { UsuarioSesion } from "../identidad/sesiones.ts";
import type { ResultadoFiltro } from "./tipos.ts";

/**
 * exigirCupo: true para lo que va a leer otra persona (foros, cartas): sin cupo y sin crisis, responde 429
 * y el texto no se guarda. Los textos privados (diario, frasco, cartas al futuro) usan solo las reglas locales (D-92).
 */
export async function analizarConCupo(ctx: Contexto, yo: UsuarioSesion, texto: string, opciones: { exigirCupo: boolean }): Promise<ResultadoFiltro> {
  let sinCupo: unknown = null;
  try {
    ctx.limitador!.consumir(`analizar:${yo.id}`, ctx.parametros.limites.analisisPorHora, HORA, mensajePublicar);
  } catch (e) {
    sinCupo = e;
  }
  const resultado = await ctx.filtro.analizar(texto, { menor: yo.rangoEdad === "14_17", soloLocal: sinCupo !== null });
  if (sinCupo !== null && opciones.exigirCupo && resultado.clasificacion !== "RIESGO_DE_CRISIS") throw sinCupo;
  return resultado;
}
