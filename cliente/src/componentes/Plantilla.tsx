// Shell común (D-59): «Saltar al contenido», botón «Necesito ayuda ahora» (RF-18), barra superior con logo y buscador,
// barra lateral desde 1200 px con navegación y canales por foro, contenido y pie con aviso legal (RF-37).
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router";
import type { CategoriaConForos, Yo } from "../../../servidor/compartido/esquemas.ts";
import { api } from "../api.ts";
import { useSesion } from "../sesion.tsx";
import { AvatarAlias } from "./AvatarAlias.tsx";
import { Campana } from "./Campana.tsx";
import { Icono, type NombreIcono } from "./Iconos.tsx";
import { LogoEntreNos } from "./LogoEntreNos.tsx";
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

/** D-96: la barra dice qué tipo de cuenta tiene la sesión; las personas de la comunidad siguen siendo anónimas. */
function etiquetaRol(yo: Yo): string {
  if (yo.rol === "admin") return "Administración";
  if (yo.rol === "psicologo") {
    if (yo.estadoPsicologo === "VERIFICADO") return "Psicólogo/a verificado/a";
    if (yo.estadoPsicologo === "RECHAZADO") return "Psicólogo/a · no verificado/a";
    return "Psicólogo/a · en espera de validación";
  }
  return "Sesión anónima";
}

function Enlace({ a, icono, children }: { a: string; icono: NombreIcono; children: ReactNode }) {
  return (
    <li>
      <NavLink to={a} className="nav-lateral__enlace" end={a === "/inicio"}>
        <Icono nombre={icono} tamano={19} />
        <span>{children}</span>
      </NavLink>
    </li>
  );
}

