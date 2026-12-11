import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "sqlite",
  schema: "./servidor/db/esquema.ts",
  out: "./servidor/db/migraciones",
});
