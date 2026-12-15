// D-99: eliminar historias, comentarios y respuestas.
import { eventosAuditoria, publicaciones } from "../../servidor/db/esquema.ts";
import { agenteAdmin, agenteConCuenta, crearEntorno, type Entorno } from "../ayudantes.ts";

type Agente = ReturnType<Entorno["agente"]>;
const FORO = "estudio-trabajo";

async function escenario() {
  const e = await crearEntorno();
  const foroId = e.idForo(FORO);
  const autora = await agenteConCuenta(e, "BrisaSerena42");
  const comenta = await agenteConCuenta(e, "RioClaro31");
  const responde = await agenteConCuenta(e, "LagoAzul55");
  const historiaId = (await autora.post("/api/publicaciones").send({ foroId, texto: "Hoy fue un día pesado en la universidad" }).expect(201)).body.historia.id as string;
  const comentar = (a: Agente, texto: string, respondeAId?: string) =>
    a.post("/api/publicaciones").send({ foroId, padreId: historiaId, respondeAId, texto }).expect(201);
  const comentarioId = (await comentar(comenta, "Te entiendo, ánimo con eso")).body.historia.id as string;
  return { e, foroId, autora, comenta, responde, historiaId, comentarioId, comentar };
}

const foro = async (a: Agente) => (await a.get(`/api/foros/${FORO}`)).body.historias[0];

describe("Eliminar comentarios y historias (D-99)", () => {
  it("cada quien ve si puede eliminar: el autor, el autor de la historia y el admin sí; otra persona no", async () => {
    const { e, autora, comenta, responde } = await escenario();
    expect((await foro(comenta)).respuestas[0].puedeEliminar).toBe(true);
    expect((await foro(autora)).respuestas[0].puedeEliminar).toBe(true);
    expect((await foro(autora)).puedeEliminar).toBe(true);
    expect((await foro(responde)).respuestas[0].puedeEliminar).toBe(false);
    expect((await foro(responde)).puedeEliminar).toBe(false);
    const admin = await agenteAdmin(e);
    expect((await foro(admin)).respuestas[0].puedeEliminar).toBe(true);
  });

  it("el autor borra su comentario sin respuestas y desaparece; otra persona no puede", async () => {
    const { e, comenta, responde, comentarioId } = await escenario();
    expect((await responde.delete(`/api/publicaciones/${comentarioId}`)).status).toBe(403);
    expect((await comenta.delete(`/api/publicaciones/${comentarioId}`)).body).toEqual({ resultado: "borrada" });
    expect((await foro(comenta)).respuestas).toEqual([]);
    expect(await e.ctx.bd.select().from(publicaciones).all()).toHaveLength(1);
    // Lo que alguien borra de lo suyo no queda en la auditoría.
    expect((await e.ctx.bd.select().from(eventosAuditoria).all()).filter((x) => x.tipo === "contenido eliminado")).toEqual([]);
  });

  it("si tiene respuestas de otras personas queda «Comentario eliminado», sin texto, y las respuestas siguen", async () => {
    const { comenta, responde, comentarioId, comentar } = await escenario();
    const respuestaId = (await comentar(responde, "Yo también pasé por eso", comentarioId)).body.historia.id as string;
    expect((await comenta.delete(`/api/publicaciones/${comentarioId}`)).body).toEqual({ resultado: "reemplazada" });

    const [c] = (await foro(responde)).respuestas;
    expect(c).toMatchObject({ id: comentarioId, estado: "eliminada", contenido: "", alias: "", esMia: false, puedeEliminar: false });
    expect(c.respuestas.map((r: { id: string }) => r.id)).toEqual([respuestaId]);
    expect((await comenta.get("/api/yo/actividad")).body).toEqual([]);

    // Al borrar la última respuesta, el aviso «Comentario eliminado» también se va.
    await responde.delete(`/api/publicaciones/${respuestaId}`).expect(200);
    expect((await foro(responde)).respuestas).toEqual([]);
  });

  it("el autor de la historia quita un comentario ajeno y queda en la auditoría sin el texto", async () => {
    const { e, autora, comentarioId } = await escenario();
    await autora.delete(`/api/publicaciones/${comentarioId}`).expect(200);
    const [ev] = (await e.ctx.bd.select().from(eventosAuditoria).all()).filter((x) => x.tipo === "contenido eliminado");
    expect(ev).toMatchObject({ actor: "BrisaSerena42", objetoTipo: "comentario", objetoId: comentarioId });
  });

  it("quien modera el foro elimina un comentario; en otro foro no puede", async () => {
    const { e, foroId, comenta, responde, comentarioId } = await escenario();
    const admin = await agenteAdmin(e);
    await admin.put(`/api/admin/foros/${e.idForo("soledad")}/moderadores/LagoAzul55`).expect(204);
    expect((await responde.delete(`/api/publicaciones/${comentarioId}`)).status).toBe(403);
    await admin.put(`/api/admin/foros/${foroId}/moderadores/LagoAzul55`).expect(204);
    await responde.delete(`/api/publicaciones/${comentarioId}`).expect(200);
    expect((await foro(comenta)).respuestas).toEqual([]);
  });

  it("al eliminar una historia se borran también sus comentarios y respuestas", async () => {
    const { e, autora, comenta, responde, historiaId, comentarioId, comentar } = await escenario();
    await comentar(responde, "Yo también pasé por eso", comentarioId);
    expect((await comenta.delete(`/api/publicaciones/${historiaId}`)).status).toBe(403);
    expect((await autora.delete(`/api/publicaciones/${historiaId}`)).body).toEqual({ resultado: "borrada" });
    expect((await autora.get(`/api/foros/${FORO}`)).body.historias).toEqual([]);
    expect(await e.ctx.bd.select().from(publicaciones).all()).toEqual([]);
    expect((await autora.delete(`/api/publicaciones/${historiaId}`)).status).toBe(404);
  });
});
