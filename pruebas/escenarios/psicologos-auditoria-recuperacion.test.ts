// J5: recuperación (RF-04), psicólogos (RF-29 a RF-32), auditoría (RF-33, RF-34) y ejemplos (RF-36).
// Escenarios G-06 y G-23.
import { eventosAuditoria } from "../../servidor/db/esquema.ts";
import { contarEjemplos, sembrarEjemplos } from "../../servidor/db/ejemplos.ts";
import { agenteAdmin, agenteConCuenta, crearEntorno, registroValido } from "../ayudantes.ts";

const solicitud = (alias = "DraMarta", tarjeta = "TP-12345") => ({
  alias,
  contrasena: "clave-psicologa-1",
  nombre: "Marta Ruiz",
  tarjetaProfesional: tarjeta,
  ciudad: "Cúcuta",
  especialidad: "Duelo y ansiedad",
  contacto: "consultorio@ejemplo.invalid",
  aceptaciones: { normas: true, noClinico: true },
});

describe("Restablecer la contraseña (RF-04)", () => {
  it("G-06: con alias y frase se define otra contraseña y se entrega una frase nueva", async () => {
    const e = await crearEntorno();
    const a = e.agente();
    const reg = await a.post("/api/registro").send(registroValido()).expect(201);
    const frase = reg.body.fraseRecuperacion as string;

    const r = await e.agente().post("/api/recuperacion").send({ alias: "brisaserena42", frase: frase.toUpperCase(), nuevaContrasena: "otra-clave-nueva" });
    expect(r.status).toBe(200);
    expect(r.body.fraseNueva.split(" ")).toHaveLength(5);
    expect(r.body.fraseNueva).not.toBe(frase);

    // La contraseña vieja ya no sirve, la nueva sí; la sesión anterior se cerró.
    expect((await a.get("/api/yo")).status).toBe(401);
    expect((await e.agente().post("/api/sesion").send({ alias: "BrisaSerena42", contrasena: "una-clave-larga" })).status).toBe(401);
    expect((await e.agente().post("/api/sesion").send({ alias: "BrisaSerena42", contrasena: "otra-clave-nueva" })).status).toBe(200);
    // La frase usada queda invalidada
    expect((await e.agente().post("/api/recuperacion").send({ alias: "BrisaSerena42", frase, nuevaContrasena: "tercera-clave-x" })).status).toBe(401);
  });

  it("una frase equivocada no revela si el alias existe y tiene límite de intentos", async () => {
    const e = await crearEntorno();
    await agenteConCuenta(e);
    const a = e.agente();
    const r1 = await a.post("/api/recuperacion").send({ alias: "NoExiste99", frase: "uno dos tres cuatro cinco", nuevaContrasena: "otra-clave-nueva" });
    const r2 = await a.post("/api/recuperacion").send({ alias: "BrisaSerena42", frase: "uno dos tres cuatro cinco", nuevaContrasena: "otra-clave-nueva" });
    expect(r1.status).toBe(401);
    expect(r1.body).toEqual(r2.body);
    for (let i = 0; i < 4; i++) await a.post("/api/recuperacion").send({ alias: "BrisaSerena42", frase: "x y z w v", nuevaContrasena: "otra-clave-nueva" });
    expect((await a.post("/api/recuperacion").send({ alias: "BrisaSerena42", frase: "x y z w v", nuevaContrasena: "otra-clave-nueva" })).status).toBe(429);
  });
});

