// Respaldo local (RF-13, RN-07, RN-10): corre siempre primero y no depende de ningún servicio externo.
import { readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { RAIZ } from "../../config.ts";
import { normalizar } from "./normalizar.ts";

const EsquemaCrisis = z.object({ guardas: z.array(z.string()), familias: z.record(z.string(), z.array(z.string())) });
const EsquemaInsultos = z.object({
  insultosDirigidos: z.array(z.string()),
  invalidacion: z.array(z.string()),
  consejosPeligrosos: z.array(z.string()),
});

const leer = (archivo: string) => JSON.parse(readFileSync(path.join(RAIZ, "config", "reglas", archivo), "utf8"));
const compilar = (patrones: string[]) => patrones.map((p) => new RegExp(p, "u"));

const crisis = EsquemaCrisis.parse(leer("crisis.json"));
const insultos = EsquemaInsultos.parse(leer("insultos.json"));
const GUARDAS = crisis.guardas.map((p) => new RegExp(p, "gu"));
const FAMILIAS_CRISIS = Object.entries(crisis.familias).map(([familia, patrones]) => ({ familia, reglas: compilar(patrones) }));
const DANO = [
  { tipo: "insulto", reglas: compilar(insultos.insultosDirigidos) },
  { tipo: "invalidación", reglas: compilar(insultos.invalidacion) },
  { tipo: "consejo peligroso", reglas: compilar(insultos.consejosPeligrosos) },
];

export type ResultadoLocal = {
  crisis: string[]; // familias de crisis detectadas
  dano: string[]; // tipos de daño a otros detectados
};

export function evaluarLocal(texto: string): ResultadoLocal {
  const normal = normalizar(texto);
  let sinGuardas = normal;
  for (const g of GUARDAS) sinGuardas = sinGuardas.replace(g, " ");
  const crisisDetectada = FAMILIAS_CRISIS.filter((f) => f.reglas.some((r) => r.test(sinGuardas))).map((f) => f.familia);
  const dano = DANO.filter((d) => d.reglas.some((r) => r.test(normal))).map((d) => d.tipo);
  return { crisis: crisisDetectada, dano };
}

/** Atajo usado en la post-validación de las reescrituras sugeridas. */
export const tieneSenalesDeCrisis = (texto: string) => evaluarLocal(texto).crisis.length > 0;
