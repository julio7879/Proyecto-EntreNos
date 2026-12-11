import request from "supertest";
import { crearApp } from "../servidor/app.ts";
import { cargarParametros } from "../servidor/config.ts";
import { abrirBd } from "../servidor/db/conexion.ts";
import type { Contexto } from "../servidor/contexto.ts";

/** App con base en memoria y reloj controlable. */
export function crearEntorno(inicio = new Date("2026-12-10T15:00:00.000Z")) {
  let ahora = inicio;
  const ctx: Contexto = { bd: abrirBd(":memory:"), parametros: cargarParametros(), ahora: () => ahora, produccion: false };
  const app = crearApp(ctx);
  return {
    ctx,
    app,
    avanzarMinutos(min: number) {
      ahora = new Date(ahora.getTime() + min * 60_000);
    },
    agente: () => request.agent(app),
  };
}

export const registroValido = (alias = "BrisaSerena42") => ({
  alias,
  contrasena: "una-clave-larga",
  rangoEdad: "18_mas",
  aceptaciones: { normas: true, noClinico: true, datosSensibles: true },
});
