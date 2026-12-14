// Protección contra peticiones cruzadas (Arquitectura §7): en mutaciones se exige JSON
// y, si el navegador envía Origin, debe coincidir con el sitio. Las imágenes (RN-21) llegan como
// JPG, PNG o WebP: tampoco son tipos que un formulario de otro sitio pueda enviar sin preflight.
import type { RequestHandler } from "express";
import { ErrorApi } from "../errores.ts";
import { TIPOS_IMAGEN } from "../compartido/esquemas.ts";

const MUTACIONES = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export const protegerOrigen: RequestHandler = (req, _res, next) => {
  if (!MUTACIONES.has(req.method)) return next();
  const origen = req.get("origin");
  if (origen) {
    let hostOrigen: string;
    try {
      hostOrigen = new URL(origen).host;
    } catch {
      throw new ErrorApi(403, "ORIGEN_NO_PERMITIDO", "Esta petición no viene de EntreNos.");
    }
    const hostSitio = req.get("x-forwarded-host") ?? req.get("host");
    if (hostOrigen !== hostSitio) throw new ErrorApi(403, "ORIGEN_NO_PERMITIDO", "Esta petición no viene de EntreNos.");
  }
  const tieneCuerpo = Number(req.get("content-length") ?? 0) > 0 || req.get("transfer-encoding");
  if (tieneCuerpo && !req.is("application/json") && !req.is([...TIPOS_IMAGEN])) {
    throw new ErrorApi(415, "FORMATO_NO_RECONOCIDO", "No pudimos leer lo que se envió.");
  }
  next();
};
