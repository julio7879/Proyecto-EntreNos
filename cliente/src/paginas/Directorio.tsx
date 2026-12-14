// Directorio de psicólogos verificados (RF-31, RN-11, RN-12). Público, sin sesión.
import { useEffect, useId, useState } from "react";
import { Link } from "react-router";
import type { PsicologoDirectorio } from "../../../servidor/compartido/esquemas.ts";
import { api } from "../api.ts";
import { AvatarAlias } from "../componentes/AvatarAlias.tsx";
import { BotonSeguir } from "../componentes/BotonSeguir.tsx";
import { useSesion } from "../sesion.tsx";
import { Icono } from "../componentes/Iconos.tsx";

const CIUDADES_RAPIDAS = ["Bogotá", "Cúcuta", "Medellín"] as const;

export function Directorio() {
  const id = useId();
  const [ciudad, setCiudad] = useState("");
  const { yo } = useSesion();
  const [lista, setLista] = useState<PsicologoDirectorio[] | null>(null);

  useEffect(() => {
    const limpio = ciudad.trim();
    const cargar = () => {
      api<PsicologoDirectorio[]>(`/psicologos${limpio ? `?ciudad=${encodeURIComponent(limpio)}` : ""}`)
        .then(setLista)
        .catch(() => setLista([]));
    };
    if (!limpio) {
      cargar();
      return;
    }
    const t = setTimeout(cargar, 200);
    return () => clearTimeout(t);
  }, [ciudad, yo]);

  return (
    <div className="directorio-pagina">
      <header className="directorio-cabecera">
        <div>
          <span className="paso">Directorio público</span>
          <h1>Psicólogos verificados</h1>
          <p className="entradilla">
            Profesionales cuya tarjeta revisó el equipo de EntreNos. Si quieres hablar con alguno, tú decides si usar su contacto.
          </p>
        </div>
        <Link to="/psicologos/solicitud" className="boton boton--secundario">
          <Icono nombre="verificado" tamano={17} />
          Unirme como psicólogo/a
        </Link>
      </header>

      <div className="directorio-buscador">
        <div className="directorio-buscador__campo">
          <Icono nombre="buscar" tamano={18} className="directorio-buscador__icono" />
          <label htmlFor={id} className="visualmente-oculto">
            Filtrar por ciudad
          </label>
          <input
            id={id}
            type="search"
            placeholder="Filtrar por ciudad (por ejemplo, Bogotá o Cúcuta)…"
            value={ciudad}
            onChange={(e) => setCiudad(e.target.value)}
          />
        </div>
        <div className="directorio-buscador__chips" aria-label="Ciudades frecuentes">
          <button
            type="button"
            className={`filtro-chip ${ciudad === "" ? "filtro-chip--activo" : ""}`}
            onClick={() => setCiudad("")}
          >
            Todas
          </button>
          {CIUDADES_RAPIDAS.map((c) => (
            <button
              key={c}
              type="button"
              className={`filtro-chip ${ciudad.toLowerCase() === c.toLowerCase() ? "filtro-chip--activo" : ""}`}
              onClick={() => setCiudad(c)}
            >
              <Icono nombre="ubicacion" tamano={14} />
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="directorio-rejilla">
        <section aria-label="Listado de psicólogos">
          <ul className="directorio" aria-live="polite">
            {lista?.length === 0 && (
              <li className="vacio">No encontramos psicólogos verificados{ciudad.trim() ? ` en «${ciudad.trim()}»` : ""}.</li>
            )}
            {lista?.map((p) => (
              <li key={p.alias} className="tarjeta-psicologo tarjeta-psicologo--directorio">
                <div className="tarjeta-psicologo__franja">
                  <Icono nombre="checkCirculo" tamano={15} />
                  <span>Tarjeta profesional verificada por EntreNos</span>
                </div>
                <div className="tarjeta-psicologo__cuerpo">
                  <div className="tarjeta-psicologo__identidad">
                    <AvatarAlias nombre={p.nombre} tamano="lg" verificado fotoUrl={p.fotoUrl} />
                    <div className="tarjeta-psicologo__titulos">
                      <div className="tarjeta-psicologo__cabecera">
                        <h2>
                          <Link to={`/psicologos/${encodeURIComponent(p.alias)}`}>{p.nombre}</Link>
                        </h2>
                        {p.esEjemplo && <span className="etiqueta">Ejemplo</span>}
                      </div>
                      <p className="tarjeta-psicologo__ubicacion">
                        <Icono nombre="ubicacion" tamano={15} />
                        <span>{p.ciudad}</span>
                      </p>
                      <span className="insignia">Psicólogo/a verificado/a</span>
                    </div>
                  </div>

                  <p className="tarjeta-psicologo__especialidad">{p.especialidad}</p>

                  <dl className="tarjeta-psicologo__datos">
                    <div>
                      <dt>Tarjeta profesional</dt>
                      <dd>{p.tarjetaProfesional}</dd>
                    </div>
                    <div>
                      <dt>Contacto</dt>
                      <dd>{p.contacto}</dd>
                    </div>
                  </dl>

                  <div className="tarjeta-psicologo__pie">
                    {yo && (
                      <BotonSeguir alias={p.alias} nombre={p.nombre} siguiendo={p.siguiendo} seguidores={p.seguidores} puedoSeguir={p.puedoSeguir} conSesion />
                    )}
                    <Link
                      to={`/psicologos/${encodeURIComponent(p.alias)}`}
                      className="boton boton--terciario boton--compacto boton--ancho"
                      aria-label={`Ver el perfil de ${p.nombre}`}
                    >
                      Ver perfil, presentación y charlas
                      <Icono nombre="flecha" tamano={15} />
                    </Link>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <aside className="directorio-lateral" aria-labelledby="titulo-directorio">
          <div className="mapa-tarjeta">
            <img
              src="/imagenes/directorio-mapa.webp"
              alt="Mapa estilizado de red de psicólogos verificados"
              className="mapa-tarjeta__imagen"
              loading="lazy"
              decoding="async"
            />
            <div className="mapa-tarjeta__pie">
              <strong>Red de acompañamiento verificado</strong>
              <span>{lista ? `${lista.length} ${lista.length === 1 ? "profesional visible" : "profesionales visibles"}` : "Cargando directorio…"}</span>
            </div>
          </div>

          <div className="panel-confianza">
            <h2 id="titulo-directorio">Antes de escribirles</h2>
            <p>Los psicólogos nunca te contactarán por EntreNos: aquí no hay mensajes privados.</p>
            <p>Lo que respondan en los foros es orientación general, no una consulta clínica.</p>
            <p>
              ¿Eres psicólogo/a? <Link to="/psicologos/solicitud">Solicita tu verificación</Link>.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
