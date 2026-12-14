// Respira conmigo (D-77, RF-50): burbuja que crece al inhalar y se encoge al exhalar.
// Con «reducir movimiento» la burbuja no cambia de tamaño y se guía con la cuenta regresiva.
import { useEffect, useRef, useState } from "react";
import { usarMenosMovimiento } from "./movimiento.ts";

type Fase = { nombre: "Inhala" | "Sostén" | "Exhala"; segundos: number; escala: number };
const RITMOS = {
  suave: { nombre: "Suave (4 · 4)", fases: [{ nombre: "Inhala", segundos: 4, escala: 1 }, { nombre: "Exhala", segundos: 4, escala: 0.55 }] as Fase[] },
  "4-7-8": {
    nombre: "4 · 7 · 8",
    fases: [{ nombre: "Inhala", segundos: 4, escala: 1 }, { nombre: "Sostén", segundos: 7, escala: 1 }, { nombre: "Exhala", segundos: 8, escala: 0.55 }] as Fase[],
  },
} as const;
type Ritmo = keyof typeof RITMOS;
const CICLOS = 4;

export function Respira({ alCompletar }: { alCompletar?: () => void }) {
  const menosMovimiento = usarMenosMovimiento();
  const [ritmo, setRitmo] = useState<Ritmo>("suave");
  const [activo, setActivo] = useState(false);
  const [ciclo, setCiclo] = useState(0);
  const [indice, setIndice] = useState(0);
  const [restante, setRestante] = useState(0);
  const [terminado, setTerminado] = useState(false);
  const reloj = useRef<number | null>(null);
  const fases = RITMOS[ritmo].fases;
  const fase = fases[indice]!;

  useEffect(() => {
    if (!activo) return;
    reloj.current = window.setInterval(() => setRestante((s) => s - 1), 1000);
    return () => {
      if (reloj.current) window.clearInterval(reloj.current);
    };
  }, [activo]);

  useEffect(() => {
    if (!activo || restante > 0) return;
    const siguiente = indice + 1;
    if (siguiente < fases.length) {
      setIndice(siguiente);
      setRestante(fases[siguiente]!.segundos);
      return;
    }
    if (ciclo + 1 < CICLOS) {
      setCiclo(ciclo + 1);
      setIndice(0);
      setRestante(fases[0]!.segundos);
      return;
    }
    setActivo(false);
    setTerminado(true);
    alCompletar?.();
  }, [restante, activo]);

  function empezar() {
    setTerminado(false);
    setCiclo(0);
    setIndice(0);
    setRestante(fases[0]!.segundos);
    setActivo(true);
  }

  const escala = !activo || menosMovimiento ? 0.75 : fase.escala;

  return (
    <div className="juego respira pila">
      <fieldset className="grupo" disabled={activo}>
        <legend>Ritmo</legend>
        {(Object.keys(RITMOS) as Ritmo[]).map((r) => (
          <label key={r} className="opcion opcion--en-linea">
            <input type="radio" name="ritmo" checked={ritmo === r} onChange={() => setRitmo(r)} />
            <span>{RITMOS[r].nombre}</span>
          </label>
        ))}
      </fieldset>

      <div className="respira__escenario" aria-hidden="true">
        <div className="respira__burbuja" style={{ transform: `scale(${escala})`, transitionDuration: `${activo ? fase.segundos : 0.6}s` }}>
          <span>{activo ? fase.nombre : terminado ? "Bien hecho" : "Listo"}</span>
          {activo && <strong>{restante}</strong>}
        </div>
      </div>

      {/* Solo se anuncia el cambio de fase, no cada segundo. */}
      <p className="respira__estado" role="status" aria-live="polite">
        {activo ? `${fase.nombre} durante ${fase.segundos} segundos. Ciclo ${ciclo + 1} de ${CICLOS}.` : terminado ? "Terminaste 4 ciclos. Nota cómo está tu cuerpo ahora." : ""}
      </p>

      <div className="acciones">
        {activo ? (
          <button type="button" className="boton boton--secundario" onClick={() => setActivo(false)}>
            Detener
          </button>
        ) : (
          <button type="button" className="boton" onClick={empezar}>
            {terminado ? "Otra vez" : "Empezar"}
          </button>
        )}
      </div>
      <p className="ayuda-campo">Si te mareas, vuelve a respirar a tu ritmo. No hay forma incorrecta de hacerlo.</p>
    </div>
  );
}
