// Historia publicada (RF-08) con gestos de apoyo en emoji (RF-12, D-65), comentarios con
// respuestas de un nivel (RF-10, D-66) que llegan de 10 en 10 (D-67), reportes (RF-24) y
// estados de moderación (RF-25, RF-26). El texto se muestra literal (RNF-03) y las
// sensibles llegan plegadas (RN-08, RF-21).
import { useId, useState } from "react";
import {
  EMOJIS_REACCION,
  MOTIVOS_REPORTE,
  NOMBRES_PREFERENCIA,
  PREFERENCIAS,
  type Preferencia,
  NOMBRES_MOTIVO,
  NOMBRES_REACCION,
  TIPOS_REACCION,
  type ComentarioPublico,
  type HistoriaPublica,
  type MotivoReporte,
  type PaginaComentarios,
  type ReaccionesPublicas,
  type RespuestaPublica,
  type ResultadoEliminar,
} from "../../../servidor/compartido/esquemas.ts";
import { IlustracionHistoria } from "./Ilustraciones.tsx";
import { api, FalloApi } from "../api.ts";
import { AvatarAlias } from "./AvatarAlias.tsx";
import { EditorConFiltro } from "./EditorConFiltro.tsx";
import { Icono } from "./Iconos.tsx";
import { SeguirCuenta } from "./SeguirCuenta.tsx";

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

/** D-65: se ve el emoji; el lector de pantalla lee el nombre del gesto. */
function Gesto({ tipo }: { tipo: (typeof TIPOS_REACCION)[number] }) {
  return (
    <>
      <span className="reaccion__emoji" aria-hidden="true">
        {EMOJIS_REACCION[tipo]}
      </span>
      <span className="visualmente-oculto">{NOMBRES_REACCION[tipo]}</span>
    </>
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
    <div className="reacciones" role="group" aria-label="Gestos de apoyo">
      {TIPOS_REACCION.map((tipo) =>
        activas ? (
          <button key={tipo} type="button" className="reaccion" aria-pressed={reacciones[tipo].mia} title={NOMBRES_REACCION[tipo]} onClick={() => alternar(tipo)}>
            <Gesto tipo={tipo} />
            {reacciones[tipo].total > 0 && <Total n={reacciones[tipo].total} />}
          </button>
        ) : (
          reacciones[tipo].total > 0 && (
            <span key={tipo} className="reaccion" title={NOMBRES_REACCION[tipo]}>
              <Gesto tipo={tipo} />
              <Total n={reacciones[tipo].total} />
            </span>
          )
        ),
      )}
    </div>
  );
}

