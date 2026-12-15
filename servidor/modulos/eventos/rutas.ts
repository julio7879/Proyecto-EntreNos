// Eventos patrocinados (Adenda A, D-47 a D-49): publicar (RF-39), proponer (RF-40),
// calendario y detalle (RF-41, RF-42) y «Me apunto» anónimo (RF-43). RN-20: nunca se expone quién se apuntó.
import { randomUUID } from "node:crypto";
import { and, asc, count, eq, gte, inArray } from "drizzle-orm";
import { Router, type Request, type Response } from "express";
import type { Contexto } from "../../contexto.ts";
import { categorias, eventos, inscripcionesEvento, perfilesPsicologo } from "../../db/esquema.ts";
import { ErrorApi } from "../../errores.ts";
import { EsquemaDecision, EsquemaEvento, type EventoPendiente, type EventoPublico } from "../../compartido/esquemas.ts";
import { exigirRol, exigirSesion, usuarioDe } from "../../middleware/sesion.ts";
import { registrarEvento } from "../auditoria/registrar.ts";
import { esPsicologoVerificado } from "../comunidad/permisos.ts";
import { detectarDatos } from "../filtro/datos.ts";
import { avisarCharlaNueva } from "../notificaciones/avisar.ts";
import { imagenesVisibles, puedeEditarPortada } from "../imagenes/rutas.ts";
import type { UsuarioSesion } from "../identidad/sesiones.ts";

type FilaEvento = typeof eventos.$inferSelect;

