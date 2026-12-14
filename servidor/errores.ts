// Formato único de error de la API (Arquitectura §6): { error: { codigo, mensaje, detalles? } }.
// Los mensajes siguen la voz de la Etapa 3: cálidos, sin «error», «inválido», «prohibido», «denegado» ni «violación».
import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";

export class ErrorApi extends Error {
  constructor(
    public estado: number,
    public codigo: string,
    mensaje: string,
    public detalles?: Record<string, unknown>,
  ) {
    super(mensaje);
  }
}

export const manejarErrores: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ErrorApi) {
    res.status(err.estado).json({ error: { codigo: err.codigo, mensaje: err.message, detalles: err.detalles } });
    return;
  }
  if (err instanceof ZodError) {
    res.status(422).json({
      error: {
        codigo: "DATOS_INCOMPLETOS",
        mensaje: "Revisa los datos: falta algo o no tiene el formato esperado.",
        detalles: { campos: err.issues.map((i) => i.path.join(".")) },
      },
    });
    return;
  }
  if (err?.type === "entity.too.large") {
    res.status(413).json({ error: { codigo: "TEXTO_MUY_LARGO", mensaje: "El texto es demasiado largo." } });
    return;
  }
  if (err?.type === "entity.parse.failed") {
    res.status(400).json({ error: { codigo: "FORMATO_NO_RECONOCIDO", mensaje: "No pudimos leer lo que se envió." } });
    return;
  }
  // Nunca se imprime el cuerpo de la petición (RNF-01): solo el mensaje técnico.
  console.error("[api] fallo no controlado:", err instanceof Error ? err.message : err);
  res.status(500).json({
    error: { codigo: "FALLO_TEMPORAL", mensaje: "No pudimos completar esto ahora. Inténtalo de nuevo en un momento." },
  });
};
