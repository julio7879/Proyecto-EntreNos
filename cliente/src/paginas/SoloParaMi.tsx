// «Solo para mí» (RF-20): textos privados que nadie más puede ver.
import { useEffect, useId, useState } from "react";
import { Navigate } from "react-router";
import { TEXTO_MAX, type TextoPrivado } from "../../../servidor/compartido/esquemas.ts";
import { api } from "../api.ts";
import { fechaRelativa } from "../componentes/Historia.tsx";
import { Helecho } from "../componentes/Ilustraciones.tsx";
import { useSesion } from "../sesion.tsx";

function TextoEditable({ texto, alGuardar, alBorrar }: { texto: TextoPrivado; alGuardar: (c: string) => Promise<void>; alBorrar: () => Promise<void> }) {
  const [editando, setEditando] = useState(false);
  const [borrador, setBorrador] = useState(texto.contenido);
  const [confirmandoBorrado, setConfirmandoBorrado] = useState(false);
  const id = useId();

  return (
    <article className="historia historia--foro">
      <div className="historia__meta">
        <span>Solo tú lo ves</span>
        <time dateTime={texto.actualizadoEn}>{fechaRelativa(texto.actualizadoEn)}</time>
      </div>
      {editando ? (
        <div className="campo editor">
          <label htmlFor={id} className="visualmente-oculto">
            Editar texto
          </label>
          <textarea id={id} rows={4} value={borrador} maxLength={TEXTO_MAX} onChange={(e) => setBorrador(e.target.value)} />
          <div className="acciones">
            <button
              type="button"
              className="boton"
              disabled={!borrador.trim()}
              onClick={async () => {
                await alGuardar(borrador);
                setEditando(false);
              }}
            >
              Guardar cambios
            </button>
            <button type="button" className="boton boton--texto" onClick={() => { setBorrador(texto.contenido); setEditando(false); }}>
              Cancelar
            </button>
          </div>
        </div>
      ) : (
        <p className="historia__texto">{texto.contenido}</p>
      )}
      {!editando && (
        <div className="acciones historia__acciones">
          {confirmandoBorrado ? (
            <>
              <span>¿Borrarlo para siempre?</span>
              <button type="button" className="boton boton--secundario" onClick={alBorrar}>
                Sí, borrarlo
              </button>
              <button type="button" className="boton boton--texto" onClick={() => setConfirmandoBorrado(false)}>
                No
              </button>
            </>
          ) : (
            <>
              <button type="button" className="boton boton--texto" onClick={() => setEditando(true)}>
                Editar
              </button>
              <button type="button" className="boton boton--texto" onClick={() => setConfirmandoBorrado(true)}>
                Borrar
              </button>
            </>
          )}
        </div>
      )}
    </article>
  );
}

export function SoloParaMi() {
  const { yo, cargando } = useSesion();
  const [textos, setTextos] = useState<TextoPrivado[] | null>(null);
  const [nuevo, setNuevo] = useState("");
  const id = useId();

  useEffect(() => {
    if (yo) api<TextoPrivado[]>("/privados").then(setTextos).catch(() => setTextos([]));
  }, [yo]);

  if (cargando) return <p>Cargando…</p>;
  if (!yo) return <Navigate to="/entrar" replace />;

  async function guardarNuevo() {
    const t = await api<TextoPrivado>("/privados", { metodo: "POST", cuerpo: { contenido: nuevo } });
    setTextos([t, ...(textos ?? [])]);
    setNuevo("");
  }

  return (
    <div className="inicio">
      <section className="foro">
        <h1>Solo para mí</h1>
        <p className="portada__entrada">Un lugar para escribir lo que no quieres compartir. Nadie más puede leerlo, ni siquiera quienes moderan.</p>
        <div className="formulario pila editor">
          <div className="campo">
            <label htmlFor={id}>Escribe algo para ti</label>
            <textarea id={id} rows={4} value={nuevo} maxLength={TEXTO_MAX} onChange={(e) => setNuevo(e.target.value)} />
          </div>
          <div className="acciones">
            <button type="button" className="boton" disabled={!nuevo.trim()} onClick={guardarNuevo}>
              Guardar
            </button>
          </div>
        </div>
        <section className="historias" aria-label="Tus textos">
          {textos?.length === 0 && <p className="vacio">Aún no has guardado nada aquí.</p>}
          {textos?.map((t) => (
            <TextoEditable
              key={t.id}
              texto={t}
              alGuardar={async (contenido) => {
                const actualizado = await api<TextoPrivado>(`/privados/${t.id}`, { metodo: "PATCH", cuerpo: { contenido } });
                setTextos((ts) => ts?.map((x) => (x.id === t.id ? { ...x, ...actualizado } : x)) ?? null);
              }}
              alBorrar={async () => {
                await api(`/privados/${t.id}`, { metodo: "DELETE" });
                setTextos((ts) => ts?.filter((x) => x.id !== t.id) ?? null);
              }}
            />
          ))}
        </section>
      </section>
      <aside className="panel-confianza inicio__lateral" aria-labelledby="titulo-privado">
        <Helecho className="panel-confianza__helecho" curva />
        <h2 id="titulo-privado">Tu espacio</h2>
        <p>Lo que guardas aquí no pasa por el filtro ni aparece en ningún foro.</p>
        <p>Puedes editarlo o borrarlo cuando quieras.</p>
      </aside>
    </div>
  );
}
