// Dependencias compartidas por todas las rutas. Las pruebas inyectan su propia base y su reloj.
import type { Bd } from "./db/conexion.ts";
import type { Parametros } from "./config.ts";
import type { Filtro } from "./modulos/filtro/filtro.ts";
import type { Limitador } from "./middleware/limites.ts";

export interface Contexto {
  bd: Bd;
  parametros: Parametros;
  ahora: () => Date;
  produccion: boolean;
  filtro: Filtro;
  /** Lo crea crearApp si no viene dado. */
  limitador?: Limitador;
}
