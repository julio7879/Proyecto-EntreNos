// Siembra (RF-36, D-46): administrador, categorías y los 14 foros desde config/,
// y el contenido de ejemplo (config/ejemplos.json) salvo que SIN_EJEMPLOS=1.
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { hash } from "@node-rs/argon2";
import { count, eq } from "drizzle-orm";
import { cargarCategorias, cargarForos, entorno } from "../config.ts";
import { claveAlias } from "../modulos/identidad/alias.ts";
import type { Bd } from "./conexion.ts";
import { abrirBd } from "./conexion.ts";
import { sembrarEjemplos } from "./ejemplos.ts";
import { categorias, foros, usuarios } from "./esquema.ts";

export async function sembrar(bd: Bd, opciones: { soloSiVacia?: boolean } = {}) {
  const yaHay = (await bd.select({ n: count() }).from(categorias).get())!.n > 0;
  if (opciones.soloSiVacia && yaHay) {
    if (process.env.SIN_EJEMPLOS !== "1") await sembrarEjemplos(bd);
    return;
  }

  // Categorías y foros: se insertan los que falten (se puede volver a sembrar sin duplicar).
  const idPorSlug = new Map<string, string>();
  for (const c of cargarCategorias()) {
    const existente = await bd.select({ id: categorias.id }).from(categorias).where(eq(categorias.slug, c.slug)).get();
    const id = existente?.id ?? randomUUID();
    if (!existente) await bd.insert(categorias).values({ id, ...c }).run();
    idPorSlug.set(c.slug, id);
  }
  for (const f of cargarForos()) {
    const categoriaId = idPorSlug.get(f.categoria);
    if (!categoriaId) throw new Error(`El foro ${f.slug} apunta a una categoría que no existe: ${f.categoria}`);
    const existe = await bd.select({ id: foros.id }).from(foros).where(eq(foros.slug, f.slug)).get();
    if (!existe) await bd.insert(foros).values({ id: randomUUID(), slug: f.slug, categoriaId, titulo: f.titulo, descripcion: f.descripcion }).run();
  }

  // Administrador: solo si hay credenciales en el entorno (nunca en el código).
  if (entorno.adminAlias && entorno.adminContrasena) {
    const existe = await bd.select({ id: usuarios.id }).from(usuarios).where(eq(usuarios.aliasClave, claveAlias(entorno.adminAlias))).get();
    if (!existe) {
      await bd
        .insert(usuarios)
        .values({
          id: randomUUID(),
          alias: entorno.adminAlias,
          aliasClave: claveAlias(entorno.adminAlias),
          hashContrasena: await hash(entorno.adminContrasena),
          rol: "admin",
        })
        .run();
    }
  } else {
    console.warn("[sembrar] Sin ADMIN_ALIAS / ADMIN_CONTRASENA: no se creó la cuenta de administrador.");
  }

  if (process.env.SIN_EJEMPLOS !== "1" && (await sembrarEjemplos(bd))) console.log("[sembrar] Contenido de ejemplo creado.");
}

// Ejecución directa: `npm run sembrar`
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const origen = entorno.tursoUrl ? { url: entorno.tursoUrl, authToken: entorno.tursoToken } : entorno.rutaBd;
  const bd = await abrirBd(origen);
  await sembrar(bd);
  const n = (await bd.select({ n: count() }).from(foros).get())!.n;
  console.log(`[sembrar] Listo: ${n} foros.`);
}
