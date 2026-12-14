// Marco inmersivo de acceso (Entrar, Registro y Recuperar):
// - En web (≥ 900 px): tarjeta luminosa de pantalla completa con vitrina pastel, foto en marco orgánico y burbujas de apoyo.
// - En móvil (< 900 px): cabecera escénica a sangre con botón «Explorar psicólogos» y hoja blanca redondeada estilo app.
import type { ReactNode } from "react";
import { Link, NavLink } from "react-router";
import { Icono } from "./Iconos.tsx";
import { LogoEntreNos } from "./LogoEntreNos.tsx";

type Props = {
  tituloVitrina?: string;
  descripcionVitrina?: string;
  mostrarToggleMovil?: boolean;
  children: ReactNode;
};

export function MarcoAcceso({
  tituloVitrina = "Un espacio real donde tus historias se escuchan.",
  descripcionVitrina = "Escribe con libertad desde tu alias, acompaña a otras personas sin juicios y encuentra orientación verificada.",
  mostrarToggleMovil = true,
  children,
}: Props) {
  return (
    <div className="acceso-escena">
      <div className="acceso-tarjeta">
        {/* Cabecera escénica exclusiva de móvil (estilo app nativa) */}
        <header className="acceso-movil-hero" aria-label="Bienvenida a EntreNos">
          <img
            src="/imagenes/login-movil-horizonte.webp"
            alt=""
            aria-hidden="true"
            className="acceso-movil-hero__img"
            decoding="async"
          />
          <div className="acceso-movil-hero__velo" aria-hidden="true" />
          <div className="acceso-movil-hero__superior">
            <Link to="/" className="acceso-movil-hero__pildora">
              Inicio
            </Link>
            <Link to="/psicologos" className="acceso-movil-hero__pildora">
              Ver psicólogos
            </Link>
          </div>
          <div className="acceso-movil-hero__marca">
            <LogoEntreNos variante="claro" tamano="lg" />
            <p className="acceso-movil-hero__lema">Un espacio donde nuestras historias se encuentran</p>
          </div>
        </header>

        {/* Columna izquierda luminosa (escritorio) */}
        <aside className="acceso-vitrina" aria-labelledby="titulo-vitrina-acceso">
          <div className="acceso-vitrina__visual">
            <div className="acceso-vitrina__burbujas" aria-hidden="true">
              <span className="acceso-burbuja">🫂 💚 🌱</span>
              <span className="acceso-burbuja acceso-burbuja--suave">✨ Aquí se lee con cuidado</span>
            </div>
            <div className="acceso-vitrina__marco">
              <img
                src="/imagenes/login-comunidad-luz.webp"
                alt="Personas conversando con calma y cercanía en una terraza luminosa"
                className="acceso-vitrina__foto"
                decoding="async"
              />
            </div>
          </div>

          <div className="acceso-vitrina__texto">
            <h2 id="titulo-vitrina-acceso">{tituloVitrina}</h2>
            <p>{descripcionVitrina}</p>
            <div className="acceso-vitrina__sellos" aria-label="Garantías de EntreNos">
              <span className="acceso-sello">
                <Icono nombre="verificado" tamano={16} />
                <span>
                  <strong>100% Anónimo</strong>
                  <small>Sin nombre, correo ni teléfono</small>
                </span>
              </span>
              <span className="acceso-sello">
                <Icono nombre="chispa" tamano={16} />
                <span>
                  <strong>Cuidado empático</strong>
                  <small>Filtro preventivo y líneas 24/7</small>
                </span>
              </span>
            </div>
          </div>

          <footer className="acceso-vitrina__pie">
            <span>EntreNos · No reemplaza la atención psicológica ni de emergencia.</span>
            <nav aria-label="Información legal">
              <Link to="/condiciones">Condiciones</Link>
              <Link to="/datos">Tus datos</Link>
            </nav>
          </footer>
        </aside>

        {/* Columna derecha blanca y limpia */}
        <section className="acceso-formulario">
          <div className="acceso-formulario__barra">
            <Link to="/" className="acceso-volver">
              ← Volver a la portada
            </Link>
            <Link to="/psicologos" className="acceso-volver">
              Psicólogos
            </Link>
          </div>

          {mostrarToggleMovil && (
            <nav className="acceso-movil-tabs" aria-label="Cambiar entre crear cuenta y entrar">
              <NavLink to="/registro" className={({ isActive }) => `acceso-movil-tab ${isActive ? "acceso-movil-tab--activa" : ""}`}>
                Crear cuenta
              </NavLink>
              <NavLink to="/entrar" className={({ isActive }) => `acceso-movil-tab ${isActive ? "acceso-movil-tab--activa" : ""}`}>
                Entrar
              </NavLink>
            </nav>
          )}

          <div className="acceso-formulario__interior">
            <div className="acceso-formulario__logo">
              <LogoEntreNos tamano="lg" />
            </div>

            {children}
          </div>

          <footer className="acceso-movil-pie">
            <p>EntreNos no reemplaza la atención psicológica ni de emergencia.</p>
            <nav aria-label="Enlaces legales">
              <Link to="/condiciones">Condiciones</Link>
              <Link to="/datos">Tus datos</Link>
            </nav>
          </footer>
        </section>
      </div>
    </div>
  );
}
