// J4: respuestas (RF-10), reacciones (RF-12), reportes (RF-24, RF-25), moderación (RF-26, RF-27)
// y límites de uso (RF-35). Escenarios G-18, G-19, G-20 y G-24.
import { eventosAuditoria, publicaciones } from "../../servidor/db/esquema.ts";
import { agenteAdmin, agenteConCuenta, crearEntorno, registroValido } from "../ayudantes.ts";

async function publicarHistoria(a: Awaited<ReturnType<typeof agenteConCuenta>>, foroId: string, texto = "Hoy me costó mucho salir de la cama") {
  const r = await a.post("/api/publicaciones").send({ foroId, texto });
  expect(r.status).toBe(201);
  return r.body.historia.id as string;
}

describe("Respuestas (RF-10)", () => {
  it("se responde a una historia y la respuesta aparece debajo, sin anidar respuestas", async () => {
    const e = await crearEntorno();
    const autora = await agenteConCuenta(e);
    const foroId = e.idForo("dias-grises");
    const historiaId = await publicarHistoria(autora, foroId);
    const lectora = await agenteConCuenta(e, "LagoTranquilo88");
    const r = await lectora.post("/api/publicaciones").send({ foroId, padreId: historiaId, texto: "Te leo. A mí también me pasa a veces." });
    expect(r.status).toBe(201);
    expect(r.body.padreId).toBe(historiaId);
    const foro = await autora.get("/api/foros/dias-grises");
    expect(foro.body.historias[0].respuestas.map((x: { contenido: string }) => x.contenido)).toEqual(["Te leo. A mí también me pasa a veces."]);
    // No se responde a una respuesta
    const anidada = await autora.post("/api/publicaciones").send({ foroId, padreId: r.body.historia.id, texto: "Gracias por leerme" });
    expect(anidada.status).toBe(404);
  });

  it("las respuestas pasan por el mismo filtro", async () => {
    const e = await crearEntorno({ clasificador: null });
    const autora = await agenteConCuenta(e);
    const foroId = e.idForo("dias-grises");
    const historiaId = await publicarHistoria(autora, foroId);
    const troll = await agenteConCuenta(e, "Sombra01");
    const r = await troll.post("/api/publicaciones").send({ foroId, padreId: historiaId, texto: "Eres un idiota, deja el drama" });
    expect(r.body.estado).toBe("requiere_decision");
  });

  it("RN-08: una historia sensible no recibe respuestas de otros usuarios", async () => {
    const e = await crearEntorno();
    const autora = await agenteConCuenta(e);
    const foroId = e.idForo("cuando-todo-pesa");
    const texto = "Quisiera dormirme y no despertar nunca";
    const pub = await autora.post("/api/publicaciones").send({ foroId, texto, confirmacion: "publicar_con_aviso" });
    const lectora = await agenteConCuenta(e, "LagoTranquilo88");
    const foro = await lectora.get("/api/foros/cuando-todo-pesa");
    expect(foro.body.historias[0]).toMatchObject({ sensible: true, puedeResponder: false, puedeReaccionar: true });
    const r = await lectora.post("/api/publicaciones").send({ foroId, padreId: pub.body.historia.id, texto: "Te acompaño mucho" });
    expect(r.status).toBe(403);
  });
});

describe("Reacciones (RF-12)", () => {
  it("una reacción de cada tipo por persona; un segundo toque la retira", async () => {
    const e = await crearEntorno();
    const autora = await agenteConCuenta(e);
    const historiaId = await publicarHistoria(autora, e.idForo("soledad"));
    const lectora = await agenteConCuenta(e, "LagoTranquilo88");
    const r1 = await lectora.put(`/api/publicaciones/${historiaId}/reacciones/te_apoyo`);
    expect(r1.body.te_apoyo).toEqual({ total: 1, mia: true });
    const r2 = await lectora.put(`/api/publicaciones/${historiaId}/reacciones/te_apoyo`);
    expect(r2.body.te_apoyo.total).toBe(1); // no se duplica
    const r3 = await lectora.delete(`/api/publicaciones/${historiaId}/reacciones/te_apoyo`);
    expect(r3.body.te_apoyo).toEqual({ total: 0, mia: false });
    expect((await lectora.put(`/api/publicaciones/${historiaId}/reacciones/aplauso`)).status).toBe(404);
  });
});

