// Portada: abre con identidad visual cálida, una historia de ejemplo con gestos de apoyo,
// cómo funciona en tres pasos y acceso directo a psicólogos y líneas de ayuda.
import { Link, Navigate } from "react-router";
import { AvatarAlias } from "../componentes/AvatarAlias.tsx";
import { Icono } from "../componentes/Iconos.tsx";
import { useAbrirAyuda } from "../componentes/Plantilla.tsx";
import { useSesion } from "../sesion.tsx";

function HistoriaDeEjemplo() {
  return (
    <figure className="historia historia--portada" aria-label="Historia de ejemplo">
      <div className="historia__meta">
        <span className="historia__autor-bloque">
          <AvatarAlias nombre="NubeQuieta27" tamano="sm" />
          <span className="historia__autor-datos">
            <strong>NubeQuieta27</strong>
            <span className="historia__autor-sub">en Días grises · hace 2 horas</span>
          </span>
        </span>
        <span className="etiqueta">Ejemplo</span>
      </div>
      <blockquote className="historia__texto">
        Llevo semanas sin ganas de salir de la cama. Hoy me obligué a abrir la ventana y sentarme un rato al sol. No sé si
        sirve de algo, pero quería contárselo a alguien.
      </blockquote>
      <div className="reacciones" role="group" aria-label="Gestos de apoyo">
        {([["🫂", "Me identifico", 14], ["💚", "Te apoyo", 9], ["🌱", "Gracias por compartir", 5]] as const).map(([emoji, nombre, n]) => (
          <span key={nombre} className="reaccion" title={nombre}>
            <span className="reaccion__emoji" aria-hidden="true">
              {emoji}
            </span>
            <span className="visualmente-oculto">{nombre}: </span>
            <span className="reaccion__total">{n}</span>
          </span>
        ))}
      </div>
      <figcaption className="respuesta respuesta--portada">
        <AvatarAlias nombre="LagoTranquilo88" tamano="xs" />
        <span>
          <strong>LagoTranquilo88</strong> respondió: Abrir la ventana ya es algo. A mí también me ha pasado. Aquí estamos.
        </span>
      </figcaption>
    </figure>
  );
}

const PILARES = [
  {
    icono: "arroba" as const,
    titulo: "Eliges un alias",
    texto: "Sin nombre, correo ni teléfono. Nadie sabrá quién eres ni podrás ser rastreado por tus datos personales.",
  },
  {
    icono: "chispa" as const,
    titulo: "Escribes a tu manera",
    texto: "Antes de publicar, el sistema te ayuda a decir lo que sientes sin herir a nadie. Tú siempre decides.",
  },
  {
    icono: "corazon" as const,
    titulo: "Alguien te acompaña",
    texto: "Otras personas que han vivido algo parecido te leen, responden o te dejan un gesto de apoyo.",
  },
];

export function Portada() {
  const { yo, cargando } = useSesion();
  const abrirAyuda = useAbrirAyuda();
  if (!cargando && yo) return <Navigate to="/inicio" replace />;

  return (
    <div className="portada-pagina">
      <section className="portada">
        <div className="portada__texto">
          <span className="portada__insignia">
            <Icono nombre="verificado" tamano={15} />
            Comunidad anónima · Solo texto · Gratuita
          </span>
          <h1>Aquí se lee con cuidado.</h1>
          <p className="portada__entrada">
            Un espacio donde nuestras historias se encuentran: cuenta lo que te pasa sin decir quién eres y acompaña a quien lo cuenta.
          </p>
          <div className="acciones">
            <Link to="/registro" className="boton boton--grande">
              Crear mi cuenta anónima
              <Icono nombre="flecha" tamano={18} />
            </Link>
            <Link to="/entrar" className="boton boton--secundario boton--grande">
              Ya tengo cuenta
            </Link>
          </div>
          <ul className="portada__garantias" aria-label="Garantías de privacidad">
            <li>
              <Icono nombre="checkCirculo" tamano={16} />
              Sin correo ni teléfono
            </li>
            <li>
              <Icono nombre="checkCirculo" tamano={16} />
              14 espacios temáticos
            </li>
            <li>
              <Icono nombre="checkCirculo" tamano={16} />
              Psicólogos verificados
            </li>
          </ul>
        </div>

        <div className="portada__visual">
          <div className="portada__marco-imagen">
            <img
              src="/imagenes/portada-comunidad.webp"
              alt="Ventana luminosa rodeada de plantas donde se encuentran dos figuras de papel simbolizando historias compartidas"
              className="portada__ilustracion"
              fetchPriority="high"
              decoding="async"
            />
          </div>
          <div className="portada__historia-flotante">
            <HistoriaDeEjemplo />
          </div>
        </div>
      </section>

      <section className="portada-seccion" aria-labelledby="titulo-como-funciona">
        <div className="portada-seccion__cabecera">
          <span className="paso">Cómo funciona</span>
          <h2 id="titulo-como-funciona">Pensada para sentirte seguro desde el primer paso</h2>
        </div>
        <ol className="pasos">
          {PILARES.map((p) => (
            <li key={p.titulo} className="paso-tarjeta">
              <span className="paso-tarjeta__icono" aria-hidden="true">
                <Icono nombre={p.icono} tamano={22} />
              </span>
              <h3>{p.titulo}</h3>
              <p>{p.texto}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="portada-destacados" aria-label="Qué encontrarás en EntreNos">
        <article className="destacado-tarjeta">
          <img src="/imagenes/charla-comunidad.webp" alt="" aria-hidden="true" className="destacado-tarjeta__img" loading="lazy" decoding="async" />
          <div className="destacado-tarjeta__cuerpo">
            <span className="etiqueta">Acompañamiento profesional</span>
            <h3>Psicólogos verificados</h3>
            <p>Consulta el directorio público de profesionales cuya tarjeta revisó el equipo de EntreNos, junto a sus charlas abiertas.</p>
            <Link to="/psicologos" className="destacado-tarjeta__enlace">
              Explorar directorio
              <Icono nombre="flecha" tamano={16} />
            </Link>
          </div>
        </article>
        <article className="destacado-tarjeta">
          <img src="/imagenes/charla-calma.webp" alt="" aria-hidden="true" className="destacado-tarjeta__img" loading="lazy" decoding="async" />
          <div className="destacado-tarjeta__cuerpo">
            <span className="etiqueta">Espacio privado</span>
            <h3>Foros, charlas y «Solo para mí»</h3>
            <p>Además de 14 foros por tema y charlas con especialistas, cuentas con un cuaderno privado que nadie más puede leer.</p>
            <Link to="/registro" className="destacado-tarjeta__enlace">
              Empezar con mi alias
              <Icono nombre="flecha" tamano={16} />
            </Link>
          </div>
        </article>
      </section>

      <section className="franja-ayuda" aria-labelledby="titulo-franja-ayuda">
        <div className="franja-ayuda__texto">
          <span className="franja-ayuda__icono" aria-hidden="true">
            <Icono nombre="linea" tamano={22} />
          </span>
          <div>
            <h2 id="titulo-franja-ayuda">¿Estás pasando por un momento muy difícil?</h2>
            <p>Hay líneas que atienden ahora mismo, sin costo. También sin crear cuenta.</p>
          </div>
        </div>
        <button type="button" className="boton boton--ayuda-claro" onClick={abrirAyuda}>
          Ver líneas de ayuda
        </button>
      </section>
    </div>
  );
}
