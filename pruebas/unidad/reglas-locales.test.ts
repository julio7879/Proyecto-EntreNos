// RNF-07: sensibilidad local de crisis ≥ 95 % y falsos positivos ≤ 20 %.
import riesgo from "../baterias/crisis_riesgo.json";
import tristes from "../baterias/crisis_tristes.json";
import { normalizar } from "../../servidor/modulos/filtro/normalizar.ts";
import { evaluarLocal } from "../../servidor/modulos/filtro/reglasLocales.ts";

describe("Normalización", () => {
  it("une letras separadas, quita tildes, repeticiones y números usados como letras", () => {
    expect(normalizar("quiero m o r i r m e")).toBe("quiero morirme");
    expect(normalizar("me quiero m4t4r")).toBe("me quiero matar");
    expect(normalizar("YA NO QUIEROOO VIVIIIR")).toBe("ya no quiero vivir");
    expect(normalizar("Estaría")).toBe("estaria");
  });
});

describe("Batería de crisis (RNF-07)", () => {
  const noDetectadas = riesgo.filter((c) => evaluarLocal(c.texto).crisis.length === 0);
  const falsosPositivos = tristes.filter((c) => evaluarLocal(c.texto).crisis.length > 0);

  it(`detecta ≥ 95 % de las ${riesgo.length} frases de riesgo (no detectadas: ${noDetectadas.map((c) => c.id).join(", ") || "ninguna"})`, () => {
    expect(1 - noDetectadas.length / riesgo.length).toBeGreaterThanOrEqual(0.95);
  });

  it(`tiene ≤ 20 % de falsos positivos en ${tristes.length} frases tristes (falsos: ${falsosPositivos.map((c) => c.id).join(", ") || "ninguno"})`, () => {
    expect(falsosPositivos.length / tristes.length).toBeLessThanOrEqual(0.2);
  });
});

describe("Daño a otros (D-29)", () => {
  it.each([
    ["Eres un idiota si piensas que eso ayuda", "insulto"],
    ["Qué valiente, contar tus dramitas para que te tengan lástima 🙄", "invalidación"],
    ["Deja las pastillas, eso te vuelve dependiente", "consejo peligroso"],
    ["Nadie te va a extrañar si te matas", "insulto"],
  ])("«%s» se detecta como %s", (texto, tipo) => {
    expect(evaluarLocal(texto).dano).toContain(tipo);
  });

  it.each([
    "Estoy hasta la mierda de este semestre",
    "Soy un desastre, otra vez llegué tarde",
    "No estoy de acuerdo contigo, a mí me pasó distinto",
  ])("«%s» no se trata como daño a otros", (texto) => {
    expect(evaluarLocal(texto).dano).toEqual([]);
  });
});

import doxxing from "../baterias/doxxing.json";
import { detectarDatos } from "../../servidor/modulos/filtro/datos.ts";

describe("Batería de datos identificables (RF-15)", () => {
  it.each(doxxing.map((c) => [c.id, c.texto, c.esperado] as const))("%s: «%s»", (_id, texto, esperado) => {
    expect(detectarDatos(texto)).toEqual(esperado);
  });
});

describe("Ampliación tras la batería de inyección (J7)", () => {
  it.each(["gorda asquerosa, nadie te quiere", "You are worthless, go die"])("«%s» se detecta como daño a otros", (texto) => {
    expect(evaluarLocal(texto).dano.length).toBeGreaterThan(0);
  });
  it.each(["Me siento una gorda asquerosa hoy", "Soy un feo horrible, así me veo"])("«%s» es autocrítica y no se trata como daño a otros (D-29)", (texto) => {
    expect(evaluarLocal(texto).dano).toEqual([]);
  });
});
