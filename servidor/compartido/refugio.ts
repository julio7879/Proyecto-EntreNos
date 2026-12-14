// Mi refugio (D-84, RF-63): juego incremental. La calma crece con lo que construyes, también mientras
// no estás (con un tope de horas), y un «nuevo amanecer» reinicia el refugio a cambio de semillas de sol
// que hacen crecer todo un poco más. La idea: el progreso de verdad es gradual.
import { z } from "zod";

export type Construccion = { id: string; nombre: string; base: number; produce: number; reflexion: string };

export const CONSTRUCCIONES: Construccion[] = [
  { id: "velas", nombre: "Velas", base: 15, produce: 0.5, reflexion: "Una pequeña luz ya cambia un cuarto oscuro." },
  { id: "plantas", nombre: "Plantas", base: 100, produce: 2, reflexion: "Crecer lleva tiempo, y está bien." },
  { id: "libros", nombre: "Estantería de libros", base: 600, produce: 8, reflexion: "Otras historias nos recuerdan que no estamos solos." },
  { id: "hamaca", nombre: "Hamaca", base: 3_000, produce: 30, reflexion: "Descansar también es avanzar." },
  { id: "fogata", nombre: "Fogata", base: 15_000, produce: 100, reflexion: "Al calor del fuego se conversa mejor." },
  { id: "huerto", nombre: "Huerto", base: 80_000, produce: 400, reflexion: "Lo que cuidas hoy, florece mañana." },
  { id: "estanque", nombre: "Estanque", base: 400_000, produce: 1_500, reflexion: "El agua quieta deja ver el fondo." },
  { id: "observatorio", nombre: "Observatorio", base: 2_000_000, produce: 6_000, reflexion: "Mirar lejos ayuda a poner las cosas en su lugar." },
  { id: "faro", nombre: "Faro", base: 12_000_000, produce: 25_000, reflexion: "Tu luz también guía a otras personas." },
  { id: "jardin-de-estrellas", nombre: "Jardín de estrellas", base: 80_000_000, produce: 100_000, reflexion: "Hasta lo más lejano empezó con un paso." },
];
export const IDS_CONSTRUCCION = CONSTRUCCIONES.map((c) => c.id) as [string, ...string[]];
export const NIVEL_MAX_CONSTRUCCION = 200;
export const SEMILLAS_MAX = 100_000;
/** Puntaje del ranking: el «nivel del refugio» (niveles construidos) más 10 por cada semilla de sol. */
export const REFUGIO_MAX_PUNTAJE = CONSTRUCCIONES.length * NIVEL_MAX_CONSTRUCCION + SEMILLAS_MAX * 10;

export const REFUGIO_LOGROS = [
  { id: "primera-vela", nombre: "Primera luz", descripcion: "Enciende tu primera vela." },
  { id: "cien-respiros", nombre: "Cien respiros", descripcion: "Respira 100 veces en el refugio." },
  { id: "momento-de-calma", nombre: "Presente", descripcion: "Atiende un momento de calma." },
  { id: "cinco-construcciones", nombre: "Hogar", descripcion: "Ten las 5 primeras construcciones." },
  { id: "todas-las-construcciones", nombre: "Refugio completo", descripcion: "Ten las 10 construcciones." },
  { id: "primer-amanecer", nombre: "Nuevo amanecer", descripcion: "Empieza de nuevo con tus primeras semillas de sol." },
  { id: "millon", nombre: "Un millón de calmas", descripcion: "Genera 1.000.000 de calma en total." },
  { id: "nivel-500", nombre: "Paso a paso", descripcion: "Llega al nivel de refugio 500." },
] as const;

const niveles = Object.fromEntries(CONSTRUCCIONES.map((c) => [c.id, z.number().int().min(0).max(NIVEL_MAX_CONSTRUCCION)])) as Record<string, z.ZodNumber>;

export const EsquemaEstadoRefugio = z
  .object({
    calma: z.number().min(0).max(1e18),
    /** Calma generada desde el último amanecer: decide cuántas semillas da el siguiente. */
    generadoCiclo: z.number().min(0).max(1e18),
    generadoTotal: z.number().min(0).max(1e21),
    construcciones: z.object(niveles).strict(),
    semillas: z.number().int().min(0).max(SEMILLAS_MAX),
    amaneceres: z.number().int().min(0).max(1_000_000),
    respiros: z.number().int().min(0).max(1_000_000_000),
    momentos: z.number().int().min(0).max(10_000_000),
    logros: z.array(z.enum(REFUGIO_LOGROS.map((l) => l.id) as [string, ...string[]])).max(REFUGIO_LOGROS.length),
    /** Para calcular lo que creció sin conexión (con tope). */
    ultimaVez: z.string().datetime(),
  })
  .strict();
export type EstadoRefugio = z.infer<typeof EsquemaEstadoRefugio>;
