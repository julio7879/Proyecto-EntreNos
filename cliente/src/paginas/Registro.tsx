// Registro anónimo en 3 pasos (RF-01, RF-02, RF-03; Etapa 3 §2.1 y §4).
// Paso 1: alias y contraseña · Paso 2: edad · Paso 3: condiciones → frase de recuperación.
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import {
  ALIAS_MAX,
  ALIAS_MIN,
  CONTRASENA_MIN,
  type LineaAyudaPublica,
  type LineasAyuda,
  type RangoEdad,
} from "../../../servidor/compartido/esquemas.ts";
import { api, FalloApi } from "../api.ts";
import { Icono } from "../componentes/Iconos.tsx";
import { ListaLineas } from "../componentes/ListaLineas.tsx";
import { MarcoAcceso } from "../componentes/MarcoAcceso.tsx";
import { lineasEmpaquetadas } from "../componentes/PanelAyuda.tsx";
import { useSesion } from "../sesion.tsx";

const lineasJuvenilesEmpaquetadas = () => lineasEmpaquetadas().juveniles;

type Paso = 1 | 2 | 3 | "frase" | "menor";

const ACEPTACIONES = [
  { clave: "normas", texto: "Acepto las normas de convivencia: cuidar cómo nos hablamos y no publicar datos de nadie." },
  { clave: "noClinico", texto: "Entiendo que EntreNos no reemplaza la atención psicológica ni de emergencia." },
  { clave: "datosSensibles", texto: "Acepto que un servicio de IA revise mis textos sin saber quién soy." },
] as const;
type ClaveAceptacion = (typeof ACEPTACIONES)[number]["clave"];

const PASOS_BARRA = [
  { num: 1, etiqueta: "Alias" },
  { num: 2, etiqueta: "Edad" },
  { num: 3, etiqueta: "Acuerdos" },
] as const;

