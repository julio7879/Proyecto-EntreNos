// D-62 a D-67: respuestas a comentarios, «Ver más», mi actividad, cuentas para el admin y perfil del psicólogo.
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { eventos, publicaciones, usuarios } from "../../servidor/db/esquema.ts";
import { agenteAdmin, agenteConCuenta, crearEntorno } from "../ayudantes.ts";

type Entorno = Awaited<ReturnType<typeof crearEntorno>>;
type Agente = Awaited<ReturnType<typeof agenteConCuenta>>;

async function publicar(a: Agente, cuerpo: Record<string, unknown>) {
  const r = await a.post("/api/publicaciones").send(cuerpo);
  expect(r.status, JSON.stringify(r.body)).toBe(201);
  return r.body.historia.id as string;
}

const solicitud = (alias: string, tarjeta: string) => ({
  alias,
  contrasena: "una-clave-larga",
  nombre: "Marta Ruiz",
  tarjetaProfesional: tarjeta,
  ciudad: "Bogotá",
  especialidad: "Duelo y ansiedad",
  contacto: "consultorio@ejemplo.org",
  aceptaciones: { normas: true, noClinico: true },
});

async function psicologoVerificado(e: Entorno, alias = "DraMarta") {
  const psi = e.agente();
  await psi.post("/api/psicologos/solicitud").send(solicitud(alias, `TP-${alias}`)).expect(201);
  const admin = await agenteAdmin(e, `Admin${alias}`);
  const pendiente = (await admin.get("/api/admin/solicitudes")).body.find((s: { alias: string }) => s.alias === alias);
  await admin.post(`/api/admin/solicitudes/${pendiente.usuarioId}/aprobar`).send({ motivo: "Tarjeta validada" }).expect(200);
  // D-98: la cuenta se activa al aprobarla; entonces entra.
  await psi.post("/api/sesion").send({ alias, contrasena: "una-clave-larga" }).expect(200);
  return { psi, id: pendiente.usuarioId as string };
}

describe("Respuestas a comentarios (D-66)", () => {
  it("una respuesta queda debajo de su comentario y no se anida más", async () => {
    const e = await crearEntorno();
    const foroId = e.idForo("dias-grises");
    const autora = await agenteConCuenta(e);
    const historiaId = await publicar(autora, { foroId, texto: "Hoy me costó mucho salir de la cama" });
    const lectora = await agenteConCuenta(e, "LagoTranquilo88");
    const comentarioId = await publicar(lectora, { foroId, padreId: historiaId, texto: "Te leo. A mí también me pasa a veces." });
    const r = await autora.post("/api/publicaciones").send({ foroId, padreId: historiaId, respondeAId: comentarioId, texto: "Gracias por leerme, de verdad." });
    expect(r.status).toBe(201);
    expect(r.body.respondeAId).toBe(comentarioId);

    const foro = await autora.get("/api/foros/dias-grises");
    const [comentario] = foro.body.historias[0].respuestas;
    expect(comentario.id).toBe(comentarioId);
    expect(comentario.respuestas.map((x: { contenido: string }) => x.contenido)).toEqual(["Gracias por leerme, de verdad."]);
    expect(foro.body.historias[0].totalComentarios).toBe(1);

    // No se responde a una respuesta
    const anidada = await lectora.post("/api/publicaciones").send({ foroId, padreId: historiaId, respondeAId: r.body.historia.id, texto: "Aquí estamos" });
    expect(anidada.status).toBe(404);
    // Ni a un comentario de otra historia
    const otra = await publicar(autora, { foroId, texto: "Otra historia distinta para probar" });
    const cruzada = await lectora.post("/api/publicaciones").send({ foroId, padreId: otra, respondeAId: comentarioId, texto: "Respuesta cruzada" });
    expect(cruzada.status).toBe(404);
  });

  it("RN-08 sigue aplicando: en una historia sensible no responde cualquiera", async () => {
    const e = await crearEntorno();
    const foroId = e.idForo("dias-grises");
    const autora = await agenteConCuenta(e);
    const historiaId = await publicar(autora, { foroId, texto: "Una historia que luego se marca sensible" });
    const lectora = await agenteConCuenta(e, "LagoTranquilo88");
    const comentarioId = await publicar(lectora, { foroId, padreId: historiaId, texto: "Te leo con cuidado." });
    await e.ctx.bd.update(publicaciones).set({ sensible: true }).where(eq(publicaciones.id, historiaId)).run();
    const r = await lectora.post("/api/publicaciones").send({ foroId, padreId: historiaId, respondeAId: comentarioId, texto: "Sigo aquí contigo" });
    expect(r.status).toBe(403);
  });

  it("al eliminar una cuenta se borran las respuestas a sus comentarios", async () => {
    const e = await crearEntorno();
    const foroId = e.idForo("dias-grises");
    const autora = await agenteConCuenta(e);
    const historiaId = await publicar(autora, { foroId, texto: "Hoy me costó mucho salir de la cama" });
    const lectora = await agenteConCuenta(e, "LagoTranquilo88");
    const comentarioId = await publicar(lectora, { foroId, padreId: historiaId, texto: "Te leo. A mí también me pasa." });
    const respuestaId = await publicar(autora, { foroId, padreId: historiaId, respondeAId: comentarioId, texto: "Gracias por leerme." });
    await lectora.delete("/api/cuenta").send({ contrasena: "una-clave-larga", confirmo: true }).expect(204);
    expect(await e.ctx.bd.select().from(publicaciones).where(eq(publicaciones.id, respuestaId)).get()).toBeUndefined();
    expect(await e.ctx.bd.select().from(publicaciones).where(eq(publicaciones.id, historiaId)).get()).toBeDefined();
  });
});

