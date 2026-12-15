// D-80 (RF-54, RF-55, RF-38; G-37, G-38, G-41): «Mi diario», Carta a mi yo del futuro y eliminar la cuenta.
import { cartasFuturo, diario, gotas, gratitudes, imagenes, notificaciones } from "../../servidor/db/esquema.ts";
import { fechaDeEntrega } from "../../servidor/modulos/diario/rutas.ts";
import { agenteAdmin, agenteConCuenta, crearEntorno } from "../ayudantes.ts";

type Entorno = Awaited<ReturnType<typeof crearEntorno>>;

async function reentrar(e: Entorno, alias = "BrisaSerena42") {
  const a = e.agente();
  await a.post("/api/sesion").send({ alias, contrasena: "una-clave-larga" }).expect(200);
  return a;
}

describe("Mi diario (RF-54)", () => {
  it("G-37: un solo registro por día; el segundo lo corrige", async () => {
    const e = await crearEntorno(); // 10 de diciembre, 10:00 a. m. en Colombia
    const brisa = await agenteConCuenta(e);
    await brisa.put("/api/diario/hoy").send({ animo: "cansado" }).expect(200);
    const r = await brisa.put("/api/diario/hoy").send({ animo: "bien", nota: "Dormí mejor." });
    expect(r.body).toEqual({ estado: "guardado", registro: { dia: "2026-12-10", animo: "bien", nota: "Dormí mejor." } });
    const mes = (await brisa.get("/api/diario")).body;
    expect(mes).toEqual({
      mes: "2026-12",
      hoy: "2026-12-10",
      registros: [{ dia: "2026-12-10", animo: "bien", nota: "Dormí mejor." }],
      recientes: [{ dia: "2026-12-10", animo: "bien" }],
    });
    expect(await e.ctx.bd.select().from(diario).all()).toHaveLength(1);
  });

  it("el día siguiente es un registro nuevo; se consulta por mes y solo lo ve su dueño", async () => {
    const e = await crearEntorno({ inicio: new Date("2026-11-30T20:00:00.000Z") });
    await agenteConCuenta(e);
    await (await reentrar(e)).put("/api/diario/hoy").send({ animo: "mal" }).expect(200);
    e.avanzarMinutos(24 * 60);
    const brisa = await reentrar(e);
    await brisa.put("/api/diario/hoy").send({ animo: "mas_o_menos" }).expect(200);
    expect((await brisa.get("/api/diario")).body.registros.map((r: { dia: string }) => r.dia)).toEqual(["2026-12-01"]);
    expect((await brisa.get("/api/diario?mes=2026-11")).body.registros).toEqual([{ dia: "2026-11-30", animo: "mal", nota: null }]);

    const lago = await agenteConCuenta(e, "LagoTranquilo88");
    expect((await lago.get("/api/diario?mes=2026-11")).body.registros).toEqual([]);
  });

  it("una nota con señales de crisis o «Muy mal» piden abrir la ayuda; se guarda igual, solo para su dueño", async () => {
    const e = await crearEntorno();
    const brisa = await agenteConCuenta(e);
    const r = await brisa.put("/api/diario/hoy").send({ animo: "mal", nota: "ya no quiero vivir así" });
    expect(r.body.estado).toBe("crisis");
    expect((await brisa.put("/api/diario/hoy").send({ animo: "muy_mal" })).body.estado).toBe("crisis");
    expect(await e.ctx.bd.select().from(diario).all()).toHaveLength(1);
    const admin = await agenteAdmin(e);
    const auditoria = (await admin.get("/api/admin/auditoria")).body.eventos;
    expect(auditoria.some((a: { tipo: string; objetoTipo: string }) => a.tipo === "crisis detectada" && a.objetoTipo === "diario")).toBe(true);
    expect(JSON.stringify(auditoria)).not.toContain("vivir");
  });

  it("el registro del día suma la gota del check-in una sola vez", async () => {
    const e = await crearEntorno();
    const brisa = await agenteConCuenta(e);
    await brisa.put("/api/diario/hoy").send({ animo: "bien" });
    await brisa.put("/api/diario/hoy").send({ animo: "cansado" });
    await brisa.post("/api/jardin/gotas").send({ origen: "checkin" });
    expect((await brisa.get("/api/jardin")).body.miAporte).toBe(1);
  });

  it("rechaza ánimos que no existen y notas demasiado largas", async () => {
    const e = await crearEntorno();
    const brisa = await agenteConCuenta(e);
    expect((await brisa.put("/api/diario/hoy").send({ animo: "feliz" })).status).toBe(422);
    expect((await brisa.put("/api/diario/hoy").send({ animo: "bien", nota: "a".repeat(501) })).status).toBe(422);
  });
});

