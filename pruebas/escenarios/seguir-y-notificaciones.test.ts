// D-68 a D-71: seguir a psicólogos verificados y campana de avisos.
import { randomUUID } from "node:crypto";
import { eventos, inscripcionesEvento, usuarios } from "../../servidor/db/esquema.ts";
import { eq } from "drizzle-orm";
import { agenteAdmin, agenteConCuenta, crearEntorno } from "../ayudantes.ts";

type Entorno = Awaited<ReturnType<typeof crearEntorno>>;

const solicitud = (alias: string) => ({
  alias,
  contrasena: "una-clave-larga",
  nombre: "Marta Ruiz",
  tarjetaProfesional: `TP-${alias}`,
  ciudad: "Bogotá",
  especialidad: "Duelo y ansiedad",
  contacto: "consultorio@ejemplo.invalid",
  aceptaciones: { normas: true, noClinico: true },
});

async function psicologoVerificado(e: Entorno, alias = "DraMarta") {
  const psi = e.agente();
  await psi.post("/api/psicologos/solicitud").send(solicitud(alias)).expect(201);
  const admin = await agenteAdmin(e, `Admin${alias}`);
  const pendiente = (await admin.get("/api/admin/solicitudes")).body.find((s: { alias: string }) => s.alias === alias);
  await admin.post(`/api/admin/solicitudes/${pendiente.usuarioId}/aprobar`).send({ motivo: "Tarjeta validada" }).expect(200);
  // D-98: la cuenta se activa al aprobarla; entonces entra.
  await psi.post("/api/sesion").send({ alias, contrasena: "una-clave-larga" }).expect(200);
  return { psi, admin, id: pendiente.usuarioId as string };
}

const textos = async (a: ReturnType<Entorno["agente"]>) => (await a.get("/api/notificaciones")).body.lista.map((n: { texto: string }) => n.texto);

describe("Seguir a psicólogos verificados (D-68, D-69)", () => {
  it("se sigue y se deja de seguir; el público solo ve el total, nunca los alias", async () => {
    const e = await crearEntorno();
    await psicologoVerificado(e);
    const brisa = await agenteConCuenta(e);
    const r = await brisa.put("/api/psicologos/DraMarta/seguir");
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ siguiendo: true, seguidores: 1 });
    // Repetir no duplica
    expect((await brisa.put("/api/psicologos/DraMarta/seguir")).body.seguidores).toBe(1);

    const perfil = await brisa.get("/api/psicologos/DraMarta");
    expect(perfil.body).toMatchObject({ seguidores: 1, siguiendo: true, puedoSeguir: true });
    const publico = await e.agente().get("/api/psicologos/DraMarta");
    expect(publico.body).toMatchObject({ seguidores: 1, siguiendo: false, puedoSeguir: false });
    expect(JSON.stringify(publico.body)).not.toContain("BrisaSerena42");
    expect((await brisa.get("/api/psicologos")).body[0]).toMatchObject({ seguidores: 1, siguiendo: true });
    expect((await brisa.get("/api/yo/siguiendo")).body).toEqual([{ alias: "DraMarta", nombre: "Marta Ruiz", especialidad: "Duelo y ansiedad", ciudad: "Bogotá" }]);

    expect((await brisa.delete("/api/psicologos/DraMarta/seguir")).body).toEqual({ siguiendo: false, seguidores: 0 });
    expect((await brisa.get("/api/yo/siguiendo")).body).toEqual([]);
  });

  it("no se sigue a personas anónimas, a psicólogos pendientes ni a uno mismo; el admin no sigue", async () => {
    const e = await crearEntorno();
    const { psi, admin } = await psicologoVerificado(e);
    const brisa = await agenteConCuenta(e);
    await agenteConCuenta(e, "LagoTranquilo88");
    expect((await brisa.put("/api/psicologos/LagoTranquilo88/seguir")).status).toBe(404);
    await e.agente().post("/api/psicologos/solicitud").send(solicitud("DrPendiente")).expect(201);
    expect((await brisa.put("/api/psicologos/DrPendiente/seguir")).status).toBe(404);
    expect((await psi.put("/api/psicologos/DraMarta/seguir")).status).toBe(422);
    expect((await admin.put("/api/psicologos/DraMarta/seguir")).status).toBe(403);
    expect((await e.agente().put("/api/psicologos/DraMarta/seguir")).status).toBe(401);
  });
});

