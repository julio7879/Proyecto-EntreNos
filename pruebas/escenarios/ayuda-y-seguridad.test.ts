// Base de RF-18 / RF-22 y controles transversales de seguridad (Arquitectura §7).
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { crearEntorno } from "../ayudantes.ts";

describe("Líneas de ayuda (base de RF-18 y RF-22)", () => {
  it("se consultan sin sesión y separadas en generales y juveniles", async () => {
    const { agente } = await crearEntorno();
    const res = await agente().get("/api/ayuda/lineas");
    expect(res.status).toBe(200);
    expect(res.body.generales.length).toBeGreaterThan(0);
    expect(res.body.juveniles.map((l: { id: string }) => l.id)).toContain("linea-141");
    // Mientras no estén verificadas, la API lo dice (SRS §11, puerta G1)
    expect(res.body.generales.every((l: { verificada: boolean }) => typeof l.verificada === "boolean")).toBe(true);
  });
});

describe("Controles de seguridad", () => {
  it("rechaza mutaciones desde otro origen (RT-10)", async () => {
    const { agente } = await crearEntorno();
    const res = await agente()
      .post("/api/sesion")
      .set("Origin", "https://sitio-ajeno.example")
      .send({ alias: "x", contrasena: "y" });
    expect(res.status).toBe(403);
    expect(res.body.error.codigo).toBe("ORIGEN_NO_PERMITIDO");
  });

  it("rechaza mutaciones que no son JSON", async () => {
    const { agente } = await crearEntorno();
    const res = await agente().post("/api/sesion").type("form").send("alias=x&contrasena=y");
    expect(res.status).toBe(415);
  });

  it("envía cabeceras de seguridad y no indexación (D-42)", async () => {
    const { agente } = await crearEntorno();
    const res = await agente().get("/api/ayuda/lineas");
    expect(res.headers["content-security-policy"]).toContain("script-src 'self'");
    expect(res.headers["x-robots-tag"]).toContain("noindex");
    expect(res.headers["x-powered-by"]).toBeUndefined();
  });

  it("la interfaz nunca inserta HTML crudo (RNF-03)", () => {
    const archivos: string[] = [];
    const recorrer = (dir: string) => {
      for (const f of readdirSync(dir)) {
        const ruta = path.join(dir, f);
        if (statSync(ruta).isDirectory()) recorrer(ruta);
        else if (/\.(tsx?|jsx?)$/.test(f)) archivos.push(ruta);
      }
    };
    recorrer(path.resolve("cliente/src"));
    for (const f of archivos) {
      const codigo = readFileSync(f, "utf8");
      expect(codigo, f).not.toMatch(/dangerouslySetInnerHTML|\.innerHTML\s*=/);
    }
  });
});