describe("Psicólogos verificados (RF-29 a RF-32, RN-11, RN-12)", () => {
  it("G-23: una solicitud pendiente no aparece en el directorio; tras la aprobación sí", async () => {
    const e = await crearEntorno();
    const psi = e.agente();
    expect((await psi.post("/api/psicologos/solicitud").send(solicitud())).status).toBe(201);
    // D-98: la solicitud no abre sesión y no se puede entrar hasta la aprobación.
    expect((await psi.get("/api/yo")).status).toBe(401);
    const enEspera = await psi.post("/api/sesion").send({ alias: "DraMarta", contrasena: "clave-psicologa-1" });
    expect(enEspera.status).toBe(403);
    expect(enEspera.body.error.codigo).toBe("SOLICITUD_PENDIENTE");
    // Con una contraseña equivocada no se revela el estado de la solicitud.
    expect((await psi.post("/api/sesion").send({ alias: "DraMarta", contrasena: "otra-cosa-123" })).body.error.codigo).toBe("CREDENCIALES");

    const visitante = e.agente();
    expect((await visitante.get("/api/psicologos?ciudad=cucuta")).body).toEqual([]);

    const admin = await agenteAdmin(e);
    const pendientes = await admin.get("/api/admin/solicitudes");
    expect(pendientes.body).toHaveLength(1);
    const id = pendientes.body[0].usuarioId;
    await admin.post(`/api/admin/solicitudes/${id}/aprobar`).send({ motivo: "Tarjeta validada" }).expect(200);
    await psi.post("/api/sesion").send({ alias: "DraMarta", contrasena: "clave-psicologa-1" }).expect(200);
    expect((await psi.get("/api/yo")).body).toMatchObject({ rol: "psicologo", estadoPsicologo: "VERIFICADO" });

    const directorio = await visitante.get("/api/psicologos?ciudad=Cúcuta");
    expect(directorio.body).toEqual([
      {
        alias: "DraMarta",
        nombre: "Marta Ruiz",
        tarjetaProfesional: "TP-12345",
        ciudad: "Cúcuta",
        especialidad: "Duelo y ansiedad",
        contacto: "consultorio@ejemplo.invalid",
        esEjemplo: false,
        // D-69: solo el total; un visitante sin sesión no sigue ni puede seguir.
        seguidores: 0,
        siguiendo: false,
        puedoSeguir: false,
        // D-74: sin foto, el directorio muestra la inicial.
        fotoUrl: null,
      },
    ]);
    const evento = (await e.ctx.bd.select().from(eventosAuditoria).all()).find((x) => x.tipo === "psicólogo aprobado")!;
    expect(evento).toMatchObject({ actor: "AdminPrueba", motivo: "Tarjeta validada" });
  });

  it("un psicólogo pendiente no responde ni publica historias; verificado responde incluso historias sensibles (RN-08)", async () => {
    const e = await crearEntorno();
    const autora = await agenteConCuenta(e);
    const foroId = e.idForo("cuando-todo-pesa");
    const sensible = await autora.post("/api/publicaciones").send({ foroId, texto: "Quisiera dormirme y no despertar nunca", confirmacion: "publicar_con_aviso" });
    const historiaId = sensible.body.historia.id;

    const psi = e.agente();
    await psi.post("/api/psicologos/solicitud").send(solicitud()).expect(201);
    // D-98: pendiente, no tiene sesión.
    expect((await psi.post("/api/publicaciones").send({ foroId, padreId: historiaId, texto: "Gracias por contarlo, te leo." })).status).toBe(401);
    expect((await psi.post("/api/publicaciones").send({ foroId, texto: "Una historia propia" })).status).toBe(401);

    const admin = await agenteAdmin(e);
    const id = (await admin.get("/api/admin/solicitudes")).body[0].usuarioId;
    await admin.post(`/api/admin/solicitudes/${id}/aprobar`).send({ motivo: "Tarjeta validada" }).expect(200);
    await psi.post("/api/sesion").send({ alias: "DraMarta", contrasena: "clave-psicologa-1" }).expect(200);
    expect((await psi.post("/api/publicaciones").send({ foroId, texto: "Una historia propia" })).status).toBe(403);

    const r = await psi.post("/api/publicaciones").send({ foroId, padreId: historiaId, texto: "Gracias por contarlo. Aquí hay líneas que atienden ahora mismo." });
    expect(r.status).toBe(201);
    const foro = await autora.get("/api/foros/cuando-todo-pesa");
    expect(foro.body.historias[0].respuestas[0]).toMatchObject({ alias: "DraMarta", esPsicologo: true });
  });

  it("un rechazo con motivo queda en la auditoría y el perfil no aparece", async () => {
    const e = await crearEntorno();
    await e.agente().post("/api/psicologos/solicitud").send(solicitud()).expect(201);
    const admin = await agenteAdmin(e);
    const id = (await admin.get("/api/admin/solicitudes")).body[0].usuarioId;
    await admin.post(`/api/admin/solicitudes/${id}/rechazar`).send({ motivo: "La tarjeta no figura" }).expect(200);
    expect((await e.agente().get("/api/psicologos")).body).toEqual([]);
    expect((await e.ctx.bd.select().from(eventosAuditoria).all()).map((x) => x.tipo)).toContain("psicólogo rechazado");
  });

  it("no se repite una tarjeta profesional y solo el admin verifica", async () => {
    const e = await crearEntorno();
    await e.agente().post("/api/psicologos/solicitud").send(solicitud()).expect(201);
    expect((await e.agente().post("/api/psicologos/solicitud").send(solicitud("OtroAlias", "TP-12345"))).status).toBe(409);
    const usuaria = await agenteConCuenta(e);
    expect((await usuaria.get("/api/admin/solicitudes")).status).toBe(403);
  });
});

