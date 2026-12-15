// D-97: reglas de los formularios de acceso, compartidas por el cliente (mensajes por campo) y el servidor.
// Cada función devuelve un mensaje en la voz de la Etapa 3, o null si el valor sirve.
import { ALIAS_MAX, ALIAS_MIN, CONTRASENA_MAX, CONTRASENA_MIN } from "./esquemas.ts";

const SOLO_PERMITIDOS = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9_]+$/u;

/** Motivo por el que un alias nuevo no sirve (RF-01, RN-01), o null si sirve. */
export function problemaDeAlias(alias: string): "formato" | "datos" | null {
  const a = alias.trim();
  if (a.includes("@")) return "datos"; // parece un correo o un usuario de red social
  if (/\d{6,}/.test(a)) return "datos"; // parece un teléfono o un documento
  if (!SOLO_PERMITIDOS.test(a)) return "formato";
  return null;
}

/** Alias al entrar: solo forma; nunca dice si existe. */
export function validarAliasEntrar(alias: string): string | null {
  const a = alias.trim();
  if (!a) return "Escribe tu alias.";
  if (a.length < ALIAS_MIN || a.length > ALIAS_MAX) return `Tu alias tiene entre ${ALIAS_MIN} y ${ALIAS_MAX} caracteres.`;
  if (!SOLO_PERMITIDOS.test(a)) return "Tu alias solo lleva letras, números o guion bajo, sin espacios.";
  return null;
}

/** Contraseña al entrar: solo que no falte (las cuentas antiguas pueden tener otra longitud). */
export function validarContrasenaEntrar(contrasena: string): string | null {
  if (!contrasena) return "Escribe tu contraseña.";
  if (contrasena.length > CONTRASENA_MAX) return `La contraseña tiene como máximo ${CONTRASENA_MAX} caracteres.`;
  return null;
}

/** Alias de una cuenta nueva. */
export function validarAliasNuevo(alias: string): string | null {
  const a = alias.trim();
  if (!a) return "Elige un alias.";
  if (a.length < ALIAS_MIN || a.length > ALIAS_MAX) return `Usa entre ${ALIAS_MIN} y ${ALIAS_MAX} caracteres.`;
  const p = problemaDeAlias(a);
  if (p === "datos") return "El alias no debe parecer un correo, un teléfono ni un documento.";
  if (p === "formato") return "Usa solo letras, números o guion bajo, sin espacios.";
  return null;
}

/** Contraseña de una cuenta nueva. */
export function validarContrasenaNueva(contrasena: string): string | null {
  if (!contrasena) return "Elige una contraseña.";
  if (contrasena.length < CONTRASENA_MIN) return `Usa al menos ${CONTRASENA_MIN} caracteres.`;
  if (contrasena.length > CONTRASENA_MAX) return `Usa como máximo ${CONTRASENA_MAX} caracteres.`;
  return null;
}

/** Contacto profesional público: un correo o un teléfono del consultorio. */
export function esContactoProfesional(contacto: string): boolean {
  const c = contacto.trim();
  const correo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c);
  const telefono = /^\+?[\d\s()-]{7,20}$/.test(c) && (c.match(/\d/g)?.length ?? 0) >= 7;
  return correo || telefono;
}

const texto = (valor: string, min: number, max: number, nombre: string) => {
  const v = valor.trim();
  if (!v) return `Escribe ${nombre}.`;
  if (v.length < min) return `Escribe al menos ${min} caracteres.`;
  if (v.length > max) return `Usa como máximo ${max} caracteres.`;
  return null;
};

export type CamposSolicitud = {
  alias: string;
  contrasena: string;
  nombre: string;
  tarjetaProfesional: string;
  ciudad: string;
  especialidad: string;
  contacto: string;
};

/** Mensaje por campo de la solicitud de psicólogo/a (RF-29); vacío si todo sirve. */
export function validarSolicitud(d: CamposSolicitud): Partial<Record<keyof CamposSolicitud, string>> {
  const errores: Partial<Record<keyof CamposSolicitud, string>> = {};
  const poner = (campo: keyof CamposSolicitud, m: string | null) => {
    if (m) errores[campo] = m;
  };
  poner("alias", validarAliasNuevo(d.alias));
  poner("contrasena", validarContrasenaNueva(d.contrasena));
  poner("nombre", texto(d.nombre, 3, 120, "tu nombre completo"));
  const tarjeta = texto(d.tarjetaProfesional, 3, 40, "el número de tu tarjeta profesional");
  poner("tarjetaProfesional", tarjeta ?? (/^[A-Za-z0-9-]+$/.test(d.tarjetaProfesional.trim()) ? null : "Usa solo letras, números o guiones."));
  poner("ciudad", texto(d.ciudad, 2, 80, "la ciudad donde atiendes"));
  poner("especialidad", texto(d.especialidad, 2, 100, "tu especialidad"));
  const contacto = texto(d.contacto, 5, 160, "un medio de contacto");
  poner("contacto", contacto ?? (esContactoProfesional(d.contacto) ? null : "Escribe un correo (nombre@dominio.com) o un teléfono de al menos 7 dígitos."));
  return errores;
}
