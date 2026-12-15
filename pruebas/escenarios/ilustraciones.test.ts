// D-74, D-83, RF-46 (G-33): las historias pueden llevar una ilustración de la galería propia.
import { readFileSync } from "node:fs";
import path from "node:path";
import { ILUSTRACIONES } from "../../servidor/compartido/ilustraciones.ts";
import { agenteConCuenta, crearEntorno } from "../ayudantes.ts";

const RAIZ = path.resolve(__dirname, "../..");
const texto = "Hoy salí a caminar y el aire frío me ayudó a ordenar la cabeza.";

describe("Galería de ilustraciones (D-83)", () => {
  it("hay 24, cada una con su archivo SVG, nombre y texto alternativo", () => {
    expect(ILUSTRACIONES).toHaveLength(24);
    expect(new Set(ILUSTRACIONES.map((i) => i.id)).size).toBe(24);
    for (const i of ILUSTRACIONES) {
      expect(i.alt.length).toBeGreaterThan(8);
      const svg = readFileSync(path.join(RAIZ, "cliente", "public", "ilustraciones", `${i.id}.svg`), "utf8");
      expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true);
      // Archivos estáticos propios: sin código, sin recursos externos y sin texto (RN-02).
      expect(svg).not.toMatch(/<script|<foreignObject|<text|<image|href=|url\((?!#)|on[a-z]+=/i);
    }
  });
});

describe("Historia con ilustración (RF-46)", () => {
  it("G-33: la historia muestra la ilustración elegida en el foro y en las novedades", async () => {
    const e = await crearEntorno();
    const brisa = await agenteConCuenta(e);
    const foroId = e.idForo("pequenos-logros");
    const r = await brisa.post("/api/publicaciones").send({ foroId, texto, ilustracion: "taza-te" });
    expect(r.status).toBe(201);
    expect(r.body.historia.ilustracion).toBe("taza-te");

    const foro = await brisa.get("/api/foros/pequenos-logros");
    expect(foro.body.historias[0].ilustracion).toBe("taza-te");
    const novedades = await brisa.get("/api/novedades");
    expect(novedades.body.find((n: { id: string }) => n.id === r.body.historia.id).ilustracion).toBe("taza-te");
  });

  it("sin ilustración queda en null; una que no es de la galería se rechaza", async () => {
    const e = await crearEntorno();
    const brisa = await agenteConCuenta(e);
    const foroId = e.idForo("pequenos-logros");
    expect((await brisa.post("/api/publicaciones").send({ foroId, texto })).body.historia.ilustracion).toBeNull();
    for (const ilustracion of ["https://otro-sitio.example/foto.jpg", "../../etc/passwd", "no-existe"]) {
      const r = await brisa.post("/api/publicaciones").send({ foroId, texto, ilustracion });
      expect(r.status).toBe(422);
    }
  });

  it("un comentario no puede llevar ilustración", async () => {
    const e = await crearEntorno();
    const brisa = await agenteConCuenta(e);
    const foroId = e.idForo("pequenos-logros");
    const historia = (await brisa.post("/api/publicaciones").send({ foroId, texto })).body.historia;
    const lago = await agenteConCuenta(e, "LagoTranquilo88");
    const r = await lago.post("/api/publicaciones").send({ foroId, padreId: historia.id, texto: "Gracias por compartirlo, me dio ánimo.", ilustracion: "vela" });
    expect(r.status).toBe(422);
    expect(r.body.error.codigo).toBe("SOLO_HISTORIAS");
  });

  it("una historia ocultada no deja ver su ilustración", async () => {
    const e = await crearEntorno();
    const brisa = await agenteConCuenta(e);
    const foroId = e.idForo("pequenos-logros");
    const id = (await brisa.post("/api/publicaciones").send({ foroId, texto, ilustracion: "faro" })).body.historia.id;
    for (const alias of ["UnaCuenta11", "OtraCuenta22", "TerceraCuenta33"]) {
      await (await agenteConCuenta(e, alias)).post(`/api/publicaciones/${id}/reportes`).send({ motivo: "spam" }).expect(201);
    }
    const foro = await brisa.get("/api/foros/pequenos-logros");
    const h = foro.body.historias.find((x: { id: string }) => x.id === id);
    expect(h.estado).toBe("oculta_provisional");
    expect(h.ilustracion).toBeNull();
  });
});
