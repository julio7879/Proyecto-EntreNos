// RF-33: «cambio de parámetros». Al arrancar se calcula la huella de config/ y, si cambió
// respecto del último evento, se registra. Nunca se guarda el contenido de la configuración.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { desc, eq } from "drizzle-orm";
import { RAIZ } from "../../config.ts";
import type { Contexto } from "../../contexto.ts";
import { eventosAuditoria } from "../../db/esquema.ts";
import { registrarEvento } from "./registrar.ts";

function archivos(dir: string): string[] {
  return readdirSync(dir)
    .flatMap((f) => {
      const ruta = path.join(dir, f);
      return statSync(ruta).isDirectory() ? archivos(ruta) : [ruta];
    })
    .sort();
}

export function huellaConfiguracion(): string {
  const h = createHash("sha256");
  for (const f of archivos(path.join(RAIZ, "config"))) {
    h.update(path.relative(RAIZ, f).replaceAll("\\", "/"));
    h.update(readFileSync(f, "utf8").replace(/\r\n/g, "\n"));
  }
  return h.digest("hex").slice(0, 16);
}

export async function registrarCambioDeParametros(ctx: Contexto) {
  const huella = huellaConfiguracion();
  const ultimo = await ctx.bd
    .select({ motivo: eventosAuditoria.motivo })
    .from(eventosAuditoria)
    .where(eq(eventosAuditoria.tipo, "cambio de parámetros"))
    .orderBy(desc(eventosAuditoria.creadoEn))
    .get();
  if (ultimo?.motivo !== `huella ${huella}`) {
    await registrarEvento(ctx, { tipo: "cambio de parámetros", actor: "sistema", objetoTipo: "configuración", motivo: `huella ${huella}` });
  }
}
