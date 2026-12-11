// Eliminar mi cuenta (RF-38, D-44, Ley 1581): borrado irreversible de credenciales, textos privados,
// reacciones, reportes, inscripciones y publicaciones, con las respuestas que cuelgan de sus historias.
// En la auditoría solo queda el alias como seudónimo (RN-15 impide borrar eventos).
import { and, eq, inArray, isNull } from "drizzle-orm";
import type { Contexto } from "../../contexto.ts";
import { publicaciones, usuarios } from "../../db/esquema.ts";
import { registrarEvento } from "../auditoria/registrar.ts";

export function eliminarCuenta(ctx: Contexto, usuarioId: string, alias: string) {
  ctx.bd.transaction((tx) => {
    const historias = tx
      .select({ id: publicaciones.id })
      .from(publicaciones)
      .where(and(eq(publicaciones.autorId, usuarioId), isNull(publicaciones.padreId)))
      .all()
      .map((h) => h.id);
    // Las respuestas de otras personas a sus historias no tienen sentido sin ellas.
    if (historias.length > 0) tx.delete(publicaciones).where(inArray(publicaciones.padreId, historias)).run();
    // El resto se borra en cascada al eliminar el usuario (claves foráneas con ON DELETE CASCADE).
    tx.delete(usuarios).where(eq(usuarios.id, usuarioId)).run();
  });
  registrarEvento(ctx, { tipo: "cuenta eliminada", actor: alias, objetoTipo: "cuenta" });
}
