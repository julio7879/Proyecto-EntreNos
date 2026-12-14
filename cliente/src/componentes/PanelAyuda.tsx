// Panel de ayuda (RF-17, RF-18; Etapa 3 §5.2 y §6): cálido, sin preguntas, sin cuenta regresiva.
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import parametros from "../../../config/parametros.json";
import type { LineaAyudaPublica, LineasAyuda } from "../../../servidor/compartido/esquemas.ts";
import { api } from "../api.ts";
import { useSesion } from "../sesion.tsx";
import { ListaLineas } from "./ListaLineas.tsx";

// Copia de emergencia empaquetada en la interfaz, por si la red falla justo en ese momento.
export function lineasEmpaquetadas(): LineasAyuda {
  const publica = (l: (typeof parametros.lineasAyuda)[number]): LineaAyudaPublica => ({
    id: l.id,
    nombre: l.nombre,
    descripcion: l.descripcion,
    numero: l.numero,
    marcacion: l.marcacion,
    horario: l.horario,
    verificada: l.verificadaEn !== null,
    verificadaEn: l.verificadaEn,
  });
  return {
    generales: parametros.lineasAyuda.filter((l) => l.rangos.includes("general")).map(publica),
    juveniles: parametros.lineasAyuda.filter((l) => l.rangos.includes("juvenil")).map(publica),
  };
}

export type ControlPanelAyuda = { abrir: () => void };

export const PanelAyuda = forwardRef<ControlPanelAyuda>(function PanelAyuda(_props, ref) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const [lineas, setLineas] = useState<LineasAyuda>(lineasEmpaquetadas);
  const { yo } = useSesion();

  useEffect(() => {
    api<LineasAyuda>("/ayuda/lineas").then(setLineas).catch(() => undefined);
  }, []);

  useImperativeHandle(ref, () => ({
    abrir() {
      const d = dialogo.current;
      if (d && !d.open) d.showModal();
      titulo.current?.focus();
    },
  }));

  const esJoven = yo?.rangoEdad === "14_17";
  const sinSesion = !yo;
  const idsGenerales = new Set(lineas.generales.map((l) => l.id));
  const idsJuveniles = new Set(lineas.juveniles.map((l) => l.id));

  let primeras: LineaAyudaPublica[];
  let segundas: LineaAyudaPublica[] = [];
  let tituloSegundas = "";
  if (esJoven) {
    primeras = lineas.juveniles;
    segundas = lineas.generales.filter((l) => !idsJuveniles.has(l.id));
    tituloSegundas = "Otras líneas";
  } else if (sinSesion) {
    primeras = lineas.generales;
    segundas = lineas.juveniles.filter((l) => !idsGenerales.has(l.id));
    tituloSegundas = "Para niñas, niños y adolescentes";
  } else {
    primeras = lineas.generales;
  }

  return (
    <dialog ref={dialogo} className="panel-ayuda" aria-labelledby="titulo-panel-ayuda">
      <div className="panel-ayuda__interior">
        <h2 id="titulo-panel-ayuda" ref={titulo} tabIndex={-1}>
          Gracias por contarlo
        </h2>
        <p>Lo que sientes importa. No tienes que pasar por esto sin compañía: estas líneas atienden ahora mismo, sin costo.</p>
        {esJoven && <p>Si puedes, cuéntale también a un adulto de confianza.</p>}
        <ListaLineas lineas={primeras} />
        {segundas.length > 0 && (
          <>
            <h3>{tituloSegundas}</h3>
            <ListaLineas lineas={segundas} />
          </>
        )}
        <p className="panel-ayuda__cierre">Si estás en peligro inmediato, llama al 123.</p>
        <form method="dialog" className="acciones">
          <button className="boton boton--ayuda-claro">Quiero seguir aquí</button>
        </form>
      </div>
    </dialog>
  );
});
