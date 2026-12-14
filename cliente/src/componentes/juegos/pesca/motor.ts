// Motor de Pesca en calma (RF-62): reglas puras, sin dibujo ni reloj, para poder probarlas.
// Lanzar (fuerza → zona), esperar la picada, recoger siguiendo el ritmo y anotar la captura.
import {
  BONO_PERFECTA,
  ESPECIES,
  PUNTOS_RAREZA,
  PUNTOS_SOLTAR,
  type Especie,
  type Fase,
  type Rareza,
  type Zona,
} from "../../../../../servidor/compartido/pesca.ts";
import { PREOCUPACIONES } from "./frases.ts";

export type Azar = () => number;
export type Captura = { tipo: "pez"; especie: Especie } | { tipo: "preocupacion"; texto: string };

export const FASES: Fase[] = ["amanecer", "dia", "atardecer", "noche"];
export const NOMBRE_FASE: Record<Fase, string> = { amanecer: "Amanecer", dia: "Día", atardecer: "Atardecer", noche: "Noche" };

/** El lago empieza en el momento del día real de quien juega. */
export function faseInicial(hora: number): Fase {
  if (hora >= 5 && hora < 9) return "amanecer";
  if (hora >= 9 && hora < 17) return "dia";
  if (hora >= 17 && hora < 19) return "atardecer";
  return "noche";
}
/** Cada 3 lanzamientos el lago avanza al siguiente momento del día. */
export const faseDelLanzamiento = (inicial: Fase, lanzamiento: number): Fase => FASES[(FASES.indexOf(inicial) + Math.floor(lanzamiento / 3)) % 4]!;

/** La caña 0 llega hasta el lago; desde la 1, también al fondo. */
export function zonaPorFuerza(fuerza: number, cana: number): Zona {
  const zona: Zona = fuerza < 0.35 ? "orilla" : fuerza < 0.7 ? "lago" : "fondo";
  return zona === "fondo" && cana < 1 ? "lago" : zona;
}

const PESO: Record<Rareza, number> = { comun: 60, poco_comun: 25, rara: 12, legendaria: 3 };
export const PROBABILIDAD_PREOCUPACION = 0.15;

/** Qué pica: a veces una preocupación; si no, un pez de esa zona y ese momento, según su rareza. El cebo favorece lo raro. */
export function elegirCaptura(zona: Zona, fase: Fase, cebo: number, azar: Azar): Captura {
  if (azar() < PROBABILIDAD_PREOCUPACION) return { tipo: "preocupacion", texto: PREOCUPACIONES[Math.floor(azar() * PREOCUPACIONES.length)]! };
  const posibles = ESPECIES.filter((e) => e.zona === zona && e.fases.includes(fase));
  const peso = (e: Especie) => PESO[e.rareza] * (e.rareza === "rara" || e.rareza === "legendaria" ? 1 + 0.3 * cebo : 1);
  const total = posibles.reduce((t, e) => t + peso(e), 0);
  let r = azar() * total;
  for (const e of posibles) {
    r -= peso(e);
    if (r <= 0) return { tipo: "pez", especie: e };
  }
  return { tipo: "pez", especie: posibles[posibles.length - 1]! };
}

const GOLPES: Record<Rareza, number> = { comun: 3, poco_comun: 4, rara: 5, legendaria: 6 };
export const golpesDeRitmo = (c: Captura) => (c.tipo === "preocupacion" ? 2 : GOLPES[c.especie.rareza]);
/** Milisegundos que tarda el anillo en llegar al centro: lo raro es más rápido. */
export const duracionGolpe = (c: Captura) => (c.tipo === "preocupacion" ? 1300 : { comun: 1150, poco_comun: 1000, rara: 880, legendaria: 780 }[c.especie.rareza]);
/** Margen para acertar el ritmo (proporción del radio): el carrete lo amplía. */
export const margenRitmo = (carrete: number) => 0.18 + 0.06 * carrete;
/** Tensión que suma cada fallo (sobre 100): la caña buena la reduce. */
export const tensionPorFallo = (cana: number) => 34 - (cana >= 2 ? 6 : 0) - (cana >= 3 ? 6 : 0);
/** Espera hasta la picada: la paciencia la acorta. */
export const esperaDePicada = (paciencia: number, azar: Azar) => (2200 + azar() * 3800) * (1 - 0.18 * paciencia);
/** Tiempo para reaccionar cuando pica. */
export const ventanaDePicada = (carrete: number) => 900 + carrete * 250;

/** Un golpe acierta si el anillo está cerca del círculo: `proporcion` es radio del anillo / radio del círculo. */
export const acierta = (proporcion: number, carrete: number) => Math.abs(proporcion - 1) <= margenRitmo(carrete);

export function puntosDe(c: Captura, perfecta: boolean) {
  const base = c.tipo === "preocupacion" ? PUNTOS_SOLTAR : PUNTOS_RAREZA[c.especie.rareza];
  return Math.round(base * (perfecta ? BONO_PERFECTA : 1));
}
/** Escamas: la quinta parte de los puntos. */
export const escamasDe = (puntos: number) => Math.floor(puntos / 5);
