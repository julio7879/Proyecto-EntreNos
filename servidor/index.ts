import { cargarParametros, entorno } from "./config.ts";
import { crearApp } from "./app.ts";
import { abrirBd } from "./db/conexion.ts";
import { sembrar } from "./db/sembrar.ts";
import { registrarCambioDeParametros } from "./modulos/auditoria/parametros.ts";
import { clasificadorDesdeEntorno } from "./modulos/filtro/clasificadorClaude.ts";
import { Filtro } from "./modulos/filtro/filtro.ts";

const bd = abrirBd(entorno.rutaBd);
// En Render el disco se borra en cada reinicio (D-23): si la base está vacía, se siembra al arrancar.
await sembrar(bd, { soloSiVacia: true });

const ctx = {
  bd,
  parametros: cargarParametros(),
  ahora: () => new Date(),
  produccion: entorno.produccion,
  filtro: new Filtro(await clasificadorDesdeEntorno()),
};
registrarCambioDeParametros(ctx);
const app = crearApp(ctx);
app.listen(entorno.puerto, () => {
  console.log(`[api] EntreNos escuchando en http://localhost:${entorno.puerto}`);
});
