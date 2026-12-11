import { Link, Navigate } from "react-router";
import { useAbrirAyuda } from "../componentes/Plantilla.tsx";
import { useSesion } from "../sesion.tsx";

export function Portada() {
  const { yo, cargando } = useSesion();
  const abrirAyuda = useAbrirAyuda();
  if (!cargando && yo) return <Navigate to="/inicio" replace />;

  return (
    <section className="portada">
      <h1>EntreNos</h1>
      <p className="lema">Un espacio donde nuestras historias se encuentran</p>
      <p>Escribe sin decir quién eres. Aquí se lee con cuidado.</p>
      <div className="acciones">
        <Link to="/registro" className="boton">
          Crear cuenta
        </Link>
        <Link to="/entrar" className="boton boton--secundario">
          Entrar
        </Link>
      </div>
      <div className="tarjeta lectura" style={{ margin: "3rem auto 0", textAlign: "left" }}>
        <h2>Qué es EntreNos</h2>
        <ul>
          <li>Comunidades de apoyo donde nadie sabe quién eres: solo un alias.</li>
          <li>Solo texto. Antes de publicar, el sistema te ayuda a decirlo con cuidado.</li>
          <li>Si estás pasando por un momento muy difícil, la ayuda está siempre a un toque.</li>
        </ul>
        <button type="button" className="boton boton--secundario" onClick={abrirAyuda}>
          Ver líneas de ayuda
        </button>
      </div>
    </section>
  );
}
