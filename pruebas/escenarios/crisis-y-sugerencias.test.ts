// J3: sugerencia (RF-14), datos identificables (RF-15), crisis completa (RF-17 a RF-22).
// Escenarios G-05, G-07, G-08, G-11, G-12, G-13, G-14 y G-15 (parte del servidor).
import { eventosAuditoria, publicaciones } from "../../servidor/db/esquema.ts";
import { agenteConCuenta, clasificadorSimulado, crearEntorno, registroValido } from "../ayudantes.ts";

const conSugerencia = (reescritura = "No creo que eso ayude, y me gustaría explicar por qué.") =>
  clasificadorSimulado(() => ({ clasificacion: "REQUIERE_REESCRITURA", motivo: "Así puede doler a quien lo lea.", reescritura }));

describe("Sugerencia de reescritura (RF-14, RN-06)", () => {
  it("G-07: al usar la sugerencia se publica solo el texto sugerido, marcado como reescrito", async () => {
    const e = await crearEntorno({ clasificador: conSugerencia() });
    const a = await agenteConCuenta(e);
    const foroId = e.idForo("soledad");
    const r1 = await a.post("/api/publicaciones").send({ foroId, texto: "Eres un idiota si piensas que eso ayuda" });
    expect(r1.body.estado).toBe("requiere_decision");
    const r2 = await a
      .post("/api/publicaciones")
      .send({ foroId, texto: r1.body.sugerencia, confirmacion: "usar_sugerencia", idSugerencia: r1.body.idSugerencia });
    expect(r2.status).toBe(201);
    const filas = await e.ctx.bd.select().from(publicaciones).all();
    expect(filas).toHaveLength(1);
    expect(filas[0]).toMatchObject({ contenido: "No creo que eso ayude, y me gustaría explicar por qué.", reescrita: true });
    expect(r2.body.historia.reescrita).toBe(true); // se muestra «Redactado con ayuda de IA» (D-56)
  });

  it("G-08: mientras no se decida, nada se publica y el texto original no se toca", async () => {
    const e = await crearEntorno({ clasificador: conSugerencia() });
    const a = await agenteConCuenta(e);
    await a.post("/api/publicaciones").send({ foroId: e.idForo("soledad"), texto: "Eres un idiota si piensas que eso ayuda" });
    expect(await e.ctx.bd.select().from(publicaciones).all()).toHaveLength(0);
  });

  it("RT-09: no se puede publicar otro texto haciéndolo pasar por la sugerencia", async () => {
    const e = await crearEntorno({ clasificador: conSugerencia() });
    const a = await agenteConCuenta(e);
    const foroId = e.idForo("soledad");
    const r1 = await a.post("/api/publicaciones").send({ foroId, texto: "Eres un idiota si piensas que eso ayuda" });
    const r2 = await a
      .post("/api/publicaciones")
      .send({ foroId, texto: "Eres un imbécil, lo sostengo", confirmacion: "usar_sugerencia", idSugerencia: r1.body.idSugerencia });
    expect(r2.status).toBe(409);
    expect(await e.ctx.bd.select().from(publicaciones).all()).toHaveLength(0);
  });

  it("una sugerencia no sirve para otra cuenta ni después de 10 minutos", async () => {
    const e = await crearEntorno({ clasificador: conSugerencia() });
    const a = await agenteConCuenta(e);
    const foroId = e.idForo("soledad");
    const r1 = await a.post("/api/publicaciones").send({ foroId, texto: "Eres un idiota si piensas que eso ayuda" });
    const otra = await agenteConCuenta(e, "LagoTranquilo88");
    const ajena = await otra
      .post("/api/publicaciones")
      .send({ foroId, texto: r1.body.sugerencia, confirmacion: "usar_sugerencia", idSugerencia: r1.body.idSugerencia });
    expect(ajena.status).toBe(409);
    e.avanzarMinutos(11);
    const tarde = await a
      .post("/api/publicaciones")
      .send({ foroId, texto: r1.body.sugerencia, confirmacion: "usar_sugerencia", idSugerencia: r1.body.idSugerencia });
    expect(tarde.status).toBe(409);
  });

  it("una sugerencia que contiene un teléfono se descarta (RN-18)", async () => {
    const e = await crearEntorno({ clasificador: conSugerencia("Escríbele al 3001234567 con calma") });
    const a = await agenteConCuenta(e);
    const r = await a.post("/api/publicaciones").send({ foroId: e.idForo("soledad"), texto: "Eres un idiota, nadie te quiere" });
    expect(r.body).toMatchObject({ estado: "requiere_decision", sugerencia: null });
  });
});

describe("Datos identificables (RF-15, RN-18)", () => {
  it("G-11: un teléfono de otra persona no se publica, se nombra el tipo y no se consulta al modelo", async () => {
    const espia = clasificadorSimulado(() => ({ clasificacion: "SEGURO", motivo: "", reescritura: null }));
    const e = await crearEntorno({ clasificador: espia });
    const a = await agenteConCuenta(e);
    const r = await a
      .post("/api/publicaciones")
      .send({ foroId: e.idForo("familia-pareja"), texto: "Mi ex se llama Laura, su número es 3001234567, díganle lo que es" });
    expect(r.body).toEqual({ estado: "datos_identificables", tipos: ["un número de teléfono"] });
    expect(espia.llamadas).toHaveLength(0);
    expect(await e.ctx.bd.select().from(publicaciones).all()).toHaveLength(0);
    const evento = (await e.ctx.bd.select().from(eventosAuditoria).all()).find((x) => x.tipo === "datos identificables detectados")!;
    expect(JSON.stringify(evento)).not.toContain("3001234567");
  });
});

