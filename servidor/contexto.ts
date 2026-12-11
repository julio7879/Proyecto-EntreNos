// Dependencias compartidas por todas las rutas. Las pruebas inyectan su propia base y su reloj.
import type { Bd } from "./db/conexion.ts";
import type { Parametros } from "./config.ts";
import type { Filtro } from "./modulos/filtro/filtro.ts";

export interface Contexto {
  bd: Bd;
  parametros: Parametros;
  ahora: () => Date;
  produccion: boolean;
  filtro: Filtro;
}
