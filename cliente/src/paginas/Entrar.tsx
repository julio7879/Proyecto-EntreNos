import { useId, useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import { api, FalloApi } from "../api.ts";
import { PanelConfianza } from "../componentes/PanelConfianza.tsx";
import { useSesion } from "../sesion.tsx";

export function Entrar() {
  const { yo, recargar } = useSesion();
  const navegar = useNavigate();
  const [alias, setAlias] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [recordar, setRecordar] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [enviando, setEnviando] = useState(false);
  const id = useId();

  if (yo) return <Navigate to="/inicio" replace />;

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setMensaje("");
    try {
      await api("/sesion", { metodo: "POST", cuerpo: { alias, contrasena, recordar } });
      await recargar();
      navegar("/inicio");
    } catch (err) {
      setMensaje(err instanceof FalloApi ? err.message : "No pudimos entrar ahora.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="dos-columnas">
    <section>
      <h1>Qué bueno verte de nuevo</h1>
      <form className="formulario pila" onSubmit={enviar} noValidate>
        <div className="campo">
          <label htmlFor={`${id}-alias`}>Alias</label>
          <input id={`${id}-alias`} type="text" autoComplete="username" value={alias} onChange={(e) => setAlias(e.target.value)} required />
        </div>
        <div className="campo">
          <label htmlFor={`${id}-clave`}>Contraseña</label>
          <input
            id={`${id}-clave`}
            type="password"
            autoComplete="current-password"
            value={contrasena}
            onChange={(e) => setContrasena(e.target.value)}
            required
          />
        </div>
        <label className="opcion">
          <input type="checkbox" checked={recordar} onChange={(e) => setRecordar(e.target.checked)} />
          <span>
            Recordar este dispositivo por 30 días
            <span className="ayuda-campo"> (no lo marques en un equipo compartido)</span>
          </span>
        </label>
        <div role="alert" aria-live="assertive">
          {mensaje && <p className="aviso aviso--advertencia">{mensaje}</p>}
        </div>
        <div className="acciones">
          <button className="boton" disabled={enviando || !alias || !contrasena}>
            {enviando ? "Entrando…" : "Entrar"}
          </button>
          <Link to="/registro">Crear una cuenta</Link>
          <Link to="/recuperar">¿Olvidaste tu contraseña?</Link>
        </div>
      </form>
    </section>
    <PanelConfianza />
    </div>
  );
}
