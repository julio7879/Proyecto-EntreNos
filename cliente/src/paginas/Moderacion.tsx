// Cola del moderador (RF-26): contenido reportado u oculto de sus foros, plegado por defecto (Etapa 3 §5.3).
import { useEffect, useId, useState } from "react";
import { Navigate } from "react-router";
import { NOMBRES_MOTIVO, type ElementoCola, type MotivoReporte } from "../../../servidor/compartido/esquemas.ts";
import { api, FalloApi } from "../api.ts";
import { fechaRelativa } from "../componentes/Historia.tsx";
import { useSesion } from "../sesion.tsx";

const ESTADOS = { visible: "Visible", oculta_provisional: "Oculta provisionalmente", oculta: "Oculta" } as const;
// Clase de la insignia de estado: texto + color + forma (DS §9, Status Badge).
const CLASE_ESTADO = { visible: "estado estado--verificado", oculta_provisional: "estado estado--pendiente", oculta: "estado estado--oculto" } as const;

function Elemento({ e, alResolver }: { e: ElementoCola; alResolver: (id: string) => void }) {
  const [visto, setVisto] = useState(false);
  const [accion, setAccion] = useState<"ocultar" | "restaurar" | null>(null);
  const [motivo, setMotivo] = useState("");
  const [mensaje, setMensaje] = useState("");
  const id = useId();

  async function confirmar() {
    try {
      await api(`/moderacion/publicaciones/${e.id}/${accion}`, { metodo: "POST", cuerpo: { motivo } });
      alResolver(e.id);
    } catch (err) {
      setMensaje(err instanceof FalloApi ? err.message : "No pudimos completar esto ahora.");
    }
  }

  return (
    <article className="historia historia--foro elemento-cola">
      <div className="historia__meta">
        <span>
          <strong>{e.alias}</strong> en {e.foro.titulo} {e.esRespuesta && "(respuesta)"}
        </span>
        <time dateTime={e.creadoEn}>{fechaRelativa(e.creadoEn)}</time>
      </div>
      <div className="elemento-cola__datos">
        <span className={CLASE_ESTADO[e.estado]}>{ESTADOS[e.estado]}</span>
        {e.reportes > 0 && (
          <span>
            {e.reportes} {e.reportes === 1 ? "reporte" : "reportes"}:{" "}
            {Object.entries(e.motivos)
              .map(([m, n]) => `${NOMBRES_MOTIVO[m as MotivoReporte]} (${n})`)
              .join(", ")}
          </span>
        )}
      </div>
      {visto ? (
        <p className="historia__texto">{e.contenido}</p>
      ) : (
        <div className="historia__plegada">
          <p>{e.sensible ? "Contenido sensible. " : ""}El texto está plegado para cuidarte.</p>
          <button type="button" className="boton boton--secundario" onClick={() => setVisto(true)}>
            Ver
          </button>
        </div>
      )}
      {!e.puedoModerar ? (
        <p className="ayuda-campo historia__nota">No puedes moderar tu propio contenido.</p>
      ) : accion ? (
        <div className="campo historia__nota">
          <label htmlFor={id}>Motivo para {accion === "ocultar" ? "ocultar" : "restaurar"} (mínimo 10 caracteres)</label>
          <textarea id={id} rows={2} value={motivo} onChange={(ev) => setMotivo(ev.target.value)} />
          <div className="acciones">
            <button type="button" className="boton" disabled={motivo.trim().length < 10} onClick={confirmar}>
              {accion === "ocultar" ? "Ocultar" : "Restaurar"}
            </button>
            <button type="button" className="boton boton--texto" onClick={() => setAccion(null)}>
              Cancelar
            </button>
          </div>
          {mensaje && <p className="aviso aviso--advertencia">{mensaje}</p>}
        </div>
      ) : (
        <div className="acciones historia__nota">
          <button type="button" className="boton boton--secundario" onClick={() => setAccion("ocultar")}>
            Ocultar
          </button>
          <button type="button" className="boton boton--secundario" onClick={() => setAccion("restaurar")}>
            Restaurar
          </button>
        </div>
      )}
    </article>
  );
}

export function Moderacion() {
  const { yo, cargando } = useSesion();
  const [cola, setCola] = useState<ElementoCola[] | null>(null);

  useEffect(() => {
    if (yo) api<ElementoCola[]>("/moderacion/cola").then(setCola).catch(() => setCola([]));
  }, [yo]);

  if (cargando) return <p>Cargando…</p>;
  if (!yo) return <Navigate to="/entrar" replace />;
  if (yo.rol !== "admin" && yo.forosModerados.length === 0) return <Navigate to="/inicio" replace />;

  return (
    <section className="foro">
      <h1>Moderación</h1>
      <p className="entradilla">Lo reportado u oculto en {yo.rol === "admin" ? "todos los foros" : "los foros que moderas"}. Cada decisión pide un motivo y queda registrada.</p>
      <div className="historias">
        {cola?.length === 0 && <p className="vacio">No hay nada pendiente. Gracias por cuidar este espacio.</p>}
        {cola?.map((e) => (
          <Elemento key={e.id} e={e} alResolver={(id) => setCola((c) => c?.filter((x) => x.id !== id) ?? null)} />
        ))}
      </div>
    </section>
  );
}
