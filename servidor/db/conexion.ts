// Abre la base SQLite, activa claves foráneas y aplica las migraciones pendientes.
import { mkdirSync } from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { RAIZ } from "../config.ts";
import * as esquema from "./esquema.ts";

export type Bd = BetterSQLite3Database<typeof esquema>;

export function abrirBd(ruta: string): Bd {
  if (ruta !== ":memory:") mkdirSync(path.dirname(ruta), { recursive: true });
  const sqlite = new Database(ruta);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  const bd = drizzle(sqlite, { schema: esquema });
  migrate(bd, { migrationsFolder: path.join(RAIZ, "servidor", "db", "migraciones") });
  return bd;
}
