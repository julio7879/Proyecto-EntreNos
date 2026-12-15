// D-96: solicitud de psicólogo en espera con aviso al admin, decisión avisada al psicólogo,
// herramientas personales fuera de la cuenta de administración y seguimiento discreto de cuentas.
import { agenteAdmin, agenteConCuenta, crearEntorno, registroValido, type Entorno } from "../ayudantes.ts";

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

async function psicologoVerificado(e: Entorno, admin: Awaited<ReturnType<typeof agenteAdmin>>) {
  const psi = e.agente();
  await psi.post("/api/psicologos/solicitud").send(solicitud()).expect(201);
  const [s] = (await admin.get("/api/admin/solicitudes")).body;
  await admin.post(`/api/admin/solicitudes/${s.usuarioId}/aprobar`).send({ motivo: "Tarjeta validada" }).expect(200);
  return psi;
}

describe("Solicitud de verificación de psicólogos (D-96)", () => {
  it("la solicitud queda en espera, el admin recibe un aviso y el psicólogo se entera de la decisión", async () => {
    const e = await crearEntorno();
    const admin = await agenteAdmin(e);
    const psi = e.agente();
    await psi.post("/api/psicologos/solicitud").send(solicitud()).expect(201);
    expect((await psi.get("/api/yo")).body).toMatchObject({ rol: "psicologo", estadoPsicologo: "PENDIENTE", motivoRechazo: null });

    const avisosAdmin = (await admin.get("/api/notificaciones")).body;
    expect(avisosAdmin.lista).toEqual([expect.objectContaining({ tipo: "solicitud_psicologo", enlace: "/admin" })]);
    expect(avisosAdmin.lista[0].texto).toContain("DraMarta");

    // En espera solo lee: no sigue cuentas.
    await agenteConCuenta(e);
    expect((await psi.put("/api/cuentas/BrisaSerena42/seguimiento")).status).toBe(403);

    const [s] = (await admin.get("/api/admin/solicitudes")).body;
    await admin.post(`/api/admin/solicitudes/${s.usuarioId}/rechazar`).send({ motivo: "La tarjeta no coincide con el registro" }).expect(200);
    expect((await psi.get("/api/yo")).body).toMatchObject({ estadoPsicologo: "RECHAZADO", motivoRechazo: "La tarjeta no coincide con el registro" });
    const avisosPsi = (await psi.get("/api/notificaciones")).body;
    expect(avisosPsi.lista).toEqual([expect.objectContaining({ tipo: "verificacion_psicologo", enlace: "/cuenta" })]);
  });
});

describe("Herramientas personales fuera de la cuenta de administración (D-96)", () => {
  it("el admin no usa Mi diario ni Juegos; las personas de la comunidad sí", async () => {
    const e = await crearEntorno();
    const admin = await agenteAdmin(e);
    expect((await admin.get("/api/diario")).status).toBe(403);
    expect((await admin.get("/api/juegos/memoria/progreso")).status).toBe(403);
    const usuario = await agenteConCuenta(e);
    expect((await usuario.get("/api/diario")).status).toBe(200);
  });
});

describe("Seguimiento discreto de cuentas por psicólogos verificados (D-96)", () => {
  it("sigue las historias públicas de una cuenta adulta sin avisarle", async () => {
    const e = await crearEntorno();
    const admin = await agenteAdmin(e);
    const psi = await psicologoVerificado(e, admin);
    const brisa = await agenteConCuenta(e);
    const foroId = e.idForo("estudio-trabajo");
    await brisa.post("/api/publicaciones").send({ foroId, texto: "Hoy fue un día pesado en la universidad" }).expect(201);

    // En el foro, el psicólogo ve que puede poner a la autora en seguimiento; ella no ve nada de eso.
    const foroPsi = (await psi.get("/api/foros/estudio-trabajo")).body;
    expect(foroPsi.historias[0].seguimientoAutor).toBe("disponible");
    expect((await brisa.get("/api/foros/estudio-trabajo")).body.historias[0].seguimientoAutor).toBeUndefined();

    expect((await psi.put("/api/cuentas/BrisaSerena42/seguimiento")).body).toEqual({ enSeguimiento: true });
    expect((await psi.get("/api/foros/estudio-trabajo")).body.historias[0].seguimientoAutor).toBe("activo");

    const lista = (await psi.get("/api/yo/cuentas-en-seguimiento")).body;
    expect(lista).toHaveLength(1);
    expect(lista[0]).toMatchObject({ alias: "BrisaSerena42", historias: [expect.objectContaining({ contenido: "Hoy fue un día pesado en la universidad" })] });

    // Discreto: la cuenta seguida no recibe aviso.
    expect((await brisa.get("/api/notificaciones")).body.lista).toEqual([]);

    await psi.delete("/api/cuentas/BrisaSerena42/seguimiento").expect(200);
    expect((await psi.get("/api/yo/cuentas-en-seguimiento")).body).toEqual([]);
  });

  it("no se puede seguir a menores, al admin, a otros psicólogos ni a uno mismo; y solo lo usa el psicólogo verificado", async () => {
    const e = await crearEntorno();
    const admin = await agenteAdmin(e);
    const psi = await psicologoVerificado(e, admin);
    const menor = e.agente();
    await menor.post("/api/registro").send({ ...registroValido("Lunita15"), rangoEdad: "14_17" }).expect(201);
    await menor.post("/api/publicaciones").send({ foroId: e.idForo("estudio-trabajo"), texto: "Mañana tengo examen de química" }).expect(201);

    expect((await psi.get("/api/foros/estudio-trabajo")).body.historias[0].seguimientoAutor).toBeUndefined();
    expect((await psi.put("/api/cuentas/Lunita15/seguimiento")).status).toBe(422);
    expect((await psi.put("/api/cuentas/AdminPrueba/seguimiento")).status).toBe(422);
    expect((await psi.put("/api/cuentas/DraMarta/seguimiento")).status).toBe(422);

    const usuario = await agenteConCuenta(e);
    expect((await usuario.put("/api/cuentas/Lunita15/seguimiento")).status).toBe(403);
    expect((await admin.get("/api/yo/cuentas-en-seguimiento")).status).toBe(403);
  });
});
