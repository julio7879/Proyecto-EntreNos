// Correcciones de las revisiones de código, seguridad y seguridad emocional posteriores a J17.
import sharp from "sharp";
import { cartasDesconocido, cartasFuturo, gratitudes } from "../../servidor/db/esquema.ts";
import { agenteAdmin, agenteConCuenta, crearEntorno, registroValido } from "../ayudantes.ts";

type Entorno = ReturnType<typeof crearEntorno>;

const carta = "Hola. No sé quién eres, pero quería decirte que lo estás haciendo mejor de lo que crees. Un abrazo.";

async function psicologaVerificada(e: Entorno, alias = "DraMarta") {
  const psi = e.agente();
  await psi
    .post("/api/psicologos/solicitud")
    .send({ alias, contrasena: "una-clave-larga", nombre: "Marta Ruiz", tarjetaProfesional: `TP-${alias}`, ciudad: "Bogotá", especialidad: "Duelo", contacto: "consultorio@ejemplo.invalid", aceptaciones: { normas: true, noClinico: true } })
    .expect(201);
  const admin = await agenteAdmin(e, `Admin${alias}`);
  const id = (await admin.get("/api/admin/solicitudes")).body.find((s: { alias: string }) => s.alias === alias).usuarioId as string;
  await admin.post(`/api/admin/solicitudes/${id}/aprobar`).send({ motivo: "Tarjeta validada" }).expect(200);
  return { psi, admin, id };
}

describe("Cartas: psicólogo rechazado después de verificado", () => {
  it("sus cartas pendientes ya no llegan a un menor ni muestran la etiqueta de psicólogo verificado", async () => {
    const e = crearEntorno();
    const { psi, admin, id } = await psicologaVerificada(e);
    await psi.post("/api/cartas").send({ texto: carta }).expect(201);
    await psi.post("/api/cartas").send({ texto: `${carta} Otra.` }).expect(201);
    const luna = e.agente();
    await luna.post("/api/registro").send({ ...registroValido("LunaTranquila15"), rangoEdad: "14_17" }).expect(201);
    const recibida = (await luna.post("/api/cartas/recibir")).body.carta;
    expect(recibida.esDePsicologo).toBe(true);

    await admin.post(`/api/admin/solicitudes/${id}/rechazar`).send({ motivo: "Tarjeta no válida tras revisión" }).expect(200);
    // La ya entregada deja de decir «psicólogo verificado».
    expect((await luna.get("/api/cartas/recibidas")).body[0].esDePsicologo).toBe(false);
    // La pendiente no se reparte a nadie.
    e.avanzarMinutos(24 * 60);
    const sol = e.agente();
    await sol.post("/api/registro").send({ ...registroValido("SolSereno16"), rangoEdad: "14_17" }).expect(201);
    expect((await sol.post("/api/cartas/recibir")).body.carta).toBeNull();
    const adulta = await agenteConCuenta(e);
    expect((await adulta.post("/api/cartas/recibir")).body.carta).toBeNull();
  });
});

describe("Cartas: invitaciones a contacto de la revisión de seguridad", () => {
  it("«Mándame DM a juanito_23» y las letras de otro alfabeto no llegan a nadie", async () => {
    const e = crearEntorno();
    const troll = await agenteConCuenta(e, "TrollPrueba01");
    for (const texto of ["Mándame DM a juanito_23 y hablamos más tranquilos", "Búscame en la app del fantasmita amarillo", "Hola, búscame en іnstаgrаm cuando puedas"]) {
      expect((await troll.post("/api/cartas").send({ texto })).body.estado, texto).toBe("contacto_privado");
    }
    expect(e.ctx.bd.select().from(cartasDesconocido).all()).toHaveLength(0);
  });
});

describe("Topes con peticiones simultáneas", () => {
  it("12 cartas a la vez: solo se guardan 3", async () => {
    const e = crearEntorno();
    const brisa = await agenteConCuenta(e);
    const r = await Promise.all(Array.from({ length: 12 }, (_, i) => brisa.post("/api/cartas").send({ texto: `${carta} Número ${i}.` })));
    expect(r.filter((x) => x.status === 201)).toHaveLength(3);
    expect(e.ctx.bd.select().from(cartasDesconocido).all()).toHaveLength(3);
  });

  it("frasco y cartas al futuro tampoco pasan su tope", async () => {
    const e = crearEntorno();
    const brisa = await agenteConCuenta(e);
    await Promise.all(Array.from({ length: 8 }, (_, i) => brisa.post("/api/frasco").send({ texto: `Algo bueno número ${i}` })));
    expect(e.ctx.bd.select().from(gratitudes).all()).toHaveLength(3);
    await Promise.all(Array.from({ length: 9 }, (_, i) => brisa.post("/api/cartas-futuro").send({ texto: `Querida yo del futuro, número ${i}.`, meses: 1 })));
    expect(e.ctx.bd.select().from(cartasFuturo).all()).toHaveLength(5);
  });
});

