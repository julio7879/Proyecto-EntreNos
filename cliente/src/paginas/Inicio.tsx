// Inicio provisional de J1. Las 3 columnas, foros y novedades llegan en J2 y J6 (RF-07, RF-44, RF-45).
import { Navigate } from "react-router";
import { useAbrirAyuda } from "../componentes/Plantilla.tsx";
import { useSesion } from "../sesion.tsx";

export function Inicio() {
  const { yo, cargando } = useSesion();
  const abrirAyuda = useAbrirAyuda();
  if (cargando) return <p>Cargando…</p>;
  if (!yo) return <Navigate to="/entrar" replace />;

  return (
    <section className="lectura pila">
      <h1>Hola, {yo.alias}</h1>
      <p>Aquí verás pronto los foros de la comunidad, las novedades y las charlas.</p>
      <div className="tarjeta">
        <h2>Recuerda</h2>
        <p>Nadie sabe quién eres: solo tu alias. Si en algún momento te sientes mal, la ayuda está a un toque.</p>
        <button type="button" className="boton boton--secundario" onClick={abrirAyuda}>
          Ver líneas de ayuda
        </button>
      </div>
    </section>
  );
}
