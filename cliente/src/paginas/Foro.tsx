// Foro (RF-08, RF-09) con publicación filtrada; las historias traen respuestas, reacciones y reportes.
import { useCallback, useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router";
import type { ForoDetalle, HistoriaPublica, RespuestaPublica } from "../../../servidor/compartido/esquemas.ts";
import { api, FalloApi } from "../api.ts";
import { EditorConFiltro } from "../componentes/EditorConFiltro.tsx";
import { Historia } from "../componentes/Historia.tsx";
import { useAbrirAyuda } from "../componentes/Plantilla.tsx";
import { useSesion } from "../sesion.tsx";

export function Foro() {
  const { slug = "" } = useParams();
  const { yo, cargando } = useSesion();
  const [detalle, setDetalle] = useState<ForoDetalle | null>(null);
  const [noExiste, setNoExiste] = useState(false);
  const abrirAyuda = useAbrirAyuda();

  const cargar = useCallback(() => {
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

  const actualizarHistoria = (id: string, cambio: (h: HistoriaPublica) => HistoriaPublica) =>
    setDetalle((d) => (d ? { ...d, historias: d.historias.map((h) => (h.id === id ? cambio(h) : h)) } : d));

  return (
    <div className={`foro cat--${detalle.foro.categoria.slug}`}>
      <nav className="migas" aria-label="Estás en">
        <Link to="/inicio">Inicio</Link> <span aria-hidden="true">/</span> <span>{detalle.foro.categoria.nombre}</span>
      </nav>
      <header className="foro__cabecera">
        {/* La ruta de navegación ya nombra la categoría: la etiqueta es solo visual. */}
        <p className="chip-categoria" aria-hidden="true">
          {detalle.foro.categoria.nombre}
        </p>
        <h1>{detalle.foro.titulo}</h1>
        <p className="foro__descripcion">{detalle.foro.descripcion}</p>
      </header>

      {detalle.foro.categoria.slug === "prevencion-suicidio" && (
        <aside className="franja-ayuda franja-ayuda--foro" aria-labelledby="titulo-aviso-fijo">
          <div>
            <h2 id="titulo-aviso-fijo">Si estás pensando en hacerte daño, no estás solo/a</h2>
            <p>Hay líneas que atienden ahora mismo, sin costo. Puedes llamar y seguir aquí después.</p>
          </div>
          <button type="button" className="boton boton--ayuda-claro" onClick={abrirAyuda}>
            Ver líneas de ayuda
          </button>
        </aside>
      )}

      {yo.rol === "usuario" && (
        <div className="formulario">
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
            <Historia
              key={h.id}
              historia={h}
              foroId={detalle.foro.id}
              alResponder={(r: RespuestaPublica) => actualizarHistoria(h.id, (x) => ({ ...x, respuestas: [...x.respuestas, r] }))}
              alCambiarReacciones={(id, reacciones) =>
                actualizarHistoria(h.id, (x) =>
                  x.id === id
                    ? { ...x, reacciones }
                    : { ...x, respuestas: x.respuestas.map((r) => (r.id === id ? { ...r, reacciones } : r)) },
                )
              }
            />
          ))
        )}
      </section>
    </div>
  );
}
