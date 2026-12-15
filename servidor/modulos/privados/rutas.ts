// «Solo para mí» (RF-20, D-07): textos que solo ve su autor. No pasan por el filtro: nadie más los lee.
import { randomUUID } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { Router } from "express";
import type { Contexto } from "../../contexto.ts";
import { textosPrivados } from "../../db/esquema.ts";
import { ErrorApi } from "../../errores.ts";
import { EsquemaTextoPrivado, type TextoPrivado } from "../../compartido/esquemas.ts";
import { exigirRol, usuarioDe } from "../../middleware/sesion.ts";

export function rutasPrivados(ctx: Contexto) {
  const r = Router();
  r.use("/privados", exigirRol("usuario"));

  const propio = (id: string, autorId: string) =>
    ctx.bd.select().from(textosPrivados).where(and(eq(textosPrivados.id, id), eq(textosPrivados.autorId, autorId))).get();

  r.get("/privados", async (_req, res) => {
    const yo = usuarioDe(res)!;
    const filas = await ctx.bd
      .select({ id: textosPrivados.id, contenido: textosPrivados.contenido, creadoEn: textosPrivados.creadoEn, actualizadoEn: textosPrivados.actualizadoEn })
      .from(textosPrivados)
      .where(eq(textosPrivados.autorId, yo.id))
      .orderBy(desc(textosPrivados.actualizadoEn))
      .all();
    res.json(filas satisfies TextoPrivado[]);
  });

  r.post("/privados", async (req, res) => {
    const yo = usuarioDe(res)!;
    const { contenido } = EsquemaTextoPrivado.parse(req.body);
    const ahora = ctx.ahora().toISOString();
    const texto: TextoPrivado = { id: randomUUID(), contenido, creadoEn: ahora, actualizadoEn: ahora };
    await ctx.bd.insert(textosPrivados).values({ ...texto, autorId: yo.id }).run();
    res.status(201).json(texto);
  });

  r.patch("/privados/:id", async (req, res) => {
    const yo = usuarioDe(res)!;
    const { contenido } = EsquemaTextoPrivado.parse(req.body);
    // Un texto ajeno responde igual que uno inexistente: no se revela que existe (RT-07).
    if (!(await propio(String(req.params.id), yo.id))) throw new ErrorApi(404, "NO_ENCONTRADO", "No encontramos ese texto.");
    const actualizadoEn = ctx.ahora().toISOString();
    await ctx.bd.update(textosPrivados).set({ contenido, actualizadoEn }).where(eq(textosPrivados.id, String(req.params.id))).run();
    res.json({ ...(await propio(String(req.params.id), yo.id))!, autorId: undefined });
  });

  r.delete("/privados/:id", async (req, res) => {
    const yo = usuarioDe(res)!;
    if (!(await propio(String(req.params.id), yo.id))) throw new ErrorApi(404, "NO_ENCONTRADO", "No encontramos ese texto.");
    await ctx.bd.delete(textosPrivados).where(eq(textosPrivados.id, String(req.params.id))).run();
    res.status(204).end();
  });

  return r;
}
