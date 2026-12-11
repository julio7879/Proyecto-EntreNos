// Detección de datos identificables (RF-15, RN-18): devuelve los tipos encontrados, nunca los datos.
import { readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { RAIZ } from "../../config.ts";

const Esquema = z.object({ reglas: z.array(z.object({ tipo: z.string(), patron: z.string() })) });
const reglas = Esquema.parse(JSON.parse(readFileSync(path.join(RAIZ, "config", "reglas", "datos.json"), "utf8"))).reglas.map(
  (r) => ({ tipo: r.tipo, expresion: new RegExp(r.patron, "u") }),
);

const preparar = (texto: string) => texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export function detectarDatos(texto: string): string[] {
  const t = preparar(texto);
  const tipos = new Set<string>();
  for (const r of reglas) if (r.expresion.test(t)) tipos.add(r.tipo);
  return [...tipos];
}
