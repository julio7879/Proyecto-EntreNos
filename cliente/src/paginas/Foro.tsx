// Foro (RF-08, RF-09) con publicación filtrada; las historias traen respuestas, reacciones y reportes.
import { useCallback, useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router";
import type { ForoDetalle, HistoriaPublica } from "../../../servidor/compartido/esquemas.ts";
import { api, FalloApi } from "../api.ts";
import { EditorConFiltro } from "../componentes/EditorConFiltro.tsx";
import { Historia } from "../componentes/Historia.tsx";
import { Icono } from "../componentes/Iconos.tsx";
import { useAbrirAyuda } from "../componentes/Plantilla.tsx";
import { useSesion } from "../sesion.tsx";

export function Foro() {
  const { slug = "" } = useParams();
  const { yo, cargando } = useSesion();
  const [detalle, setDetalle] = useState<ForoDetalle | null>(null);
  const [noExiste, setNoExiste] = useState(false);
  const [cargandoMas, setCargandoMas] = useState(false);
  const abrirAyuda = useAbrirAyuda();

  const cargar = useCallback(() => {
    setNoExiste(false);
    api<ForoDetalle>(`/foros/${encodeURIComponent(slug)}`)
      .then(setDetalle)
      .catch((e) => {
        if (e instanceof FalloApi && e.estado === 404) setNoExiste(true);
      });
  }, [slug]);

  useEffect(() => {
    if (yo) cargar();
  }, [yo, cargar]);

  if (cargando) return <p>Cargando…</p>;
  if (!yo) return <Navigate to="/entrar" replace />;
  if (noExiste)
    return (
      <section className="lectura">
        <h1>No encontramos este foro</h1>
        <Link to="/inicio">Volver al inicio</Link>
      </section>
    );
  if (!detalle) return <p>Cargando…</p>;

  // D-67: las historias llegan de 10 en 10.
  async function verMasHistorias() {
    if (!detalle) return;
    const ultima = detalle.historias.at(-1);
    if (!ultima) return;
    setCargandoMas(true);
    const mas = await api<ForoDetalle>(`/foros/${encodeURIComponent(slug)}?antesDe=${encodeURIComponent(ultima.creadoEn)}&antesId=${encodeURIComponent(ultima.id)}`).catch(() => null);
    setCargandoMas(false);
    if (!mas) return;
    setDetalle((d) => {
      if (!d) return d;
      const ya = new Set(d.historias.map((h) => h.id));
      return { ...d, historias: [...d.historias, ...mas.historias.filter((h) => !ya.has(h.id))], hayMas: mas.hayMas };
    });
  }

  return (
    <div className={`foro cat--${detalle.foro.categoria.slug}`}>
      <nav className="migas" aria-label="Estás en">
        <Link to="/inicio">Inicio</Link> <span aria-hidden="true">/</span> <span>{detalle.foro.categoria.nombre}</span>
      </nav>

      <header className="foro__cabecera foro-cabecera-tarjeta">
        <div className="foro-cabecera-tarjeta__superior">
          <div className="foro-cabecera-tarjeta__info">
            {/* La ruta de navegación ya nombra la categoría: la etiqueta es solo visual. */}
            <p className="chip-categoria" aria-hidden="true">
              {detalle.foro.categoria.nombre}
            </p>
            <h1>{detalle.foro.titulo}</h1>
            <p className="foro__descripcion">{detalle.foro.descripcion}</p>
          </div>
          {yo.rol === "usuario" && (
            <a href="#editor-foro" className="boton boton--compacto boton--calido">
              <Icono nombre="escribir" tamano={16} />
              Nueva historia
            </a>
          )}
        </div>
        <div className="foro-cabecera-tarjeta__meta">
          <span className="foro-tab-activa">
            Historias <span className="foro-tab-activa__num">{detalle.historias.length}</span>
          </span>
          <span className="foro-cabecera-tarjeta__nota">
            <Icono nombre="verificado" tamano={15} />
            Solo alias · Filtro preventivo activo
          </span>
        </div>
      </header>

      <aside className="foro-espacio-seguro" aria-label="Normas de este espacio">
        <span className="foro-espacio-seguro__icono" aria-hidden="true">
          <Icono nombre="corazon" tamano={18} />
        </span>
        <p>
          <strong>Espacio de cuidado.</strong> Aquí compartimos experiencias, estrategias y desahogos sin juicios. Cuida cómo respondes y no publiques datos personales.
        </p>
      </aside>

      {detalle.foro.categoria.slug === "prevencion-suicidio" && (
        <aside className="franja-ayuda franja-ayuda--foro" aria-labelledby="titulo-aviso-fijo">
          <div className="franja-ayuda__texto">
            <span className="franja-ayuda__icono" aria-hidden="true">
              <Icono nombre="linea" tamano={20} />
            </span>
            <div>
              <h2 id="titulo-aviso-fijo">Si estás pensando en hacerte daño, no estás solo/a</h2>
              <p>Hay líneas que atienden ahora mismo, sin costo. Puedes llamar y seguir aquí después.</p>
            </div>
          </div>
          <button type="button" className="boton boton--ayuda-claro" onClick={abrirAyuda}>
            Ver líneas de ayuda
          </button>
        </aside>
      )}

      {yo.rol === "usuario" && (
        <div id="editor-foro" className="formulario foro-compositor">
          <EditorConFiltro
            foroId={detalle.foro.id}
            etiqueta="Cuéntalo a tu manera"
            textoBoton="Publicar"
            alPublicar={(h) => setDetalle((d) => (d ? { ...d, historias: [h as HistoriaPublica, ...d.historias] } : d))}
          />
        </div>
      )}

      <section className="historias" aria-label="Historias">
        {detalle.historias.length === 0 ? (
          <p className="vacio">Todavía no hay historias aquí. Si quieres, puedes ser la primera persona en contar la tuya.</p>
        ) : (
          detalle.historias.map((h) => (
            <Historia key={h.id} historia={h} foroId={detalle.foro.id} />
          ))
        )}
        {detalle.hayMas && (
          <button type="button" className="boton boton--secundario ver-mas" onClick={verMasHistorias} disabled={cargandoMas}>
            {cargandoMas ? "Cargando…" : "Ver más historias"}
          </button>
        )}
      </section>
    </div>
  );
}
