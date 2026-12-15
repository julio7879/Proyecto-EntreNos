// Avisos de la campana (D-70, D-71). Solo alias, foro o charla: nunca se copia el texto de nadie (RN-01).
// Nunca se avisa a alguien de sus propias acciones.
import { randomUUID } from "node:crypto";
import { and, count, eq, gte, inArray, lte } from "drizzle-orm";
import type { Contexto } from "../../contexto.ts";
import { eventos, foros, imagenes, inscripcionesEvento, notificaciones, perfilesPsicologo, publicaciones, seguimientos, usuarios } from "../../db/esquema.ts";
import type { TipoNotificacion } from "../../compartido/esquemas.ts";

type Aviso = { usuarioId: string; tipo: TipoNotificacion; texto: string; enlace: string; clave?: string };

async function insertar(ctx: Contexto, a: Aviso) {
  await ctx.bd
    .insert(notificaciones)
    .values({ id: randomUUID(), usuarioId: a.usuarioId, tipo: a.tipo, texto: a.texto, enlace: a.enlace, clave: a.clave ?? null, creadoEn: ctx.ahora().toISOString() })
    .run();
}

const yaExiste = async (ctx: Contexto, usuarioId: string, clave: string) =>
  (await ctx.bd
    .select({ id: notificaciones.id })
    .from(notificaciones)
    .where(and(eq(notificaciones.usuarioId, usuarioId), eq(notificaciones.clave, clave)))
    .get()) !== undefined;

const foroDe = async (ctx: Contexto, foroId: string) => (await ctx.bd.select({ slug: foros.slug, titulo: foros.titulo }).from(foros).where(eq(foros.id, foroId)).get())!;

/** Comentario nuevo (D-71): avisa a quien escribió la historia y, si es una respuesta, a quien escribió el comentario. */
export async function avisarComentario(
  ctx: Contexto,
  p: { foroId: string; padreId: string; respondeAId: string | null; autorId: string; alias: string },
) {
  const foro = await foroDe(ctx, p.foroId);
  const enlace = `/foro/${foro.slug}`;
  const autorDe = async (id: string) => (await ctx.bd.select({ autorId: publicaciones.autorId }).from(publicaciones).where(eq(publicaciones.id, id)).get())?.autorId;
  const autorHistoria = await autorDe(p.padreId);
  const autorComentario = p.respondeAId ? await autorDe(p.respondeAId) : undefined;
  if (autorComentario && autorComentario !== p.autorId) {
    await insertar(ctx, { usuarioId: autorComentario, tipo: "comentario", texto: `${p.alias} respondió tu comentario en «${foro.titulo}».`, enlace });
  }
  if (autorHistoria && autorHistoria !== p.autorId && autorHistoria !== autorComentario) {
    const texto = p.respondeAId ? `${p.alias} respondió un comentario en tu historia de «${foro.titulo}».` : `${p.alias} comentó tu historia en «${foro.titulo}».`;
    await insertar(ctx, { usuarioId: autorHistoria, tipo: "comentario", texto, enlace });
  }
}

/** Gesto de apoyo (D-71): se agrupa por publicación mientras el aviso no se haya leído. */
export async function avisarGesto(ctx: Contexto, publicacionId: string, actorId: string) {
  const pub = await ctx.bd
    .select({ autorId: publicaciones.autorId, padreId: publicaciones.padreId, foroId: publicaciones.foroId })
    .from(publicaciones)
    .where(eq(publicaciones.id, publicacionId))
    .get();
  if (!pub || pub.autorId === actorId) return;
  const foro = await foroDe(ctx, pub.foroId);
  const clave = `gestos:${publicacionId}`;
  const queEs = pub.padreId ? "tu comentario" : "tu historia";
  const texto = (n: number) => `${n} ${n === 1 ? "gesto" : "gestos"} de apoyo en ${queEs} de «${foro.titulo}».`;
  const pendiente = await ctx.bd
    .select({ id: notificaciones.id, cantidad: notificaciones.cantidad })
    .from(notificaciones)
    .where(and(eq(notificaciones.usuarioId, pub.autorId), eq(notificaciones.clave, clave), eq(notificaciones.leida, false)))
    .get();
  if (pendiente) {
    const n = pendiente.cantidad + 1;
    await ctx.bd.update(notificaciones).set({ cantidad: n, texto: texto(n), creadoEn: ctx.ahora().toISOString() }).where(eq(notificaciones.id, pendiente.id)).run();
    return;
  }
  await insertar(ctx, { usuarioId: pub.autorId, tipo: "gestos", texto: texto(1), enlace: `/foro/${foro.slug}`, clave });
}

/** Charla publicada de un psicólogo (D-71): avisa a quienes lo siguen. */
export async function avisarCharlaNueva(ctx: Contexto, eventoId: string) {
  const ev = await ctx.bd.select().from(eventos).where(eq(eventos.id, eventoId)).get();
  if (!ev || ev.estado !== "PUBLICADO" || !ev.ponentePsicologoId) return;
  const psi = await ctx.bd.select({ nombre: perfilesPsicologo.nombre }).from(perfilesPsicologo).where(eq(perfilesPsicologo.usuarioId, ev.ponentePsicologoId)).get();
  if (!psi) return;
  const seguidores = await ctx.bd.select({ id: seguimientos.seguidorId }).from(seguimientos).where(eq(seguimientos.psicologoId, ev.ponentePsicologoId)).all();
  const clave = `charla:${ev.id}`;
  for (const { id } of seguidores) {
    if (id === ev.ponentePsicologoId || (await yaExiste(ctx, id, clave))) continue;
    await insertar(ctx, { usuarioId: id, tipo: "charla_nueva", texto: `${psi.nombre} publicó una charla: «${ev.titulo}».`, enlace: `/eventos/${ev.id}`, clave });
  }
}

