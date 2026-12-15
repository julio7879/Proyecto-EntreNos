import { randomUUID } from "node:crypto";
import request from "supertest";
import { crearApp } from "../servidor/app.ts";
import { cargarCategorias, cargarForos, cargarParametros } from "../servidor/config.ts";
import { abrirBd, type Bd } from "../servidor/db/conexion.ts";
import { categorias, foros } from "../servidor/db/esquema.ts";
import type { Contexto } from "../servidor/contexto.ts";
import { Filtro } from "../servidor/modulos/filtro/filtro.ts";
import type { Clasificador, ResultadoModelo } from "../servidor/modulos/filtro/tipos.ts";

/** Clasificador simulado: decide por función; "cuelga" simula un servicio que nunca responde. */
export function clasificadorSimulado(decidir: (texto: string) => ResultadoModelo | null | "cuelga"): Clasificador & { llamadas: string[] } {
  const llamadas: string[] = [];
  return {
    llamadas,
    async clasificar(texto) {
      llamadas.push(texto);
      const r = decidir(texto);
      if (r === "cuelga") return new Promise<null>(() => undefined);
      return r;
    },
  };
}

export const seguroSiempre = () => clasificadorSimulado(() => ({ clasificacion: "SEGURO", motivo: "", reescritura: null }));

async function sembrarForos(bd: Bd) {
  const idPorSlug = new Map<string, string>();
  const forosPorSlug = new Map<string, string>();
  for (const c of cargarCategorias()) {
    const id = randomUUID();
    await bd.insert(categorias).values({ id, ...c }).run();
    idPorSlug.set(c.slug, id);
  }
  for (const f of cargarForos()) {
    const id = randomUUID();
    await bd
      .insert(foros)
      .values({ id, slug: f.slug, categoriaId: idPorSlug.get(f.categoria)!, titulo: f.titulo, descripcion: f.descripcion })
      .run();
    forosPorSlug.set(f.slug, id);
  }
  return forosPorSlug;
}

/** App con base en memoria, foros sembrados, reloj controlable y clasificador simulado. */
export async function crearEntorno(opciones: { inicio?: Date; clasificador?: Clasificador | null; esperaMaximaMs?: number } = {}) {
  let ahora = opciones.inicio ?? new Date("2026-12-10T15:00:00.000Z");
  const reloj = () => ahora;
  const bd = await abrirBd(":memory:");
  const forosPorSlug = await sembrarForos(bd);
  const clasificador = opciones.clasificador === undefined ? seguroSiempre() : opciones.clasificador;
  const ctx: Contexto = {
    bd,
    parametros: cargarParametros(),
    ahora: reloj,
    produccion: false,
    filtro: new Filtro(clasificador, reloj, 10 * 60 * 1000, opciones.esperaMaximaMs ?? 3000),
  };
  const app = crearApp(ctx);
  return {
    ctx,
    app,
    avanzarMinutos(min: number) {
      ahora = new Date(ahora.getTime() + min * 60_000);
    },
    agente: () => request.agent(app),
    idForo(slug: string) {
      return forosPorSlug.get(slug)!;
    },
  };
}

export type Entorno = Awaited<ReturnType<typeof crearEntorno>>;

export const registroValido = (alias = "BrisaSerena42") => ({
  alias,
  contrasena: "una-clave-larga",
  rangoEdad: "18_mas",
  aceptaciones: { normas: true, noClinico: true, datosSensibles: true },
});

/** Agente con una cuenta de usuario recién creada. */
export async function agenteConCuenta(entorno: Entorno, alias = "BrisaSerena42") {
  const a = entorno.agente();
  await a.post("/api/registro").send(registroValido(alias)).expect(201);
  return a;
}

/** Crea una cuenta de administrador directamente en la base y devuelve un agente con su sesión. */
export async function agenteAdmin(entorno: Entorno, alias = "AdminPrueba") {
  const { hash } = await import("@node-rs/argon2");
  const { usuarios } = await import("../servidor/db/esquema.ts");
  await entorno.ctx.bd
    .insert(usuarios)
    .values({ id: randomUUID(), alias, aliasClave: alias.toLowerCase(), hashContrasena: await hash("clave-admin-123"), rol: "admin" })
    .run();
  const a = entorno.agente();
  await a.post("/api/sesion").send({ alias, contrasena: "clave-admin-123" }).expect(200);
  return a;
}
