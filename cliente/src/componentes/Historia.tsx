// Historia publicada (RF-08) con reacciones (RF-12), respuestas (RF-10), reportes (RF-24)
// y estados de moderación (RF-25, RF-26). El texto se muestra literal (RNF-03) y las
// sensibles llegan plegadas (RN-08, RF-21).
import { useId, useState } from "react";
import {
  MOTIVOS_REPORTE,
  NOMBRES_PREFERENCIA,
  PREFERENCIAS,
  type Preferencia,
  NOMBRES_MOTIVO,
  NOMBRES_REACCION,
  TIPOS_REACCION,
  type HistoriaPublica,
  type MotivoReporte,
  type ReaccionesPublicas,
  type RespuestaPublica,
} from "../../../servidor/compartido/esquemas.ts";
import { api, FalloApi } from "../api.ts";
import { EditorConFiltro } from "./EditorConFiltro.tsx";

const formatoRelativo = new Intl.RelativeTimeFormat("es", { numeric: "auto" });

export function fechaRelativa(iso: string, ahora = Date.now()): string {
  const seg = Math.round((new Date(iso).getTime() - ahora) / 1000);
  const abs = Math.abs(seg);
  if (abs < 60) return "hace un momento";
  if (abs < 3600) return formatoRelativo.format(Math.round(seg / 60), "minute");
  if (abs < 86400) return formatoRelativo.format(Math.round(seg / 3600), "hour");
  if (abs < 86400 * 30) return formatoRelativo.format(Math.round(seg / 86400), "day");
  return new Date(iso).toLocaleDateString("es-CO", { day: "numeric", month: "long" });
}

// En un contenedor flex el espacio suelto se descarta y el lector leería «Me identifico3»:
// el separador oculto hace que NVDA lea «Me identifico: 3».
function Total({ n }: { n: number }) {
  return (
    <span className="reaccion__total">
      <span className="visualmente-oculto">: </span>
      {n}
    </span>
  );
}

function Reacciones({
  publicacionId,
  reacciones,
  activas,
  alCambiar,
}: {
  publicacionId: string;
  reacciones: ReaccionesPublicas;
  activas: boolean;
  alCambiar: (r: ReaccionesPublicas) => void;
}) {
  async function alternar(tipo: (typeof TIPOS_REACCION)[number]) {
    const r = await api<ReaccionesPublicas>(`/publicaciones/${publicacionId}/reacciones/${tipo}`, {
      metodo: reacciones[tipo].mia ? "DELETE" : "PUT",
    }).catch(() => null);
    if (r) alCambiar(r);
  }
  return (
    <div className="reacciones" aria-label="Gestos de apoyo">
      {TIPOS_REACCION.map((tipo) =>
        activas ? (
          <button key={tipo} type="button" className="reaccion" aria-pressed={reacciones[tipo].mia} onClick={() => alternar(tipo)}>
            {NOMBRES_REACCION[tipo]}
            {reacciones[tipo].total > 0 && <Total n={reacciones[tipo].total} />}
          </button>
        ) : (
          reacciones[tipo].total > 0 && (
            <span key={tipo} className="reaccion">
              {NOMBRES_REACCION[tipo]}
              <Total n={reacciones[tipo].total} />
            </span>
          )
        ),
      )}
    </div>
  );
}

function Reportar({ publicacionId }: { publicacionId: string }) {
  const [abierto, setAbierto] = useState(false);
  const [motivo, setMotivo] = useState<MotivoReporte>("falta_de_respeto");
  const [mensaje, setMensaje] = useState("");
  const id = useId();

  if (mensaje) return <p className="ayuda-campo" role="status">{mensaje}</p>;
  if (!abierto)
    return (
      <button type="button" className="boton boton--texto boton--discreto" onClick={() => setAbierto(true)}>
        Reportar
      </button>
    );
  return (
    <div className="reportar">
      <label htmlFor={id}>¿Por qué lo reportas?</label>
      <select id={id} value={motivo} onChange={(e) => setMotivo(e.target.value as MotivoReporte)}>
        {MOTIVOS_REPORTE.map((m) => (
          <option key={m} value={m}>
            {NOMBRES_MOTIVO[m]}
          </option>
        ))}
      </select>
      <button
        type="button"
        className="boton boton--secundario"
        onClick={async () => {
          try {
            const r = await api<{ yaReportado: boolean }>(`/publicaciones/${publicacionId}/reportes`, { metodo: "POST", cuerpo: { motivo } });
            setMensaje(r.yaReportado ? "Ya lo habías reportado. Gracias." : "Gracias. Lo revisaremos con cuidado.");
          } catch (e) {
            setMensaje(e instanceof FalloApi ? e.message : "No pudimos enviar el reporte ahora.");
          }
        }}
      >
        Enviar reporte
      </button>
      <button type="button" className="boton boton--texto" onClick={() => setAbierto(false)}>
        Cancelar
      </button>
    </div>
  );
}

