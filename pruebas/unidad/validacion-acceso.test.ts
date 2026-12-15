// D-97: reglas compartidas de los formularios de acceso.
import { esContactoProfesional, validarAliasEntrar, validarContrasenaEntrar, validarSolicitud } from "../../servidor/compartido/validacion.ts";

describe("Reglas de acceso (D-97)", () => {
  it("valida el alias y la contraseña al entrar", () => {
    expect(validarAliasEntrar("")).toBe("Escribe tu alias.");
    expect(validarAliasEntrar("ab")).toMatch(/entre 3 y 24/);
    expect(validarAliasEntrar("con espacio")).toMatch(/sin espacios/);
    expect(validarAliasEntrar(" NubeQuieta27 ")).toBeNull();
    expect(validarContrasenaEntrar("")).toBe("Escribe tu contraseña.");
    expect(validarContrasenaEntrar("corta")).toBeNull();
  });

  it("reconoce un correo o un teléfono como contacto profesional", () => {
    expect(esContactoProfesional("consultorio@ejemplo.com")).toBe(true);
    expect(esContactoProfesional("+57 (607) 555 1234")).toBe(true);
    expect(esContactoProfesional("12345")).toBe(false);
    expect(esContactoProfesional("en el consultorio")).toBe(false);
  });

  it("una solicitud completa no tiene mensajes", () => {
    expect(
      validarSolicitud({
        alias: "DraMarta",
        contrasena: "clave-larga-1",
        nombre: "Marta Ruiz",
        tarjetaProfesional: "TP-12345",
        ciudad: "Cúcuta",
        especialidad: "Duelo",
        contacto: "consultorio@ejemplo.invalid",
      }),
    ).toEqual({});
  });
});