function BuscadorComunidad({ categorias }: { categorias: CategoriaConForos[] }) {
  const [consulta, setConsulta] = useState("");
  const [abierto, setAbierto] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  const navegar = useNavigate();

  const resultados = useMemo(() => {
    const q = consulta.trim().toLowerCase();
    if (!q) return [];
    return categorias.flatMap((c) =>
      c.foros
        .filter((f) => `${f.titulo} ${f.descripcion} ${c.nombre}`.toLowerCase().includes(q))
        .map((f) => ({ ...f, categoriaNombre: c.nombre, categoriaSlug: c.slug })),
    ).slice(0, 6);
  }, [categorias, consulta]);

  useEffect(() => {
    const cerrarSiFuera = (e: MouseEvent) => {
      if (caja.current && !caja.current.contains(e.target as Node)) setAbierto(false);
    };
    document.addEventListener("mousedown", cerrarSiFuera);
    return () => document.removeEventListener("mousedown", cerrarSiFuera);
  }, []);

  return (
    <div className="buscador-global" ref={caja}>
      <Icono nombre="buscar" tamano={17} className="buscador-global__icono" />
      <label htmlFor="buscador-foros" className="visualmente-oculto">
        Buscar foros por tema
      </label>
      <input
        id="buscador-foros"
        type="search"
        className="buscador-global__input"
        placeholder="Buscar foros o temas…"
        value={consulta}
        onFocus={() => setAbierto(true)}
        onChange={(e) => {
          setConsulta(e.target.value);
          setAbierto(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            setAbierto(false);
            setConsulta("");
          } else if (e.key === "Enter" && resultados[0]) {
            e.preventDefault();
            navegar(`/foro/${resultados[0].slug}`);
            setAbierto(false);
            setConsulta("");
          }
        }}
      />
      {abierto && consulta.trim().length > 0 && (
        <div className="buscador-global__panel" role="listbox" aria-label="Resultados de foros">
          {resultados.length === 0 ? (
            <p className="buscador-global__vacio">No encontramos un foro con «{consulta.trim()}».</p>
          ) : (
            <ul>
              {resultados.map((f) => (
                <li key={f.id}>
                  <Link
                    to={`/foro/${f.slug}`}
                    className={`buscador-global__item cat--${f.categoriaSlug}`}
                    onClick={() => {
                      setAbierto(false);
                      setConsulta("");
                    }}
                  >
                    <span className="buscador-global__punto" aria-hidden="true" />
                    <span className="buscador-global__texto">
                      <strong>{f.titulo}</strong>
                      <span>{f.categoriaNombre}</span>
                    </span>
                    <span className="buscador-global__conteo">{f.historias}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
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
  const [categorias, setCategorias] = useState<CategoriaConForos[]>([]);
  const botonMenu = useRef<HTMLButtonElement>(null);

  const esRutaAcceso =
    !yo && (ubicacion.pathname === "/entrar" || ubicacion.pathname === "/registro" || ubicacion.pathname === "/recuperar");

  // Carga los foros para la navegación rápida en barra lateral y el buscador global.
  useEffect(() => {
    if (!yo) {
      setCategorias([]);
      return;
    }
    api<CategoriaConForos[]>("/categorias").then(setCategorias).catch(() => undefined);
  }, [yo]);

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
      <Icono nombre={menuAbierto ? "cerrar" : "menu"} tamano={19} />
      Menú
    </button>
  );

  return (
    <ContextoAyuda.Provider value={abrirAyuda}>
      <ContextoRanura.Provider value={ranura}>
        <a className="saltar" href="#contenido">
          Saltar al contenido
        </a>
        <button type="button" className={esRutaAcceso ? "boton-ayuda boton-ayuda--acceso" : "boton-ayuda"} onClick={abrirAyuda}>
          <Icono nombre="corazon" tamano={18} />
          Necesito ayuda ahora
        </button>

        {!esRutaAcceso && (
          <header className={yo ? "barra-superior barra-superior--con-sesion" : "barra-superior"}>
            <div className="barra-superior__interior">
              <Link to={yo ? "/inicio" : "/"} className="marca" aria-label="EntreNos, ir al inicio">
                <LogoEntreNos tamano="sm" conLema={!yo} />
              </Link>

              {yo ? (
                <>
                  <BuscadorComunidad categorias={categorias} />
                  <div className="barra-superior__utilidades">
                    <Campana />
                    <Link to="/eventos" className="barra-superior__icono" title="Charlas y encuentros" aria-label="Charlas y encuentros">
                      <Icono nombre="charlas" tamano={19} />
                    </Link>
                    {yo.rol === "usuario" && (
                      <Link to="/solo-para-mi" className="barra-superior__icono" title="Solo para mí" aria-label="Solo para mí">
                        <Icono nombre="privado" tamano={19} />
                      </Link>
                    )}
                    <Link to="/cuenta" className="barra-superior__alias">
                      <AvatarAlias nombre={yo.alias} tamano="xs" enLinea esPropio />
                      <span className="visualmente-oculto">Mi cuenta: </span>
                      <span className="barra-superior__alias-texto">
                        <strong>{yo.alias}</strong>
                        <span className="barra-superior__alias-rol" aria-hidden="true">
                          {etiquetaRol(yo)}
                        </span>
                      </span>
                    </Link>
                    {botonDeMenu}
                  </div>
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
                    <Link to="/registro" className="boton boton--compacto">
                      Crear cuenta
                    </Link>
                  </nav>
                </>
              )}
            </div>
          </header>
        )}

        <div className={yo ? "shell shell--con-sesion" : esRutaAcceso ? "shell shell--acceso" : "shell"}>
          {yo && (
            <aside id="navegacion-principal" className="barra-lateral" aria-label="Navegación" data-abierto={menuAbierto || undefined}>
              <nav className="nav-lateral" aria-label="Principal">
                <p className="nav-lateral__titulo" aria-hidden="true">
                  Comunidad
                </p>
                <ul>
                  <Enlace a="/inicio" icono="inicio">
                    Inicio
                  </Enlace>
                  <Enlace a="/eventos" icono="charlas">
                    Charlas
                  </Enlace>
                  {/* D-96: herramientas personales; la cuenta de administración no las usa. */}
                  {yo.rol !== "admin" && (
                    <>
                      <Enlace a="/juegos" icono="chispa">
                        Juegos
                      </Enlace>
                      <Enlace a="/calma" icono="corazon">
                        Calma
                      </Enlace>
                      <Enlace a="/diario" icono="escribir">
                        Mi diario
                      </Enlace>
                    </>
                  )}
                  {yo.rol !== "admin" && (
                    <Enlace a="/cartas" icono="comentar">
                      Cartas
                    </Enlace>
                  )}
                  {yo.rol === "usuario" && (
                    <Enlace a="/solo-para-mi" icono="privado">
                      Solo para mí
                    </Enlace>
                  )}
                  <Enlace a="/psicologos" icono="verificado">
                    Psicólogos
                  </Enlace>
                  {yo.rol === "psicologo" && yo.estadoPsicologo === "VERIFICADO" && (
                    <Enlace a="/seguimiento" icono="seguir">
                      En seguimiento
                    </Enlace>
                  )}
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

              {categorias.length > 0 && (
                <nav className="nav-canales" aria-label="Foros por categoría">
                  <p className="nav-lateral__titulo" aria-hidden="true">
                    Foros
                  </p>
                  <div className="nav-canales__grupos">
                    {categorias.map((c, idx) => (
                      <details
                        key={c.id}
                        className={`nav-canales__grupo cat--${c.slug}`}
                        open={idx < 2 || c.foros.some((f) => ubicacion.pathname === `/foro/${f.slug}`)}
                      >
                        <summary className="nav-canales__resumen">
                          <span className="nav-canales__punto" aria-hidden="true" />
                          <span>{c.nombre}</span>
                        </summary>
                        <ul className="nav-canales__lista">
                          {c.foros.map((f) => (
                            <li key={f.id}>
                              <NavLink to={`/foro/${f.slug}`} className="nav-canales__enlace">
                                <span className="nav-canales__nombre">{f.titulo}</span>
                                {f.historias > 0 && <span className="nav-canales__conteo">{f.historias}</span>}
                              </NavLink>
                            </li>
                          ))}
                        </ul>
                      </details>
                    ))}
                  </div>
                </nav>
              )}

              <div className="barra-lateral__ranura" ref={setRanura} />

              <div className="barra-lateral__pie">
                <div className="barra-lateral__perfil">
                  <AvatarAlias nombre={yo.alias} tamano="sm" esPropio />
                  <div className="barra-lateral__perfil-texto">
                    <strong>{yo.alias}</strong>
                    <span>Sesión anónima</span>
                  </div>
                </div>
                <nav aria-label="Tu cuenta">
                  <ul className="nav-lateral__secundaria">
                    <Enlace a="/cuenta" icono="cuenta">
                      Mi cuenta
                    </Enlace>
                    <li>
                      <button type="button" className="nav-lateral__enlace" onClick={cerrarSesion}>
                        <Icono nombre="salir" tamano={19} />
                        <span>Salir</span>
                      </button>
                    </li>
                  </ul>
                </nav>
              </div>
            </aside>
          )}

          <div className="shell__principal">
            <main id="contenido" className="contenido" tabIndex={-1}>
              <Outlet />
            </main>
            {!esRutaAcceso && (
              <footer className="pie">
                <div className="pie__marca">
                  <LogoEntreNos tamano="sm" soloIsotipo />
                  <p>EntreNos no reemplaza la atención psicológica ni de emergencia.</p>
                </div>
                <nav aria-label="Información legal">
                  <Link to="/condiciones">Condiciones</Link>
                  <Link to="/datos">Tus datos</Link>
                  <Link to="/psicologos">Directorio</Link>
                </nav>
              </footer>
            )}
          </div>
        </div>
        <PanelAyuda ref={panel} />
      </ContextoRanura.Provider>
    </ContextoAyuda.Provider>
  );
}