function CambiarPreferencia({ id, actual, alCambiar }: { id: string; actual: Preferencia; alCambiar: (p: Preferencia) => void }) {
  const idCampo = useId();
  return (
    <div className="preferencia-autor">
      <label htmlFor={idCampo}>Qué recibe tu historia</label>
      <select
        id={idCampo}
        value={actual}
        onChange={async (e) => {
          const p = e.target.value as Preferencia;
          const r = await api<{ preferencia: Preferencia }>(`/publicaciones/${id}/preferencia`, { metodo: "PATCH", cuerpo: { preferencia: p } }).catch(() => null);
          if (r) alCambiar(r.preferencia);
        }}
      >
        {PREFERENCIAS.map((p) => (
          <option key={p} value={p}>
            {NOMBRES_PREFERENCIA[p]}
          </option>
        ))}
      </select>
    </div>
  );
}

function Autor({ p }: { p: RespuestaPublica }) {
  return (
    <span>
      <strong>{p.alias}</strong>
      {p.esMia && <span className="ayuda-campo"> (tú)</span>}
      {p.esPsicologo && <span className="insignia">Psicólogo/a verificado/a</span>}
    </span>
  );
}

function ContenidoOculto({ estado }: { estado: RespuestaPublica["estado"] }) {
  return (
    <p className="historia__oculta">
      <span className={estado === "oculta" ? "estado estado--oculto" : "estado estado--pendiente"}>{estado === "oculta" ? "Ocultado" : "En revisión"}</span>
      {estado === "oculta" ? "Contenido ocultado por moderación." : "En revisión por la comunidad."}
    </p>
  );
}

function Respuesta({
  r,
  activas,
  alCambiarReacciones,
}: {
  r: RespuestaPublica;
  activas: boolean;
  alCambiarReacciones: (id: string, rx: ReaccionesPublicas) => void;
}) {
  const [abierta, setAbierta] = useState(!r.sensible || r.esMia);
  return (
    <li className="respuesta-item">
      <div className="historia__meta">
        <Autor p={r} />
        <time dateTime={r.creadoEn}>{fechaRelativa(r.creadoEn)}</time>
      </div>
      {r.estado !== "visible" ? (
        <ContenidoOculto estado={r.estado} />
      ) : abierta ? (
        <>
          <p className="respuesta-item__texto">{r.contenido}</p>
          {r.reescrita && <p className="marca-ia">Redactado con ayuda de IA</p>}
          {r.esPsicologo && <p className="leyenda-psicologo">Orientación general, no es una consulta clínica.</p>}
        </>
      ) : (
        <div className="historia__plegada">
          <p>Esta respuesta habla de un momento muy difícil.</p>
          <button type="button" className="boton boton--secundario" onClick={() => setAbierta(true)}>
            Leer
          </button>
        </div>
      )}
      {r.estado === "visible" && (
        <div className="historia__pie">
          <Reacciones publicacionId={r.id} reacciones={r.reacciones} activas={activas} alCambiar={(rx) => alCambiarReacciones(r.id, rx)} />
          {!r.esMia && <Reportar publicacionId={r.id} />}
        </div>
      )}
    </li>
  );
}

type Props = {
  historia: HistoriaPublica;
  foroId: string;
  alResponder: (r: RespuestaPublica) => void;
  alCambiarReacciones: (id: string, rx: ReaccionesPublicas) => void;
};

