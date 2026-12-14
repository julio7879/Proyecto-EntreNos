// Administración: cuentas (D-62), solicitudes de psicólogos (RF-30), imágenes reportadas (RF-49),
// moderadores por foro (RF-27) y auditoría (RF-34).
import { useEffect, useState } from "react";
import { Navigate } from "react-router";
import {
  NOMBRES_MOTIVO,
  type CartaReportada,
  type CuentaAdmin,
  type EventoAuditoriaPublico,
  type EventoPendiente,
  type ForoConModeradores,
  type ImagenReportada,
  type MotivoReporte,
  type SolicitudPsicologo,
} from "../../../servidor/compartido/esquemas.ts";
import { api, FalloApi } from "../api.ts";
import { AvatarAlias } from "../componentes/AvatarAlias.tsx";
import { fechaEvento } from "../componentes/Eventos.tsx";
import { fechaRelativa } from "../componentes/Historia.tsx";
import { useSesion } from "../sesion.tsx";

const ROLES = { usuario: "Persona", psicologo: "Psicólogo/a", admin: "Administración" } as const;
const ESTADOS_PSI = { PENDIENTE: "pendiente", VERIFICADO: "verificado/a", RECHAZADO: "rechazado/a" } as const;
const CLASE_ESTADO_PSI = {
  PENDIENTE: "estado estado--pendiente",
  VERIFICADO: "estado estado--verificado",
  RECHAZADO: "estado estado--rechazado",
} as const;

type SeccionAdmin = "todas" | "cuentas" | "solicitudes" | "charlas" | "imagenes" | "cartas" | "moderadores" | "auditoria";

