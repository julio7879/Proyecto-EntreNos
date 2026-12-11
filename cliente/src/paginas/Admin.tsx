// Administración: solicitudes de psicólogos (RF-30), moderadores por foro (RF-27) y auditoría (RF-34).
import { useEffect, useState } from "react";
import { Navigate } from "react-router";
import type { EventoAuditoriaPublico, EventoPendiente, ForoConModeradores, SolicitudPsicologo } from "../../../servidor/compartido/esquemas.ts";
import { api, FalloApi } from "../api.ts";
import { fechaEvento } from "../componentes/Eventos.tsx";
import { fechaRelativa } from "../componentes/Historia.tsx";
import { useSesion } from "../sesion.tsx";

function Solicitudes() {
  const [lista, setLista] = useState<SolicitudPsicologo[] | null>(null);
  const [motivos, setMotivos] = useState<Record<string, string>>({});
  const [mensaje, setMensaje] = useState("");
  const cargar = () => api<SolicitudPsicologo[]>("/admin/solicitudes").then(setLista).catch(() => setLista([]));
  useEffect(() => {
    void cargar();
  }, []);

  async function decidir(id: string, accion: "aprobar" | "rechazar") {
    setMensaje("");
    try {
      await api(`/admin/solicitudes/${id}/${accion}`, { metodo: "POST", cuerpo: { motivo: motivos[id] ?? "" } });
      await cargar();
      setMensaje(accion === "aprobar" ? "Solicitud aprobada." : "Solicitud rechazada.");
    } catch (e) {
      setMensaje(e instanceof FalloApi ? e.message : "No pudimos completar esto ahora.");
    }
  }

  return (
    <section className="seccion-admin" aria-labelledby="titulo-solicitudes">
      <h2 id="titulo-solicitudes">Solicitudes de psicólogos</h2>
      <p className="ayuda-campo">Revisa la tarjeta profesional antes de aprobar. El motivo queda en la auditoría.</p>
      {mensaje && <p className="aviso" role="status">{mensaje}</p>}
      {lista?.length === 0 && <p className="vacio">No hay solicitudes pendientes.</p>}
      <ul className="directorio">
        {lista?.map((s) => (
          <li key={s.usuarioId} className="tarjeta-psicologo">
            <div className="tarjeta-psicologo__cabecera">
              <h3>{s.nombre}</h3>
              {s.esEjemplo && <span className="etiqueta">Ejemplo</span>}
            </div>
            <dl>
              <dt>Alias</dt>
              <dd>{s.alias}</dd>
              <dt>Tarjeta profesional</dt>
              <dd>{s.tarjetaProfesional}</dd>
              <dt>Ciudad y especialidad</dt>
              <dd>
                {s.ciudad}, {s.especialidad}
              </dd>
              <dt>Contacto</dt>
              <dd>{s.contacto}</dd>
            </dl>
            <div className="campo">
              <label htmlFor={`motivo-${s.usuarioId}`}>Motivo (mínimo 5 caracteres)</label>
              <input
                id={`motivo-${s.usuarioId}`}
                type="text"
                value={motivos[s.usuarioId] ?? ""}
                onChange={(e) => setMotivos({ ...motivos, [s.usuarioId]: e.target.value })}
              />
            </div>
            <div className="acciones">
              <button type="button" className="boton" disabled={(motivos[s.usuarioId] ?? "").trim().length < 5} onClick={() => decidir(s.usuarioId, "aprobar")}>
                Aprobar
              </button>
              <button type="button" className="boton boton--secundario" disabled={(motivos[s.usuarioId] ?? "").trim().length < 5} onClick={() => decidir(s.usuarioId, "rechazar")}>
                Rechazar
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function PropuestasEventos() {
  const [lista, setLista] = useState<EventoPendiente[] | null>(null);
  const [motivos, setMotivos] = useState<Record<string, string>>({});
  const [mensaje, setMensaje] = useState("");
  const cargar = () => api<EventoPendiente[]>("/admin/eventos/pendientes").then(setLista).catch(() => setLista([]));
  useEffect(() => {
    void cargar();
  }, []);

  async function decidir(id: string, accion: "aprobar" | "rechazar") {
    try {
      await api(`/admin/eventos/${id}/${accion}`, { metodo: "POST", cuerpo: { motivo: motivos[id] ?? "" } });
      await cargar();
      setMensaje(accion === "aprobar" ? "Charla publicada." : "Propuesta rechazada.");
    } catch (e) {
      setMensaje(e instanceof FalloApi ? e.message : "No pudimos completar esto ahora.");
    }
  }

  return (
    <section className="seccion-admin" aria-labelledby="titulo-propuestas">
      <h2 id="titulo-propuestas">Propuestas de charlas</h2>
      <p className="ayuda-campo">Las charlas que proponen los psicólogos verificados se publican solo con tu aprobación (RF-40). Publica las tuyas desde «Charlas».</p>
      {mensaje && <p className="aviso" role="status">{mensaje}</p>}
      {lista?.length === 0 && <p className="vacio">No hay propuestas pendientes.</p>}
      <ul className="directorio">
        {lista?.map((e) => (
          <li key={e.id} className="tarjeta-psicologo">
            <h3>{e.titulo}</h3>
            <dl>
              <dt>Propuesta por</dt>
              <dd>{e.propuestoPor}</dd>
              <dt>Cuándo</dt>
              <dd>{fechaEvento(e.iniciaEn)}</dd>
              <dt>Con el apoyo de</dt>
              <dd>{e.patrocinador}</dd>
              <dt>Descripción</dt>
              <dd>{e.descripcion}</dd>
            </dl>
            <div className="campo">
              <label htmlFor={`motivo-ev-${e.id}`}>Motivo (mínimo 5 caracteres)</label>
              <input id={`motivo-ev-${e.id}`} type="text" value={motivos[e.id] ?? ""} onChange={(ev) => setMotivos({ ...motivos, [e.id]: ev.target.value })} />
            </div>
            <div className="acciones">
              <button type="button" className="boton" disabled={(motivos[e.id] ?? "").trim().length < 5} onClick={() => decidir(e.id, "aprobar")}>
                Aprobar
              </button>
              <button type="button" className="boton boton--secundario" disabled={(motivos[e.id] ?? "").trim().length < 5} onClick={() => decidir(e.id, "rechazar")}>
                Rechazar
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Auditoria() {
  const [tipo, setTipo] = useState("");
  const [datos, setDatos] = useState<{ eventos: EventoAuditoriaPublico[]; tipos: string[]; hayMas: boolean } | null>(null);
  useEffect(() => {
    api<{ eventos: EventoAuditoriaPublico[]; tipos: string[]; hayMas: boolean }>(`/admin/auditoria${tipo ? `?tipo=${encodeURIComponent(tipo)}` : ""}`)
      .then(setDatos)
      .catch(() => setDatos(null));
  }, [tipo]);

  return (
    <section className="seccion-admin" aria-labelledby="titulo-auditoria">
      <h2 id="titulo-auditoria">Auditoría</h2>
      <p className="ayuda-campo">Registro de solo lectura: nadie puede editar ni borrar estos eventos. Nunca incluye el texto de las publicaciones.</p>
      <div className="campo campo--filtro">
        <label htmlFor="filtro-auditoria">Tipo de evento</label>
        <select id="filtro-auditoria" value={tipo} onChange={(e) => setTipo(e.target.value)}>
          <option value="">Todos</option>
          {datos?.tipos.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>
      <div className="tabla-envoltura" tabIndex={0} role="region" aria-label="Registro de auditoría (se desplaza en horizontal)">
        <table className="tabla">
          <thead>
            <tr>
              <th scope="col">Cuándo</th>
              <th scope="col">Evento</th>
              <th scope="col">Actor</th>
              <th scope="col">Motivo</th>
            </tr>
          </thead>
          <tbody>
            {datos?.eventos.map((e) => (
              <tr key={e.id}>
                <td>
                  <time dateTime={e.creadoEn} title={new Date(e.creadoEn).toLocaleString("es-CO")}>
                    {fechaRelativa(e.creadoEn)}
                  </time>
                </td>
                <td>{e.tipo}</td>
                <td>{e.actor}</td>
                <td>{e.motivo ?? ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {datos?.hayMas && <p className="ayuda-campo">Se muestran los 50 más recientes.</p>}
    </section>
  );
}

function FilaForo({ foro, alCambiar }: { foro: ForoConModeradores; alCambiar: () => void }) {
  const [alias, setAlias] = useState("");
  const [mensaje, setMensaje] = useState("");

  async function cambiar(metodo: "PUT" | "DELETE", a: string) {
    setMensaje("");
    try {
      await api(`/admin/foros/${foro.id}/moderadores/${encodeURIComponent(a)}`, { metodo });
      setAlias("");
      alCambiar();
    } catch (e) {
      setMensaje(e instanceof FalloApi ? e.message : "No pudimos completar esto ahora.");
    }
  }

  return (
    <tr>
      <th scope="row">
        {foro.titulo}
        <span className="mini-lista__detalle">{foro.categoria}</span>
      </th>
      <td>
        {foro.moderadores.length === 0 && <span className="ayuda-campo">Sin moderadores</span>}
        <ul className="lista-moderadores">
          {foro.moderadores.map((m) => (
            <li key={m}>
              {m}{" "}
              <button type="button" className="boton boton--texto" onClick={() => cambiar("DELETE", m)} aria-label={`Revocar a ${m} en ${foro.titulo}`}>
                Revocar
              </button>
            </li>
          ))}
        </ul>
      </td>
      <td>
        <div className="acciones">
          <label className="visualmente-oculto" htmlFor={`alias-${foro.id}`}>
            Alias para moderar {foro.titulo}
          </label>
          <input id={`alias-${foro.id}`} type="text" className="campo-corto" placeholder="Alias" value={alias} onChange={(e) => setAlias(e.target.value)} />
          <button type="button" className="boton boton--secundario" disabled={!alias.trim()} onClick={() => cambiar("PUT", alias.trim())}>
            Asignar
          </button>
        </div>
        {mensaje && <p className="ayuda-campo" role="alert">{mensaje}</p>}
      </td>
    </tr>
  );
}

export function Admin() {
  const { yo, cargando } = useSesion();
  const [foros, setForos] = useState<ForoConModeradores[] | null>(null);
  const cargar = () => api<ForoConModeradores[]>("/admin/foros").then(setForos).catch(() => setForos([]));

  useEffect(() => {
    if (yo?.rol === "admin") void cargar();
  }, [yo]);

  if (cargando) return <p>Cargando…</p>;
  if (!yo || yo.rol !== "admin") return <Navigate to="/inicio" replace />;

  return (
    <section>
      <h1>Administración</h1>
      <Solicitudes />
      <PropuestasEventos />
      <h2 className="seccion-admin">Moderadores por foro</h2>
      <p className="entradilla">Cada moderador solo actúa en los foros que se le asignan (RN-13).</p>
      <div className="tabla-envoltura" tabIndex={0} role="region" aria-label="Moderadores por foro (se desplaza en horizontal)">
        <table className="tabla">
          <thead>
            <tr>
              <th scope="col">Foro</th>
              <th scope="col">Moderadores</th>
              <th scope="col">Asignar</th>
            </tr>
          </thead>
          <tbody>
            {foros?.map((f) => (
              <FilaForo key={f.id} foro={f} alCambiar={cargar} />
            ))}
          </tbody>
        </table>
      </div>
      <Auditoria />
    </section>
  );
}
