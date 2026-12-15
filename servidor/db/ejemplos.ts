// Contenido de ejemplo (RF-36, RN-17): se siembra una sola vez y todo queda marcado como «Ejemplo».
// Las cuentas de ejemplo tienen una contraseña aleatoria que nadie conoce: no se puede entrar con ellas.
import { randomBytes, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { hash } from "@node-rs/argon2";
import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { RAIZ } from "../config.ts";
import { claveAlias } from "../modulos/identidad/alias.ts";
import type { Bd } from "./conexion.ts";
import { categorias, eventos, foros, moderadoresForo, perfilesPsicologo, publicaciones, reacciones, usuarios } from "./esquema.ts";

const Esquema = z.object({
  autores: z.array(z.string()),
  moderador: z.object({ alias: z.string(), foros: z.array(z.string()) }),
  psicologos: z.array(
    z.object({
      alias: z.string(),
      nombre: z.string(),
      tarjeta: z.string().startsWith("EJEMPLO-"),
      ciudad: z.string(),
      especialidad: z.string(),
      contacto: z.string(),
      estado: z.enum(["PENDIENTE", "VERIFICADO"]),
      presentacion: z.string().max(600).optional(),
      aniosExperiencia: z.number().int().optional(),
    }),
  ),
  historias: z.array(
    z.object({ foro: z.string(), autor: z.string(), horas: z.number(), sensible: z.boolean().optional(), texto: z.string() }),
  ),
  respuestas: z.array(z.object({ foro: z.string(), autor: z.string(), texto: z.string() })),
  reacciones: z.array(z.object({ foro: z.string(), autores: z.array(z.string()), tipo: z.enum(["me_identifico", "te_apoyo", "gracias"]) })),
  eventos: z.array(
    z.object({
      titulo: z.string(),
      descripcion: z.string(),
      categoria: z.string(),
      diasDesdeHoy: z.number().int(),
      hora: z.number().int().min(0).max(23),
      duracionMin: z.number().int(),
      patrocinador: z.string().includes("ficticio"),
      ponente: z.string(),
    }),
  ),
});

export function cargarEjemplos() {
  return Esquema.parse(JSON.parse(readFileSync(path.join(RAIZ, "config", "ejemplos.json"), "utf8")));
}

/** Charlas de ejemplo (Adenda A), en días relativos a hoy; ponentes: los perfiles de ejemplo. */
async function sembrarEventosEjemplo(bd: Bd, ahora: Date) {
  if (await bd.select({ id: eventos.id }).from(eventos).where(eq(eventos.esEjemplo, true)).get()) return false;
  const datos = cargarEjemplos();
  for (const ev of datos.eventos) {
    const inicio = new Date(ahora);
    inicio.setDate(inicio.getDate() + ev.diasDesdeHoy);
    inicio.setHours(ev.hora, 0, 0, 0);
    // Si la hora de hoy ya pasó, se corre hacia adelante desde ahora. Las de días anteriores
    // son charlas pasadas del perfil del psicólogo (D-64) y se dejan como están.
    if (ev.diasDesdeHoy >= 0 && inicio.getTime() <= ahora.getTime()) inicio.setTime(ahora.getTime() + 2 * 3600_000);
    const ponente = await bd.select({ id: usuarios.id }).from(usuarios).where(eq(usuarios.aliasClave, claveAlias(ev.ponente))).get();
    const categoria = await bd.select({ id: categorias.id }).from(categorias).where(eq(categorias.slug, ev.categoria)).get();
    await bd
      .insert(eventos)
      .values({
        id: randomUUID(),
        titulo: ev.titulo,
        descripcion: ev.descripcion,
        categoriaId: categoria?.id ?? null,
        iniciaEn: inicio.toISOString(),
        duracionMin: ev.duracionMin,
        patrocinador: ev.patrocinador,
        ponentePsicologoId: ponente?.id ?? null,
        propuestoPor: "siembra",
        estado: "PUBLICADO",
        esEjemplo: true,
      })
      .run();
  }
  return true;
}

export async function sembrarEjemplos(bd: Bd, ahora = new Date()) {
  const yaHay = await bd.select({ id: publicaciones.id }).from(publicaciones).where(eq(publicaciones.esEjemplo, true)).get();
  if (yaHay) return await sembrarEventosEjemplo(bd, ahora);
  const datos = cargarEjemplos();
  const claveInutil = await hash(randomBytes(32).toString("hex"));
  const idPorAlias = new Map<string, string>();
  const hace = (horas: number) => new Date(ahora.getTime() - horas * 3600_000).toISOString();

  await bd.transaction(async (tx) => {
    const cuenta = async (alias: string, rol: "usuario" | "psicologo") => {
      const existente = await tx.select({ id: usuarios.id }).from(usuarios).where(eq(usuarios.aliasClave, claveAlias(alias))).get();
      if (existente) {
        idPorAlias.set(alias, existente.id);
        return existente.id;
      }
      const id = randomUUID();
      await tx
        .insert(usuarios)
        .values({ id, alias, aliasClave: claveAlias(alias), hashContrasena: claveInutil, rol, rangoEdad: rol === "usuario" ? "18_mas" : null })
        .run();
      idPorAlias.set(alias, id);
      return id;
    };
    const foroId = async (slug: string) => {
      const f = await tx.select({ id: foros.id }).from(foros).where(eq(foros.slug, slug)).get();
      if (!f) throw new Error(`Ejemplo apunta a un foro que no existe: ${slug}`);
      return f.id;
    };

    for (const alias of datos.autores) await cuenta(alias, "usuario");

    const moderadorId = await cuenta(datos.moderador.alias, "usuario");
    for (const slug of datos.moderador.foros) {
      await tx.insert(moderadoresForo).values({ foroId: await foroId(slug), usuarioId: moderadorId, asignadoPor: "siembra" }).onConflictDoNothing().run();
    }

    for (const p of datos.psicologos) {
      const id = await cuenta(p.alias, "psicologo");
      await tx
        .insert(perfilesPsicologo)
        .values({
          usuarioId: id,
          nombre: p.nombre,
          tarjetaProfesional: p.tarjeta,
          ciudad: p.ciudad,
          especialidad: p.especialidad,
          contacto: p.contacto,
          presentacion: p.presentacion ?? null,
          aniosExperiencia: p.aniosExperiencia ?? null,
          estado: p.estado,
          motivoEstado: p.estado === "VERIFICADO" ? "Perfil de ejemplo para la demostración" : null,
        })
        .onConflictDoNothing()
        .run();
    }

    const historiaPorForo = new Map<string, string>();
    for (const h of datos.historias) {
      const id = randomUUID();
      await tx
        .insert(publicaciones)
        .values({
          id,
          foroId: await foroId(h.foro),
          autorId: idPorAlias.get(h.autor)!,
          contenido: h.texto,
          sensible: h.sensible ?? false,
          fuenteClasificacion: "respaldo",
          esEjemplo: true,
          creadoEn: hace(h.horas),
        })
        .run();
      historiaPorForo.set(h.foro, id);
    }

    for (const r of datos.respuestas) {
      const padreId = historiaPorForo.get(r.foro)!;
      await tx
        .insert(publicaciones)
        .values({
          id: randomUUID(),
          foroId: await foroId(r.foro),
          autorId: idPorAlias.get(r.autor)!,
          padreId,
          contenido: r.texto,
          fuenteClasificacion: "respaldo",
          esEjemplo: true,
          creadoEn: hace(1),
        })
        .run();
    }

    for (const rx of datos.reacciones) {
      const publicacionId = historiaPorForo.get(rx.foro)!;
      for (const alias of rx.autores) {
        await tx.insert(reacciones).values({ publicacionId, usuarioId: idPorAlias.get(alias)!, tipo: rx.tipo }).onConflictDoNothing().run();
      }
    }
  });
  await sembrarEventosEjemplo(bd, ahora);
  return true;
}

/** Cuántas historias de ejemplo hay (para pruebas y registros). */
export const contarEjemplos = async (bd: Bd) =>
  (await bd.select().from(publicaciones).where(and(eq(publicaciones.esEjemplo, true), isNull(publicaciones.padreId))).all()).length;
