// 5-4-3-2-1 (D-77, RF-50): anclaje con los sentidos. No se escribe nada: solo se cuenta,
// así que nada sale del navegador ni necesita pasar por el filtro.
import { useEffect, useRef, useState } from "react";

const PASOS = [
  { cantidad: 5, sentido: "ves", ejemplo: "una luz, un color, algo que se mueva" },
  { cantidad: 4, sentido: "puedes tocar", ejemplo: "tu ropa, la silla, el suelo bajo tus pies" },
  { cantidad: 3, sentido: "oyes", ejemplo: "tu respiración, un carro lejos, el viento" },
  { cantidad: 2, sentido: "hueles", ejemplo: "el aire, tu ropa, algo de comer" },
  { cantidad: 1, sentido: "saboreas", ejemplo: "un sorbo de agua o el sabor de tu boca" },
] as const;

export function Anclaje({ alCompletar }: { alCompletar?: () => void }) {
  const [paso, setPaso] = useState(0);
  const [encontradas, setEncontradas] = useState(0);
  const titulo = useRef<HTMLHeadingElement>(null);
  const terminado = paso >= PASOS.length;
  const actual = PASOS[Math.min(paso, PASOS.length - 1)]!;

  // Al cambiar de paso (no al abrir la página), el foco va al título del paso para que el lector lo lea.
  const primeraVez = useRef(true);
  useEffect(() => {
    if (primeraVez.current) {
      primeraVez.current = false;
      return;
    }
    titulo.current?.focus();
  }, [paso]);

  function encontre() {
    const n = encontradas + 1;
    if (n < actual.cantidad) return setEncontradas(n);
    setEncontradas(0);
    setPaso(paso + 1);
    if (paso + 1 === PASOS.length) alCompletar?.();
  }

  if (terminado)
    return (
      <div className="juego anclaje pila">
        <h2 ref={titulo} tabIndex={-1}>
          Estás aquí
        </h2>
        <p>Recorriste tus cinco sentidos. Tómate un momento antes de seguir con tu día.</p>
        <div className="acciones">
          <button type="button" className="boton boton--secundario" onClick={() => setPaso(0)}>
            Volver a empezar
          </button>
        </div>
      </div>
    );

  return (
    <div className="juego anclaje pila">
      <ol className="anclaje__progreso" aria-label={`Paso ${paso + 1} de ${PASOS.length}`}>
        {PASOS.map((p, i) => (
          <li key={p.cantidad} className={i < paso ? "hecho" : i === paso ? "actual" : ""} aria-hidden="true">
            {p.cantidad}
          </li>
        ))}
      </ol>
      <h2 ref={titulo} tabIndex={-1}>
        Busca {actual.cantidad} {actual.cantidad === 1 ? "cosa" : "cosas"} que {actual.sentido}
      </h2>
      <p className="ayuda-campo">Por ejemplo: {actual.ejemplo}. Nómbralas en tu mente, sin prisa.</p>
      <div className="anclaje__puntos" aria-hidden="true">
        {Array.from({ length: actual.cantidad }, (_, i) => (
          <span key={i} className={i < encontradas ? "lleno" : ""} />
        ))}
      </div>
      <p className="visualmente-oculto" role="status" aria-live="polite">
        {encontradas > 0 ? `${encontradas} de ${actual.cantidad}` : ""}
      </p>
      <div className="acciones">
        <button type="button" className="boton" onClick={encontre}>
          Encontré una ({encontradas} de {actual.cantidad})
        </button>
      </div>
    </div>
  );
}