export function Historia({ historia: inicial, foroId, alResponder, alCambiarReacciones }: Props) {
  const [preferencia, setPreferencia] = useState(inicial.preferencia);
  const historia: HistoriaPublica = {
    ...inicial,
    preferencia,
    puedeResponder: inicial.esMia ? !inicial.sensible && preferencia === "todo" && inicial.estado === "visible" : inicial.puedeResponder,
  };
  // Quien la escribió la ve abierta; el resto decide si la abre (RF-21).
  const [abierta, setAbierta] = useState(!historia.sensible || historia.esMia);
  const [respondiendo, setRespondiendo] = useState(false);
  const visible = historia.estado === "visible";

  return (
    <article className="historia historia--foro">
      <div className="historia__meta">
        <Autor p={historia} />
        <span>
          {historia.esEjemplo && <span className="etiqueta">Ejemplo</span>}{" "}
          <time dateTime={historia.creadoEn}>{fechaRelativa(historia.creadoEn)}</time>
        </span>
      </div>
      {historia.sensible && historia.esMia && visible && <p className="etiqueta etiqueta--cuidado">Publicada con aviso de cuidado</p>}

      {!visible ? (
        <ContenidoOculto estado={historia.estado} />
      ) : abierta ? (
        <>
          <p className="historia__texto">{historia.contenido}</p>
          {historia.reescrita && <p className="marca-ia">Redactado con ayuda de IA</p>}
        </>
      ) : (
        <div className="historia__plegada">
          <p>Esta historia habla de un momento muy difícil.</p>
          <button type="button" className="boton boton--secundario" aria-expanded="false" onClick={() => setAbierta(true)}>
            Leer
          </button>
        </div>
      )}

      {visible && abierta && (
        <div className="historia__pie">
          <Reacciones
            publicacionId={historia.id}
            reacciones={historia.reacciones}
            activas={historia.puedeReaccionar}
            alCambiar={(rx) => alCambiarReacciones(historia.id, rx)}
          />
          <div className="acciones">
            {historia.puedeResponder && !respondiendo && (
              <button type="button" className="boton boton--texto" onClick={() => setRespondiendo(true)}>
                Responder
              </button>
            )}
            {!historia.esMia && <Reportar publicacionId={historia.id} />}
          </div>
        </div>
      )}

      {visible && abierta && !historia.esMia && historia.preferencia === "solo_lectura" && (
        <p className="ayuda-campo historia__nota">Quien la escribió solo quiere que la lean. Gracias por leer con cuidado.</p>
      )}
      {visible && abierta && !historia.esMia && historia.preferencia === "solo_reacciones" && (
        <p className="ayuda-campo historia__nota">Quien la escribió prefiere recibir solo gestos de apoyo.</p>
      )}
      {visible && historia.esMia && <CambiarPreferencia id={historia.id} actual={preferencia} alCambiar={setPreferencia} />}
      {visible && abierta && historia.sensible && historia.preferencia === "todo" && !historia.puedeResponder && (
        <p className="ayuda-campo historia__nota">Para cuidar a quien la escribió, esta historia solo recibe gestos de apoyo y respuestas de psicólogos verificados.</p>
      )}

      {(historia.respuestas.length > 0 || respondiendo) && abierta && (
        <div className="respuestas">
          {historia.respuestas.length > 0 && (
            <ul className="respuestas__lista" aria-label="Respuestas">
              {historia.respuestas.map((r) => (
                <Respuesta key={r.id} r={r} activas={historia.puedeReaccionar} alCambiarReacciones={alCambiarReacciones} />
              ))}
            </ul>
          )}
          {respondiendo && (
            <EditorConFiltro
              foroId={foroId}
              padreId={historia.id}
              etiqueta={`Responder a ${historia.alias}`}
              textoBoton="Responder"
              filas={3}
              alPublicar={(r) => {
                alResponder(r as RespuestaPublica);
                setRespondiendo(false);
              }}
              alCancelar={() => setRespondiendo(false)}
            />
          )}
        </div>
      )}
    </article>
  );
}
