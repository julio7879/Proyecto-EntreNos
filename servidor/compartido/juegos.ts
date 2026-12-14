// Juegos interactivos (D-84 a D-87; RF-58 a RF-63). Cada juego guarda su propio estado (D-86)
// y envía el puntaje de cada partida; el servidor rechaza lo imposible (D-85).
import { z } from "zod";

// ---------- Memoria amable con niveles (RF-60) ----------
export const MEMORIA_NIVELES = 30;
/** Parejas por nivel: el tablero crece cada pocos niveles. */
export const parejasDelNivel = (nivel: number) => (nivel <= 3 ? 6 : nivel <= 8 ? 8 : nivel <= 14 ? 10 : nivel <= 20 ? 12 : nivel <= 26 ? 15 : 18);
export const MEMORIA_MAX_PAREJAS = 18;
export const MEMORIA_MAX_PUNTAJE = MEMORIA_MAX_PAREJAS * 150 + 1000;
export const MEMORIA_LOGROS = [
  { id: "primer-nivel", nombre: "Primer paso", descripcion: "Completa tu primer nivel." },
  { id: "diez-niveles", nombre: "Constancia", descripcion: "Llega al nivel 10." },
  { id: "sin-errores", nombre: "Memoria clara", descripcion: "Completa un nivel sin un solo intento fallido." },
  { id: "cinco-perfectos", nombre: "Brillo propio", descripcion: "Consigue 3 estrellas en 5 niveles." },
  { id: "contrarreloj", nombre: "Mente ágil", descripcion: "Completa un nivel en contrarreloj." },
  { id: "cien-parejas", nombre: "Cien encuentros", descripcion: "Encuentra 100 parejas en total." },
  { id: "todos-los-mazos", nombre: "Coleccionista", descripcion: "Desbloquea todos los mazos." },
  { id: "treinta-niveles", nombre: "Camino completo", descripcion: "Completa los 30 niveles." },
] as const;
export const MEMORIA_MAZOS = [
  { id: "animo", nombre: "Ánimo", estrellas: 0 },
  { id: "fortalezas", nombre: "Fortalezas", estrellas: 15 },
  { id: "calma", nombre: "Calma", estrellas: 30 },
  { id: "gratitud", nombre: "Gratitud", estrellas: 50 },
  { id: "autocuidado", nombre: "Autocuidado", estrellas: 70 },
] as const;
export type IdMazo = (typeof MEMORIA_MAZOS)[number]["id"];
export const EsquemaEstadoMemoria = z.object({
  nivelMax: z.number().int().min(1).max(MEMORIA_NIVELES),
  /** Estrellas por nivel («1» a «30»), de 0 a 3. */
  estrellas: z.record(z.string().regex(/^([1-9]|[12]\d|30)$/), z.number().int().min(0).max(3)),
  mazo: z.enum(MEMORIA_MAZOS.map((m) => m.id) as [IdMazo, ...IdMazo[]]),
  pistas: z.number().int().min(0).max(99),
  parejasTotales: z.number().int().min(0).max(1_000_000),
  logros: z.array(z.enum(MEMORIA_LOGROS.map((l) => l.id) as [string, ...string[]])).max(MEMORIA_LOGROS.length),
}).strict();
export type EstadoMemoria = z.infer<typeof EsquemaEstadoMemoria>;

// ---------- Registro de juegos ----------
export const JUEGOS = {
  memoria: { nombre: "Memoria amable", maxPuntaje: MEMORIA_MAX_PUNTAJE, esquema: EsquemaEstadoMemoria },
} as const;
export type IdJuego = keyof typeof JUEGOS;
export const IDS_JUEGO = Object.keys(JUEGOS) as IdJuego[];

export const ESTADO_MAX_BYTES = 16 * 1024;
export const EsquemaPartida = z.object({ puntaje: z.number().int().min(0) });
export type ProgresoJuego<E = unknown> = { estado: E | null; mejorMarca: number };
export type RespuestaPartida = { mejorMarca: number; nuevoRecord: boolean };
export type RankingJuego = {
  semanaDesde: string;
  /** Top 20 voluntario (D-85): solo quien activó la casilla de «Mi cuenta». */
  top: { alias: string; puntaje: number }[];
  miMejorSemana: number;
  miMejorMarca: number;
  apareceEnRanking: boolean;
};
