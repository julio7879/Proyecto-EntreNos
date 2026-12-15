// D-74, D-75, RN-21 (RF-47 a RF-49; G-30 a G-32): imágenes profesionales sin metadatos.
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { eventos, imagenes } from "../../servidor/db/esquema.ts";
import { agenteAdmin, agenteConCuenta, crearEntorno } from "../ayudantes.ts";

type Entorno = Awaited<ReturnType<typeof crearEntorno>>;
type Agente = ReturnType<Entorno["agente"]>;

const solicitud = (alias: string) => ({
  alias,
  contrasena: "una-clave-larga",
  nombre: `Nombre ${alias}`,
  tarjetaProfesional: `TP-${alias}`,
  ciudad: "Bogotá",
  especialidad: "Duelo y ansiedad",
  contacto: "consultorio@ejemplo.invalid",
  aceptaciones: { normas: true, noClinico: true },
});

async function psicologo(e: Entorno, alias = "DraMarta", verificar = true) {
  const psi = e.agente();
  await psi.post("/api/psicologos/solicitud").send(solicitud(alias)).expect(201);
  const admin = await agenteAdmin(e, `Admin${alias}`);
  const pendiente = (await admin.get("/api/admin/solicitudes")).body.find((s: { alias: string }) => s.alias === alias);
  if (verificar) await admin.post(`/api/admin/solicitudes/${pendiente.usuarioId}/aprobar`).send({ motivo: "Tarjeta validada" }).expect(200);
  // D-98: la cuenta se activa al aprobarla; entonces entra.
  if (verificar) await psi.post("/api/sesion").send({ alias, contrasena: "una-clave-larga" }).expect(200);
  return { psi, admin, id: pendiente.usuarioId as string };
}

/** JPG de prueba con datos de cámara y coordenadas GPS (Bogotá). */
const fotoConGps = () =>
  sharp({ create: { width: 900, height: 700, channels: 3, background: { r: 59, g: 63, b: 153 } } })
    .withExif({
      IFD0: { Make: "TelefonoDeMarta", Model: "ModeloSecreto" },
      IFD3: { GPSLatitudeRef: "N", GPSLatitude: "4/1 36/1 0/1", GPSLongitudeRef: "W", GPSLongitude: "74/1 5/1 0/1" },
    })
    .jpeg()
    .toBuffer();

const subir = (a: Agente, ruta: string, datos: Buffer, tipo = "image/jpeg") => a.put(ruta).set("Content-Type", tipo).send(datos);

async function eventoDe(e: Entorno, ponentePsicologoId: string | null = null) {
  const id = randomUUID();
  await e.ctx.bd
    .insert(eventos)
    .values({
      id,
      titulo: "Hablemos de ansiedad",
      descripcion: "Una charla abierta sobre la ansiedad en la universidad.",
      iniciaEn: "2026-12-20T23:00:00.000Z",
      duracionMin: 60,
      patrocinador: "Fundación Ejemplo",
      ponentePsicologoId,
      propuestoPor: "admin",
      estado: "PUBLICADO",
    })
    .run();
  return id;
}

