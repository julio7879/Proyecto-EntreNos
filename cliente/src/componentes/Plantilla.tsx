// Estructura común: «Saltar al contenido», cabecera, contenido, pie con aviso legal (RF-37)
// y botón «Necesito ayuda ahora» en todas las pantallas (RF-18).
import { createContext, useContext, useRef } from "react";
import { Link, Outlet, useNavigate } from "react-router";
import { useSesion } from "../sesion.tsx";
import { SombrasDeHojas } from "./Ilustraciones.tsx";
import { PanelAyuda, type ControlPanelAyuda } from "./PanelAyuda.tsx";

const ContextoAyuda = createContext<() => void>(() => undefined);
export const useAbrirAyuda = () => useContext(ContextoAyuda);

export function Plantilla() {
  const panel = useRef<ControlPanelAyuda>(null);
  const abrirAyuda = () => panel.current?.abrir();
  const { yo, salir } = useSesion();
  const navegar = useNavigate();

  return (
    <ContextoAyuda.Provider value={abrirAyuda}>
      <SombrasDeHojas />
      <a className="saltar" href="#contenido">
        Saltar al contenido
      </a>
      <button type="button" className="boton-ayuda" onClick={abrirAyuda}>
        Necesito ayuda ahora
      </button>
      <header className="cabecera">
        <div className="cabecera__interior">
          <Link to={yo ? "/inicio" : "/"} className="marca">
            EntreNos
          </Link>
          <nav className="nav" aria-label="Principal">
            {yo ? (
              <>
                <Link to="/inicio">Inicio</Link>
                <Link to="/eventos">Charlas</Link>
                {yo.rol === "usuario" && <Link to="/solo-para-mi">Solo para mí</Link>}
                <Link to="/psicologos">Psicólogos</Link>
                {(yo.rol === "admin" || yo.forosModerados.length > 0) && <Link to="/moderacion">Moderación</Link>}
                {yo.rol === "admin" && <Link to="/admin">Administración</Link>}
                <Link to="/cuenta" className="nav__alias">Mi cuenta ({yo.alias})</Link>
                <button
                  type="button"
                  className="boton boton--texto"
                  onClick={async () => {
                    await salir();
                    navegar("/");
                  }}
                >
                  Salir
                </button>
              </>
            ) : (
              <>
                <Link to="/psicologos">Psicólogos</Link>
                <Link to="/entrar">Entrar</Link>
                <Link to="/registro" className="boton boton--secundario">
                  Crear cuenta
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>
      <main id="contenido" className="contenido" tabIndex={-1}>
        <Outlet />
      </main>
      <footer className="pie">
        <div className="pie__interior">
          <p>EntreNos no reemplaza la atención psicológica ni de emergencia.</p>
          <nav aria-label="Información legal">
            <Link to="/condiciones">Condiciones</Link>
            <Link to="/datos">Tus datos</Link>
          </nav>
        </div>
      </footer>
      <PanelAyuda ref={panel} />
    </ContextoAyuda.Provider>
  );
}
