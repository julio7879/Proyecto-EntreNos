// Restablecer la contraseña con la frase de 5 palabras (RF-04).
import { useId, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { CONTRASENA_MIN } from "../../../servidor/compartido/esquemas.ts";
import { api, FalloApi } from "../api.ts";
import { PanelConfianza } from "../componentes/PanelConfianza.tsx";
import { useSesion } from "../sesion.tsx";

export function Recuperar() {
  const { recargar } = useSesion();
  const navegar = useNavigate();
  const id = useId();
  const [alias, setAlias] = useState("");
  const [frase, setFrase] = useState("");
  const [nueva, setNueva] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [fraseNueva, setFraseNueva] = useState("");
  const [guardada, setGuardada] = useState(false);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setMensaje("");
    setEnviando(true);
    try {
      const r = await api<{ fraseNueva: string }>("/recuperacion", { metodo: "POST", cuerpo: { alias, frase, nuevaContrasena: nueva } });
      setFraseNueva(r.fraseNueva);
    } catch (err) {
      setMensaje(err instanceof FalloApi ? err.message : "No pudimos completar esto ahora.");
    } finally {
      setEnviando(false);
    }
  }

  if (fraseNueva) {
    return (
      <section className="lectura pila">
        <h1>Listo, ya puedes entrar</h1>
        <p>
          Tu contraseña cambió. Esta es tu <strong>nueva</strong> frase para volver; la anterior ya no sirve. Guárdala donde solo tú la veas.
        </p>
        <p className="frase">{fraseNueva}</p>
        <label className="opcion">
          <input type="checkbox" checked={guardada} onChange={(e) => setGuardada(e.target.checked)} />
          <span>Ya la guardé</span>
        </label>
        <button
          type="button"
          className="boton"
          disabled={!guardada}
          onClick={async () => {
            await recargar();
            navegar("/inicio");
          }}
        >
          Continuar
        </button>
      </section>
    );
  }

  return (
    <div className="dos-columnas">
      <section>
        <h1>Volver a tu cuenta</h1>
        <p className="entradilla">Usa la frase de 5 palabras que te dimos al crear la cuenta.</p>
        <form className="formulario pila" onSubmit={enviar} noValidate>
          <div className="campo">
            <label htmlFor={`${id}-alias`}>Alias</label>
            <input id={`${id}-alias`} type="text" autoComplete="username" value={alias} onChange={(e) => setAlias(e.target.value)} />
          </div>
          <div className="campo">
            <label htmlFor={`${id}-frase`}>Frase de recuperación</label>
            <input id={`${id}-frase`} type="text" autoComplete="off" value={frase} aria-describedby={`${id}-frase-ayuda`} onChange={(e) => setFrase(e.target.value)} />
            <span id={`${id}-frase-ayuda`} className="ayuda-campo">
              Las 5 palabras, separadas por espacios. No importan las mayúsculas ni las tildes.
            </span>
          </div>
          <div className="campo">
            <label htmlFor={`${id}-nueva`}>Contraseña nueva</label>
            <input id={`${id}-nueva`} type="password" autoComplete="new-password" value={nueva} onChange={(e) => setNueva(e.target.value)} />
            <span className="ayuda-campo">Al menos {CONTRASENA_MIN} caracteres.</span>
          </div>
          <div role="alert" aria-live="assertive">
            {mensaje && <p className="aviso aviso--advertencia">{mensaje}</p>}
          </div>
          <div className="acciones">
            <button className="boton" disabled={enviando || !alias || !frase || nueva.length < CONTRASENA_MIN}>
              {enviando ? "Comprobando…" : "Cambiar contraseña"}
            </button>
            <Link to="/entrar">Volver a entrar</Link>
          </div>
          <p className="ayuda-campo">Si perdiste la frase, no podemos recuperar la cuenta: no guardamos ningún dato tuyo con el que comprobar quién eres.</p>
        </form>
      </section>
      <PanelConfianza />
    </div>
  );
}
