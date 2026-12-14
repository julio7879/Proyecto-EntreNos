// Pesca en calma (D-84, RF-62): jornadas de 10 lanzamientos en un lago que sigue la hora del día.
// Se lanza con fuerza, se espera la picada respirando y se recoge siguiendo un ritmo. A veces se pesca
// una preocupación: se reconoce y se suelta (dejar ir). Escamas, mejoras, álbum de 40 especies,
// logros (D-86) y ranking semanal voluntario (D-85). Sin castigos (RN-24): lo que escapa, escapa.
import { useCallback, useEffect, useRef, useState } from "react";
import type { RespuestaPartida } from "../../../../../servidor/compartido/juegos.ts";
import {
  ESPECIES,
  LANZAMIENTOS_POR_JORNADA,
  PESCA_LOGROS,
  type EstadoPesca,
  type Fase,
  type Rareza,
  type Zona,
} from "../../../../../servidor/compartido/pesca.ts";
import { api } from "../../../api.ts";
import { usarMenosMovimiento } from "../movimiento.ts";
import { RankingJuego } from "../RankingJuego.tsx";
import { FRASES_SOLTAR, REFLEXIONES_PESCA, RESPIRA_MIENTRAS } from "./frases.ts";
import {
  NOMBRE_FASE,
  acierta,
  duracionGolpe,
  elegirCaptura,
  escamasDe,
  esperaDePicada,
  faseDelLanzamiento,
  faseInicial,
  golpesDeRitmo,
  puntosDe,
  tensionPorFallo,
  ventanaDePicada,
  zonaPorFuerza,
  type Captura,
} from "./motor.ts";
import { CargaProgreso, useCargaProgreso } from "../progreso.tsx";

const INICIAL: EstadoPesca = { escamas: 0, mejoras: { cana: 0, carrete: 0, cebo: 0, paciencia: 0 }, album: {}, preocupacionesSoltadas: 0, capturasNocturnas: 0, jornadas: 0, logros: [] };
const NOMBRE_RAREZA: Record<Rareza, string> = { comun: "Común", poco_comun: "Poco común", rara: "Rara", legendaria: "Legendaria" };
const NOMBRE_ZONA: Record<Zona, string> = { orilla: "la orilla", lago: "el lago", fondo: "el fondo" };
type Mejora = keyof EstadoPesca["mejoras"];
const MEJORAS: { id: Mejora; nombre: string; efecto: (n: number) => string; costos: number[] }[] = [
  { id: "cana", nombre: "Caña", efecto: (n) => ["Llega hasta el lago", "Llega al fondo", "Al fondo, y la línea aguanta más", "Al fondo, y la línea aguanta mucho"][n]!, costos: [120, 400, 900] },
  { id: "carrete", nombre: "Carrete", efecto: (n) => ["Ritmo justo", "Más margen en el ritmo", "Mucho margen en el ritmo"][n]!, costos: [200, 600] },
  { id: "cebo", nombre: "Cebo", efecto: (n) => ["Cebo sencillo", "Atrae peces raros", "Atrae muchos peces raros"][n]!, costos: [250, 700] },
  { id: "paciencia", nombre: "Paciencia", efecto: (n) => ["Espera normal", "Pican un poco antes", "Pican bastante antes"][n]!, costos: [150, 450] },
];
const X_ZONA: Record<Zona, number> = { orilla: 0.36, lago: 0.6, fondo: 0.84 };
const CIELO: Record<Fase, [string, string, string]> = {
  amanecer: ["#f7c6a3", "#fbe3d0", "#8fa3c8"],
  dia: ["#a9c4ee", "#e3e7fb", "#5f86b8"],
  atardecer: ["#d98ba3", "#ffc8a8", "#4a4f8f"],
  noche: ["#1b1d4a", "#33378a", "#151845"],
};

type Etapa = "listo" | "cargando" | "esperando" | "pica" | "ritmo" | "captura" | "escapo";
type Resultado = { captura: Captura; puntos: number; perfecta: boolean; nueva: boolean; soltada: boolean; fase: Fase };
type Fin = { puntos: number; escamas: number; record: boolean; logros: string[]; nuevas: string[]; reflexion: string };

