// «Mi diario» (D-80, RF-54) y Carta a mi yo del futuro (RF-55): todo es privado.
// El mes se ve en una gráfica y en una tabla equivalente para lector de pantalla.
import { useEffect, useId, useState } from "react";
import { Link, Navigate, useLocation, useParams } from "react-router";
import {
  CARTA_FUTURO_MAX,
  NOTA_DIARIO_MAX,
  PLAZOS_CARTA,
  type Animo,
  type CartaFuturo,
  type CartaFuturoResumen,
  type MesDiario,
  type RegistroDiario,
  type RespuestaCartaFuturo,
  type RespuestaDiario,
} from "../../../servidor/compartido/esquemas.ts";
import { api, FalloApi } from "../api.ts";
import { useAbrirAyuda } from "../componentes/Plantilla.tsx";
import { useSesion } from "../sesion.tsx";

const ANIMOS: { clave: Animo; emoji: string; texto: string; nivel: number | null; color: string }[] = [
  { clave: "bien", emoji: "🌿", texto: "Bien", nivel: 5, color: "#2f6b52" },
  { clave: "mas_o_menos", emoji: "🌤️", texto: "Más o menos", nivel: 4, color: "#8a5a16" },
  { clave: "cansado", emoji: "🌙", texto: "Cansado/a", nivel: 3, color: "#4a4fb0" },
  { clave: "mal", emoji: "🌧️", texto: "Mal", nivel: 2, color: "#3d5478" },
  { clave: "muy_mal", emoji: "💙", texto: "Muy mal", nivel: 1, color: "#23265e" },
  { clave: "no_decir", emoji: "🤍", texto: "Prefiero no decir", nivel: null, color: "#6f7bd6" },
];
const animo = (c: Animo) => ANIMOS.find((a) => a.clave === c)!;
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const nombreMes = (mes: string) => `${MESES[Number(mes.slice(5, 7)) - 1]} de ${mes.slice(0, 4)}`;
const fechaLarga = (dia: string) => `${Number(dia.slice(8, 10))} de ${MESES[Number(dia.slice(5, 7)) - 1]} de ${dia.slice(0, 4)}`;
const moverMes = (mes: string, delta: number) => {
  const total = Number(mes.slice(0, 4)) * 12 + Number(mes.slice(5, 7)) - 1 + delta;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}`;
};

function Hoy({ inicial, alGuardar }: { inicial: RegistroDiario | null; alGuardar: (r: RegistroDiario) => void }) {
  const id = useId();
  const abrirAyuda = useAbrirAyuda();
  // «Ponle nombre» pasa la nota por el estado de la navegación: nunca por la dirección, que queda en el historial.
  const estadoNav = useLocation().state as { nota?: unknown } | null;
  const notaSugerida = typeof estadoNav?.nota === "string" ? estadoNav.nota.slice(0, NOTA_DIARIO_MAX) : "";
  const [elegido, setElegido] = useState<Animo | null>(inicial?.animo ?? null);
  const [nota, setNota] = useState(inicial?.nota ?? notaSugerida);
  const [mensaje, setMensaje] = useState("");
  const [guardando, setGuardando] = useState(false);

  async function guardar() {
    if (!elegido) return;
    setGuardando(true);
    setMensaje("");
    try {
      const r = await api<RespuestaDiario>("/diario/hoy", { metodo: "PUT", cuerpo: { animo: elegido, nota: nota.trim() } }); // vacía = borrar la nota; el check-in no la envía y la conserva
      alGuardar(r.registro);
      if (r.estado === "crisis") {
        abrirAyuda();
        setMensaje("Lo guardamos solo para ti. Gracias por escribirlo: no tienes que pasar por esto sin compañía.");
      } else setMensaje("Guardado en tu diario.");
    } catch (e) {
      setMensaje(e instanceof FalloApi ? e.message : "No pudimos guardar esto ahora.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <section className="tarjeta pila" aria-labelledby={`${id}-titulo`}>
      <h2 id={`${id}-titulo`}>¿Cómo estás hoy?</h2>
      <div className="diario__animos" role="group" aria-label="Cómo estás hoy">
        {ANIMOS.map((a) => (
          <button key={a.clave} type="button" className="reaccion diario__animo" aria-pressed={elegido === a.clave} onClick={() => setElegido(a.clave)}>
            <span aria-hidden="true">{a.emoji}</span>
            <span>{a.texto}</span>
          </button>
        ))}
      </div>
      <div className="campo">
        <label htmlFor={`${id}-nota`}>Nota (opcional)</label>
        <textarea id={`${id}-nota`} rows={3} maxLength={NOTA_DIARIO_MAX} value={nota} onChange={(e) => setNota(e.target.value)} aria-describedby={`${id}-ayuda`} />
        <span id={`${id}-ayuda`} className="ayuda-campo">
          {nota.length} / {NOTA_DIARIO_MAX}. Puedes cambiarlo durante todo el día.
        </span>
      </div>
      <div className="acciones">
        <button type="button" className="boton" disabled={!elegido || guardando} onClick={() => void guardar()}>
          {guardando ? "Guardando…" : inicial ? "Actualizar el día de hoy" : "Guardar el día de hoy"}
        </button>
      </div>
      <div role="status">{mensaje && <p className="aviso">{mensaje}</p>}</div>
    </section>
  );
}

function GraficaMes({ datos }: { datos: MesDiario }) {
  const id = useId();
  const dias = new Date(Date.UTC(Number(datos.mes.slice(0, 4)), Number(datos.mes.slice(5, 7)), 0)).getUTCDate();
  const ancho = 640;
  const alto = 200;
  const x = (d: number) => 36 + ((d - 1) / Math.max(1, dias - 1)) * (ancho - 56);
  const y = (n: number) => 20 + ((5 - n) / 4) * (alto - 50);
  const puntos = datos.registros.filter((r) => animo(r.animo).nivel !== null);
  const conteo = ANIMOS.map((a) => [a.texto, datos.registros.filter((r) => r.animo === a.clave).length] as const).filter(([, n]) => n > 0);
  const resumen =
    datos.registros.length === 0
      ? `No hay registros en ${nombreMes(datos.mes)}.`
      : `En ${nombreMes(datos.mes)} registraste ${datos.registros.length} ${datos.registros.length === 1 ? "día" : "días"}: ${conteo.map(([t, n]) => `${t.toLowerCase()} ${n}`).join(", ")}.`;

  return (
    <div className="pila">
      <svg className="diario__grafica" viewBox={`0 0 ${ancho} ${alto}`} role="img" aria-labelledby={`${id}-resumen`}>
        {[5, 4, 3, 2, 1].map((n) => (
          <g key={n}>
            <line x1="32" x2={ancho - 16} y1={y(n)} y2={y(n)} stroke="#e3e7fb" />
            <text x="2" y={y(n) + 8} fontSize="20">
              {ANIMOS.find((a) => a.nivel === n)!.emoji}
            </text>
          </g>
        ))}
        {puntos.length > 1 && (
          <polyline
            fill="none"
            stroke="#b9c1f2"
            strokeWidth="3"
            points={puntos.map((r) => `${x(Number(r.dia.slice(8, 10)))},${y(animo(r.animo).nivel!)}`).join(" ")}
          />
        )}
        {puntos.map((r) => (
          <circle key={r.dia} cx={x(Number(r.dia.slice(8, 10)))} cy={y(animo(r.animo).nivel!)} r="7" fill={animo(r.animo).color} stroke="#ffffff" strokeWidth="2" />
        ))}
        {[1, 8, 15, 22, dias].map((d) => (
          <text key={d} x={x(d)} y={alto - 6} fontSize="17" textAnchor="middle" fill="#4a4e73">
            {d}
          </text>
        ))}
      </svg>
      <p id={`${id}-resumen`} className="ayuda-campo">
        {resumen}
      </p>
      {datos.registros.length > 0 && (
        <details>
          <summary>Ver el mes como tabla</summary>
          <div className="tabla-envoltura" tabIndex={0} role="region" aria-label={`Diario de ${nombreMes(datos.mes)}`}>
            <table className="tabla">
              <caption className="visualmente-oculto">Diario de {nombreMes(datos.mes)}</caption>
              <thead>
                <tr>
                  <th scope="col">Día</th>
                  <th scope="col">Ánimo</th>
                  <th scope="col">Nota</th>
                </tr>
              </thead>
              <tbody>
                {datos.registros.map((r) => (
                  <tr key={r.dia}>
                    <td>{fechaLarga(r.dia)}</td>
                    <td>
                      <span aria-hidden="true">{animo(r.animo).emoji}</span> {animo(r.animo).texto}
                    </td>
                    <td>{r.nota ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </div>
  );
}

/** Retirar una carta que aún no llega: se borra sin abrirla, con una confirmación antes. */
function RetirarCarta({ id, alRetirar }: { id: string; alRetirar: () => void }) {
  const [confirmando, setConfirmando] = useState(false);
  const [fallo, setFallo] = useState("");
  if (!confirmando)
    return (
      <button type="button" className="boton boton--texto boton--compacto" onClick={() => setConfirmando(true)}>
        Retirar
      </button>
    );
  return (
    <span className="acciones">
      <span>Se borrará sin abrirse y no se puede recuperar.</span>
      <button
        type="button"
        className="boton boton--secundario boton--compacto"
        onClick={async () => {
          setFallo("");
          try {
            await api(`/cartas-futuro/${encodeURIComponent(id)}`, { metodo: "DELETE" });
            alRetirar();
          } catch (e) {
            setFallo(e instanceof FalloApi ? e.message : "No pudimos retirarla ahora.");
          }
        }}
      >
        Sí, retirarla
      </button>
      <button type="button" className="boton boton--texto boton--compacto" onClick={() => setConfirmando(false)}>
        Cancelar
      </button>
      {fallo && <span role="alert">{fallo}</span>}
    </span>
  );
}

function CartasAlFuturo() {
  const id = useId();
  const abrirAyuda = useAbrirAyuda();
  const [cartas, setCartas] = useState<CartaFuturoResumen[] | null>(null);
  const [texto, setTexto] = useState("");
  const [meses, setMeses] = useState<(typeof PLAZOS_CARTA)[number]>(3);
  const [mensaje, setMensaje] = useState("");
  const cargar = () => api<CartaFuturoResumen[]>("/cartas-futuro").then(setCartas).catch(() => setCartas([]));
  useEffect(() => {
    void cargar();
  }, []);

  async function enviar() {
    setMensaje("");
    try {
      const r = await api<RespuestaCartaFuturo>("/cartas-futuro", { metodo: "POST", cuerpo: { texto, meses } });
      setTexto("");
      if (r.estado === "crisis") {
        abrirAyuda();
        setMensaje(`La guardamos para el ${fechaLarga(r.carta.entregarEl)}. Parece que estás pasando por algo difícil; la ayuda está aquí cuando la necesites.`);
      } else setMensaje(`Listo. Te llegará el ${fechaLarga(r.carta.entregarEl)} a la campana.`);
      await cargar();
    } catch (e) {
      setMensaje(e instanceof FalloApi ? e.message : "No pudimos guardar la carta ahora.");
    }
  }

  const pendientes = cartas?.filter((c) => !c.entregada) ?? [];
  const recibidas = cartas?.filter((c) => c.entregada) ?? [];

  return (
    <section className="tarjeta pila" aria-labelledby={`${id}-titulo`}>
      <h2 id={`${id}-titulo`}>Carta a mi yo del futuro</h2>
      <p className="ayuda-campo">Escríbete algo que quieras recordar. Te llegará a la campana el día que elijas; mientras tanto, ni tú la puedes abrir.</p>
      <div className="campo">
        <label htmlFor={`${id}-texto`}>Tu carta</label>
        <textarea id={`${id}-texto`} rows={5} maxLength={CARTA_FUTURO_MAX} value={texto} onChange={(e) => setTexto(e.target.value)} />
      </div>
      <fieldset className="grupo">
        <legend>¿Cuándo quieres recibirla?</legend>
        {PLAZOS_CARTA.map((m) => (
          <label key={m} className="opcion opcion--en-linea">
            <input type="radio" name={`${id}-meses`} checked={meses === m} onChange={() => setMeses(m)} />
            <span>{m === 1 ? "En 1 mes" : `En ${m} meses`}</span>
          </label>
        ))}
      </fieldset>
      <div className="acciones">
        <button type="button" className="boton" disabled={texto.trim().length < 10} onClick={() => void enviar()}>
          Guardar la carta
        </button>
      </div>
      <div role="status">{mensaje && <p className="aviso">{mensaje}</p>}</div>
      {pendientes.length > 0 && (
        <div>
          <h3>Esperando</h3>
          <ul className="mini-lista">
            {pendientes.map((c) => (
              <li key={c.id}>
                Escrita el {fechaLarga(c.escritaEl)} · llega el {fechaLarga(c.entregarEl)}{" "}
                <RetirarCarta id={c.id} alRetirar={() => void cargar().then(() => setMensaje("Retiramos la carta. Ya no te llegará."))} />
              </li>
            ))}
          </ul>
        </div>
      )}
      {recibidas.length > 0 && (
        <div>
          <h3>Recibidas</h3>
          <ul className="mini-lista">
            {recibidas.map((c) => (
              <li key={c.id}>
                <Link to={`/diario/cartas/${c.id}`}>Carta del {fechaLarga(c.escritaEl)}</Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

/** Panel de usuarios (J17): tres días seguidos difíciles merecen una mano tendida, sin alarma ni reproche. */
function diasDificilesSeguidos(registros: { dia: string; animo: Animo }[], hoy: string) {
  const porDia = new Map(registros.map((r) => [r.dia, r.animo]));
  let n = 0;
  const d = new Date(`${hoy}T12:00:00Z`);
  // Si hoy aún no hay registro, se cuenta desde ayer.
  if (!porDia.has(hoy)) d.setUTCDate(d.getUTCDate() - 1);
  for (;;) {
    const animo = porDia.get(d.toISOString().slice(0, 10));
    if (animo !== "mal" && animo !== "muy_mal") return n;
    n++;
    d.setUTCDate(d.getUTCDate() - 1);
  }
}

function CuidadoDiasDificiles() {
  const abrirAyuda = useAbrirAyuda();
  return (
    <section className="aviso diario__cuidado" aria-labelledby="diario-cuidado">
      <strong id="diario-cuidado">Llevas varios días difíciles</strong>
      <p>Gracias por seguir anotándolo; eso ya es cuidarte. No tienes que pasar por esto sin compañía: hablar con alguien puede aliviar un poco el peso.</p>
      <div className="acciones">
        <button type="button" className="boton boton--compacto" onClick={abrirAyuda}>
          Ver líneas de ayuda
        </button>
        <Link to="/psicologos" className="boton boton--secundario boton--compacto">
          Psicólogos verificados
        </Link>
      </div>
    </section>
  );
}

export function Diario() {
  const { yo, cargando } = useSesion();
  const [mes, setMes] = useState<string | null>(null);
  const [datos, setDatos] = useState<MesDiario | null>(null);

  useEffect(() => {
    if (yo && yo.rol !== "admin") api<MesDiario>(`/diario${mes ? `?mes=${mes}` : ""}`).then(setDatos).catch(() => null);
  }, [yo, mes]);

  if (cargando) return <p>Cargando…</p>;
  if (!yo) return <Navigate to="/entrar" replace />;
  // D-96: herramientas personales; la cuenta de administración no las usa.
  if (yo.rol === "admin") return <Navigate to="/admin" replace />;
  if (!datos) return <p>Cargando…</p>;

  const mesActual = datos.hoy.slice(0, 7);
  const registroHoy = datos.mes === mesActual ? (datos.registros.find((r) => r.dia === datos.hoy) ?? null) : undefined;

  return (
    <section className="lectura pila diario">
      <header>
        <h1>Mi diario</h1>
        <p className="entradilla">Un registro de cómo te sientes, día a día. Nadie más lo ve en EntreNos: ni otras personas ni quienes moderan.</p>
      </header>

      {datos.mes === mesActual && diasDificilesSeguidos(datos.recientes, datos.hoy) >= 3 && <CuidadoDiasDificiles />}

      {registroHoy !== undefined && (
        <Hoy
          key={datos.hoy}
          inicial={registroHoy}
          alGuardar={(r) => setDatos({ ...datos, registros: [...datos.registros.filter((x) => x.dia !== r.dia), r].sort((a, b) => a.dia.localeCompare(b.dia)) })}
        />
      )}

      <section className="tarjeta pila" aria-labelledby="titulo-mes">
        <div className="diario__mes">
          <button type="button" className="boton boton--texto" onClick={() => setMes(moverMes(datos.mes, -1))}>
            ← <span className="visualmente-oculto">Mes anterior</span>
          </button>
          <h2 id="titulo-mes">{nombreMes(datos.mes)[0]!.toUpperCase() + nombreMes(datos.mes).slice(1)}</h2>
          <button type="button" className="boton boton--texto" disabled={datos.mes >= mesActual} onClick={() => setMes(moverMes(datos.mes, 1))}>
            <span className="visualmente-oculto">Mes siguiente</span> →
          </button>
        </div>
        <GraficaMes datos={datos} />
      </section>

      <CartasAlFuturo />
    </section>
  );
}

export function CartaRecibida() {
  const { id = "" } = useParams();
  const { yo, cargando } = useSesion();
  const abrirAyuda = useAbrirAyuda();
  const [carta, setCarta] = useState<CartaFuturo | null>(null);
  const [noLlego, setNoLlego] = useState(false);
  useEffect(() => {
    if (yo)
      api<CartaFuturo>(`/cartas-futuro/${encodeURIComponent(id)}`)
        .then(setCarta)
        .catch(() => setNoLlego(true));
  }, [yo, id]);
  if (cargando) return <p>Cargando…</p>;
  if (!yo) return <Navigate to="/entrar" replace />;
  // D-96: herramientas personales; la cuenta de administración no las usa.
  if (yo.rol === "admin") return <Navigate to="/admin" replace />;
  if (noLlego)
    return (
      <section className="lectura pila">
        <h1>Esta carta todavía no ha llegado</h1>
        <Link to="/diario">Volver a mi diario</Link>
      </section>
    );
  if (!carta) return <p>Cargando…</p>;
  return (
    <article className="lectura pila carta-futuro">
      <nav className="migas" aria-label="Estás en">
        <Link to="/diario">Mi diario</Link>
      </nav>
      <h1>Tu carta del {fechaLarga(carta.escritaEl)}</h1>
      {carta.sensible && (
        <div className="aviso" role="note">
          <p>Cuando escribiste esta carta estabas pasando por un momento difícil. Léela a tu ritmo; si hoy también pesa, la ayuda está aquí.</p>
          <button type="button" className="boton boton--secundario boton--compacto" onClick={abrirAyuda}>
            Ver líneas de ayuda
          </button>
        </div>
      )}
      <div className="tarjeta carta-futuro__papel">
        <p className="carta-futuro__texto">{carta.contenido}</p>
      </div>
    </article>
  );
}