describe("El admin participa como equipo (D-72)", () => {
  it("comenta y reacciona, también en una historia sensible, con la insignia de equipo", async () => {
    const e = await crearEntorno();
    const foroId = e.idForo("dias-grises");
    const autora = await agenteConCuenta(e);
    const historiaId = await publicar(autora, { foroId, texto: "Una historia que luego se marca sensible" });
    await e.ctx.bd.update(publicaciones).set({ sensible: true }).where(eq(publicaciones.id, historiaId)).run();
    const admin = await agenteAdmin(e);
    const foro = await admin.get("/api/foros/dias-grises");
    expect(foro.body.historias[0]).toMatchObject({ puedeResponder: true, puedeReaccionar: true });
    const comentarioId = await publicar(admin, { foroId, padreId: historiaId, texto: "Te leemos desde el equipo. No estás sola." });
    await admin.put(`/api/publicaciones/${historiaId}/reacciones/te_apoyo`).expect(200);
    const visto = await autora.get("/api/foros/dias-grises");
    expect(visto.body.historias[0].respuestas[0]).toMatchObject({ id: comentarioId, alias: "AdminPrueba", esEquipo: true, esPsicologo: false });
    expect(visto.body.historias[0].reacciones.te_apoyo.total).toBe(1);
    // Sigue sin publicar historias propias
    expect((await admin.post("/api/publicaciones").send({ foroId, texto: "Historia del admin de prueba" })).status).toBe(403);
  });
});