describe("Foto del psicólogo (RF-47, RN-21)", () => {
  it("G-30: la foto sube sin ningún metadato y aparece en el directorio y el perfil", async () => {
    const e = await crearEntorno();
    const { psi } = await psicologo(e);
    const original = await fotoConGps();
    expect((await sharp(original).metadata()).exif).toBeDefined();

    const r = await subir(psi, "/api/yo/foto", original);
    expect(r.status).toBe(201);
    expect(r.body).toMatchObject({ ancho: 512, alto: 512 });

    const servida = await e.agente().get(r.body.url).buffer(true).parse((res, cb) => {
      const partes: Buffer[] = [];
      res.on("data", (c: Buffer) => partes.push(c));
      res.on("end", () => cb(null, Buffer.concat(partes)));
    });
    expect(servida.status).toBe(200);
    expect(servida.headers["content-type"]).toBe("image/webp");
    const meta = await sharp(servida.body as Buffer).metadata();
    expect(meta.format).toBe("webp");
    expect(meta.exif).toBeUndefined();
    expect(meta.xmp).toBeUndefined();
    expect((servida.body as Buffer).includes("TelefonoDeMarta")).toBe(false);

    expect((await e.agente().get("/api/psicologos")).body[0].fotoUrl).toBe(r.body.url);
    expect((await e.agente().get("/api/psicologos/DraMarta")).body.fotoUrl).toBe(r.body.url);
  });

  it("cambiarla crea una dirección nueva y la anterior deja de existir; quitarla vuelve a la inicial", async () => {
    const e = await crearEntorno();
    const { psi } = await psicologo(e);
    const primera = (await subir(psi, "/api/yo/foto", await fotoConGps())).body.url;
    const png = await sharp({ create: { width: 300, height: 300, channels: 3, background: "#FFC8A8" } }).png().toBuffer();
    const segunda = (await subir(psi, "/api/yo/foto", png, "image/png")).body.url;
    expect(segunda).not.toBe(primera);
    expect((await e.agente().get(primera)).status).toBe(404);
    expect((await e.agente().get(segunda)).status).toBe(200);

    await psi.delete("/api/yo/foto").expect(204);
    expect((await e.agente().get("/api/psicologos/DraMarta")).body.fotoUrl).toBeNull();
  });

  it("G-31: una persona anónima, un psicólogo pendiente o alguien sin sesión no pueden subir imágenes", async () => {
    const e = await crearEntorno();
    const foto = await fotoConGps();
    const brisa = await agenteConCuenta(e);
    expect((await subir(brisa, "/api/yo/foto", foto)).status).toBe(403);
    expect((await subir(e.agente(), "/api/yo/foto", foto)).status).toBe(401);
    const { psi } = await psicologo(e, "DrPendiente", false);
    // D-98: un psicólogo pendiente no tiene sesión.
    expect((await subir(psi, "/api/yo/foto", foto)).status).toBe(401);
    expect(await e.ctx.bd.select().from(imagenes).all()).toHaveLength(0);
  });

  it("se rechaza lo que no es imagen aunque diga serlo, lo que pesa más de 2 MB y los formatos no admitidos", async () => {
    const e = await crearEntorno();
    const { psi } = await psicologo(e);
    const ejecutable = Buffer.concat([Buffer.from("MZ"), Buffer.alloc(2000, 1)]);
    const r = await subir(psi, "/api/yo/foto", ejecutable);
    expect(r.status).toBe(422);
    expect(r.body.error.codigo).toBe("IMAGEN_NO_RECONOCIDA");

    const grande = await subir(psi, "/api/yo/foto", Buffer.alloc(2 * 1024 * 1024 + 10, 7));
    expect(grande.status).toBe(413);
    expect(grande.body.error.codigo).toBe("IMAGEN_MUY_GRANDE");

    const gif = await sharp({ create: { width: 20, height: 20, channels: 3, background: "#000" } }).gif().toBuffer();
    expect((await subir(psi, "/api/yo/foto", gif, "image/gif")).status).toBe(415);
    // Un GIF disfrazado de PNG se detecta por su contenido.
    expect((await subir(psi, "/api/yo/foto", gif, "image/png")).status).toBe(422);
    expect(await e.ctx.bd.select().from(imagenes).all()).toHaveLength(0);
  });

  it("una subida desde otro sitio se rechaza", async () => {
    const e = await crearEntorno();
    const { psi } = await psicologo(e);
    const r = await psi.put("/api/yo/foto").set("Origin", "https://otro-sitio.example").set("Content-Type", "image/jpeg").send(await fotoConGps());
    expect(r.status).toBe(403);
  });
});

describe("Portada de evento (RF-48)", () => {
  it("el admin y el ponente verificado la ponen; otro psicólogo y una persona anónima no", async () => {
    const e = await crearEntorno();
    const { psi: ponente, admin, id: ponenteId } = await psicologo(e);
    const { psi: otro } = await psicologo(e, "DrOtro");
    const brisa = await agenteConCuenta(e);
    const ev = await eventoDe(e, ponenteId);
    const foto = await fotoConGps();

    expect((await subir(otro, `/api/eventos/${ev}/portada`, foto)).status).toBe(403);
    expect((await subir(brisa, `/api/eventos/${ev}/portada`, foto)).status).toBe(403);

    const r = await subir(ponente, `/api/eventos/${ev}/portada`, foto);
    expect(r.status).toBe(201);
    expect(r.body).toMatchObject({ ancho: 1280, alto: 720 });
    const visto = (await brisa.get(`/api/eventos/${ev}`)).body;
    expect(visto).toMatchObject({ portadaUrl: r.body.url, puedoEditarPortada: false });
    expect((await ponente.get(`/api/eventos/${ev}`)).body.puedoEditarPortada).toBe(true);

    await admin.delete(`/api/eventos/${ev}/portada`).expect(204);
    expect((await brisa.get(`/api/eventos/${ev}`)).body.portadaUrl).toBeNull();
  });
});

