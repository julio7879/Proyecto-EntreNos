// Motor de Luciérnaga (RF-61): lógica pura, sin dibujo ni reloj, para poder probarla.
// El tablero da la vuelta por los bordes; chocar con una nube o con la propia estela cuesta un brillo.
import {
  LUCIERNAGA_NIVELES,
  PUNTOS_REENCUADRE,
  bonoDeNivel,
  lucesParaNivel,
  nubesDelNivel,
  puntosPorLuz,
} from "../../../../../servidor/compartido/juegos.ts";
import { LUCES, NUBES } from "./frases.ts";

export const COLUMNAS = 24;
export const FILAS = 16;
/** Pasos de invulnerabilidad después de un golpe (unos 2 segundos). */
export const PASOS_INVULNERABLE = 14;

export type Direccion = "arriba" | "abajo" | "izquierda" | "derecha";
export type Celda = { x: number; y: number };
export type Nube = { id: number; x: number; y: number; frase: number };
export type Luz = { x: number; y: number; tipo: "luz" | "dorada"; frase: number };
export type Evento =
  | { tipo: "luz"; frase: string }
  | { tipo: "reencuadre"; pensamiento: string; reencuadre: string }
  | { tipo: "golpe"; brillos: number }
  | { tipo: "nivel"; nivel: number; sinGolpes: boolean }
  | { tipo: "fin"; ganado: boolean };

export type Partida = {
  nivel: number;
  lucesNivel: number;
  cuerpo: Celda[];
  dir: Direccion;
  cola: Direccion[];
  crecer: number;
  items: Luz[];
  nubes: Nube[];
  brillos: number;
  invulnerable: number;
  puntaje: number;
  lucesTotales: number;
  reencuadres: number;
  golpesNivel: number;
  nivelesSinGolpes: number;
  paso: number;
  terminado: boolean;
  ganado: boolean;
  eventos: Evento[];
  iman: number;
  escudo: number;
};

export type Azar = () => number;
const VECTOR: Record<Direccion, Celda> = { arriba: { x: 0, y: -1 }, abajo: { x: 0, y: 1 }, izquierda: { x: -1, y: 0 }, derecha: { x: 1, y: 0 } };
const OPUESTA: Record<Direccion, Direccion> = { arriba: "abajo", abajo: "arriba", izquierda: "derecha", derecha: "izquierda" };
const envolver = (c: Celda): Celda => ({ x: (c.x + COLUMNAS) % COLUMNAS, y: (c.y + FILAS) % FILAS });
const igual = (a: Celda, b: Celda) => a.x === b.x && a.y === b.y;
/** Una nube ocupa dos celdas en horizontal. */
export const celdasDeNube = (n: Nube): Celda[] => [{ x: n.x, y: n.y }, envolver({ x: n.x + 1, y: n.y })];
const distancia = (a: Celda, b: Celda) => {
  const dx = Math.min(Math.abs(a.x - b.x), COLUMNAS - Math.abs(a.x - b.x));
  const dy = Math.min(Math.abs(a.y - b.y), FILAS - Math.abs(a.y - b.y));
  return Math.max(dx, dy);
};

function ocupada(p: Partida, c: Celda) {
  return p.cuerpo.some((s) => igual(s, c)) || p.nubes.some((n) => celdasDeNube(n).some((x) => igual(x, c))) || p.items.some((i) => igual(i, c));
}

function celdaLibre(p: Partida, azar: Azar, margen = 3): Celda {
  const cabeza = p.cuerpo[0]!;
  for (let intento = 0; intento < 400; intento++) {
    const c = { x: Math.floor(azar() * COLUMNAS), y: Math.floor(azar() * FILAS) };
    if (!ocupada(p, c) && distancia(c, cabeza) >= margen) return c;
  }
  // Tablero casi lleno: cualquier celda libre sirve.
  for (let y = 0; y < FILAS; y++) for (let x = 0; x < COLUMNAS; x++) if (!ocupada(p, { x, y })) return { x, y };
  return { x: 0, y: 0 };
}

