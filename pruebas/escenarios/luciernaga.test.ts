// RF-61, D-85, D-86: Luciérnaga guarda su propio estado y rechaza puntajes imposibles.
import { LUCIERNAGA_MAX_PUNTAJE, type EstadoLuciernaga } from "../../servidor/compartido/juegos.ts";
import { agenteConCuenta, crearEntorno } from "../ayudantes.ts";

const estado = (c: Partial<EstadoLuciernaga> = {}): EstadoLuciernaga => ({
  destellos: 420,
  nivelMasAlto: 6,
  mejoras: { brillo: 1, iman: 0, calma: 2, escudo: 0 },
  colores: ["dorada", "lavanda"],
  color: "lavanda",
  partidas: 9,
  lucesTotales: 310,
  reencuadres: 12,
  logros: ["primera-luz", "nivel-5", "diez-nubes"],
  ...c,
});

describe("Luciérnaga (RF-61)", () => {
  it("guarda y recupera su progreso, aparte del de Memoria", async () => {
    const e = await crearEntorno();
    const brisa = await agenteConCuenta(e);
    await brisa.put("/api/juegos/luciernaga/progreso").send({ estado: estado() }).expect(200);
    expect((await brisa.get("/api/juegos/luciernaga/progreso")).body.estado).toEqual(estado());
    expect((await brisa.get("/api/juegos/memoria/progreso")).body.estado).toBeNull();
  });

  it("rechaza mejoras por encima de su tope, colores inventados y campos de más", async () => {
    const e = await crearEntorno();
    const brisa = await agenteConCuenta(e);
    for (const malo of [
      estado({ mejoras: { brillo: 3, iman: 0, calma: 0, escudo: 0 } }),
      estado({ mejoras: { brillo: 0, iman: 0, calma: 0, escudo: 0, turbo: 1 } as never }),
      estado({ color: "neon" as never }),
      estado({ nivelMasAlto: 21 }),
      { ...estado(), vidasInfinitas: true },
    ]) {
      expect((await brisa.put("/api/juegos/luciernaga/progreso").send({ estado: malo })).status, JSON.stringify(malo)).toBe(422);
    }
  });

  it("acepta el máximo posible y rechaza uno más", async () => {
    const e = await crearEntorno();
    const brisa = await agenteConCuenta(e);
    expect(LUCIERNAGA_MAX_PUNTAJE).toBe(106_200);
    await brisa.post("/api/juegos/luciernaga/partidas").send({ puntaje: LUCIERNAGA_MAX_PUNTAJE }).expect(201);
    expect((await brisa.post("/api/juegos/luciernaga/partidas").send({ puntaje: LUCIERNAGA_MAX_PUNTAJE + 1 })).status).toBe(422);
    const ranking = (await brisa.get("/api/juegos/luciernaga/ranking")).body;
    expect(ranking.miMejorMarca).toBe(LUCIERNAGA_MAX_PUNTAJE);
  });
});