export function rutasEventos(ctx: Contexto) {
  const r = Router();

  async function aPublico(filas: FilaEvento[], yo: Pick<UsuarioSesion, "id" | "rol">): Promise<EventoPublico[]> {
    if (filas.length === 0) return [];
    const yoId = yo.id;
    const ids = filas.map((f) => f.id);
    const portadas = await imagenesVisibles(ctx, "portada_evento", ids);
    const totales = new Map(
      (
        await ctx.bd
          .select({ id: inscripcionesEvento.eventoId, n: count() })
          .from(inscripcionesEvento)
          .where(inArray(inscripcionesEvento.eventoId, ids))
          .groupBy(inscripcionesEvento.eventoId)
          .all()
      ).map((t) => [t.id, t.n]),
    );
    const mias = new Set(
      (
        await ctx.bd
          .select({ id: inscripcionesEvento.eventoId })
          .from(inscripcionesEvento)
          .where(and(inArray(inscripcionesEvento.eventoId, ids), eq(inscripcionesEvento.usuarioId, yoId)))
          .all()
      ).map((m) => m.id),
    );
    const nombresCategoria = new Map((await ctx.bd.select({ id: categorias.id, nombre: categorias.nombre }).from(categorias).all()).map((c) => [c.id, c.nombre]));
    const psicologos = new Map(
      (
        await ctx.bd
          .select({ id: perfilesPsicologo.usuarioId, nombre: perfilesPsicologo.nombre, estado: perfilesPsicologo.estado })
          .from(perfilesPsicologo)
          .all()
      ).map((p) => [p.id, p]),
    );
    const salida: EventoPublico[] = [];
    for (const f of filas) {
      const psi = f.ponentePsicologoId ? psicologos.get(f.ponentePsicologoId) : undefined;
      salida.push({
        id: f.id,
        titulo: f.titulo,
        descripcion: f.descripcion,
        categoria: f.categoriaId ? (nombresCategoria.get(f.categoriaId) ?? null) : null,
        iniciaEn: f.iniciaEn,
        duracionMin: f.duracionMin,
        patrocinador: f.patrocinador,
        ponente: psi?.nombre ?? f.ponenteNombre ?? null,
        ponenteEsPsicologo: psi?.estado === "VERIFICADO",
        esEjemplo: f.esEjemplo,
        apuntados: totales.get(f.id) ?? 0,
        meApunte: mias.has(f.id),
        portadaUrl: portadas.get(f.id) ?? null,
        puedoEditarPortada: !!yoId && (await puedeEditarPortada(ctx, yo, f.ponentePsicologoId)),
      });
    }
    return salida;
  }

  /** Eventos publicados que aún no terminaron. */
  const proximos = async () => {
    const desde = new Date(ctx.ahora().getTime() - 8 * 3600_000).toISOString(); // margen para los que están en curso
    return (
      await ctx.bd
        .select()
        .from(eventos)
        .where(and(eq(eventos.estado, "PUBLICADO"), gte(eventos.iniciaEn, desde)))
        .orderBy(asc(eventos.iniciaEn))
        .all()
    ).filter((f) => new Date(f.iniciaEn).getTime() + f.duracionMin * 60_000 > ctx.ahora().getTime());
  };

  const publicado = (id: string) =>
    ctx.bd.select().from(eventos).where(and(eq(eventos.id, id), eq(eventos.estado, "PUBLICADO"))).get();

  // ---------- Calendario y detalle (RF-41, RF-42) ----------
  r.get("/eventos", exigirSesion, async (_req, res) => {
    res.json(await aPublico(await proximos(), usuarioDe(res)!));
  });

  r.get("/eventos/:id", exigirSesion, async (req, res) => {
    const f = await publicado(String(req.params.id));
    if (!f) throw new ErrorApi(404, "NO_ENCONTRADO", "No encontramos esa charla.");
    res.json((await aPublico([f], usuarioDe(res)!))[0]);
  });

  // ---------- «Me apunto» (RF-43): solo el total es visible ----------
  const totalYMio = async (eventoId: string, yoId: string) => {
    const [p] = await aPublico([(await publicado(eventoId))!], { id: yoId, rol: "usuario" });
    return { apuntados: p!.apuntados, meApunte: p!.meApunte };
  };

  r.put("/eventos/:id/inscripcion", exigirRol("usuario"), async (req, res) => {
    const yo = usuarioDe(res)!;
    const f = await publicado(String(req.params.id));
    if (!f) throw new ErrorApi(404, "NO_ENCONTRADO", "No encontramos esa charla.");
    await ctx.bd
      .insert(inscripcionesEvento)
      .values({ eventoId: f.id, usuarioId: yo.id, creadoEn: ctx.ahora().toISOString() })
      .onConflictDoNothing()
      .run();
    res.json(await totalYMio(f.id, yo.id));
  });

  r.delete("/eventos/:id/inscripcion", exigirRol("usuario"), async (req, res) => {
    const yo = usuarioDe(res)!;
    const f = await publicado(String(req.params.id));
    if (!f) throw new ErrorApi(404, "NO_ENCONTRADO", "No encontramos esa charla.");
    await ctx.bd.delete(inscripcionesEvento).where(and(eq(inscripcionesEvento.eventoId, f.id), eq(inscripcionesEvento.usuarioId, yo.id))).run();
    res.json(await totalYMio(f.id, yo.id));
  });

  r.get("/yo/eventos", exigirRol("usuario"), async (_req, res) => {
    const yo = usuarioDe(res)!;
    res.json((await aPublico(await proximos(), yo)).filter((e) => e.meApunte));
  });

  // ---------- Publicar (admin, RF-39) o proponer (psicólogo verificado, RF-40) ----------
  r.post("/eventos", exigirSesion, async (req, res) => {
    const yo = usuarioDe(res)!;
    const esAdmin = yo.rol === "admin";
    const esPsi = yo.rol === "psicologo" && (await esPsicologoVerificado(ctx, yo.id));
    if (!esAdmin && !esPsi) throw new ErrorApi(403, "SIN_PERMISO", "Solo el equipo y los psicólogos verificados pueden crear charlas.");
    const datos = EsquemaEvento.parse(req.body);
    if (new Date(datos.iniciaEn).getTime() <= ctx.ahora().getTime()) {
      throw new ErrorApi(422, "FECHA_PASADA", "La charla tiene que ser en una fecha futura.");
    }
    // Un ponente no publica por error un teléfono o correo personal (RT-17): el contacto va en el directorio.
    const tipos = detectarDatos(`${datos.titulo}\n${datos.descripcion}`);
    if (tipos.length > 0) {
      throw new ErrorApi(422, "DATOS_IDENTIFICABLES", `La descripción contiene ${tipos.join(" y ")}. El contacto profesional se muestra en el directorio.`);
    }
    if (datos.categoriaId && !(await ctx.bd.select({ id: categorias.id }).from(categorias).where(eq(categorias.id, datos.categoriaId)).get())) {
      throw new ErrorApi(404, "NO_ENCONTRADO", "No encontramos esa categoría.");
    }
    if (esAdmin && !datos.ponenteNombre) throw new ErrorApi(422, "FALTA_PONENTE", "Indica quién dará la charla.");

    const id = randomUUID();
    const estado = esAdmin ? "PUBLICADO" : "PENDIENTE";
    await ctx.bd
      .insert(eventos)
      .values({
        id,
        titulo: datos.titulo,
        descripcion: datos.descripcion,
        categoriaId: datos.categoriaId ?? null,
        iniciaEn: new Date(datos.iniciaEn).toISOString(),
        duracionMin: datos.duracionMin,
        patrocinador: datos.patrocinador,
        ponenteNombre: esAdmin ? datos.ponenteNombre! : null,
        ponentePsicologoId: esPsi ? yo.id : null,
        propuestoPor: yo.alias,
        estado,
        creadoEn: ctx.ahora().toISOString(),
      })
      .run();
    if (esAdmin) await registrarEvento(ctx, { tipo: "evento publicado", actor: yo.alias, objetoTipo: "evento", objetoId: id });
    res.status(201).json({ id, estado });
  });

  // ---------- Revisión de propuestas por el admin (RF-40) ----------
  r.get("/admin/eventos/pendientes", exigirRol("admin"), async (_req, res) => {
    const filas = await ctx.bd.select().from(eventos).where(eq(eventos.estado, "PENDIENTE")).orderBy(asc(eventos.creadoEn)).all();
    const lista: EventoPendiente[] = (await aPublico(filas, { id: "", rol: "usuario" })).map(({ apuntados: _a, meApunte: _m, portadaUrl: _p, puedoEditarPortada: _pe, ...e }) => ({
      ...e,
      propuestoPor: filas.find((f) => f.id === e.id)!.propuestoPor,
    }));
    res.json(lista);
  });

  const decidir = (estado: "PUBLICADO" | "RECHAZADO") => async (req: Request, res: Response) => {
    const yo = usuarioDe(res)!;
    const { motivo } = EsquemaDecision.parse(req.body);
    const f = await ctx.bd.select().from(eventos).where(and(eq(eventos.id, String(req.params.id)), eq(eventos.estado, "PENDIENTE"))).get();
    if (!f) throw new ErrorApi(404, "NO_ENCONTRADO", "No encontramos esa propuesta pendiente.");
    await ctx.bd.update(eventos).set({ estado, motivoEstado: motivo, revisadoPor: yo.id }).where(eq(eventos.id, f.id)).run();
    if (estado === "PUBLICADO") await avisarCharlaNueva(ctx, f.id);
    await registrarEvento(ctx, {
      tipo: estado === "PUBLICADO" ? "propuesta aprobada" : "propuesta rechazada",
      actor: yo.alias,
      objetoTipo: "evento",
      objetoId: f.id,
      motivo,
    });
    res.json({ estado });
  };
  r.post("/admin/eventos/:id/aprobar", exigirRol("admin"), decidir("PUBLICADO"));
  r.post("/admin/eventos/:id/rechazar", exigirRol("admin"), decidir("RECHAZADO"));

  return r;
}
