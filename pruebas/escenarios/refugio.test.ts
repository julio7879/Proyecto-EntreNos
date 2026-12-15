// RF-63, D-85, D-86: Mi refugio guarda su estado y rechaza lo imposible.
import { CONSTRUCCIONES, REFUGIO_MAX_PUNTAJE, type EstadoRefugio } from "../../servidor/compartido/refugio.ts";
import { agenteConCuenta, crearEntorno } from "../ayudantes.ts";

const estado = (c: Partial<EstadoRefugio> = {}): EstadoRefugio => ({
  calma: 1234.5,
  generadoCiclo: 5000,
  generadoTotal: 5000,
  construcciones: Object.fromEntries(CONSTRUCCIONES.map((x, i) => [x.id, i < 3 ? 4 - i : 0])),
  semillas: 0,
  amaneceres: 0,
  respiros: 12,
  momentos: 1,
  logros: ["primera-vela"],
  ultimaVez: "2026-12-14T15:00:00.000Z",
  ...c,
});

describe("Mi refugio (RF-63)", () => {
  it("guarda y recupera el refugio", async () => {
    const e = await crearEntorno();
    const brisa = await agenteConCuenta(e);
    await brisa.put("/api/juegos/refugio/progreso").send({ estado: estado() }).expect(200);
    expect((await brisa.get("/api/juegos/refugio/progreso")).body.estado).toEqual(estado());
  });

  it("rechaza construcciones inventadas o por encima del tope, calma negativa y fechas que no son fechas", async () => {
    const e = await crearEntorno();
    const brisa = await agenteConCuenta(e);
    for (const malo of [
      estado({ construcciones: { ...estado().construcciones, castillo: 1 } }),
      estado({ construcciones: { ...estado().construcciones, velas: 201 } }),
      estado({ calma: -1 }),
      estado({ ultimaVez: "ayer" }),
      { ...estado(), turbo: true },
    ]) {
      expect((await brisa.put("/api/juegos/refugio/progreso").send({ estado: malo })).status, JSON.stringify(malo).slice(0, 80)).toBe(422);
    }
  });

  it("el puntaje máximo es el nivel máximo del refugio más las semillas", async () => {
    const e = await crearEntorno();
    const brisa = await agenteConCuenta(e);
    expect(REFUGIO_MAX_PUNTAJE).toBe(10 * 200 + 100_000 * 10);
    await brisa.post("/api/juegos/refugio/partidas").send({ puntaje: REFUGIO_MAX_PUNTAJE }).expect(201);
    expect((await brisa.post("/api/juegos/refugio/partidas").send({ puntaje: REFUGIO_MAX_PUNTAJE + 1 })).status).toBe(422);
  });
});
