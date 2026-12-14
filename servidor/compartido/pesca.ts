// Pesca en calma (D-84, RF-62): especies, reglas y estado que comparten el juego y el servidor.
// Una jornada son 10 lanzamientos; el lago sigue la hora del día y hay especies de cada momento.
import { z } from "zod";

export type Zona = "orilla" | "lago" | "fondo";
export type Fase = "amanecer" | "dia" | "atardecer" | "noche";
export type Rareza = "comun" | "poco_comun" | "rara" | "legendaria";
export type Especie = { id: string; nombre: string; zona: Zona; fases: Fase[]; rareza: Rareza; color: string; nota: string };

const TODAS: Fase[] = ["amanecer", "dia", "atardecer", "noche"];

export const ESPECIES: Especie[] = [
  { id: "mojarra", nombre: "Mojarra", zona: "orilla", fases: TODAS, rareza: "comun", color: "#9aa7c7", nota: "Siempre está ahí, como los amigos de siempre." },
  { id: "tilapia", nombre: "Tilapia", zona: "orilla", fases: ["dia", "atardecer"], rareza: "comun", color: "#8f9bb3", nota: "Tranquila y paciente." },
  { id: "guppy", nombre: "Guppy", zona: "orilla", fases: ["dia"], rareza: "comun", color: "#f0a6bd", nota: "Pequeño, pero lleno de color." },
  { id: "sardinata", nombre: "Sardinata", zona: "orilla", fases: ["amanecer", "dia"], rareza: "comun", color: "#c7cfe0", nota: "Nada en grupo: nunca va sola." },
  { id: "pez-cebra", nombre: "Pez cebra", zona: "orilla", fases: ["dia"], rareza: "comun", color: "#b9c1f2", nota: "Sus rayas son su forma de ser." },
  { id: "capitan", nombre: "Capitán", zona: "orilla", fases: ["noche"], rareza: "poco_comun", color: "#7d6b5a", nota: "Sale de noche, sin prisa." },
  { id: "corroncho", nombre: "Corroncho", zona: "orilla", fases: ["amanecer"], rareza: "poco_comun", color: "#6f6a5e", nota: "Madruga para ver el primer sol." },
  { id: "pez-angel", nombre: "Pez ángel", zona: "orilla", fases: ["dia"], rareza: "poco_comun", color: "#e3e7fb", nota: "Se mueve como si flotara." },
  { id: "cucha", nombre: "Cucha", zona: "orilla", fases: ["noche"], rareza: "poco_comun", color: "#5c5348", nota: "Limpia el lago sin que nadie lo note." },
  { id: "pez-luna", nombre: "Pez luna", zona: "orilla", fases: ["noche"], rareza: "rara", color: "#e8e0b8", nota: "Brilla un poco cuando hay luna." },
  { id: "carpa-dorada", nombre: "Carpa dorada", zona: "orilla", fases: ["atardecer"], rareza: "rara", color: "#f2a541", nota: "Guarda el color del atardecer." },
  { id: "pez-de-la-calma", nombre: "Pez de la calma", zona: "orilla", fases: ["atardecer"], rareza: "legendaria", color: "#9fe0bd", nota: "Dicen que aparece cuando por fin respiras despacio." },
  { id: "trucha-arcoiris", nombre: "Trucha arcoíris", zona: "lago", fases: ["amanecer", "dia"], rareza: "comun", color: "#d98ba3", nota: "Prefiere el agua fresca de la mañana." },
  { id: "bocachico", nombre: "Bocachico", zona: "lago", fases: TODAS, rareza: "comun", color: "#a9b0c4", nota: "Viaja lejos y siempre vuelve." },
  { id: "nicuro", nombre: "Nicuro", zona: "lago", fases: ["noche"], rareza: "comun", color: "#8a8170", nota: "Sus bigotes sienten lo que no se ve." },
  { id: "cachama", nombre: "Cachama", zona: "lago", fases: ["dia"], rareza: "comun", color: "#7b8a9e", nota: "Grande y amable." },
  { id: "mojarra-amarilla", nombre: "Mojarra amarilla", zona: "lago", fases: ["amanecer"], rareza: "comun", color: "#f2c14e", nota: "Se lleva el primer rayo de sol." },
  { id: "bagre-rayado", nombre: "Bagre rayado", zona: "lago", fases: ["noche"], rareza: "poco_comun", color: "#6b6458", nota: "Nada en la oscuridad con confianza." },
  { id: "sabalo", nombre: "Sábalo", zona: "lago", fases: ["dia"], rareza: "poco_comun", color: "#c9d1e3", nota: "Salta cuando está feliz." },
  { id: "dorada", nombre: "Dorada", zona: "lago", fases: ["atardecer"], rareza: "poco_comun", color: "#e9b44c", nota: "Refleja la última luz del día." },
  { id: "pavon", nombre: "Pavón", zona: "lago", fases: ["dia"], rareza: "poco_comun", color: "#7fb89a", nota: "Tiene un ojo pintado en la cola." },
  { id: "pez-hoja", nombre: "Pez hoja", zona: "lago", fases: ["atardecer"], rareza: "rara", color: "#a7864a", nota: "Se parece tanto a una hoja que flota tranquilo." },
  { id: "koi-sereno", nombre: "Koi sereno", zona: "lago", fases: ["amanecer"], rareza: "rara", color: "#ff9b71", nota: "Paciente: nada contra la corriente sin apuro." },
  { id: "pez-linterna", nombre: "Pez linterna", zona: "lago", fases: ["noche"], rareza: "rara", color: "#ffe08a", nota: "Lleva su propia luz." },
  { id: "arawana", nombre: "Arawana", zona: "lago", fases: ["dia"], rareza: "rara", color: "#d9dde8", nota: "Salta para mirar el cielo." },
  { id: "pez-nube", nombre: "Pez nube", zona: "lago", fases: ["dia"], rareza: "rara", color: "#f5f6fc", nota: "Suave como una nube que pasa." },
  { id: "pez-arcoiris-del-alba", nombre: "Pez arcoíris del alba", zona: "lago", fases: ["amanecer"], rareza: "legendaria", color: "#c9a7ff", nota: "Solo lo ve quien madruga con calma." },
  { id: "koi-de-luna", nombre: "Koi de luna", zona: "lago", fases: ["noche"], rareza: "legendaria", color: "#e3e7fb", nota: "Nada en el reflejo de la luna." },
  { id: "anguila", nombre: "Anguila", zona: "fondo", fases: ["noche"], rareza: "comun", color: "#5a5f7a", nota: "Se desliza entre las piedras." },
  { id: "barbudo", nombre: "Barbudo", zona: "fondo", fases: TODAS, rareza: "comun", color: "#7a7364", nota: "Viejo y sabio." },
  { id: "pez-piedra", nombre: "Pez piedra del lago", zona: "fondo", fases: ["dia"], rareza: "comun", color: "#8c877c", nota: "Quieto, firme, en su lugar." },
  { id: "bagre-tigre", nombre: "Bagre tigre", zona: "fondo", fases: ["noche"], rareza: "poco_comun", color: "#b08a4a", nota: "Valiente en lo profundo." },
  { id: "raya-de-rio", nombre: "Raya de río", zona: "fondo", fases: ["atardecer"], rareza: "poco_comun", color: "#6d6a8f", nota: "Planea como un pájaro bajo el agua." },
  { id: "pez-espejo", nombre: "Pez espejo", zona: "fondo", fases: ["dia"], rareza: "poco_comun", color: "#cfd6e6", nota: "Te muestra tu reflejo, con cariño." },
  { id: "arapaima", nombre: "Arapaima", zona: "fondo", fases: ["dia"], rareza: "rara", color: "#a5534e", nota: "Uno de los peces más grandes del río." },
  { id: "pez-abisal", nombre: "Pez abisal", zona: "fondo", fases: ["noche"], rareza: "rara", color: "#3b3f99", nota: "Vive donde casi no llega la luz, y aun así brilla." },
  { id: "dorado-gigante", nombre: "Dorado gigante", zona: "fondo", fases: ["atardecer"], rareza: "rara", color: "#d99a2b", nota: "Fuerte, pero nunca apurado." },
  { id: "pez-estrella", nombre: "Pez estrella del lago", zona: "fondo", fases: ["noche"], rareza: "rara", color: "#f7d488", nota: "Una estrella que eligió el agua." },
  { id: "gran-bagre-sabio", nombre: "Gran bagre sabio", zona: "fondo", fases: ["noche"], rareza: "legendaria", color: "#8a7a5e", nota: "Ha visto pasar mil tormentas y sigue aquí." },
  { id: "guardian-del-fondo", nombre: "Guardián del fondo", zona: "fondo", fases: ["dia"], rareza: "legendaria", color: "#4f8a6e", nota: "Cuida el lago en silencio." },
];
export const IDS_ESPECIE = ESPECIES.map((e) => e.id) as [string, ...string[]];