describe("Mi diario", () => {
  it("el check-in del inicio no borra la nota escrita en «Mi diario»; la nota vacía sí la borra", async () => {
    const e = crearEntorno();
    const brisa = await agenteConCuenta(e);
    await brisa.put("/api/diario/hoy").send({ animo: "mal", nota: "Hoy me costó mucho levantarme." }).expect(200);
    const r = await brisa.put("/api/diario/hoy").send({ animo: "cansado" }).expect(200);
    expect(r.body.registro).toEqual({ dia: "2026-12-10", animo: "cansado", nota: "Hoy me costó mucho levantarme." });
    const borrada = await brisa.put("/api/diario/hoy").send({ animo: "cansado", nota: "" }).expect(200);
    expect(borrada.body.registro.nota).toBeNull();
  });

  it("con el cupo de análisis agotado, una nota en crisis se guarda y abre la ayuda", async () => {
    const e = crearEntorno();
    const brisa = await agenteConCuenta(e);
    for (let i = 0; i < e.ctx.parametros.limites.analisisPorHora; i++) await brisa.put("/api/diario/hoy").send({ animo: "mal", nota: `Nota número ${i}` }).expect(200);
    const r = await brisa.put("/api/diario/hoy").send({ animo: "muy_mal", nota: "Ya no quiero vivir" }).expect(200);
    expect(r.body.estado).toBe("crisis");
    expect(r.body.registro.nota).toBe("Ya no quiero vivir");
    // En una carta, sin cupo y en crisis, se abre la ayuda en lugar de un 429.
    const carta = await brisa.post("/api/cartas").send({ texto: "Ya no quiero vivir, nadie me va a extrañar" });
    expect(carta.body.estado).toBe("crisis");
    expect((await brisa.post("/api/cartas").send({ texto: "Una carta amable para alguien que la necesite." })).status).toBe(429);
  });

  it("la racha de días difíciles cruza el cambio de mes", async () => {
    const e = crearEntorno({ inicio: new Date("2026-11-29T20:00:00.000Z") });
    await agenteConCuenta(e);
    for (let d = 0; d < 3; d++) {
      const a = e.agente();
      await a.post("/api/sesion").send({ alias: "BrisaSerena42", contrasena: "una-clave-larga" }).expect(200);
      await a.put("/api/diario/hoy").send({ animo: "mal" }).expect(200);
      if (d === 2) {
        const mes = (await a.get("/api/diario")).body;
        expect(mes.mes).toBe("2026-12");
        expect(mes.registros).toHaveLength(1);
        expect(mes.recientes.map((r: { dia: string }) => r.dia)).toEqual(["2026-11-29", "2026-11-30", "2026-12-01"]);
      }
      e.avanzarMinutos(24 * 60);
    }
  });
});

describe("Cartas: cuenta eliminada", () => {
  it("si quien recibió la carta elimina su cuenta, la carta no vuelve al reparto", async () => {
    const e = crearEntorno();
    const autora = await agenteConCuenta(e, "AutoraUno11");
    await autora.post("/api/cartas").send({ texto: carta }).expect(201);
    const lectora = await agenteConCuenta(e, "LectoraUno11");
    const id = (await lectora.post("/api/cartas/recibir")).body.carta.id;
    await lectora.put(`/api/cartas/${id}/gesto`).expect(200);
    await lectora.delete("/api/cuenta").send({ contrasena: "una-clave-larga", confirmo: true }).expect(204);
    const otra = await agenteConCuenta(e, "OtraLectora22");
    expect((await otra.post("/api/cartas/recibir")).body.carta).toBeNull();
  });
});

describe("Imágenes muy grandes", () => {
  it("una imagen liviana pero de muchos megapíxeles se rechaza antes de abrirse", async () => {
    const e = crearEntorno();
    const { psi } = await psicologaVerificada(e);
    const png = await sharp({ create: { width: 7000, height: 4000, channels: 3, background: "#FFC8A8" } }).png().toBuffer();
    expect(png.length).toBeLessThan(2 * 1024 * 1024);
    const r = await psi.put("/api/yo/foto").set("Content-Type", "image/png").send(png);
    expect(r.status).toBe(413);
    expect(r.body.error.codigo).toBe("IMAGEN_MUY_GRANDE");
  });

  it("una imagen oculta deja de estar en caché pronto", async () => {
    const e = crearEntorno();
    const { psi } = await psicologaVerificada(e);
    const png = await sharp({ create: { width: 300, height: 300, channels: 3, background: "#FFC8A8" } }).png().toBuffer();
    const url = (await psi.put("/api/yo/foto").set("Content-Type", "image/png").send(png)).body.url as string;
    const r = await psi.get(url);
    expect(r.headers["cache-control"]).toBe("public, max-age=300, must-revalidate");
  });
});