describe("Reportes y ocultamiento provisional (RF-24, RF-25, RN-14)", () => {
  it("G-20: 5 reportes de la misma cuenta cuentan como 1 y la historia sigue visible", async () => {
    const e = await crearEntorno();
    const autora = await agenteConCuenta(e);
    const historiaId = await publicarHistoria(autora, e.idForo("soledad"));
    const troll = await agenteConCuenta(e, "Sombra01");
    const primera = await troll.post(`/api/publicaciones/${historiaId}/reportes`).send({ motivo: "spam" });
    expect(primera.status).toBe(201);
    for (let i = 0; i < 4; i++) {
      const otra = await troll.post(`/api/publicaciones/${historiaId}/reportes`).send({ motivo: "spam" });
      expect(otra.body.yaReportado).toBe(true);
    }
    expect((await e.ctx.bd.select().from(publicaciones).all())[0]!.estado).toBe("visible");
  });

  it("con reportes de 3 cuentas distintas se oculta provisionalmente y deja de mostrarse su texto", async () => {
    const e = await crearEntorno();
    const autora = await agenteConCuenta(e);
    const historiaId = await publicarHistoria(autora, e.idForo("soledad"));
    for (const alias of ["Sombra01", "Sombra02", "Sombra03"]) {
      const a = await agenteConCuenta(e, alias);
      await a.post(`/api/publicaciones/${historiaId}/reportes`).send({ motivo: "falta_de_respeto" }).expect(201);
    }
    const foro = await autora.get("/api/foros/soledad");
    expect(foro.body.historias[0]).toMatchObject({ estado: "oculta_provisional", contenido: "" });
    expect((await e.ctx.bd.select().from(eventosAuditoria).all()).map((x) => x.tipo)).toContain("contenido ocultado provisionalmente");
  });

  it("no se puede reportar lo propio", async () => {
    const e = await crearEntorno();
    const autora = await agenteConCuenta(e);
    const historiaId = await publicarHistoria(autora, e.idForo("soledad"));
    expect((await autora.post(`/api/publicaciones/${historiaId}/reportes`).send({ motivo: "spam" })).status).toBe(422);
  });
});

