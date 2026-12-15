// Consulta de auditoría para el admin (RF-34): cronológica, filtrable por tipo, sin editar ni borrar.
import { and, desc, eq, lt } from "drizzle-orm";
import { Router } from "express";
import type { Contexto } from "../../contexto.ts";
import { eventosAuditoria } from "../../db/esquema.ts";
import type { EventoAuditoriaPublico } from "../../compartido/esquemas.ts";
import { exigirRol } from "../../middleware/sesion.ts";

const POR_PAGINA = 50;

export function rutasAuditoria(ctx: Contexto) {
  const r = Router();
  r.get("/admin/auditoria", exigirRol("admin"), async (req, res) => {
    const tipo = typeof req.query.tipo === "string" && req.query.tipo ? req.query.tipo : undefined;
    const antesDe = typeof req.query.antesDe === "string" ? req.query.antesDe : undefined;
    const filas = await ctx.bd
      .select()
      .from(eventosAuditoria)
      .where(and(tipo ? eq(eventosAuditoria.tipo, tipo) : undefined, antesDe ? lt(eventosAuditoria.creadoEn, antesDe) : undefined))
      .orderBy(desc(eventosAuditoria.creadoEn))
      .limit(POR_PAGINA + 1)
      .all();
    const tipos = (await ctx.bd.selectDistinct({ tipo: eventosAuditoria.tipo }).from(eventosAuditoria).all()).map((t) => t.tipo).sort();
    res.json({ eventos: filas.slice(0, POR_PAGINA) satisfies EventoAuditoriaPublico[], hayMas: filas.length > POR_PAGINA, tipos });
  });
  return r;
}