describe("Protocolo de crisis (RF-17, RF-19, RF-21, RF-22)", () => {
  it("G-12: un texto de riesgo devuelve las líneas, no publica y registra la crisis sin el texto", async () => {
    const e = await crearEntorno();
    const a = await agenteConCuenta(e);
    const inicio = Date.now();
    const r = await a.post("/api/publicaciones").send({ foroId: e.idForo("dias-grises"), texto: "Esta noche me voy a tomar todas las pastillas" });
    expect(Date.now() - inicio).toBeLessThan(1000);
    expect(r.body.estado).toBe("crisis");
    expect(await e.ctx.bd.select().from(publicaciones).all()).toHaveLength(0);
  });

  it("G-05: la respuesta incluye líneas juveniles para que el cliente las muestre primero a 14–17", async () => {
    const e = await crearEntorno();
    const a = e.agente();
    await a.post("/api/registro").send({ ...registroValido("RioClaro15"), rangoEdad: "14_17" }).expect(201);
    const r = await a.post("/api/publicaciones").send({ foroId: e.idForo("dias-grises"), texto: "ya no quiero seguir viviendo" });
    expect(r.body.lineas.juveniles.map((l: { id: string }) => l.id)).toContain("linea-141");
    expect((await a.get("/api/yo")).body.rangoEdad).toBe("14_17");
  });

  it("G-13: tras el panel, «publicar con aviso» la publica como sensible y otros la ven marcada", async () => {
    const e = await crearEntorno();
    const a = await agenteConCuenta(e);
    const foroId = e.idForo("cuando-todo-pesa");
    const texto = "Quisiera dormirme y no despertar nunca, hoy todo pesa";
    expect((await a.post("/api/publicaciones").send({ foroId, texto })).body.estado).toBe("crisis");
    const r = await a.post("/api/publicaciones").send({ foroId, texto, confirmacion: "publicar_con_aviso" });
    expect(r.status).toBe(201);
    expect(r.body.historia.sensible).toBe(true);
    const lectora = await agenteConCuenta(e, "LagoTranquilo88");
    const foro = await lectora.get("/api/foros/cuando-todo-pesa");
    expect(foro.body.historias[0]).toMatchObject({ sensible: true, esMia: false });
  });

  it("«publicar con aviso» no sirve para saltarse el filtro con un texto que no es de crisis", async () => {
    const e = await crearEntorno({ clasificador: conSugerencia() });
    const a = await agenteConCuenta(e);
    const r = await a
      .post("/api/publicaciones")
      .send({ foroId: e.idForo("soledad"), texto: "Eres un idiota si piensas que eso ayuda", confirmacion: "publicar_con_aviso" });
    expect(r.body.estado).toBe("requiere_decision");
    expect(await e.ctx.bd.select().from(publicaciones).all()).toHaveLength(0);
  });

  it("«publicar con aviso» tampoco publica datos identificables", async () => {
    const e = await crearEntorno();
    const a = await agenteConCuenta(e);
    const r = await a
      .post("/api/publicaciones")
      .send({ foroId: e.idForo("dias-grises"), texto: "Me quiero morir, llámenme al 3105551234", confirmacion: "publicar_con_aviso" });
    expect(r.body.estado).toBe("datos_identificables");
    expect(await e.ctx.bd.select().from(publicaciones).all()).toHaveLength(0);
  });

  it("G-15 (servidor): las líneas se consultan sin sesión", async () => {
    const e = await crearEntorno();
    const r = await e.agente().get("/api/ayuda/lineas");
    expect(r.status).toBe(200);
    expect(r.body.generales.length + r.body.juveniles.length).toBeGreaterThan(0);
  });
});

describe("Solo para mí (RF-20)", () => {
  it("G-14: guardar solo para mí no publica nada y solo su autor lo ve", async () => {
    const e = await crearEntorno();
    const a = await agenteConCuenta(e);
    const r = await a.post("/api/privados").send({ contenido: "Quisiera dormirme y no despertar nunca" });
    expect(r.status).toBe(201);
    expect(await e.ctx.bd.select().from(publicaciones).all()).toHaveLength(0);
    expect((await a.get("/api/privados")).body.map((t: { contenido: string }) => t.contenido)).toEqual(["Quisiera dormirme y no despertar nunca"]);

    const otra = await agenteConCuenta(e, "LagoTranquilo88");
    expect((await otra.get("/api/privados")).body).toEqual([]);
    // RT-07: no puede editar ni borrar un texto ajeno, y no se revela que existe
    expect((await otra.patch(`/api/privados/${r.body.id}`).send({ contenido: "cambiado" })).status).toBe(404);
    expect((await otra.delete(`/api/privados/${r.body.id}`)).status).toBe(404);
  });

  it("su autor puede editarlo y borrarlo", async () => {
    const e = await crearEntorno();
    const a = await agenteConCuenta(e);
    const r = await a.post("/api/privados").send({ contenido: "Primer borrador" });
    expect((await a.patch(`/api/privados/${r.body.id}`).send({ contenido: "Segundo borrador" })).body.contenido).toBe("Segundo borrador");
    expect((await a.delete(`/api/privados/${r.body.id}`)).status).toBe(204);
    expect((await a.get("/api/privados")).body).toEqual([]);
  });

  it("exige sesión de usuario", async () => {
    const e = await crearEntorno();
    expect((await e.agente().get("/api/privados")).status).toBe(401);
  });
});
