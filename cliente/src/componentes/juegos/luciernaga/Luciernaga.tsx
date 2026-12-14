// Luciérnaga (D-84, RF-61): juego del género serpiente con 20 niveles. Las luces traen pensamientos
// amables; las nubes, pensamientos que pesan, y la luz dorada los reencuadra. Moneda propia (destellos),
// mejoras, colores y logros (D-86), ranking semanal voluntario (D-85). Sin castigos por no entrar (RN-24).
import { useCallback, useEffect, useRef, useState } from "react";
import {
  LUCIERNAGA_COLORES,
  LUCIERNAGA_LOGROS,
  LUCIERNAGA_NIVELES,
  lucesParaNivel,
  type ColorLuciernaga,
  type EstadoLuciernaga,
  type RespuestaPartida,
} from "../../../../../servidor/compartido/juegos.ts";
import { api } from "../../../api.ts";
import { usarMenosMovimiento } from "../movimiento.ts";
import { RankingJuego } from "../RankingJuego.tsx";
import { NUBES, REFLEXIONES } from "./frases.ts";
import { COLUMNAS, FILAS, avanzar, celdasDeNube, crearPartida, girar, msPorPaso, type Direccion, type Evento, type Partida } from "./motor.ts";
import { CargaProgreso, useCargaProgreso } from "../progreso.tsx";

const INICIAL: EstadoLuciernaga = {
  destellos: 0,
  nivelMasAlto: 1,
  mejoras: { brillo: 0, iman: 0, calma: 0, escudo: 0 },
  colores: ["dorada"],
  color: "dorada",
  partidas: 0,
  lucesTotales: 0,
  reencuadres: 0,
  logros: [],
};

type Mejora = keyof EstadoLuciernaga["mejoras"];
const MEJORAS: { id: Mejora; nombre: string; efecto: (n: number) => string; costos: number[] }[] = [
  { id: "brillo", nombre: "Brillo extra", efecto: (n) => `Empiezas con ${3 + n} brillos`, costos: [150, 400] },
  { id: "iman", nombre: "Imán suave", efecto: (n) => ["Sin imán", "Atrae luces a 1 casilla", "También las doradas", "Atrae a 2 casillas"][n]!, costos: [200, 450, 900] },
  { id: "calma", nombre: "Vuelo en calma", efecto: (n) => (n === 0 ? "Velocidad normal" : `Vuelas ${n === 1 ? "un poco" : "bastante"} más despacio`), costos: [150, 350] },
  { id: "escudo", nombre: "Escudo de inicio", efecto: (n) => (n === 0 ? "Sin escudo" : "Unos segundos sin golpes al empezar cada nivel"), costos: [300] },
];
const COLORES: Record<ColorLuciernaga, { nombre: string; color: string; costo: number }> = {
  dorada: { nombre: "Dorada", color: "#f2c14e", costo: 0 },
  durazno: { nombre: "Durazno", color: "#ffc8a8", costo: 120 },
  lavanda: { nombre: "Lavanda", color: "#b9c1f2", costo: 120 },
  rosa: { nombre: "Rosa", color: "#f0a6bd", costo: 120 },
  menta: { nombre: "Menta", color: "#9fe0bd", costo: 120 },
  aurora: { nombre: "Aurora", color: "#c9a7ff", costo: 400 },
};
const PUNTOS_DE_PARTIDA = [1, 6, 11, 16];
const ESTRELLAS = Array.from({ length: 60 }, (_, i) => ({ x: (i * 97) % 1000 / 1000, y: (i * 61) % 1000 / 1000, r: 0.6 + ((i * 13) % 10) / 10, fase: i }));

type Particula = { x: number; y: number; vx: number; vy: number; vida: number; color: string };
type Fin = { puntaje: number; record: boolean; destellos: number; logros: string[]; ganado: boolean; nivel: number; reflexion: string };

function colorDe(c: ColorLuciernaga, t: number) {
  return c === "aurora" ? `hsl(${(t / 20) % 360} 85% 75%)` : COLORES[c].color;
}

