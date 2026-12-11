// Foro (RF-08, RF-09) con publicación filtrada (RF-13).
// Incluye la sugerencia de reescritura (RF-14), datos identificables (RF-15)
// y la decisión tras la crisis (RF-19, RF-20).
import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Link, Navigate, useParams } from "react-router";
import { TEXTO_MAX, TEXTO_MIN, type ForoDetalle, type RespuestaPublicar } from "../../../servidor/compartido/esquemas.ts";
import { api, FalloApi } from "../api.ts";
import { Historia } from "../componentes/Historia.tsx";
import { useAbrirAyuda } from "../componentes/Plantilla.tsx";
import { useSesion } from "../sesion.tsx";

type Aviso =
  | { tipo: "sugerencia"; motivo: string; sugerencia: string | null; idSugerencia: string | null }
  | { tipo: "crisis" }
  | { tipo: "guardado" }
  | { tipo: "datos"; tipos: string[] }
  | { tipo: "fallo"; mensaje: string }
  | null;

export function Foro() {
  const { slug = "" } = useParams();
  const { yo, cargando } = useSesion();
  const abrirAyuda = useAbrirAyuda();
  const id = useId();
  const editor = useRef<HTMLTextAreaElement>(null);
  const [detalle, setDetalle] = useState<ForoDetalle | null>(null);
  const [noExiste, setNoExiste] = useState(false);
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState<Aviso>(null);
  const [anuncio, setAnuncio] = useState("");
  const [confirmandoDescarte, setConfirmandoDescarte] = useState(false);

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

  const largo = texto.trim().length;
  const puedePublicar = largo >= TEXTO_MIN && largo <= TEXTO_MAX && !enviando && yo.rol === "usuario";

  async function publicar(e?: FormEvent, extra: { texto?: string; confirmacion?: "usar_sugerencia" | "publicar_con_aviso"; idSugerencia?: string } = {}) {
    e?.preventDefault();
    if (!detalle || (!puedePublicar && !extra.confirmacion)) return;
    setEnviando(true);
    setAviso(null);
    try {
      const r = await api<RespuestaPublicar>("/publicaciones", { metodo: "POST", cuerpo: { foroId: detalle.foro.id, texto: extra.texto ?? texto, confirmacion: extra.confirmacion, idSugerencia: extra.idSugerencia } });
      switch (r.estado) {
        case "publicada":
          setDetalle({ ...detalle, historias: [r.historia, ...detalle.historias] });
          setTexto("");
          setAnuncio(extra.confirmacion === "publicar_con_aviso" ? "Tu historia se publicó con un aviso de cuidado." : "Tu historia se publicó.");
          break;
        case "requiere_decision":
          setAviso({ tipo: "sugerencia", motivo: r.motivo, sugerencia: r.sugerencia, idSugerencia: r.idSugerencia });
          setAnuncio("Tu texto no se publicó todavía. Hay una sugerencia para revisarlo.");
          break;
        case "datos_identificables":
          setAviso({ tipo: "datos", tipos: r.tipos });
          break;
        case "crisis":
          // El panel de ayuda aparece primero; el texto sigue intacto en el editor (RN-07).
          setAviso({ tipo: "crisis" });
          abrirAyuda();
          break;
      }
    } catch (err) {
      setAviso({
        tipo: "fallo",
        mensaje: err instanceof FalloApi ? err.message : "No pudimos guardar esto ahora. Tu texto sigue aquí; inténtalo de nuevo en un momento.",
      });
    } finally {
      setEnviando(false);
    }
  }

  const volverAEditar = () => {
    setAviso(null);
    setConfirmandoDescarte(false);
    editor.current?.focus();
  };

  const descartar = () => {
    setTexto("");
    setAviso(null);
    setConfirmandoDescarte(false);
    editor.current?.focus();
  };

  async function guardarParaMi() {
    setEnviando(true);
    try {
      await api("/privados", { metodo: "POST", cuerpo: { contenido: texto } });
      setTexto("");
      setAviso({ tipo: "guardado" });
    } catch (err) {
      setAviso({ tipo: "fallo", mensaje: err instanceof FalloApi ? err.message : "No pudimos guardarlo ahora. Tu texto sigue aquí." });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="foro">
      <nav className="migas" aria-label="Estás en">
        <Link to="/inicio">Inicio</Link> <span aria-hidden="true">/</span> <span>{detalle.foro.categoria.nombre}</span>
      </nav>
      <header className="foro__cabecera">
        <h1>{detalle.foro.titulo}</h1>
        <p className="portada__entrada">{detalle.foro.descripcion}</p>
      </header>

      {yo.rol === "usuario" && (
        <form className="formulario pila editor" onSubmit={publicar} noValidate>
          <div className="campo">
            <label htmlFor={`${id}-texto`}>Cuéntalo a tu manera</label>
            <textarea
              id={`${id}-texto`}
              ref={editor}
              rows={5}
              value={texto}
              maxLength={TEXTO_MAX}
              aria-describedby={`${id}-contador`}
              onChange={(e) => setTexto(e.target.value)}
            />
            <span id={`${id}-contador`} className="ayuda-campo" aria-live="polite">
              {largo} / {TEXTO_MAX}
            </span>
          </div>

          <div aria-live="polite">
            {aviso?.tipo === "sugerencia" && (
              <div className="tarjeta-sugerencia">
                <h2>¿Lo decimos así?</h2>
                {aviso.sugerencia ? (
                  <>
                    <p>{aviso.motivo}</p>
                    <div className="comparacion">
                      <div>
                        <h3>Tu texto</h3>
                        <p className="tarjeta-sugerencia__texto">{texto}</p>
                      </div>
                      <div>
                        <h3>Sugerencia</h3>
                        <p className="tarjeta-sugerencia__texto">{aviso.sugerencia}</p>
                      </div>
                    </div>
                  </>
                ) : (
                  <p>Este mensaje podría herir a alguien y no encontramos cómo suavizarlo. ¿Quieres escribirlo de otra forma?</p>
                )}
                {confirmandoDescarte ? (
                  <div className="acciones">
                    <span>¿Seguro que quieres borrar tu texto?</span>
                    <button type="button" className="boton boton--secundario" onClick={descartar}>
                      Sí, borrarlo
                    </button>
                    <button type="button" className="boton boton--texto" onClick={() => setConfirmandoDescarte(false)}>
                      No, conservarlo
                    </button>
                  </div>
                ) : (
                  <div className="acciones">
                    {aviso.sugerencia && aviso.idSugerencia && (
                      <button
                        type="button"
                        className="boton"
                        disabled={enviando}
                        onClick={() => publicar(undefined, { texto: aviso.sugerencia!, confirmacion: "usar_sugerencia", idSugerencia: aviso.idSugerencia! })}
                      >
                        Usar sugerencia
                      </button>
                    )}
                    <button type="button" className="boton boton--secundario" onClick={volverAEditar}>
                      Volver a editar
                    </button>
                    <button type="button" className="boton boton--texto" onClick={() => setConfirmandoDescarte(true)}>
                      Descartar
                    </button>
                  </div>
                )}
              </div>
            )}
            {aviso?.tipo === "crisis" && (
              <div className="tarjeta-decision">
                <h2>¿Qué quieres hacer con lo que escribiste?</h2>
                <p>Tu texto sigue aquí. Tú decides.</p>
                <div className="acciones acciones--columna">
                  <button
                    type="button"
                    className="boton boton--secundario"
                    disabled={enviando}
                    onClick={() => publicar(undefined, { confirmacion: "publicar_con_aviso" })}
                  >
                    Publicarlo con un aviso de cuidado
                  </button>
                  <button type="button" className="boton boton--secundario" disabled={enviando} onClick={guardarParaMi}>
                    Guardarlo solo para mí
                  </button>
                  <button type="button" className="boton boton--texto" onClick={volverAEditar}>
                    Seguir editando
                  </button>
                </div>
                <button type="button" className="boton boton--texto" onClick={abrirAyuda}>
                  Ver otra vez las líneas de ayuda
                </button>
              </div>
            )}
            {aviso?.tipo === "guardado" && (
              <p className="aviso">
                Guardado. Solo tú puedes verlo en <Link to="/solo-para-mi">Solo para mí</Link>.
              </p>
            )}
            {aviso?.tipo === "datos" && (
              <p className="aviso">
                Encontramos {aviso.tipos.join(" y ")}. Para cuidar a todas las personas, retíralo antes de publicar.
              </p>
            )}
            {aviso?.tipo === "fallo" && <p className="aviso">{aviso.mensaje}</p>}
          </div>

          <div className="acciones">
            <button className="boton" disabled={!puedePublicar}>
              {enviando ? "Revisando con cuidado…" : "Publicar"}
            </button>
            <span className="ayuda-campo">Antes de publicar, el sistema revisa el texto sin saber quién eres.</span>
          </div>
        </form>
      )}

      <p className="visualmente-oculto" role="status">
        {anuncio}
      </p>

      <section className="historias" aria-label="Historias">
        {detalle.historias.length === 0 ? (
          <p className="vacio">Todavía no hay historias aquí. Si quieres, puedes ser la primera persona en contar la tuya.</p>
        ) : (
          detalle.historias.map((h) => <Historia key={h.id} historia={h} />)
        )}
      </section>
    </div>
  );
}