describe("Campana de avisos (D-70, D-71)", () => {
  it("avisa a quienes siguen al psicólogo cuando su charla queda publicada", async () => {
    const e = await crearEntorno();
    const { psi, admin } = await psicologoVerificado(e);
    const brisa = await agenteConCuenta(e);
    const lago = await agenteConCuenta(e, "LagoTranquilo88");
    await brisa.put("/api/psicologos/DraMarta/seguir").expect(200);
    const propuesta = await psi.post("/api/eventos").send({
      titulo: "Hablemos del duelo",
      descripcion: "Una charla abierta para conversar sobre el duelo y cómo acompañarlo.",
      iniciaEn: new Date(e.ctx.ahora().getTime() + 5 * 86400_000).toISOString(),
      duracionMin: 60,
      patrocinador: "Fundación de prueba",
    });
    expect(propuesta.status).toBe(201);
    // Mientras está pendiente no se avisa
    expect((await brisa.get("/api/notificaciones/sin-leer")).body.sinLeer).toBe(0);
    await admin.post(`/api/admin/eventos/${propuesta.body.id}/aprobar`).send({ motivo: "Charla aprobada" }).expect(200);

    const n = (await brisa.get("/api/notificaciones")).body;
    expect(n.sinLeer).toBe(1);
    expect(n.lista[0]).toMatchObject({ tipo: "charla_nueva", texto: "Marta Ruiz publicó una charla: «Hablemos del duelo».", enlace: `/eventos/${propuesta.body.id}`, leida: false });
    expect((await lago.get("/api/notificaciones")).body.lista).toEqual([]);

    expect((await brisa.post("/api/notificaciones/leidas")).body.sinLeer).toBe(0);
    expect((await brisa.get("/api/notificaciones")).body.lista[0].leida).toBe(true);
  });

  it("recuerda una sola vez la charla en la que me apunté, dentro de las 24 h previas", async () => {
    const e = await crearEntorno();
    const brisa = await agenteConCuenta(e);
    const yoId = (await e.ctx.bd.select().from(usuarios).where(eq(usuarios.alias, "BrisaSerena42")).get())!.id;
    const charla = async (titulo: string, horas: number) => {
      const id = randomUUID();
      await e.ctx.bd
        .insert(eventos)
        .values({
          id,
          titulo,
          descripcion: "Charla de prueba sobre el descanso.",
          iniciaEn: new Date(e.ctx.ahora().getTime() + horas * 3600_000).toISOString(),
          duracionMin: 60,
          patrocinador: "Fundación de prueba",
          propuestoPor: "siembra",
          estado: "PUBLICADO",
        })
        .run();
      await e.ctx.bd.insert(inscripcionesEvento).values({ eventoId: id, usuarioId: yoId }).run();
      return id;
    };
    await charla("Charla lejana", 30); // faltan más de 24 h: todavía no
    const cercana = await charla("Cuidar el sueño", 20);
    expect((await brisa.get("/api/notificaciones/sin-leer")).body.sinLeer).toBe(1);
    expect((await brisa.get("/api/notificaciones/sin-leer")).body.sinLeer).toBe(1); // no se repite
    const lista = (await brisa.get("/api/notificaciones")).body.lista;
    expect(lista).toHaveLength(1);
    expect(lista[0]).toMatchObject({ tipo: "recordatorio_charla", enlace: `/eventos/${cercana}` });
    expect(lista[0].texto).toContain("Recordatorio: «Cuidar el sueño»");
  });

  it("avisa de comentarios y respuestas, sin copiar el texto y nunca de lo propio", async () => {
    const e = await crearEntorno();
    const foroId = e.idForo("dias-grises");
    const autora = await agenteConCuenta(e);
    const lago = await agenteConCuenta(e, "LagoTranquilo88");
    const roble = await agenteConCuenta(e, "RobleLejano42");
    const historiaId = (await autora.post("/api/publicaciones").send({ foroId, texto: "Hoy me costó mucho salir de la cama" })).body.historia.id;
    await autora.post("/api/publicaciones").send({ foroId, padreId: historiaId, texto: "Me comento a mí misma algo más" }).expect(201);
    const comentarioId = (await lago.post("/api/publicaciones").send({ foroId, padreId: historiaId, texto: "Te leo, a mí también me pasa." })).body.historia.id;
    e.avanzarMinutos(1);
    await roble.post("/api/publicaciones").send({ foroId, padreId: historiaId, respondeAId: comentarioId, texto: "Lo mismo digo, ánimo." }).expect(201);

    expect(await textos(autora)).toEqual([
      "RobleLejano42 respondió un comentario en tu historia de «Días grises».",
      "LagoTranquilo88 comentó tu historia en «Días grises».",
    ]);
    expect(await textos(lago)).toEqual(["RobleLejano42 respondió tu comentario en «Días grises»."]);
    expect(await textos(roble)).toEqual([]);
    expect(JSON.stringify((await autora.get("/api/notificaciones")).body)).not.toContain("ánimo");
  });

  it("agrupa los gestos de apoyo mientras el aviso no se lee", async () => {
    const e = await crearEntorno();
    const foroId = e.idForo("dias-grises");
    const autora = await agenteConCuenta(e);
    const historiaId = (await autora.post("/api/publicaciones").send({ foroId, texto: "Hoy me costó mucho salir de la cama" })).body.historia.id;
    await autora.put(`/api/publicaciones/${historiaId}/reacciones/te_apoyo`).expect(200); // propio: no avisa
    const lago = await agenteConCuenta(e, "LagoTranquilo88");
    const roble = await agenteConCuenta(e, "RobleLejano42");
    await lago.put(`/api/publicaciones/${historiaId}/reacciones/te_apoyo`).expect(200);
    await lago.put(`/api/publicaciones/${historiaId}/reacciones/te_apoyo`).expect(200); // repetido: no suma
    await roble.put(`/api/publicaciones/${historiaId}/reacciones/me_identifico`).expect(200);
    expect(await textos(autora)).toEqual(["2 gestos de apoyo en tu historia de «Días grises»."]);

    await autora.post("/api/notificaciones/leidas").expect(200);
    await roble.put(`/api/publicaciones/${historiaId}/reacciones/gracias`).expect(200);
    expect(await textos(autora)).toEqual(["1 gesto de apoyo en tu historia de «Días grises».", "2 gestos de apoyo en tu historia de «Días grises»."]);
  });
});
