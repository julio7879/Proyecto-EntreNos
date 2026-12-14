// Mi refugio (D-84, RF-63): juego incremental. Respirar da calma; la calma construye un refugio
// que produce más calma, también sin conexión (a la mitad y con tope de 8 h). Cada tanto aparece un
// «momento de calma» con un ejercicio breve que duplica la producción un rato. El nuevo amanecer
// reinicia el refugio a cambio de semillas de sol. Logros privados (D-86), ranking voluntario (D-85).
import { useCallback, useEffect, useRef, useState } from "react";
import type { ProgresoJuego } from "../../../../../servidor/compartido/juegos.ts";
import { CONSTRUCCIONES, NIVEL_MAX_CONSTRUCCION, REFUGIO_LOGROS, type EstadoRefugio } from "../../../../../servidor/compartido/refugio.ts";
import { api } from "../../../api.ts";
import { usarMenosMovimiento } from "../movimiento.ts";
import { RankingJuego } from "../RankingJuego.tsx";
import {
  BONO_POR_SEMILLA,
  amanecer,
  calmaPorRespiro,
  comprar,
  costo,
  costoDeVarios,
  cuantosAlcanzan,
  formatear,
  nivelRefugio,
  nuevoRefugio,
  produccionDe,
  produccionPorSegundo,
  puntajeRefugio,
  semillasPorAmanecer,
  sinConexion,
  sumarCalma,
} from "./motor.ts";

const MOMENTOS = [
  "Nombra en tu mente tres cosas que puedes ver ahora.",
  "Suelta los hombros. ¿Estaban tensos?",
  "Inhala contando hasta cuatro y exhala contando hasta seis, dos veces.",
  "Piensa en algo pequeño que hoy te salió bien.",
  "Toma un sorbo de agua, si tienes cerca.",
  "Pon una mano en el pecho y siente cómo respiras.",
  "¿Qué sonido lejano escuchas ahora mismo?",
  "Recuerda a alguien que te hace bien.",
];
const GUARDAR_CADA_MS = 20_000;
const RANKING_CADA_MS = 120_000;
const DURACION_MOMENTO_MS = 30_000;

function revisarLogros(e: EstadoRefugio): EstadoRefugio {
  const l = new Set(e.logros);
  const c = e.construcciones;
  if ((c.velas ?? 0) >= 1) l.add("primera-vela");
  if (e.respiros >= 100) l.add("cien-respiros");
  if (e.momentos >= 1) l.add("momento-de-calma");
  if (CONSTRUCCIONES.slice(0, 5).every((x) => (c[x.id] ?? 0) >= 1)) l.add("cinco-construcciones");
  if (CONSTRUCCIONES.every((x) => (c[x.id] ?? 0) >= 1)) l.add("todas-las-construcciones");
  if (e.amaneceres >= 1) l.add("primer-amanecer");
  if (e.generadoTotal >= 1_000_000) l.add("millon");
  if (nivelRefugio(e) >= 500) l.add("nivel-500");
  return l.size === e.logros.length ? e : { ...e, logros: [...l] as EstadoRefugio["logros"] };
}

