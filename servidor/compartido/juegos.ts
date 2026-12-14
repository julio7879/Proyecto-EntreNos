// Juegos interactivos (D-84 a D-87; RF-58 a RF-63). Cada juego guarda su propio estado (D-86)
// y envía el puntaje de cada partida; el servidor rechaza lo imposible (D-85).
import { z } from "zod";
import { EsquemaEstadoPesca, PESCA_MAX_PUNTAJE } from "./pesca.ts";
import { EsquemaEstadoRefugio, REFUGIO_MAX_PUNTAJE } from "./refugio.ts";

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

// ---------- Luciérnaga (RF-61) ----------
// Reglas que comparten el juego y el servidor: así el máximo posible siempre cuadra con el juego.
export const LUCIERNAGA_NIVELES = 20;
export const lucesParaNivel = (n: number) => 10 + 2 * n;
export const nubesDelNivel = (n: number) => Math.min(2 + Math.floor(n / 2), 10);
export const puntosPorLuz = (n: number) => 10 * n;
export const PUNTOS_REENCUADRE = 50;
export const bonoDeNivel = (n: number) => 100 * n;
/** Todas las luces, todas las nubes transformadas y todos los bonos de los 20 niveles. */
export const LUCIERNAGA_MAX_PUNTAJE = Array.from({ length: LUCIERNAGA_NIVELES }, (_, i) => i + 1).reduce(
  (total, n) => total + lucesParaNivel(n) * puntosPorLuz(n) + nubesDelNivel(n) * PUNTOS_REENCUADRE + bonoDeNivel(n),
  0,
);
export const LUCIERNAGA_COLORES = ["dorada", "durazno", "lavanda", "rosa", "menta", "aurora"] as const;
export type ColorLuciernaga = (typeof LUCIERNAGA_COLORES)[number];
export const LUCIERNAGA_LOGROS = [
  { id: "primera-luz", nombre: "Primera chispa", descripcion: "Atrapa tu primera luz." },
  { id: "nivel-5", nombre: "Vuelo firme", descripcion: "Llega al nivel 5." },
  { id: "nivel-10", nombre: "Noche profunda", descripcion: "Llega al nivel 10." },
  { id: "constelacion", nombre: "Constelación", descripcion: "Completa los 20 niveles." },
  { id: "diez-nubes", nombre: "Cielo despejado", descripcion: "Transforma 10 nubes en total." },
  { id: "mil-luces", nombre: "Mil luces", descripcion: "Atrapa 1.000 luces en total." },
  { id: "sin-golpes", nombre: "Vuelo sereno", descripcion: "Completa un nivel sin perder brillo." },
  { id: "todos-los-colores", nombre: "Todos los colores", descripcion: "Consigue todos los colores de luciérnaga." },
] as const;
export const EsquemaEstadoLuciernaga = z
  .object({
    destellos: z.number().int().min(0).max(10_000_000),
    nivelMasAlto: z.number().int().min(1).max(LUCIERNAGA_NIVELES),
    mejoras: z
      .object({
        brillo: z.number().int().min(0).max(2),
        iman: z.number().int().min(0).max(3),
        calma: z.number().int().min(0).max(2),
        escudo: z.number().int().min(0).max(1),
      })
      .strict(),
    colores: z.array(z.enum(LUCIERNAGA_COLORES)).max(LUCIERNAGA_COLORES.length),
    color: z.enum(LUCIERNAGA_COLORES),
    partidas: z.number().int().min(0).max(10_000_000),
    lucesTotales: z.number().int().min(0).max(100_000_000),
    reencuadres: z.number().int().min(0).max(10_000_000),
    logros: z.array(z.enum(LUCIERNAGA_LOGROS.map((l) => l.id) as [string, ...string[]])).max(LUCIERNAGA_LOGROS.length),
  })
  .strict();
export type EstadoLuciernaga = z.infer<typeof EsquemaEstadoLuciernaga>;

// ---------- Registro de juegos ----------
export const JUEGOS = {
  memoria: { nombre: "Memoria amable", maxPuntaje: MEMORIA_MAX_PUNTAJE, esquema: EsquemaEstadoMemoria },
  luciernaga: { nombre: "Luciérnaga", maxPuntaje: LUCIERNAGA_MAX_PUNTAJE, esquema: EsquemaEstadoLuciernaga },
  pesca: { nombre: "Pesca en calma", maxPuntaje: PESCA_MAX_PUNTAJE, esquema: EsquemaEstadoPesca },
  refugio: { nombre: "Mi refugio", maxPuntaje: REFUGIO_MAX_PUNTAJE, esquema: EsquemaEstadoRefugio },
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
