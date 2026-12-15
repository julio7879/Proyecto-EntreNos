// Inicio en 3 columnas (RF-44, D-49, D-61): barra lateral (navegación, canales, mis charlas y calendario) ·
// bienvenida ilustrada, check-in, novedades y foros · ayuda y psicólogos verificados.
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link, Navigate } from "react-router";
import type { CategoriaConForos, EventoPublico, Novedad, PsicologoPublico } from "../../../servidor/compartido/esquemas.ts";
import { IlustracionHistoria } from "../componentes/Ilustraciones.tsx";
import { api } from "../api.ts";
import { AvatarAlias } from "../componentes/AvatarAlias.tsx";
import { CheckIn } from "../componentes/CheckIn.tsx";
import { grupoDe, horaEvento } from "../componentes/Eventos.tsx";
import { fechaRelativa } from "../componentes/Historia.tsx";
import { Icono } from "../componentes/Iconos.tsx";
import { useAbrirAyuda, useMedia, useRanuraLateral } from "../componentes/Plantilla.tsx";
import { useSesion } from "../sesion.tsx";

const historias = (n: number) => (n === 0 ? "Aún sin historias" : n === 1 ? "1 historia" : `${n} historias`);

function partesFecha(iso: string) {
  const d = new Date(iso);
  const dia = d.toLocaleDateString("es-CO", { day: "numeric" });
  const mes = d.toLocaleDateString("es-CO", { month: "short" }).replace(".", "").toUpperCase();
  return { dia, mes };
}

