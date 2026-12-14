import { Router } from "express";
import type { Contexto } from "../../contexto.ts";
import { lineasAyuda } from "./lineas.ts";

// GET /api/ayuda/lineas es público y nunca tiene límite de uso (RF-18, RN-16).
export function rutasCrisis(ctx: Contexto) {
  const r = Router();
  r.get("/ayuda/lineas", (_req, res) => {
    res.set("Cache-Control", "no-store").json(lineasAyuda(ctx.parametros));
  });
  return r;
}