const fechaColombia = (iso: string) =>
  new Date(iso).toLocaleString("es-CO", { timeZone: "America/Bogota", weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" });

/**
 * Recordatorios (D-71): en las 24 h previas a una charla en la que la persona marcó «Me apunto».
 * Se crean al consultar la campana; no hace falta un proceso en segundo plano.
 */
export async function crearRecordatorios(ctx: Contexto, usuarioId: string) {
  const ahora = ctx.ahora();
  const hasta = new Date(ahora.getTime() + 24 * 3600_000).toISOString();
  const desde = new Date(ahora.getTime() - 8 * 3600_000).toISOString();
  const proximas = (
    await ctx.bd
      .select({ id: eventos.id, titulo: eventos.titulo, iniciaEn: eventos.iniciaEn, duracionMin: eventos.duracionMin })
      .from(inscripcionesEvento)
      .innerJoin(eventos, eq(eventos.id, inscripcionesEvento.eventoId))
      .where(and(eq(inscripcionesEvento.usuarioId, usuarioId), eq(eventos.estado, "PUBLICADO"), gte(eventos.iniciaEn, desde), lte(eventos.iniciaEn, hasta)))
      .all()
  ).filter((e) => new Date(e.iniciaEn).getTime() + e.duracionMin * 60_000 > ahora.getTime());
  for (const e of proximas) {
    const clave = `recordatorio:${e.id}`;
    if (await yaExiste(ctx, usuarioId, clave)) continue;
    const yaEmpezo = new Date(e.iniciaEn).getTime() <= ahora.getTime();
    const texto = yaEmpezo ? `La charla «${e.titulo}» ya empezó.` : `Recordatorio: «${e.titulo}» es el ${fechaColombia(e.iniciaEn)}.`;
    await insertar(ctx, { usuarioId, tipo: "recordatorio_charla", texto, enlace: `/eventos/${e.id}`, clave });
  }
}

/** D-75: la foto o portada de alguien quedó oculta; puede cambiarla cuando quiera. */
export async function avisarImagenOculta(ctx: Contexto, img: Pick<typeof imagenes.$inferSelect, "duenoId" | "uso" | "objetoId">) {
  if (img.uso === "foto_psicologo") {
    await insertar(ctx, {
      usuarioId: img.duenoId,
      tipo: "imagen_oculta",
      texto: "Tu foto de perfil quedó oculta tras revisión o reportes. Puedes cambiarla desde «Mi cuenta».",
      enlace: "/cuenta",
    });
    return;
  }
  const ev = await ctx.bd.select({ titulo: eventos.titulo }).from(eventos).where(eq(eventos.id, img.objetoId)).get();
  await insertar(ctx, {
    usuarioId: img.duenoId,
    tipo: "imagen_oculta",
    texto: `La portada de «${ev?.titulo ?? "tu charla"}» quedó oculta tras revisión o reportes. Puedes cambiarla desde la charla.`,
    enlace: `/eventos/${img.objetoId}`,
  });
}

/** Total de seguidores de varios psicólogos (D-69: solo el número). */
export async function seguidoresDe(ctx: Contexto, ids: string[]): Promise<Map<string, number>> {
  if (ids.length === 0) return new Map();
  return new Map(
    (
      await ctx.bd
        .select({ id: seguimientos.psicologoId, n: count() })
        .from(seguimientos)
        .where(inArray(seguimientos.psicologoId, ids))
        .groupBy(seguimientos.psicologoId)
        .all()
    ).map((f) => [f.id, f.n]),
  );
}

/** D-96: cada cuenta de administración recibe un aviso cuando llega una solicitud de psicólogo/a. */
export async function avisarSolicitudPsicologo(ctx: Contexto, alias: string) {
  const admins = await ctx.bd.select({ id: usuarios.id }).from(usuarios).where(eq(usuarios.rol, "admin")).all();
  for (const a of admins) {
    await insertar(ctx, { usuarioId: a.id, tipo: "solicitud_psicologo", texto: `${alias} envió una solicitud de psicólogo/a. Está en espera de tu validación.`, enlace: "/admin" });
  }
}

/** D-96: el psicólogo/a se entera en la campana de la decisión del admin. */
export async function avisarVerificacion(ctx: Contexto, usuarioId: string, estado: "VERIFICADO" | "RECHAZADO") {
  const texto =
    estado === "VERIFICADO"
      ? "El equipo verificó tu cuenta de psicólogo/a. Ya puedes responder con tu insignia y aparecer en el directorio."
      : "Tu solicitud de verificación no fue aprobada. En «Mi cuenta» puedes ver el motivo.";
  await insertar(ctx, { usuarioId, tipo: "verificacion_psicologo", texto, enlace: estado === "VERIFICADO" ? "/inicio" : "/cuenta" });
}
