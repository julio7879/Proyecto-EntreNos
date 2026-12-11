import type { LineaAyudaPublica } from "../../../servidor/compartido/esquemas.ts";

export function ListaLineas({ lineas }: { lineas: LineaAyudaPublica[] }) {
  return (
    <ul className="lineas">
      {lineas.map((l) => (
        <li key={l.id} className="linea">
          <span className="linea__texto">
            <span className="linea__nombre">{l.nombre}</span>
            <span className="linea__detalle">{l.descripcion}</span>
            <span className="linea__detalle">Horario: {l.horario}</span>
            {!l.verificada && <span className="linea__pendiente">Pendiente de verificar</span>}
          </span>
          <a className="boton" href={`tel:${l.marcacion}`} aria-label={`Llamar a ${l.nombre}`}>
            Llamar al {l.numero}
          </a>
        </li>
      ))}
    </ul>
  );
}
