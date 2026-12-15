// Solicitud de verificación de psicólogos (RF-29). Su identidad profesional es pública solo si se verifica.
// D-98: enviar la solicitud no abre sesión; la cuenta se activa cuando la administración la aprueba.
import { useEffect, useId, useState, type ChangeEvent, type FormEvent } from "react";
import { Link } from "react-router";
import { ALIAS_MAX, CONTRASENA_MIN, type OpcionesPsicologo } from "../../../servidor/compartido/esquemas.ts";
import { validarSolicitud, type CamposSolicitud } from "../../../servidor/compartido/validacion.ts";
import { api, FalloApi } from "../api.ts";

const OTRA = "__otra__";
type Campo = keyof CamposSolicitud;

export function SolicitudPsicologo() {
  const id = useId();
  const [datos, setDatos] = useState<CamposSolicitud>({ alias: "", contrasena: "", nombre: "", tarjetaProfesional: "", ciudad: "", especialidad: "", contacto: "" });
  const [aceptaciones, setAceptaciones] = useState({ normas: false, noClinico: false });
  const [opciones, setOpciones] = useState<OpcionesPsicologo>({ ciudades: [], especialidades: [] });
  // Qué eligió en cada lista: una opción, «Otra» (escribe la suya) o nada todavía.
  const [eleccion, setEleccion] = useState({ ciudad: "", especialidad: "" });
  const [mensaje, setMensaje] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [enviada, setEnviada] = useState(false);
  // D-97: cada campo se valida al salir de él y todos al enviar, con las mismas reglas del servidor.
  const [tocados, setTocados] = useState<Partial<Record<Campo, boolean>>>({});
  const [erroresServidor, setErroresServidor] = useState<Partial<Record<Campo, string>>>({});

  useEffect(() => {
    api<OpcionesPsicologo>("/psicologos/opciones")
      .then(setOpciones)
      .catch(() => null);
  }, []);

  const errores = validarSolicitud(datos);
  const errorDe = (c: Campo) => (tocados[c] ? errores[c] : undefined) ?? erroresServidor[c];
  const tocar = (c: Campo) => setTocados((t) => ({ ...t, [c]: true }));
  const cambiar = (c: Campo, v: string) => {
    setDatos((d) => ({ ...d, [c]: v }));
    setErroresServidor((e) => ({ ...e, [c]: undefined }));
  };
  const accesible = (c: Campo) => ({
    "aria-invalid": errorDe(c) ? true : undefined,
    "aria-describedby": errorDe(c) ? `${id}-${c}-error` : undefined,
  });
  const propsCampo = (c: Campo) => ({
    id: `${id}-${c}`,
    value: datos[c],
    onChange: (e: ChangeEvent<HTMLInputElement>) => cambiar(c, e.target.value),
    onBlur: () => tocar(c),
    ...accesible(c),
  });
  const mensajeCampo = (c: Campo) =>
    errorDe(c) ? (
      <span id={`${id}-${c}-error`} className="mensaje-campo">
        {errorDe(c)}
      </span>
    ) : null;

  /** Lista desplegable con la opción «Otra», que abre un campo para escribirla. */
  function Lista({ campo, etiqueta, lista, otraEtiqueta }: { campo: "ciudad" | "especialidad"; etiqueta: string; lista: string[]; otraEtiqueta: string }) {
    const elegida = eleccion[campo];
    return (
      <div className="campo">
        <label htmlFor={`${id}-${campo}`}>{etiqueta}</label>
        <select
          id={`${id}-${campo}`}
          value={elegida}
          onChange={(e) => {
            const v = e.target.value;
            setEleccion((x) => ({ ...x, [campo]: v }));
            cambiar(campo, v === OTRA ? "" : v);
            // Al pasar a «Otra», el aviso espera a que escriba y salga del campo.
            setTocados((t) => ({ ...t, [campo]: v !== OTRA }));
          }}
          onBlur={(e) => e.target.value !== OTRA && tocar(campo)}
          {...(elegida === OTRA ? {} : accesible(campo))}
        >
          <option value="" disabled>
            Elige una opción…
          </option>
          {lista.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
          <option value={OTRA}>{otraEtiqueta}</option>
        </select>
        {elegida === OTRA && (
          <>
            <label htmlFor={`${id}-${campo}-otra`} className="visualmente-oculto">
              Escribe {campo === "ciudad" ? "tu ciudad" : "tu especialidad"}
            </label>
            <input
              {...propsCampo(campo)}
              id={`${id}-${campo}-otra`}
              type="text"
              autoFocus
              placeholder={campo === "ciudad" ? "Escribe tu ciudad" : "Escribe tu especialidad"}
            />
          </>
        )}
        {mensajeCampo(campo)}
      </div>
    );
  }

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setMensaje("");
    setTocados(Object.fromEntries(Object.keys(datos).map((c) => [c, true])));
    const primero = Object.keys(errores)[0] as Campo | undefined;
    if (primero) {
      setMensaje("Revisa los campos marcados.");
      const otra = (primero === "ciudad" || primero === "especialidad") && eleccion[primero] === OTRA;
      document.getElementById(`${id}-${primero}${otra ? "-otra" : ""}`)?.focus();
      return;
    }
    setEnviando(true);
    try {
      await api("/psicologos/solicitud", { metodo: "POST", cuerpo: { ...datos, aceptaciones } });
      setEnviada(true);
      window.scrollTo({ top: 0 });
    } catch (err) {
      setMensaje(err instanceof FalloApi ? err.message : "No pudimos enviar la solicitud ahora.");
      if (err instanceof FalloApi) {
        const porCampo = (err.error.detalles as { errores?: Partial<Record<Campo, string>> } | undefined)?.errores;
        if (porCampo) setErroresServidor(porCampo);
        if (err.error.codigo === "ALIAS_OCUPADO") setErroresServidor((x) => ({ ...x, alias: err.message }));
        if (err.error.codigo === "TARJETA_REGISTRADA") setErroresServidor((x) => ({ ...x, tarjetaProfesional: err.message }));
      }
    } finally {
      setEnviando(false);
    }
  }

  if (enviada) {
    return (
      <section className="lectura pila" aria-labelledby={`${id}-enviada`}>
        <h1 id={`${id}-enviada`}>Recibimos tu solicitud</h1>
        <p className="aviso">
          <span className="estado estado--pendiente">En espera</span> Tu solicitud está en espera de que la administración verifique tu tarjeta profesional. Tu cuenta todavía no está
          activa: podrás entrar con el alias <strong>{datos.alias.trim()}</strong> y tu contraseña cuando la aprueben.
        </p>
        <p>Si intentas entrar antes, te diremos en qué punto está la revisión.</p>
        <div className="acciones">
          <Link to="/psicologos" className="boton boton--secundario">
            Volver al directorio
          </Link>
          <Link to="/entrar">Ir a entrar</Link>
        </div>
      </section>
    );
  }

  return (
    <section className="lectura">
      <h1>Solicitud de psicólogo/a</h1>
      <p className="entradilla">
        La administración revisa cada solicitud antes de activar la cuenta. Tus datos profesionales serán públicos en el directorio solo cuando el equipo verifique tu tarjeta. Podrás
        responder en los foros con tu insignia; nunca enviar mensajes privados.
      </p>
      <form className="formulario pila" onSubmit={enviar} noValidate>
        <div className="campo">
          <label htmlFor={`${id}-alias`}>Alias para entrar</label>
          <input {...propsCampo("alias")} type="text" maxLength={ALIAS_MAX} autoComplete="username" />
          <span className="ayuda-campo">Entre 3 y {ALIAS_MAX} caracteres: letras, números o guion bajo.</span>
          {mensajeCampo("alias")}
        </div>
        <div className="campo">
          <label htmlFor={`${id}-contrasena`}>Contraseña</label>
          <input {...propsCampo("contrasena")} type="password" autoComplete="new-password" />
          <span className="ayuda-campo">Al menos {CONTRASENA_MIN} caracteres.</span>
          {mensajeCampo("contrasena")}
        </div>
        <div className="campo">
          <label htmlFor={`${id}-nombre`}>Nombre completo</label>
          <input {...propsCampo("nombre")} type="text" autoComplete="name" />
          {mensajeCampo("nombre")}
        </div>
        <div className="campo">
          <label htmlFor={`${id}-tarjetaProfesional`}>Número de tarjeta profesional</label>
          <input {...propsCampo("tarjetaProfesional")} type="text" />
          {mensajeCampo("tarjetaProfesional")}
        </div>
        {Lista({ campo: "ciudad", etiqueta: "Ciudad donde atiendes", lista: opciones.ciudades, otraEtiqueta: "Otra ciudad…" })}
        {Lista({ campo: "especialidad", etiqueta: "Especialidad", lista: opciones.especialidades, otraEtiqueta: "Otra especialidad…" })}
        <div className="campo">
          <label htmlFor={`${id}-contacto`}>Medio de contacto público (correo o teléfono del consultorio)</label>
          <input {...propsCampo("contacto")} type="text" />
          {mensajeCampo("contacto")}
        </div>
        <fieldset className="grupo">
          <legend className="visualmente-oculto">Aceptaciones</legend>
          <label className="opcion">
            <input type="checkbox" checked={aceptaciones.normas} onChange={(e) => setAceptaciones({ ...aceptaciones, normas: e.target.checked })} />
            <span>Acepto las normas de convivencia y que no hay mensajes privados con usuarios.</span>
          </label>
          <label className="opcion">
            <input type="checkbox" checked={aceptaciones.noClinico} onChange={(e) => setAceptaciones({ ...aceptaciones, noClinico: e.target.checked })} />
            <span>Entiendo que lo que responda es orientación general, no una consulta clínica.</span>
          </label>
        </fieldset>
        <div role="alert" aria-live="assertive">
          {mensaje && <p className="aviso aviso--advertencia">{mensaje}</p>}
        </div>
        <div className="acciones">
          <button className="boton" disabled={enviando || !aceptaciones.normas || !aceptaciones.noClinico}>
            {enviando ? "Enviando…" : "Enviar solicitud"}
          </button>
          <Link to="/psicologos">Volver al directorio</Link>
        </div>
      </form>
    </section>
  );
}
