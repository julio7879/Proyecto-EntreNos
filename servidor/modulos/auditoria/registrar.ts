// Registro de auditoría (RF-33, RN-15): solo agregar y nunca el contenido de los textos.
import { randomUUID } from "node:crypto";
import type { Contexto } from "../../contexto.ts";
import { eventosAuditoria } from "../../db/esquema.ts";

export type TipoEvento =
  | "filtro activado"
  | "crisis detectada"
  | "respaldo local usado"
  | "datos identificables detectados"
  | "psicólogo aprobado"
  | "psicólogo rechazado"
  | "contenido ocultado"
  | "contenido restaurado"
  | "contenido ocultado provisionalmente"
  | "moderador asignado"
  | "moderador revocado"
  | "cambio de parámetros"
  | "cuenta eliminada"
  | "contenido eliminado"
  | "evento publicado"
  | "propuesta aprobada"
  | "propuesta rechazada"
  | "imagen ocultada provisionalmente"
  | "imagen ocultada"
  | "imagen restaurada"
  | "carta ocultada provisionalmente"
  | "carta ocultada"
  | "carta restaurada"
  | "cartas en pausa";

export async function registrarEvento(
  ctx: Contexto,
  evento: { tipo: TipoEvento; actor: string; objetoTipo?: string; objetoId?: string; motivo?: string },
) {
  await ctx.bd
    .insert(eventosAuditoria)
    .values({ id: randomUUID(), creadoEn: ctx.ahora().toISOString(), ...evento })
    .run();
}
