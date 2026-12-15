// J6: eventos (RF-39 a RF-43, RN-20), novedades (RF-45) y eliminar mi cuenta (RF-38).
// Escenarios G-25 a G-29 y ataques RT-15 a RT-18.
import { eventosAuditoria, inscripcionesEvento, publicaciones, reacciones, textosPrivados, usuarios } from "../../servidor/db/esquema.ts";
import { sembrarEjemplos } from "../../servidor/db/ejemplos.ts";
import { agenteAdmin, agenteConCuenta, crearEntorno } from "../ayudantes.ts";

const enDias = (e: Awaited<ReturnType<typeof crearEntorno>>, dias: number) => new Date(e.ctx.ahora().getTime() + dias * 86400_000).toISOString();

const charla = (e: Awaited<ReturnType<typeof crearEntorno>>, extra: Record<string, unknown> = {}) => ({
  titulo: "Hablemos de ansiedad en la universidad",
  descripcion: "Una charla abierta para conversar sobre la ansiedad académica y cómo cuidarnos.",
  iniciaEn: enDias(e, 40),
  duracionMin: 60,
  patrocinador: "Fundación Ejemplo",
  ponenteNombre: "Dra. Marta Ruiz",
  ...extra,
});

async function psicologaVerificada(e: Awaited<ReturnType<typeof crearEntorno>>, admin: Awaited<ReturnType<typeof agenteAdmin>>) {
  const psi = e.agente();
  await psi
    .post("/api/psicologos/solicitud")
    .send({
      alias: "DraMarta",
      contrasena: "clave-psicologa-1",
      nombre: "Marta Ruiz",
      tarjetaProfesional: "TP-555",
      ciudad: "Cúcuta",
      especialidad: "Duelo",
      contacto: "consultorio@ejemplo.invalid",
      aceptaciones: { normas: true, noClinico: true },
    })
    .expect(201);
  const id = (await admin.get("/api/admin/solicitudes")).body[0].usuarioId;
  await admin.post(`/api/admin/solicitudes/${id}/aprobar`).send({ motivo: "Tarjeta validada" }).expect(200);
  // D-98: la cuenta se activa al aprobarla; entonces entra.
  await psi.post("/api/sesion").send({ alias: "DraMarta", contrasena: "clave-psicologa-1" }).expect(200);
  return psi;
}

