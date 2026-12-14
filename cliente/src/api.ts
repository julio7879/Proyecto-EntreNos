// Cliente de la API: JSON, cookie de sesión y errores con el formato común.
export type ErrorDeApi = { codigo: string; mensaje: string; detalles?: Record<string, unknown> };

export class FalloApi extends Error {
  constructor(
    public estado: number,
    public error: ErrorDeApi,
  ) {
    super(error.mensaje);
  }
}

const MENSAJE_RED: ErrorDeApi = {
  codigo: "SIN_CONEXION",
  mensaje: "No pudimos conectarnos ahora. Inténtalo de nuevo en un momento.",
};

export async function api<T>(ruta: string, opciones: { metodo?: string; cuerpo?: unknown } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${ruta}`, {
      method: opciones.metodo ?? "GET",
      headers: opciones.cuerpo !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: opciones.cuerpo !== undefined ? JSON.stringify(opciones.cuerpo) : undefined,
      credentials: "same-origin",
    });
  } catch {
    throw new FalloApi(0, MENSAJE_RED);
  }
  if (res.status === 204) return undefined as T;
  const datos = await res.json().catch(() => null);
  if (!res.ok) throw new FalloApi(res.status, datos?.error ?? MENSAJE_RED);
  return datos as T;
}

/** D-74: sube una imagen como cuerpo binario (JPG, PNG o WebP). El servidor la recodifica sin metadatos. */
export async function subirImagen<T>(ruta: string, archivo: File): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${ruta}`, { method: "PUT", headers: { "Content-Type": archivo.type }, body: archivo, credentials: "same-origin" });
  } catch {
    throw new FalloApi(0, MENSAJE_RED);
  }
  const datos = await res.json().catch(() => null);
  if (!res.ok) throw new FalloApi(res.status, datos?.error ?? MENSAJE_RED);
  return datos as T;
}