/** D-62: datos de cada cuenta y conteos; nunca los textos agrupados por persona (RN-01). */
function Cuentas({ alContar }: { alContar: (n: number) => void }) {
  const [lista, setLista] = useState<CuentaAdmin[] | null>(null);
  const [filtro, setFiltro] = useState("");
  useEffect(() => {
    api<CuentaAdmin[]>("/admin/cuentas")
      .then((datos) => {
        setLista(datos);
        alContar(datos.length);
      })
      .catch(() => setLista([]));
  }, [alContar]);
  const visibles = (lista ?? []).filter((c) => c.alias.toLowerCase().includes(filtro.trim().toLowerCase()));
  return (
    <section className="seccion-admin" aria-labelledby="titulo-cuentas">
      <div className="seccion-admin__cabecera">
        <div>
          <h2 id="titulo-cuentas">Cuentas</h2>
          <p className="ayuda-campo">
            {lista ? `${lista.length} cuentas.` : "Cargando…"} Para cuidar el anonimato, aquí no se leen los textos de cada persona agrupados: eso se revisa en
            cada foro y en la cola de moderación.
          </p>
        </div>
        <div className="campo">
          <label htmlFor="filtro-cuentas" className="visualmente-oculto">
            Buscar por alias
          </label>
          <input id="filtro-cuentas" type="search" className="campo-corto" placeholder="Buscar por alias…" value={filtro} onChange={(e) => setFiltro(e.target.value)} />
        </div>
      </div>
      <div className="tabla-envoltura" tabIndex={0} role="region" aria-label="Cuentas (se desplaza en horizontal)">
        <table className="tabla">
          <thead>
            <tr>
              <th scope="col">Alias</th>
              <th scope="col">Tipo</th>
              <th scope="col">Edad</th>
              <th scope="col">Alta</th>
              <th scope="col">Historias</th>
              <th scope="col">Comentarios</th>
            </tr>
          </thead>
          <tbody>
            {visibles.map((c) => (
              <tr key={c.alias}>
                <th scope="row">
                  <span className="tabla-usuario">
                    <AvatarAlias nombre={c.alias} tamano="xs" verificado={c.estadoPsicologo === "VERIFICADO"} />
                    <span>{c.alias}</span>
                  </span>
                </th>
                <td>
                  <span className="tabla-rol">
                    {ROLES[c.rol]}
                    {c.estadoPsicologo && <span className={CLASE_ESTADO_PSI[c.estadoPsicologo]}>{ESTADOS_PSI[c.estadoPsicologo]}</span>}
                  </span>
                </td>
                <td>{c.rangoEdad === "14_17" ? "14–17" : c.rangoEdad === "18_mas" ? "18 o más" : "—"}</td>
                <td>
                  <time dateTime={c.creadoEn}>{new Date(c.creadoEn).toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric" })}</time>
                </td>
                <td>{c.historias}</td>
                <td>{c.comentarios}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {lista && visibles.length === 0 && <p className="vacio">Ninguna cuenta coincide con «{filtro.trim()}».</p>}
    </section>
  );
}

function Solicitudes({ alContar }: { alContar: (n: number) => void }) {
  const [lista, setLista] = useState<SolicitudPsicologo[] | null>(null);
  const [motivos, setMotivos] = useState<Record<string, string>>({});
  const [mensaje, setMensaje] = useState("");
  const cargar = () =>
    api<SolicitudPsicologo[]>("/admin/solicitudes")
      .then((datos) => {
        setLista(datos);
        alContar(datos.length);
      })
      .catch(() => setLista([]));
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
            <span className="estado estado--pendiente">Pendiente de verificación</span>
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

function PropuestasEventos({ alContar }: { alContar: (n: number) => void }) {
  const [lista, setLista] = useState<EventoPendiente[] | null>(null);
  const [motivos, setMotivos] = useState<Record<string, string>>({});
  const [mensaje, setMensaje] = useState("");
  const cargar = () =>
    api<EventoPendiente[]>("/admin/eventos/pendientes")
      .then((datos) => {
        setLista(datos);
        alContar(datos.length);
      })
      .catch(() => setLista([]));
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
            <span className="estado estado--pendiente">Propuesta pendiente</span>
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
      <div className="seccion-admin__cabecera">
        <div>
          <h2 id="titulo-auditoria">Auditoría</h2>
          <p className="ayuda-campo">Registro de solo lectura: nadie puede editar ni borrar estos eventos. Nunca incluye el texto de las publicaciones.</p>
        </div>
        <div className="campo">
          <label htmlFor="filtro-auditoria" className="visualmente-oculto">
            Tipo de evento
          </label>
          <select id="filtro-auditoria" className="campo-corto" value={tipo} onChange={(e) => setTipo(e.target.value)}>
            <option value="">Todos los eventos</option>
            {datos?.tipos.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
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
                <td>
                  <span className="etiqueta">{e.tipo}</span>
                </td>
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
              <span className="etiqueta">{m}</span>{" "}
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
          <button type="button" className="boton boton--secundario boton--compacto" disabled={!alias.trim()} onClick={() => cambiar("PUT", alias.trim())}>
            Asignar
          </button>
        </div>
        {mensaje && <p className="ayuda-campo" role="alert">{mensaje}</p>}
      </td>
    </tr>
  );
}

const ESTADOS_IMAGEN = { visible: "Visible", oculta_provisional: "Oculta mientras se revisa", oculta: "Oculta" } as const;
const USOS_IMAGEN = { foto_psicologo: "Foto de perfil", portada_evento: "Portada de charla" } as const;

/** RF-49, D-75: fotos y portadas con reportes. El admin decide con motivo; queda en la auditoría. */
function ImagenesReportadas() {
  const [lista, setLista] = useState<ImagenReportada[] | null>(null);
  const [motivos, setMotivos] = useState<Record<string, string>>({});
  const [mensaje, setMensaje] = useState("");
  const cargar = () =>
    api<ImagenReportada[]>("/admin/imagenes/reportadas")
      .then(setLista)
      .catch(() => setLista([]));
  useEffect(() => {
    void cargar();
  }, []);

  async function decidir(id: string, accion: "ocultar" | "restaurar") {
    try {
      await api(`/admin/imagenes/${id}/${accion}`, { metodo: "POST", cuerpo: { motivo: motivos[id] ?? "" } });
      await cargar();
      setMensaje(accion === "ocultar" ? "Imagen oculta. Avisamos a quien la subió." : "Imagen visible de nuevo.");
    } catch (e) {
      setMensaje(e instanceof FalloApi ? e.message : "No pudimos completar esto ahora.");
    }
  }

  return (
    <section className="seccion-admin" aria-labelledby="titulo-imagenes">
      <h2 id="titulo-imagenes">Imágenes reportadas</h2>
      <p className="ayuda-campo">Fotos de psicólogos y portadas de charlas. Con 3 reportes de cuentas distintas se ocultan solas hasta que decidas.</p>
      {mensaje && <p className="aviso" role="status">{mensaje}</p>}
      {lista?.length === 0 && <p className="vacio">No hay imágenes reportadas.</p>}
      <ul className="directorio">
        {lista?.map((img) => (
          <li key={img.id} className="tarjeta-psicologo">
            <img className={`imagen-reportada imagen-reportada--${img.uso}`} src={img.url} alt={`${USOS_IMAGEN[img.uso]} de ${img.de}`} />
            <h3>
              {USOS_IMAGEN[img.uso]} · {img.de}
            </h3>
            <span className={img.estado === "visible" ? "estado estado--pendiente" : "estado estado--rechazado"}>{ESTADOS_IMAGEN[img.estado]}</span>
            <dl>
              <dt>Reportes</dt>
              <dd>
                {img.reportes} ·{" "}
                {Object.entries(img.motivos)
                  .map(([m, n]) => `${NOMBRES_MOTIVO[m as MotivoReporte]} (${n})`)
                  .join(", ")}
              </dd>
              <dt>Subida</dt>
              <dd>{fechaRelativa(img.creadoEn)}</dd>
            </dl>
            <div className="campo">
              <label htmlFor={`motivo-img-${img.id}`}>Motivo (mínimo 10 caracteres)</label>
              <input id={`motivo-img-${img.id}`} type="text" value={motivos[img.id] ?? ""} onChange={(ev) => setMotivos({ ...motivos, [img.id]: ev.target.value })} />
            </div>
            <div className="acciones">
              <button type="button" className="boton" disabled={(motivos[img.id] ?? "").trim().length < 10} onClick={() => decidir(img.id, "restaurar")}>
                Mantener visible
              </button>
              <button type="button" className="boton boton--secundario" disabled={(motivos[img.id] ?? "").trim().length < 10} onClick={() => decidir(img.id, "ocultar")}>
                Ocultar
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** D-81: cartas y respuestas reportadas. Un reporte las oculta al instante; el admin decide con motivo. */
function CartasReportadas() {
  const [lista, setLista] = useState<CartaReportada[] | null>(null);
  const [motivos, setMotivos] = useState<Record<string, string>>({});
  const [mensaje, setMensaje] = useState("");
  const cargar = () =>
    api<CartaReportada[]>("/admin/cartas/reportadas")
      .then(setLista)
      .catch(() => setLista([]));
  useEffect(() => {
    void cargar();
  }, []);
  const clave = (c: CartaReportada) => `${c.id}-${c.objeto}`;

  async function decidir(c: CartaReportada, accion: "ocultar" | "restaurar") {
    try {
      await api(`/admin/cartas/${c.id}/${accion}`, { metodo: "POST", cuerpo: { motivo: motivos[clave(c)] ?? "", objeto: c.objeto } });
      await cargar();
      setMensaje(accion === "ocultar" ? "Oculta. Nadie más podrá leerla." : "Visible de nuevo.");
    } catch (e) {
      setMensaje(e instanceof FalloApi ? e.message : "No pudimos completar esto ahora.");
    }
  }

  return (
    <section className="seccion-admin" aria-labelledby="titulo-cartas">
      <h2 id="titulo-cartas">Cartas reportadas</h2>
      <p className="ayuda-campo">Cartas a un desconocido y sus respuestas. Cada texto tiene un solo lector, así que un reporte basta para ocultarlo mientras decides. No se muestra quién escribió.</p>
      {mensaje && <p className="aviso" role="status">{mensaje}</p>}
      {lista?.length === 0 && <p className="vacio">No hay cartas reportadas.</p>}
      <ul className="directorio">
        {lista?.map((c) => (
          <li key={clave(c)} className="tarjeta-psicologo">
            <h3>{c.objeto === "carta" ? "Carta" : "Respuesta a una carta"}</h3>
            <span className={c.estado === "visible" ? "estado estado--pendiente" : "estado estado--rechazado"}>{c.estado === "oculta" ? "Oculta" : c.estado === "visible" ? "Visible" : "Oculta mientras se revisa"}</span>
            <p className="cartas__texto">{c.texto}</p>
            <dl>
              <dt>Motivo del reporte</dt>
              <dd>
                {Object.entries(c.motivos)
                  .map(([m, n]) => `${NOMBRES_MOTIVO[m as MotivoReporte]} (${n})`)
                  .join(", ")}
              </dd>
              <dt>Escrita</dt>
              <dd>{fechaRelativa(c.creadoEn)}</dd>
            </dl>
            <div className="campo">
              <label htmlFor={`motivo-carta-${clave(c)}`}>Motivo (mínimo 10 caracteres)</label>
              <input id={`motivo-carta-${clave(c)}`} type="text" value={motivos[clave(c)] ?? ""} onChange={(ev) => setMotivos({ ...motivos, [clave(c)]: ev.target.value })} />
            </div>
            <div className="acciones">
              <button type="button" className="boton" disabled={(motivos[clave(c)] ?? "").trim().length < 10} onClick={() => decidir(c, "restaurar")}>
                Mantener visible
              </button>
              <button type="button" className="boton boton--secundario" disabled={(motivos[clave(c)] ?? "").trim().length < 10} onClick={() => decidir(c, "ocultar")}>
                Ocultar
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

const PESTANAS: { clave: SeccionAdmin; etiqueta: string }[] = [
  { clave: "todas", etiqueta: "Todo" },
  { clave: "cuentas", etiqueta: "Cuentas" },
  { clave: "solicitudes", etiqueta: "Solicitudes" },
  { clave: "charlas", etiqueta: "Propuestas de charlas" },
  { clave: "imagenes", etiqueta: "Imágenes reportadas" },
  { clave: "cartas", etiqueta: "Cartas reportadas" },
  { clave: "moderadores", etiqueta: "Moderadores" },
  { clave: "auditoria", etiqueta: "Auditoría" },
];

export function Admin() {
  const { yo, cargando } = useSesion();
  const [foros, setForos] = useState<ForoConModeradores[] | null>(null);
  const [seccion, setSeccion] = useState<SeccionAdmin>("todas");
  const [totalCuentas, setTotalCuentas] = useState<number | null>(null);
  const [totalSolicitudes, setTotalSolicitudes] = useState<number | null>(null);
  const [totalPropuestas, setTotalPropuestas] = useState<number | null>(null);

  const cargar = () => api<ForoConModeradores[]>("/admin/foros").then(setForos).catch(() => setForos([]));

  useEffect(() => {
    if (yo?.rol === "admin") void cargar();
  }, [yo]);

  if (cargando) return <p>Cargando…</p>;
  if (!yo || yo.rol !== "admin") return <Navigate to="/inicio" replace />;

  const mostrar = (s: SeccionAdmin) => seccion === "todas" || seccion === s;

  return (
    <section className="panel-gestion">
      <header className="panel-gestion__cabecera">
        <div>
          <span className="paso">Gobierno y trazabilidad</span>
          <h1>Administración</h1>
          <p className="entradilla">Gestiona cuentas, verificaciones de psicólogos, charlas, moderadores y registro de auditoría.</p>
        </div>
        <span className="estado-en-linea">
          <span className="estado-en-linea__punto" aria-hidden="true" />
          Administración activa · {yo.alias}
        </span>
      </header>

      <div className="kpi-rejilla" aria-label="Resumen general">
        <div className="kpi-tarjeta">
          <span className="kpi-tarjeta__etiqueta">Cuentas activas</span>
          <strong className="kpi-tarjeta__valor">{totalCuentas ?? "—"}</strong>
        </div>
        <div className="kpi-tarjeta">
          <span className="kpi-tarjeta__etiqueta">Solicitudes pendientes</span>
          <strong className="kpi-tarjeta__valor">{totalSolicitudes ?? "—"}</strong>
        </div>
        <div className="kpi-tarjeta">
          <span className="kpi-tarjeta__etiqueta">Charlas por revisar</span>
          <strong className="kpi-tarjeta__valor">{totalPropuestas ?? "—"}</strong>
        </div>
        <div className="kpi-tarjeta">
          <span className="kpi-tarjeta__etiqueta">Foros configurados</span>
          <strong className="kpi-tarjeta__valor">{foros?.length ?? "—"}</strong>
        </div>
      </div>

      <nav className="admin-pestanas" aria-label="Secciones de administración">
        {PESTANAS.map((p) => (
          <button
            key={p.clave}
            type="button"
            className={`filtro-chip ${seccion === p.clave ? "filtro-chip--activo" : ""}`}
            aria-pressed={seccion === p.clave}
            onClick={() => setSeccion(p.clave)}
          >
            {p.etiqueta}
          </button>
        ))}
      </nav>

      {mostrar("cuentas") && <Cuentas alContar={setTotalCuentas} />}
      {mostrar("solicitudes") && <Solicitudes alContar={setTotalSolicitudes} />}
      {mostrar("charlas") && <PropuestasEventos alContar={setTotalPropuestas} />}
      {mostrar("imagenes") && <ImagenesReportadas />}
      {mostrar("cartas") && <CartasReportadas />}
      {mostrar("moderadores") && (
        <section className="seccion-admin" aria-labelledby="titulo-moderadores">
          <h2 id="titulo-moderadores">Moderadores por foro</h2>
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
        </section>
      )}
      {mostrar("auditoria") && <Auditoria />}
    </section>
  );
}
