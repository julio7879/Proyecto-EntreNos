// D-84 a D-86 (RF-58, RF-59; G-42 a G-44): progreso guardado, partidas y ranking semanal voluntario.
import { partidas, progresoJuegos } from "../../servidor/db/esquema.ts";
import { MEMORIA_MAX_PUNTAJE, parejasDelNivel, type EstadoMemoria } from "../../servidor/compartido/juegos.ts";
import { agenteAdmin, agenteConCuenta, crearEntorno } from "../ayudantes.ts";

type Entorno = Awaited<ReturnType<typeof crearEntorno>>;

const estado = (cambios: Partial<EstadoMemoria> = {}): EstadoMemoria => ({
  nivelMax: 12,
  estrellas: { "1": 3, "2": 2, "11": 1 },
  mazo: "animo",
  pistas: 2,
  parejasTotales: 96,
  logros: ["primer-nivel", "diez-niveles"],
  ...cambios,
});

async function reentrar(e: Entorno, alias: string) {
  const a = e.agente();
  await a.post("/api/sesion").send({ alias, contrasena: "una-clave-larga" }).expect(200);
  return a;
}

describe("Progreso de juego (RF-58)", () => {
  it("G-42: el progreso se conserva entre sesiones y dispositivos", async () => {
    const e = await crearEntorno();
    const brisa = await agenteConCuenta(e);
    expect((await brisa.get("/api/juegos/memoria/progreso")).body).toEqual({ estado: null, mejorMarca: 0 });
    await brisa.put("/api/juegos/memoria/progreso").send({ estado: estado() }).expect(200);
    const otroDispositivo = await reentrar(e, "BrisaSerena42");
    expect((await otroDispositivo.get("/api/juegos/memoria/progreso")).body).toEqual({ estado: estado(), mejorMarca: 0 });
  });

  it("rechaza estados con forma inválida o fuera de los topes, y juegos que no existen", async () => {
    const e = await crearEntorno();
    const brisa = await agenteConCuenta(e);
    for (const malo of [
      estado({ nivelMax: 31 }),
      estado({ estrellas: { "1": 4 } }),
      estado({ estrellas: { "31": 3 } }),
      estado({ mazo: "secreto" as never }),
      estado({ logros: ["inventado"] }),
      { ...estado(), extra: "<script>" },
    ]) {
      const r = await brisa.put("/api/juegos/memoria/progreso").send({ estado: malo });
      expect(r.status, JSON.stringify(malo)).toBe(422);
    }
    expect((await brisa.get("/api/juegos/tetris/progreso")).status).toBe(404);
    expect((await brisa.get("/api/juegos/__proto__/progreso")).status).toBe(404);
    expect((await e.agente().get("/api/juegos/memoria/progreso")).status).toBe(401);
  });

  it("solo se lee el propio progreso", async () => {
    const e = await crearEntorno();
    const brisa = await agenteConCuenta(e);
    await brisa.put("/api/juegos/memoria/progreso").send({ estado: estado() }).expect(200);
    const lago = await agenteConCuenta(e, "LagoTranquilo88");
    expect((await lago.get("/api/juegos/memoria/progreso")).body.estado).toBeNull();
  });
});

