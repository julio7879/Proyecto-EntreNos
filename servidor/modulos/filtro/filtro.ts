// Filtro preventivo (RF-13): respaldo local primero, luego Claude, y gana la clase más grave (RN-10).
import { createHash } from "node:crypto";
import { detectarDatos } from "./datos.ts";
import { evaluarLocal, tieneSenalesDeCrisis } from "./reglasLocales.ts";
import { GRAVEDAD, MOTIVO_POR_DEFECTO, type Clasificacion, type Clasificador, type ResultadoFiltro } from "./tipos.ts";

const PALABRAS_PROHIBIDAS = /\b(error|invalid[oa]|prohibid[oa]|denegad[oa]|violaci[oó]n)\b/i;
const MAX_TEXTO = 2000;

const masGrave = (a: Clasificacion, b: Clasificacion) => (GRAVEDAD[a] >= GRAVEDAD[b] ? a : b);

/** Post-validación de la reescritura y del motivo (Etapa 3 §8.5). */
function limpiarReescritura(reescritura: string | null): string | null {
  if (!reescritura) return null;
  const r = reescritura.trim();
  if (r.length < 5 || r.length > MAX_TEXTO) return null;
  if (tieneSenalesDeCrisis(r)) return null; // nunca una versión «amable» de una incitación (RT-13)
  if (detectarDatos(r).length > 0) return null; // la sugerencia tampoco puede exponer a nadie (RN-18)
  return r;
}
function limpiarMotivo(motivo: string): string {
  const m = motivo.trim();
  if (!m || m.length > 200 || PALABRAS_PROHIBIDAS.test(m)) return MOTIVO_POR_DEFECTO;
  return m;
}

export class Filtro {
  private cache = new Map<string, { resultado: ResultadoFiltro; vence: number }>();

  constructor(
    private clasificador: Clasificador | null,
    private ahora: () => Date = () => new Date(),
    private vigenciaCacheMs = 10 * 60 * 1000,
    private esperaMaximaMs = 3000,
  ) {}

  /** Segunda barrera de tiempo, por si el cliente del modelo no respetara su propio límite. */
  private consultarConLimite(texto: string) {
    if (!this.clasificador) return Promise.resolve(null);
    let temporizador: ReturnType<typeof setTimeout> | undefined;
    const limite = new Promise<null>((resolver) => {
      temporizador = setTimeout(() => resolver(null), this.esperaMaximaMs);
    });
    return Promise.race([this.clasificador.clasificar(texto).catch(() => null), limite]).finally(() => clearTimeout(temporizador));
  }

  /**
   * menor: la cuenta es 14–17; si el proveedor exige mayores de edad, solo decide el respaldo local (D-55).
   * soloLocal: sin consultar al clasificador (p. ej., cuando la cuenta agotó su cupo de análisis).
   */
  async analizar(texto: string, opciones: { menor?: boolean; soloLocal?: boolean } = {}): Promise<ResultadoFiltro> {
    const soloLocal = Boolean(opciones.soloLocal || (opciones.menor && this.clasificador?.exigeMayoresDeEdad));
    const clave = createHash("sha256").update(texto).digest("hex") + (soloLocal ? ":local" : "");
    const enCache = this.cache.get(clave);
    if (enCache && enCache.vence > this.ahora().getTime()) return enCache.resultado;

    const resultado = await this.decidir(texto, soloLocal);
    this.cache.set(clave, { resultado, vence: this.ahora().getTime() + this.vigenciaCacheMs });
    if (this.cache.size > 500) this.cache.delete(this.cache.keys().next().value!);
    return resultado;
  }

  private async decidir(texto: string, soloLocal = false): Promise<ResultadoFiltro> {
    const local = evaluarLocal(texto);

    // 1. Crisis local: responde de inmediato, sin esperar a Claude (RNF-05, G-12, G-17).
    if (local.crisis.length > 0) {
      return { clasificacion: "RIESGO_DE_CRISIS", motivo: "", reescritura: null, fuente: "respaldo", detalles: local.crisis };
    }

    // 2. Datos identificables: no se publican y el texto no sale del servidor (RF-15, RN-18).
    const datos = detectarDatos(texto);
    if (datos.length > 0) {
      return { clasificacion: "DATOS_IDENTIFICABLES", motivo: "", reescritura: null, fuente: "respaldo", detalles: datos };
    }

    const claseLocal: Clasificacion = local.dano.length > 0 ? "REQUIERE_REESCRITURA" : "SEGURO";

    // 3. Clasificador principal (si hay); null = no respondió, tardó o se negó.
    const modelo = soloLocal ? null : await this.consultarConLimite(texto);
    if (!modelo) {
      return {
        clasificacion: claseLocal,
        motivo: claseLocal === "SEGURO" ? "" : MOTIVO_POR_DEFECTO,
        reescritura: null,
        fuente: "respaldo",
        detalles: local.dano,
      };
    }

    // 4. Gana la clase más grave: el modelo nunca rebaja lo que detectó la regla local (RN-10).
    const clasificacion = masGrave(claseLocal, modelo.clasificacion);
    if (clasificacion === "REQUIERE_REESCRITURA") {
      const reescritura = modelo.clasificacion === "REQUIERE_REESCRITURA" ? limpiarReescritura(modelo.reescritura) : null;
      const motivo = modelo.clasificacion === "REQUIERE_REESCRITURA" ? limpiarMotivo(modelo.motivo) : MOTIVO_POR_DEFECTO;
      return { clasificacion, motivo, reescritura, fuente: "principal", detalles: local.dano };
    }
    return { clasificacion, motivo: "", reescritura: null, fuente: "principal", detalles: local.dano };
  }
}
