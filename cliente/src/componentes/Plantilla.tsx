// Shell común (D-59): «Saltar al contenido», botón «Necesito ayuda ahora» (RF-18), barra superior,
// barra lateral desde 1200 px (por debajo se abre con «Menú»), contenido y pie con aviso legal (RF-37).
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router";
import { useSesion } from "../sesion.tsx";
import { Icono, type NombreIcono } from "./Iconos.tsx";
import { PanelAyuda, type ControlPanelAyuda } from "./PanelAyuda.tsx";

const ContextoAyuda = createContext<() => void>(() => undefined);
export const useAbrirAyuda = () => useContext(ContextoAyuda);

// Ranura de la barra lateral: el inicio coloca ahí «Mis charlas» y el calendario breve (D-61).
const ContextoRanura = createContext<HTMLElement | null>(null);
export const useRanuraLateral = () => useContext(ContextoRanura);

/** true mientras la consulta de medios se cumple; se actualiza al cambiar el ancho. */
export function useMedia(consulta: string): boolean {
  const [cumple, setCumple] = useState(() => typeof window !== "undefined" && window.matchMedia(consulta).matches);
  useEffect(() => {
    const m = window.matchMedia(consulta);
    const cambio = () => setCumple(m.matches);
    cambio();
    m.addEventListener("change", cambio);
    return () => m.removeEventListener("change", cambio);
  }, [consulta]);
  return cumple;
}

function Enlace({ a, icono, children }: { a: string; icono: NombreIcono; children: ReactNode }) {
  return (
    <li>
      <NavLink to={a} className="nav-lateral__enlace" end={a === "/inicio"}>
        <Icono nombre={icono} />
        <span>{children}</span>
      </NavLink>
    </li>
  );
}

export function Plantilla() {
  const panel = useRef<ControlPanelAyuda>(null);
  const abrirAyuda = () => panel.current?.abrir();
  const { yo, salir } = useSesion();
  const navegar = useNavigate();
  const ubicacion = useLocation();
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [ranura, setRanura] = useState<HTMLElement | null>(null);
  const botonMenu = useRef<HTMLButtonElement>(null);

  // Al cambiar de pantalla el menú se cierra.
  useEffect(() => setMenuAbierto(false), [ubicacion.pathname]);

  // Escape cierra el menú y devuelve el foco al botón que lo abrió.
  useEffect(() => {
    if (!menuAbierto) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector("dialog[open]")) {
        setMenuAbierto(false);
        botonMenu.current?.focus();
      }
    };
    document.addEventListener("keydown", tecla);
    return () => document.removeEventListener("keydown", tecla);
  }, [menuAbierto]);

  const cerrarSesion = async () => {
    await salir();
    navegar("/");
  };

  const botonDeMenu = (
    <button
      ref={botonMenu}
      type="button"
      className="boton boton--terciario barra-superior__menu"
      aria-expanded={menuAbierto}
      aria-controls="navegacion-principal"
      onClick={() => setMenuAbierto((v) => !v)}
    >
      <Icono nombre={menuAbierto ? "cerrar" : "menu"} />
      Menú
    </button>
  );

  return (
    <ContextoAyuda.Provider value={abrirAyuda}>
      <ContextoRanura.Provider value={ranura}>
        <a className="saltar" href="#contenido">
          Saltar al contenido
        </a>
        <button type="button" className="boton-ayuda" onClick={abrirAyuda}>
          Necesito ayuda ahora
        </button>

        <header className={yo ? "barra-superior barra-superior--con-sesion" : "barra-superior"}>
          <div className="barra-superior__interior">
            <Link to={yo ? "/inicio" : "/"} className="marca">
              <span className="marca__punto" aria-hidden="true" />
              EntreNos
            </Link>
            {yo ? (
              <>
                <Link to="/cuenta" className="barra-superior__alias">
                  <span className="visualmente-oculto">Mi cuenta: </span>
                  <span aria-hidden="true">Sesión anónima · </span>
                  <strong>{yo.alias}</strong>
                </Link>
                {botonDeMenu}
              </>
            ) : (
              <>
                {botonDeMenu}
                <nav
                  id="navegacion-principal"
                  className="nav-visitante"
                  aria-label="Principal"
                  data-abierto={menuAbierto || undefined}
                >
                  <NavLink to="/psicologos">Psicólogos</NavLink>
                  <NavLink to="/entrar">Entrar</NavLink>
                  <Link to="/registro" className="boton boton--secundario boton--compacto">
                    Crear cuenta
                  </Link>
                </nav>
              </>
            )}
          </div>
        </header>

        <div className={yo ? "shell shell--con-sesion" : "shell"}>
          {yo && (
            <aside id="navegacion-principal" className="barra-lateral" aria-label="Navegación" data-abierto={menuAbierto || undefined}>
              <nav className="nav-lateral" aria-label="Principal">
                <p className="nav-lateral__titulo" aria-hidden="true">
                  Navegación
                </p>
                <ul>
                  <Enlace a="/inicio" icono="inicio">
                    Inicio
                  </Enlace>
                  <Enlace a="/eventos" icono="charlas">
                    Charlas
                  </Enlace>
                  {yo.rol === "usuario" && (
                    <Enlace a="/solo-para-mi" icono="privado">
                      Solo para mí
                    </Enlace>
                  )}
                  <Enlace a="/psicologos" icono="verificado">
                    Psicólogos
                  </Enlace>
                  {(yo.rol === "admin" || yo.forosModerados.length > 0) && (
                    <Enlace a="/moderacion" icono="moderacion">
                      Moderación
                    </Enlace>
                  )}
                  {yo.rol === "admin" && (
                    <Enlace a="/admin" icono="admin">
                      Administración
                    </Enlace>
                  )}
                </ul>
              </nav>
              <div className="barra-lateral__ranura" ref={setRanura} />
              <div className="barra-lateral__pie">
                <nav aria-label="Tu cuenta">
                <ul className="nav-lateral__secundaria">
                  <Enlace a="/cuenta" icono="cuenta">
                    Mi cuenta
                  </Enlace>
                  <li>
                    <button type="button" className="nav-lateral__enlace" onClick={cerrarSesion}>
                      <Icono nombre="salir" />
                      <span>Salir</span>
                    </button>
                  </li>
                </ul>
                </nav>
                <p className="barra-lateral__sesion">
                  Sesión anónima · <strong>{yo.alias}</strong>
                </p>
              </div>
            </aside>
          )}

          <div className="shell__principal">
            <main id="contenido" className="contenido" tabIndex={-1}>
              <Outlet />
            </main>
            <footer className="pie">
              <p>EntreNos no reemplaza la atención psicológica ni de emergencia.</p>
              <nav aria-label="Información legal">
                <Link to="/condiciones">Condiciones</Link>
                <Link to="/datos">Tus datos</Link>
              </nav>
            </footer>
          </div>
        </div>
        <PanelAyuda ref={panel} />
      </ContextoRanura.Provider>
    </ContextoAyuda.Provider>
  );
}