describe("Paginación de 10 en 10 (D-67)", () => {
  it("cada historia trae 10 comentarios y el resto llega con «Ver más comentarios»", async () => {
    const e = await crearEntorno();
    const foroId = e.idForo("dias-grises");
    const autora = await agenteConCuenta(e);
    const historiaId = await publicar(autora, { foroId, texto: "Hoy me costó mucho salir de la cama" });
    const lectoras = await Promise.all(["LectoraUno", "LectoraDos", "LectoraTres"].map((a) => agenteConCuenta(e, a)));
    for (let i = 0; i < 12; i++) {
      e.avanzarMinutos(1);
      await publicar(lectoras[i % 3]!, { foroId, padreId: historiaId, texto: `Comentario de apoyo número ${i + 1}` });
    }
    const foro = await autora.get("/api/foros/dias-grises");
    const h = foro.body.historias[0];
    expect(h.respuestas).toHaveLength(10);
    expect(h.totalComentarios).toBe(12);
    expect(h.respuestas[0].contenido).toBe("Comentario de apoyo número 1");

    const mas = await autora.get(`/api/publicaciones/${historiaId}/comentarios?desde=10`);
    expect(mas.status).toBe(200);
    expect(mas.body.comentarios.map((c: { contenido: string }) => c.contenido)).toEqual(["Comentario de apoyo número 11", "Comentario de apoyo número 12"]);
    expect(mas.body.hayMas).toBe(false);
  });

  it("el foro trae 10 historias y el cursor no salta ni repite historias con la misma hora", async () => {
    const e = await crearEntorno();
    const foroId = e.idForo("dias-grises");
    const autoras = await Promise.all(["AutoraUno", "AutoraDos"].map((a) => agenteConCuenta(e, a)));
    for (let i = 0; i < 13; i++) await publicar(autoras[i % 2]!, { foroId, texto: `Historia número ${i + 1} del foro` });
    const p1 = await autoras[0]!.get("/api/foros/dias-grises");
    expect(p1.body.historias).toHaveLength(10);
    expect(p1.body.hayMas).toBe(true);
    const ultima = p1.body.historias.at(-1);
    const p2 = await autoras[0]!.get(`/api/foros/dias-grises?antesDe=${encodeURIComponent(ultima.creadoEn)}&antesId=${ultima.id}`);
    expect(p2.body.hayMas).toBe(false);
    const ids = [...p1.body.historias, ...p2.body.historias].map((h: { id: string }) => h.id);
    expect(new Set(ids).size).toBe(13);
  });
});

describe("Mi actividad (D-63)", () => {
  it("lista lo que publiqué, solo para mí, sin el texto de lo ocultado", async () => {
    const e = await crearEntorno();
    const foroId = e.idForo("dias-grises");
    const yo = await agenteConCuenta(e);
    const otra = await agenteConCuenta(e, "LagoTranquilo88");
    const historiaId = await publicar(yo, { foroId, texto: "Hoy me costó mucho salir de la cama" });
    const comentarioOtra = await publicar(otra, { foroId, padreId: historiaId, texto: "Te leo, aquí estamos." });
    e.avanzarMinutos(1);
    await publicar(yo, { foroId, padreId: historiaId, respondeAId: comentarioOtra, texto: "Gracias por leerme." });
    e.avanzarMinutos(1);
    const ocultaId = await publicar(yo, { foroId, texto: "Una historia que moderación ocultará" });
    await e.ctx.bd.update(publicaciones).set({ estado: "oculta" }).where(eq(publicaciones.id, ocultaId)).run();
    await otra.put(`/api/publicaciones/${historiaId}/reacciones/te_apoyo`).expect(200);

    const r = await yo.get("/api/yo/actividad");
    expect(r.status).toBe(200);
    expect(r.body.map((a: { tipo: string }) => a.tipo)).toEqual(["historia", "respuesta", "historia"]);
    expect(r.body[0]).toMatchObject({ id: ocultaId, estado: "oculta", contenido: "" });
    expect(r.body[2]).toMatchObject({ id: historiaId, gestos: 1, comentarios: 2, foro: { slug: "dias-grises" } });

    const deOtra = await otra.get("/api/yo/actividad");
    expect(deOtra.body.map((a: { id: string }) => a.id)).toEqual([comentarioOtra]);
    expect((await e.agente().get("/api/yo/actividad")).status).toBe(401);
  });
});

