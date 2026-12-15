// Mi cuenta: datos mínimos (D-62), mi actividad (D-63), perfil profesional del psicólogo (D-64)
// y eliminar la cuenta (RF-38, D-44). Eliminar no se puede deshacer.
import { useEffect, useId, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import {
  PRESENTACION_MAX,
  type DatosPerfilPsicologo,
  type ElementoActividad,
  type EstadoJardin,
  type PerfilPsicologo,
  type PsicologoSeguido,
  type Yo,
} from "../../../servidor/compartido/esquemas.ts";
import { api, FalloApi } from "../api.ts";
import { fechaRelativa } from "../componentes/Historia.tsx";
import { SelectorImagen } from "../componentes/SelectorImagen.tsx";
import { useSesion } from "../sesion.tsx";

const NOMBRES_ROL = { usuario: "Persona de la comunidad", psicologo: "Psicólogo/a", admin: "Administración (máxima autoridad)" } as const;
const NOMBRES_TIPO = { historia: "Historia", comentario: "Comentario", respuesta: "Respuesta a un comentario" } as const;
const fechaLarga = (iso: string) => new Date(iso).toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric" });

/** D-79, RN-22: aparecer en «Jardineros de la semana» es voluntario y empieza apagado. */
function RankingJardin() {
  const id = useId();
  const [visible, setVisible] = useState<boolean | null>(null);
  const [mensaje, setMensaje] = useState("");
  useEffect(() => {
    api<EstadoJardin>("/jardin")
      .then((j) => setVisible(j.apareceEnRanking))
      .catch(() => setVisible(false));
  }, []);
  if (visible === null) return null;
  async function cambiar(v: boolean) {
    try {
      await api("/yo/ranking", { metodo: "PUT", cuerpo: { visible: v } });
      setVisible(v);
      setMensaje(v ? "Tu alias puede aparecer en los rankings de la semana." : "Tu alias ya no aparece en los rankings.");
    } catch (e) {
      setMensaje(e instanceof FalloApi ? e.message : "No pudimos guardar esto ahora.");
    }
  }
  return (
    <section className="pila tarjeta" aria-labelledby={`${id}-titulo`}>
      <h2 id={`${id}-titulo`}>Rankings de la semana</h2>
      <label className="opcion">
        <input type="checkbox" checked={visible} onChange={(e) => void cambiar(e.target.checked)} aria-describedby={`${id}-ayuda`} />
        <span>Aparecer en los rankings (jardín y juegos)</span>
      </label>
      <p id={`${id}-ayuda`} className="ayuda-campo">
        Si lo activas, tu alias puede salir en «Jardineros de la semana» del <Link to="/calma/jardin">jardín</Link> (sin cifras) y en el top 20 de cada{" "}
        <Link to="/juegos">juego</Link> (con tu puntaje). Los rankings se reinician cada lunes y puedes quitarlo cuando quieras.
      </p>
      <div role="status">{mensaje && <p className="aviso">{mensaje}</p>}</div>
    </section>
  );
}

/** D-68 y D-69: a quién sigo; solo lo veo yo. */
function Siguiendo() {
  const [lista, setLista] = useState<PsicologoSeguido[] | null>(null);
  useEffect(() => {
    api<PsicologoSeguido[]>("/yo/siguiendo").then(setLista).catch(() => setLista([]));
  }, []);
  return (
    <section className="pila" aria-labelledby="titulo-siguiendo">
      <h2 id="titulo-siguiendo">Psicólogos que sigo</h2>
      <p className="ayuda-campo">Solo tú ves esta lista. La campana te avisa cuando publican una charla.</p>
      {lista === null && <p>Cargando…</p>}
      {lista?.length === 0 && (
        <p className="vacio">
          Todavía no sigues a nadie. Busca en el <Link to="/psicologos">directorio de psicólogos</Link>.
        </p>
      )}
      {lista && lista.length > 0 && (
        <ul className="charlas">
          {lista.map((p) => (
            <li key={p.alias}>
              <Link to={`/psicologos/${encodeURIComponent(p.alias)}`}>{p.nombre}</Link>
              <span className="ayuda-campo">
                {" "}
                · {p.especialidad} · {p.ciudad}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function MiActividad() {
  const [lista, setLista] = useState<ElementoActividad[] | null>(null);
  useEffect(() => {
    api<ElementoActividad[]>("/yo/actividad").then(setLista).catch(() => setLista([]));
  }, []);
  return (
    <section className="pila" aria-labelledby="titulo-actividad">
      <h2 id="titulo-actividad">Mi actividad</h2>
      <p className="ayuda-campo">Solo tú ves esta lista. Aquí está todo lo que has publicado, de lo más reciente a lo más antiguo.</p>
      {lista === null && <p>Cargando…</p>}
      {lista?.length === 0 && <p className="vacio">Todavía no has publicado nada.</p>}
      {lista && lista.length > 0 && (
        <ul className="actividad">
          {lista.map((a) => (
            <li key={a.id} className="actividad__item">
              <div className="historia__meta">
                <span>
                  <strong>{NOMBRES_TIPO[a.tipo]}</strong> en <Link to={`/foro/${a.foro.slug}`}>{a.foro.titulo}</Link>
                </span>
                <time dateTime={a.creadoEn}>{fechaRelativa(a.creadoEn)}</time>
              </div>
              {a.estado === "visible" ? (
                <p className="actividad__texto">{a.contenido}</p>
              ) : (
                <p className="historia__oculta">
                  <span className={a.estado === "oculta" ? "estado estado--oculto" : "estado estado--pendiente"}>
                    {a.estado === "oculta" ? "Ocultado" : "En revisión"}
                  </span>
                  {a.estado === "oculta" ? "Moderación ocultó este texto." : "La comunidad lo está revisando."}
                </p>
              )}
              <p className="ayuda-campo actividad__datos">
                {a.sensible && <span className="etiqueta etiqueta--cuidado">Con aviso de cuidado</span>} {a.gestos} {a.gestos === 1 ? "gesto" : "gestos"} de apoyo
                {a.tipo === "historia" && ` · ${a.comentarios} ${a.comentarios === 1 ? "comentario" : "comentarios"}`}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** D-96: el psicólogo/a ve en qué punto está su solicitud de verificación. */
function EstadoVerificacion({ estado, motivo }: { estado: Yo["estadoPsicologo"]; motivo: string | null }) {
  if (estado === "VERIFICADO") {
    return (
      <section className="aviso aviso--exito" aria-labelledby="titulo-verificacion">
        <h2 id="titulo-verificacion">Cuenta verificada</h2>
        <p>
          Respondes con tu insignia, apareces en el directorio, puedes proponer charlas y tener cuentas <Link to="/seguimiento">en seguimiento</Link>.
        </p>
      </section>
    );
  }
  if (estado === "RECHAZADO") {
    return (
      <section className="aviso aviso--advertencia" aria-labelledby="titulo-verificacion">
        <h2 id="titulo-verificacion">Solicitud no aprobada</h2>
        <p>El equipo no pudo verificar tu tarjeta profesional. Puedes seguir leyendo los foros, pero no responder como psicólogo/a.</p>
        {motivo && (
          <p>
            <strong>Motivo:</strong> {motivo}
          </p>
        )}
      </section>
    );
  }
  return (
    <section className="aviso" aria-labelledby="titulo-verificacion">
      <h2 id="titulo-verificacion">
        <span className="estado estado--pendiente">En espera</span> Tu solicitud está en manos del equipo
      </h2>
      <p>
        Enviamos tu solicitud a la administración, que revisará tu tarjeta profesional. Mientras tanto puedes leer los foros y las charlas. Cuando te validen podrás responder con tu insignia,
        aparecer en el directorio, proponer charlas y poner cuentas en seguimiento. Te avisaremos en la campana.
      </p>
    </section>
  );
}

function PerfilProfesional({ alias, verificado }: { alias: string; verificado: boolean }) {
  const id = useId();
  const [datos, setDatos] = useState<DatosPerfilPsicologo | null>(null);
  const [mensaje, setMensaje] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [foto, setFoto] = useState<string | null>(null);
  useEffect(() => {
    if (verificado)
      api<PerfilPsicologo>(`/psicologos/${encodeURIComponent(alias)}`)
        .then((p) => setFoto(p.fotoUrl))
        .catch(() => undefined);
  }, [alias, verificado]);
  useEffect(() => {
    api<DatosPerfilPsicologo>("/yo/perfil-psicologo").then(setDatos).catch(() => setDatos({ presentacion: "", aniosExperiencia: null }));
  }, []);
  if (!datos) return <p>Cargando…</p>;

  async function guardar() {
    setMensaje("");
    setGuardando(true);
    try {
      await api("/yo/perfil-psicologo", { metodo: "PUT", cuerpo: datos });
      setMensaje("Guardamos tu perfil profesional.");
    } catch (e) {
      setMensaje(e instanceof FalloApi ? e.message : "No pudimos guardar esto ahora.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <section className="pila tarjeta" aria-labelledby={`${id}-titulo`}>
      <h2 id={`${id}-titulo`}>Mi perfil profesional</h2>
      <p className="ayuda-campo">
        Esto aparece en tu perfil público junto a tus datos verificados y tus charlas.{" "}
        {verificado ? <Link to={`/psicologos/${encodeURIComponent(alias)}`}>Ver mi perfil público</Link> : "Se publicará cuando el equipo verifique tu tarjeta."}
      </p>
      {verificado && (
        <SelectorImagen
          titulo="Foto de perfil"
          ruta="/yo/foto"
          urlActual={foto}
          forma="cuadrada"
          explicacion="Aparece en el directorio y en tu perfil. Se publica de inmediato y cualquiera puede reportarla; si se oculta, te avisamos en la campana."
          alCambiar={setFoto}
        />
      )}
      <div className="campo">
        <label htmlFor={`${id}-presentacion`}>Sobre mí</label>
        <textarea
          id={`${id}-presentacion`}
          rows={5}
          maxLength={PRESENTACION_MAX}
          value={datos.presentacion}
          aria-describedby={`${id}-cuenta`}
          onChange={(e) => setDatos({ ...datos, presentacion: e.target.value })}
        />
        <p id={`${id}-cuenta`} className="ayuda-campo">
          {datos.presentacion.length} de {PRESENTACION_MAX} caracteres. Cuenta cómo acompañas; deja tus datos de contacto en el campo «Contacto».
        </p>
      </div>
      <div className="campo">
        <label htmlFor={`${id}-anios`}>Años de experiencia</label>
        <input
          id={`${id}-anios`}
          type="number"
          min={0}
          max={70}
          className="campo-corto"
          value={datos.aniosExperiencia ?? ""}
          onChange={(e) => setDatos({ ...datos, aniosExperiencia: e.target.value === "" ? null : Math.max(0, Math.min(70, Math.trunc(Number(e.target.value)))) })}
        />
      </div>
      <div role="status">{mensaje && <p className="aviso">{mensaje}</p>}</div>
      <button type="button" className="boton" onClick={guardar} disabled={guardando}>
        {guardando ? "Guardando…" : "Guardar perfil"}
      </button>
    </section>
  );
}

export function Cuenta() {
  const { yo, cargando, recargar } = useSesion();
  const navegar = useNavigate();
  const id = useId();
  const [contrasena, setContrasena] = useState("");
  const [confirmo, setConfirmo] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [enviando, setEnviando] = useState(false);

  if (cargando) return <p>Cargando…</p>;
  if (!yo) return <Navigate to="/entrar" replace />;

  async function eliminar() {
    setMensaje("");
    setEnviando(true);
    try {
      await api("/cuenta", { metodo: "DELETE", cuerpo: { contrasena, confirmo: true } });
      await recargar();
      navegar("/cuenta-eliminada");
    } catch (e) {
      setMensaje(e instanceof FalloApi ? e.message : "No pudimos eliminar la cuenta ahora.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section className="lectura pila">
      <h1>Mi cuenta</h1>
      <dl className="evento__datos">
        <dt>Alias</dt>
        <dd>{yo.alias}</dd>
        <dt>Tipo de cuenta</dt>
        <dd>{NOMBRES_ROL[yo.rol]}</dd>
        <dt>En EntreNos desde</dt>
        <dd>{fechaLarga(yo.creadoEn)}</dd>
        {yo.rangoEdad && (
          <>
            <dt>Rango de edad</dt>
            <dd>{yo.rangoEdad === "14_17" ? "Entre 14 y 17" : "18 o más"}</dd>
          </>
        )}
      </dl>
      <p>No guardamos tu nombre, correo ni teléfono. Si olvidas la contraseña, usa tu frase de 5 palabras.</p>
      {yo.rol === "admin" && (
        <p>
          Como administración puedes ver la lista de cuentas en <Link to="/admin">Administración</Link>.
        </p>
      )}

      {yo.rol === "psicologo" && <EstadoVerificacion estado={yo.estadoPsicologo} motivo={yo.motivoRechazo} />}
      {/* D-96: en espera de validación solo se lee; el perfil profesional se edita una vez verificado. */}
      {yo.rol === "psicologo" && yo.estadoPsicologo === "VERIFICADO" && <PerfilProfesional alias={yo.alias} verificado />}
      {yo.rol !== "admin" && <RankingJardin />}
      {yo.rol !== "admin" && <Siguiendo />}
      {yo.rol !== "admin" && <MiActividad />}

      {yo.rol !== "admin" && (
        <section className="zona-eliminar" aria-labelledby={`${id}-titulo`}>
          <h2 id={`${id}-titulo`}>Eliminar mi cuenta</h2>
          <p>
            Se borrarán para siempre tu alias, tus historias (con los comentarios que recibieron), tus comentarios (con sus respuestas), tus textos de «Solo para mí», tus gestos de apoyo y tus
            reportes. <strong>No se puede deshacer.</strong>
          </p>
          <div className="campo">
            <label htmlFor={`${id}-clave`}>Escribe tu contraseña para confirmar</label>
            <input id={`${id}-clave`} type="password" autoComplete="current-password" value={contrasena} onChange={(e) => setContrasena(e.target.value)} />
          </div>
          <label className="opcion">
            <input type="checkbox" checked={confirmo} onChange={(e) => setConfirmo(e.target.checked)} />
            <span>Entiendo que mi cuenta y mis textos se eliminarán para siempre.</span>
          </label>
          <div role="alert">{mensaje && <p className="mensaje-campo">{mensaje}</p>}</div>
          <button type="button" className="boton boton--eliminar" disabled={!confirmo || !contrasena || enviando} onClick={eliminar}>
            {enviando ? "Eliminando…" : "Eliminar mi cuenta"}
          </button>
        </section>
      )}
    </section>
  );
}

export function CuentaEliminada() {
  return (
    <section className="lectura pila">
      <h1>Tu cuenta se eliminó</h1>
      <p>Borramos tu alias y todo lo que escribiste. Gracias por haber estado aquí.</p>
      <p>Si en algún momento te sientes mal, el botón «Necesito ayuda ahora» sigue disponible, también sin cuenta.</p>
    </section>
  );
}
