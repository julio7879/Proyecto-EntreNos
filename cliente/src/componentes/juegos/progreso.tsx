// Carga del progreso de un juego (D-86). Si la carga falla, el juego NO arranca vacío: guardar un estado
// vacío pisaría el progreso real en el servidor. Se muestra un aviso con «Intentar de nuevo».
import { useEffect, useRef, useState } from "react";
import type { IdJuego, ProgresoJuego } from "../../../../servidor/compartido/juegos.ts";
import { api } from "../../api.ts";

export function useCargaProgreso<E>(juego: IdJuego, alCargar: (p: ProgresoJuego<E>) => void) {
  const [fallo, setFallo] = useState(false);
  const [intento, setIntento] = useState(0);
  const alCargarRef = useRef(alCargar);
  alCargarRef.current = alCargar;

  useEffect(() => {
    let vigente = true;
    setFallo(false);
    api<ProgresoJuego<E>>(`/juegos/${juego}/progreso`)
      .then((p) => {
        if (vigente) alCargarRef.current(p);
      })
      .catch(() => {
        if (vigente) setFallo(true);
      });
    return () => {
      vigente = false;
    };
  }, [juego, intento]);

  return { fallo, reintentar: () => setIntento((x) => x + 1) };
}

export function CargaProgreso({ fallo, reintentar }: { fallo: boolean; reintentar: () => void }) {
  if (!fallo) return <p>Cargando…</p>;
  return (
    <div className="aviso" role="alert">
      <p>No pudimos traer tu progreso. Para no borrarlo, el juego no empieza de cero: inténtalo de nuevo en un momento.</p>
      <button type="button" className="boton" onClick={reintentar}>
        Intentar de nuevo
      </button>
    </div>
  );
}
