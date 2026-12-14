// RF-60, D-85: el puntaje de Memoria nunca supera el máximo que acepta el servidor,
// así una partida honesta jamás se rechaza como «imposible».
import { MEMORIA_MAX_PUNTAJE, MEMORIA_NIVELES, parejasDelNivel } from "../../servidor/compartido/juegos.ts";
import { estrellasDe, puntajeDe } from "../../cliente/src/componentes/juegos/MemoriaNiveles.tsx";

describe("Puntaje y estrellas de Memoria amable", () => {
  it("el mejor caso de cada nivel, con todo el tiempo sobrante, cabe en el máximo", () => {
    for (let n = 1; n <= MEMORIA_NIVELES; n++) {
      const p = parejasDelNivel(n);
      expect(puntajeDe(p, p, p * 5 + 15)).toBeLessThanOrEqual(MEMORIA_MAX_PUNTAJE);
      expect(puntajeDe(p, p * 4, null)).toBeGreaterThanOrEqual(p * 100);
    }
  });

  it("las estrellas premian la precisión", () => {
    expect(estrellasDe(8, 8)).toBe(3);
    expect(estrellasDe(8, 12)).toBe(3);
    expect(estrellasDe(8, 17)).toBe(2);
    expect(estrellasDe(8, 30)).toBe(1);
  });
});
