// Motor de Mi refugio (RF-63): reglas puras del juego incremental, sin reloj ni dibujo.
import {
  CONSTRUCCIONES,
  NIVEL_MAX_CONSTRUCCION,
  SEMILLAS_MAX,
  type Construccion,
  type EstadoRefugio,
} from "../../../../../servidor/compartido/refugio.ts";

export const CRECIMIENTO_COSTO = 1.15;
export const HITOS = [10, 25, 50, 100, 150];
/** Sin conexión el refugio crece a la mitad del ritmo y como máximo 8 horas (RF-63). */
export const TOPE_SIN_CONEXION_S = 8 * 3600;
export const RITMO_SIN_CONEXION = 0.5;
export const BONO_POR_SEMILLA = 0.1;
export const CALMA_PARA_SEMILLA = 1_000_000;

export const nuevoRefugio = (ahora: Date): EstadoRefugio => ({
  calma: 0,
  generadoCiclo: 0,
  generadoTotal: 0,
  construcciones: Object.fromEntries(CONSTRUCCIONES.map((c) => [c.id, 0])),
  semillas: 0,
  amaneceres: 0,
  respiros: 0,
  momentos: 0,
  logros: [],
  ultimaVez: ahora.toISOString(),
});

export const costo = (c: Construccion, nivel: number) => Math.ceil(c.base * CRECIMIENTO_COSTO ** nivel);
/** Costo de comprar `n` niveles seguidos desde `nivel`. */
export function costoDeVarios(c: Construccion, nivel: number, n: number) {
  let total = 0;
  for (let i = 0; i < n && nivel + i < NIVEL_MAX_CONSTRUCCION; i++) total += costo(c, nivel + i);
  return total;
}
/** Cuántos niveles alcanzan con la calma disponible. */
export function cuantosAlcanzan(c: Construccion, nivel: number, calma: number) {
  let n = 0;
  let gasto = 0;
  while (nivel + n < NIVEL_MAX_CONSTRUCCION && gasto + costo(c, nivel + n) <= calma) gasto += costo(c, nivel + n++);
  return n;
}
/** Cada hito de nivel duplica lo que produce esa construcción. */
export const multiplicadorHitos = (nivel: number) => 2 ** HITOS.filter((h) => nivel >= h).length;
export const bonoSemillas = (semillas: number) => 1 + BONO_POR_SEMILLA * semillas;

export const produccionDe = (c: Construccion, nivel: number, semillas: number) => c.produce * nivel * multiplicadorHitos(nivel) * bonoSemillas(semillas);
export const produccionPorSegundo = (e: EstadoRefugio) =>
  CONSTRUCCIONES.reduce((t, c) => t + produccionDe(c, e.construcciones[c.id] ?? 0, e.semillas), 0);
/** Cada respiro da al menos 1 de calma, o el 5 % de lo que produce el refugio por segundo. */
export const calmaPorRespiro = (e: EstadoRefugio) => Math.max(1, produccionPorSegundo(e) * 0.05) * bonoSemillas(e.semillas);

export function sumarCalma(e: EstadoRefugio, cantidad: number): EstadoRefugio {
  return { ...e, calma: Math.min(1e18, e.calma + cantidad), generadoCiclo: Math.min(1e18, e.generadoCiclo + cantidad), generadoTotal: Math.min(1e21, e.generadoTotal + cantidad) };
}

export function comprar(e: EstadoRefugio, id: string, n: number): EstadoRefugio | null {
  const c = CONSTRUCCIONES.find((x) => x.id === id);
  if (!c) return null;
  const nivel = e.construcciones[id] ?? 0;
  const cantidad = Math.min(n, NIVEL_MAX_CONSTRUCCION - nivel);
  if (cantidad <= 0) return null;
  const precio = costoDeVarios(c, nivel, cantidad);
  if (precio > e.calma) return null;
  return { ...e, calma: e.calma - precio, construcciones: { ...e.construcciones, [id]: nivel + cantidad } };
}

/** Lo que creció mientras no estabas: a la mitad del ritmo y con tope de 8 horas. */
export function sinConexion(e: EstadoRefugio, ahora: Date) {
  const segundos = Math.max(0, Math.min(TOPE_SIN_CONEXION_S, (ahora.getTime() - new Date(e.ultimaVez).getTime()) / 1000));
  return { segundos, calma: produccionPorSegundo(e) * segundos * RITMO_SIN_CONEXION };
}

export const semillasPorAmanecer = (generadoCiclo: number) => Math.floor(Math.sqrt(generadoCiclo / CALMA_PARA_SEMILLA));

/** Nuevo amanecer: el refugio vuelve a empezar y las semillas de sol hacen crecer todo un 10 % más cada una. */
export function amanecer(e: EstadoRefugio, ahora: Date): EstadoRefugio {
  const nuevas = semillasPorAmanecer(e.generadoCiclo);
  if (nuevas <= 0) return e;
  return {
    ...nuevoRefugio(ahora),
    semillas: Math.min(SEMILLAS_MAX, e.semillas + nuevas),
    amaneceres: e.amaneceres + 1,
    respiros: e.respiros,
    momentos: e.momentos,
    logros: e.logros,
    generadoTotal: e.generadoTotal,
  };
}

export const nivelRefugio = (e: EstadoRefugio) => CONSTRUCCIONES.reduce((t, c) => t + (e.construcciones[c.id] ?? 0), 0);
export const puntajeRefugio = (e: EstadoRefugio) => nivelRefugio(e) + e.semillas * 10;

export function formatear(n: number) {
  const f = (x: number, sufijo: string) => `${x.toLocaleString("es-CO", { maximumFractionDigits: x < 10 ? 2 : x < 100 ? 1 : 0 })}${sufijo}`;
  if (n < 1_000) return f(n < 10 ? Math.floor(n * 10) / 10 : Math.floor(n), "");
  if (n < 1e6) return f(n / 1e3, " mil");
  if (n < 1e9) return f(n / 1e6, " M");
  if (n < 1e12) return f(n / 1e9, " mil M");
  return f(n / 1e12, " B");
}