export const LANZAMIENTOS_POR_JORNADA = 10;
export const PUNTOS_RAREZA: Record<Rareza, number> = { comun: 20, poco_comun: 50, rara: 120, legendaria: 300 };
export const PUNTOS_SOLTAR = 40;
/** Una captura sin fallar el ritmo vale 1,5 veces. */
export const BONO_PERFECTA = 1.5;
export const PESCA_MAX_PUNTAJE = LANZAMIENTOS_POR_JORNADA * PUNTOS_RAREZA.legendaria * BONO_PERFECTA;

export const PESCA_LOGROS = [
  { id: "primer-pez", nombre: "Primer pez", descripcion: "Atrapa tu primer pez." },
  { id: "diez-especies", nombre: "Pequeña colección", descripcion: "Registra 10 especies en tu álbum." },
  { id: "veinte-especies", nombre: "Conocedor del lago", descripcion: "Registra 20 especies." },
  { id: "album-completo", nombre: "Álbum completo", descripcion: "Registra las 40 especies." },
  { id: "primera-legendaria", nombre: "Leyenda del lago", descripcion: "Atrapa un pez legendario." },
  { id: "soltar-diez", nombre: "Manos ligeras", descripcion: "Suelta 10 preocupaciones." },
  { id: "jornada-perfecta", nombre: "Ritmo sereno", descripcion: "Termina una jornada sin fallar ningún ritmo." },
  { id: "pesca-nocturna", nombre: "Bajo las estrellas", descripcion: "Atrapa 5 peces de noche." },
] as const;

export const EsquemaEstadoPesca = z
  .object({
    escamas: z.number().int().min(0).max(10_000_000),
    mejoras: z
      .object({
        cana: z.number().int().min(0).max(3),
        carrete: z.number().int().min(0).max(2),
        cebo: z.number().int().min(0).max(2),
        paciencia: z.number().int().min(0).max(2),
      })
      .strict(),
    // Solo las especies atrapadas: en zod 4, z.record con enum exigiría las 40.
    album: z.partialRecord(z.enum(IDS_ESPECIE), z.number().int().min(1).max(10_000_000)),
    preocupacionesSoltadas: z.number().int().min(0).max(10_000_000),
    capturasNocturnas: z.number().int().min(0).max(10_000_000),
    jornadas: z.number().int().min(0).max(10_000_000),
    logros: z.array(z.enum(PESCA_LOGROS.map((l) => l.id) as [string, ...string[]])).max(PESCA_LOGROS.length),
  })
  .strict();
export type EstadoPesca = z.infer<typeof EsquemaEstadoPesca>;
