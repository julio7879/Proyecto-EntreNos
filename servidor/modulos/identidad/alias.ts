// Alias (RF-01): sugerido, único sin distinguir mayúsculas y sin datos identificables (RN-01).
import { randomInt } from "node:crypto";
import { ALIAS_ADJETIVOS, ALIAS_SUSTANTIVOS } from "./palabras.ts";

const elegir = <T>(lista: readonly T[]): T => lista[randomInt(lista.length)]!;

export function sugerirAlias(): string {
  return `${elegir(ALIAS_SUSTANTIVOS)}${elegir(ALIAS_ADJETIVOS)}${randomInt(10, 100)}`;
}

export const claveAlias = (alias: string) => alias.trim().toLowerCase();

// La regla vive en compartido/validacion.ts para que el cliente muestre el mismo mensaje (D-97).
export { problemaDeAlias } from "../../compartido/validacion.ts";