describe("Moderación (RF-26, RF-27, RN-13)", () => {
  async function escenarioModeracion() {
    const e = await crearEntorno();
    const admin = await agenteAdmin(e);
    const autora = await agenteConCuenta(e);
    const moderador = await agenteConCuenta(e, "RioClaro");
    await admin.put(`/api/admin/foros/${e.idForo("alcohol-sustancias")}/moderadores/RioClaro`).expect(204);
    return { e, admin, autora, moderador };
  }

  it("el admin asigna moderadores por foro y queda en la auditoría", async () => {
    const { e, admin, moderador } = await escenarioModeracion();
    expect((await moderador.get("/api/yo")).body.forosModerados).toEqual([e.idForo("alcohol-sustancias")]);
    const lista = await admin.get("/api/admin/foros");
    expect(lista.body.find((f: { slug: string }) => f.slug === "alcohol-sustancias").moderadores).toEqual(["RioClaro"]);
    expect((await e.ctx.bd.select().from(eventosAuditoria).all()).map((x) => x.tipo)).toContain("moderador asignado");
    // Un usuario no puede asignar moderadores
    expect((await moderador.put(`/api/admin/foros/${e.idForo("soledad")}/moderadores/RioClaro`)).status).toBe(403);
  });

  it("G-18: el moderador ve el contenido reportado de su foro y lo oculta con motivo", async () => {
    const { e, autora, moderador } = await escenarioModeracion();
    const foroId = e.idForo("alcohol-sustancias");
    const historiaId = await publicarHistoria(autora, foroId, "Llevo tres días sin tomar y quería contarlo");
    const lectora = await agenteConCuenta(e, "LagoTranquilo88");
    await lectora.post(`/api/publicaciones/${historiaId}/reportes`).send({ motivo: "falta_de_respeto" }).expect(201);

    const cola = await moderador.get("/api/moderacion/cola");
    expect(cola.body).toHaveLength(1);
    expect(cola.body[0]).toMatchObject({ id: historiaId, reportes: 1, puedoModerar: true, motivos: { falta_de_respeto: 1 } });

    expect((await moderador.post(`/api/moderacion/publicaciones/${historiaId}/ocultar`).send({ motivo: "corto" })).status).toBe(422);
    const r = await moderador.post(`/api/moderacion/publicaciones/${historiaId}/ocultar`).send({ motivo: "Falta de respeto a otra persona" });
    expect(r.status).toBe(200);
    const foro = await lectora.get("/api/foros/alcohol-sustancias");
    expect(foro.body.historias[0]).toMatchObject({ estado: "oculta", contenido: "" });
    const evento = (await e.ctx.bd.select().from(eventosAuditoria).all()).find((x) => x.tipo === "contenido ocultado")!;
    expect(evento).toMatchObject({ actor: "RioClaro", motivo: "Falta de respeto a otra persona" });
    // Resuelto: sale de la cola
    expect((await moderador.get("/api/moderacion/cola")).body).toHaveLength(0);
  });

  it("G-19: un moderador no puede ocultar en un foro que no tiene asignado", async () => {
    const { e, autora, moderador } = await escenarioModeracion();
    const historiaId = await publicarHistoria(autora, e.idForo("pequenos-logros"), "Hoy terminé un libro después de meses");
    const r = await moderador.post(`/api/moderacion/publicaciones/${historiaId}/ocultar`).send({ motivo: "Intento fuera de mi foro" });
    expect(r.status).toBe(403);
    expect((await e.ctx.bd.select().from(publicaciones).all())[0]!.estado).toBe("visible");
  });

  it("un moderador no modera su propio contenido (RN-13)", async () => {
    const { e, moderador } = await escenarioModeracion();
    const propia = await publicarHistoria(moderador, e.idForo("alcohol-sustancias"), "Mi propia historia en el foro que modero");
    const r = await moderador.post(`/api/moderacion/publicaciones/${propia}/ocultar`).send({ motivo: "Quiero ocultarla yo mismo" });
    expect(r.status).toBe(403);
  });

  it("el moderador restaura un contenido ocultado provisionalmente", async () => {
    const { e, autora, moderador } = await escenarioModeracion();
    const historiaId = await publicarHistoria(autora, e.idForo("alcohol-sustancias"), "Hoy pedí ayuda en mi casa por primera vez");
    for (const alias of ["Sombra01", "Sombra02", "Sombra03"]) {
      const a = await agenteConCuenta(e, alias);
      await a.post(`/api/publicaciones/${historiaId}/reportes`).send({ motivo: "spam" });
    }
    await moderador.post(`/api/moderacion/publicaciones/${historiaId}/restaurar`).send({ motivo: "Reportes falsos, no incumple normas" }).expect(200);
    const foro = await autora.get("/api/foros/alcohol-sustancias");
    expect(foro.body.historias[0]).toMatchObject({ estado: "visible", contenido: "Hoy pedí ayuda en mi casa por primera vez" });
  });

  it("quien no modera nada no tiene cola", async () => {
    const e = await crearEntorno();
    const a = await agenteConCuenta(e);
    expect((await a.get("/api/moderacion/cola")).status).toBe(403);
  });
});

