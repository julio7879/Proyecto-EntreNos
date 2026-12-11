// Mi cuenta: datos mínimos y eliminar la cuenta (RF-38, D-44). No se puede deshacer.
import { useId, useState } from "react";
import { Navigate, useNavigate } from "react-router";
import { api, FalloApi } from "../api.ts";
import { useSesion } from "../sesion.tsx";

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
        {yo.rangoEdad && (
          <>
            <dt>Rango de edad</dt>
            <dd>{yo.rangoEdad === "14_17" ? "Entre 14 y 17" : "18 o más"}</dd>
          </>
        )}
      </dl>
      <p>No guardamos tu nombre, correo ni teléfono. Si olvidas la contraseña, usa tu frase de 5 palabras.</p>

      {yo.rol !== "admin" && (
        <section className="zona-eliminar" aria-labelledby={`${id}-titulo`}>
          <h2 id={`${id}-titulo`}>Eliminar mi cuenta</h2>
          <p>
            Se borrarán para siempre tu alias, tus historias (con las respuestas que recibieron), tus respuestas, tus textos de «Solo para mí», tus gestos de apoyo y tus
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
