// RF-05: sesión por cookie, 30 min de inactividad o 30 días con «recordar».
import { crearEntorno, registroValido } from "../ayudantes.ts";

async function registrarYSalir(entorno: Awaited<ReturnType<typeof crearEntorno>>) {
  const a = entorno.agente();
  await a.post("/api/registro").send(registroValido());
  await a.delete("/api/sesion");
}

describe("Sesión (RF-05)", () => {
  it("la cookie es HttpOnly y SameSite=Lax", async () => {
    const { agente } = await crearEntorno();
    const res = await agente().post("/api/registro").send(registroValido());
    const cookie = String(res.headers["set-cookie"]);
    expect(cookie).toContain("entrenos_sesion=");
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Lax");
  });

  it("entra con alias y contraseña, y sale", async () => {
    const e = await crearEntorno();
    await registrarYSalir(e);
    const a = e.agente();
    const res = await a.post("/api/sesion").send({ alias: "brisaserena42", contrasena: "una-clave-larga" });
    expect(res.status).toBe(200);
    expect(res.body.yo.alias).toBe("BrisaSerena42");
    expect((await a.get("/api/yo")).status).toBe(200);
    expect((await a.delete("/api/sesion")).status).toBe(204);
    expect((await a.get("/api/yo")).status).toBe(401);
  });

  it("responde igual ante alias inexistente y contraseña incorrecta (RT-11)", async () => {
    const e = await crearEntorno();
    await registrarYSalir(e);
    const r1 = await e.agente().post("/api/sesion").send({ alias: "NoExiste99", contrasena: "una-clave-larga" });
    const r2 = await e.agente().post("/api/sesion").send({ alias: "BrisaSerena42", contrasena: "otra-clave-mala" });
    expect(r1.status).toBe(401);
    expect(r2.status).toBe(401);
    expect(r1.body).toEqual(r2.body);
  });

  it("sin «recordar», la sesión vence tras 30 minutos de inactividad", async () => {
    const e = await crearEntorno();
    const a = e.agente();
    await a.post("/api/registro").send(registroValido());
    e.avanzarMinutos(29);
    expect((await a.get("/api/yo")).status).toBe(200); // la actividad renueva la ventana
    e.avanzarMinutos(29);
    expect((await a.get("/api/yo")).status).toBe(200);
    e.avanzarMinutos(31);
    expect((await a.get("/api/yo")).status).toBe(401);
  });

  it("con «recordar», la sesión sigue tras 1 día sin actividad y vence a los 30 días", async () => {
    const e = await crearEntorno();
    await registrarYSalir(e);
    const a = e.agente();
    const res = await a.post("/api/sesion").send({ alias: "BrisaSerena42", contrasena: "una-clave-larga", recordar: true });
    expect(String(res.headers["set-cookie"])).toContain("Expires=");
    e.avanzarMinutos(24 * 60);
    expect((await a.get("/api/yo")).status).toBe(200);
    e.avanzarMinutos(30 * 24 * 60);
    expect((await a.get("/api/yo")).status).toBe(401);
  });
});
