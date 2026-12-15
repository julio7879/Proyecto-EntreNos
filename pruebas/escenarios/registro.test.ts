// G-01 a G-04 (SRS §7): registro anónimo, alias repetido, condiciones y edad mínima.
import { eq } from "drizzle-orm";
import { usuarios } from "../../servidor/db/esquema.ts";
import { crearEntorno, registroValido } from "../ayudantes.ts";

describe("Registro anónimo (RF-01, RF-02, RF-03)", () => {
  it("G-01: crea la cuenta, muestra una frase de 5 palabras e inicia sesión", async () => {
    const { agente, ctx } = await crearEntorno();
    const a = agente();
    const res = await a.post("/api/registro").send(registroValido());
    expect(res.status).toBe(201);
    expect(res.body.alias).toBe("BrisaSerena42");
    expect(res.body.fraseRecuperacion.split(" ")).toHaveLength(5);

    // queda con la sesión iniciada
    const yo = await a.get("/api/yo");
    expect(yo.status).toBe(200);
    expect(yo.body).toEqual({ alias: "BrisaSerena42", rol: "usuario", rangoEdad: "18_mas", forosModerados: [], estadoPsicologo: null, motivoRechazo: null, creadoEn: expect.any(String) });

    // RNF-01 / RNF-02: no hay datos personales y ni la contraseña ni la frase se guardan legibles
    const fila = (await ctx.bd.select().from(usuarios).where(eq(usuarios.aliasClave, "brisaserena42")).get())!;
    expect(fila.hashContrasena).toMatch(/^\$argon2id\$/);
    expect(fila.hashFrase).toMatch(/^\$argon2id\$/);
    expect(JSON.stringify(fila)).not.toContain("una-clave-larga");
    expect(JSON.stringify(fila)).not.toContain(res.body.fraseRecuperacion);
  });

  it("G-02: un alias repetido (sin importar mayúsculas) propone 2 alias libres", async () => {
    const { agente } = await crearEntorno();
    await agente().post("/api/registro").send(registroValido("LagoTranquilo"));
    const res = await agente().post("/api/registro").send(registroValido("lagotranquilo"));
    expect(res.status).toBe(409);
    expect(res.body.error.codigo).toBe("ALIAS_OCUPADO");
    expect(res.body.error.mensaje).toBe("Ese alias ya tiene dueño. ¿Te sirve alguno de estos?");
    expect(res.body.error.detalles.sugerencias).toHaveLength(2);
  });

  it("G-03: sin las tres aceptaciones no se crea ninguna cuenta y se dice cuál falta", async () => {
    const { agente, ctx } = await crearEntorno();
    const datos = registroValido();
    datos.aceptaciones.datosSensibles = false;
    const res = await agente().post("/api/registro").send(datos);
    expect(res.status).toBe(422);
    expect(res.body.error.codigo).toBe("FALTA_ACEPTACION");
    expect(res.body.error.detalles.faltan).toEqual(["datosSensibles"]);
    expect(await ctx.bd.select().from(usuarios).all()).toHaveLength(0);
  });

  it("G-04: quien declara menos de 14 años no obtiene cuenta y recibe las líneas juveniles", async () => {
    const { agente, ctx } = await crearEntorno();
    const res = await agente().post("/api/registro").send({ ...registroValido(), rangoEdad: "menos_de_14" });
    expect(res.status).toBe(422);
    expect(res.body.error.codigo).toBe("EDAD_MINIMA");
    expect(res.body.error.detalles.lineasJuveniles.map((l: { id: string }) => l.id)).toContain("linea-141");
    expect(await ctx.bd.select().from(usuarios).all()).toHaveLength(0);
  });

  it("rechaza alias que parecen un correo o un número (RN-01)", async () => {
    const { agente } = await crearEntorno();
    for (const alias of ["ana@correo", "3001234567", "Juan1234567"]) {
      const res = await agente().post("/api/registro").send(registroValido(alias));
      expect(res.status, alias).toBe(422);
      expect(res.body.error.codigo).toBe("ALIAS_CON_DATOS");
    }
  });

  it("rechaza contraseñas de menos de 8 caracteres", async () => {
    const { agente } = await crearEntorno();
    const res = await agente().post("/api/registro").send({ ...registroValido(), contrasena: "corta" });
    expect(res.status).toBe(422);
  });

  it("guarda el rango 14–17 sin exponerlo a otros (RN-04)", async () => {
    const { agente } = await crearEntorno();
    const a = agente();
    await a.post("/api/registro").send({ ...registroValido("RioClaro15"), rangoEdad: "14_17" });
    const yo = await a.get("/api/yo");
    expect(yo.body.rangoEdad).toBe("14_17");
  });
});