/** Reportar una publicación o, con `ruta`, otra cosa reportable (imágenes, D-75). */
export function Reportar({ publicacionId, ruta, etiqueta = "Reportar" }: { publicacionId?: string; ruta?: string; etiqueta?: string }) {
  const [abierto, setAbierto] = useState(false);
  const [motivo, setMotivo] = useState<MotivoReporte>("falta_de_respeto");
  const [mensaje, setMensaje] = useState("");
  const id = useId();

  if (mensaje) return <p className="ayuda-campo" role="status">{mensaje}</p>;
  if (!abierto)
    return (
      <button type="button" className="boton boton--texto boton--discreto" onClick={() => setAbierto(true)}>
        {etiqueta}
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
        className="boton boton--secundario boton--compacto"
        onClick={async () => {
          try {
            const r = await api<{ yaReportado: boolean }>(ruta ?? `/publicaciones/${publicacionId}/reportes`, { metodo: "POST", cuerpo: { motivo } });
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

function Autor({ p, compacto = false }: { p: RespuestaPublica; compacto?: boolean }) {
  return (
    <span className="historia__autor-bloque">
      <AvatarAlias nombre={p.alias} tamano={compacto ? "xs" : "sm"} verificado={p.esPsicologo} esPropio={p.esMia} />
      <span className="historia__autor-linea">
        <strong>{p.alias}</strong>
        {p.esMia && <span className="etiqueta etiqueta--tu">tú</span>}
        {p.esPsicologo && <span className="insignia">Psicólogo/a verificado/a</span>}
        {p.esEquipo && <span className="insignia insignia--equipo">Equipo EntreNos</span>}
      </span>
    </span>
  );
}

const reaccionesSinGestos = (rx: ReaccionesPublicas): ReaccionesPublicas =>
  Object.fromEntries(Object.keys(rx).map((k) => [k, { total: 0, mia: false }])) as ReaccionesPublicas;

/** D-99: eliminar con confirmación. No se puede deshacer. */
function Eliminar({ id, que, alEliminar }: { id: string; que: "historia" | "comentario" | "respuesta"; alEliminar: (r: ResultadoEliminar["resultado"]) => void }) {
  const [confirmando, setConfirmando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  if (!confirmando)
    return (
      <button type="button" className="boton boton--texto boton--discreto" onClick={() => setConfirmando(true)}>
        Eliminar
      </button>
    );
  return (
    <div className="reportar" role="group" aria-label={`Eliminar ${que}`}>
      <span>
        {que === "historia" ? "¿Eliminar la historia y sus comentarios? No se puede deshacer." : `¿Eliminar este ${que}? No se puede deshacer.`}
      </span>
      <button
        type="button"
        className="boton boton--eliminar boton--compacto"
        disabled={enviando}
        onClick={async () => {
          setEnviando(true);
          setError("");
          try {
            const r = await api<ResultadoEliminar>(`/publicaciones/${id}`, { metodo: "DELETE" });
            alEliminar(r.resultado);
          } catch (e) {
            setError(e instanceof FalloApi ? e.message : "No pudimos eliminarlo ahora.");
            setEnviando(false);
          }
        }}
      >
        {enviando ? "Eliminando…" : "Sí, eliminar"}
      </button>
      <button type="button" className="boton boton--texto" onClick={() => setConfirmando(false)}>
        Cancelar
      </button>
      {error && (
        <span className="mensaje-campo" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}

function ContenidoOculto({ estado }: { estado: RespuestaPublica["estado"] }) {
  if (estado === "eliminada") return <p className="historia__oculta">Comentario eliminado.</p>;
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
  accion,
  enRespuestaA,
  alEliminar,
}: {
  r: RespuestaPublica;
  activas: boolean;
  alCambiarReacciones: (id: string, rx: ReaccionesPublicas) => void;
  alEliminar: (resultado: ResultadoEliminar["resultado"]) => void;
  /** Botón extra junto a los gestos (p. ej. «Responder» en un comentario). */
  accion?: React.ReactNode;
  enRespuestaA?: string;
}) {
  const [abierta, setAbierta] = useState(!r.sensible || r.esMia);
  // D-99: de un comentario eliminado solo queda el aviso, sin autor.
  if (r.estado === "eliminada") return <ContenidoOculto estado={r.estado} />;
  return (
    <>
      <div className="historia__meta">
        <Autor p={r} compacto />
        <time dateTime={r.creadoEn}>{fechaRelativa(r.creadoEn)}</time>
      </div>
      {enRespuestaA && (
        <p className="respuesta-item__referencia">
          <Icono nombre="responder" tamano={13} />
          En respuesta a <strong>{enRespuestaA}</strong>
        </p>
      )}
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
          <p>Este comentario habla de un momento muy difícil.</p>
          <button type="button" className="boton boton--secundario" onClick={() => setAbierta(true)}>
            Leer
          </button>
        </div>
      )}
      {r.estado === "visible" && (
        <div className="historia__pie">
          <Reacciones publicacionId={r.id} reacciones={r.reacciones} activas={activas} alCambiar={(rx) => alCambiarReacciones(r.id, rx)} />
          <div className="acciones">
            {accion}
            {!r.esMia && <Reportar publicacionId={r.id} />}
            {r.puedeEliminar && <Eliminar id={r.id} que={enRespuestaA ? "respuesta" : "comentario"} alEliminar={alEliminar} />}
          </div>
        </div>
      )}
      {/* Lo oculto por moderación también lo puede eliminar su autor o quien gestiona. */}
      {r.estado !== "visible" && r.puedeEliminar && (
        <div className="acciones">
          <Eliminar id={r.id} que={enRespuestaA ? "respuesta" : "comentario"} alEliminar={alEliminar} />
        </div>
      )}
    </>
  );
}

/** Comentario con sus respuestas de un solo nivel (D-66). */
function Comentario({
  c,
  historia,
  foroId,
  alResponder,
  alCambiarReacciones,
  alEliminar,
}: {
  c: ComentarioPublico;
  historia: HistoriaPublica;
  foroId: string;
  alResponder: (r: RespuestaPublica) => void;
  alCambiarReacciones: (id: string, rx: ReaccionesPublicas) => void;
  /** id de lo eliminado y si se borró o quedó «Comentario eliminado». */
  alEliminar: (id: string, resultado: ResultadoEliminar["resultado"]) => void;
}) {
  const [respondiendo, setRespondiendo] = useState(false);
  const puede = historia.puedeResponder && c.estado === "visible" && !respondiendo;
  return (
    <li className="respuesta-item">
      <Respuesta
        r={c}
        activas={historia.puedeReaccionar}
        alCambiarReacciones={alCambiarReacciones}
        alEliminar={(resultado) => alEliminar(c.id, resultado)}
        accion={
          puede && (
            <button type="button" className="boton-social" onClick={() => setRespondiendo(true)} aria-label={`Responder a ${c.alias}`}>
              <Icono nombre="responder" tamano={17} />
              Responder
            </button>
          )
        }
      />
      {(c.respuestas.length > 0 || respondiendo) && (
        <div className="respuestas respuestas--anidadas">
          {c.respuestas.length > 0 && (
            <ul className="respuestas__lista" aria-label={c.estado === "eliminada" ? "Respuestas a un comentario eliminado" : `Respuestas a ${c.alias}`}>
              {c.respuestas.map((r) => (
                <li key={r.id} className="respuesta-item respuesta-item--anidada">
                  <Respuesta
                    r={r}
                    activas={historia.puedeReaccionar}
                    alCambiarReacciones={alCambiarReacciones}
                    enRespuestaA={c.estado === "eliminada" ? "un comentario eliminado" : c.alias}
                    alEliminar={(resultado) => alEliminar(r.id, resultado)}
                  />
                </li>
              ))}
            </ul>
          )}
          {respondiendo && (
            <EditorConFiltro
              foroId={foroId}
              padreId={historia.id}
              respondeAId={c.id}
              enfocar
              etiqueta={`Responder a ${c.alias}`}
              textoBoton="Responder"
              filas={2}
              alPublicar={(r) => {
                alResponder(r as RespuestaPublica);
                setRespondiendo(false);
              }}
              alCancelar={() => setRespondiendo(false)}
            />
          )}
        </div>
      )}
    </li>
  );
}

type Props = { historia: HistoriaPublica; foroId: string };

export function Historia({ historia: inicial, foroId }: Props) {
  const [preferencia, setPreferencia] = useState(inicial.preferencia);
  const [reacciones, setReacciones] = useState(inicial.reacciones);
  const [comentarios, setComentarios] = useState<ComentarioPublico[]>(inicial.respuestas);
  const [total, setTotal] = useState(inicial.totalComentarios);
  // Cuántos comentarios ya trajimos del servidor (los propios recién publicados no cuentan).
  const [cargados, setCargados] = useState(inicial.respuestas.length);
  const [cargando, setCargando] = useState(false);
  // D-99: comentarios publicados aquí mismo (no cuentan en la paginación) y si la historia se eliminó.
  const [locales, setLocales] = useState<Set<string>>(new Set());
  const [eliminada, setEliminada] = useState(false);
  const historia: HistoriaPublica = {
    ...inicial,
    preferencia,
    reacciones,
    puedeResponder: inicial.esMia ? !inicial.sensible && preferencia === "todo" && inicial.estado === "visible" : inicial.puedeResponder,
  };
  // Quien la escribió la ve abierta; el resto decide si la abre (RF-21).
  const [abierta, setAbierta] = useState(!historia.sensible || historia.esMia);
  const [comentando, setComentando] = useState(false);
  const visible = historia.estado === "visible";
  const hayMas = cargados < total;
  const restantes = total - cargados;

  function cambiarReacciones(id: string, rx: ReaccionesPublicas) {
    if (id === historia.id) return setReacciones(rx);
    setComentarios((cs) =>
      cs.map((c) => (c.id === id ? { ...c, reacciones: rx } : { ...c, respuestas: c.respuestas.map((r) => (r.id === id ? { ...r, reacciones: rx } : r)) })),
    );
  }

  /** D-99: refleja en pantalla lo que se eliminó, sin volver a pedir el foro. */
  function eliminarComentario(id: string, resultado: ResultadoEliminar["resultado"]) {
    const vaciar = (x: RespuestaPublica): RespuestaPublica => ({
      ...x,
      alias: "",
      estado: "eliminada",
      contenido: "",
      esMia: false,
      esPsicologo: false,
      esEquipo: false,
      puedeEliminar: false,
      reacciones: reaccionesSinGestos(x.reacciones),
    });
    const quitados: string[] = [];
    const siguiente: ComentarioPublico[] = [];
    for (const c of comentarios) {
      if (c.id === id) {
        if (resultado === "reemplazada") siguiente.push({ ...c, ...vaciar(c) });
        else quitados.push(c.id);
        continue;
      }
      const respuestas = c.respuestas.filter((r) => r.id !== id);
      // Un «Comentario eliminado» sin respuestas ya no hace falta.
      if (c.estado === "eliminada" && respuestas.length === 0) quitados.push(c.id);
      else siguiente.push({ ...c, respuestas });
    }
    setComentarios(siguiente);
    const delServidor = quitados.filter((q) => !locales.has(q)).length;
    if (delServidor > 0) {
      setTotal((t) => Math.max(0, t - delServidor));
      setCargados((n) => Math.max(0, n - delServidor));
    }
  }

  async function verMas() {
    setCargando(true);
    const pagina = await api<PaginaComentarios>(`/publicaciones/${historia.id}/comentarios?desde=${cargados}`).catch(() => null);
    setCargando(false);
    if (!pagina) return;
    setComentarios((cs) => {
      const ya = new Set(cs.map((c) => c.id));
      return [...cs, ...pagina.comentarios.filter((c) => !ya.has(c.id))];
    });
    setCargados((n) => n + pagina.comentarios.length);
    if (!pagina.hayMas) setTotal(cargados + pagina.comentarios.length);
  }

  if (eliminada) {
    return (
      <article className="historia historia--foro" role="status">
        <p className="historia__oculta">Historia eliminada.</p>
      </article>
    );
  }

  return (
    <article className="historia historia--foro">
      <div className="historia__meta">
        <Autor p={historia} />
        <span className="historia__tiempo">
          {historia.esEjemplo && <span className="etiqueta">Ejemplo</span>}{" "}
          <time dateTime={historia.creadoEn}>{fechaRelativa(historia.creadoEn)}</time>
        </span>
      </div>
      {historia.sensible && historia.esMia && visible && <p className="etiqueta etiqueta--cuidado">Publicada con aviso de cuidado</p>}

      {!visible ? (
        <ContenidoOculto estado={historia.estado} />
      ) : abierta ? (
        <>
          <IlustracionHistoria id={historia.ilustracion} />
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
          <Reacciones publicacionId={historia.id} reacciones={reacciones} activas={historia.puedeReaccionar} alCambiar={setReacciones} />
          <div className="acciones">
            {historia.puedeResponder && (
              <button type="button" className="boton-social" aria-expanded={comentando} onClick={() => setComentando(true)}>
                <Icono nombre="comentar" tamano={18} />
                Comentar
                {total > 0 && (
                  <span className="boton-social__total">
                    <span className="visualmente-oculto">: </span>
                    {total}
                  </span>
                )}
              </button>
            )}
            {historia.seguimientoAutor && <SeguirCuenta alias={historia.alias} activo={historia.seguimientoAutor === "activo"} />}
            {!historia.esMia && <Reportar publicacionId={historia.id} />}
            {historia.puedeEliminar && <Eliminar id={historia.id} que="historia" alEliminar={() => setEliminada(true)} />}
          </div>
        </div>
      )}
      {!visible && historia.puedeEliminar && (
        <div className="acciones">
          <Eliminar id={historia.id} que="historia" alEliminar={() => setEliminada(true)} />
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
        <p className="ayuda-campo historia__nota">Para cuidar a quien la escribió, esta historia solo recibe gestos de apoyo y comentarios de psicólogos verificados.</p>
      )}

      {(comentarios.length > 0 || comentando) && abierta && (
        <div className="respuestas">
          {comentarios.length > 0 && (
            <ul className="respuestas__lista" aria-label="Comentarios">
              {comentarios.map((c) => (
                <Comentario
                  key={c.id}
                  c={c}
                  historia={historia}
                  foroId={foroId}
                  alCambiarReacciones={cambiarReacciones}
                  alEliminar={eliminarComentario}
                  alResponder={(r) => setComentarios((cs) => cs.map((x) => (x.id === c.id ? { ...x, respuestas: [...x.respuestas, r] } : x)))}
                />
              ))}
            </ul>
          )}
          {hayMas && (
            <button type="button" className="boton boton--texto ver-mas" onClick={verMas} disabled={cargando}>
              {cargando ? "Cargando…" : `Ver más comentarios (${restantes})`}
            </button>
          )}
          {comentando && (
            <EditorConFiltro
              foroId={foroId}
              padreId={historia.id}
              enfocar
              etiqueta={`Comentar la historia de ${historia.alias}`}
              textoBoton="Comentar"
              filas={3}
              alPublicar={(r) => {
                setComentarios((cs) => [...cs, { ...(r as RespuestaPublica), respuestas: [] }]);
                setLocales((l) => new Set(l).add((r as RespuestaPublica).id));
                setComentando(false);
              }}
              alCancelar={() => setComentando(false)}
            />
          )}
        </div>
      )}
    </article>
  );
}
