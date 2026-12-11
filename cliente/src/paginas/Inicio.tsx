// Inicio en 3 columnas (RF-44, D-49): accesos, mis eventos y calendario · novedades y foros · ayuda y psicólogos.
// En pantallas estrechas se apila: novedades → calendario → ayuda → accesos.
import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router";
import type { CategoriaConForos, EventoPublico, Novedad, PsicologoPublico } from "../../../servidor/compartido/esquemas.ts";
import { api } from "../api.ts";
import { CheckIn } from "../componentes/CheckIn.tsx";
import { grupoDe, horaEvento } from "../componentes/Eventos.tsx";
import { fechaRelativa } from "../componentes/Historia.tsx";
import { Helecho } from "../componentes/Ilustraciones.tsx";
import { useAbrirAyuda } from "../componentes/Plantilla.tsx";
import { useSesion } from "../sesion.tsx";

const historias = (n: number) => (n === 0 ? "Aún sin historias" : n === 1 ? "1 historia" : `${n} historias`);

function TarjetaNovedad({ n }: { n: Novedad }) {
  const [abierta, setAbierta] = useState(!n.sensible || n.esMia);
  return (
    <article className="historia historia--foro novedad">
      <div className="historia__meta">
        <span>
          <strong>{n.alias}</strong> en <Link to={`/foro/${n.foro.slug}`}>{n.foro.titulo}</Link>
        </span>
        <span>
          {n.esEjemplo && <span className="etiqueta">Ejemplo</span>} <time dateTime={n.creadoEn}>{fechaRelativa(n.creadoEn)}</time>
        </span>
      </div>
      {abierta ? (
        <p className="historia__texto">{n.contenido}</p>
      ) : (
        <div className="historia__plegada">
          <p>Esta historia habla de un momento muy difícil.</p>
          <button type="button" className="boton boton--secundario" onClick={() => setAbierta(true)}>
            Leer
          </button>
        </div>
      )}
      <p className="novedad__ir">
        <Link to={`/foro/${n.foro.slug}`}>Ir al foro para responder o acompañar</Link>
      </p>
    </article>
  );
}

