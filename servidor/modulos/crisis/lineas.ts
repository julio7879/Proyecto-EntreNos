// Líneas de ayuda desde los parámetros configurables (RF-22, RN-19), separadas por rango.
import type { LineaAyuda, Parametros } from "../../config.ts";
import type { LineaAyudaPublica, LineasAyuda } from "../../compartido/esquemas.ts";

const publica = (l: LineaAyuda): LineaAyudaPublica => ({
  id: l.id,
  nombre: l.nombre,
  descripcion: l.descripcion,
  numero: l.numero,
  marcacion: l.marcacion,
  horario: l.horario,
  verificada: l.verificadaEn !== null,
  verificadaEn: l.verificadaEn,
});

export function lineasAyuda(parametros: Parametros): LineasAyuda {
  return {
    generales: parametros.lineasAyuda.filter((l) => l.rangos.includes("general")).map(publica),
    juveniles: parametros.lineasAyuda.filter((l) => l.rangos.includes("juvenil")).map(publica),
  };
}