export function Registro() {
  const navegar = useNavigate();
  const { recargar } = useSesion();
  const id = useId();
  const titulo = useRef<HTMLHeadingElement>(null);

  const [paso, setPaso] = useState<Paso>(1);
  const [alias, setAlias] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [verClave, setVerClave] = useState(false);
  const [rango, setRango] = useState<RangoEdad | "">("");
  const [aceptaciones, setAceptaciones] = useState<Record<ClaveAceptacion, boolean>>({
    normas: false,
    noClinico: false,
    datosSensibles: false,
  });
  const [mensaje, setMensaje] = useState("");
  const [sugerencias, setSugerencias] = useState<string[]>([]);
  const [lineasJuveniles, setLineasJuveniles] = useState<LineaAyudaPublica[]>([]);
  const [frase, setFrase] = useState("");
  const [copiada, setCopiada] = useState(false);
  const [guardada, setGuardada] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const pedirAlias = () =>
    api<{ alias: string }>("/alias-sugerido")
      .then((r) => setAlias(r.alias))
      .catch(() => undefined);

  useEffect(() => {
    void pedirAlias();
  }, []);

  // Al cambiar de paso, el foco va al título para que el lector de pantalla lo anuncie.
  useEffect(() => {
    titulo.current?.focus();
  }, [paso]);

  const aliasValido = alias.trim().length >= ALIAS_MIN && alias.trim().length <= ALIAS_MAX;
  const contrasenaValida = contrasena.length >= CONTRASENA_MIN;

  function irAPaso2(e: FormEvent) {
    e.preventDefault();
    setMensaje("");
    if (!aliasValido || !contrasenaValida) {
      setMensaje(`El alias necesita entre ${ALIAS_MIN} y ${ALIAS_MAX} caracteres y la contraseña al menos ${CONTRASENA_MIN}.`);
      return;
    }
    setPaso(2);
  }

  async function irAPaso3(e: FormEvent) {
    e.preventDefault();
    setMensaje("");
    if (!rango) {
      setMensaje("Elige una opción para continuar.");
      return;
    }
    if (rango === "menos_de_14") {
      // RN-03: no se crea cuenta ni se envía nada; solo se muestran las líneas juveniles vigentes.
      const lineas = await api<LineasAyuda>("/ayuda/lineas").catch(() => null);
      setLineasJuveniles(lineas?.juveniles ?? lineasJuvenilesEmpaquetadas());
      setPaso("menor");
      return;
    }
    setPaso(3);
  }

  async function crearCuenta(e: FormEvent) {
    e.preventDefault();
    setMensaje("");
    setEnviando(true);
    try {
      const r = await api<{ alias: string; fraseRecuperacion: string }>("/registro", {
        metodo: "POST",
        cuerpo: { alias, contrasena, rangoEdad: rango, aceptaciones },
      });
      setFrase(r.fraseRecuperacion);
      setPaso("frase");
    } catch (err) {
      if (!(err instanceof FalloApi)) return;
      const codigo = err.error.codigo;
      if (codigo === "ALIAS_OCUPADO" || codigo === "ALIAS_CON_DATOS" || codigo === "ALIAS_FORMATO") {
        // Se vuelve al paso 1 conservando todo lo demás (G-02).
        setSugerencias((err.error.detalles?.sugerencias as string[] | undefined) ?? []);
        setPaso(1);
      }
      setMensaje(err.message);
    } finally {
      setEnviando(false);
    }
  }

  async function continuar() {
    await recargar();
    navegar("/inicio");
  }

  async function copiarFrase() {
    if (!navigator.clipboard) return;
    await navigator.clipboard.writeText(frase).catch(() => undefined);
    setCopiada(true);
    setTimeout(() => setCopiada(false), 2500);
  }

  const avisoMensaje = (
    <div role="alert" aria-live="assertive">
      {mensaje && <p className="aviso aviso--advertencia">{mensaje}</p>}
    </div>
  );

  if (paso === "menor") {
    return (
      <MarcoAcceso
        mostrarToggleMovil={false}
        tituloVitrina="Tu bienestar siempre va primero."
        descripcionVitrina="Aunque EntreNos es desde los 14 años, siempre puedes apoyarte en estas líneas gratuitas y en un adulto de confianza."
      >
        <div className="pila">
          <h1 ref={titulo} tabIndex={-1}>
            EntreNos es para personas desde los 14 años
          </h1>
          <p>Si necesitas hablar con alguien ahora, estas líneas te escuchan:</p>
          <div className="caja-ayuda">
            <ListaLineas lineas={lineasJuveniles} />
          </div>
          <p>También puedes contarle a un adulto de confianza cómo te sientes.</p>
          <Link to="/" className="boton boton--secundario">
            Volver a la portada
          </Link>
        </div>
      </MarcoAcceso>
    );
  }

  if (paso === "frase") {
    return (
      <MarcoAcceso
        mostrarToggleMovil={false}
        tituloVitrina="Guarda tu llave privada de regreso."
        descripcionVitrina="Como no pedimos correo ni teléfono, esta frase de 5 palabras es la única forma de recuperar tu cuenta."
      >
        <div className="pila">
          <span className="paso">Cuenta creada · Último detalle</span>
          <h1 ref={titulo} tabIndex={-1}>
            Tu frase para volver
          </h1>
          <p>
            Esta es tu frase para volver si olvidas la contraseña. Guárdala donde solo tú la veas.{" "}
            <strong>No la volveremos a mostrar.</strong>
          </p>
          <div className="frase-tarjeta">
            <p className="frase" aria-label={`Tu frase: ${frase}`}>
              {frase}
            </p>
            <button type="button" className="boton boton--secundario boton--compacto" onClick={copiarFrase}>
              <Icono nombre={copiada ? "check" : "llave"} tamano={16} />
              {copiada ? "Frase copiada" : "Copiar frase"}
            </button>
          </div>
          <label className="opcion opcion--tarjeta">
            <input type="checkbox" checked={guardada} onChange={(e) => setGuardada(e.target.checked)} />
            <span>
              <strong>Ya la guardé en un lugar seguro</strong>
              <span className="ayuda-campo">Al continuar entrarás directo a la comunidad.</span>
            </span>
          </label>
          <button type="button" className="boton boton--ancho boton--grande" disabled={!guardada} onClick={continuar}>
            Continuar a EntreNos
            <Icono nombre="flecha" tamano={18} />
          </button>
        </div>
      </MarcoAcceso>
    );
  }

  return (
    <MarcoAcceso
      tituloVitrina="Crea tu alias en menos de un minuto."
      descripcionVitrina="Sin correos, sin teléfonos ni fotos. Solo tres pasos cortos para empezar a leer y escribir en paz."
    >
      <div className="progreso-pasos" aria-label={`Paso ${paso} de 3`}>
        {PASOS_BARRA.map((p) => {
          const estado = p.num < paso ? "hecho" : p.num === paso ? "activo" : "pendiente";
          return (
            <div key={p.num} className={`progreso-pasos__item progreso-pasos__item--${estado}`}>
              <span className="progreso-pasos__circulo" aria-hidden="true">
                {estado === "hecho" ? <Icono nombre="check" tamano={14} /> : p.num}
              </span>
              <span className="progreso-pasos__texto">{p.etiqueta}</span>
            </div>
          );
        })}
      </div>

      {paso === 1 && (
        <form className="acceso-form" onSubmit={irAPaso2} noValidate>
          <div className="acceso-encabezado">
            <h1 ref={titulo} tabIndex={-1}>
              Elige cómo te verán
            </h1>
            <p className="acceso-subtitulo">Nadie sabrá quién eres. No pedimos datos personales.</p>
          </div>

          <div className="campo">
            <div className="campo__cabecera">
              <label htmlFor={`${id}-alias`}>Alias</label>
              <button type="button" className="boton boton--texto boton--pequeno" onClick={() => void pedirAlias()}>
                <Icono nombre="chispa" tamano={15} />
                Sugerir otro
              </button>
            </div>
            <div className="campo-con-icono">
              <Icono nombre="arroba" tamano={18} className="campo-con-icono__izq" />
              <input
                id={`${id}-alias`}
                type="text"
                autoComplete="username"
                value={alias}
                maxLength={ALIAS_MAX}
                aria-describedby={`${id}-alias-ayuda`}
                onChange={(e) => setAlias(e.target.value)}
              />
            </div>
            <span id={`${id}-alias-ayuda`} className="ayuda-campo">
              Letras, números o guion bajo. Que no se parezca a tu nombre real.
            </span>
            {sugerencias.length > 0 && (
              <div className="sugerencias" aria-label="Alias disponibles">
                {sugerencias.map((s) => (
                  <button
                    key={s}
                    type="button"
                    className="boton boton--secundario boton--compacto"
                    onClick={() => {
                      setAlias(s);
                      setSugerencias([]);
                      setMensaje("");
                    }}
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="campo">
            <label htmlFor={`${id}-clave`}>Contraseña</label>
            <div className="campo-con-icono campo-con-icono--doble">
              <Icono nombre="privado" tamano={18} className="campo-con-icono__izq" />
              <input
                id={`${id}-clave`}
                type={verClave ? "text" : "password"}
                autoComplete="new-password"
                placeholder={`Mínimo ${CONTRASENA_MIN} caracteres`}
                value={contrasena}
                aria-describedby={`${id}-clave-ayuda`}
                onChange={(e) => setContrasena(e.target.value)}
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
            <span id={`${id}-clave-ayuda`} className="ayuda-campo">
              Al menos {CONTRASENA_MIN} caracteres.
            </span>
          </div>

          {avisoMensaje}

          <button className="boton boton--ancho boton--grande">
            Continuar
            <Icono nombre="flecha" tamano={18} />
          </button>

          <p className="acceso-registro-linea">
            ¿Ya tienes alias? <Link to="/entrar">Entra aquí</Link>
          </p>
        </form>
      )}

      {paso === 2 && (
        <form className="acceso-form" onSubmit={irAPaso3} noValidate>
          <div className="acceso-encabezado">
            <h1 ref={titulo} tabIndex={-1}>
              ¿Qué edad tienes?
            </h1>
            <p className="acceso-subtitulo">Solo usamos el rango para mostrarte las líneas de ayuda adecuadas. Nadie más lo ve.</p>
          </div>

          <fieldset className="grupo opciones-edad">
            <legend className="visualmente-oculto">Rango de edad</legend>
            {(
              [
                ["menos_de_14", "Menos de 14", "Te mostraremos líneas juveniles gratuitas"],
                ["14_17", "Entre 14 y 17", "Acceso completo con líneas juveniles prioritarias"],
                ["18_mas", "18 o más", "Acceso completo a toda la comunidad"],
              ] as const
            ).map(([valor, texto, detalle]) => (
              <label key={valor} className="opcion">
                <input type="radio" name="rango" value={valor} checked={rango === valor} onChange={() => setRango(valor)} />
                <span>
                  <strong>{texto}</strong>
                  <span className="ayuda-campo">{detalle}</span>
                </span>
              </label>
            ))}
          </fieldset>

          {avisoMensaje}

          <div className="acciones">
            <button type="button" className="boton boton--secundario" onClick={() => setPaso(1)}>
              Volver
            </button>
            <button className="boton boton--crece boton--grande">
              Continuar
              <Icono nombre="flecha" tamano={18} />
            </button>
          </div>
        </form>
      )}

      {paso === 3 && (
        <form className="acceso-form" onSubmit={crearCuenta} noValidate>
          <div className="acceso-encabezado">
            <h1 ref={titulo} tabIndex={-1}>
              Antes de entrar
            </h1>
            <p className="acceso-subtitulo">Cinco acuerdos simples para mantener un lugar seguro.</p>
          </div>

          <ol className="acuerdos-lista">
            <li>Aquí no usamos tu nombre, correo ni teléfono.</li>
            <li>Cuidamos cómo nos hablamos: el sistema revisa cada texto antes de publicarlo.</li>
            <li>Ese análisis lo hace un servicio de inteligencia artificial externo, sin saber quién eres.</li>
            <li>EntreNos no reemplaza a un profesional ni a una línea de emergencia.</li>
            <li>Si alguien corre peligro, siempre verás líneas de ayuda.</li>
          </ol>

          <div className="acuerdos-enlaces">
            <Link to="/condiciones" target="_blank" rel="noopener">
              Leer condiciones completas
            </Link>
            <Link to="/datos" target="_blank" rel="noopener">
              Cómo cuidamos tus datos
            </Link>
          </div>

          <fieldset className="grupo pila-chica">
            <legend className="visualmente-oculto">Aceptaciones</legend>
            {ACEPTACIONES.map((a) => (
              <label key={a.clave} className="opcion opcion--tarjeta">
                <input
                  type="checkbox"
                  checked={aceptaciones[a.clave]}
                  onChange={(e) => setAceptaciones({ ...aceptaciones, [a.clave]: e.target.checked })}
                />
                <span>{a.texto}</span>
              </label>
            ))}
          </fieldset>

          {avisoMensaje}

          <div className="acciones">
            <button type="button" className="boton boton--secundario" onClick={() => setPaso(2)}>
              Volver
            </button>
            <button className="boton boton--crece boton--grande" disabled={enviando || !Object.values(aceptaciones).every(Boolean)}>
              {enviando ? "Creando tu cuenta…" : "Crear mi cuenta"}
            </button>
          </div>
        </form>
      )}
    </MarcoAcceso>
  );
}
