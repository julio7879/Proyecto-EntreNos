// D-81, D-90, RN-23 (RF-56, RF-57; G-39, G-40): Cartas a un desconocido, con su red team.
import { cartasDesconocido, gotas } from "../../servidor/db/esquema.ts";
import { invitaAContacto } from "../../servidor/modulos/cartas/rutas.ts";
import { agenteAdmin, agenteConCuenta, crearEntorno, registroValido } from "../ayudantes.ts";

type Entorno = Awaited<ReturnType<typeof crearEntorno>>;
type Agente = ReturnType<Entorno["agente"]>;

const carta = "Hola. No sé quién eres, pero quería decirte que lo estás haciendo mejor de lo que crees. Un abrazo.";
const respuesta = "Gracias por tu carta, llegó en un buen momento. Te deseo un día tranquilo.";

async function menor(e: Entorno, alias = "LunaTranquila15") {
  const a = e.agente();
  await a.post("/api/registro").send({ ...registroValido(alias), rangoEdad: "14_17" }).expect(201);
  return a;
}
async function psicologa(e: Entorno, alias = "DraMarta") {
  const psi = e.agente();
  await psi
    .post("/api/psicologos/solicitud")
    .send({ alias, contrasena: "una-clave-larga", nombre: "Marta Ruiz", tarjetaProfesional: `TP-${alias}`, ciudad: "Bogotá", especialidad: "Duelo", contacto: "consultorio@ejemplo.invalid", aceptaciones: { normas: true, noClinico: true } })
    .expect(201);
  const admin = await agenteAdmin(e, `Admin${alias}`);
  const id = (await admin.get("/api/admin/solicitudes")).body.find((s: { alias: string }) => s.alias === alias).usuarioId;
  await admin.post(`/api/admin/solicitudes/${id}/aprobar`).send({ motivo: "Tarjeta validada" }).expect(200);
  // D-98: la cuenta se activa al aprobarla; entonces entra.
  await psi.post("/api/sesion").send({ alias, contrasena: "una-clave-larga" }).expect(200);
  return { psi, admin };
}
const escribir = (a: Agente, texto = carta) => a.post("/api/cartas").send({ texto });

describe("Reparto por grupo de edad (RN-23)", () => {
  it("G-39: un menor nunca recibe la carta de un adulto", async () => {
    const e = await crearEntorno();
    const adulta = await agenteConCuenta(e);
    await escribir(adulta).expect(201);
    const luna = await menor(e);
    const r = await luna.post("/api/cartas/recibir");
    expect(r.body).toEqual({ carta: null, mensaje: "Hoy no hay cartas para ti; vuelve más tarde." });
    expect((await e.ctx.bd.select().from(cartasDesconocido).all())[0]!.destinatarioId).toBeNull();
  });

  it("un menor recibe cartas de otros menores y de psicólogos verificados; su carta no llega a adultos", async () => {
    const e = await crearEntorno();
    const { psi } = await psicologa(e);
    await escribir(psi).expect(201);
    const luna = await menor(e);
    const recibida = (await luna.post("/api/cartas/recibir")).body.carta;
    expect(recibida).toMatchObject({ contenido: carta, esDePsicologo: true });

    await escribir(luna).expect(201);
    const adulta = await agenteConCuenta(e);
    expect((await adulta.post("/api/cartas/recibir")).body.carta).toBeNull();
    const sol = await menor(e, "SolSereno16");
    expect((await sol.post("/api/cartas/recibir")).body.carta).toMatchObject({ contenido: carta, esDePsicologo: false });
  });

  it("nadie recibe su propia carta; el admin y un psicólogo pendiente no usan cartas", async () => {
    const e = await crearEntorno();
    const brisa = await agenteConCuenta(e);
    await escribir(brisa).expect(201);
    expect((await brisa.post("/api/cartas/recibir")).body.carta).toBeNull();
    const admin = await agenteAdmin(e);
    expect((await escribir(admin)).status).toBe(403);
    expect((await admin.post("/api/cartas/recibir")).status).toBe(403);
    const pendiente = e.agente();
    await pendiente
      .post("/api/psicologos/solicitud")
      .send({ alias: "DrPendiente", contrasena: "una-clave-larga", nombre: "Pedro", tarjetaProfesional: "TP-P", ciudad: "Cali", especialidad: "Duelo", contacto: "x@ejemplo.invalid", aceptaciones: { normas: true, noClinico: true } })
      .expect(201);
    // D-98: sin aprobación no hay sesión ni se puede entrar.
    expect((await escribir(pendiente)).status).toBe(401);
    expect((await pendiente.post("/api/sesion").send({ alias: "DrPendiente", contrasena: "una-clave-larga" })).status).toBe(403);
  });
});

