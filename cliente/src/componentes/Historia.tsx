// Historia publicada (RF-08). El texto se muestra literal (RNF-03) y las sensibles llegan plegadas (RN-08, RF-21).
import { useState } from "react";
import type { HistoriaPublica } from "../../../servidor/compartido/esquemas.ts";

const formatoRelativo = new Intl.RelativeTimeFormat("es", { numeric: "auto" });

export function fechaRelativa(iso: string, ahora = Date.now()): string {
  const seg = Math.round((new Date(iso).getTime() - ahora) / 1000);
  const abs = Math.abs(seg);
  if (abs < 60) return "hace un momento";
  if (abs < 3600) return formatoRelativo.format(Math.round(seg / 60), "minute");
  if (abs < 86400) return formatoRelativo.format(Math.round(seg / 3600), "hour");
  if (abs < 86400 * 30) return formatoRelativo.format(Math.round(seg / 86400), "day");
  return new Date(iso).toLocaleDateString("es-CO", { day: "numeric", month: "long" });
}

export function Historia({ historia }: { historia: HistoriaPublica }) {
  // Quien la escribió la ve abierta; el resto decide si la abre (RF-21).
  const [abierta, setAbierta] = useState(!historia.sensible || historia.esMia);
  return (
    <article className="historia historia--foro">
      <div className="historia__meta">
        <span>
          <strong>{historia.alias}</strong>
          {historia.esMia && <span className="ayuda-campo"> (tú)</span>}
        </span>
        <span>
          {historia.esEjemplo && <span className="etiqueta">Ejemplo</span>}{" "}
          <time dateTime={historia.creadoEn}>{fechaRelativa(historia.creadoEn)}</time>
        </span>
      </div>
      {historia.sensible && historia.esMia && <p className="etiqueta etiqueta--cuidado">Publicada con aviso de cuidado</p>}
      {abierta ? (
        <p className="historia__texto">{historia.contenido}</p>
      ) : (
        <div className="historia__plegada">
          <p>Esta historia habla de un momento muy difícil.</p>
          <button type="button" className="boton boton--secundario" aria-expanded="false" onClick={() => setAbierta(true)}>
            Leer
          </button>
        </div>
      )}
    </article>
  );
}
