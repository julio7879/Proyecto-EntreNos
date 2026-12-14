// Editor con filtro preventivo, usado para historias y respuestas.
// Sugerencia (RF-14), datos identificables (RF-15), crisis y decisión posterior (RF-17, RF-19, RF-20),
// límites de uso (RF-35). El texto nunca se pierde por el filtro (RN-06, RN-07).
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router";
import {
  NOMBRES_PREFERENCIA,
  PREFERENCIAS,
  TEXTO_MAX,
  TEXTO_MIN,
  type Preferencia,
  type HistoriaPublica,
  type RespuestaPublica,
  type RespuestaPublicar,
} from "../../../servidor/compartido/esquemas.ts";
import type { IdIlustracion } from "../../../servidor/compartido/ilustraciones.ts";
import { SelectorIlustracion } from "./Ilustraciones.tsx";
import { api, FalloApi } from "../api.ts";
import { useAbrirAyuda } from "./Plantilla.tsx";

type Aviso =
  | { tipo: "sugerencia"; motivo: string; sugerencia: string | null; idSugerencia: string | null }
  | { tipo: "crisis" }
  | { tipo: "guardado" }
  | { tipo: "datos"; tipos: string[] }
  | { tipo: "fallo"; mensaje: string }
  | null;

type Props = {
  foroId: string;
  padreId?: string;
  /** D-66: comentario al que se responde. */
  respondeAId?: string;
  /** Lleva el cursor al campo al abrirse (al tocar «Comentar» o «Responder»). */
  enfocar?: boolean;
  etiqueta: string;
  textoBoton: string;
  filas?: number;
  alPublicar: (publicada: HistoriaPublica | RespuestaPublica) => void;
  alCancelar?: () => void;
};

export function EditorConFiltro({ foroId, padreId, respondeAId, enfocar = false, etiqueta, textoBoton, filas = 5, alPublicar, alCancelar }: Props) {
  const abrirAyuda = useAbrirAyuda();
  const id = useId();
  const editor = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (enfocar) editor.current?.focus();
  }, [enfocar]);
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState<Aviso>(null);
  const [anuncio, setAnuncio] = useState("");
  const [confirmandoDescarte, setConfirmandoDescarte] = useState(false);
  const [preferencia, setPreferencia] = useState<Preferencia>("todo");
  const [ilustracion, setIlustracion] = useState<IdIlustracion | null>(null);

  const largo = texto.trim().length;
  const puedeEnviar = largo >= TEXTO_MIN && largo <= TEXTO_MAX && !enviando;

  async function enviar(
    e?: FormEvent,
    extra: { texto?: string; confirmacion?: "usar_sugerencia" | "publicar_con_aviso"; idSugerencia?: string } = {},
  ) {
    e?.preventDefault();
    if (!puedeEnviar && !extra.confirmacion) return;
    setEnviando(true);
    setAviso(null);
    setConfirmandoDescarte(false);
    try {
      const r = await api<RespuestaPublicar>("/publicaciones", {
        metodo: "POST",
        cuerpo: { foroId, padreId, respondeAId, texto: extra.texto ?? texto, preferencia: padreId ? undefined : preferencia, ilustracion: padreId ? undefined : (ilustracion ?? undefined), confirmacion: extra.confirmacion, idSugerencia: extra.idSugerencia },
      });
      switch (r.estado) {
        case "publicada":
          alPublicar(r.historia);
          setTexto("");
          setPreferencia("todo");
          setIlustracion(null);
          setAnuncio(extra.confirmacion === "publicar_con_aviso" ? "Se publicó con un aviso de cuidado." : "Se publicó.");
          break;
        case "requiere_decision":
          setAviso({ tipo: "sugerencia", motivo: r.motivo, sugerencia: r.sugerencia, idSugerencia: r.idSugerencia });
          setAnuncio("Tu texto no se publicó todavía. Hay una sugerencia para revisarlo.");
          break;
        case "datos_identificables":
          setAviso({ tipo: "datos", tipos: r.tipos });
          break;
        case "crisis":
          // El panel de ayuda aparece primero; el texto sigue intacto (RN-07).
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
    <form className="pila editor" onSubmit={enviar} noValidate>
      <div className="campo">
        <label htmlFor={`${id}-texto`}>{etiqueta}</label>
        <textarea
          id={`${id}-texto`}
          ref={editor}
          rows={filas}
          value={texto}
          maxLength={TEXTO_MAX}
          aria-describedby={`${id}-contador`}
          onChange={(e) => setTexto(e.target.value)}
        />
        <span id={`${id}-contador`} className="ayuda-campo" aria-live="polite">
          {largo} / {TEXTO_MAX}
        </span>
      </div>

      {!padreId && (
        <fieldset className="grupo preferencias">
          <legend>¿Qué te gustaría recibir?</legend>
          {PREFERENCIAS.map((p) => (
            <label key={p} className="opcion opcion--en-linea">
              <input type="radio" name={`${id}-preferencia`} value={p} checked={preferencia === p} onChange={() => setPreferencia(p)} />
              <span>{NOMBRES_PREFERENCIA[p]}</span>
            </label>
          ))}
        </fieldset>
      )}
      {!padreId && <SelectorIlustracion valor={ilustracion} alCambiar={setIlustracion} />}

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
                    onClick={() => enviar(undefined, { texto: aviso.sugerencia!, confirmacion: "usar_sugerencia", idSugerencia: aviso.idSugerencia! })}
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
                onClick={() => enviar(undefined, { confirmacion: "publicar_con_aviso" })}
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
          <p className="aviso aviso--exito">
            Guardado. Solo tú puedes verlo en <Link to="/solo-para-mi">Solo para mí</Link>.
          </p>
        )}
        {aviso?.tipo === "datos" && (
          <p className="aviso aviso--advertencia">Encontramos {aviso.tipos.join(" y ")}. Para cuidar a todas las personas, retíralo antes de publicar.</p>
        )}
        {aviso?.tipo === "fallo" && <p className="aviso aviso--advertencia">{aviso.mensaje}</p>}
      </div>

      <div className="acciones">
        <button className="boton" disabled={!puedeEnviar}>
          {enviando ? "Revisando con cuidado…" : textoBoton}
        </button>
        {alCancelar ? (
          <button type="button" className="boton boton--texto" onClick={alCancelar}>
            Cancelar
          </button>
        ) : (
          <span className="ayuda-campo">Antes de publicar, el sistema revisa el texto sin saber quién eres.</span>
        )}
      </div>
      <p className="visualmente-oculto" role="status">
        {anuncio}
      </p>
    </form>
  );
}
