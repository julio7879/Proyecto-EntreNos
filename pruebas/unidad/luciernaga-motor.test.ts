// RF-61: el motor de Luciérnaga sube de nivel, cobra los golpes y nunca supera el máximo que acepta el servidor.
import { LUCIERNAGA_MAX_PUNTAJE, lucesParaNivel, nubesDelNivel } from "../../servidor/compartido/juegos.ts";
import { COLUMNAS, FILAS, avanzar, crearPartida, girar, type Direccion, type Partida } from "../../cliente/src/componentes/juegos/luciernaga/motor.ts";

function semilla(s: number) {
  return () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Bot sencillo: va hacia la luz más cercana y evita la celda de enfrente si está ocupada. */
function decidir(p: Partida): Direccion {
  const c = p.cuerpo[0]!;
  const meta = p.items.find((i) => i.tipo === "dorada") ?? p.items[0]!;
  const dx = ((meta.x - c.x + COLUMNAS * 1.5) % COLUMNAS) - COLUMNAS / 2;
  const dy = ((meta.y - c.y + FILAS * 1.5) % FILAS) - FILAS / 2;
  const opciones: Direccion[] = [];
  if (dx > 0) opciones.push("derecha");
  if (dx < 0) opciones.push("izquierda");
  if (dy > 0) opciones.push("abajo");
  if (dy < 0) opciones.push("arriba");
  opciones.push("arriba", "derecha", "abajo", "izquierda");
  const libre = (d: Direccion) => {
    const v = { arriba: [0, -1], abajo: [0, 1], izquierda: [-1, 0], derecha: [1, 0] }[d];
    const n = { x: (c.x + v[0]! + COLUMNAS) % COLUMNAS, y: (c.y + v[1]! + FILAS) % FILAS };
    return !p.cuerpo.some((s) => s.x === n.x && s.y === n.y) && !p.nubes.some((m) => m.y === n.y && (m.x === n.x || (m.x + 1) % COLUMNAS === n.x));
  };
  return opciones.find(libre) ?? opciones[0]!;
}

describe("Motor de Luciérnaga", () => {
  it("con 60 partidas simuladas, el puntaje nunca supera el máximo y las nubes transformadas no superan las del nivel", () => {
    let maxVisto = 0;
    let nivelMaximo = 0;
    for (let s = 1; s <= 60; s++) {
      const azar = semilla(s);
      const p = crearPartida({ nivel: 1, brillos: 5, iman: s % 4, escudo: 0 }, azar);
      let reencuadresNivel = 0;
      let nivel = p.nivel;
      for (let paso = 0; paso < 8000 && !p.terminado; paso++) {
        girar(p, decidir(p));
        const eventos = avanzar(p, azar);
        for (const e of eventos) {
          if (e.tipo === "reencuadre") reencuadresNivel++;
          if (e.tipo === "nivel") {
            expect(reencuadresNivel).toBeLessThanOrEqual(nubesDelNivel(e.nivel));
            reencuadresNivel = 0;
          }
        }
        if (p.nivel !== nivel) nivel = p.nivel;
        expect(p.puntaje).toBeLessThanOrEqual(LUCIERNAGA_MAX_PUNTAJE);
      }
      maxVisto = Math.max(maxVisto, p.puntaje);
      nivelMaximo = Math.max(nivelMaximo, p.nivel);
    }
    expect(nivelMaximo).toBeGreaterThanOrEqual(3);
    expect(maxVisto).toBeGreaterThan(0);
  }, 60_000);

  it("al atrapar las luces del nivel se sube de nivel con bono", () => {
    const azar = semilla(7);
    const p = crearPartida({ nivel: 1, brillos: 9, iman: 3, escudo: 0 }, azar);
    let subio = false;
    for (let paso = 0; paso < 5000 && !subio; paso++) {
      girar(p, decidir(p));
      subio = avanzar(p, azar).some((e) => e.tipo === "nivel");
    }
    expect(subio).toBe(true);
    expect(p.nivel).toBe(2);
    expect(p.lucesTotales).toBeGreaterThanOrEqual(lucesParaNivel(1));
  });

  it("chocar con la propia estela cuesta un brillo, acorta la estela y da invulnerabilidad", () => {
    const azar = semilla(3);
    const p = crearPartida({ nivel: 1, brillos: 3, iman: 0, escudo: 0 }, azar);
    p.nubes = [];
    p.items = [{ x: 0, y: 0, tipo: "luz", frase: 0 }];
    p.cuerpo = [{ x: 10, y: 8 }, { x: 11, y: 8 }, { x: 11, y: 9 }, { x: 10, y: 9 }, { x: 9, y: 9 }, { x: 8, y: 9 }];
    p.dir = "izquierda";
    girar(p, "abajo"); // la celda (10, 9) es parte de la estela
    const eventos = avanzar(p, azar);
    expect(eventos).toContainEqual({ tipo: "golpe", brillos: 2 });
    expect(p.invulnerable).toBeGreaterThan(0);
    expect(p.cuerpo.length).toBe(3);
  });

  it("sin brillos la partida termina", () => {
    const azar = semilla(5);
    const p = crearPartida({ nivel: 1, brillos: 1, iman: 0, escudo: 0 }, azar);
    p.nubes = [{ id: 0, x: (p.cuerpo[0]!.x + 1) % COLUMNAS, y: p.cuerpo[0]!.y, frase: 0 }];
    const eventos = avanzar(p, azar);
    expect(eventos.at(-1)).toEqual({ tipo: "fin", ganado: false });
    expect(p.terminado).toBe(true);
  });
});