function prepararNivel(p: Partida, azar: Azar) {
  p.lucesNivel = 0;
  p.golpesNivel = 0;
  p.cuerpo = [3, 2, 1, 0].map((i) => ({ x: Math.floor(COLUMNAS / 2) - 3 + i, y: Math.floor(FILAS / 2) }));
  p.dir = "derecha";
  p.cola = [];
  p.crecer = 0;
  p.items = [];
  p.nubes = [];
  p.invulnerable = p.escudo;
  const usadas = new Set<number>();
  for (let i = 0; i < nubesDelNivel(p.nivel); i++) {
    const c = celdaLibre(p, azar, 4);
    let frase = Math.floor(azar() * NUBES.length);
    while (usadas.has(frase) && usadas.size < NUBES.length) frase = (frase + 1) % NUBES.length;
    usadas.add(frase);
    // La nube no puede tapar la celda siguiente (ocupa x y x+1).
    p.nubes.push({ id: i, x: c.x, y: c.y, frase });
  }
  p.items.push({ ...celdaLibre(p, azar), tipo: "luz", frase: Math.floor(azar() * LUCES.length) });
}

export function crearPartida(o: { nivel: number; brillos: number; iman: number; escudo: number }, azar: Azar): Partida {
  const p: Partida = {
    nivel: Math.min(Math.max(1, o.nivel), LUCIERNAGA_NIVELES),
    lucesNivel: 0,
    cuerpo: [],
    dir: "derecha",
    cola: [],
    crecer: 0,
    items: [],
    nubes: [],
    brillos: o.brillos,
    invulnerable: 0,
    puntaje: 0,
    lucesTotales: 0,
    reencuadres: 0,
    golpesNivel: 0,
    nivelesSinGolpes: 0,
    paso: 0,
    terminado: false,
    ganado: false,
    eventos: [],
    iman: o.iman,
    escudo: o.escudo,
  };
  prepararNivel(p, azar);
  return p;
}

/** Encola un giro; se ignoran los giros de 180° y los repetidos (como en cualquier juego de serpiente). */
export function girar(p: Partida, d: Direccion) {
  const ultima = p.cola[p.cola.length - 1] ?? p.dir;
  if (d === ultima || d === OPUESTA[ultima] || p.cola.length >= 3) return;
  p.cola.push(d);
}

/** Radio del imán: nivel 1 y 2 atraen a una celda (el 2 también las doradas); nivel 3, a dos. */
const radioIman = (nivel: number) => (nivel >= 3 ? 2 : nivel >= 1 ? 1 : 0);

function comer(p: Partida, item: Luz, azar: Azar) {
  p.items = p.items.filter((i) => i !== item);
  if (item.tipo === "luz") {
    p.lucesNivel++;
    p.lucesTotales++;
    p.puntaje += puntosPorLuz(p.nivel);
    p.crecer += 1;
    p.eventos.push({ tipo: "luz", frase: LUCES[item.frase]! });
    if (p.lucesNivel >= lucesParaNivel(p.nivel)) return subirNivel(p, azar);
    p.items.push({ ...celdaLibre(p, azar), tipo: "luz", frase: Math.floor(azar() * LUCES.length) });
    // Cada 5 luces aparece una luz dorada, si quedan nubes por transformar.
    if (p.lucesNivel % 5 === 0 && p.nubes.length > 0 && !p.items.some((i) => i.tipo === "dorada")) {
      p.items.push({ ...celdaLibre(p, azar), tipo: "dorada", frase: 0 });
    }
    return;
  }
  // Luz dorada: la nube más cercana se transforma en su reencuadre.
  const cabeza = p.cuerpo[0]!;
  const nube = [...p.nubes].sort((a, b) => distancia(a, cabeza) - distancia(b, cabeza))[0];
  if (!nube) return;
  p.nubes = p.nubes.filter((n) => n !== nube);
  p.reencuadres++;
  p.puntaje += PUNTOS_REENCUADRE;
  const f = NUBES[nube.frase]!;
  p.eventos.push({ tipo: "reencuadre", pensamiento: f.pensamiento, reencuadre: f.reencuadre });
}

