// Memoria amable con niveles (D-84, RF-60): 30 niveles de tablero creciente, hasta 3 estrellas,
// modos zen y contrarreloj, pistas, mazos que se desbloquean con estrellas y logros privados (D-86).
// Sin castigos (RN-24): perder en contrarreloj solo invita a intentarlo otra vez.
import { useEffect, useRef, useState } from "react";
import {
  MEMORIA_LOGROS,
  MEMORIA_MAZOS,
  MEMORIA_NIVELES,
  parejasDelNivel,
  type EstadoMemoria,
  type IdMazo,
  type RespuestaPartida,
} from "../../../../servidor/compartido/juegos.ts";
import { api } from "../../api.ts";
import { CARTAS, PREGUNTAS, type Carta } from "./mazos.ts";
import { usarMenosMovimiento } from "./movimiento.ts";
import { RankingJuego } from "./RankingJuego.tsx";
import { CargaProgreso, useCargaProgreso } from "./progreso.tsx";

type Modo = "zen" | "contrarreloj";
const INICIAL: EstadoMemoria = { nivelMax: 1, estrellas: {}, mazo: "animo", pistas: 1, parejasTotales: 0, logros: [] };
const COLUMNAS: Record<number, number> = { 6: 4, 8: 4, 10: 5, 12: 6, 15: 6, 18: 6 };
const tiempoDelNivel = (parejas: number) => parejas * 5 + 15;
const totalEstrellas = (e: EstadoMemoria) => Object.values(e.estrellas).reduce((a, b) => a + b, 0);
const mazosAbiertos = (e: EstadoMemoria) => MEMORIA_MAZOS.filter((m) => totalEstrellas(e) >= m.estrellas);

/** Estrellas por precisión: intentos que sobran frente a las parejas del tablero. */
export function estrellasDe(parejas: number, intentos: number) {
  const sobran = intentos - parejas;
  return sobran <= parejas * 0.5 ? 3 : sobran <= parejas * 1.2 ? 2 : 1;
}
/** Puntaje: parejas + precisión + tiempo sobrante en contrarreloj. Nunca supera MEMORIA_MAX_PUNTAJE. */
export function puntajeDe(parejas: number, intentos: number, segundosSobrantes: number | null) {
  const precision = Math.max(0, parejas * 50 - (intentos - parejas) * 10);
  const tiempo = segundosSobrantes === null ? 0 : Math.min(1000, segundosSobrantes * 20);
  return parejas * 100 + precision + tiempo;
}

type Ficha = { id: number; carta: Carta };
function barajar(nivel: number, mazo: IdMazo): Ficha[] {
  const parejas = parejasDelNivel(nivel);
  const cartas = [...CARTAS[mazo]].sort(() => Math.random() - 0.5).slice(0, parejas);
  const fichas = [...cartas, ...cartas].map((carta, id) => ({ id, carta }));
  for (let i = fichas.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [fichas[i], fichas[j]] = [fichas[j]!, fichas[i]!];
  }
  return fichas;
}

type Resultado = { estrellas: number; puntaje: number; record: boolean; logros: string[]; mazoNuevo: string | null; pregunta: string; pistaGanada: boolean };