function TarjetaNovedad({ n }: { n: Novedad }) {
  const [abierta, setAbierta] = useState(!n.sensible || n.esMia);
  return (
    <article className="historia historia--foro novedad">
      <div className="historia__meta">
        <span className="historia__autor-bloque">
          <AvatarAlias nombre={n.alias} tamano="sm" esPropio={n.esMia} />
          <span className="historia__autor-datos">
            <span className="historia__autor-linea">
              <strong>{n.alias}</strong>
              {n.esMia && <span className="etiqueta etiqueta--tu">tú</span>}
            </span>
            <span className="historia__autor-sub">
              en <Link to={`/foro/${n.foro.slug}`}>{n.foro.titulo}</Link>
            </span>
          </span>
        </span>
        <span className="historia__tiempo">
          {n.esEjemplo && <span className="etiqueta">Ejemplo</span>}{" "}
          <time dateTime={n.creadoEn}>{fechaRelativa(n.creadoEn)}</time>
        </span>
      </div>
      {abierta ? (
        <>
          <IlustracionHistoria id={n.ilustracion} />
          <p className="historia__texto">{n.contenido}</p>
        </>
      ) : (
        <div className="historia__plegada">
          <p>Esta historia habla de un momento muy difícil.</p>
          <button type="button" className="boton boton--secundario" onClick={() => setAbierta(true)}>
            Leer
          </button>
        </div>
      )}
      <div className="novedad__pie">
        <Link to={`/foro/${n.foro.slug}`} className="novedad__enlace">
          <Icono nombre="comentar" tamano={16} />
          Ir al foro para responder o acompañar
          <Icono nombre="flecha" tamano={15} />
        </Link>
      </div>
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
  const [selectorAbierto, setSelectorAbierto] = useState(false);
  const [fallo, setFallo] = useState(false);
  const ranura = useRanuraLateral();
  const escritorio = useMedia("(min-width: 1200px)");

  useEffect(() => {
    if (!yo) return;
    api<CategoriaConForos[]>("/categorias").then(setCategorias).catch(() => setFallo(true));
    api<Novedad[]>("/novedades").then(setNovedades).catch(() => setNovedades([]));
    api<EventoPublico[]>("/eventos").then(setEventos).catch(() => undefined);
    api<PsicologoPublico[]>("/psicologos")
      .then((lista) => setPsicologos([...lista].sort(() => Math.random() - 0.5).slice(0, 4)))
      .catch(() => undefined);
  }, [yo]);

  if (cargando) return <p>Cargando…</p>;
  if (!yo) return <Navigate to="/entrar" replace />;

  const misEventos = eventos.filter((e) => e.meApunte);
  const proximos = eventos.filter((e) => grupoDe(e.iniciaEn) !== "Más adelante").slice(0, 5);
  const forosDestacados = categorias ? categorias.flatMap((c) => c.foros.slice(0, 1).map((f) => ({ ...f, catSlug: c.slug }))) : [];

  const charlas = (
    <>
      <section className="caja" aria-labelledby="titulo-mis-eventos">
        <div className="caja__cabecera">
          <h2 id="titulo-mis-eventos">Mis charlas</h2>
          {misEventos.length > 0 && <span className="etiqueta">{misEventos.length}</span>}
        </div>
        {misEventos.length === 0 ? (
          <p className="ayuda-campo">Aún no te apuntaste a ninguna.</p>
        ) : (
          <ul className="mini-lista">
            {misEventos.map((e) => (
              <li key={e.id} className="mini-evento-simple">
                <Link to={`/eventos/${e.id}`}>{e.titulo}</Link>
                <span className="ayuda-campo">{grupoDe(e.iniciaEn)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="caja" aria-labelledby="titulo-calendario">
        <div className="caja__cabecera">
          <h2 id="titulo-calendario">Próximas charlas</h2>
          <Icono nombre="charlas" tamano={17} />
        </div>
        {proximos.length === 0 ? (
          <p className="ayuda-campo">No hay charlas en los próximos 7 días.</p>
        ) : (
          <ul className="mini-lista calendario-fichas">
            {proximos.map((e) => {
              const { dia, mes } = partesFecha(e.iniciaEn);
              return (
                <li key={e.id} className="calendario-ficha">
                  <span className="fecha-insignia" aria-hidden="true">
                    <strong>{dia}</strong>
                    <span>{mes}</span>
                  </span>
                  <span className="calendario-ficha__texto">
                    <Link to={`/eventos/${e.id}`}>{e.titulo}</Link>
                    <span className="calendario-ficha__hora">
                      {grupoDe(e.iniciaEn)}, {horaEvento(e.iniciaEn)}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
        <Link to="/eventos" className="caja__mas">
          Ver todas las charlas
          <Icono nombre="flecha" tamano={15} />
        </Link>
      </section>
    </>
  );

  return (
    <div className="inicio3">
      {escritorio && ranura ? (
        createPortal(<div className="ranura-inicio">{charlas}</div>, ranura)
      ) : (
        <aside className="inicio3__izq" aria-label="Tus charlas">
          {charlas}
        </aside>
      )}

      {/* Centro: bienvenida ilustrada, barra rápida, check-in, novedades y foros */}
      <section className="inicio3__centro" aria-labelledby="titulo-inicio">
        <header className="hero-feed">
          <img src="/imagenes/banner-comunidad.webp" alt="" aria-hidden="true" className="hero-feed__img" fetchPriority="high" decoding="async" />
          <div className="hero-feed__velo" aria-hidden="true" />
          <div className="hero-feed__contenido">
            <span className="hero-feed__etiqueta">Tu comunidad anónima</span>
            <h1 id="titulo-inicio">Hola, {yo.alias}</h1>
            <p className="hero-feed__texto">
              Un espacio tranquilo para leer historias reales, compartir a tu ritmo y acompañar sin juicios.
            </p>
            <div className="acciones">
              <a href="#explorar-foros" className="boton boton--compacto">
                Explorar foros
              </a>
              {yo.rol === "usuario" && (
                <Link to="/solo-para-mi" className="boton boton--secundario boton--compacto">
                  <Icono nombre="privado" tamano={16} />
                  Solo para mí
                </Link>
              )}
            </div>
          </div>
        </header>

        {yo.estadoPsicologo === "PENDIENTE" && (
          <p className="aviso">
            <span className="estado estado--pendiente">En espera</span> Tu solicitud de psicólogo/a está en espera de que la administración la valide. Mientras tanto puedes leer los foros. Cuando
            verifiquen tu tarjeta podrás responder con tu insignia y aparecerás en el directorio. <Link to="/cuenta">Ver el estado</Link>
          </p>
        )}
        {yo.estadoPsicologo === "RECHAZADO" && <p className="aviso">Tu solicitud de verificación no fue aprobada. Puedes leer los foros, pero no responder como psicólogo/a. <Link to="/cuenta">Ver el motivo</Link></p>}
        {yo.estadoPsicologo === "VERIFICADO" && (
          <p className="aviso aviso--exito">Tu cuenta está verificada: puedes responder con tu insignia, también en historias publicadas con aviso de cuidado, proponer charlas y poner cuentas <Link to="/seguimiento">en seguimiento</Link>.</p>
        )}

        {yo.rol === "usuario" && forosDestacados.length > 0 && (
          <div className="compositor-rapido">
            <button
              type="button"
              className="compositor-rapido__disparador"
              aria-expanded={selectorAbierto}
              onClick={() => setSelectorAbierto((v) => !v)}
            >
              <AvatarAlias nombre={yo.alias} tamano="sm" esPropio />
              <span className="compositor-rapido__placeholder">Comparte una historia en el espacio que prefieras…</span>
              <span className="compositor-rapido__mas" aria-hidden="true">
                <Icono nombre={selectorAbierto ? "cerrar" : "mas"} tamano={18} />
              </span>
            </button>
            {selectorAbierto && (
              <div className="compositor-rapido__destinos">
                <p className="ayuda-campo">Elige un foro para empezar a escribir:</p>
                <div className="compositor-rapido__chips">
                  {forosDestacados.map((f) => (
                    <Link key={f.id} to={`/foro/${f.slug}`} className={`chip-categoria chip-categoria--enlace cat--${f.catSlug}`}>
                      {f.titulo}
                    </Link>
                  ))}
                  <a href="#explorar-foros" className="chip-categoria chip-categoria--enlace">
                    Ver todos los foros
                  </a>
                </div>
              </div>
            )}
          </div>
        )}

        {yo.rol === "usuario" && categorias && <CheckIn categorias={categorias} />}

        <div className="seccion-feed-cabecera">
          <h2>Novedades de la comunidad</h2>
          {novedades && novedades.length > 0 && <span className="etiqueta">{novedades.length} recientes</span>}
        </div>
        <div className="historias historias--novedades">
          {novedades?.length === 0 && <p className="vacio">Todavía no hay historias. Puedes ser la primera persona en contar la tuya.</p>}
          {novedades?.map((n) => <TarjetaNovedad key={n.id} n={n} />)}
        </div>

        <div id="explorar-foros" className="seccion-feed-cabecera inicio3__foros">
          <h2>Explora los foros</h2>
          {categorias && <span className="etiqueta">{categorias.reduce((s, c) => s + c.foros.length, 0)} espacios</span>}
        </div>
        {fallo && <p className="aviso aviso--advertencia">No pudimos cargar los foros ahora. Inténtalo de nuevo en un momento.</p>}
        {categorias?.map((c) => (
          <section key={c.id} className={`categoria cat--${c.slug}`} aria-labelledby={`cat-${c.slug}`}>
            <div className="categoria__cabecera">
              <h3 id={`cat-${c.slug}`}>{c.nombre}</h3>
              <span className="categoria__total">{c.foros.length} foros</span>
            </div>
            <p className="categoria__descripcion">{c.descripcion}</p>
            <ul className="foros">
              {c.foros.map((f) => (
                <li key={f.id}>
                  <Link to={`/foro/${f.slug}`} className="foro-enlace">
                    <span className="foro-enlace__titulo">{f.titulo}</span>
                    <span className="foro-enlace__descripcion">{f.descripcion}</span>
                    <span className="foro-enlace__pie">
                      <span className="foro-enlace__conteo">{historias(f.historias)}</span>
                      <Icono nombre="flecha" tamano={15} className="foro-enlace__flecha" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </section>

      {/* Columna derecha: ayuda y psicólogos */}
      <aside className="inicio3__der" aria-label="Ayuda y profesionales">
        <section className="caja caja--ayuda" aria-labelledby="titulo-ayuda-inicio">
          <div className="caja--ayuda__cabecera">
            <span className="caja--ayuda__icono" aria-hidden="true">
              <Icono nombre="linea" tamano={18} />
            </span>
            <h2 id="titulo-ayuda-inicio">¿Necesitas hablar con alguien?</h2>
          </div>
          <p>Hay líneas que atienden ahora mismo, sin costo. Nadie sabrá quién eres.</p>
          <button type="button" className="boton boton--ancho" onClick={abrirAyuda}>
            Ver líneas de ayuda
          </button>
        </section>

        <section className="caja" aria-labelledby="titulo-psicologos-inicio">
          <div className="caja__cabecera">
            <h2 id="titulo-psicologos-inicio">Psicólogos verificados</h2>
            <Icono nombre="verificado" tamano={17} />
          </div>
          {psicologos.length === 0 ? (
            <p className="ayuda-campo">Pronto habrá profesionales en el directorio.</p>
          ) : (
            <ul className="mini-lista lista-miembros">
              {psicologos.map((p) => (
                <li key={p.alias} className="miembro-fila">
                  <AvatarAlias nombre={p.nombre} tamano="sm" verificado />
                  <span className="miembro-fila__datos">
                    <Link to={`/psicologos/${encodeURIComponent(p.alias)}`} className="miembro-fila__nombre">
                      {p.nombre}
                    </Link>
                    <span className="mini-lista__detalle">
                      {p.especialidad} · {p.ciudad}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
          <Link to="/psicologos" className="caja__mas">
            Ver directorio completo
            <Icono nombre="flecha" tamano={15} />
          </Link>
        </section>
      </aside>
    </div>
  );
}
