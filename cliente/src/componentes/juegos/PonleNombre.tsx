// Ponle nombre (D-77, RF-50): rueda de emociones en dos niveles. Cada emoción es un botón,
// así la rueda y su lista equivalente para el lector de pantalla son lo mismo.
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";

const RUEDA = [
  { nombre: "Tristeza", color: "#4a4fb0", matices: ["Desánimo", "Soledad", "Nostalgia", "Decepción", "Vacío", "Culpa"] },
  { nombre: "Miedo", color: "#6b4a99", matices: ["Ansiedad", "Preocupación", "Inseguridad", "Nervios", "Agobio", "Pánico"] },
  { nombre: "Enojo", color: "#8c344d", matices: ["Frustración", "Irritación", "Rabia", "Resentimiento", "Impotencia", "Celos"] },
  { nombre: "Cansancio", color: "#3d5478", matices: ["Agotamiento", "Desgano", "Saturación", "Aburrimiento", "Sueño", "Apatía"] },
  { nombre: "Calma", color: "#2f6b52", matices: ["Alivio", "Tranquilidad", "Gratitud", "Aceptación", "Confianza", "Descanso"] },
  { nombre: "Alegría", color: "#8a5a16", matices: ["Ilusión", "Orgullo", "Esperanza", "Entusiasmo", "Cariño", "Diversión"] },
] as const;

type Familia = (typeof RUEDA)[number];

export function PonleNombre({ alCompletar }: { alCompletar?: () => void }) {
  const [familia, setFamilia] = useState<Familia | null>(null);
  const [matiz, setMatiz] = useState<string | null>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const primeraVez = useRef(true);

  useEffect(() => {
    if (primeraVez.current) {
      primeraVez.current = false;
      return;
    }
    titulo.current?.focus();
  }, [familia, matiz]);

  function elegirMatiz(m: string) {
    setMatiz(m);
    alCompletar?.();
  }

  if (familia && matiz)
    return (
      <div className="juego ponle-nombre pila">
        <h2 ref={titulo} tabIndex={-1}>
          Lo que sientes se llama <span style={{ color: familia.color }}>{matiz.toLowerCase()}</span>
        </h2>
        <p>Ponerle nombre a una emoción ya la hace un poco más manejable. No es buena ni mala: es información sobre lo que necesitas.</p>
        <ul className="ponle-nombre__siguiente">
          <li>
            <Link to={`/diario?nota=${encodeURIComponent(`Hoy sentí ${matiz.toLowerCase()}.`)}`}>Anotarlo en mi diario</Link>
          </li>
          <li>
            <Link to="/juegos/respira">Respirar un momento</Link>
          </li>
          <li>
            <Link to="/juegos/frasco">Guardar algo bueno de hoy</Link>
          </li>
          <li>
            <Link to="/inicio">Contarlo en un foro, a tu manera</Link>
          </li>
        </ul>
        <div className="acciones">
          <button
            type="button"
            className="boton boton--secundario"
            onClick={() => {
              setFamilia(null);
              setMatiz(null);
            }}
          >
            Volver a la rueda
          </button>
        </div>
      </div>
    );

  if (familia)
    return (
      <div className="juego ponle-nombre pila">
        <h2 ref={titulo} tabIndex={-1}>
          ¿Qué tipo de {familia.nombre.toLowerCase()}?
        </h2>
        <ul className="ponle-nombre__matices" aria-label={`Matices de ${familia.nombre.toLowerCase()}`}>
          {familia.matices.map((m) => (
            <li key={m}>
              <button type="button" className="ponle-nombre__matiz" style={{ borderColor: familia.color }} onClick={() => elegirMatiz(m)}>
                {m}
              </button>
            </li>
          ))}
        </ul>
        <div className="acciones">
          <button type="button" className="boton boton--texto" onClick={() => setFamilia(null)}>
            Volver a la rueda
          </button>
        </div>
      </div>
    );

  return (
    <div className="juego ponle-nombre pila">
      <h2 ref={titulo} tabIndex={-1}>
        ¿Qué se parece más a lo que sientes ahora?
      </h2>
      <ul className="ponle-nombre__rueda" aria-label="Emociones">
        {RUEDA.map((f, i) => (
          <li key={f.nombre} style={{ "--i": i, "--total": RUEDA.length } as React.CSSProperties}>
            <button type="button" className="ponle-nombre__familia" style={{ background: f.color }} onClick={() => setFamilia(f)}>
              {f.nombre}
            </button>
          </li>
        ))}
      </ul>
      <p className="ayuda-campo">Si sientes varias cosas a la vez, elige la que más pesa ahora. Puedes volver a la rueda cuando quieras.</p>
    </div>
  );
}
