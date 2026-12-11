// Inicio provisional de J1. Las 3 columnas, foros y novedades llegan en J2 y J6 (RF-07, RF-44, RF-45).
import { Navigate } from "react-router";
import { Helecho } from "../componentes/Ilustraciones.tsx";
import { useAbrirAyuda } from "../componentes/Plantilla.tsx";
import { useSesion } from "../sesion.tsx";

export function Inicio() {
  const { yo, cargando } = useSesion();
  const abrirAyuda = useAbrirAyuda();
  if (cargando) return <p>Cargando…</p>;
  if (!yo) return <Navigate to="/entrar" replace />;

  return (
    <div className="dos-columnas">
      <section className="pila">
        <h1>Hola, {yo.alias}</h1>
        <p className="portada__entrada">
          Pronto verás aquí los foros de la comunidad, las historias más recientes y las charlas programadas.
        </p>
      </section>
      <aside className="panel-confianza" aria-labelledby="titulo-recuerda">
        <Helecho className="panel-confianza__helecho" curva />
        <h2 id="titulo-recuerda">Recuerda</h2>
        <p>Nadie sabe quién eres: solo ven tu alias.</p>
        <p>Si en algún momento te sientes mal, la ayuda está a un toque.</p>
        <button type="button" className="boton" onClick={abrirAyuda}>
          Ver líneas de ayuda
        </button>
      </aside>
    </div>
  );
}