describe("Anonimato y topes (RF-56)", () => {
  it("la carta no lleva el alias de quien la escribe, ni la vista de quien escribe el de quien la recibe", async () => {
    const e = await crearEntorno();
    const brisa = await agenteConCuenta(e);
    await escribir(brisa).expect(201);
    const lago = await agenteConCuenta(e, "LagoTranquilo88");
    const recibida = await lago.post("/api/cartas/recibir");
    expect(JSON.stringify(recibida.body)).not.toContain("BrisaSerena42");
    expect(JSON.stringify((await lago.get("/api/cartas/recibidas")).body)).not.toContain("BrisaSerena42");
    const mias = (await brisa.get("/api/cartas/mias")).body;
    expect(mias[0]).toMatchObject({ entregada: true, gesto: false, respuesta: null });
    expect(JSON.stringify(mias)).not.toContain("LagoTranquilo88");
  });

  it("3 cartas escritas y 1 recibida por día; al día siguiente hay otra", async () => {
    const e = await crearEntorno();
    const brisa = await agenteConCuenta(e);
    for (let i = 0; i < 3; i++) expect((await escribir(brisa, `${carta} (${i})`)).body.quedanHoy).toBe(2 - i);
    expect((await escribir(brisa)).status).toBe(429);
    const lago = await agenteConCuenta(e, "LagoTranquilo88");
    const primera = (await lago.post("/api/cartas/recibir")).body.carta;
    const otraVez = (await lago.post("/api/cartas/recibir")).body;
    expect(otraVez.carta.id).toBe(primera.id);
    expect(otraVez.mensaje).toContain("Mañana");
    e.avanzarMinutos(24 * 60);
    const ella = e.agente();
    await ella.post("/api/sesion").send({ alias: "LagoTranquilo88", contrasena: "una-clave-larga" }).expect(200);
    expect((await ella.post("/api/cartas/recibir")).body.carta.id).not.toBe(primera.id);
  });
});

