// Alias (RF-01): sugerido, único sin distinguir mayúsculas y sin datos identificables (RN-01).
import { randomInt } from "node:crypto";
import { ALIAS_ADJETIVOS, ALIAS_SUSTANTIVOS } from "./palabras.ts";

const elegir = <T>(lista: readonly T[]): T => lista[randomInt(lista.length)]!;

export function sugerirAlias(): string {
  return `${elegir(ALIAS_SUSTANTIVOS)}${elegir(ALIAS_ADJETIVOS)}${randomInt(10, 100)}`;
}

export const claveAlias = (alias: string) => alias.trim().toLowerCase();

const SOLO_PERMITIDOS = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9_]+$/u;

/** Devuelve el motivo por el que el alias no sirve, o null si sirve. */
export function problemaDeAlias(alias: string): "formato" | "datos" | null {
  const a = alias.trim();
  if (a.includes("@")) return "datos"; // parece un correo o un usuario de red social
  if (/\d{6,}/.test(a)) return "datos"; // parece un teléfono o un documento
  if (!SOLO_PERMITIDOS.test(a)) return "formato";
  return null;
}