describe("Carta a mi yo del futuro (RF-55)", () => {
  it("calcula la fecha de entrega en meses de calendario, a medianoche de Colombia", () => {
    expect(fechaDeEntrega("2026-12-14", 1)).toBe("2027-01-14T05:00:00.000Z");
    expect(fechaDeEntrega("2026-12-14", 6)).toBe("2027-06-14T05:00:00.000Z");
    expect(fechaDeEntrega("2027-01-31", 1)).toBe("2027-02-28T05:00:00.000Z");
  });

  it("G-38: la carta llega el día exacto, el aviso no copia el texto y antes de llegar no se puede leer", async () => {
    const e = await crearEntorno({ inicio: new Date("2026-12-14T15:00:00.000Z") });
    const brisa = await agenteConCuenta(e);
    const r = await brisa.post("/api/cartas-futuro").send({ texto: "Ojalá sigas saliendo a caminar. Estoy orgullosa de ti.", meses: 1 });
    expect(r.status).toBe(201);
    expect(r.body).toMatchObject({ estado: "guardada", carta: { escritaEl: "2026-12-14", entregarEl: "2027-01-14", entregada: false } });
    const id = r.body.carta.id;
    expect((await brisa.get(`/api/cartas-futuro/${id}`)).status).toBe(404);
    expect(JSON.stringify((await brisa.get("/api/cartas-futuro")).body)).not.toContain("caminar");

    // 13 de enero, 11:00 p. m. en Colombia: todavía no.
    e.avanzarMinutos(Math.round((Date.parse("2027-01-14T04:00:00.000Z") - Date.parse("2026-12-14T15:00:00.000Z")) / 60000));
    let ella = await reentrar(e);
    expect((await ella.get("/api/notificaciones")).body.lista).toEqual([]);

    e.avanzarMinutos(61); // ya es 14 de enero en Colombia
    ella = await reentrar(e);
    const avisos = (await ella.get("/api/notificaciones")).body.lista;
    expect(avisos).toHaveLength(1);
    expect(avisos[0]).toMatchObject({ tipo: "carta_futuro", texto: "Llegó tu carta del 14 de diciembre.", enlace: `/diario/cartas/${id}` });
    expect(JSON.stringify(avisos)).not.toContain("caminar");
    // Consultar otra vez no duplica el aviso.
    expect((await ella.get("/api/notificaciones")).body.lista).toHaveLength(1);

    const carta = (await ella.get(`/api/cartas-futuro/${id}`)).body;
    expect(carta).toMatchObject({ contenido: "Ojalá sigas saliendo a caminar. Estoy orgullosa de ti.", entregada: true, sensible: false });
    const lago = await agenteConCuenta(e, "LagoTranquilo88");
    expect((await lago.get(`/api/cartas-futuro/${id}`)).status).toBe(404);
  });

  it("una carta escrita en crisis pide abrir la ayuda y queda marcada para recibirla con cuidado", async () => {
    const e = await crearEntorno();
    const brisa = await agenteConCuenta(e);
    const r = await brisa.post("/api/cartas-futuro").send({ texto: "no sé si voy a seguir aquí, quiero desaparecer", meses: 3 });
    expect(r.body.estado).toBe("crisis");
    expect((await e.ctx.bd.select().from(cartasFuturo).all())[0]!.sensible).toBe(true);
  });

  it("como máximo 5 cartas esperando; solo se escriben a 1, 3 o 6 meses", async () => {
    const e = await crearEntorno();
    const brisa = await agenteConCuenta(e);
    for (let i = 0; i < 5; i++) await brisa.post("/api/cartas-futuro").send({ texto: `Carta número ${i} para mí.`, meses: 1 }).expect(201);
    const sexta = await brisa.post("/api/cartas-futuro").send({ texto: "Una carta más para mí.", meses: 1 });
    expect(sexta.status).toBe(422);
    expect(sexta.body.error.codigo).toBe("MUCHAS_CARTAS");
    expect((await brisa.post("/api/cartas-futuro").send({ texto: "Carta a dos meses.", meses: 2 })).status).toBe(422);
  });
});

describe("Eliminar mi cuenta (RF-38) con todo lo de la fase 2", () => {
  it("G-41: no queda nada suyo de diario, frasco, cartas, gotas, avisos ni imágenes", async () => {
    const e = await crearEntorno();
    const brisa = await agenteConCuenta(e);
    await brisa.put("/api/diario/hoy").send({ animo: "bien", nota: "Un buen día." }).expect(200);
    await brisa.post("/api/frasco").send({ texto: "El café de la mañana" }).expect(201);
    await brisa.post("/api/cartas-futuro").send({ texto: "Hola, yo del futuro.", meses: 1 }).expect(201);
    await brisa.post("/api/jardin/gotas").send({ origen: "ejercicio", juego: "respira" });
    await brisa.put("/api/yo/ranking").send({ visible: true });
    await brisa.delete("/api/cuenta").send({ contrasena: "una-clave-larga", confirmo: true }).expect(204);
    for (const tabla of [diario, gratitudes, cartasFuturo, gotas, notificaciones, imagenes]) {
      expect(await e.ctx.bd.select().from(tabla).all()).toHaveLength(0);
    }
  });
});
