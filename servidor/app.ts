// Construye la aplicación Express. index.ts la arranca; las pruebas la usan con una base en memoria.
import { existsSync } from "node:fs";
import path from "node:path";
import cookieParser from "cookie-parser";
import express from "express";
import helmet from "helmet";
import { RAIZ } from "./config.ts";
import type { Contexto } from "./contexto.ts";
import { ErrorApi, manejarErrores } from "./errores.ts";
import { Limitador } from "./middleware/limites.ts";
import { protegerOrigen } from "./middleware/origen.ts";
import { cargarSesion } from "./middleware/sesion.ts";
import { rutasAuditoria } from "./modulos/auditoria/rutas.ts";
import { rutasContenido } from "./modulos/contenido/rutas.ts";
import { rutasCrisis } from "./modulos/crisis/rutas.ts";
import { rutasEventos } from "./modulos/eventos/rutas.ts";
import { rutasIdentidad } from "./modulos/identidad/rutas.ts";
import { rutasImagenes } from "./modulos/imagenes/rutas.ts";
import { rutasJardin } from "./modulos/jardin/rutas.ts";
import { rutasDiario } from "./modulos/diario/rutas.ts";
import { rutasJuegos } from "./modulos/juegos/rutas.ts";
import { rutasCartas } from "./modulos/cartas/rutas.ts";
import { rutasModeracion } from "./modulos/moderacion/rutas.ts";
import { rutasPerfil } from "./modulos/perfil/rutas.ts";
import { rutasNotificaciones } from "./modulos/notificaciones/rutas.ts";
import { rutasPrivados } from "./modulos/privados/rutas.ts";
import { rutasPsicologos } from "./modulos/psicologos/rutas.ts";
import { rutasSeguimientoCuentas } from "./modulos/psicologos/seguimientoCuentas.ts";

export function crearApp(ctx: Contexto) {
  ctx.limitador ??= new Limitador(ctx.ahora);
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", ctx.produccion ? 1 : false);

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", "data:"],
          connectSrc: ["'self'"],
          objectSrc: ["'none'"],
          frameAncestors: ["'none'"],
          // Obliga a HTTPS solo en producción (Render); en local se trabaja por HTTP.
          upgradeInsecureRequests: ctx.produccion ? [] : null,
        },
      },
    }),
  );
  // Mitigación de D-42: el sitio no se indexa en buscadores.
  app.use((_req, res, next) => {
    res.set("X-Robots-Tag", "noindex, nofollow");
    next();
  });

  app.use(express.json({ limit: "20kb" }));
  app.use(cookieParser());

  const api = express.Router();
  api.use(protegerOrigen);
  api.use(cargarSesion(ctx));
  api.use(rutasCrisis(ctx));
  api.use(rutasIdentidad(ctx));
  api.use(rutasContenido(ctx));
  api.use(rutasPrivados(ctx));
  api.use(rutasModeracion(ctx));
  api.use(rutasPsicologos(ctx));
  api.use(rutasSeguimientoCuentas(ctx));
  api.use(rutasAuditoria(ctx));
  api.use(rutasEventos(ctx));
  api.use(rutasPerfil(ctx));
  api.use(rutasNotificaciones(ctx));
  api.use(rutasImagenes(ctx));
  api.use(rutasJardin(ctx));
  api.use(rutasDiario(ctx));
  api.use(rutasJuegos(ctx));
  api.use(rutasCartas(ctx));
  api.use((_req, _res) => {
    throw new ErrorApi(404, "NO_ENCONTRADO", "No encontramos lo que buscas.");
  });
  app.use("/api", api);

  app.get("/robots.txt", (_req, res) => {
    res.type("text/plain").send("User-agent: *\nDisallow: /\n");
  });

  // En producción, el mismo proceso sirve la interfaz compilada (Arquitectura §2).
  const cliente = path.join(RAIZ, "dist", "cliente");
  if (existsSync(cliente)) {
    app.use("/assets", express.static(path.join(cliente, "assets"), { maxAge: "1y", immutable: true }));
    app.use(express.static(cliente, { index: false, maxAge: "7d" }));
    app.get(/^\/(?!api\/).*/, (_req, res) => {
      res.set("Cache-Control", "no-cache");
      res.sendFile(path.join(cliente, "index.html"));
    });
  }

  app.use(manejarErrores);
  return app;
}