describe("Reportar imágenes (RF-49, RN-14)", () => {
  it("G-32: al tercer reporte de cuentas distintas la foto se oculta y su dueño recibe el aviso", async () => {
    const e = await crearEntorno();
    const { psi, admin } = await psicologo(e);
    const url: string = (await subir(psi, "/api/yo/foto", await fotoConGps())).body.url;
    const id = url.split("/").pop()!;

    // Su dueño no la puede reportar; repetir no suma.
    expect((await psi.post(`/api/imagenes/${id}/reportes`).send({ motivo: "otro" })).status).toBe(422);
    const una = await agenteConCuenta(e, "UnaCuenta11");
    await una.post(`/api/imagenes/${id}/reportes`).send({ motivo: "falta_de_respeto" }).expect(201);
    expect((await una.post(`/api/imagenes/${id}/reportes`).send({ motivo: "spam" })).body).toEqual({ yaReportado: true });
    await (await agenteConCuenta(e, "OtraCuenta22")).post(`/api/imagenes/${id}/reportes`).send({ motivo: "spam" }).expect(201);
    expect((await e.agente().get("/api/psicologos")).body[0].fotoUrl).toBe(url);
    await (await agenteConCuenta(e, "TerceraCuenta33")).post(`/api/imagenes/${id}/reportes`).send({ motivo: "otro" }).expect(201);

    expect((await e.agente().get("/api/psicologos")).body[0].fotoUrl).toBeNull();
    expect((await e.agente().get(url)).status).toBe(404);
    const avisos = (await psi.get("/api/notificaciones")).body.lista;
    expect(avisos[0]).toMatchObject({ tipo: "imagen_oculta", enlace: "/cuenta" });

    // El admin la ve en su cola y puede restaurarla con motivo; queda en la auditoría.
    const cola = (await admin.get("/api/admin/imagenes/reportadas")).body;
    expect(cola).toHaveLength(1);
    expect(cola[0]).toMatchObject({ id, estado: "oculta_provisional", reportes: 3, de: "Nombre DraMarta" });
    expect(cola[0].url.startsWith("data:image/webp;base64,")).toBe(true);
    await admin.post(`/api/admin/imagenes/${id}/restaurar`).send({ motivo: "Revisada: es una foto profesional" }).expect(200);
    expect((await e.agente().get("/api/psicologos")).body[0].fotoUrl).toBe(url);
    expect((await admin.get("/api/admin/imagenes/reportadas")).body).toHaveLength(0);
    const auditoria = (await admin.get("/api/admin/auditoria")).body;
    const tipos = auditoria.eventos.map((a: { tipo: string }) => a.tipo);
    expect(tipos).toEqual(expect.arrayContaining(["imagen ocultada provisionalmente", "imagen restaurada"]));
  });

  it("solo el admin revisa imágenes; el dueño puede subir otra tras el ocultamiento", async () => {
    const e = await crearEntorno();
    const { psi, admin } = await psicologo(e);
    const url: string = (await subir(psi, "/api/yo/foto", await fotoConGps())).body.url;
    const id = url.split("/").pop()!;
    const brisa = await agenteConCuenta(e);
    expect((await brisa.get("/api/admin/imagenes/reportadas")).status).toBe(403);
    expect((await brisa.post(`/api/admin/imagenes/${id}/ocultar`).send({ motivo: "No me gusta esta foto" })).status).toBe(403);

    await admin.post(`/api/admin/imagenes/${id}/ocultar`).send({ motivo: "No es una foto de perfil profesional" }).expect(200);
    expect((await e.agente().get("/api/psicologos")).body[0].fotoUrl).toBeNull();
    const nueva = await subir(psi, "/api/yo/foto", await fotoConGps());
    expect(nueva.status).toBe(201);
    expect((await e.agente().get("/api/psicologos")).body[0].fotoUrl).toBe(nueva.body.url);
  });
});

describe("Eliminar mi cuenta (RF-38) con imágenes", () => {
  it("al eliminar la cuenta del psicólogo se borra su foto", async () => {
    const e = await crearEntorno();
    const { psi } = await psicologo(e);
    await subir(psi, "/api/yo/foto", await fotoConGps()).expect(201);
    await psi.delete("/api/cuenta").send({ contrasena: "una-clave-larga", confirmo: true }).expect(204);
    expect(await e.ctx.bd.select().from(imagenes).all()).toHaveLength(0);
  });
});