/** El dibujo del refugio: cada construcción aparece y se multiplica con su nivel. */
function Escena({ e, quieta }: { e: EstadoRefugio; quieta: boolean }) {
  const n = (id: string) => e.construcciones[id] ?? 0;
  const cuantos = (id: string, max: number, cada = 5) => Math.min(max, n(id) > 0 ? 1 + Math.floor(n(id) / cada) : 0);
  const estrellas = cuantos("jardin-de-estrellas", 40, 2) + Math.min(20, e.semillas);
  return (
    <svg className={`refugio__escena ${quieta ? "" : "refugio__escena--viva"}`} viewBox="0 0 600 300" aria-hidden="true">
      <defs>
        <linearGradient id="refugio-cielo" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#23265e" />
          <stop offset="0.65" stopColor="#6f7bd6" />
          <stop offset="1" stopColor="#ffc8a8" />
        </linearGradient>
      </defs>
      <rect width="600" height="300" fill="url(#refugio-cielo)" />
      {Array.from({ length: estrellas }, (_, i) => (
        <circle key={i} className="refugio__estrella" cx={(i * 137) % 600} cy={10 + ((i * 53) % 110)} r={1 + (i % 3) * 0.6} fill="#ffffff" style={{ animationDelay: `${(i % 7) * 0.4}s` }} />
      ))}
      <circle cx="510" cy="60" r="22" fill="#f4f1de" opacity="0.9" />
      {n("observatorio") > 0 && (
        <g>
          <path d="M40 170 Q90 120 150 170Z" fill="#3b3f99" />
          <rect x="80" y="128" width="34" height="22" fill="#e3e7fb" />
          <path d="M80 128 Q97 108 114 128Z" fill="#b9c1f2" />
          <rect x="104" y="112" width="18" height="6" fill="#6f7bd6" transform="rotate(-25 104 112)" />
        </g>
      )}
      {n("faro") > 0 && (
        <g>
          <polygon className="refugio__haz" points="548,118 600,90 600,140" fill="#f2c14e" opacity="0.35" />
          <path d="M535 205 L540 120 L556 120 L561 205Z" fill="#fcfcff" />
          <rect x="538" y="150" width="20" height="10" fill="#d98ba3" />
          <rect x="538" y="112" width="20" height="10" fill="#f2c14e" />
        </g>
      )}
      <path d="M0 200 Q150 160 300 190 T600 185 V300 H0Z" fill="#4f8a6e" />
      <path d="M0 230 Q200 205 400 225 T600 220 V300 H0Z" fill="#7fb89a" />
      {n("estanque") > 0 && (
        <g>
          <ellipse cx="470" cy="265" rx={45 + Math.min(30, n("estanque"))} ry="16" fill="#6f7bd6" />
          <ellipse cx="460" cy="262" rx="18" ry="4" fill="#b9c1f2" opacity="0.7" />
        </g>
      )}
      {n("hamaca") > 0 && (
        <g>
          <rect x="398" y="160" width="8" height="70" fill="#7a523c" />
          <circle cx="402" cy="150" r="20" fill="#2f6b52" />
          <rect x="478" y="160" width="8" height="70" fill="#7a523c" />
          <circle cx="482" cy="150" r="20" fill="#2f6b52" />
          <path d="M406 190 Q442 222 478 190" stroke="#ffc8a8" strokeWidth="6" fill="none" />
        </g>
      )}
      {/* La cabaña siempre está: es el punto de partida. */}
      <g>
        <rect x="240" y="150" width="120" height="80" fill="#9a6b4f" />
        <path d="M228 152 L300 102 L372 152Z" fill="#8c344d" />
        <rect x="285" y="190" width="30" height="40" fill="#5c3d2b" />
        <rect x="252" y="168" width="26" height="22" fill={n("velas") > 0 ? "#f2c14e" : "#3b3f99"} />
        <rect x="322" y="168" width="26" height="22" fill={n("libros") > 0 ? "#ffc8a8" : "#3b3f99"} />
        {n("libros") > 0 && [0, 1, 2, 3].map((i) => <rect key={i} x={325 + i * 5} y="176" width="4" height="12" fill={["#8c344d", "#3b3f99", "#2f6b52", "#8a5a16"][i]} />)}
      </g>
      {Array.from({ length: cuantos("velas", 6) }, (_, i) => (
        <g key={i} transform={`translate(${244 + i * 20} 236)`}>
          <rect x="-3" y="-12" width="6" height="12" fill="#fcfcff" />
          <path className="refugio__llama" d="M0 -20 Q4 -15 0 -12 Q-4 -15 0 -20Z" fill="#f2c14e" />
        </g>
      ))}
      {Array.from({ length: cuantos("plantas", 6) }, (_, i) => (
        <g key={i} transform={`translate(${200 - i * 22} ${232 - (i % 2) * 4})`}>
          <path d="M-8 0 H8 L5 12 H-5Z" fill="#e8a27c" />
          <path d="M0 0 Q-10 -14 -2 -20 Q2 -10 0 0 Q8 -16 12 -10 Q6 -4 0 0" fill="#2f6b52" />
        </g>
      ))}
      {n("fogata") > 0 && (
        <g transform="translate(380 258)">
          <rect x="-16" y="0" width="32" height="5" fill="#7a523c" transform="rotate(15)" />
          <rect x="-16" y="0" width="32" height="5" fill="#5c3d2b" transform="rotate(-15)" />
          <path className="refugio__llama" d="M0 -26 Q12 -10 6 0 H-6 Q-12 -10 0 -26Z" fill="#f2a541" />
          <path className="refugio__llama" d="M0 -14 Q6 -6 3 0 H-3 Q-6 -6 0 -14Z" fill="#ffe08a" />
        </g>
      )}
      {n("huerto") > 0 &&
        Array.from({ length: cuantos("huerto", 12, 4) }, (_, i) => (
          <g key={i} transform={`translate(${30 + (i % 6) * 22} ${262 + Math.floor(i / 6) * 16})`}>
            <rect x="-9" y="0" width="18" height="5" fill="#7a523c" />
            <path d="M0 0 Q-5 -8 0 -11 Q5 -8 0 0" fill="#9fe0bd" />
          </g>
        ))}
    </svg>
  );
}

