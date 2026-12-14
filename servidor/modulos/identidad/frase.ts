// Frase de recuperación de 5 palabras (RF-03, D-15).
import { randomInt } from "node:crypto";
import { FRASE } from "./palabras.ts";

export const PALABRAS_POR_FRASE = 5;

export function generarFrase(): string {
  return Array.from({ length: PALABRAS_POR_FRASE }, () => FRASE[randomInt(FRASE.length)]!).join(" ");
}

/** Normaliza lo que escribe la persona: minúsculas, sin tildes, separadores uniformes. */
export function normalizarFrase(frase: string): string {
  return frase
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .split(/[\s,.;:_-]+/)
    .filter(Boolean)
    .join(" ");
}
