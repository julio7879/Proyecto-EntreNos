// Galería propia de EntreNos (D-74, D-83, RF-46). Las personas anónimas no suben imágenes:
// acompañan su historia, si quieren, con una de estas ilustraciones (RN-02).
import { useId } from "react";
import { ILUSTRACIONES, ilustracionPorId, rutaIlustracion, type IdIlustracion } from "../../../servidor/compartido/ilustraciones.ts";

/** La ilustración que eligió quien escribió la historia, con su texto alternativo. */
export function IlustracionHistoria({ id }: { id: IdIlustracion | null }) {
  const ilustracion = ilustracionPorId(id);
  if (!ilustracion) return null;
  return <img className="historia__ilustracion" src={rutaIlustracion(ilustracion.id)} alt={ilustracion.alt} loading="lazy" width={320} height={200} />;
}

/** Selector opcional del editor: «Ninguna» o una de las 24. Es un grupo de opciones: se recorre con las flechas. */
export function SelectorIlustracion({ valor, alCambiar }: { valor: IdIlustracion | null; alCambiar: (id: IdIlustracion | null) => void }) {
  const id = useId();
  const elegida = ilustracionPorId(valor);
  return (
    <details className="selector-ilustracion">
      <summary>{elegida ? `Ilustración: ${elegida.nombre}` : "Añadir una ilustración (opcional)"}</summary>
      <fieldset className="selector-ilustracion__grupo">
        <legend className="visualmente-oculto">Ilustración para tu historia</legend>
        <p className="ayuda-campo">Son dibujos de EntreNos: nadie sube fotos, así nadie puede reconocerte.</p>
        <div className="selector-ilustracion__rejilla">
          <label className="selector-ilustracion__opcion selector-ilustracion__opcion--ninguna">
            <input className="visualmente-oculto" type="radio" name={`${id}-ilustracion`} checked={valor === null} onChange={() => alCambiar(null)} />
            <span>Ninguna</span>
          </label>
          {ILUSTRACIONES.map((i) => (
            <label key={i.id} className="selector-ilustracion__opcion">
              <input className="visualmente-oculto" type="radio" name={`${id}-ilustracion`} checked={valor === i.id} onChange={() => alCambiar(i.id)} />
              <img src={rutaIlustracion(i.id)} alt="" loading="lazy" width={160} height={100} />
              <span className="selector-ilustracion__nombre">{i.nombre}</span>
            </label>
          ))}
        </div>
      </fieldset>
    </details>
  );
}
