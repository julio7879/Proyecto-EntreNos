// Eliminar mi cuenta (RF-38, D-44, Ley 1581): borrado irreversible de credenciales, textos privados,
// reacciones, reportes, inscripciones y publicaciones, con las respuestas que cuelgan de sus historias
// y de sus comentarios (D-66).
// En la auditoría solo queda el alias como seudónimo (RN-15 impide borrar eventos).
import { and, eq, inArray, isNotNull, isNull } from "drizzle-orm";
import type { Contexto } from "../../contexto.ts";
import { cartasDesconocido, publicaciones, usuarios } from "../../db/esquema.ts";
import { registrarEvento } from "../auditoria/registrar.ts";

export async function eliminarCuenta(ctx: Contexto, usuarioId: string, alias: string) {
  await ctx.bd.transaction(async (tx) => {
    const historias = (
      await tx
        .select({ id: publicaciones.id })
        .from(publicaciones)
        .where(and(eq(publicaciones.autorId, usuarioId), isNull(publicaciones.padreId)))
        .all()
    ).map((h) => h.id);
    // Las respuestas de otras personas a sus historias no tienen sentido sin ellas.
    if (historias.length > 0) await tx.delete(publicaciones).where(inArray(publicaciones.padreId, historias)).run();
    // D-66: tampoco las respuestas que otras personas dejaron a sus comentarios.
    const comentarios = (
      await tx
        .select({ id: publicaciones.id })
        .from(publicaciones)
        .where(and(eq(publicaciones.autorId, usuarioId), isNotNull(publicaciones.padreId)))
        .all()
    ).map((c) => c.id);
    if (comentarios.length > 0) await tx.delete(publicaciones).where(inArray(publicaciones.respondeAId, comentarios)).run();
    // D-81: sus respuestas a cartas ajenas son texto suyo; la carta queda para quien la escribió.
    await tx.update(cartasDesconocido).set({ respuesta: null, respuestaEn: null, respuestaEstado: null }).where(eq(cartasDesconocido.destinatarioId, usuarioId)).run();
    // El resto se borra en cascada al eliminar el usuario (claves foráneas con ON DELETE CASCADE).
    await tx.delete(usuarios).where(eq(usuarios.id, usuarioId)).run();
  });
  await registrarEvento(ctx, { tipo: "cuenta eliminada", actor: alias, objetoTipo: "cuenta" });
}
