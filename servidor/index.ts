import { cargarParametros, entorno } from "./config.ts";
import { crearApp } from "./app.ts";
import { abrirBd } from "./db/conexion.ts";
import { sembrar } from "./db/sembrar.ts";
import { registrarCambioDeParametros } from "./modulos/auditoria/parametros.ts";
import { clasificadorDesdeEntorno } from "./modulos/filtro/clasificadorClaude.ts";
import { Filtro } from "./modulos/filtro/filtro.ts";

const origenBd = entorno.tursoUrl ? { url: entorno.tursoUrl, authToken: entorno.tursoToken } : entorno.rutaBd;
const bd = await abrirBd(origenBd);
console.log(entorno.tursoUrl ? "[bd] Conectada a Turso (persistente)." : `[bd] SQLite local en ${entorno.rutaBd}.`);
// Si la base está vacía, se siembra al arrancar.
await sembrar(bd, { soloSiVacia: true });

const ctx = {
  bd,
  parametros: cargarParametros(),
  ahora: () => new Date(),
  produccion: entorno.produccion,
  filtro: new Filtro(await clasificadorDesdeEntorno()),
};
await registrarCambioDeParametros(ctx);
const app = crearApp(ctx);
app.listen(entorno.puerto, () => {
  console.log(`[api] EntreNos escuchando en http://localhost:${entorno.puerto}`);
});
