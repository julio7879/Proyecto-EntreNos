// D-77, D-79, RN-22 (RF-51 a RF-53; G-34 a G-36): Frasco de gratitud, gotas, jardín y rankings.
import { eq } from "drizzle-orm";
import { gotas, gratitudes } from "../../servidor/db/esquema.ts";
import { agenteAdmin, agenteConCuenta, clasificadorSimulado, crearEntorno } from "../ayudantes.ts";

type Entorno = Awaited<ReturnType<typeof crearEntorno>>;
type Agente = Awaited<ReturnType<typeof agenteConCuenta>>;

const texto = "Hoy logré salir a caminar diez minutos después de varios días.";

async function historias(e: Entorno, autor: Agente, n: number, foro = "pequenos-logros") {
  const ids: string[] = [];
  for (let i = 0; i < n; i++) {
    const r = await autor.post("/api/publicaciones").send({ foroId: e.idForo(foro), texto: `${texto} (${i})` });
    ids.push(r.body.historia.id);
  }
  return ids;
}

/** Tras adelantar el reloj la sesión vence (30 min); se vuelve a entrar. */
async function reentrar(e: Entorno, alias: string) {
  const a = e.agente();
  await a.post("/api/sesion").send({ alias, contrasena: "una-clave-larga" }).expect(200);
  return a;
}

const gotasDe = async (a: Agente) => (await a.get("/api/jardin")).body as { total: number; miAporte: number; misGotasHoy: number; etapa: number; mes: string };

describe("Frasco de gratitud (RF-51)", () => {
  it("guarda hasta tres cosas buenas al día, solo para su dueño", async () => {
    const e = await crearEntorno();
    const brisa = await agenteConCuenta(e);
    for (const t of ["El café de la mañana", "Mi hermana me llamó", "Terminé el libro"]) {
      const r = await brisa.post("/api/frasco").send({ texto: t });
      expect(r.status).toBe(201);
      expect(r.body.estado).toBe("guardada");
    }
    const cuarta = await brisa.post("/api/frasco").send({ texto: "Una más" });
    expect(cuarta.status).toBe(422);
    expect(cuarta.body.error.codigo).toBe("FRASCO_LLENO");
    expect((await brisa.get("/api/frasco")).body).toMatchObject({ quedanHoy: 0 });
    expect((await brisa.get("/api/frasco")).body.hoy).toHaveLength(3);

    const lago = await agenteConCuenta(e, "LagoTranquilo88");
    expect((await lago.get("/api/frasco")).body.hoy).toHaveLength(0);
    const id = (await brisa.get("/api/frasco")).body.hoy[0].id;
    expect((await lago.delete(`/api/frasco/${id}`)).status).toBe(404);

    // Al día siguiente hay espacio otra vez y lo de ayer pasa a «anteriores».
    e.avanzarMinutos(24 * 60);
    const r = await (await reentrar(e, "BrisaSerena42")).get("/api/frasco");
    expect(r.body).toMatchObject({ quedanHoy: 3 });
    expect(r.body.anteriores).toHaveLength(3);
  });

  it("G-34: ante una crisis, la respuesta pide mostrar la ayuda primero y el texto queda solo para su dueño", async () => {
    const e = await crearEntorno({ clasificador: clasificadorSimulado(() => ({ clasificacion: "SEGURO", motivo: "", reescritura: null })) });
    const brisa = await agenteConCuenta(e);
    // Las reglas locales detectan la crisis aunque el clasificador principal diga «seguro» (RN-07).
    const r = await brisa.post("/api/frasco").send({ texto: "no tengo nada que agradecer, quiero desaparecer" });
    expect(r.status).toBe(201);
    expect(r.body.estado).toBe("crisis");
    const guardadas = await e.ctx.bd.select().from(gratitudes).all();
    expect(guardadas).toHaveLength(1);
    // Se audita sin guardar el texto (RN-15).
    const admin = await agenteAdmin(e);
    const auditoria = (await admin.get("/api/admin/auditoria")).body.eventos;
    const crisis = auditoria.find((a: { tipo: string; objetoTipo: string }) => a.tipo === "crisis detectada" && a.objetoTipo === "frasco");
    expect(crisis).toBeDefined();
    expect(JSON.stringify(auditoria)).not.toContain("desaparecer");
  });
});

