// Abre la base SQLite (local o remota en Turso, D-95), activa claves foráneas y aplica las migraciones pendientes.
import { mkdirSync } from "node:fs";
import path from "node:path";
import { createClient } from "@libsql/client";
import { drizzle, type LibSQLDatabase } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import { RAIZ } from "../config.ts";
import * as esquema from "./esquema.ts";

export type Bd = LibSQLDatabase<typeof esquema>;
export type OrigenBd = string | { url: string; authToken?: string };

export async function abrirBd(origen: OrigenBd): Promise<Bd> {
  const config =
    typeof origen === "string"
      ? { url: origen === ":memory:" ? ":memory:" : `file:${path.resolve(origen).replaceAll("\\", "/")}` }
      : origen;
  if (config.url.startsWith("file:")) {
    mkdirSync(path.dirname(config.url.slice(5)), { recursive: true });
  }
  const cliente = createClient(config);
  await cliente.execute("PRAGMA foreign_keys = ON");
  if (config.url.startsWith("file:")) {
    await cliente.execute("PRAGMA journal_mode = WAL");
  }
  const bd = drizzle(cliente, { schema: esquema });
  await migrate(bd, { migrationsFolder: path.join(RAIZ, "servidor", "db", "migraciones") });
  return bd;
}

const colas = new Map<string, Promise<unknown>>();

/** Serializa escrituras críticas por clave dentro del proceso (p. ej., topes diarios con peticiones simultáneas). */
export function enSerie<T>(clave: string, tarea: () => Promise<T>): Promise<T> {
  const previa = colas.get(clave) ?? Promise.resolve();
  const siguiente = previa.then(tarea, tarea);
  const limpieza = siguiente.finally(() => {
    if (colas.get(clave) === limpieza) colas.delete(clave);
  });
  colas.set(clave, limpieza);
  return siguiente;
}