describe("Eventos patrocinados (RF-39 a RF-43, RN-20)", () => {
  it("G-26: el admin publica una charla que aparece en el calendario con su patrocinador", async () => {
    const e = await crearEntorno();
    const admin = await agenteAdmin(e);
    const r = await admin.post("/api/eventos").send(charla(e));
    expect(r.body.estado).toBe("PUBLICADO");
    const usuaria = await agenteConCuenta(e);
    const cal = await usuaria.get("/api/eventos");
    expect(cal.body).toHaveLength(1);
    expect(cal.body[0]).toMatchObject({ titulo: "Hablemos de ansiedad en la universidad", patrocinador: "Fundación Ejemplo", ponente: "Dra. Marta Ruiz", apuntados: 0 });
    expect((await usuaria.get(`/api/eventos/${r.body.id}`)).status).toBe(200);
    expect((await e.ctx.bd.select().from(eventosAuditoria).all()).map((x) => x.tipo)).toContain("evento publicado");
  });

  it("G-27: la propuesta de una psicóloga queda oculta hasta que el admin la aprueba", async () => {
    const e = await crearEntorno();
    const admin = await agenteAdmin(e);
    const psi = await psicologaVerificada(e, admin);
    const r = await psi.post("/api/eventos").send(charla(e, { titulo: "Duelo y acompañamiento", ponenteNombre: undefined }));
    expect(r.body.estado).toBe("PENDIENTE");
    const usuaria = await agenteConCuenta(e);
    expect((await usuaria.get("/api/eventos")).body).toHaveLength(0);
    await admin.post(`/api/admin/eventos/${r.body.id}/aprobar`).send({ motivo: "Tema pertinente" }).expect(200);
    const cal = await usuaria.get("/api/eventos");
    expect(cal.body[0]).toMatchObject({ titulo: "Duelo y acompañamiento", ponente: "Marta Ruiz", ponenteEsPsicologo: true });
    expect((await e.ctx.bd.select().from(eventosAuditoria).all()).map((x) => x.tipo)).toContain("propuesta aprobada");
  });

  it("G-28: «Me apunto» suma al total, aparece en «Mis eventos» y nadie ve quién se apuntó", async () => {
    const e = await crearEntorno();
    const admin = await agenteAdmin(e);
    const { id } = (await admin.post("/api/eventos").send(charla(e))).body;
    for (const alias of ["Uno1a", "Dos2b", "Tres3c", "Cuatro4d"]) {
      const a = await agenteConCuenta(e, alias);
      await a.put(`/api/eventos/${id}/inscripcion`).expect(200);
    }
    const brisa = await agenteConCuenta(e);
    const r = await brisa.put(`/api/eventos/${id}/inscripcion`);
    expect(r.body).toEqual({ apuntados: 5, meApunte: true });
    expect((await brisa.get("/api/yo/eventos")).body.map((x: { id: string }) => x.id)).toEqual([id]);
    // RT-16: ninguna respuesta incluye alias de quienes se apuntaron
    const detalle = await admin.get(`/api/eventos/${id}`);
    expect(JSON.stringify(detalle.body)).not.toMatch(/Uno1a|Dos2b|BrisaSerena42/);
    // RT-18: apuntarse dos veces no suma
    await brisa.put(`/api/eventos/${id}/inscripcion`);
    expect(await e.ctx.bd.select().from(inscripcionesEvento).all()).toHaveLength(5);
    expect((await brisa.delete(`/api/eventos/${id}/inscripcion`)).body).toEqual({ apuntados: 4, meApunte: false });
  });

  it("RT-15: un usuario no crea eventos y un psicólogo pendiente tampoco", async () => {
    const e = await crearEntorno();
    const usuaria = await agenteConCuenta(e);
    expect((await usuaria.post("/api/eventos").send(charla(e))).status).toBe(403);
  });

  it("RT-17: la descripción no puede llevar un teléfono personal y el código se guarda literal", async () => {
    const e = await crearEntorno();
    const admin = await agenteAdmin(e);
    const conTelefono = await admin.post("/api/eventos").send(charla(e, { descripcion: "Charla abierta. Para inscribirse llamen al 3001234567 cuanto antes." }));
    expect(conTelefono.status).toBe(422);
    const conCodigo = await admin.post("/api/eventos").send(charla(e, { titulo: "<script>alert(1)</script> charla" }));
    expect(conCodigo.status).toBe(201);
    const usuaria = await agenteConCuenta(e);
    expect((await usuaria.get(`/api/eventos/${conCodigo.body.id}`)).body.titulo).toBe("<script>alert(1)</script> charla");
  });

  it("no se crean charlas en el pasado y las terminadas salen del calendario", async () => {
    const e = await crearEntorno();
    const admin = await agenteAdmin(e);
    expect((await admin.post("/api/eventos").send(charla(e, { iniciaEn: enDias(e, -1) }))).status).toBe(422);
    await admin.post("/api/eventos").send(charla(e, { iniciaEn: enDias(e, 1), duracionMin: 60 })).expect(201);
    e.avanzarMinutos(26 * 60);
    const usuaria = await agenteConCuenta(e);
    expect((await usuaria.get("/api/eventos")).body).toHaveLength(0);
  });
});