function Partida({
  nivel,
  modo,
  estado,
  alTerminar,
  alSalir,
  alUsarPista,
}: {
  nivel: number;
  modo: Modo;
  estado: EstadoMemoria;
  alTerminar: (r: { intentos: number; sinErrores: boolean; sobrantes: number | null }) => void;
  alSalir: () => void;
  alUsarPista: () => boolean;
}) {
  const parejas = parejasDelNivel(nivel);
  const [fichas, setFichas] = useState(() => barajar(nivel, estado.mazo));
  const [abiertas, setAbiertas] = useState<number[]>([]);
  const [resueltas, setResueltas] = useState<Set<string>>(new Set());
  const [vistazo, setVistazo] = useState<number[]>([]);
  const [intentos, setIntentos] = useState(0);
  const [fallos, setFallos] = useState(0);
  const [racha, setRacha] = useState(0);
  const [anuncio, setAnuncio] = useState("");
  const [restante, setRestante] = useState(modo === "contrarreloj" ? tiempoDelNivel(parejas) : 0);
  const [segundos, setSegundos] = useState(0);
  const [agotado, setAgotado] = useState(false);
  const terminado = useRef(false);

  useEffect(() => {
    const reloj = window.setInterval(() => {
      if (terminado.current) return;
      setSegundos((s) => s + 1);
      if (modo === "contrarreloj") setRestante((r) => r - 1);
    }, 1000);
    return () => window.clearInterval(reloj);
  }, [modo]);

  useEffect(() => {
    if (modo === "contrarreloj" && restante <= 0 && !terminado.current) {
      terminado.current = true;
      setAgotado(true);
      setAnuncio("Se acabó el tiempo. Puedes intentarlo otra vez cuando quieras.");
    }
  }, [restante, modo]);

  function tocar(i: number) {
    if (terminado.current) return;
    const ficha = fichas[i]!;
    if (abiertas.length === 2 || abiertas.includes(i) || resueltas.has(ficha.carta.palabra)) return;
    if (abiertas.length === 0) {
      setAbiertas([i]);
      setAnuncio(ficha.carta.palabra);
      return;
    }
    const otra = fichas[abiertas[0]!]!;
    const n = intentos + 1;
    setIntentos(n);
    setAbiertas([abiertas[0]!, i]);
    if (otra.carta.palabra === ficha.carta.palabra) {
      const nuevas = new Set(resueltas).add(ficha.carta.palabra);
      setResueltas(nuevas);
      setAbiertas([]);
      setRacha((r) => r + 1);
      if (nuevas.size === parejas) {
        terminado.current = true;
        setAnuncio(`Pareja: ${ficha.carta.palabra}. ¡Nivel completo!`);
        alTerminar({ intentos: n, sinErrores: fallos === 0, sobrantes: modo === "contrarreloj" ? restante : null });
      } else setAnuncio(`Pareja: ${ficha.carta.palabra}. ${racha + 1 >= 3 ? `Racha de ${racha + 1}.` : ""}`);
      return;
    }
    setFallos((f) => f + 1);
    setRacha(0);
    setAnuncio(`${ficha.carta.palabra}. No son pareja.`);
    window.setTimeout(() => setAbiertas([]), 900);
  }

  function pista() {
    if (terminado.current || abiertas.length > 0 || !alUsarPista()) return;
    const pendiente = fichas.find((f) => !resueltas.has(f.carta.palabra));
    if (!pendiente) return;
    const par = fichas.map((f, i) => (f.carta.palabra === pendiente.carta.palabra ? i : -1)).filter((i) => i >= 0);
    setVistazo(par);
    setAnuncio(`Pista: «${pendiente.carta.palabra}» está en las cartas ${par[0]! + 1} y ${par[1]! + 1}.`);
    window.setTimeout(() => setVistazo([]), 1600);
  }

  function reintentar() {
    terminado.current = false;
    setFichas(barajar(nivel, estado.mazo));
    setAbiertas([]);
    setResueltas(new Set());
    setIntentos(0);
    setFallos(0);
    setRacha(0);
    setRestante(tiempoDelNivel(parejas));
    setSegundos(0);
    setAgotado(false);
    setAnuncio("");
  }

  const reloj = modo === "contrarreloj" ? restante : segundos;
  const mm = String(Math.floor(Math.max(0, reloj) / 60)).padStart(1, "0");
  const ss = String(Math.max(0, reloj) % 60).padStart(2, "0");

  return (
    <div className="memoria-partida pila">
      <div className="memoria-partida__barra">
        <span>
          Nivel <strong>{nivel}</strong>
        </span>
        <span>
          Parejas <strong>{resueltas.size}</strong>/{parejas}
        </span>
        <span>
          Intentos <strong>{intentos}</strong>
        </span>
        <span className={modo === "contrarreloj" && restante <= 10 ? "memoria-partida__reloj--urgente" : undefined}>
          {modo === "contrarreloj" ? "Quedan" : "Tiempo"} <strong>{mm}:{ss}</strong>
        </span>
        {racha >= 3 && <span className="memoria-partida__racha">🔥 Racha de {racha}</span>}
      </div>
      <ul
        className={`memoria-partida__tablero ${parejas > 12 ? "memoria-partida__tablero--grande" : ""}`}
        style={{ gridTemplateColumns: `repeat(${COLUMNAS[parejas]}, minmax(0, 1fr))`, maxWidth: `${COLUMNAS[parejas]! * 118}px` }}
        aria-label="Cartas"
      >
        {fichas.map((f, i) => {
          const resuelta = resueltas.has(f.carta.palabra);
          const vista = abiertas.includes(i) || resuelta || vistazo.includes(i);
          return (
            <li key={f.id}>
              <button
                type="button"
                className={`memoria-ficha ${vista ? "memoria-ficha--vista" : ""} ${resuelta ? "memoria-ficha--resuelta" : ""}`}
                aria-label={vista ? `Carta ${i + 1}: ${f.carta.palabra}${resuelta ? ", pareja encontrada" : ""}` : `Carta ${i + 1}, boca abajo`}
                aria-disabled={resuelta || undefined}
                onClick={() => tocar(i)}
              >
                <span className="memoria-ficha__cara memoria-ficha__dorso" aria-hidden="true">
                  ✦
                </span>
                <span className="memoria-ficha__cara memoria-ficha__frente" aria-hidden="true">
                  <span className="memoria-ficha__emoji">{f.carta.emoji}</span>
                  <span className="memoria-ficha__palabra">{f.carta.palabra}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="visualmente-oculto" role="status" aria-live="polite">
        {anuncio}
      </p>
      {agotado ? (
        <div className="aviso" role="note">
          <p>
            <strong>Se acabó el tiempo.</strong> No pasa nada: tu progreso sigue intacto. ¿Otra vez, o prefieres el modo zen?
          </p>
          <div className="acciones">
            <button type="button" className="boton" onClick={reintentar}>
              Intentar otra vez
            </button>
            <button type="button" className="boton boton--secundario" onClick={alSalir}>
              Volver al mapa
            </button>
          </div>
        </div>
      ) : (
        <div className="acciones">
          <button type="button" className="boton boton--secundario" disabled={estado.pistas === 0} onClick={pista}>
            💡 Pista ({estado.pistas})
          </button>
          <button type="button" className="boton boton--texto" onClick={alSalir}>
            Volver al mapa
          </button>
        </div>
      )}
    </div>
  );
}

export function MemoriaNiveles() {
  const menosMovimiento = usarMenosMovimiento();
  const [estado, setEstado] = useState<EstadoMemoria | null>(null);
  const [modo, setModo] = useState<Modo>("zen");
  const [nivel, setNivel] = useState<number | null>(null);
  const [partida, setPartida] = useState(0);
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [refrescar, setRefrescar] = useState(0);
  const titulo = useRef<HTMLHeadingElement>(null);

  // Si la carga falla no se arranca vacío: guardar pisaría el progreso real.
  const carga = useCargaProgreso<EstadoMemoria>("memoria", (p) => setEstado(p.estado ?? INICIAL));
  useEffect(() => {
    if (resultado) titulo.current?.focus();
  }, [resultado]);

  if (!estado) return <CargaProgreso {...carga} />;

  const guardar = (e: EstadoMemoria) => {
    setEstado(e);
    void api("/juegos/memoria/progreso", { metodo: "PUT", cuerpo: { estado: e } }).catch(() => null);
  };

  async function terminar(n: number, r: { intentos: number; sinErrores: boolean; sobrantes: number | null }) {
    const e = estado!;
    const parejas = parejasDelNivel(n);
    const estrellas = estrellasDe(parejas, r.intentos);
    const puntaje = puntajeDe(parejas, r.intentos, r.sobrantes);
    const antes = new Set(mazosAbiertos(e).map((m) => m.id));
    const nuevo: EstadoMemoria = {
      ...e,
      nivelMax: Math.min(MEMORIA_NIVELES, Math.max(e.nivelMax, n + 1)),
      estrellas: { ...e.estrellas, [String(n)]: Math.max(e.estrellas[String(n)] ?? 0, estrellas) },
      pistas: Math.min(99, e.pistas + (estrellas === 3 ? 1 : 0)),
      parejasTotales: e.parejasTotales + parejas,
    };
    const ganados = new Set(nuevo.logros);
    const marcar = (id: string, si: boolean) => si && ganados.add(id);
    marcar("primer-nivel", true);
    marcar("diez-niveles", nuevo.nivelMax >= 10);
    marcar("sin-errores", r.sinErrores);
    marcar("cinco-perfectos", Object.values(nuevo.estrellas).filter((s) => s === 3).length >= 5);
    marcar("contrarreloj", r.sobrantes !== null);
    marcar("cien-parejas", nuevo.parejasTotales >= 100);
    marcar("todos-los-mazos", mazosAbiertos(nuevo).length === MEMORIA_MAZOS.length);
    marcar("treinta-niveles", n === MEMORIA_NIVELES);
    nuevo.logros = [...ganados];
    const logrosNuevos = nuevo.logros.filter((l) => !e.logros.includes(l));
    const mazoNuevo = mazosAbiertos(nuevo).find((m) => !antes.has(m.id))?.nombre ?? null;
    guardar(nuevo);
    const preguntas = PREGUNTAS[e.mazo];
    const base: Resultado = { estrellas, puntaje, record: false, logros: logrosNuevos, mazoNuevo, pregunta: preguntas[Math.floor(Math.random() * preguntas.length)]!, pistaGanada: estrellas === 3 && e.pistas < 99 };
    setResultado(base);
    // El jardín recibe su gota una vez al día (RN-22); el puntaje entra al ranking semanal (D-85).
    void api("/jardin/gotas", { metodo: "POST", cuerpo: { origen: "ejercicio", juego: "memoria" } }).catch(() => null);
    const p = await api<RespuestaPartida>("/juegos/memoria/partidas", { metodo: "POST", cuerpo: { puntaje } }).catch(() => null);
    if (p?.nuevoRecord) setResultado({ ...base, record: true });
    setRefrescar((x) => x + 1);
  }

  function usarPista() {
    if (estado!.pistas === 0) return false;
    guardar({ ...estado!, pistas: estado!.pistas - 1 });
    return true;
  }

  const total = totalEstrellas(estado);

  if (nivel !== null && !resultado)
    return (
      <div className={`juego memoria-niveles ${menosMovimiento ? "memoria-niveles--quieta" : ""}`}>
        <Partida
          key={partida}
          nivel={nivel}
          modo={modo}
          estado={estado}
          alTerminar={(r) => void terminar(nivel, r)}
          alSalir={() => setNivel(null)}
          alUsarPista={usarPista}
        />
      </div>
    );

  if (nivel !== null && resultado)
    return (
      <div className="juego memoria-niveles pila memoria-resultado">
        <h2 ref={titulo} tabIndex={-1}>
          ¡Nivel {nivel} completo!
        </h2>
        <p className="memoria-resultado__estrellas">
          <span className="visualmente-oculto">{resultado.estrellas} de 3 estrellas</span>
          {[1, 2, 3].map((s) => (
            <span key={s} className={s <= resultado.estrellas ? "llena" : ""} aria-hidden="true">
              ★
            </span>
          ))}
        </p>
        <p className="memoria-resultado__puntaje">
          {resultado.puntaje.toLocaleString("es-CO")} puntos {resultado.record && <span className="etiqueta etiqueta--record">¡Nuevo récord!</span>}
        </p>
        <ul className="memoria-resultado__premios">
          {resultado.pistaGanada && <li>💡 Ganaste una pista por las 3 estrellas.</li>}
          {resultado.mazoNuevo && <li>🃏 Desbloqueaste el mazo «{resultado.mazoNuevo}».</li>}
          {resultado.logros.map((l) => (
            <li key={l}>🏅 Logro: {MEMORIA_LOGROS.find((x) => x.id === l)!.nombre}</li>
          ))}
        </ul>
        <p className="memoria-resultado__pregunta">{resultado.pregunta}</p>
        <div className="acciones">
          {nivel < MEMORIA_NIVELES && (
            <button
              type="button"
              className="boton"
              onClick={() => {
                setResultado(null);
                setNivel(nivel + 1);
                setPartida((p) => p + 1);
              }}
            >
              Siguiente nivel
            </button>
          )}
          <button
            type="button"
            className="boton boton--secundario"
            onClick={() => {
              setResultado(null);
              setPartida((p) => p + 1);
            }}
          >
            Repetir
          </button>
          <button
            type="button"
            className="boton boton--texto"
            onClick={() => {
              setResultado(null);
              setNivel(null);
            }}
          >
            Volver al mapa
          </button>
        </div>
      </div>
    );

  return (
    <div className="memoria-mapa pila">
      <div className="juego pila">
        <div className="memoria-mapa__resumen">
          <span>
            ★ <strong>{total}</strong> de {MEMORIA_NIVELES * 3}
          </span>
          <span>
            💡 <strong>{estado.pistas}</strong> {estado.pistas === 1 ? "pista" : "pistas"}
          </span>
          <span>
            🃏 <strong>{estado.parejasTotales}</strong> parejas encontradas
          </span>
        </div>

        <fieldset className="grupo">
          <legend>Modo</legend>
          <label className="opcion opcion--en-linea">
            <input type="radio" name="modo-memoria" checked={modo === "zen"} onChange={() => setModo("zen")} />
            <span>Zen, sin reloj</span>
          </label>
          <label className="opcion opcion--en-linea">
            <input type="radio" name="modo-memoria" checked={modo === "contrarreloj"} onChange={() => setModo("contrarreloj")} />
            <span>Contrarreloj (suma puntos por el tiempo que sobra)</span>
          </label>
        </fieldset>

        <fieldset className="grupo">
          <legend>Mazo</legend>
          <div className="memoria-mapa__mazos">
            {MEMORIA_MAZOS.map((m) => {
              const abierto = total >= m.estrellas;
              return (
                <label key={m.id} className={`memoria-mazo ${abierto ? "" : "memoria-mazo--cerrado"}`}>
                  <input type="radio" name="mazo-memoria" className="visualmente-oculto" disabled={!abierto} checked={estado.mazo === m.id} onChange={() => guardar({ ...estado, mazo: m.id })} />
                  <span className="memoria-mazo__emoji" aria-hidden="true">
                    {abierto ? CARTAS[m.id][0]!.emoji : "🔒"}
                  </span>
                  <span>{m.nombre}</span>
                  {!abierto && <span className="ayuda-campo">con {m.estrellas} ★</span>}
                </label>
              );
            })}
          </div>
        </fieldset>

        <h2>Niveles</h2>
        <ol className="memoria-mapa__niveles">
          {Array.from({ length: MEMORIA_NIVELES }, (_, i) => {
            const n = i + 1;
            const abierto = n <= estado.nivelMax;
            const est = estado.estrellas[String(n)] ?? 0;
            return (
              <li key={n}>
                <button
                  type="button"
                  className={`memoria-nivel ${n === estado.nivelMax ? "memoria-nivel--actual" : ""}`}
                  disabled={!abierto}
                  aria-label={abierto ? `Nivel ${n}, ${parejasDelNivel(n)} parejas, ${est} de 3 estrellas` : `Nivel ${n}, bloqueado`}
                  onClick={() => {
                    setNivel(n);
                    setPartida((p) => p + 1);
                  }}
                >
                  <span className="memoria-nivel__numero">{abierto ? n : "🔒"}</span>
                  <span className="memoria-nivel__estrellas" aria-hidden="true">
                    {"★".repeat(est)}
                    {"☆".repeat(3 - est)}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      <RankingJuego juego="memoria" refrescar={refrescar} />

      <details className="tarjeta memoria-mapa__logros">
        <summary>
          Logros ({estado.logros.length} de {MEMORIA_LOGROS.length})
        </summary>
        <ul>
          {MEMORIA_LOGROS.map((l) => (
            <li key={l.id} className={estado.logros.includes(l.id) ? "ganado" : ""}>
              <span aria-hidden="true">{estado.logros.includes(l.id) ? "🏅" : "▫️"}</span> <strong>{l.nombre}</strong>: {l.descripcion}
              <span className="visualmente-oculto">{estado.logros.includes(l.id) ? " (conseguido)" : " (pendiente)"}</span>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
