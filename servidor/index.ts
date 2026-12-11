import { cargarParametros, entorno } from "./config.ts";
import { crearApp } from "./app.ts";
import { abrirBd } from "./db/conexion.ts";
import { sembrar } from "./db/sembrar.ts";

const bd = abrirBd(entorno.rutaBd);
// En Render el disco se borra en cada reinicio (D-23): si la base está vacía, se siembra al arrancar.
await sembrar(bd, { soloSiVacia: true });

const app = crearApp({ bd, parametros: cargarParametros(), ahora: () => new Date(), produccion: entorno.produccion });
app.listen(entorno.puerto, () => {
  console.log(`[api] EntreNos escuchando en http://localhost:${entorno.puerto}`);
});