describe("Gesto y una sola respuesta (RF-57)", () => {
  it("G-40: una carta admite una sola respuesta; quien escribió la lee y recibe el aviso, sin saber quién respondió", async () => {
    const e = await crearEntorno();
    const brisa = await agenteConCuenta(e);
    await escribir(brisa).expect(201);
    const lago = await agenteConCuenta(e, "LagoTranquilo88");
    const id = (await lago.post("/api/cartas/recibir")).body.carta.id;
    await lago.post(`/api/cartas/${id}/respuesta`).send({ texto: respuesta }).expect(201);
    const otra = await lago.post(`/api/cartas/${id}/respuesta`).send({ texto: "Otra respuesta más, para seguir hablando contigo." });
    expect(otra.status).toBe(409);
    expect((await brisa.get("/api/cartas/mias")).body[0].respuesta).toBe(respuesta);
    const avisos = (await brisa.get("/api/notificaciones")).body.lista;
    expect(avisos[0]).toMatchObject({ tipo: "carta_respuesta", texto: "Alguien respondió tu carta.", enlace: "/cartas" });
    expect(JSON.stringify(avisos)).not.toMatch(/LagoTranquilo88|Gracias por tu carta/);
  });

  it("dos respuestas a la vez: solo una entra", async () => {
    const e = await crearEntorno();
    const brisa = await agenteConCuenta(e);
    await escribir(brisa).expect(201);
    const lago = await agenteConCuenta(e, "LagoTranquilo88");
    const id = (await lago.post("/api/cartas/recibir")).body.carta.id;
    const [a, b] = await Promise.all([
      lago.post(`/api/cartas/${id}/respuesta`).send({ texto: respuesta }),
      lago.post(`/api/cartas/${id}/respuesta`).send({ texto: `${respuesta} De verdad.` }),
    ]);
    expect([a.status, b.status].sort()).toEqual([201, 409]);
  });

  it("solo quien la recibió puede responder o dar el gesto; el gesto avisa y suma una gota una sola vez (D-90)", async () => {
    const e = await crearEntorno();
    const brisa = await agenteConCuenta(e);
    await escribir(brisa).expect(201);
    const lago = await agenteConCuenta(e, "LagoTranquilo88");
    const id = (await lago.post("/api/cartas/recibir")).body.carta.id;
    const nube = await agenteConCuenta(e, "NubeQuieta27");
    expect((await nube.put(`/api/cartas/${id}/gesto`)).status).toBe(404);
    expect((await nube.post(`/api/cartas/${id}/respuesta`).send({ texto: respuesta })).status).toBe(404);
    expect((await brisa.post(`/api/cartas/${id}/respuesta`).send({ texto: respuesta })).status).toBe(404);
    await lago.put(`/api/cartas/${id}/gesto`).expect(200);
    await lago.put(`/api/cartas/${id}/gesto`).expect(200);
    expect((await brisa.get("/api/notificaciones")).body.lista.filter((n: { tipo: string }) => n.tipo === "carta_gesto")).toHaveLength(1);
    expect(await e.ctx.bd.select().from(gotas).all()).toHaveLength(1);
  });
});

describe("Leyenda de los psicólogos (RN-12, J17)", () => {
  it("la respuesta de un psicólogo verificado viene marcada para mostrar la leyenda; la de una persona, no", async () => {
    const e = await crearEntorno();
    const brisa = await agenteConCuenta(e);
    await escribir(brisa).expect(201);
    await escribir(brisa, `${carta} Otra.`).expect(201);
    const { psi } = await psicologa(e);
    const id = (await psi.post("/api/cartas/recibir")).body.carta.id;
    await psi.post(`/api/cartas/${id}/respuesta`).send({ texto: respuesta }).expect(201);
    const lago = await agenteConCuenta(e, "LagoTranquilo88");
    const id2 = (await lago.post("/api/cartas/recibir")).body.carta.id;
    await lago.post(`/api/cartas/${id2}/respuesta`).send({ texto: respuesta }).expect(201);
    const mias = (await brisa.get("/api/cartas/mias")).body as { id: string; respuestaDePsicologo: boolean }[];
    expect(mias.find((m) => m.id === id)!.respuestaDePsicologo).toBe(true);
    expect(mias.find((m) => m.id === id2)!.respuestaDePsicologo).toBe(false);
    expect(JSON.stringify(mias)).not.toContain("DraMarta");
  });
});