describe("Auditoría (RF-33, RF-34, RN-15)", () => {
  it("el admin consulta los eventos por tipo, sin contenido y sin poder editarlos", async () => {
    const e = await crearEntorno();
    const a = await agenteConCuenta(e);
    await a.post("/api/publicaciones").send({ foroId: e.idForo("dias-grises"), texto: "Esta noche me voy a tomar todas las pastillas" });
    const admin = await agenteAdmin(e);
    const todo = await admin.get("/api/admin/auditoria");
    expect(todo.body.tipos).toContain("crisis detectada");
    const filtrado = await admin.get("/api/admin/auditoria?tipo=crisis%20detectada");
    expect(filtrado.body.eventos.every((x: { tipo: string }) => x.tipo === "crisis detectada")).toBe(true);
    expect(JSON.stringify(todo.body)).not.toContain("pastillas");
    // No existen rutas para editar o borrar eventos
    expect((await admin.delete(`/api/admin/auditoria/${todo.body.eventos[0].id}`)).status).toBe(404);
    // Y la base lo impide aunque alguien lo intente
    const fallo = await e.ctx.bd
      .delete(eventosAuditoria)
      .run()
      .then(() => null)
      .catch((err: unknown) => err as { message?: string; cause?: { message?: string } });
    expect(`${fallo?.message ?? ""} ${fallo?.cause?.message ?? ""}`).toMatch(/solo agregar/);
    expect((await a.get("/api/admin/auditoria")).status).toBe(403);
  });
});

describe("Contenido de ejemplo (RF-36, RN-17)", () => {
  it("siembra 1 historia por foro marcada como ejemplo, 2 psicólogos de ejemplo verificados y no se duplica", async () => {
    const e = await crearEntorno();
    expect(await sembrarEjemplos(e.ctx.bd)).toBe(true);
    expect(await sembrarEjemplos(e.ctx.bd)).toBe(false);
    expect(await contarEjemplos(e.ctx.bd)).toBe(14);
    const directorio = (await e.agente().get("/api/psicologos")).body;
    expect(directorio).toHaveLength(2);
    expect(directorio.every((p: { esEjemplo: boolean; nombre: string }) => p.esEjemplo && p.nombre.includes("ejemplo"))).toBe(true);
    const a = await agenteConCuenta(e);
    const foro = await a.get("/api/foros/dias-grises");
    expect(foro.body.historias[0]).toMatchObject({ esEjemplo: true });
    // Nadie puede entrar con las cuentas de ejemplo
    expect((await e.agente().post("/api/sesion").send({ alias: "NubeQuieta27", contrasena: "una-clave-larga" })).status).toBe(401);
  });
});
