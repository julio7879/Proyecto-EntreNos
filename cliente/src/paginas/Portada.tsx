// Portada (D-51): abre con lo más característico de EntreNos, una historia y los gestos de quien la lee.
import { Link, Navigate } from "react-router";
import { ArcoPatio } from "../componentes/Ilustraciones.tsx";
import { useAbrirAyuda } from "../componentes/Plantilla.tsx";
import { useSesion } from "../sesion.tsx";

function HistoriaDeEjemplo() {
  return (
    <figure className="historia" aria-label="Historia de ejemplo">
      <div className="historia__meta">
        <span>
          <strong>NubeQuieta27</strong> en Días grises
        </span>
        <span className="etiqueta">Ejemplo</span>
      </div>
      <blockquote className="historia__texto">
        Llevo semanas sin ganas de salir de la cama. Hoy me obligué a abrir la ventana y sentarme un rato al sol. No sé si
        sirve de algo, pero quería contárselo a alguien.
      </blockquote>
      <div className="reacciones" aria-label="Gestos de apoyo">
        <span className="reaccion">Me identifico 14</span>
        <span className="reaccion">Te apoyo 9</span>
        <span className="reaccion">Gracias por compartir 5</span>
      </div>
      <figcaption className="respuesta">
        <strong>LagoTranquilo88</strong> respondió: Abrir la ventana ya es algo. A mí también me ha pasado. Aquí estamos.
      </figcaption>
    </figure>
  );
}

export function Portada() {
  const { yo, cargando } = useSesion();
  const abrirAyuda = useAbrirAyuda();
  if (!cargando && yo) return <Navigate to="/inicio" replace />;

  return (
    <>
      <section className="portada">
        <div>
          <h1>Aquí se lee con cuidado.</h1>
          <p className="portada__entrada">
            Una comunidad para contar lo que te pasa sin decir quién eres, y para acompañar a quien lo cuenta.
          </p>
          <div className="acciones">
            <Link to="/registro" className="boton">
              Crear mi cuenta anónima
            </Link>
            <Link to="/entrar" className="boton boton--secundario">
              Ya tengo cuenta
            </Link>
          </div>
        </div>
        <div className="portada__visual">
          <ArcoPatio />
          <HistoriaDeEjemplo />
        </div>
      </section>

      <ol className="pasos">
        <li>
          <h3>Eliges un alias</h3>
          <p>Sin nombre, correo ni teléfono. Nadie sabrá quién eres.</p>
        </li>
        <li>
          <h3>Escribes a tu manera</h3>
          <p>Antes de publicar, el sistema te ayuda a decirlo sin herir a nadie. Tú decides.</p>
        </li>
        <li>
          <h3>Alguien te acompaña</h3>
          <p>Otras personas que han vivido algo parecido te leen, responden o te dejan un gesto de apoyo.</p>
        </li>
      </ol>

      <section className="franja-ayuda" aria-labelledby="titulo-franja-ayuda">
        <div>
          <h2 id="titulo-franja-ayuda">¿Estás pasando por un momento muy difícil?</h2>
          <p>Hay líneas que atienden ahora mismo, sin costo.</p>
        </div>
        <button type="button" className="boton boton--ayuda-claro" onClick={abrirAyuda}>
          Ver líneas de ayuda
        </button>
      </section>
    </>
  );
}
