// RF-62: reglas de Pesca en calma.
import { ESPECIES, LANZAMIENTOS_POR_JORNADA, PESCA_MAX_PUNTAJE } from "../../servidor/compartido/pesca.ts";
import {
  acierta,
  elegirCaptura,
  faseDelLanzamiento,
  faseInicial,
  puntosDe,
  zonaPorFuerza,
  type Captura,
} from "../../cliente/src/componentes/juegos/pesca/motor.ts";

function semilla(s: number) {
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

describe("Motor de Pesca en calma", () => {
  it("el lago sigue la hora real y avanza cada 3 lanzamientos", () => {
    expect([6, 12, 18, 23, 2].map(faseInicial)).toEqual(["amanecer", "dia", "atardecer", "noche", "noche"]);
    expect([0, 2, 3, 6, 9].map((n) => faseDelLanzamiento("atardecer", n))).toEqual(["atardecer", "atardecer", "noche", "amanecer", "dia"]);
  });

  it("sin caña mejorada no se llega al fondo", () => {
    expect(zonaPorFuerza(0.1, 0)).toBe("orilla");
    expect(zonaPorFuerza(0.5, 0)).toBe("lago");
    expect(zonaPorFuerza(0.9, 0)).toBe("lago");
    expect(zonaPorFuerza(0.9, 1)).toBe("fondo");
  });

  it("solo pican especies de esa zona y ese momento; cada combinación tiene al menos una", () => {
    const azar = semilla(42);
    for (const zona of ["orilla", "lago", "fondo"] as const)
      for (const fase of ["amanecer", "dia", "atardecer", "noche"] as const) {
        expect(ESPECIES.some((e) => e.zona === zona && e.fases.includes(fase)), `${zona}/${fase}`).toBe(true);
        for (let i = 0; i < 200; i++) {
          const c = elegirCaptura(zona, fase, 2, azar);
          if (c.tipo === "pez") {
            expect(c.especie.zona).toBe(zona);
            expect(c.especie.fases).toContain(fase);
          }
        }
      }
  });

  it("el cebo hace más probable lo raro", () => {
    const contar = (cebo: number) => {
      const azar = semilla(7);
      let raros = 0;
      for (let i = 0; i < 20000; i++) {
        const c = elegirCaptura("lago", "noche", cebo, azar);
        if (c.tipo === "pez" && (c.especie.rareza === "rara" || c.especie.rareza === "legendaria")) raros++;
      }
      return raros;
    };
    expect(contar(2)).toBeGreaterThan(contar(0));
  });

  it("una jornada perfecta de legendarios es exactamente el máximo que acepta el servidor", () => {
    const leyenda: Captura = { tipo: "pez", especie: ESPECIES.find((e) => e.rareza === "legendaria")! };
    expect(puntosDe(leyenda, true) * LANZAMIENTOS_POR_JORNADA).toBe(PESCA_MAX_PUNTAJE);
    expect(puntosDe({ tipo: "preocupacion", texto: "x" }, true)).toBeLessThan(puntosDe(leyenda, true));
  });

  it("el ritmo acierta cerca del círculo y el carrete da más margen", () => {
    expect(acierta(1.1, 0)).toBe(true);
    expect(acierta(1.3, 0)).toBe(false);
    expect(acierta(1.28, 2)).toBe(true);
  });
});