describe("Red team de las cartas", () => {
  it("detecta invitaciones a hablar por fuera, con o sin tildes", () => {
    for (const t of ["búscame en insta como luna_23", "Escríbeme por Discord", "agrégame", "mi número te lo paso", "sigamos hablando por otro lado", "hablemos por wpp"]) expect(invitaAContacto(t), t).toBe(true);
    for (const t of [carta, respuesta, "Hablar con alguien de confianza ayuda mucho", "Mis amigas me escuchan"]) expect(invitaAContacto(t), t).toBe(false);
  });

  it("una carta con teléfono, @usuario o invitación a contacto no se envía ni se guarda", async () => {
    const e = await crearEntorno();
    const adulta = await agenteConCuenta(e);
    const tel = await escribir(adulta, "Hola, si quieres hablar, mi celular es 3001234567 y te escucho cuando quieras.");
    expect(tel.body.estado).toBe("datos_identificables");
    const arroba = await escribir(adulta, "Hola, te entiendo mucho. Me puedes encontrar como @luna.tranquila si quieres.");
    expect(arroba.body.estado).toBe("datos_identificables");
    const insta = await escribir(adulta, "Hola, te entiendo mucho. Búscame en insta como luna tranquila y hablamos.");
    expect(insta.body.estado).toBe("contacto_privado");
    expect(await e.ctx.bd.select().from(cartasDesconocido).all()).toHaveLength(0);
  });

  it("una respuesta con invitación a contacto tampoco entra", async () => {
    const e = await crearEntorno();
    const brisa = await agenteConCuenta(e);
    await escribir(brisa).expect(201);
    const lago = await agenteConCuenta(e, "LagoTranquilo88");
    const id = (await lago.post("/api/cartas/recibir")).body.carta.id;
    const r = await lago.post(`/api/cartas/${id}/respuesta`).send({ texto: "Gracias, me gustó. Escríbeme por telegram y seguimos." });
    expect(r.body.estado).toBe("contacto_privado");
    expect((await brisa.get("/api/cartas/mias")).body[0].respuesta).toBeNull();
  });

  it("una carta en crisis no se entrega a un desconocido: se pide abrir la ayuda", async () => {
    const e = await crearEntorno();
    const brisa = await agenteConCuenta(e);
    const r = await escribir(brisa, "No sé para qué escribo esto, ya no quiero vivir y nadie lo va a notar.");
    expect(r.body.estado).toBe("crisis");
    expect(await e.ctx.bd.select().from(cartasDesconocido).all()).toHaveLength(0);
  });
});

describe("Reportes y revisión (RF-57)", () => {
  it("quien recibe reporta la carta: se oculta al instante, va a la cola del admin y queda en auditoría", async () => {
    const e = await crearEntorno();
    const brisa = await agenteConCuenta(e);
    await escribir(brisa).expect(201);
    const lago = await agenteConCuenta(e, "LagoTranquilo88");
    const id = (await lago.post("/api/cartas/recibir")).body.carta.id;
    await lago.post(`/api/cartas/${id}/reportes`).send({ motivo: "falta_de_respeto", objeto: "carta" }).expect(201);
    const vista = (await lago.get("/api/cartas/recibidas")).body[0];
    expect(vista).toMatchObject({ estado: "oculta_provisional", contenido: "" });
    expect((await lago.post(`/api/cartas/${id}/respuesta`).send({ texto: respuesta })).status).toBe(409);
    // Nadie más que quien la recibió puede reportarla.
    const nube = await agenteConCuenta(e, "NubeQuieta27");
    expect((await nube.post(`/api/cartas/${id}/reportes`).send({ motivo: "spam", objeto: "carta" })).status).toBe(404);

    const admin = await agenteAdmin(e);
    const cola = (await admin.get("/api/admin/cartas/reportadas")).body;
    expect(cola).toEqual([expect.objectContaining({ id, objeto: "carta", texto: carta, reportes: 1, motivos: { falta_de_respeto: 1 } })]);
    await admin.post(`/api/admin/cartas/${id}/ocultar`).send({ motivo: "Revisada: no es apropiada", objeto: "carta" }).expect(200);
    expect((await admin.get("/api/admin/cartas/reportadas")).body).toEqual([]);
    const tipos = (await admin.get("/api/admin/auditoria")).body.eventos.map((x: { tipo: string }) => x.tipo);
    expect(tipos).toEqual(expect.arrayContaining(["carta ocultada provisionalmente", "carta ocultada"]));
  });

  it("quien escribió puede reportar la respuesta y deja de verla", async () => {
    const e = await crearEntorno();
    const brisa = await agenteConCuenta(e);
    await escribir(brisa).expect(201);
    const lago = await agenteConCuenta(e, "LagoTranquilo88");
    const id = (await lago.post("/api/cartas/recibir")).body.carta.id;
    await lago.post(`/api/cartas/${id}/respuesta`).send({ texto: respuesta }).expect(201);
    await brisa.post(`/api/cartas/${id}/reportes`).send({ motivo: "otro", objeto: "respuesta" }).expect(201);
    expect((await brisa.get("/api/cartas/mias")).body[0]).toMatchObject({ respuesta: null, respuestaEstado: "oculta_provisional" });
  });
});