describe("Partidas y ranking (RF-59, D-85)", () => {
  it("G-44: un puntaje imposible se rechaza y no entra al ranking", async () => {
    const e = await crearEntorno();
    const brisa = await agenteConCuenta(e);
    await brisa.put("/api/yo/ranking").send({ visible: true });
    const r = await brisa.post("/api/juegos/memoria/partidas").send({ puntaje: MEMORIA_MAX_PUNTAJE + 1 });
    expect(r.status).toBe(422);
    expect(r.body.error.codigo).toBe("PUNTAJE_IMPOSIBLE");
    expect((await brisa.post("/api/juegos/memoria/partidas").send({ puntaje: -5 })).status).toBe(422);
    expect((await brisa.post("/api/juegos/memoria/partidas").send({ puntaje: 1.5 })).status).toBe(422);
    expect(await e.ctx.bd.select().from(partidas).all()).toHaveLength(0);
    expect((await brisa.get("/api/juegos/memoria/ranking")).body.top).toEqual([]);
  });

  it("la mejor marca solo sube y se avisa el récord", async () => {
    const e = await crearEntorno();
    const brisa = await agenteConCuenta(e);
    expect((await brisa.post("/api/juegos/memoria/partidas").send({ puntaje: 900 })).body).toEqual({ mejorMarca: 900, nuevoRecord: true });
    expect((await brisa.post("/api/juegos/memoria/partidas").send({ puntaje: 400 })).body).toEqual({ mejorMarca: 900, nuevoRecord: false });
    // La marca no se pierde al guardar el estado después.
    await brisa.put("/api/juegos/memoria/progreso").send({ estado: estado() }).expect(200);
    expect((await brisa.get("/api/juegos/memoria/progreso")).body.mejorMarca).toBe(900);
    expect((await brisa.post("/api/juegos/memoria/partidas").send({ puntaje: 1200 })).body).toEqual({ mejorMarca: 1200, nuevoRecord: true });
  });

  it("G-43: el ranking es voluntario, muestra la mejor partida semanal de cada quien y la marca propia siempre", async () => {
    const e = await crearEntorno();
    const brisa = await agenteConCuenta(e);
    const lago = await agenteConCuenta(e, "LagoTranquilo88");
    const nube = await agenteConCuenta(e, "NubeQuieta27");
    await brisa.post("/api/juegos/memoria/partidas").send({ puntaje: 2500 });
    await lago.post("/api/juegos/memoria/partidas").send({ puntaje: 1100 });
    await lago.post("/api/juegos/memoria/partidas").send({ puntaje: 1400 });
    await nube.post("/api/juegos/memoria/partidas").send({ puntaje: 1800 });
    await lago.put("/api/yo/ranking").send({ visible: true });
    await nube.put("/api/yo/ranking").send({ visible: true });

    const visto = (await nube.get("/api/juegos/memoria/ranking")).body;
    expect(visto.top).toEqual([
      { alias: "NubeQuieta27", puntaje: 1800 },
      { alias: "LagoTranquilo88", puntaje: 1400 },
    ]);
    const propio = (await brisa.get("/api/juegos/memoria/ranking")).body;
    expect(propio).toMatchObject({ miMejorSemana: 2500, miMejorMarca: 2500, apareceEnRanking: false });
    expect(JSON.stringify(propio.top)).not.toContain("BrisaSerena42");
  });

  it("el ranking se reinicia el lunes; la marca personal no", async () => {
    const e = await crearEntorno({ inicio: new Date("2026-12-13T20:00:00.000Z") }); // domingo en Colombia
    const brisa = await agenteConCuenta(e);
    await brisa.put("/api/yo/ranking").send({ visible: true });
    await brisa.post("/api/juegos/memoria/partidas").send({ puntaje: 2000 });
    e.avanzarMinutos(10 * 60); // lunes
    const ella = await reentrar(e, "BrisaSerena42");
    expect((await ella.get("/api/juegos/memoria/ranking")).body).toMatchObject({ semanaDesde: "2026-12-14", top: [], miMejorSemana: 0, miMejorMarca: 2000 });
  });

  it("limita las partidas por hora y el admin no entra al ranking", async () => {
    const e = await crearEntorno();
    const brisa = await agenteConCuenta(e);
    for (let i = 0; i < 120; i++) await brisa.post("/api/juegos/memoria/partidas").send({ puntaje: 10 }).expect(201);
    expect((await brisa.post("/api/juegos/memoria/partidas").send({ puntaje: 10 })).status).toBe(429);

    const admin = await agenteAdmin(e);
    // D-96: la cuenta de administración no juega ni ve el ranking.
    expect((await admin.post("/api/juegos/memoria/partidas").send({ puntaje: 3000 })).status).toBe(403);
    expect((await brisa.get("/api/juegos/memoria/ranking")).body.top.map((t: { alias: string }) => t.alias)).not.toContain("AdminPrueba");
  }, 30_000); // 121 peticiones: con toda la suite en paralelo supera los 5 s por defecto

  it("el tablero crece por niveles hasta 18 parejas y el máximo cubre el nivel más difícil", () => {
    expect([1, 4, 9, 15, 21, 27, 30].map(parejasDelNivel)).toEqual([6, 8, 10, 12, 15, 18, 18]);
    expect(MEMORIA_MAX_PUNTAJE).toBe(18 * 150 + 1000);
  });

  it("al eliminar la cuenta se borran su progreso y sus partidas", async () => {
    const e = await crearEntorno();
    const brisa = await agenteConCuenta(e);
    await brisa.put("/api/juegos/memoria/progreso").send({ estado: estado() });
    await brisa.post("/api/juegos/memoria/partidas").send({ puntaje: 500 });
    await brisa.delete("/api/cuenta").send({ contrasena: "una-clave-larga", confirmo: true }).expect(204);
    expect(await e.ctx.bd.select().from(progresoJuegos).all()).toHaveLength(0);
    expect(await e.ctx.bd.select().from(partidas).all()).toHaveLength(0);
  });
});