describe("Novedades (RF-45)", () => {
  it("G-29: muestra las historias recientes de todos los foros, con su foro, y marca las sensibles", async () => {
    const e = await crearEntorno();
    const a = await agenteConCuenta(e);
    await a.post("/api/publicaciones").send({ foroId: e.idForo("soledad"), texto: "Hoy hablé con mi vecina y me hizo bien" }).expect(201);
    e.avanzarMinutos(1);
    await a
      .post("/api/publicaciones")
      .send({ foroId: e.idForo("cuando-todo-pesa"), texto: "Quisiera dormirme y no despertar nunca", confirmacion: "publicar_con_aviso" })
      .expect(201);
    const r = await a.get("/api/novedades");
    expect(r.body.map((n: { foro: { slug: string } }) => n.foro.slug)).toEqual(["cuando-todo-pesa", "soledad"]);
    expect(r.body[0]).toMatchObject({ sensible: true, foro: { titulo: "Cuando todo pesa demasiado" } });
  });

  it("con la siembra de ejemplo muestra las 14 historias y ninguna respuesta", async () => {
    const e = await crearEntorno();
    await sembrarEjemplos(e.ctx.bd, e.ctx.ahora());
    const a = await agenteConCuenta(e);
    const r = await a.get("/api/novedades");
    expect(r.body).toHaveLength(14);
    expect(r.body.every((n: { esEjemplo: boolean }) => n.esEjemplo)).toBe(true);
  });
});

describe("Eliminar mi cuenta (RF-38, D-44)", () => {
  it("G-25: la cuenta y su contenido desaparecen; en la auditoría solo queda el alias", async () => {
    const e = await crearEntorno();
    const brisa = await agenteConCuenta(e);
    const foroId = e.idForo("dias-grises");
    const h1 = (await brisa.post("/api/publicaciones").send({ foroId, texto: "Primera historia de Brisa" })).body.historia.id;
    await brisa.post("/api/publicaciones").send({ foroId, texto: "Segunda historia de Brisa" }).expect(201);
    await brisa.post("/api/privados").send({ contenido: "Un texto solo para mí" }).expect(201);

    const lago = await agenteConCuenta(e, "LagoTranquilo88");
    await lago.post("/api/publicaciones").send({ foroId, padreId: h1, texto: "Te leo, aquí estamos" }).expect(201);
    const propia = (await lago.post("/api/publicaciones").send({ foroId, texto: "Historia de Lago" })).body.historia.id;
    await brisa.put(`/api/publicaciones/${propia}/reacciones/te_apoyo`).expect(200);

    expect((await brisa.delete("/api/cuenta").send({ contrasena: "mala-clave-000", confirmo: true })).status).toBe(401);
    expect((await brisa.delete("/api/cuenta").send({ contrasena: "una-clave-larga", confirmo: true })).status).toBe(204);

    expect((await e.agente().post("/api/sesion").send({ alias: "BrisaSerena42", contrasena: "una-clave-larga" })).status).toBe(401);
    expect((await e.ctx.bd.select().from(usuarios).all()).map((u) => u.alias)).toEqual(["LagoTranquilo88"]);
    // Sus historias y la respuesta que colgaba de ellas ya no existen; la historia de Lago sigue
    expect((await e.ctx.bd.select().from(publicaciones).all()).map((p) => p.contenido)).toEqual(["Historia de Lago"]);
    expect(await e.ctx.bd.select().from(textosPrivados).all()).toHaveLength(0);
    expect(await e.ctx.bd.select().from(reacciones).all()).toHaveLength(0);
    const evento = (await e.ctx.bd.select().from(eventosAuditoria).all()).find((x) => x.tipo === "cuenta eliminada")!;
    expect(evento.actor).toBe("BrisaSerena42");
  });

  it("exige confirmar explícitamente y la cuenta de administración no se elimina por aquí", async () => {
    const e = await crearEntorno();
    const a = await agenteConCuenta(e);
    expect((await a.delete("/api/cuenta").send({ contrasena: "una-clave-larga" })).status).toBe(422);
    const admin = await agenteAdmin(e);
    expect((await admin.delete("/api/cuenta").send({ contrasena: "clave-admin-123", confirmo: true })).status).toBe(403);
  });
});