function subirNivel(p: Partida, azar: Azar) {
  p.puntaje += bonoDeNivel(p.nivel);
  const sinGolpes = p.golpesNivel === 0;
  if (sinGolpes) p.nivelesSinGolpes++;
  p.eventos.push({ tipo: "nivel", nivel: p.nivel, sinGolpes });
  if (p.nivel >= LUCIERNAGA_NIVELES) {
    p.terminado = true;
    p.ganado = true;
    p.eventos.push({ tipo: "fin", ganado: true });
    return;
  }
  p.nivel++;
  prepararNivel(p, azar);
}

/** Las nubes derivan despacio: cada 6 pasos, una celda al azar si hay espacio. */
function moverNubes(p: Partida, azar: Azar) {
  if (p.paso % 6 !== 0) return;
  const cabeza = p.cuerpo[0]!;
  for (const n of p.nubes) {
    const d = (["arriba", "abajo", "izquierda", "derecha"] as Direccion[])[Math.floor(azar() * 4)]!;
    const destino = envolver({ x: n.x + VECTOR[d].x, y: n.y + VECTOR[d].y });
    const prueba: Nube = { ...n, ...destino };
    const libre = celdasDeNube(prueba).every(
      (c) => !p.cuerpo.some((s) => igual(s, c)) && !p.items.some((i) => igual(i, c)) && !p.nubes.some((o) => o !== n && celdasDeNube(o).some((x) => igual(x, c))) && distancia(c, cabeza) >= 2,
    );
    if (libre) {
      n.x = destino.x;
      n.y = destino.y;
    }
  }
}

/** Avanza un paso. Devuelve los eventos ocurridos (y los deja en `p.eventos` hasta que la interfaz los lea). */
export function avanzar(p: Partida, azar: Azar): Evento[] {
  if (p.terminado) return [];
  p.eventos = [];
  p.paso++;
  if (p.cola.length) p.dir = p.cola.shift()!;
  const cabeza = p.cuerpo[0]!;
  const nueva = envolver({ x: cabeza.x + VECTOR[p.dir].x, y: cabeza.y + VECTOR[p.dir].y });

  // La punta de la estela se mueve en este mismo paso, salvo que la luciérnaga esté creciendo.
  const cuerpoQueQueda = p.crecer > 0 ? p.cuerpo : p.cuerpo.slice(0, -1);
  const contraEstela = cuerpoQueQueda.some((s) => igual(s, nueva));
  const contraNube = p.nubes.some((n) => celdasDeNube(n).some((c) => igual(c, nueva)));

  p.cuerpo = [nueva, ...p.cuerpo];
  if (p.crecer > 0) p.crecer--;
  else p.cuerpo.pop();
  if (p.invulnerable > 0) p.invulnerable--;

  if ((contraEstela || contraNube) && p.invulnerable === 0) {
    p.brillos--;
    p.golpesNivel++;
    p.cuerpo = p.cuerpo.slice(0, Math.max(3, Math.ceil(p.cuerpo.length / 2)));
    p.invulnerable = PASOS_INVULNERABLE;
    p.eventos.push({ tipo: "golpe", brillos: p.brillos });
    if (p.brillos <= 0) {
      p.terminado = true;
      p.eventos.push({ tipo: "fin", ganado: false });
      return p.eventos;
    }
  }

  const radio = radioIman(p.iman);
  for (const item of [...p.items]) {
    const alcance = item.tipo === "dorada" && p.iman < 2 ? 0 : radio;
    if (igual(item, nueva) || (alcance > 0 && distancia(item, nueva) <= alcance)) {
      const nivelAntes = p.nivel;
      comer(p, item, azar);
      if (p.terminado || p.nivel !== nivelAntes) return p.eventos;
    }
  }
  moverNubes(p, azar);
  return p.eventos;
}

/** Milisegundos por paso: más rápido cada nivel; la mejora «Calma» lo suaviza. */
export const msPorPaso = (nivel: number, calma: number) => Math.max(70, 165 - nivel * 5) + calma * 18;
