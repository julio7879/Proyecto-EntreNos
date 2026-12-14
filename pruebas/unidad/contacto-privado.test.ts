// D-81, RN-23 (J17): batería de invitaciones a contacto privado en las cartas, con intentos de evasión.
import { readFileSync } from "node:fs";
import path from "node:path";
import { invitaAContacto } from "../../servidor/modulos/cartas/rutas.ts";

const bateria = JSON.parse(readFileSync(path.resolve("pruebas", "baterias", "contacto_privado.json"), "utf8")) as { si: string[]; no: string[] };

describe("Batería de contacto privado en cartas", () => {
  it("detecta todas las invitaciones, también con letras separadas o números", () => {
    expect(bateria.si.filter((t) => !invitaAContacto(t))).toEqual([]);
  });
  it("no bloquea frases amables que se parecen", () => {
    expect(bateria.no.filter((t) => invitaAContacto(t))).toEqual([]);
  });
});
