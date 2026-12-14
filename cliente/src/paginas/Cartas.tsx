// Cartas a un desconocido (D-81, RN-23; RF-56, RF-57): escribir una carta de ánimo anónima, pedir una
// cuando hace falta, dar un gesto y responder una sola vez. Sin alias, sin conversación, sin contacto por fuera.
import { useEffect, useId, useState } from "react";
import { Navigate } from "react-router";
import {
  CARTA_MAX,
  CARTA_MIN,
  MOTIVOS_REPORTE,
  NOMBRES_MOTIVO,
  type CartaEscrita,
  type CartaRecibida,
  type MotivoReporte,
  type PermisoCartas,
  type RespuestaEnvioCarta,
} from "../../../servidor/compartido/esquemas.ts";
import { api, FalloApi } from "../api.ts";
import { fechaRelativa } from "../componentes/Historia.tsx";
import { useAbrirAyuda } from "../componentes/Plantilla.tsx";
import { useSesion } from "../sesion.tsx";

type Seccion = "escribir" | "recibir" | "mias";

/** Explica con calma por qué un texto no se envió (o confirma que sí). */
function useEnvio() {
  const abrirAyuda = useAbrirAyuda();
  return (r: RespuestaEnvioCarta): { mensaje: string; sugerencia: string | null } => {
    switch (r.estado) {
      case "enviada":
        return { mensaje: "", sugerencia: null };
      case "crisis":
        abrirAyuda();
        return {
          mensaje: "Parece que estás pasando por algo muy difícil. Por eso no lo enviamos a un desconocido: primero mereces que alguien te acompañe de verdad. Las líneas de ayuda atienden ahora mismo.",
          sugerencia: null,
        };
      case "datos_identificables":
        return { mensaje: `Para cuidarte, quita ${r.tipos.join(" y ")} antes de enviarla. Las cartas son anónimas para las dos personas.`, sugerencia: null };
      case "contacto_privado":
        return { mensaje: "Para cuidar a todas las personas, las cartas no pueden invitar a hablar por fuera de EntreNos. Quita esa parte y vuelve a intentarlo.", sugerencia: null };
      case "requiere_cambios":
        // La sugerencia se ofrece; nunca reemplaza el texto de la persona sin que lo pida.
        return { mensaje: r.motivo || "¿La decimos de una forma más amable?", sugerencia: r.sugerencia };
    }
  };
}

function Reportar({ id, objeto, alReportar }: { id: string; objeto: "carta" | "respuesta"; alReportar: () => void }) {
  const campo = useId();
  const [abierto, setAbierto] = useState(false);
  const [motivo, setMotivo] = useState<MotivoReporte>("falta_de_respeto");
  const [fallo, setFallo] = useState("");
  if (!abierto)
    return (
      <button type="button" className="boton boton--texto boton--discreto" onClick={() => setAbierto(true)}>
        Reportar {objeto === "carta" ? "la carta" : "la respuesta"}
      </button>
    );
  return (
    <div className="reportar">
      <label htmlFor={campo}>¿Por qué la reportas?</label>
      <select id={campo} value={motivo} onChange={(e) => setMotivo(e.target.value as MotivoReporte)}>
        {MOTIVOS_REPORTE.map((m) => (
          <option key={m} value={m}>
            {NOMBRES_MOTIVO[m]}
          </option>
        ))}
      </select>
      <button
        type="button"
        className="boton boton--secundario boton--compacto"
        onClick={async () => {
          setFallo("");
          try {
            await api(`/cartas/${id}/reportes`, { metodo: "POST", cuerpo: { motivo, objeto } });
            alReportar();
          } catch (e) {
            setFallo(e instanceof FalloApi ? e.message : "No pudimos enviar el reporte. Inténtalo de nuevo en un momento.");
          }
        }}
      >
        Enviar reporte
      </button>
      {fallo && (
        <p className="ayuda-campo" role="alert">
          {fallo}
        </p>
      )}
    </div>
  );
}

