import { useId, useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import { api, FalloApi } from "../api.ts";
import { Icono } from "../componentes/Iconos.tsx";
import { MarcoAcceso } from "../componentes/MarcoAcceso.tsx";
import { useAbrirAyuda } from "../componentes/Plantilla.tsx";
import { useSesion } from "../sesion.tsx";

export function Entrar() {
  const { yo, recargar } = useSesion();
  const navegar = useNavigate();
  const abrirAyuda = useAbrirAyuda();
  const [alias, setAlias] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [verClave, setVerClave] = useState(false);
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
    <MarcoAcceso
      tituloVitrina="La comunidad donde nadie camina en silencio."
      descripcionVitrina="Cuenta lo que vives sin revelar tu identidad, acompaña a otras personas con gestos reales y consulta psicólogos verificados."
    >
      <div className="acceso-encabezado">
        <h1>Entra con tu alias</h1>
        <p className="acceso-subtitulo">Y comparte o acompaña a tu propio ritmo.</p>
      </div>

      <form className="acceso-form" onSubmit={enviar} noValidate>
        <div className="campo">
          <label htmlFor={`${id}-alias`}>Alias</label>
          <div className="campo-con-icono">
            <Icono nombre="arroba" tamano={18} className="campo-con-icono__izq" />
            <input
              id={`${id}-alias`}
              type="text"
              autoComplete="username"
              placeholder="Ej. NubeQuieta27"
              value={alias}
              onChange={(e) => setAlias(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="campo">
          <label htmlFor={`${id}-clave`}>Contraseña</label>
          <div className="campo-con-icono campo-con-icono--doble">
            <Icono nombre="privado" tamano={18} className="campo-con-icono__izq" />
            <input
              id={`${id}-clave`}
              type={verClave ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Ingresa tu contraseña"
              value={contrasena}
              onChange={(e) => setContrasena(e.target.value)}
              required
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

        <div className="acceso-fila-opciones">
          <label className="acceso-recordar" title="No lo marques en un equipo compartido">
            <input type="checkbox" checked={recordar} onChange={(e) => setRecordar(e.target.checked)} />
            <span>Recordar dispositivo (30 días)</span>
          </label>
          <Link to="/recuperar" className="acceso-enlace-clave">
            ¿Olvidaste tu contraseña?
          </Link>
        </div>

        <div role="alert" aria-live="assertive">
          {mensaje && <p className="aviso aviso--advertencia">{mensaje}</p>}
        </div>

        <button className="boton boton--ancho boton--grande" disabled={enviando || !alias || !contrasena}>
          {enviando ? "Entrando…" : "Entrar"}
        </button>

        <p className="acceso-registro-linea">
          ¿Aún no tienes alias? <Link to="/registro">Crea tu cuenta aquí</Link>
        </p>
      </form>

      <div className="acceso-divisor" aria-hidden="true">
        <span>O accede directamente</span>
      </div>

      <div className="acceso-opciones-externas">
        <Link to="/psicologos" className="acceso-btn-contorno">
          <Icono nombre="verificado" tamano={18} />
          <span>Explorar psicólogos verificados</span>
        </Link>
        <button type="button" className="acceso-btn-contorno" onClick={abrirAyuda}>
          <Icono nombre="linea" tamano={18} />
          <span>Ver líneas de ayuda gratuitas</span>
        </button>
        <Link to="/psicologos/solicitud" className="acceso-btn-contorno">
          <Icono nombre="escribir" tamano={18} />
          <span>Soy psicólogo/a · Solicitar verificación</span>
        </Link>
      </div>

      <p className="acceso-nota-privacidad">
        Nunca te pediremos nombre real, correo electrónico ni teléfono.
      </p>
    </MarcoAcceso>
  );
}
