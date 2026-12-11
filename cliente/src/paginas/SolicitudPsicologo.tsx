// Solicitud de verificación de psicólogos (RF-29). Su identidad profesional es pública solo si se verifica.
import { useId, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { ALIAS_MAX, CONTRASENA_MIN } from "../../../servidor/compartido/esquemas.ts";
import { api, FalloApi } from "../api.ts";
import { useSesion } from "../sesion.tsx";

const CAMPOS = [
  { clave: "nombre", etiqueta: "Nombre completo", tipo: "text" },
  { clave: "tarjetaProfesional", etiqueta: "Número de tarjeta profesional", tipo: "text" },
  { clave: "ciudad", etiqueta: "Ciudad", tipo: "text" },
  { clave: "especialidad", etiqueta: "Especialidad", tipo: "text" },
  { clave: "contacto", etiqueta: "Medio de contacto público (correo o teléfono del consultorio)", tipo: "text" },
] as const;

export function SolicitudPsicologo() {
  const { recargar } = useSesion();
  const navegar = useNavigate();
  const id = useId();
  const [datos, setDatos] = useState({ alias: "", contrasena: "", nombre: "", tarjetaProfesional: "", ciudad: "", especialidad: "", contacto: "" });
  const [aceptaciones, setAceptaciones] = useState({ normas: false, noClinico: false });
  const [mensaje, setMensaje] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setMensaje("");
    setEnviando(true);
    try {
      await api("/psicologos/solicitud", { metodo: "POST", cuerpo: { ...datos, aceptaciones } });
      await recargar();
      navegar("/inicio");
    } catch (err) {
      setMensaje(err instanceof FalloApi ? err.message : "No pudimos enviar la solicitud ahora.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section className="lectura">
      <h1>Solicitud de psicólogo/a</h1>
      <p className="entradilla">
        Tus datos profesionales serán públicos en el directorio solo cuando el equipo verifique tu tarjeta. Podrás responder en los foros con tu insignia; nunca enviar mensajes privados.
      </p>
      <form className="formulario pila" onSubmit={enviar} noValidate>
        <div className="campo">
          <label htmlFor={`${id}-alias`}>Alias para entrar</label>
          <input id={`${id}-alias`} type="text" maxLength={ALIAS_MAX} autoComplete="username" value={datos.alias} onChange={(e) => setDatos({ ...datos, alias: e.target.value })} />
        </div>
        <div className="campo">
          <label htmlFor={`${id}-clave`}>Contraseña</label>
          <input id={`${id}-clave`} type="password" autoComplete="new-password" value={datos.contrasena} onChange={(e) => setDatos({ ...datos, contrasena: e.target.value })} />
          <span className="ayuda-campo">Al menos {CONTRASENA_MIN} caracteres.</span>
        </div>
        {CAMPOS.map((c) => (
          <div className="campo" key={c.clave}>
            <label htmlFor={`${id}-${c.clave}`}>{c.etiqueta}</label>
            <input id={`${id}-${c.clave}`} type={c.tipo} value={datos[c.clave]} onChange={(e) => setDatos({ ...datos, [c.clave]: e.target.value })} />
          </div>
        ))}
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