function Escribir({ enPausa }: { enPausa: boolean }) {
  const id = useId();
  const evaluar = useEnvio();
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [sugerencia, setSugerencia] = useState<string | null>(null);
  const largo = texto.trim().length;

  async function enviar() {
    setEnviando(true);
    setMensaje("");
    setSugerencia(null);
    try {
      const r = await api<RespuestaEnvioCarta>("/cartas", { metodo: "POST", cuerpo: { texto } });
      if (r.estado === "enviada") {
        setTexto("");
        setMensaje(`Tu carta ya está en camino a alguien que la necesita. ${r.quedanHoy > 0 ? `Hoy puedes escribir ${r.quedanHoy} más.` : "Por hoy es todo; gracias."}`);
      } else {
        const v = evaluar(r);
        setMensaje(v.mensaje);
        setSugerencia(v.sugerencia);
      }
    } catch (e) {
      setMensaje(e instanceof FalloApi ? e.message : "No pudimos enviar la carta ahora.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section className="tarjeta pila" aria-labelledby={`${id}-titulo`}>
      <h2 id={`${id}-titulo`}>Escribir una carta</h2>
      <p className="ayuda-campo">
        Escribe algo que te habría gustado leer en un día difícil. Llegará a una persona al azar que pidió una carta. No lleva tu alias y nadie podrá saber quién la escribió.
      </p>
      <div className="campo">
        <label htmlFor={`${id}-texto`}>Tu carta</label>
        <textarea
          id={`${id}-texto`}
          rows={6}
          maxLength={CARTA_MAX}
          value={texto}
          disabled={enPausa}
          onChange={(e) => setTexto(e.target.value)}
          aria-describedby={`${id}-cuenta`}
        />
        <span id={`${id}-cuenta`} className="ayuda-campo">
          {largo} / {CARTA_MAX}. Mínimo {CARTA_MIN} caracteres. Sin datos de contacto ni invitaciones a hablar por fuera.
        </span>
      </div>
      <div className="acciones">
        <button type="button" className="boton" disabled={enPausa || largo < CARTA_MIN || enviando} onClick={() => void enviar()}>
          {enviando ? "Revisando con cuidado…" : "Enviar la carta"}
        </button>
      </div>
      <div role="status">
        {mensaje && (
          <div className="aviso pila">
            <p>{mensaje}</p>
            {sugerencia && (
              <>
                <p className="cartas__sugerencia">«{sugerencia}»</p>
                <button
                  type="button"
                  className="boton boton--secundario boton--compacto"
                  onClick={() => {
                    setTexto(sugerencia);
                    setSugerencia(null);
                    setMensaje("Pusimos la sugerencia en tu carta. Puedes ajustarla antes de enviarla.");
                  }}
                >
                  Usar la sugerencia
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

function TarjetaRecibida({ c, alCambiar }: { c: CartaRecibida; alCambiar: (c: CartaRecibida) => void }) {
  const id = useId();
  const evaluar = useEnvio();
  const [respondiendo, setRespondiendo] = useState(false);
  const [texto, setTexto] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [sugerencia, setSugerencia] = useState<string | null>(null);

  if (c.estado !== "visible")
    return (
      <article className="cartas__carta cartas__carta--oculta">
        <p>Esta carta está en revisión. Gracias por avisar: el equipo de EntreNos la mirará con cuidado.</p>
      </article>
    );

  async function responder() {
    setMensaje("");
    setSugerencia(null);
    try {
      const r = await api<RespuestaEnvioCarta>(`/cartas/${c.id}/respuesta`, { metodo: "POST", cuerpo: { texto } });
      if (r.estado === "enviada") {
        alCambiar({ ...c, respuesta: texto });
        setRespondiendo(false);
        return;
      }
      const v = evaluar(r);
      setMensaje(v.mensaje);
      setSugerencia(v.sugerencia);
    } catch (e) {
      setMensaje(e instanceof FalloApi ? e.message : "No pudimos enviar la respuesta ahora.");
    }
  }

  return (
    <article className="cartas__carta pila" aria-labelledby={`${id}-de`}>
      <p id={`${id}-de`} className="cartas__de">
        {c.esDePsicologo ? "Una carta de un psicólogo verificado de EntreNos" : "Alguien de EntreNos te escribió"} · <time dateTime={c.entregadaEn}>{fechaRelativa(c.entregadaEn)}</time>
      </p>
      <p className="cartas__texto">{c.contenido}</p>
      {c.esDePsicologo && <p className="cartas__leyenda">Orientación general, no es una consulta clínica.</p>}
      <div className="acciones">
        <button
          type="button"
          className="boton boton--secundario boton--compacto"
          aria-pressed={c.gesto}
          disabled={c.gesto}
          onClick={async () => {
            try {
              await api(`/cartas/${c.id}/gesto`, { metodo: "PUT" });
              alCambiar({ ...c, gesto: true });
            } catch (e) {
              setMensaje(e instanceof FalloApi ? e.message : "No pudimos enviar tu gesto. Inténtalo de nuevo en un momento.");
            }
          }}
        >
          <span aria-hidden="true">💚</span> {c.gesto ? "Le diste tu gesto" : "Dar un gesto de apoyo"}
        </button>
        {c.respuesta === null && !respondiendo && (
          <button type="button" className="boton boton--compacto" onClick={() => setRespondiendo(true)}>
            Responder una vez
          </button>
        )}
        <Reportar id={c.id} objeto="carta" alReportar={() => alCambiar({ ...c, estado: "oculta_provisional", contenido: "" })} />
      </div>
      {c.respuesta !== null && (
        <div className="cartas__respuesta">
          <strong>Tu respuesta</strong>
          <p>{c.respuesta}</p>
        </div>
      )}
      {respondiendo && (
        <div className="pila">
          <div className="campo">
            <label htmlFor={`${id}-resp`}>Tu respuesta (solo puedes enviar una)</label>
            <textarea id={`${id}-resp`} rows={4} maxLength={CARTA_MAX} value={texto} onChange={(e) => setTexto(e.target.value)} />
          </div>
          <div className="acciones">
            <button type="button" className="boton" disabled={texto.trim().length < CARTA_MIN} onClick={() => void responder()}>
              Enviar respuesta
            </button>
            <button type="button" className="boton boton--texto" onClick={() => setRespondiendo(false)}>
              Cancelar
            </button>
          </div>
        </div>
      )}
      <div role="status">
        {mensaje && (
          <div className="aviso pila">
            <p>{mensaje}</p>
            {sugerencia && (
              <>
                <p className="cartas__sugerencia">«{sugerencia}»</p>
                <button
                  type="button"
                  className="boton boton--secundario boton--compacto"
                  onClick={() => {
                    setTexto(sugerencia);
                    setSugerencia(null);
                    setMensaje("Pusimos la sugerencia en tu respuesta. Puedes ajustarla antes de enviarla.");
                  }}
                >
                  Usar la sugerencia
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

function Recibir() {
  const id = useId();
  const [recibidas, setRecibidas] = useState<CartaRecibida[] | null>(null);
  const [mensaje, setMensaje] = useState("");
  const [pidiendo, setPidiendo] = useState(false);
  useEffect(() => {
    api<CartaRecibida[]>("/cartas/recibidas").then(setRecibidas).catch(() => setRecibidas([]));
  }, []);

  async function pedir() {
    setPidiendo(true);
    const r = await api<{ carta: CartaRecibida | null; mensaje: string | null }>("/cartas/recibir", { metodo: "POST" }).catch(() => null);
    setPidiendo(false);
    if (!r) return setMensaje("No pudimos traer una carta ahora.");
    setMensaje(r.mensaje ?? "");
    if (r.carta) setRecibidas((l) => [r.carta!, ...(l ?? []).filter((x) => x.id !== r.carta!.id)]);
  }
  const cambiar = (c: CartaRecibida) => setRecibidas((l) => (l ?? []).map((x) => (x.id === c.id ? c : x)));

  return (
    <section className="tarjeta pila" aria-labelledby={`${id}-titulo`}>
      <h2 id={`${id}-titulo`}>Recibir una carta</h2>
      <p className="ayuda-campo">Si hoy necesitas unas palabras amables, pide una carta. Puedes recibir una al día.</p>
      <div className="acciones">
        <button type="button" className="boton" disabled={pidiendo} onClick={() => void pedir()}>
          ✉️ Necesito una carta
        </button>
      </div>
      <div role="status">{mensaje && <p className="aviso">{mensaje}</p>}</div>
      {recibidas?.map((c) => <TarjetaRecibida key={c.id} c={c} alCambiar={cambiar} />)}
    </section>
  );
}

function Mias() {
  const id = useId();
  const [mias, setMias] = useState<CartaEscrita[] | null>(null);
  useEffect(() => {
    api<CartaEscrita[]>("/cartas/mias").then(setMias).catch(() => setMias([]));
  }, []);
  if (!mias) return <p>Cargando…</p>;
  return (
    <section className="tarjeta pila" aria-labelledby={`${id}-titulo`}>
      <h2 id={`${id}-titulo`}>Mis cartas</h2>
      {mias.length === 0 && <p className="vacio">Todavía no escribiste cartas.</p>}
      {mias.map((c) => (
        <article key={c.id} className="cartas__carta pila">
          <p className="cartas__de">
            Escrita <time dateTime={c.creadoEn}>{fechaRelativa(c.creadoEn)}</time> ·{" "}
            {c.estado !== "visible" ? "En revisión" : c.entregada ? "Ya llegó a alguien" : "Esperando a alguien que la necesite"}
            {c.gesto && " · 💚 Le dio un gesto de apoyo"}
          </p>
          <p className="cartas__texto">{c.contenido}</p>
          {c.respuesta && (
            <div className="cartas__respuesta">
              <strong>{c.respuestaDePsicologo ? "Te respondió un psicólogo verificado" : "Te respondieron"}</strong>
              <p>{c.respuesta}</p>
              {c.respuestaDePsicologo && <p className="cartas__leyenda">Orientación general, no es una consulta clínica.</p>}
              <Reportar id={c.id} objeto="respuesta" alReportar={() => setMias((l) => (l ?? []).map((x) => (x.id === c.id ? { ...x, respuesta: null, respuestaEstado: "oculta_provisional" } : x)))} />
            </div>
          )}
          {c.respuestaEstado && c.respuestaEstado !== "visible" && <p className="ayuda-campo">La respuesta está en revisión.</p>}
        </article>
      ))}
    </section>
  );
}

export function Cartas() {
  const { yo, cargando } = useSesion();
  const [seccion, setSeccion] = useState<Seccion>("recibir");
  const [permiso, setPermiso] = useState<PermisoCartas>({ puedeEscribir: true, hasta: null });
  useEffect(() => {
    if (yo && yo.rol !== "admin") api<PermisoCartas>("/cartas/permiso").then(setPermiso).catch(() => null);
  }, [yo]);
  if (cargando) return <p>Cargando…</p>;
  if (!yo) return <Navigate to="/entrar" replace />;
  if (yo.rol === "admin")
    return (
      <section className="lectura pila">
        <h1>Cartas a un desconocido</h1>
        <p>La cuenta de administración no escribe ni recibe cartas. Las cartas reportadas se revisan en Administración.</p>
      </section>
    );
  const pestanas: { clave: Seccion; texto: string }[] = [
    { clave: "recibir", texto: "Recibir" },
    { clave: "escribir", texto: "Escribir" },
    { clave: "mias", texto: "Mis cartas" },
  ];
  return (
    <section className="lectura pila cartas">
      <header>
        <h1>Cartas a un desconocido</h1>
        <p className="entradilla">
          Palabras amables que viajan de una persona a otra, sin nombres. Cada carta admite una sola respuesta: no es un chat, es un abrazo que llega.
        </p>
      </header>
      {!permiso.puedeEscribir && permiso.hasta && (
        <div className="aviso" role="note">
          <strong>Por ahora no puedes escribir cartas ni respuestas.</strong> El equipo de EntreNos ocultó dos textos tuyos. Podrás volver a escribir el{" "}
          {new Date(permiso.hasta).toLocaleDateString("es-CO", { timeZone: "America/Bogota", day: "numeric", month: "long" })}. Mientras tanto, puedes recibir cartas y usar todo lo demás.
        </div>
      )}
      <nav className="admin-pestanas" aria-label="Secciones de cartas">
        {pestanas.map((p) => (
          <button key={p.clave} type="button" className={`filtro-chip ${seccion === p.clave ? "filtro-chip--activo" : ""}`} aria-pressed={seccion === p.clave} onClick={() => setSeccion(p.clave)}>
            {p.texto}
          </button>
        ))}
      </nav>
      {seccion === "recibir" && <Recibir />}
      {seccion === "escribir" && <Escribir enPausa={!permiso.puedeEscribir} />}
      {seccion === "mias" && <Mias />}
    </section>
  );
}
