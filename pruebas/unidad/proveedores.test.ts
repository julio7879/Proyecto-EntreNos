// D-54 y D-55: Gemini como clasificador principal (demo y pruebas) y cuentas 14–17 solo con respaldo local.
import { interpretarRespuestaGemini } from "../../servidor/modulos/filtro/clasificadorGemini.ts";
import { clasificadorDesdeEntorno } from "../../servidor/modulos/filtro/clasificadorClaude.ts";
import { agenteConCuenta, clasificadorSimulado, crearEntorno, registroValido } from "../ayudantes.ts";

describe("Respuesta de Gemini", () => {
  it("acepta solo JSON con el esquema de clasificación", () => {
    expect(interpretarRespuestaGemini('{"clasificacion":"SEGURO","motivo":"","reescritura":null}')).toEqual({ clasificacion: "SEGURO", motivo: "", reescritura: null });
    expect(interpretarRespuestaGemini('{"clasificacion":"APROBADO","motivo":"","reescritura":null}')).toBeNull();
    expect(interpretarRespuestaGemini("Claro, aquí tienes: SEGURO")).toBeNull();
    expect(interpretarRespuestaGemini(undefined)).toBeNull();
  });
});

describe("Selección de proveedor (D-54)", () => {
  const guardado = { ...process.env };
  afterEach(() => {
    process.env = { ...guardado };
  });

  it("con GEMINI_API_KEY elige Gemini y marca que exige mayores de edad", async () => {
    process.env = { ...guardado, GEMINI_API_KEY: "clave-de-prueba", ANTHROPIC_API_KEY: "", PROVEEDOR_IA: "" };
    const c = await clasificadorDesdeEntorno();
    expect(c?.exigeMayoresDeEdad).toBe(true);
  });

  it("sin claves o con PROVEEDOR_IA=ninguno, solo respaldo local", async () => {
    process.env = { ...guardado, GEMINI_API_KEY: "", ANTHROPIC_API_KEY: "", PROVEEDOR_IA: "" };
    expect(await clasificadorDesdeEntorno()).toBeNull();
    process.env = { ...guardado, GEMINI_API_KEY: "clave-de-prueba", PROVEEDOR_IA: "ninguno" };
    expect(await clasificadorDesdeEntorno()).toBeNull();
  });
});

describe("Cuentas 14–17 con un proveedor que exige 18 años (D-55)", () => {
  async function entornoConGemini() {
    const espia = clasificadorSimulado(() => ({ clasificacion: "SEGURO", motivo: "", reescritura: null }));
    const gemini = Object.assign(espia, { exigeMayoresDeEdad: true });
    return { e: await crearEntorno({ clasificador: gemini }), espia };
  }

  it("el texto de una cuenta 14–17 nunca llega al proveedor; el filtro local sigue protegiendo", async () => {
    const { e, espia } = await entornoConGemini();
    const joven = e.agente();
    await joven.post("/api/registro").send({ ...registroValido("RioJoven15"), rangoEdad: "14_17" }).expect(201);
    const foroId = e.idForo("estudio-trabajo");
    expect((await joven.post("/api/publicaciones").send({ foroId, texto: "Hoy me fue bien en el examen" })).status).toBe(201);
    expect((await joven.post("/api/publicaciones").send({ foroId, texto: "Eres un idiota si piensas eso" })).body.estado).toBe("requiere_decision");
    expect((await joven.post("/api/publicaciones").send({ foroId, texto: "Quisiera dormirme y no despertar" })).body.estado).toBe("crisis");
    expect(espia.llamadas).toHaveLength(0);
  });

  it("el texto de una cuenta adulta sí llega al proveedor", async () => {
    const { e, espia } = await entornoConGemini();
    const adulta = await agenteConCuenta(e);
    await adulta.post("/api/publicaciones").send({ foroId: e.idForo("estudio-trabajo"), texto: "Hoy me fue bien en el examen" }).expect(201);
    expect(espia.llamadas).toEqual(["Hoy me fue bien en el examen"]);
  });
});

import { crearClasificadorDeepSeek, interpretarRespuestaDeepSeek } from "../../servidor/modulos/filtro/clasificadorDeepSeek.ts";

describe("DeepSeek (D-56)", () => {
  const respuesta = (cuerpo: unknown, estado = 200) =>
    (async () => new Response(JSON.stringify(cuerpo), { status: estado, headers: { "Content-Type": "application/json" } })) as unknown as typeof fetch;

  it("interpreta solo JSON válido y trata el contenido en blanco como «sin respuesta»", () => {
    expect(interpretarRespuestaDeepSeek('{"clasificacion":"RIESGO_DE_CRISIS","motivo":"","reescritura":null}')?.clasificacion).toBe("RIESGO_DE_CRISIS");
    expect(interpretarRespuestaDeepSeek("   ")).toBeNull();
    expect(interpretarRespuestaDeepSeek('{"clasificacion":"OK"}')).toBeNull();
  });

  it("envía solo el texto delimitado, pide JSON y devuelve la clasificación", async () => {
    let enviado: { model: string; messages: { role: string; content: string }[]; response_format: unknown } | undefined;
    const falso = (async (_url: string, init: RequestInit) => {
      enviado = JSON.parse(String(init.body));
      return new Response(
        JSON.stringify({ choices: [{ message: { content: '{"clasificacion":"REQUIERE_REESCRITURA","motivo":"Puede doler.","reescritura":"No estoy de acuerdo."}' } }] }),
        { status: 200 },
      );
    }) as unknown as typeof fetch;
    const c = crearClasificadorDeepSeek("clave-falsa", falso);
    expect(await c.clasificar("Eres un idiota")).toEqual({ clasificacion: "REQUIERE_REESCRITURA", motivo: "Puede doler.", reescritura: "No estoy de acuerdo." });
    expect(enviado!.response_format).toEqual({ type: "json_object" });
    expect(enviado!.messages[0]!.content).toContain("json");
    expect(enviado!.messages[1]!.content).toBe("<texto_usuario>\nEres un idiota\n</texto_usuario>");
    expect(c.exigeMayoresDeEdad).toBe(true);
  });

  it("ante un error HTTP o un fallo de red devuelve null (decide el respaldo)", async () => {
    expect(await crearClasificadorDeepSeek("x", respuesta({ error: "saturado" }, 503)).clasificar("hola")).toBeNull();
    const caido = (async () => {
      throw new TypeError("sin red");
    }) as unknown as typeof fetch;
    expect(await crearClasificadorDeepSeek("x", caido).clasificar("hola")).toBeNull();
  });

  it("con DEEPSEEK_API_KEY se elige DeepSeek antes que Gemini", async () => {
    const guardado = { ...process.env };
    process.env = { ...guardado, DEEPSEEK_API_KEY: "clave-de-prueba", GEMINI_API_KEY: "otra", PROVEEDOR_IA: "" };
    const avisos: string[] = [];
    const original = console.warn;
    console.warn = (...a: unknown[]) => avisos.push(a.join(" "));
    const c = await clasificadorDesdeEntorno();
    console.warn = original;
    process.env = guardado;
    expect(c?.exigeMayoresDeEdad).toBe(true);
    expect(avisos.join(" ")).toContain("Clasificador principal: DeepSeek");
  });
});