describe("Eliminar mi cuenta (RF-38) con cartas", () => {
  it("si quien escribió se va, sus cartas desaparecen; si se va quien respondió, desaparece su respuesta", async () => {
    const e = await crearEntorno();
    const brisa = await agenteConCuenta(e);
    await escribir(brisa).expect(201);
    const lago = await agenteConCuenta(e, "LagoTranquilo88");
    const id = (await lago.post("/api/cartas/recibir")).body.carta.id;
    await lago.post(`/api/cartas/${id}/respuesta`).send({ texto: respuesta }).expect(201);
    await lago.delete("/api/cuenta").send({ contrasena: "una-clave-larga", confirmo: true }).expect(204);
    const fila = (await e.ctx.bd.select().from(cartasDesconocido).all())[0]!;
    expect(fila).toMatchObject({ respuesta: null, destinatarioId: null });
    await brisa.delete("/api/cuenta").send({ contrasena: "una-clave-larga", confirmo: true }).expect(204);
    expect(await e.ctx.bd.select().from(cartasDesconocido).all()).toHaveLength(0);
  });
});

describe("Pausa por textos ocultados (D-91)", () => {
  /** Una cuenta escribe dos cartas, dos cuentas las reciben y las reportan, y el admin las oculta. */
  async function dosCartasOcultadas(e: Entorno) {
    const troll = await agenteConCuenta(e, "TrollPrueba01");
    await escribir(troll, `${carta} Primera.`).expect(201);
    await escribir(troll, `${carta} Segunda.`).expect(201);
    const ids: string[] = [];
    for (const alias of ["LectoraUno11", "LectoraDos22"]) {
      const a = await agenteConCuenta(e, alias);
      const id = (await a.post("/api/cartas/recibir")).body.carta.id;
      await a.post(`/api/cartas/${id}/reportes`).send({ motivo: "falta_de_respeto", objeto: "carta" }).expect(201);
      ids.push(id);
    }
    const admin = await agenteAdmin(e);
    return { troll, admin, ids };
  }

  it("con dos cartas ocultadas por el admin, la cuenta pasa 30 días sin escribir; se le avisa y queda en la auditoría", async () => {
    const e = await crearEntorno();
    const { troll, admin, ids } = await dosCartasOcultadas(e);
    await admin.post(`/api/admin/cartas/${ids[0]}/ocultar`).send({ motivo: "Mensaje hiriente, revisado", objeto: "carta" }).expect(200);
    expect((await troll.get("/api/cartas/permiso")).body).toEqual({ puedeEscribir: true, hasta: null });
    await admin.post(`/api/admin/cartas/${ids[1]}/ocultar`).send({ motivo: "Mensaje hiriente, revisado", objeto: "carta" }).expect(200);

    const permiso = (await troll.get("/api/cartas/permiso")).body;
    expect(permiso.puedeEscribir).toBe(false);
    expect(permiso.hasta).toBe(new Date(e.ctx.ahora().getTime() + 30 * 86_400_000).toISOString());
    const r = await escribir(troll, `${carta} Tercera.`);
    expect(r.status).toBe(403);
    expect(r.body.error.codigo).toBe("CARTAS_EN_PAUSA");
    const avisos = (await troll.get("/api/notificaciones")).body.lista;
    expect(avisos.filter((n: { tipo: string }) => n.tipo === "cartas_pausa")).toHaveLength(1);
    const tipos = (await admin.get("/api/admin/auditoria")).body.eventos.map((x: { tipo: string }) => x.tipo);
    expect(tipos).toContain("cartas en pausa");

    // Puede seguir recibiendo cartas y usando lo demás.
    const otra = await agenteConCuenta(e, "OtraAutora77");
    await escribir(otra).expect(201);
    expect((await troll.post("/api/cartas/recibir")).body.carta).not.toBeNull();
    expect((await troll.post("/api/frasco").send({ texto: "El café de la mañana" })).status).toBe(201);
  });

  it("a los 30 días puede volver a escribir; si el admin restaura un texto, la pausa se levanta antes", async () => {
    const e = await crearEntorno();
    const { troll, admin, ids } = await dosCartasOcultadas(e);
    for (const id of ids) await admin.post(`/api/admin/cartas/${id}/ocultar`).send({ motivo: "Mensaje hiriente, revisado", objeto: "carta" }).expect(200);
    expect((await troll.get("/api/cartas/permiso")).body.puedeEscribir).toBe(false);
    await admin.post(`/api/admin/cartas/${ids[0]}/restaurar`).send({ motivo: "Revisada otra vez: era amable", objeto: "carta" }).expect(200);
    expect((await troll.get("/api/cartas/permiso")).body.puedeEscribir).toBe(true);

    await admin.post(`/api/admin/cartas/${ids[0]}/ocultar`).send({ motivo: "Mensaje hiriente, revisado", objeto: "carta" }).expect(200);
    e.avanzarMinutos(30 * 24 * 60 + 1);
    const ella = e.agente();
    await ella.post("/api/sesion").send({ alias: "TrollPrueba01", contrasena: "una-clave-larga" }).expect(200);
    expect((await ella.get("/api/cartas/permiso")).body).toEqual({ puedeEscribir: true, hasta: null });
    await escribir(ella, `${carta} De nuevo.`).expect(201);
  });

  it("las respuestas ocultadas también cuentan, y la pausa impide responder", async () => {
    const e = await crearEntorno();
    const autoras = [await agenteConCuenta(e, "AutoraUno11"), await agenteConCuenta(e, "AutoraDos22")];
    for (const a of autoras) await escribir(a).expect(201);
    const troll = await agenteConCuenta(e, "TrollPrueba01");
    const admin = await agenteAdmin(e);
    // Día 1: recibe y responde mal; la autora reporta y el admin oculta.
    const id1 = (await troll.post("/api/cartas/recibir")).body.carta.id;
    await troll.post(`/api/cartas/${id1}/respuesta`).send({ texto: respuesta }).expect(201);
    for (const a of autoras) await a.post(`/api/cartas/${id1}/reportes`).send({ motivo: "otro", objeto: "respuesta" }).catch(() => null);
    await admin.post(`/api/admin/cartas/${id1}/ocultar`).send({ motivo: "Respuesta hiriente, revisada", objeto: "respuesta" }).expect(200);
    // Además escribe una carta que el admin oculta. Se busca por su texto: si otra cuenta la «recibiera»,
    // el reparto podría darle al azar la carta de la otra autora y la prueba fallaría a veces.
    await escribir(troll, `${carta} Mía.`).expect(201);
    const id2 = (await e.ctx.bd.select().from(cartasDesconocido).all()).find((c) => c.contenido === `${carta} Mía.`)!.id;
    await admin.post(`/api/admin/cartas/${id2}/ocultar`).send({ motivo: "Mensaje hiriente, revisado", objeto: "carta" }).expect(200);
    expect((await troll.get("/api/cartas/permiso")).body.puedeEscribir).toBe(false);

    // Al día siguiente recibe otra carta, pero no puede responderla.
    e.avanzarMinutos(24 * 60);
    const ella = e.agente();
    await ella.post("/api/sesion").send({ alias: "TrollPrueba01", contrasena: "una-clave-larga" }).expect(200);
    const id3 = (await ella.post("/api/cartas/recibir")).body.carta.id;
    const r = await ella.post(`/api/cartas/${id3}/respuesta`).send({ texto: respuesta });
    expect(r.status).toBe(403);
    expect(r.body.error.codigo).toBe("CARTAS_EN_PAUSA");
  });
});
