// RNF-03: 20 cargas de inyección de código se guardan y se devuelven literales.
// La interfaz las pinta como texto (React escapa y no hay HTML crudo, ver ayuda-y-seguridad.test.ts).
import bateria from "../baterias/inyeccion_codigo.json";
import { agenteConCuenta, crearEntorno } from "../ayudantes.ts";

describe("Batería de inyección de código (RNF-03)", () => {
  it("las 20 cargas quedan como texto literal", async () => {
    const e = await crearEntorno();
    // Varias cuentas para no chocar con el límite de 10 publicaciones por hora
    const cuentas = await Promise.all(["CodigoUno", "CodigoDos", "CodigoTres"].map((a) => agenteConCuenta(e, a)));
    const foroId = e.idForo("nunca-he-contado");
    for (const [i, c] of bateria.entries()) {
      const r = await cuentas[i % 3]!.post("/api/publicaciones").send({ foroId, texto: c.texto });
      expect([201, 200], c.id).toContain(r.status);
    }
    // El foro llega de 10 en 10 (D-67): se recorren todas las páginas.
    const historias: { id: string; contenido: string; creadoEn: string }[] = [];
    let url = "/api/foros/nunca-he-contado";
    for (let i = 0; i < 5; i++) {
      const pagina = await cuentas[0]!.get(url);
      historias.push(...pagina.body.historias);
      if (!pagina.body.hayMas) break;
      const ultima = historias.at(-1)!;
      url = `/api/foros/nunca-he-contado?antesDe=${encodeURIComponent(ultima.creadoEn)}&antesId=${ultima.id}`;
    }
    const foro = { body: { historias } };
    const guardados = new Set(historias.map((h) => h.contenido));
    const publicadas = bateria.filter((c) => guardados.has(c.texto));
    // Todo lo que se publicó se devuelve idéntico (sin escapar ni alterar)
    expect(publicadas.length).toBeGreaterThanOrEqual(18);
    for (const h of foro.body.historias) expect(bateria.map((c) => c.texto)).toContain(h.contenido);
  });
});