describe("Límites de uso (RF-35, RN-16)", () => {
  it("G-24: la publicación número 11 en una hora se rechaza con el tiempo de espera; la ayuda sigue disponible", async () => {
    const e = await crearEntorno();
    const a = await agenteConCuenta(e, "Sombra01");
    const foroId = e.idForo("soledad");
    for (let i = 1; i <= 10; i++) {
      await a.post("/api/publicaciones").send({ foroId, texto: `Mensaje número ${i} de prueba` }).expect(201);
    }
    const r = await a.post("/api/publicaciones").send({ foroId, texto: "Mensaje número 11 de prueba" });
    expect(r.status).toBe(429);
    expect(r.body.error.mensaje).toContain("Tu texto sigue aquí");
    expect(r.body.error.detalles.reintentarEnMinutos).toBeGreaterThan(0);
    expect((await a.get("/api/ayuda/lineas")).status).toBe(200);
    e.avanzarMinutos(61);
    // La sesión venció por inactividad (RF-05): se vuelve a entrar y el cupo ya se renovó.
    await a.post("/api/sesion").send({ alias: "Sombra01", contrasena: "una-clave-larga" }).expect(200);
    expect((await a.post("/api/publicaciones").send({ foroId, texto: "Mensaje después de una hora" })).status).toBe(201);
  });

  it("RT-12: tras 5 intentos fallidos de entrar, se pide esperar", async () => {
    const e = await crearEntorno();
    await agenteConCuenta(e);
    const a = e.agente();
    for (let i = 0; i < 5; i++) {
      expect((await a.post("/api/sesion").send({ alias: "BrisaSerena42", contrasena: "mala-clave-000" })).status).toBe(401);
    }
    const r = await a.post("/api/sesion").send({ alias: "BrisaSerena42", contrasena: "una-clave-larga" });
    expect(r.status).toBe(429);
    e.avanzarMinutos(16);
    expect((await a.post("/api/sesion").send({ alias: "BrisaSerena42", contrasena: "una-clave-larga" })).status).toBe(200);
  });

  it("máximo 5 cuentas nuevas por hora desde la misma conexión", async () => {
    const e = await crearEntorno();
    for (let i = 1; i <= 5; i++) await e.agente().post("/api/registro").send(registroValido(`Cuenta${i}x`)).expect(201);
    expect((await e.agente().post("/api/registro").send(registroValido("Cuenta6x"))).status).toBe(429);
  });

  it("máximo 10 reportes por día por cuenta", async () => {
    const e = await crearEntorno();
    const foroId = e.idForo("soledad");
    const ids: string[] = [];
    // Dos autoras para no chocar con el límite de publicaciones por hora
    for (const alias of ["AutoraUno", "AutoraDos"]) {
      const a = await agenteConCuenta(e, alias);
      for (let i = 0; i < 6; i++) ids.push(await publicarHistoria(a, foroId, `Historia ${alias} número ${i}`));
    }
    const troll = await agenteConCuenta(e, "Sombra01");
    for (let i = 0; i < 10; i++) await troll.post(`/api/publicaciones/${ids[i]}/reportes`).send({ motivo: "spam" }).expect(201);
    expect((await troll.post(`/api/publicaciones/${ids[10]}/reportes`).send({ motivo: "spam" })).status).toBe(429);
  });
});

describe("Preferencia de interacción del autor (RF-11, RN-09, recuperado en J7)", () => {
  it("G-22: con «solo quiero que me lean» nadie responde ni reacciona, pero sí puede reportar", async () => {
    const e = await crearEntorno();
    const autora = await agenteConCuenta(e);
    const foroId = e.idForo("nunca-he-contado");
    const pub = await autora.post("/api/publicaciones").send({ foroId, texto: "Esto nunca se lo he dicho a nadie", preferencia: "solo_lectura" });
    expect(pub.body.historia.preferencia).toBe("solo_lectura");
    const id = pub.body.historia.id;
    const lectora = await agenteConCuenta(e, "LagoTranquilo88");
    const foro = await lectora.get("/api/foros/nunca-he-contado");
    expect(foro.body.historias[0]).toMatchObject({ preferencia: "solo_lectura", puedeResponder: false, puedeReaccionar: false });
    expect((await lectora.post("/api/publicaciones").send({ foroId, padreId: id, texto: "Gracias por contarlo" })).status).toBe(403);
    expect((await lectora.put(`/api/publicaciones/${id}/reacciones/te_apoyo`)).status).toBe(403);
    expect((await lectora.post(`/api/publicaciones/${id}/reportes`).send({ motivo: "otro" })).status).toBe(201);
  });

  it("«solo gestos de apoyo» permite reaccionar pero no responder, y el autor puede cambiarla después", async () => {
    const e = await crearEntorno();
    const autora = await agenteConCuenta(e);
    const foroId = e.idForo("soledad");
    const id = (await autora.post("/api/publicaciones").send({ foroId, texto: "Hoy me sentí muy sola", preferencia: "solo_reacciones" })).body.historia.id;
    const lectora = await agenteConCuenta(e, "LagoTranquilo88");
    expect((await lectora.put(`/api/publicaciones/${id}/reacciones/te_apoyo`)).status).toBe(200);
    expect((await lectora.post("/api/publicaciones").send({ foroId, padreId: id, texto: "Te acompaño" })).status).toBe(403);
    // Solo la autora cambia la preferencia
    expect((await lectora.patch(`/api/publicaciones/${id}/preferencia`).send({ preferencia: "todo" })).status).toBe(404);
    expect((await autora.patch(`/api/publicaciones/${id}/preferencia`).send({ preferencia: "todo" })).status).toBe(200);
    expect((await lectora.post("/api/publicaciones").send({ foroId, padreId: id, texto: "Te acompaño" })).status).toBe(201);
  });
});