export function Inicio() {
  const { yo, cargando } = useSesion();
  const abrirAyuda = useAbrirAyuda();
  const [categorias, setCategorias] = useState<CategoriaConForos[] | null>(null);
  const [novedades, setNovedades] = useState<Novedad[] | null>(null);
  const [eventos, setEventos] = useState<EventoPublico[]>([]);
  const [psicologos, setPsicologos] = useState<PsicologoPublico[]>([]);
  const [fallo, setFallo] = useState(false);

  useEffect(() => {
    if (!yo) return;
    api<CategoriaConForos[]>("/categorias").then(setCategorias).catch(() => setFallo(true));
    api<Novedad[]>("/novedades").then(setNovedades).catch(() => setNovedades([]));
    api<EventoPublico[]>("/eventos").then(setEventos).catch(() => undefined);
    api<PsicologoPublico[]>("/psicologos")
      .then((lista) => setPsicologos([...lista].sort(() => Math.random() - 0.5).slice(0, 3)))
      .catch(() => undefined);
  }, [yo]);

  if (cargando) return <p>Cargando…</p>;
  if (!yo) return <Navigate to="/entrar" replace />;

  const misEventos = eventos.filter((e) => e.meApunte);
  const proximos = eventos.filter((e) => grupoDe(e.iniciaEn) !== "Más adelante").slice(0, 5);

  return (
    <div className="inicio3">
      {/* Columna izquierda: accesos, mis eventos y calendario */}
      <aside className="inicio3__izq" aria-label="Tus accesos y charlas">
        <section className="caja" aria-labelledby="titulo-mis-eventos">
          <h2 id="titulo-mis-eventos">Mis charlas</h2>
          {misEventos.length === 0 ? (
            <p className="ayuda-campo">Aún no te apuntaste a ninguna.</p>
          ) : (
            <ul className="mini-lista">
              {misEventos.map((e) => (
                <li key={e.id}>
                  <Link to={`/eventos/${e.id}`}>{e.titulo}</Link>
                  <span className="ayuda-campo"> ({grupoDe(e.iniciaEn).toLowerCase()})</span>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="caja" aria-labelledby="titulo-calendario">
          <h2 id="titulo-calendario">Calendario</h2>
          {proximos.length === 0 ? (
            <p className="ayuda-campo">No hay charlas en los próximos 7 días.</p>
          ) : (
            <ul className="mini-lista calendario">
              {proximos.map((e) => (
                <li key={e.id}>
                  <span className="calendario__cuando">
                    {grupoDe(e.iniciaEn)}, {horaEvento(e.iniciaEn)}
                  </span>
                  <Link to={`/eventos/${e.id}`}>{e.titulo}</Link>
                </li>
              ))}
            </ul>
          )}
          <Link to="/eventos" className="caja__mas">
            Ver todas las charlas
          </Link>
        </section>
        <nav className="caja" aria-label="Accesos">
          <h2>Accesos</h2>
          <ul className="mini-lista">
            {yo.rol === "usuario" && (
              <li>
                <Link to="/solo-para-mi">Solo para mí</Link>
              </li>
            )}
            <li>
              <Link to="/psicologos">Psicólogos verificados</Link>
            </li>
            <li>
              <Link to="/cuenta">Mi cuenta</Link>
            </li>
          </ul>
        </nav>
      </aside>

      {/* Centro: novedades y foros */}
      <section className="inicio3__centro" aria-labelledby="titulo-inicio">
        <h1 id="titulo-inicio">Hola, {yo.alias}</h1>
        {yo.estadoPsicologo === "PENDIENTE" && (
          <p className="aviso">Recibimos tu solicitud de psicólogo/a. Cuando el equipo verifique tu tarjeta podrás responder con tu insignia y aparecerás en el directorio.</p>
        )}
        {yo.estadoPsicologo === "RECHAZADO" && <p className="aviso">Tu solicitud de verificación no fue aprobada. Puedes leer los foros, pero no responder como psicólogo/a.</p>}
        {yo.estadoPsicologo === "VERIFICADO" && (
          <p className="aviso">Tu cuenta está verificada: puedes responder con tu insignia, también en historias publicadas con aviso de cuidado, y proponer charlas.</p>
        )}

        {yo.rol === "usuario" && categorias && <CheckIn categorias={categorias} />}

        <h2>Novedades de la comunidad</h2>
        <div className="historias historias--novedades">
          {novedades?.length === 0 && <p className="vacio">Todavía no hay historias. Puedes ser la primera persona en contar la tuya.</p>}
          {novedades?.map((n) => <TarjetaNovedad key={n.id} n={n} />)}
        </div>

        <h2 className="inicio3__foros">Explora los foros</h2>
        {fallo && <p className="aviso">No pudimos cargar los foros ahora. Inténtalo de nuevo en un momento.</p>}
        {categorias?.map((c) => (
          <section key={c.id} className="categoria" aria-labelledby={`cat-${c.slug}`}>
            <h3 id={`cat-${c.slug}`}>{c.nombre}</h3>
            <p className="categoria__descripcion">{c.descripcion}</p>
            <ul className="foros">
              {c.foros.map((f) => (
                <li key={f.id}>
                  <Link to={`/foro/${f.slug}`} className="foro-enlace">
                    <span className="foro-enlace__titulo">{f.titulo}</span>
                    <span className="foro-enlace__descripcion">{f.descripcion}</span>
                    <span className="foro-enlace__conteo">{historias(f.historias)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </section>

      {/* Columna derecha: ayuda y psicólogos */}
      <aside className="inicio3__der" aria-label="Ayuda y profesionales">
        <section className="panel-confianza" aria-labelledby="titulo-ayuda-inicio">
          <Helecho className="panel-confianza__helecho" curva />
          <h2 id="titulo-ayuda-inicio">¿Necesitas hablar con alguien?</h2>
          <p>Hay líneas que atienden ahora mismo, sin costo. Nadie sabrá quién eres.</p>
          <button type="button" className="boton" onClick={abrirAyuda}>
            Ver líneas de ayuda
          </button>
        </section>
        <section className="caja" aria-labelledby="titulo-psicologos-inicio">
          <h2 id="titulo-psicologos-inicio">Psicólogos verificados</h2>
          {psicologos.length === 0 ? (
            <p className="ayuda-campo">Pronto habrá profesionales en el directorio.</p>
          ) : (
            <ul className="mini-lista">
              {psicologos.map((p) => (
                <li key={p.alias}>
                  <strong>{p.nombre}</strong>
                  <span className="mini-lista__detalle">
                    {p.especialidad}, {p.ciudad}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <Link to="/psicologos" className="caja__mas">
            Ver directorio
          </Link>
        </section>
      </aside>
    </div>
  );
}
