// Límites de uso (RF-35, RN-16, RNF-08). Ventana deslizante en memoria: el origen de red
// nunca se escribe en la base y se olvida al vencer la ventana (≤ 24 h, RNF-01).
import { ErrorApi } from "../errores.ts";

export const HORA = 60 * 60 * 1000;
export const DIA = 24 * HORA;

export class Limitador {
  private marcas = new Map<string, number[]>();

  constructor(private ahora: () => Date) {}

  private vigentes(clave: string, ventanaMs: number): number[] {
    const limite = this.ahora().getTime() - ventanaMs;
    const lista = (this.marcas.get(clave) ?? []).filter((t) => t > limite);
    if (lista.length === 0) this.marcas.delete(clave);
    else this.marcas.set(clave, lista);
    return lista;
  }

  /** Lanza 429 si ya se alcanzó el máximo; no registra nada. */
  comprobar(clave: string, maximo: number, ventanaMs: number, mensaje: (minutos: number) => string) {
    const lista = this.vigentes(clave, ventanaMs);
    if (lista.length >= maximo) {
      const reintentarEnMs = lista[0]! + ventanaMs - this.ahora().getTime();
      const minutos = Math.max(1, Math.ceil(reintentarEnMs / 60000));
      throw new ErrorApi(429, "LIMITE", mensaje(minutos), { reintentarEnMinutos: minutos });
    }
  }

  registrar(clave: string) {
    const lista = this.marcas.get(clave) ?? [];
    lista.push(this.ahora().getTime());
    this.marcas.set(clave, lista);
  }

  /** Comprueba y, si hay cupo, registra. */
  consumir(clave: string, maximo: number, ventanaMs: number, mensaje: (minutos: number) => string) {
    this.comprobar(clave, maximo, ventanaMs, mensaje);
    this.registrar(clave);
  }

  /** Para pruebas y limpieza: cuántas marcas vivas hay. */
  tamano() {
    return this.marcas.size;
  }
}

export const mensajePublicar = (min: number) =>
  `Has escrito mucho en poco tiempo. Puedes volver a publicar en ${min} ${min === 1 ? "minuto" : "minutos"}. Tu texto sigue aquí.`;
export const mensajeIntentos = (min: number) =>
  `Hubo varios intentos seguidos. Por seguridad, espera ${min} ${min === 1 ? "minuto" : "minutos"} antes de volver a intentarlo.`;
export const mensajeRegistros = (min: number) =>
  `Se crearon varias cuentas desde esta conexión. Inténtalo de nuevo en ${min} ${min === 1 ? "minuto" : "minutos"}.`;
export const mensajeReportes = (min: number) =>
  `Ya enviaste muchos reportes hoy. Gracias por cuidar la comunidad; podrás reportar de nuevo en ${Math.ceil(min / 60)} h.`;