describe("Cuentas para el admin (D-62)", () => {
  it("el admin ve datos y conteos de cada cuenta, nunca los textos", async () => {
    const e = await crearEntorno();
    const foroId = e.idForo("dias-grises");
    const usuaria = await agenteConCuenta(e);
    const historiaId = await publicar(usuaria, { foroId, texto: "Hoy me costó mucho salir de la cama" });
    await publicar(usuaria, { foroId, padreId: historiaId, texto: "Me respondo para añadir algo." });
    const admin = await agenteAdmin(e);
    const r = await admin.get("/api/admin/cuentas");
    expect(r.status).toBe(200);
    const brisa = r.body.find((c: { alias: string }) => c.alias === "BrisaSerena42");
    expect(brisa).toEqual({ alias: "BrisaSerena42", rol: "usuario", rangoEdad: "18_mas", estadoPsicologo: null, creadoEn: expect.any(String), historias: 1, comentarios: 1 });
    expect(JSON.stringify(r.body)).not.toContain("salir de la cama");
    expect((await usuaria.get("/api/admin/cuentas")).status).toBe(403);
    // El admin ve sus propios datos en /yo
    expect((await admin.get("/api/yo")).body).toMatchObject({ alias: "AdminPrueba", rol: "admin", creadoEn: expect.any(String) });
  });
});

describe("Perfil del psicólogo (D-64)", () => {
  it("muestra su presentación y sus charlas próximas y pasadas, también sin sesión", async () => {
    const e = await crearEntorno();
    const { psi, id } = await psicologoVerificado(e);
    const guardar = await psi.put("/api/yo/perfil-psicologo").send({ presentacion: "Acompaño duelos y ansiedad sin juzgar.", aniosExperiencia: 12 });
    expect(guardar.status).toBe(200);
    const ahora = e.ctx.ahora().getTime();
    const charla = (titulo: string, desplazamientoH: number) => ({
      id: randomUUID(),
      titulo,
      descripcion: "Una charla abierta de prueba para el perfil.",
      iniciaEn: new Date(ahora + desplazamientoH * 3600_000).toISOString(),
      duracionMin: 60,
      patrocinador: "Fundación de prueba",
      ponentePsicologoId: id,
      propuestoPor: id,
      estado: "PUBLICADO" as const,
    });
    await e.ctx.bd.insert(eventos).values([charla("Charla pasada", -48), charla("Charla próxima", 48), { ...charla("Charla rechazada", 24), estado: "RECHAZADO" }]).run();

    const r = await e.agente().get("/api/psicologos/DraMarta");
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ nombre: "Marta Ruiz", presentacion: "Acompaño duelos y ansiedad sin juzgar.", aniosExperiencia: 12 });
    expect(r.body.charlasProximas.map((c: { titulo: string }) => c.titulo)).toEqual(["Charla próxima"]);
    expect(r.body.charlasPasadas.map((c: { titulo: string }) => c.titulo)).toEqual(["Charla pasada"]);
    expect(r.body).not.toHaveProperty("usuarioId");
  });

  it("un psicólogo pendiente no tiene perfil público ni lo edita, y la presentación no lleva datos de contacto", async () => {
    const e = await crearEntorno();
    const psi = e.agente();
    await psi.post("/api/psicologos/solicitud").send(solicitud("DrPendiente", "TP-999")).expect(201);
    expect((await e.agente().get("/api/psicologos/DrPendiente")).status).toBe(404);
    // D-98: en espera de validación no tiene sesión, así que no edita su perfil profesional.
    expect((await psi.put("/api/yo/perfil-psicologo").send({ presentacion: "Acompaño procesos de duelo.", aniosExperiencia: 3 })).status).toBe(401);
    const { psi: verificada } = await psicologoVerificado(e);
    const conTelefono = await verificada.put("/api/yo/perfil-psicologo").send({ presentacion: "Escríbeme al 3001234567 cuando quieras.", aniosExperiencia: 3 });
    expect(conTelefono.status).toBe(422);
    const usuaria = await agenteConCuenta(e);
    expect((await usuaria.put("/api/yo/perfil-psicologo").send({ presentacion: "Hola", aniosExperiencia: 1 })).status).toBe(403);
    expect(await e.ctx.bd.select().from(usuarios).where(eq(usuarios.alias, "DrPendiente")).get()).toBeDefined();
  });
});