describe("Gotas y jardín (RF-52, RN-22)", () => {
  it("un gesto de apoyo suma una gota por publicación; quitar el último gesto la resta; lo propio no suma", async () => {
    const e = await crearEntorno();
    const autora = await agenteConCuenta(e);
    const [h] = await historias(e, autora, 1);
    const lago = await agenteConCuenta(e, "LagoTranquilo88");

    await lago.put(`/api/publicaciones/${h}/reacciones/te_apoyo`).expect(200);
    await lago.put(`/api/publicaciones/${h}/reacciones/gracias`).expect(200);
    expect((await gotasDe(lago)).miAporte).toBe(1);
    await lago.delete(`/api/publicaciones/${h}/reacciones/te_apoyo`).expect(200);
    expect((await gotasDe(lago)).miAporte).toBe(1);
    await lago.delete(`/api/publicaciones/${h}/reacciones/gracias`).expect(200);
    expect((await gotasDe(lago)).miAporte).toBe(0);

    await autora.put(`/api/publicaciones/${h}/reacciones/te_apoyo`).expect(200);
    expect((await gotasDe(autora)).miAporte).toBe(0);
  });

  it("G-35: con 10 gotas en el día, un gesto más se registra pero no suma", async () => {
    const e = await crearEntorno();
    // RN-16: 10 publicaciones por hora y cuenta; las historias se reparten entre dos autoras.
    const ids = [...(await historias(e, await agenteConCuenta(e), 6)), ...(await historias(e, await agenteConCuenta(e, "OtraAutora77"), 5))];
    const lago = await agenteConCuenta(e, "LagoTranquilo88");
    for (const id of ids.slice(0, 10)) await lago.put(`/api/publicaciones/${id}/reacciones/te_apoyo`).expect(200);
    expect((await gotasDe(lago)).misGotasHoy).toBe(10);

    const r = await lago.put(`/api/publicaciones/${ids[10]}/reacciones/te_apoyo`);
    expect(r.body.te_apoyo).toEqual({ total: 1, mia: true });
    expect((await gotasDe(lago)).misGotasHoy).toBe(10);
    expect((await lago.post("/api/jardin/gotas").send({ origen: "checkin" })).body).toEqual({ sumada: false, misGotasHoy: 10 });
  });

  it("cada juego y el check-in suman una sola vez al día; el admin no suma", async () => {
    const e = await crearEntorno();
    const brisa = await agenteConCuenta(e);
    expect((await brisa.post("/api/jardin/gotas").send({ origen: "ejercicio", juego: "respira" })).body.sumada).toBe(true);
    expect((await brisa.post("/api/jardin/gotas").send({ origen: "ejercicio", juego: "respira" })).body.sumada).toBe(false);
    expect((await brisa.post("/api/jardin/gotas").send({ origen: "ejercicio", juego: "memoria" })).body.sumada).toBe(true);
    expect((await brisa.post("/api/jardin/gotas").send({ origen: "checkin" })).body.sumada).toBe(true);
    expect((await brisa.post("/api/jardin/gotas").send({ origen: "checkin" })).body.sumada).toBe(false);
    expect((await brisa.post("/api/jardin/gotas").send({ origen: "gesto" })).status).toBe(422);
    expect((await brisa.post("/api/jardin/gotas").send({ origen: "ejercicio", juego: "otro" })).status).toBe(422);
    expect((await gotasDe(brisa)).miAporte).toBe(3);

    const admin = await agenteAdmin(e);
    expect((await admin.post("/api/jardin/gotas").send({ origen: "checkin" })).body.sumada).toBe(false);
  });

  it("el jardín es común, crece por etapas y se reinicia cada mes; nadie ve el aporte de otra cuenta", async () => {
    const e = await crearEntorno({ inicio: new Date("2026-12-31T20:00:00.000Z") }); // 31 de diciembre, 3:00 p. m. en Colombia
    const cuentas = [];
    for (let i = 0; i < 4; i++) cuentas.push(await agenteConCuenta(e, `Cuenta${i}Prueba`));
    for (const a of cuentas) for (const juego of ["respira", "5-4-3-2-1", "memoria"]) await a.post("/api/jardin/gotas").send({ origen: "ejercicio", juego });
    const j = await gotasDe(cuentas[0]!);
    expect(j).toMatchObject({ mes: "2026-12", total: 12, miAporte: 3, etapa: 1 });
    expect(JSON.stringify(j)).not.toContain("Cuenta1Prueba");

    e.avanzarMinutos(10 * 60); // 1:00 a. m. del 1 de enero en Colombia
    expect(await gotasDe(await reentrar(e, "Cuenta0Prueba"))).toMatchObject({ mes: "2027-01", total: 0, miAporte: 0, etapa: 0 });
  });
});

