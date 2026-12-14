// Memoria amable (D-77, RF-50): 8 parejas de palabras de ánimo. Cada carta es un botón,
// así se juega con Tab y Enter; el resultado de cada intento se anuncia.
import { useMemo, useState } from "react";

const PALABRAS = ["Calma", "Respira", "Paso a paso", "Estás aquí", "Mereces descanso", "Un día a la vez", "Valiente", "Aquí hay compañía"];

type Carta = { id: number; palabra: string };
const barajar = (): Carta[] => {
  const cartas = [...PALABRAS, ...PALABRAS].map((palabra, id) => ({ id, palabra }));
  for (let i = cartas.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cartas[i], cartas[j]] = [cartas[j]!, cartas[i]!];
  }
  return cartas;
};

export function Memoria({ alCompletar }: { alCompletar?: () => void }) {
  const [partida, setPartida] = useState(0);
  const cartas = useMemo(barajar, [partida]);
  const [abiertas, setAbiertas] = useState<number[]>([]);
  const [resueltas, setResueltas] = useState<Set<string>>(new Set());
  const [intentos, setIntentos] = useState(0);
  const [anuncio, setAnuncio] = useState("");
  const ganada = resueltas.size === PALABRAS.length;

  function tocar(i: number) {
    const carta = cartas[i]!;
    if (abiertas.length === 2 || abiertas.includes(i) || resueltas.has(carta.palabra)) return;
    if (abiertas.length === 0) {
      setAbiertas([i]);
      setAnuncio(carta.palabra);
      return;
    }
    const otra = cartas[abiertas[0]!]!;
    setAbiertas([abiertas[0]!, i]);
    setIntentos((n) => n + 1);
    if (otra.palabra === carta.palabra) {
      const nuevas = new Set(resueltas).add(carta.palabra);
      setResueltas(nuevas);
      setAbiertas([]);
      if (nuevas.size === PALABRAS.length) {
        setAnuncio(`Pareja: ${carta.palabra}. Encontraste todas las parejas.`);
        alCompletar?.();
      } else setAnuncio(`Pareja: ${carta.palabra}.`);
      return;
    }
    setAnuncio(`${carta.palabra}. No son pareja; se darán vuelta en un momento.`);
    window.setTimeout(() => setAbiertas([]), 1100);
  }

  function otraPartida() {
    setPartida((p) => p + 1);
    setAbiertas([]);
    setResueltas(new Set());
    setIntentos(0);
    setAnuncio("");
  }

  return (
    <div className="juego memoria pila">
      <p className="ayuda-campo">
        Parejas: {resueltas.size} de {PALABRAS.length} · Intentos: {intentos}. No hay prisa ni puntaje.
      </p>
      <ul className="memoria__tablero" aria-label="Cartas">
        {cartas.map((c, i) => {
          const vista = abiertas.includes(i) || resueltas.has(c.palabra);
          return (
            <li key={`${partida}-${c.id}`}>
              <button
                type="button"
                className={`memoria__carta ${vista ? "memoria__carta--vista" : ""} ${resueltas.has(c.palabra) ? "memoria__carta--resuelta" : ""}`}
                aria-label={vista ? `Carta ${i + 1}: ${c.palabra}${resueltas.has(c.palabra) ? ", pareja encontrada" : ""}` : `Carta ${i + 1}, boca abajo`}
                aria-disabled={resueltas.has(c.palabra) || undefined}
                onClick={() => tocar(i)}
              >
                <span aria-hidden="true">{vista ? c.palabra : "✦"}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="visualmente-oculto" role="status" aria-live="polite">
        {anuncio}
      </p>
      {ganada && (
        <div className="aviso aviso--exito" role="note">
          <strong>Lo lograste.</strong> Quédate con la palabra que más necesitabas hoy.
        </div>
      )}
      <div className="acciones">
        <button type="button" className="boton boton--secundario" onClick={otraPartida}>
          {ganada ? "Jugar otra vez" : "Barajar de nuevo"}
        </button>
      </div>
    </div>
  );
}
