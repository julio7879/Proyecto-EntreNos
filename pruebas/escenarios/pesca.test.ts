// RF-62, D-85, D-86: Pesca en calma guarda su álbum y sus mejoras, y rechaza puntajes imposibles.
import { ESPECIES, PESCA_MAX_PUNTAJE, type EstadoPesca } from "../../servidor/compartido/pesca.ts";
import { agenteConCuenta, crearEntorno } from "../ayudantes.ts";

const estado = (c: Partial<EstadoPesca> = {}): EstadoPesca => ({
  escamas: 320,
  mejoras: { cana: 1, carrete: 0, cebo: 2, paciencia: 1 },
  album: { mojarra: 4, "koi-sereno": 1 },
  preocupacionesSoltadas: 3,
  capturasNocturnas: 2,
  jornadas: 5,
  logros: ["primer-pez"],
  ...c,
});

describe("Pesca en calma (RF-62)", () => {
  it("hay 40 especies distintas, de las tres zonas y las cuatro fases", () => {
    expect(ESPECIES).toHaveLength(40);
    expect(new Set(ESPECIES.map((e) => e.id)).size).toBe(40);
    expect(new Set(ESPECIES.map((e) => e.zona))).toEqual(new Set(["orilla", "lago", "fondo"]));
    expect(new Set(ESPECIES.flatMap((e) => e.fases))).toEqual(new Set(["amanecer", "dia", "atardecer", "noche"]));
  });

  it("guarda el álbum y las mejoras; rechaza especies inventadas, topes y campos de más", async () => {
    const e = await crearEntorno();
    const brisa = await agenteConCuenta(e);
    await brisa.put("/api/juegos/pesca/progreso").send({ estado: estado() }).expect(200);
    expect((await brisa.get("/api/juegos/pesca/progreso")).body.estado).toEqual(estado());
    for (const malo of [
      estado({ album: { tiburon: 1 } as never }),
      estado({ album: { mojarra: 0 } }),
      estado({ mejoras: { cana: 4, carrete: 0, cebo: 0, paciencia: 0 } }),
      { ...estado(), suerte: 99 },
    ]) {
      expect((await brisa.put("/api/juegos/pesca/progreso").send({ estado: malo })).status, JSON.stringify(malo)).toBe(422);
    }
  });

  it("acepta el máximo de una jornada y rechaza uno más", async () => {
    const e = await crearEntorno();
    const brisa = await agenteConCuenta(e);
    expect(PESCA_MAX_PUNTAJE).toBe(4500);
    await brisa.post("/api/juegos/pesca/partidas").send({ puntaje: PESCA_MAX_PUNTAJE }).expect(201);
    expect((await brisa.post("/api/juegos/pesca/partidas").send({ puntaje: PESCA_MAX_PUNTAJE + 1 })).status).toBe(422);
  });
});