function Jornada({
  estado,
  alCapturar,
  alTerminar,
}: {
  estado: EstadoPesca;
  alCapturar: (r: Resultado) => void;
  alTerminar: (capturas: Resultado[]) => void;
}) {
  const menosMovimiento = usarMenosMovimiento();
  const lienzo = useRef<HTMLCanvasElement>(null);
  const envoltura = useRef<HTMLDivElement>(null);
  const [ancho, setAncho] = useState(640);
  const fase0 = useRef(faseInicial(new Date().getHours()));
  const [lanzamiento, setLanzamiento] = useState(0);
  const [etapa, setEtapa] = useState<Etapa>("listo");
  const [zona, setZona] = useState<Zona>("lago");
  const [tension, setTension] = useState(0);
  const [golpes, setGolpes] = useState({ hechos: 0, total: 0, fallos: 0 });
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [mensaje, setMensaje] = useState("Mantén pulsado para cargar el lanzamiento y suelta.");
  const [anuncio, setAnuncio] = useState("");
  const capturas = useRef<Resultado[]>([]);
  const nuevasJornada = useRef(new Set<string>());
  // Estado del momento, en referencias para que el dibujo y los temporizadores lo lean sin esperar a React.
  const r = useRef({ fuerza: 0, inicioCarga: 0, captura: null as Captura | null, fase: "dia" as Fase, inicioGolpe: 0, temporizador: 0, ondas: [] as { x: number; y: number; t: number }[] });
  // El ritmo y la tensión viven en referencias: las funciones que actualizan el estado no deben tener efectos.
  const ritmo = useRef({ hechos: 0, total: 0, fallos: 0, tension: 0 });
  const etapaRef = useRef<Etapa>("listo");
  etapaRef.current = etapa;
  const fase = faseDelLanzamiento(fase0.current, lanzamiento);

  useEffect(() => {
    // Que el lago no ocupe más de la mitad de la ventana: la tarjeta de la captura debe verse debajo.
    const medir = () => setAncho(Math.round(Math.min(760, envoltura.current?.clientWidth ?? 640, (window.innerHeight * 0.5) / 0.56)));
    medir();
    window.addEventListener("resize", medir);
    return () => {
      window.removeEventListener("resize", medir);
      window.clearTimeout(r.current.temporizador);
    };
  }, []);
  const alto = Math.round(ancho * 0.56);

  const siguiente = useCallback(() => {
    const n = lanzamiento + 1;
    if (n >= LANZAMIENTOS_POR_JORNADA) {
      alTerminar(capturas.current);
      return;
    }
    setLanzamiento(n);
    setResultado(null);
    setEtapa("listo");
    setMensaje(faseDelLanzamiento(fase0.current, n) !== fase ? `El lago cambia: ${NOMBRE_FASE[faseDelLanzamiento(fase0.current, n)].toLowerCase()}.` : "Mantén pulsado para cargar el lanzamiento y suelta.");
  }, [lanzamiento, alTerminar, fase]);

  const escapar = useCallback((texto: string) => {
    window.clearTimeout(r.current.temporizador);
    setEtapa("escapo");
    setMensaje(texto);
    setAnuncio(texto);
  }, []);

  // Lanzar: mantener para cargar la fuerza y soltar.
  const empezarCarga = () => {
    if (etapaRef.current !== "listo") return;
    r.current.inicioCarga = performance.now();
    setEtapa("cargando");
    setMensaje("Suelta cuando quieras: más fuerza llega más lejos.");
  };
  const soltarCarga = () => {
    if (etapaRef.current !== "cargando") return;
    const z = zonaPorFuerza(r.current.fuerza, estado.mejoras.cana);
    setZona(z);
    r.current.fase = fase;
    r.current.captura = elegirCaptura(z, fase, estado.mejoras.cebo, Math.random);
    setEtapa("esperando");
    setMensaje(`El corcho cae en ${NOMBRE_ZONA[z]}. ${RESPIRA_MIENTRAS[0]}`);
    setAnuncio(`Lanzaste hacia ${NOMBRE_ZONA[z]}. Espera la picada.`);
    r.current.temporizador = window.setTimeout(() => {
      setEtapa("pica");
      setMensaje("¡Pica! Toca ahora.");
      setAnuncio("¡Pica! Toca ahora.");
      r.current.ondas.push({ x: X_ZONA[z], y: 0, t: performance.now() });
      r.current.temporizador = window.setTimeout(() => escapar("Se fue antes de tiempo. El lago tiene paciencia; tú también."), ventanaDePicada(estado.mejoras.carrete));
    }, esperaDePicada(estado.mejoras.paciencia, Math.random));
  };

  const empezarGolpe = useCallback(() => {
    r.current.inicioGolpe = performance.now();
  }, []);

  const fallar = useCallback(() => {
    const g = ritmo.current;
    g.fallos++;
    g.tension = Math.min(100, g.tension + tensionPorFallo(estado.mejoras.cana));
    setTension(g.tension);
    setGolpes({ hechos: g.hechos, total: g.total, fallos: g.fallos });
    if (g.tension >= 100) return escapar("La línea se soltó y se fue nadando. No pasa nada: el lago sigue aquí.");
    setAnuncio("Fuera de ritmo.");
    empezarGolpe();
  }, [estado.mejoras.cana, escapar, empezarGolpe]);

  const capturar = useCallback(
    (fallos: number) => {
      const c = r.current.captura!;
      const perfecta = fallos === 0;
      const nueva = c.tipo === "pez" && !estado.album[c.especie.id] && !nuevasJornada.current.has(c.especie.id);
      if (c.tipo === "pez") nuevasJornada.current.add(c.especie.id);
      const res: Resultado = { captura: c, puntos: puntosDe(c, perfecta), perfecta, nueva, soltada: false, fase: r.current.fase };
      setResultado(res);
      setEtapa("captura");
      if (c.tipo === "pez") {
        capturas.current.push(res);
        alCapturar(res);
        setAnuncio(`Atrapaste: ${c.especie.nombre}, ${NOMBRE_RAREZA[c.especie.rareza].toLowerCase()}. ${res.puntos} puntos.${nueva ? " Nueva en tu álbum." : ""}`);
      } else setAnuncio(`Pescaste una preocupación: «${c.texto}». ¿La sueltas?`);
    },
    [estado.album, alCapturar],
  );

  // Acción principal durante la picada y el ritmo.
  const accion = useCallback(() => {
    const e = etapaRef.current;
    if (e === "pica") {
      window.clearTimeout(r.current.temporizador);
      const total = golpesDeRitmo(r.current.captura!);
      ritmo.current = { hechos: 0, total, fallos: 0, tension: 0 };
      setGolpes({ hechos: 0, total, fallos: 0 });
      setTension(0);
      setEtapa("ritmo");
      setMensaje("Toca cuando el anillo toque el círculo.");
      empezarGolpe();
      return;
    }
    if (e !== "ritmo") return;
    const dur = duracionGolpe(r.current.captura!);
    const t = (performance.now() - r.current.inicioGolpe) / dur;
    const proporcion = 3 - 2 * t;
    if (acierta(proporcion, estado.mejoras.carrete)) {
      const g = ritmo.current;
      g.hechos++;
      setGolpes({ hechos: g.hechos, total: g.total, fallos: g.fallos });
      if (g.hechos >= g.total) return capturar(g.fallos);
      setAnuncio(`Bien. ${g.hechos} de ${g.total}.`);
      empezarGolpe();
    } else fallar();
  }, [estado.mejoras.carrete, fallar, capturar, empezarGolpe]);

  // El anillo que pasa el círculo sin que se toque cuenta como fallo.
  useEffect(() => {
    if (etapa !== "ritmo") return;
    const id = window.setInterval(() => {
      const dur = duracionGolpe(r.current.captura!);
      const proporcion = 3 - (2 * (performance.now() - r.current.inicioGolpe)) / dur;
      if (proporcion < 1 - 0.18 - 0.06 * estado.mejoras.carrete - 0.02 && etapaRef.current === "ritmo") fallar();
    }, 50);
    return () => window.clearInterval(id);
  }, [etapa, fallar, estado.mejoras.carrete]);

  function soltar() {
    if (!resultado || resultado.captura.tipo !== "preocupacion" || resultado.soltada) return;
    const res = { ...resultado, soltada: true };
    capturas.current.push(res);
    alCapturar(res);
    setResultado(res);
    const frase = FRASES_SOLTAR[Math.floor(Math.random() * FRASES_SOLTAR.length)]!;
    setMensaje(frase);
    setAnuncio(`La soltaste. ${frase}`);
  }

  // Teclado: espacio o Enter mantienen para lanzar y sirven para recoger y seguir el ritmo.
  useEffect(() => {
    const abajo = (ev: KeyboardEvent) => {
      if (ev.key !== " " && ev.key !== "Enter") return;
      if ((ev.target as HTMLElement)?.closest?.("button, a, input, textarea, select") && etapaRef.current !== "cargando") return;
      ev.preventDefault();
      if (ev.repeat) return;
      if (etapaRef.current === "listo") empezarCarga();
      else accion();
    };
    const arriba = (ev: KeyboardEvent) => {
      if ((ev.key === " " || ev.key === "Enter") && etapaRef.current === "cargando") {
        ev.preventDefault();
        soltarCarga();
      }
    };
    window.addEventListener("keydown", abajo);
    window.addEventListener("keyup", arriba);
    return () => {
      window.removeEventListener("keydown", abajo);
      window.removeEventListener("keyup", arriba);
    };
  });

  // Dibujo del lago.
  useEffect(() => {
    const ctx = lienzo.current?.getContext("2d");
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    lienzo.current!.width = ancho * dpr;
    lienzo.current!.height = alto * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    let marco = 0;
    const horizonte = alto * 0.42;
    const peces = Array.from({ length: 5 }, (_, i) => ({ y: horizonte + 30 + i * (alto - horizonte - 50) / 5, v: 0.2 + (i % 3) * 0.12, fase: i * 1.7 }));

    const dibujar = (t: number) => {
      const [c1, c2, agua] = CIELO[fase];
      const cielo = ctx.createLinearGradient(0, 0, 0, horizonte);
      cielo.addColorStop(0, c1);
      cielo.addColorStop(1, c2);
      ctx.fillStyle = cielo;
      ctx.fillRect(0, 0, ancho, horizonte);
      // Sol o luna.
      const astroX = { amanecer: 0.2, dia: 0.5, atardecer: 0.8, noche: 0.7 }[fase] * ancho;
      const astroY = { amanecer: horizonte * 0.75, dia: horizonte * 0.25, atardecer: horizonte * 0.7, noche: horizonte * 0.3 }[fase];
      ctx.fillStyle = fase === "noche" ? "#f4f1de" : "#f2c14e";
      ctx.beginPath();
      ctx.arc(astroX, astroY, alto * 0.06, 0, Math.PI * 2);
      ctx.fill();
      if (fase === "noche")
        for (let i = 0; i < 30; i++) {
          ctx.fillStyle = `rgba(255,255,255,${menosMovimiento ? 0.6 : 0.4 + 0.3 * Math.sin(t / 600 + i)})`;
          ctx.fillRect(((i * 131) % 1000) / 1000 * ancho, ((i * 71) % 1000) / 1000 * horizonte * 0.8, 1.6, 1.6);
        }
      // Colinas.
      ctx.fillStyle = fase === "noche" ? "#22265a" : "#7fb89a";
      ctx.beginPath();
      ctx.moveTo(0, horizonte);
      ctx.quadraticCurveTo(ancho * 0.25, horizonte - alto * 0.12, ancho * 0.5, horizonte - alto * 0.03);
      ctx.quadraticCurveTo(ancho * 0.75, horizonte - alto * 0.14, ancho, horizonte - alto * 0.02);
      ctx.lineTo(ancho, horizonte);
      ctx.fill();
      // Agua.
      const lago = ctx.createLinearGradient(0, horizonte, 0, alto);
      lago.addColorStop(0, agua);
      lago.addColorStop(1, "#23265e");
      ctx.fillStyle = lago;
      ctx.fillRect(0, horizonte, ancho, alto - horizonte);
      ctx.strokeStyle = "rgba(255,255,255,0.18)";
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const y = horizonte + 18 + i * ((alto - horizonte) / 6);
        const desplazamiento = menosMovimiento ? 0 : Math.sin(t / 900 + i) * 12;
        ctx.beginPath();
        for (let x = 0; x <= ancho; x += 20) ctx.lineTo(x, y + Math.sin((x + desplazamiento * 8) / 40 + i) * 2);
        ctx.stroke();
      }
      // Peces que nadan (decorativos).
      if (!menosMovimiento)
        for (const p of peces) {
          const x = ((t / 1000) * p.v * 80 + p.fase * 200) % (ancho + 60) - 30;
          ctx.fillStyle = "rgba(15, 18, 60, 0.28)";
          ctx.beginPath();
          ctx.ellipse(x, p.y, 14, 5, 0, 0, Math.PI * 2);
          ctx.moveTo(x - 14, p.y);
          ctx.lineTo(x - 22, p.y - 5);
          ctx.lineTo(x - 22, p.y + 5);
          ctx.fill();
        }
      // Muelle y caña.
      ctx.fillStyle = "#7a523c";
      ctx.fillRect(0, alto * 0.72, ancho * 0.18, alto * 0.05);
      for (let i = 0; i < 3; i++) ctx.fillRect(ancho * (0.02 + i * 0.06), alto * 0.77, 6, alto * 0.23);
      const punta = { x: ancho * 0.22, y: alto * 0.46 };
      ctx.strokeStyle = "#5c3d2b";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(ancho * 0.12, alto * 0.72);
      ctx.lineTo(punta.x, punta.y);
      ctx.stroke();

      const e = etapaRef.current;
      // Medidor de fuerza mientras se carga.
      if (e === "cargando") {
        const ciclo = ((performance.now() - r.current.inicioCarga) / 1600) % 1;
        r.current.fuerza = ciclo < 0.5 ? ciclo * 2 : 2 - ciclo * 2;
        const x = ancho * 0.25;
        const y = alto * 0.12;
        const w = ancho * 0.5;
        ctx.fillStyle = "rgba(35, 38, 94, 0.75)";
        ctx.fillRect(x - 4, y - 4, w + 8, 22);
        ["#9fe0bd", "#b9c1f2", "#ffc8a8"].forEach((col, i) => {
          ctx.fillStyle = col;
          ctx.fillRect(x + (w * [0, 0.35, 0.7][i]!), y, w * [0.35, 0.35, 0.3][i]!, 14);
        });
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(x + w * r.current.fuerza - 2, y - 6, 4, 26);
        ctx.font = "600 13px Inter, system-ui, sans-serif";
        ctx.fillStyle = "#23265e";
        ctx.fillText("orilla", x + 4, y + 11);
        ctx.fillText("lago", x + w * 0.37, y + 11);
        ctx.fillText(estado.mejoras.cana >= 1 ? "fondo" : "fondo 🔒", x + w * 0.72, y + 11);
      }

      // Línea y corcho.
      if (e === "esperando" || e === "pica" || e === "ritmo") {
        const bx = X_ZONA[zona] * ancho;
        const by = horizonte + (alto - horizonte) * 0.35 + (e === "esperando" && !menosMovimiento ? Math.sin(t / 700) * 4 : 0) + (e === "pica" ? Math.sin(t / 60) * 5 : 0);
        ctx.strokeStyle = "rgba(255,255,255,0.75)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(punta.x, punta.y);
        ctx.quadraticCurveTo((punta.x + bx) / 2, Math.min(punta.y, by) - 30, bx, by);
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(bx, by, 7, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = "#d1495b";
        ctx.beginPath();
        ctx.arc(bx, by, 7, 0, Math.PI);
        ctx.fill();
        for (const o of r.current.ondas) {
          const edad = (t - o.t) / 1200;
          if (edad > 1) continue;
          ctx.strokeStyle = `rgba(255,255,255,${0.6 * (1 - edad)})`;
          ctx.beginPath();
          ctx.ellipse(bx, by + 4, 10 + edad * 40, 3 + edad * 10, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (e === "ritmo") {
          const R = Math.min(alto * 0.12, 46);
          const dur = duracionGolpe(r.current.captura!);
          const proporcion = Math.max(0.2, 3 - (2 * (performance.now() - r.current.inicioGolpe)) / dur);
          ctx.lineWidth = 4;
          ctx.strokeStyle = "rgba(255, 200, 168, 0.95)";
          ctx.beginPath();
          ctx.arc(bx, by, R, 0, Math.PI * 2);
          ctx.stroke();
          ctx.lineWidth = 3;
          ctx.strokeStyle = acierta(proporcion, estado.mejoras.carrete) ? "#9fe0bd" : "#ffffff";
          ctx.beginPath();
          ctx.arc(bx, by, R * proporcion, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      marco = requestAnimationFrame(dibujar);
    };
    marco = requestAnimationFrame(dibujar);
    return () => cancelAnimationFrame(marco);
  }, [ancho, alto, fase, zona, menosMovimiento, estado.mejoras.cana, estado.mejoras.carrete]);

  const c = resultado?.captura;
  const textoBoton = etapa === "listo" ? "Mantén pulsado para lanzar" : etapa === "cargando" ? "Suelta para lanzar" : etapa === "esperando" ? "Esperando la picada…" : etapa === "pica" ? "¡Recoger!" : "Tocar al ritmo";

  return (
    <div className="pesca-jornada pila">
      <div className="pesca__hud">
        <span>
          Lanzamiento <strong>{lanzamiento + 1}</strong>/{LANZAMIENTOS_POR_JORNADA}
        </span>
        <span>{NOMBRE_FASE[fase]}</span>
        <span>
          Puntos <strong>{capturas.current.reduce((t, x) => t + x.puntos, 0).toLocaleString("es-CO")}</strong>
        </span>
        {etapa === "ritmo" && (
          <span>
            Ritmo <strong>{golpes.hechos}</strong>/{golpes.total}
          </span>
        )}
      </div>
      <div ref={envoltura} className="pesca__envoltura">
        <canvas
          ref={lienzo}
          className="pesca__lienzo"
          style={{ width: ancho, height: alto }}
          role="img"
          aria-label={`Lago al ${NOMBRE_FASE[fase].toLowerCase()}. Usa el botón de abajo, o mantén la barra espaciadora, para lanzar y recoger.`}
        />
        {etapa === "ritmo" && (
          <div className="pesca__tension" aria-hidden="true">
            <span style={{ width: `${tension}%` }} />
          </div>
        )}
      </div>
      <p className="pesca__mensaje" aria-hidden="true">
        {mensaje}
      </p>
      <p className="visualmente-oculto" role="status" aria-live="polite">
        {anuncio}
      </p>

      {(etapa === "captura" || etapa === "escapo") && (
        <div className={`pesca__tarjeta ${c?.tipo === "preocupacion" ? "pesca__tarjeta--preocupacion" : ""}`}>
          {etapa === "escapo" ? (
            <p>{mensaje}</p>
          ) : c?.tipo === "pez" ? (
            <>
              <span className="pesca__pez" style={{ background: c.especie.color }} aria-hidden="true" />
              <div>
                <strong className="pesca__nombre">{c.especie.nombre}</strong>{" "}
                <span className={`etiqueta pesca__rareza pesca__rareza--${c.especie.rareza}`}>{NOMBRE_RAREZA[c.especie.rareza]}</span>
                {resultado!.nueva && <span className="etiqueta etiqueta--record">¡Nueva en tu álbum!</span>}
                <p className="ayuda-campo">{c.especie.nota}</p>
                <p>
                  +{resultado!.puntos} puntos{resultado!.perfecta ? " · ritmo perfecto" : ""}
                </p>
              </div>
            </>
          ) : (
            <div className="pila">
              <p>
                Pescaste una preocupación: <strong>«{c!.texto}»</strong>
              </p>
              {resultado!.soltada ? (
                <p className="pesca__soltada">
                  {mensaje} +{resultado!.puntos} puntos
                </p>
              ) : (
                <p className="ayuda-campo">No tienes que cargarla ahora. Reconócela y déjala ir.</p>
              )}
              {!resultado!.soltada && (
                <button type="button" className="boton" onClick={soltar}>
                  Soltarla en el lago
                </button>
              )}
            </div>
          )}
          {(etapa === "escapo" || c?.tipo === "pez" || resultado?.soltada) && (
            <button type="button" className="boton" onClick={siguiente}>
              {lanzamiento + 1 >= LANZAMIENTOS_POR_JORNADA ? "Terminar la jornada" : "Lanzar otra vez"}
            </button>
          )}
        </div>
      )}

      {etapa !== "captura" && etapa !== "escapo" && (
        <button
          type="button"
          className={`boton pesca__accion pesca__accion--${etapa}`}
          disabled={etapa === "esperando"}
          onPointerDown={(ev) => {
            ev.preventDefault();
            if (etapa === "listo") empezarCarga();
            else accion();
          }}
          onPointerUp={() => soltarCarga()}
          onPointerLeave={() => soltarCarga()}
          onKeyDown={(ev) => ev.key === " " && ev.preventDefault()}
          // En el celular, mantener pulsado no debe abrir el menú del navegador.
          onContextMenu={(ev) => ev.preventDefault()}
        >
          {textoBoton}
        </button>
      )}
    </div>
  );
}

export function Pesca() {
  const [estado, setEstado] = useState<EstadoPesca | null>(null);
  const [jugando, setJugando] = useState(false);
  const [jornadaId, setJornadaId] = useState(0);
  const [fin, setFin] = useState<Fin | null>(null);
  const [refrescar, setRefrescar] = useState(0);
  const [mensaje, setMensaje] = useState("");
  const tituloFin = useRef<HTMLHeadingElement>(null);
  const estadoRef = useRef<EstadoPesca | null>(null);
  estadoRef.current = estado;
  const nuevasJornada = useRef<string[]>([]);

  // Si la carga falla no se arranca vacío: guardar pisaría el progreso real.
  const carga = useCargaProgreso<EstadoPesca>("pesca", (p) => setEstado(p.estado ?? INICIAL));
  useEffect(() => {
    if (fin) tituloFin.current?.focus();
  }, [fin]);

  const guardar = useCallback((e: EstadoPesca) => {
    setEstado(e);
    void api("/juegos/pesca/progreso", { metodo: "PUT", cuerpo: { estado: e } }).catch(() => null);
  }, []);

  const conLogros = (e: EstadoPesca, extra: string[] = []): EstadoPesca => {
    const especies = Object.keys(e.album).length;
    const logros = new Set<string>([...e.logros, ...extra]);
    if (especies >= 1) logros.add("primer-pez");
    if (especies >= 10) logros.add("diez-especies");
    if (especies >= 20) logros.add("veinte-especies");
    if (especies >= ESPECIES.length) logros.add("album-completo");
    if (e.preocupacionesSoltadas >= 10) logros.add("soltar-diez");
    if (e.capturasNocturnas >= 5) logros.add("pesca-nocturna");
    return { ...e, logros: [...logros] as EstadoPesca["logros"] };
  };

  // Cada captura se guarda en el momento: salir a mitad de la jornada no hace perder nada (RN-24).
  const capturar = useCallback(
    (x: Resultado) => {
      const e = estadoRef.current!;
      const album = { ...e.album };
      const extra: string[] = [];
      if (x.captura.tipo === "pez") {
        const id = x.captura.especie.id as keyof typeof album;
        if (!album[id]) nuevasJornada.current.push(x.captura.especie.nombre);
        album[id] = (album[id] ?? 0) + 1;
        if (x.captura.especie.rareza === "legendaria") extra.push("primera-legendaria");
      }
      const nuevo = conLogros(
        {
          ...e,
          escamas: Math.min(10_000_000, e.escamas + escamasDe(x.puntos)),
          album,
          preocupacionesSoltadas: e.preocupacionesSoltadas + (x.soltada ? 1 : 0),
          capturasNocturnas: e.capturasNocturnas + (x.captura.tipo === "pez" && x.fase === "noche" ? 1 : 0),
        },
        extra,
      );
      estadoRef.current = nuevo;
      guardar(nuevo);
    },
    [guardar],
  );

  const terminar = useCallback(
    async (capturas: Resultado[]) => {
      const e = estadoRef.current!;
      const inicio = estado!;
      const puntos = capturas.reduce((t, x) => t + x.puntos, 0);
      const perfecta = capturas.length === LANZAMIENTOS_POR_JORNADA && capturas.every((x) => x.perfecta);
      const nuevo = conLogros({ ...e, jornadas: e.jornadas + 1 }, perfecta ? ["jornada-perfecta"] : []);
      guardar(nuevo);
      const base: Fin = {
        puntos,
        escamas: capturas.reduce((t, x) => t + escamasDe(x.puntos), 0),
        record: false,
        logros: nuevo.logros.filter((l) => !inicio.logros.includes(l)),
        nuevas: nuevasJornada.current,
        reflexion: REFLEXIONES_PESCA[Math.floor(Math.random() * REFLEXIONES_PESCA.length)]!,
      };
      setFin(base);
      setJugando(false);
      if (puntos > 0) {
        const r = await api<RespuestaPartida>("/juegos/pesca/partidas", { metodo: "POST", cuerpo: { puntaje: puntos } }).catch(() => null);
        if (r?.nuevoRecord) setFin({ ...base, record: true });
      }
      setRefrescar((x) => x + 1);
    },
    [estado, guardar],
  );

  if (!estado) return <CargaProgreso {...carga} />;
  if (jugando) return <Jornada key={jornadaId} estado={estado} alCapturar={capturar} alTerminar={(r) => void terminar(r)} />;

  const comprar = (id: Mejora) => {
    const m = MEJORAS.find((x) => x.id === id)!;
    const costo = m.costos[estado.mejoras[id]];
    if (costo === undefined || estado.escamas < costo) return;
    guardar({ ...estado, escamas: estado.escamas - costo, mejoras: { ...estado.mejoras, [id]: estado.mejoras[id] + 1 } });
    setMensaje(`Mejoraste: ${m.nombre}.`);
  };
  const empezar = () => {
    setFin(null);
    nuevasJornada.current = [];
    setJornadaId((x) => x + 1);
    setJugando(true);
  };
  const registradas = Object.keys(estado.album).length;

  return (
    <div className="pesca pila">
      {fin && (
        <section className="juego pila luciernaga-fin" aria-labelledby="pesca-fin">
          <h2 id="pesca-fin" ref={tituloFin} tabIndex={-1}>
            Terminó la jornada
          </h2>
          <p className="memoria-resultado__puntaje">
            {fin.puntos.toLocaleString("es-CO")} puntos {fin.record && <span className="etiqueta etiqueta--record">¡Nuevo récord!</span>}
          </p>
          <ul className="memoria-resultado__premios">
            <li>🐚 Ganaste {fin.escamas.toLocaleString("es-CO")} escamas.</li>
            {fin.nuevas.map((n) => (
              <li key={n}>📖 Nueva en tu álbum: {n}</li>
            ))}
            {fin.logros.map((l) => (
              <li key={l}>🏅 Logro: {PESCA_LOGROS.find((x) => x.id === l)!.nombre}</li>
            ))}
          </ul>
          <p className="memoria-resultado__pregunta">{fin.reflexion}</p>
        </section>
      )}

      <section className="juego pila" aria-labelledby="pesca-empezar">
        <div className="luciernaga__cabecera">
          <h2 id="pesca-empezar">Ir al lago</h2>
          <span className="luciernaga__destellos">
            🐚 <strong>{estado.escamas.toLocaleString("es-CO")}</strong> escamas
          </span>
        </div>
        <p className="ayuda-campo">
          Una jornada son {LANZAMIENTOS_POR_JORNADA} lanzamientos. Mantén pulsado el botón (o la barra espaciadora) para cargar y suelta; cuando pique, toca, y luego toca cada vez
          que el anillo llegue al círculo. El lago empieza a la hora del día en que estás y cambia cada 3 lanzamientos.
        </p>
        <div className="acciones">
          <button type="button" className="boton" onClick={empezar}>
            {fin ? "Otra jornada" : "Empezar la jornada"}
          </button>
        </div>
      </section>

      <section className="juego pila" aria-labelledby="pesca-tienda">
        <h2 id="pesca-tienda">Mejoras</h2>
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
                  {m.costos.map((_, i) => (
                    <span key={i} className={i < nivel ? "lleno" : ""} />
                  ))}
                </span>
                <span className="ayuda-campo">{m.efecto(nivel)}</span>
                {costo === undefined ? (
                  <span className="etiqueta">Al máximo</span>
                ) : (
                  <button type="button" className="boton boton--secundario boton--compacto" disabled={estado.escamas < costo} onClick={() => comprar(m.id)}>
                    Mejorar · 🐚 {costo}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
        <div role="status">{mensaje && <p className="aviso">{mensaje}</p>}</div>
      </section>

      <details className="tarjeta pesca__album">
        <summary>
          Álbum del lago ({registradas} de {ESPECIES.length})
        </summary>
        <ul>
          {ESPECIES.map((s) => {
            const n = estado.album[s.id as keyof typeof estado.album];
            return (
              <li key={s.id} className={n ? "pesca__especie" : "pesca__especie pesca__especie--falta"}>
                <span className="pesca__pez" style={{ background: n ? s.color : "#c9cde8" }} aria-hidden="true" />
                <div>
                  <strong>{n ? s.nombre : "???"}</strong>
                  <span className="ayuda-campo">
                    {" "}
                    · {NOMBRE_RAREZA[s.rareza]} · {NOMBRE_ZONA[s.zona]} · {s.fases.length === 4 ? "a toda hora" : s.fases.map((f) => NOMBRE_FASE[f].toLowerCase()).join(", ")}
                  </span>
                  {n ? <p className="ayuda-campo">{s.nota} Atrapado {n} {n === 1 ? "vez" : "veces"}.</p> : null}
                </div>
              </li>
            );
          })}
        </ul>
      </details>

      <RankingJuego juego="pesca" refrescar={refrescar} />

      <details className="tarjeta memoria-mapa__logros">
        <summary>
          Logros ({estado.logros.length} de {PESCA_LOGROS.length})
        </summary>
        <ul>
          {PESCA_LOGROS.map((l) => (
            <li key={l.id} className={estado.logros.includes(l.id) ? "ganado" : ""}>
              <span aria-hidden="true">{estado.logros.includes(l.id) ? "🏅" : "▫️"}</span> <strong>{l.nombre}</strong>: {l.descripcion}
              <span className="visualmente-oculto">{estado.logros.includes(l.id) ? " (conseguido)" : " (pendiente)"}</span>
            </li>
          ))}
        </ul>
        <p className="ayuda-campo">
          {estado.jornadas} jornadas · {estado.preocupacionesSoltadas} preocupaciones soltadas.
        </p>
      </details>
    </div>
  );
}
