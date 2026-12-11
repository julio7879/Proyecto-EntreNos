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
import { ListaLineas } from "../componentes/ListaLineas.tsx";
import { lineasEmpaquetadas } from "../componentes/PanelAyuda.tsx";

const lineasJuvenilesEmpaquetadas = () => lineasEmpaquetadas().juveniles;
import { PanelConfianza } from "../componentes/PanelConfianza.tsx";
import { useSesion } from "../sesion.tsx";

type Paso = 1 | 2 | 3 | "frase" | "menor";

const ACEPTACIONES = [
  { clave: "normas", texto: "Acepto las normas de convivencia: cuidar cómo nos hablamos y no publicar datos de nadie." },
  { clave: "noClinico", texto: "Entiendo que EntreNos no reemplaza la atención psicológica ni de emergencia." },
  { clave: "datosSensibles", texto: "Acepto que un servicio de IA revise mis textos sin saber quién soy." },
] as const;
type ClaveAceptacion = (typeof ACEPTACIONES)[number]["clave"];

export function Registro() {
  const navegar = useNavigate();
  const { recargar } = useSesion();
  const id = useId();
  const titulo = useRef<HTMLHeadingElement>(null);

  const [paso, setPaso] = useState<Paso>(1);
  const [alias, setAlias] = useState("");
  const [contrasena, setContrasena] = useState("");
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

  const avisoMensaje = (
    <div role="alert" aria-live="assertive">
      {mensaje && <p className="aviso aviso--advertencia">{mensaje}</p>}
    </div>
  );

  if (paso === "menor") {
    return (
      <section className="lectura pila">
        <h1 ref={titulo} tabIndex={-1}>
          EntreNos es para personas desde los 14 años
        </h1>
        <p>Si necesitas hablar con alguien ahora, estas líneas te escuchan:</p>
        <div className="caja-ayuda">
          <ListaLineas lineas={lineasJuveniles} />
        </div>
        <p>También puedes contarle a un adulto de confianza cómo te sientes.</p>
        <Link to="/">Volver a la portada</Link>
      </section>
    );
  }

  if (paso === "frase") {
    return (
      <section className="lectura pila">
        <h1 ref={titulo} tabIndex={-1}>
          Tu frase para volver
        </h1>
        <p>
          Esta es tu frase para volver si olvidas la contraseña. Guárdala donde solo tú la veas.{" "}
          <strong>No la volveremos a mostrar.</strong>
        </p>
        <p className="frase" aria-label={`Tu frase: ${frase}`}>
          {frase}
        </p>
        <label className="opcion">
          <input type="checkbox" checked={guardada} onChange={(e) => setGuardada(e.target.checked)} />
          <span>Ya la guardé</span>
        </label>
        <button type="button" className="boton" disabled={!guardada} onClick={continuar}>
          Continuar
        </button>
      </section>
    );
  }

  return (
    <div className="dos-columnas">
    <section>
      <p className="paso">Paso {paso} de 3</p>

      {paso === 1 && (
        <form className="pila" onSubmit={irAPaso2} noValidate>
          <h1 ref={titulo} tabIndex={-1}>
            Elige cómo te verán
          </h1>
          <p>Nadie sabrá quién eres. No te pediremos nombre, correo ni teléfono.</p>
          <div className="formulario pila">
            <div className="campo">
              <label htmlFor={`${id}-alias`}>Alias</label>
              <input
                id={`${id}-alias`}
                type="text"
                autoComplete="username"
                value={alias}
                maxLength={ALIAS_MAX}
                aria-describedby={`${id}-alias-ayuda`}
                onChange={(e) => setAlias(e.target.value)}
              />
              <span id={`${id}-alias-ayuda`} className="ayuda-campo">
                Letras, números o guion bajo. Que no se parezca a tu nombre real.
              </span>
              <div className="acciones">
                <button type="button" className="boton boton--texto" onClick={() => void pedirAlias()}>
                  Otro alias
                </button>
              </div>
              {sugerencias.length > 0 && (
                <div className="sugerencias" aria-label="Alias disponibles">
                  {sugerencias.map((s) => (
                    <button
                      key={s}
                      type="button"
                      className="boton boton--secundario"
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
              <input
                id={`${id}-clave`}
                type="password"
                autoComplete="new-password"
                value={contrasena}
                aria-describedby={`${id}-clave-ayuda`}
                onChange={(e) => setContrasena(e.target.value)}
              />
              <span id={`${id}-clave-ayuda`} className="ayuda-campo">
                Al menos {CONTRASENA_MIN} caracteres.
              </span>
            </div>
            {avisoMensaje}
            <div className="acciones">
              <button className="boton">Continuar</button>
              <Link to="/entrar">Ya tengo cuenta</Link>
            </div>
          </div>
        </form>
      )}

      {paso === 2 && (
        <form className="pila" onSubmit={irAPaso3} noValidate>
          <h1 ref={titulo} tabIndex={-1}>
            ¿Qué edad tienes?
          </h1>
          <div className="formulario pila">
            <fieldset className="grupo opciones-edad">
              <legend className="visualmente-oculto">Rango de edad</legend>
              {(
                [
                  ["menos_de_14", "Menos de 14"],
                  ["14_17", "Entre 14 y 17"],
                  ["18_mas", "18 o más"],
                ] as const
              ).map(([valor, texto]) => (
                <label key={valor} className="opcion">
                  <input type="radio" name="rango" value={valor} checked={rango === valor} onChange={() => setRango(valor)} />
                  <span>{texto}</span>
                </label>
              ))}
            </fieldset>
            <p className="ayuda-campo">Solo usamos el rango para mostrarte las líneas de ayuda adecuadas. Nadie más lo ve.</p>
            {avisoMensaje}
            <div className="acciones">
              <button className="boton">Continuar</button>
              <button type="button" className="boton boton--texto" onClick={() => setPaso(1)}>
                Volver
              </button>
            </div>
          </div>
        </form>
      )}

      {paso === 3 && (
        <form className="pila" onSubmit={crearCuenta} noValidate>
          <h1 ref={titulo} tabIndex={-1}>
            Antes de entrar
          </h1>
          <div className="formulario pila">
            <ol>
              <li>Aquí no usamos tu nombre, correo ni teléfono.</li>
              <li>Cuidamos cómo nos hablamos: el sistema revisa cada texto antes de publicarlo.</li>
              <li>Ese análisis lo hace un servicio de inteligencia artificial externo, sin saber quién eres.</li>
              <li>EntreNos no reemplaza a un profesional ni a una línea de emergencia.</li>
              <li>Si alguien corre peligro, siempre verás líneas de ayuda.</li>
            </ol>
            <p>
              <Link to="/condiciones" target="_blank" rel="noopener">
                Leer las condiciones completas
              </Link>
            </p>
            <p>
              <Link to="/datos" target="_blank" rel="noopener">
                Cómo cuidamos tus datos
              </Link>
            </p>
            <fieldset className="grupo">
              <legend className="visualmente-oculto">Aceptaciones</legend>
              {ACEPTACIONES.map((a) => (
                <label key={a.clave} className="opcion">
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
              <button className="boton" disabled={enviando || !Object.values(aceptaciones).every(Boolean)}>
                {enviando ? "Creando tu cuenta…" : "Crear mi cuenta"}
              </button>
              <button type="button" className="boton boton--texto" onClick={() => setPaso(2)}>
                Volver
              </button>
            </div>
          </div>
        </form>
      )}
    </section>
    <PanelConfianza />
    </div>
  );
}