describe("Rankings del jardín (RF-53)", () => {
  it("G-36: solo aparece quien lo activa, sin cifras; el ranking de foros cuenta solo gestos", async () => {
    const e = await crearEntorno();
    const autora = await agenteConCuenta(e, "AutoraPrueba");
    const [enLogros] = await historias(e, autora, 1, "pequenos-logros");
    const [enAyudo] = await historias(e, autora, 1, "lo-que-me-ayudo");
    const brisa = await agenteConCuenta(e);
    const lago = await agenteConCuenta(e, "LagoTranquilo88");

    for (const juego of ["respira", "5-4-3-2-1", "memoria", "ponle-nombre"]) await brisa.post("/api/jardin/gotas").send({ origen: "ejercicio", juego });
    await lago.put(`/api/publicaciones/${enAyudo}/reacciones/te_apoyo`).expect(200);
    await brisa.put(`/api/publicaciones/${enAyudo}/reacciones/te_apoyo`).expect(200);
    await brisa.put(`/api/publicaciones/${enLogros}/reacciones/te_apoyo`).expect(200);

    let ranking = (await lago.get("/api/jardin/ranking")).body;
    expect(ranking.jardineros).toEqual([]);
    expect(ranking.foros.map((f: { slug: string }) => f.slug)).toEqual(["lo-que-me-ayudo", "pequenos-logros"]);
    expect(JSON.stringify(ranking)).not.toMatch(/"n"|\d+ gotas/);

    expect((await brisa.get("/api/jardin")).body.apareceEnRanking).toBe(false);
    await brisa.put("/api/yo/ranking").send({ visible: true }).expect(200);
    await lago.put("/api/yo/ranking").send({ visible: true }).expect(200);
    ranking = (await lago.get("/api/jardin/ranking")).body;
    expect(ranking.jardineros).toEqual(["BrisaSerena42", "LagoTranquilo88"]);

    // Se puede salir cuando se quiera.
    await brisa.put("/api/yo/ranking").send({ visible: false }).expect(200);
    expect((await lago.get("/api/jardin/ranking")).body.jardineros).toEqual(["LagoTranquilo88"]);
  });

  it("el ranking se reinicia el lunes y muestra como máximo 10 alias", async () => {
    const e = await crearEntorno({ inicio: new Date("2026-12-13T20:00:00.000Z") }); // domingo en Colombia
    for (let i = 0; i < 12; i++) {
      // RN-16: 5 registros por hora desde un mismo origen.
      if (i > 0 && i % 5 === 0) e.avanzarMinutos(61);
      const a = await agenteConCuenta(e, `Jardinera${String(i).padStart(2, "0")}`);
      await a.put("/api/yo/ranking").send({ visible: true });
      await a.post("/api/jardin/gotas").send({ origen: "checkin" });
    }
    const lago = await reentrar(e, "Jardinera11");
    const ranking = (await lago.get("/api/jardin/ranking")).body;
    expect(ranking.semanaDesde).toBe("2026-12-07");
    expect(ranking.jardineros).toHaveLength(10);

    e.avanzarMinutos(10 * 60); // lunes 14 en Colombia
    const nuevo = (await (await reentrar(e, "Jardinera11")).get("/api/jardin/ranking")).body;
    expect(nuevo).toMatchObject({ semanaDesde: "2026-12-14", jardineros: [] });
  });

  it("la cuenta de administración no entra al ranking", async () => {
    const e = await crearEntorno();
    const admin = await agenteAdmin(e);
    expect((await admin.put("/api/yo/ranking").send({ visible: true })).status).toBe(403);
  });
});

describe("Eliminar mi cuenta (RF-38) con jardín y frasco", () => {
  it("se borran sus gotas y su frasco", async () => {
    const e = await crearEntorno();
    const brisa = await agenteConCuenta(e);
    await brisa.post("/api/frasco").send({ texto: "El café de la mañana" }).expect(201);
    await brisa.post("/api/jardin/gotas").send({ origen: "checkin" });
    const id = (await brisa.get("/api/yo")).body.id;
    await brisa.delete("/api/cuenta").send({ contrasena: "una-clave-larga", confirmo: true }).expect(204);
    expect(await e.ctx.bd.select().from(gratitudes).all()).toHaveLength(0);
    expect(await e.ctx.bd.select().from(gotas).where(eq(gotas.usuarioId, id ?? "")).all()).toHaveLength(0);
    expect(await e.ctx.bd.select().from(gotas).all()).toHaveLength(0);
  });
});
