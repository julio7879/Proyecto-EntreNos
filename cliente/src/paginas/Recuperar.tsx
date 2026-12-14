// Restablecer la contraseña con la frase de 5 palabras (RF-04).
import { useId, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { CONTRASENA_MIN } from "../../../servidor/compartido/esquemas.ts";
import { api, FalloApi } from "../api.ts";
import { Icono } from "../componentes/Iconos.tsx";
import { MarcoAcceso } from "../componentes/MarcoAcceso.tsx";
import { useSesion } from "../sesion.tsx";

export function Recuperar() {
  const { recargar } = useSesion();
  const navegar = useNavigate();
  const id = useId();
  const [alias, setAlias] = useState("");
  const [frase, setFrase] = useState("");
  const [nueva, setNueva] = useState("");
  const [verClave, setVerClave] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [fraseNueva, setFraseNueva] = useState("");
  const [copiada, setCopiada] = useState(false);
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

  async function copiarFrase() {
    if (!navigator.clipboard) return;
    await navigator.clipboard.writeText(fraseNueva).catch(() => undefined);
    setCopiada(true);
    setTimeout(() => setCopiada(false), 2500);
  }

  if (fraseNueva) {
    return (
      <MarcoAcceso
        mostrarToggleMovil={false}
        tituloVitrina="Tu acceso quedó renovado."
        descripcionVitrina="Por seguridad te entregamos una nueva frase de 5 palabras y desactivamos la anterior."
      >
        <div className="pila">
          <span className="paso">Contraseña actualizada</span>
          <h1>Listo, ya puedes entrar</h1>
          <p>
            Tu contraseña cambió. Esta es tu <strong>nueva</strong> frase para volver; la anterior ya no sirve. Guárdala donde solo tú la veas.
          </p>
          <div className="frase-tarjeta">
            <p className="frase">{fraseNueva}</p>
            <button type="button" className="boton boton--secundario boton--compacto" onClick={copiarFrase}>
              <Icono nombre={copiada ? "check" : "llave"} tamano={16} />
              {copiada ? "Frase copiada" : "Copiar frase"}
            </button>
          </div>
          <label className="opcion opcion--tarjeta">
            <input type="checkbox" checked={guardada} onChange={(e) => setGuardada(e.target.checked)} />
            <span>
              <strong>Ya la guardé en un lugar seguro</strong>
              <span className="ayuda-campo">No la volveremos a mostrar.</span>
            </span>
          </label>
          <button
            type="button"
            className="boton boton--ancho boton--grande"
            disabled={!guardada}
            onClick={async () => {
              await recargar();
              navegar("/inicio");
            }}
          >
            Continuar a EntreNos
            <Icono nombre="flecha" tamano={18} />
          </button>
        </div>
      </MarcoAcceso>
    );
  }

  return (
    <MarcoAcceso
      mostrarToggleMovil={false}
      tituloVitrina="Recupera tu cuenta sin correos ni teléfonos."
      descripcionVitrina="Solo necesitas tu alias y la frase privada de 5 palabras que guardaste al registrarte."
    >
      <div className="acceso-encabezado">
        <h1>Volver a tu cuenta</h1>
        <p className="acceso-subtitulo">Usa tu frase de 5 palabras para definir una contraseña nueva.</p>
      </div>

      <form className="acceso-form" onSubmit={enviar} noValidate>
        <div className="campo">
          <label htmlFor={`${id}-alias`}>Alias</label>
          <div className="campo-con-icono">
            <Icono nombre="arroba" tamano={18} className="campo-con-icono__izq" />
            <input id={`${id}-alias`} type="text" autoComplete="username" placeholder="Tu alias" value={alias} onChange={(e) => setAlias(e.target.value)} />
          </div>
        </div>

        <div className="campo">
          <label htmlFor={`${id}-frase`}>Frase de recuperación</label>
          <div className="campo-con-icono">
            <Icono nombre="llave" tamano={18} className="campo-con-icono__izq" />
            <input
              id={`${id}-frase`}
              type="text"
              autoComplete="off"
              placeholder="cinco palabras separadas por espacio"
              value={frase}
              aria-describedby={`${id}-frase-ayuda`}
              onChange={(e) => setFrase(e.target.value)}
            />
          </div>
          <span id={`${id}-frase-ayuda`} className="ayuda-campo">
            Las 5 palabras, separadas por espacios. No importan las mayúsculas ni las tildes.
          </span>
        </div>

        <div className="campo">
          <label htmlFor={`${id}-nueva`}>Contraseña nueva</label>
          <div className="campo-con-icono campo-con-icono--doble">
            <Icono nombre="privado" tamano={18} className="campo-con-icono__izq" />
            <input
              id={`${id}-nueva`}
              type={verClave ? "text" : "password"}
              autoComplete="new-password"
              placeholder={`Al menos ${CONTRASENA_MIN} caracteres`}
              value={nueva}
              onChange={(e) => setNueva(e.target.value)}
            />
            <button
              type="button"
              className="campo-con-icono__btn"
              aria-label={verClave ? "Ocultar contraseña" : "Mostrar contraseña"}
              aria-pressed={verClave}
              onClick={() => setVerClave((v) => !v)}
            >
              <Icono nombre={verClave ? "oculto" : "ojo"} tamano={18} />
            </button>
          </div>
        </div>

        <div role="alert" aria-live="assertive">
          {mensaje && <p className="aviso aviso--advertencia">{mensaje}</p>}
        </div>

        <button className="boton boton--ancho boton--grande" disabled={enviando || !alias || !frase || nueva.length < CONTRASENA_MIN}>
          {enviando ? "Comprobando…" : "Cambiar contraseña"}
        </button>

        <p className="acceso-registro-linea">
          <Link to="/entrar">Volver a entrar</Link>
        </p>

        <p className="aviso aviso--info">
          Si perdiste la frase, no podemos recuperar la cuenta: no guardamos ningún dato tuyo con el que comprobar quién eres.
        </p>
      </form>
    </MarcoAcceso>
  );
}