export function Refugio() {
  const quieta = usarMenosMovimiento();
  const [estado, setEstado] = useState<EstadoRefugio | null>(null);
  const ref = useRef<EstadoRefugio | null>(null);
  const [aviso, setAviso] = useState("");
  const [destellos, setDestellos] = useState<{ id: number; texto: string }[]>([]);
  const [momento, setMomento] = useState<"oculto" | "visible" | "abierto">("oculto");
  const [frase, setFrase] = useState(MOMENTOS[0]!);
  const [dobleHasta, setDobleHasta] = useState(0);
  const [confirmarAmanecer, setConfirmarAmanecer] = useState(false);
  const [refrescar, setRefrescar] = useState(0);
  const ultimoPuntaje = useRef(0);

  const actualizar = useCallback((e: EstadoRefugio) => {
    const conLogros = revisarLogros(e);
    ref.current = conLogros;
    setEstado(conLogros);
  }, []);

  const guardar = useCallback(() => {
    const e = ref.current;
    if (!e) return;
    const listo = { ...e, ultimaVez: new Date().toISOString() };
    ref.current = listo;
    void api("/juegos/refugio/progreso", { metodo: "PUT", cuerpo: { estado: listo } }).catch(() => null);
  }, []);

  const enviarPuntaje = useCallback(() => {
    const e = ref.current;
    if (!e) return;
    const p = puntajeRefugio(e);
    if (p <= ultimoPuntaje.current) return;
    ultimoPuntaje.current = p;
    void api("/juegos/refugio/partidas", { metodo: "POST", cuerpo: { puntaje: p } })
      .then(() => setRefrescar((x) => x + 1))
      .catch(() => null);
  }, []);

  // Al abrir: cargar y sumar lo que creció sin conexión.
  useEffect(() => {
    api<ProgresoJuego<EstadoRefugio>>("/juegos/refugio/progreso")
      .then((p) => {
        const ahora = new Date();
        const base = p.estado ?? nuevoRefugio(ahora);
        ultimoPuntaje.current = p.mejorMarca;
        const fuera = sinConexion(base, ahora);
        actualizar(sumarCalma({ ...base, ultimaVez: ahora.toISOString() }, fuera.calma));
        if (fuera.calma >= 1)
          setAviso(`Mientras no estabas (${fuera.segundos >= 3600 ? `${Math.floor(fuera.segundos / 3600)} h ${Math.floor((fuera.segundos % 3600) / 60)} min` : `${Math.max(1, Math.floor(fuera.segundos / 60))} min`}), tu refugio generó ${formatear(fuera.calma)} de calma.`);
      })
      .catch(() => actualizar(nuevoRefugio(new Date())));
  }, [actualizar]);

  // Producción continua.
  useEffect(() => {
    if (!estado) return;
    let ultimo = performance.now();
    const id = window.setInterval(() => {
      const ahora = performance.now();
      const dt = Math.min(5, (ahora - ultimo) / 1000);
      ultimo = ahora;
      const e = ref.current!;
      const mult = Date.now() < dobleHasta ? 2 : 1;
      actualizar(sumarCalma(e, produccionPorSegundo(e) * dt * mult));
    }, 200);
    return () => window.clearInterval(id);
  }, [estado !== null, dobleHasta, actualizar]); // eslint-disable-line react-hooks/exhaustive-deps

  // Guardado periódico, al ocultar la pestaña y al salir.
  useEffect(() => {
    const g = window.setInterval(guardar, GUARDAR_CADA_MS);
    const r = window.setInterval(enviarPuntaje, RANKING_CADA_MS);
    const ocultar = () => {
      if (document.hidden) {
        guardar();
        enviarPuntaje();
      }
    };
    document.addEventListener("visibilitychange", ocultar);
    return () => {
      window.clearInterval(g);
      window.clearInterval(r);
      document.removeEventListener("visibilitychange", ocultar);
      guardar();
      enviarPuntaje();
    };
  }, [guardar, enviarPuntaje]);

  // Momentos de calma: aparecen cada 1,5 a 2,5 minutos y duran 20 segundos.
  useEffect(() => {
    if (momento !== "oculto") return;
    const t = window.setTimeout(() => {
      setFrase(MOMENTOS[Math.floor(Math.random() * MOMENTOS.length)]!);
      setMomento("visible");
    }, 90_000 + Math.random() * 60_000);
    return () => window.clearTimeout(t);
  }, [momento]);
  useEffect(() => {
    if (momento !== "visible") return;
    const t = window.setTimeout(() => setMomento("oculto"), 20_000);
    return () => window.clearTimeout(t);
  }, [momento]);

  if (!estado) return <p>Cargando…</p>;

  const pps = produccionPorSegundo(estado) * (Date.now() < dobleHasta ? 2 : 1);
  const semillasNuevas = semillasPorAmanecer(estado.generadoCiclo);

  function respirar() {
    const e = ref.current!;
    const ganancia = calmaPorRespiro(e);
    actualizar(sumarCalma({ ...e, respiros: e.respiros + 1 }, ganancia));
    const id = Date.now() + Math.random();
    setDestellos((d) => [...d.slice(-6), { id, texto: `+${formatear(ganancia)}` }]);
    window.setTimeout(() => setDestellos((d) => d.filter((x) => x.id !== id)), 1200);
  }

  function construir(id: string, cantidad: number) {
    const e = ref.current!;
    const antes = e.construcciones[id] ?? 0;
    const despues = comprar(e, id, cantidad);
    if (!despues) return;
    actualizar(despues);
    if (antes === 0) setAviso(`${CONSTRUCCIONES.find((c) => c.id === id)!.nombre}: «${CONSTRUCCIONES.find((c) => c.id === id)!.reflexion}»`);
  }

  function terminarMomento() {
    const e = ref.current!;
    actualizar({ ...e, momentos: e.momentos + 1 });
    setDobleHasta(Date.now() + DURACION_MOMENTO_MS);
    setMomento("oculto");
    setAviso("Gracias por darte ese momento. Tu refugio produce el doble durante 30 segundos.");
  }

  function hacerAmanecer() {
    const e = ref.current!;
    enviarPuntaje();
    const nuevo = amanecer(e, new Date());
    actualizar(nuevo);
    setConfirmarAmanecer(false);
    setAviso(`Amaneció. Tu refugio empieza de nuevo con ${nuevo.semillas} ${nuevo.semillas === 1 ? "semilla" : "semillas"} de sol: todo crece un ${Math.round(nuevo.semillas * BONO_POR_SEMILLA * 100)} % más.`);
    guardar();
  }

  // Se muestran las construcciones ya hechas y la siguiente por descubrir.
  const visibles = CONSTRUCCIONES.filter((c, i) => i === 0 || (estado.construcciones[c.id] ?? 0) > 0 || (estado.construcciones[CONSTRUCCIONES[i - 1]!.id] ?? 0) > 0);

  return (
    <div className="refugio pila">
      <section className="juego pila refugio__principal" aria-labelledby="refugio-titulo">
        <h2 id="refugio-titulo" className="visualmente-oculto">
          Tu refugio
        </h2>
        <div className="refugio__marcador">
          <div>
            <span className="kpi-tarjeta__etiqueta">Calma</span>
            <strong className="refugio__calma">{formatear(estado.calma)}</strong>
            <span className="ayuda-campo">
              {formatear(pps)} por segundo{Date.now() < dobleHasta ? " · ×2 por tu momento de calma" : ""}
            </span>
          </div>
          <div>
            <span className="kpi-tarjeta__etiqueta">Nivel del refugio</span>
            <strong className="refugio__calma">{nivelRefugio(estado)}</strong>
            {estado.semillas > 0 && (
              <span className="ayuda-campo">
                ☀️ {estado.semillas} {estado.semillas === 1 ? "semilla" : "semillas"} de sol (+{Math.round(estado.semillas * BONO_POR_SEMILLA * 100)} %)
              </span>
            )}
          </div>
        </div>
        <div className="refugio__escenario">
          <Escena e={estado} quieta={quieta} />
          {momento === "visible" && (
            <button type="button" className="refugio__momento" onClick={() => setMomento("abierto")}>
              ✨ Un momento de calma
            </button>
          )}
        </div>
        {momento === "abierto" && (
          <div className="aviso refugio__momento-panel" role="dialog" aria-modal="false" aria-labelledby="momento-titulo">
            <strong id="momento-titulo">Un momento de calma</strong>
            <p>{frase}</p>
            <button type="button" className="boton" onClick={terminarMomento}>
              Listo
            </button>
          </div>
        )}
        <div className="refugio__respirar-zona">
          <button type="button" className="refugio__respirar" onClick={respirar}>
            <span className="refugio__burbuja" aria-hidden="true" />
            <span className="refugio__respirar-texto">
              Respirar
              <small>+{formatear(calmaPorRespiro(estado))}</small>
            </span>
          </button>
          <div className="refugio__destellos" aria-hidden="true">
            {destellos.map((d) => (
              <span key={d.id}>{d.texto}</span>
            ))}
          </div>
        </div>
        <p className="ayuda-campo refugio__guia">Toca «Respirar» al ritmo del círculo: crece al inhalar y se encoge al exhalar. No hay prisa.</p>
        <div role="status">{aviso && <p className="aviso">{aviso}</p>}</div>
      </section>

      <section className="juego pila" aria-labelledby="refugio-construir">
        <h2 id="refugio-construir">Construir</h2>
        <ul className="refugio__lista">
          {visibles.map((c) => {
            const nivel = estado.construcciones[c.id] ?? 0;
            const descubierta = nivel > 0;
            const alcanzan = cuantosAlcanzan(c, nivel, estado.calma);
            const max = nivel >= NIVEL_MAX_CONSTRUCCION;
            return (
              <li key={c.id} className={`refugio__construccion ${descubierta ? "" : "refugio__construccion--nueva"}`}>
                <div>
                  <strong>{c.nombre}</strong> <span className="etiqueta">Nivel {nivel}</span>
                  <p className="ayuda-campo">
                    {descubierta ? `${formatear(produccionDe(c, nivel, estado.semillas))} por segundo · ` : `Da ${formatear(c.produce)} por segundo por nivel · `}
                    {max ? "Al máximo" : `cuesta ${formatear(costo(c, nivel))}`}
                  </p>
                </div>
                {!max && (
                  <div className="acciones">
                    <button type="button" className="boton boton--compacto" disabled={alcanzan < 1} onClick={() => construir(c.id, 1)}>
                      {descubierta ? "+1" : "Construir"}
                    </button>
                    <button
                      type="button"
                      className="boton boton--secundario boton--compacto"
                      disabled={costoDeVarios(c, nivel, 10) > estado.calma}
                      onClick={() => construir(c.id, 10)}
                      aria-label={`Comprar 10 niveles de ${c.nombre}`}
                    >
                      +10
                    </button>
                    <button
                      type="button"
                      className="boton boton--secundario boton--compacto"
                      disabled={alcanzan < 2}
                      onClick={() => construir(c.id, alcanzan)}
                      aria-label={`Comprar todos los niveles que alcanzan de ${c.nombre}`}
                    >
                      Máx{alcanzan >= 2 ? ` (${alcanzan})` : ""}
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="juego pila" aria-labelledby="refugio-amanecer">
        <h2 id="refugio-amanecer">Nuevo amanecer</h2>
        <p className="ayuda-campo">
          Cuando quieras, tu refugio vuelve a empezar desde cero a cambio de semillas de sol: cada una hace que todo crezca un 10 % más, para siempre. A veces empezar de nuevo
          también es avanzar.
        </p>
        <p>
          Si amanece ahora, recibes <strong>{semillasNuevas}</strong> {semillasNuevas === 1 ? "semilla" : "semillas"}.
          {semillasNuevas === 0 && ` Llega a ${formatear(1_000_000)} de calma generada en este ciclo para la primera.`}
        </p>
        {confirmarAmanecer ? (
          <div className="acciones">
            <button type="button" className="boton" onClick={hacerAmanecer}>
              Sí, que amanezca
            </button>
            <button type="button" className="boton boton--secundario" onClick={() => setConfirmarAmanecer(false)}>
              Todavía no
            </button>
          </div>
        ) : (
          <button type="button" className="boton boton--secundario" disabled={semillasNuevas === 0} onClick={() => setConfirmarAmanecer(true)}>
            Empezar un nuevo amanecer
          </button>
        )}
      </section>

      <RankingJuego juego="refugio" refrescar={refrescar} />

      <details className="tarjeta memoria-mapa__logros">
        <summary>
          Logros ({estado.logros.length} de {REFUGIO_LOGROS.length})
        </summary>
        <ul>
          {REFUGIO_LOGROS.map((l) => (
            <li key={l.id} className={estado.logros.includes(l.id) ? "ganado" : ""}>
              <span aria-hidden="true">{estado.logros.includes(l.id) ? "🏅" : "▫️"}</span> <strong>{l.nombre}</strong>: {l.descripcion}
              <span className="visualmente-oculto">{estado.logros.includes(l.id) ? " (conseguido)" : " (pendiente)"}</span>
            </li>
          ))}
        </ul>
        <p className="ayuda-campo">
          {estado.respiros.toLocaleString("es-CO")} respiros · {estado.momentos} momentos de calma · {formatear(estado.generadoTotal)} de calma en total. El ranking usa el nivel del refugio y
          tus semillas; se envía cada dos minutos.
        </p>
      </details>
    </div>
  );
}