function Tablero({
  estado,
  nivelInicial,
  alTerminar,
}: {
  estado: EstadoLuciernaga;
  nivelInicial: number;
  alTerminar: (p: Partida) => void;
}) {
  const menosMovimiento = usarMenosMovimiento();
  const lienzo = useRef<HTMLCanvasElement>(null);
  const envoltura = useRef<HTMLDivElement>(null);
  const partida = useRef<Partida>(
    crearPartida({ nivel: nivelInicial, brillos: 3 + estado.mejoras.brillo, iman: estado.mejoras.iman, escudo: estado.mejoras.escudo ? 22 : 0 }, Math.random),
  );
  const particulas = useRef<Particula[]>([]);
  const [hud, setHud] = useState({ nivel: partida.current.nivel, luces: 0, brillos: partida.current.brillos, puntaje: 0 });
  const [pausa, setPausa] = useState(false);
  const [anuncio, setAnuncio] = useState("");
  const [destacado, setDestacado] = useState<{ texto: string; tipo: "luz" | "reencuadre" | "nivel" | "golpe" } | null>(null);
  const [celda, setCelda] = useState(28);
  const terminado = useRef(false);

  // Tamaño de celda según el ancho disponible.
  useEffect(() => {
    const medir = () => {
      const ancho = envoltura.current?.clientWidth ?? 600;
      // Que el tablero, el marcador y el texto de abajo quepan a la vez en la pantalla.
      const alto = window.innerHeight - 280;
      setCelda(Math.max(12, Math.min(34, Math.floor(ancho / COLUMNAS), Math.floor(alto / FILAS))));
    };
    medir();
    window.addEventListener("resize", medir);
    return () => window.removeEventListener("resize", medir);
  }, []);

  const procesar = useCallback(
    (eventos: Evento[]) => {
      const p = partida.current;
      for (const e of eventos) {
        const cabeza = p.cuerpo[0]!;
        if (e.tipo === "luz") {
          setDestacado({ texto: e.frase, tipo: "luz" });
          setAnuncio(`Luz: ${e.frase}.`);
          if (!menosMovimiento)
            for (let i = 0; i < 10; i++)
              particulas.current.push({ x: cabeza.x + 0.5, y: cabeza.y + 0.5, vx: (Math.random() - 0.5) * 0.25, vy: (Math.random() - 0.5) * 0.25, vida: 1, color: "#f2c14e" });
        } else if (e.tipo === "reencuadre") {
          setDestacado({ texto: `«${e.pensamiento}» → «${e.reencuadre}»`, tipo: "reencuadre" });
          setAnuncio(`Transformaste una nube: «${e.pensamiento}» ahora es «${e.reencuadre}».`);
        } else if (e.tipo === "golpe") {
          setDestacado({ texto: e.brillos > 1 ? `Te quedan ${e.brillos} brillos. Respira y sigue.` : e.brillos === 1 ? "Te queda 1 brillo. Respira y sigue." : "Esta ronda terminó. Tu luz sigue aquí.", tipo: "golpe" });
          setAnuncio(`Golpe. ${e.brillos === 1 ? "Queda 1 brillo" : `Quedan ${e.brillos} brillos`}.`);
        } else if (e.tipo === "nivel") {
          setDestacado({ texto: `¡Nivel ${e.nivel} completo!${e.sinGolpes ? " Sin un solo golpe." : ""}`, tipo: "nivel" });
          setAnuncio(`Nivel ${e.nivel} completo. Empieza el nivel ${Math.min(e.nivel + 1, LUCIERNAGA_NIVELES)}.`);
        } else if (e.tipo === "fin" && !terminado.current) {
          terminado.current = true;
          window.setTimeout(() => alTerminar(p), 700);
        }
      }
      setHud({ nivel: p.nivel, luces: p.lucesNivel, brillos: p.brillos, puntaje: p.puntaje });
    },
    [alTerminar, menosMovimiento],
  );

  // Teclado: flechas o WASD para girar; P, Escape o espacio para pausar.
  useEffect(() => {
    const teclas: Record<string, Direccion> = { ArrowUp: "arriba", ArrowDown: "abajo", ArrowLeft: "izquierda", ArrowRight: "derecha", w: "arriba", s: "abajo", a: "izquierda", d: "derecha" };
    const alPulsar = (ev: KeyboardEvent) => {
      const d = teclas[ev.key] ?? teclas[ev.key.toLowerCase()];
      if (d) {
        ev.preventDefault();
        if (!pausa) girar(partida.current, d);
      } else if (ev.key === "p" || ev.key === "P" || ev.key === "Escape" || ev.key === " ") {
        ev.preventDefault();
        setPausa((x) => !x);
      }
    };
    window.addEventListener("keydown", alPulsar);
    return () => window.removeEventListener("keydown", alPulsar);
  }, [pausa]);

  // Si la pestaña se oculta, el juego se pausa solo.
  useEffect(() => {
    const ocultar = () => document.hidden && setPausa(true);
    document.addEventListener("visibilitychange", ocultar);
    return () => document.removeEventListener("visibilitychange", ocultar);
  }, []);

  // Bucle: el motor avanza a su ritmo y el dibujo va a 60 cuadros.
  useEffect(() => {
    const ctx = lienzo.current?.getContext("2d");
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const ancho = COLUMNAS * celda;
    const alto = FILAS * celda;
    lienzo.current!.width = ancho * dpr;
    lienzo.current!.height = alto * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    let ultimo = performance.now();
    let acumulado = 0;
    let marco = 0;

    const dibujar = (t: number) => {
      const p = partida.current;
      const fondo = ctx.createLinearGradient(0, 0, 0, alto);
      fondo.addColorStop(0, "#1b1d4a");
      fondo.addColorStop(1, "#33378a");
      ctx.fillStyle = fondo;
      ctx.fillRect(0, 0, ancho, alto);
      for (const e of ESTRELLAS) {
        ctx.globalAlpha = menosMovimiento ? 0.5 : 0.3 + 0.3 * Math.sin(t / 700 + e.fase);
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(e.x * ancho, e.y * alto, e.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Nubes: pensamientos que pesan.
      for (const n of p.nubes) {
        const [a] = celdasDeNube(n);
        const x = a!.x * celda;
        const y = a!.y * celda;
        ctx.fillStyle = "#7d82a8";
        ctx.beginPath();
        ctx.ellipse(x + celda * 0.55, y + celda * 0.6, celda * 0.5, celda * 0.35, 0, 0, Math.PI * 2);
        ctx.ellipse(x + celda * 1.05, y + celda * 0.45, celda * 0.55, celda * 0.42, 0, 0, Math.PI * 2);
        ctx.ellipse(x + celda * 1.5, y + celda * 0.62, celda * 0.45, celda * 0.33, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#5c6088";
        ctx.fillRect(x + celda * 0.2, y + celda * 0.62, celda * 1.6, celda * 0.3);
        // Con casillas grandes se lee el pensamiento que la nube representa.
        if (celda >= 22) {
          ctx.font = `600 ${Math.round(celda * 0.4)}px Inter, system-ui, sans-serif`;
          ctx.textAlign = "center";
          ctx.fillStyle = "rgba(227, 231, 251, 0.9)";
          ctx.fillText(NUBES[n.frase]!.pensamiento, x + celda, y - celda * 0.1);
          ctx.textAlign = "start";
        }
      }

      // Luces y luces doradas.
      for (const i of p.items) {
        const cx = i.x * celda + celda / 2;
        const cy = i.y * celda + celda / 2;
        const pulso = menosMovimiento ? 1 : 1 + 0.12 * Math.sin(t / 220 + i.x);
        if (!menosMovimiento) {
          ctx.shadowColor = i.tipo === "dorada" ? "#ffc8a8" : "#f2c14e";
          ctx.shadowBlur = celda * 0.8;
        }
        ctx.fillStyle = i.tipo === "dorada" ? "#ffd9bf" : "#f2c14e";
        if (i.tipo === "dorada") {
          ctx.beginPath();
          for (let k = 0; k < 10; k++) {
            const r = (k % 2 === 0 ? 0.42 : 0.18) * celda * pulso;
            const ang = (Math.PI / 5) * k - Math.PI / 2;
            ctx.lineTo(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r);
          }
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(cx, cy, celda * 0.26 * pulso, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.shadowBlur = 0;
      }

      // Estela y luciérnaga.
      const tono = colorDe(estado.color, t);
      const parpadeo = p.invulnerable > 0 && !menosMovimiento && Math.floor(t / 120) % 2 === 0;
      p.cuerpo.forEach((s, idx) => {
        const fraccion = 1 - idx / (p.cuerpo.length + 2);
        ctx.globalAlpha = (parpadeo ? 0.35 : 1) * (0.35 + 0.65 * fraccion);
        ctx.fillStyle = tono;
        ctx.beginPath();
        ctx.arc(s.x * celda + celda / 2, s.y * celda + celda / 2, celda * (idx === 0 ? 0.42 : 0.18 + 0.16 * fraccion), 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
      const c = p.cuerpo[0]!;
      const cx = c.x * celda + celda / 2;
      const cy = c.y * celda + celda / 2;
      if (!menosMovimiento) {
        ctx.shadowColor = tono;
        ctx.shadowBlur = celda;
      }
      ctx.fillStyle = tono;
      ctx.beginPath();
      ctx.arc(cx, cy, celda * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      const aleteo = menosMovimiento ? 0.6 : 0.5 + 0.25 * Math.sin(t / 60);
      ctx.fillStyle = "rgba(227, 231, 251, 0.75)";
      ctx.beginPath();
      ctx.ellipse(cx - celda * 0.25, cy - celda * 0.35, celda * 0.22, celda * 0.32 * aleteo, -0.6, 0, Math.PI * 2);
      ctx.ellipse(cx + celda * 0.25, cy - celda * 0.35, celda * 0.22, celda * 0.32 * aleteo, 0.6, 0, Math.PI * 2);
      ctx.fill();
      if (p.invulnerable > 0) {
        ctx.strokeStyle = "rgba(255, 200, 168, 0.9)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, celda * 0.62, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Partículas al atrapar una luz.
      particulas.current = particulas.current.filter((q) => q.vida > 0);
      for (const q of particulas.current) {
        q.x += q.vx;
        q.y += q.vy;
        q.vida -= 0.03;
        ctx.globalAlpha = Math.max(0, q.vida);
        ctx.fillStyle = q.color;
        ctx.beginPath();
        ctx.arc(q.x * celda, q.y * celda, celda * 0.08, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const bucle = (t: number) => {
      const dt = t - ultimo;
      ultimo = t;
      if (!pausa && !terminado.current) {
        acumulado += Math.min(dt, 250);
        const ms = msPorPaso(partida.current.nivel, estado.mejoras.calma);
        while (acumulado >= ms && !terminado.current) {
          acumulado -= ms;
          const eventos = avanzar(partida.current, Math.random);
          if (eventos.length) procesar(eventos);
        }
      }
      dibujar(t);
      marco = requestAnimationFrame(bucle);
    };
    marco = requestAnimationFrame(bucle);
    return () => cancelAnimationFrame(marco);
  }, [celda, pausa, procesar, estado.color, estado.mejoras.calma, menosMovimiento]);

  // Deslizar el dedo sobre el tablero para girar.
  const inicioToque = useRef<{ x: number; y: number } | null>(null);
  const alSoltar = (x: number, y: number) => {
    const ini = inicioToque.current;
    inicioToque.current = null;
    if (!ini) return;
    const dx = x - ini.x;
    const dy = y - ini.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
    girar(partida.current, Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "derecha" : "izquierda") : dy > 0 ? "abajo" : "arriba");
  };

  const cruceta = (d: Direccion, etiqueta: string, simbolo: string) => (
    <button type="button" className={`luciernaga__flecha luciernaga__flecha--${d}`} aria-label={etiqueta} onClick={() => girar(partida.current, d)}>
      <span aria-hidden="true">{simbolo}</span>
    </button>
  );

  return (
    <div className="luciernaga-partida pila">
      <div className="luciernaga__hud">
        <span>
          Nivel <strong>{hud.nivel}</strong>/{LUCIERNAGA_NIVELES}
        </span>
        <span>
          Luces <strong>{hud.luces}</strong>/{lucesParaNivel(hud.nivel)}
        </span>
        <span>
          <span className="visualmente-oculto">{hud.brillos === 1 ? "1 brillo" : `${hud.brillos} brillos`}</span>
          <span aria-hidden="true">{"✦".repeat(Math.max(0, hud.brillos))}</span>
          <span className="luciernaga__brillo-apagado" aria-hidden="true">
            {"✧".repeat(Math.max(0, 3 + estado.mejoras.brillo - hud.brillos))}
          </span>
        </span>
        <span>
          Puntos <strong>{hud.puntaje.toLocaleString("es-CO")}</strong>
        </span>
        <button type="button" className="boton boton--secundario boton--compacto" onClick={() => setPausa((x) => !x)} aria-pressed={pausa}>
          {pausa ? "Seguir" : "Pausa"}
        </button>
      </div>
      <div ref={envoltura} className="luciernaga__envoltura">
        <canvas
          ref={lienzo}
          className="luciernaga__lienzo"
          style={{ width: COLUMNAS * celda, height: FILAS * celda }}
          role="img"
          aria-label="Tablero de Luciérnaga. Usa las flechas o W, A, S, D para guiarla; P para pausar."
          onTouchStart={(e) => (inicioToque.current = { x: e.touches[0]!.clientX, y: e.touches[0]!.clientY })}
          onTouchEnd={(e) => alSoltar(e.changedTouches[0]!.clientX, e.changedTouches[0]!.clientY)}
        />
        {pausa && (
          <div className="luciernaga__velo">
            <p>En pausa</p>
            <button type="button" className="boton" onClick={() => setPausa(false)}>
              Seguir volando
            </button>
          </div>
        )}
      </div>
      <p className={`luciernaga__destacado ${destacado ? `luciernaga__destacado--${destacado.tipo}` : ""}`} aria-hidden="true">
        {destacado?.texto ?? "Atrapa las luces y esquiva las nubes. La luz dorada transforma la nube más cercana."}
      </p>
      <p className="visualmente-oculto" role="status" aria-live="polite">
        {anuncio}
      </p>
      <div className="luciernaga__cruceta" role="group" aria-label="Controles de dirección">
        {cruceta("arriba", "Arriba", "▲")}
        {cruceta("izquierda", "Izquierda", "◀")}
        {cruceta("derecha", "Derecha", "▶")}
        {cruceta("abajo", "Abajo", "▼")}
      </div>
    </div>
  );
}

export function Luciernaga() {
  const [estado, setEstado] = useState<EstadoLuciernaga | null>(null);
  const [jugando, setJugando] = useState<number | null>(null);
  const [partidaId, setPartidaId] = useState(0);
  const [fin, setFin] = useState<Fin | null>(null);
  const [refrescar, setRefrescar] = useState(0);
  const [mensaje, setMensaje] = useState("");
  const tituloFin = useRef<HTMLHeadingElement>(null);

  // Si la carga falla no se arranca vacío: guardar pisaría el progreso real.
  const carga = useCargaProgreso<EstadoLuciernaga>("luciernaga", (p) => setEstado(p.estado ?? INICIAL));
  useEffect(() => {
    if (fin) tituloFin.current?.focus();
  }, [fin]);

  const guardar = useCallback((e: EstadoLuciernaga) => {
    setEstado(e);
    void api("/juegos/luciernaga/progreso", { metodo: "PUT", cuerpo: { estado: e } }).catch(() => null);
  }, []);

  const terminar = useCallback(
    async (p: Partida) => {
      const e = estado!;
      const destellos = Math.floor(p.puntaje / 10) + (p.ganado ? 200 : 0);
      const nuevo: EstadoLuciernaga = {
        ...e,
        destellos: Math.min(10_000_000, e.destellos + destellos),
        nivelMasAlto: Math.max(e.nivelMasAlto, p.nivel),
        partidas: e.partidas + 1,
        lucesTotales: e.lucesTotales + p.lucesTotales,
        reencuadres: e.reencuadres + p.reencuadres,
      };
      const logros = new Set(nuevo.logros);
      if (nuevo.lucesTotales >= 1) logros.add("primera-luz");
      if (nuevo.nivelMasAlto >= 5) logros.add("nivel-5");
      if (nuevo.nivelMasAlto >= 10) logros.add("nivel-10");
      if (p.ganado) logros.add("constelacion");
      if (nuevo.reencuadres >= 10) logros.add("diez-nubes");
      if (nuevo.lucesTotales >= 1000) logros.add("mil-luces");
      if (p.nivelesSinGolpes > 0) logros.add("sin-golpes");
      nuevo.logros = [...logros] as EstadoLuciernaga["logros"];
      guardar(nuevo);
      const base: Fin = {
        puntaje: p.puntaje,
        record: false,
        destellos,
        logros: nuevo.logros.filter((l) => !e.logros.includes(l)),
        ganado: p.ganado,
        nivel: p.nivel,
        reflexion: REFLEXIONES[Math.floor(Math.random() * REFLEXIONES.length)]!,
      };
      setFin(base);
      setJugando(null);
      if (p.puntaje > 0) {
        const r = await api<RespuestaPartida>("/juegos/luciernaga/partidas", { metodo: "POST", cuerpo: { puntaje: p.puntaje } }).catch(() => null);
        if (r?.nuevoRecord) setFin({ ...base, record: true });
      }
      setRefrescar((x) => x + 1);
    },
    [estado, guardar],
  );

  if (!estado) return <CargaProgreso {...carga} />;

  if (jugando !== null) return <Tablero key={partidaId} estado={estado} nivelInicial={jugando} alTerminar={(p) => void terminar(p)} />;

  function comprarMejora(id: Mejora) {
    const m = MEJORAS.find((x) => x.id === id)!;
    const nivel = estado!.mejoras[id];
    const costo = m.costos[nivel];
    if (costo === undefined || estado!.destellos < costo) return;
    guardar({ ...estado!, destellos: estado!.destellos - costo, mejoras: { ...estado!.mejoras, [id]: nivel + 1 } });
    setMensaje(`Mejoraste «${m.nombre}».`);
  }
  function elegirColor(c: ColorLuciernaga) {
    if (estado!.colores.includes(c)) return guardar({ ...estado!, color: c });
    if (estado!.destellos < COLORES[c].costo) return;
    const colores = [...estado!.colores, c];
    const logros = colores.length === LUCIERNAGA_COLORES.length && !estado!.logros.includes("todos-los-colores") ? [...estado!.logros, "todos-los-colores"] : estado!.logros;
    guardar({ ...estado!, destellos: estado!.destellos - COLORES[c].costo, colores, color: c, logros: logros as EstadoLuciernaga["logros"] });
    setMensaje(`Ahora tu luciérnaga es ${COLORES[c].nombre.toLowerCase()}.`);
  }
  const empezar = (nivel: number) => {
    setFin(null);
    setPartidaId((x) => x + 1);
    setJugando(nivel);
  };

  return (
    <div className="luciernaga pila">
      {fin && (
        <section className="juego pila luciernaga-fin" aria-labelledby="luciernaga-fin">
          <h2 id="luciernaga-fin" ref={tituloFin} tabIndex={-1}>
            {fin.ganado ? "¡Completaste la constelación!" : `Llegaste al nivel ${fin.nivel}`}
          </h2>
          <p className="memoria-resultado__puntaje">
            {fin.puntaje.toLocaleString("es-CO")} puntos {fin.record && <span className="etiqueta etiqueta--record">¡Nuevo récord!</span>}
          </p>
          <ul className="memoria-resultado__premios">
            <li>✨ Ganaste {fin.destellos.toLocaleString("es-CO")} destellos.</li>
            {fin.logros.map((l) => (
              <li key={l}>🏅 Logro: {LUCIERNAGA_LOGROS.find((x) => x.id === l)!.nombre}</li>
            ))}
          </ul>
          <p className="memoria-resultado__pregunta">{fin.reflexion}</p>
          <div className="acciones">
            <button type="button" className="boton" onClick={() => empezar(1)}>
              Volar otra vez
            </button>
          </div>
        </section>
      )}

      <section className="juego pila" aria-labelledby="luciernaga-empezar">
        <div className="luciernaga__cabecera">
          <h2 id="luciernaga-empezar">Empezar a volar</h2>
          <span className="luciernaga__destellos">
            ✨ <strong>{estado.destellos.toLocaleString("es-CO")}</strong> destellos
          </span>
        </div>
        <p className="ayuda-campo">
          Flechas o W A S D en el teclado, deslizar el dedo o la cruceta en el celular. P para pausar. Los bordes te llevan al otro lado.
        </p>
        <div className="acciones">
          {PUNTOS_DE_PARTIDA.map((n) => (
            <button key={n} type="button" className={n === 1 ? "boton" : "boton boton--secundario"} disabled={estado.nivelMasAlto < n} onClick={() => empezar(n)}>
              {n === 1 ? "Desde el nivel 1" : estado.nivelMasAlto < n ? `Nivel ${n} 🔒` : `Desde el nivel ${n}`}
            </button>
          ))}
        </div>
        <p className="ayuda-campo">Tu nivel más alto: {estado.nivelMasAlto}. Llega a los niveles 6, 11 y 16 para poder empezar desde ahí.</p>
      </section>

      <section className="juego pila" aria-labelledby="luciernaga-tienda">
        <h2 id="luciernaga-tienda">Mejoras</h2>
        <ul className="luciernaga__tienda">
          {MEJORAS.map((m) => {
            const nivel = estado.mejoras[m.id];
            const costo = m.costos[nivel];
            return (
              <li key={m.id} className="luciernaga__mejora">
                <strong>{m.nombre}</strong>
                <span className="visualmente-oculto">
                  Nivel {nivel} de {m.costos.length}.
                </span>
                <span className="luciernaga__puntos" aria-hidden="true">
                  {Array.from({ length: m.costos.length }, (_, i) => (
                    <span key={i} className={i < nivel ? "lleno" : ""} aria-hidden="true" />
                  ))}
                </span>
                <span className="ayuda-campo">{m.efecto(nivel)}</span>
                {costo === undefined ? (
                  <span className="etiqueta">Al máximo</span>
                ) : (
                  <button type="button" className="boton boton--secundario boton--compacto" disabled={estado.destellos < costo} onClick={() => comprarMejora(m.id)}>
                    Mejorar · ✨ {costo}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
        <h3>Color de tu luciérnaga</h3>
        <div className="luciernaga__colores" role="group" aria-label="Color de tu luciérnaga">
          {LUCIERNAGA_COLORES.map((c) => {
            const tiene = estado.colores.includes(c);
            return (
              <button
                key={c}
                type="button"
                className="luciernaga__color"
                aria-pressed={estado.color === c}
                disabled={!tiene && estado.destellos < COLORES[c].costo}
                onClick={() => elegirColor(c)}
              >
                <span className="luciernaga__muestra" style={{ background: c === "aurora" ? "linear-gradient(135deg, #f0a6bd, #c9a7ff, #9fe0bd)" : COLORES[c].color }} aria-hidden="true" />
                {COLORES[c].nombre}
                {!tiene && <span className="ayuda-campo">✨ {COLORES[c].costo}</span>}
              </button>
            );
          })}
        </div>
        <div role="status">{mensaje && <p className="aviso">{mensaje}</p>}</div>
      </section>

      <RankingJuego juego="luciernaga" refrescar={refrescar} />

      <details className="tarjeta memoria-mapa__logros">
        <summary>
          Logros ({estado.logros.length} de {LUCIERNAGA_LOGROS.length})
        </summary>
        <ul>
          {LUCIERNAGA_LOGROS.map((l) => (
            <li key={l.id} className={estado.logros.includes(l.id) ? "ganado" : ""}>
              <span aria-hidden="true">{estado.logros.includes(l.id) ? "🏅" : "▫️"}</span> <strong>{l.nombre}</strong>: {l.descripcion}
              <span className="visualmente-oculto">{estado.logros.includes(l.id) ? " (conseguido)" : " (pendiente)"}</span>
            </li>
          ))}
        </ul>
        <p className="ayuda-campo">
          En total: {estado.lucesTotales.toLocaleString("es-CO")} luces y {estado.reencuadres.toLocaleString("es-CO")} nubes transformadas en {estado.partidas} vuelos.
        </p>
      </details>
    </div>
  );
}
