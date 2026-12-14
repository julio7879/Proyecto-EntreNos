// RF-63: reglas de Mi refugio.
import { CONSTRUCCIONES, REFUGIO_MAX_PUNTAJE } from "../../servidor/compartido/refugio.ts";
import {
  amanecer,
  comprar,
  costo,
  cuantosAlcanzan,
  formatear,
  multiplicadorHitos,
  nuevoRefugio,
  produccionPorSegundo,
  puntajeRefugio,
  semillasPorAmanecer,
  sinConexion,
  sumarCalma,
} from "../../cliente/src/componentes/juegos/refugio/motor.ts";

const t0 = new Date("2026-12-14T15:00:00.000Z");
const velas = CONSTRUCCIONES[0]!;

describe("Motor de Mi refugio", () => {
  it("el costo crece un 15 % por nivel y solo se compra con calma suficiente", () => {
    expect(costo(velas, 0)).toBe(15);
    expect(costo(velas, 1)).toBe(18);
    let e = nuevoRefugio(t0);
    expect(comprar(e, "velas", 1)).toBeNull();
    e = sumarCalma(e, 100);
    e = comprar(e, "velas", 1)!;
    expect(e.construcciones.velas).toBe(1);
    expect(e.calma).toBe(85);
    expect(comprar(e, "castillo", 1)).toBeNull();
    expect(cuantosAlcanzan(velas, 1, 85)).toBe(3);
  });

  it("los hitos duplican la producción y las semillas suman un 10 % cada una", () => {
    expect([9, 10, 25, 50, 100, 150].map(multiplicadorHitos)).toEqual([1, 2, 4, 8, 16, 32]);
    const e = { ...nuevoRefugio(t0), construcciones: { ...nuevoRefugio(t0).construcciones, velas: 10 } };
    expect(produccionPorSegundo(e)).toBe(0.5 * 10 * 2);
    expect(produccionPorSegundo({ ...e, semillas: 5 })).toBeCloseTo(10 * 1.5);
  });

  it("sin conexión crece a la mitad del ritmo y como máximo 8 horas", () => {
    const e = { ...nuevoRefugio(t0), construcciones: { ...nuevoRefugio(t0).construcciones, plantas: 1 } };
    expect(sinConexion(e, new Date(t0.getTime() + 3600_000))).toEqual({ segundos: 3600, calma: 2 * 3600 * 0.5 });
    expect(sinConexion(e, new Date(t0.getTime() + 48 * 3600_000)).segundos).toBe(8 * 3600);
    expect(sinConexion(e, new Date(t0.getTime() - 3600_000)).segundos).toBe(0);
  });

  it("el nuevo amanecer reinicia el refugio y da semillas según la calma del ciclo", () => {
    expect(semillasPorAmanecer(999_999)).toBe(0);
    expect(semillasPorAmanecer(4_000_000)).toBe(2);
    let e = sumarCalma(nuevoRefugio(t0), 9_000_000);
    e = comprar(e, "velas", 10)!;
    e = { ...e, logros: ["primera-vela"], respiros: 30 };
    const despues = amanecer(e, t0);
    expect(despues).toMatchObject({ semillas: 3, amaneceres: 1, calma: 0, generadoCiclo: 0, respiros: 30, logros: ["primera-vela"] });
    expect(despues.construcciones.velas).toBe(0);
    expect(despues.generadoTotal).toBe(9_000_000);
    expect(amanecer(nuevoRefugio(t0), t0).amaneceres).toBe(0);
  });

  it("el puntaje es el nivel del refugio más 10 por semilla, y nunca pasa del máximo", () => {
    const lleno = { ...nuevoRefugio(t0), construcciones: Object.fromEntries(CONSTRUCCIONES.map((c) => [c.id, 200])), semillas: 100_000 };
    expect(puntajeRefugio(lleno)).toBe(REFUGIO_MAX_PUNTAJE);
  });

  it("formatea cantidades grandes en español", () => {
    expect(formatear(7.25)).toBe("7,2");
    expect(formatear(1500)).toBe("1,5 mil");
    expect(formatear(2_300_000)).toBe("2,3 M");
    expect(formatear(4.5e9)).toBe("4,5 mil M");
  });
});
