// Ranking semanal de un juego (D-85, RF-59): top 20 voluntario con puntajes y la marca propia siempre visible.
import { useEffect, useState } from "react";
import { Link } from "react-router";
import type { IdJuego, RankingJuego as Ranking } from "../../../../servidor/compartido/juegos.ts";
import { api } from "../../api.ts";

export function RankingJuego({ juego, refrescar }: { juego: IdJuego; refrescar: number }) {
  const [ranking, setRanking] = useState<Ranking | null>(null);
  useEffect(() => {
    api<Ranking>(`/juegos/${juego}/ranking`).then(setRanking).catch(() => null);
  }, [juego, refrescar]);
  if (!ranking) return null;
  return (
    <section className="ranking-juego tarjeta pila" aria-labelledby={`ranking-${juego}`}>
      <h2 id={`ranking-${juego}`}>Ranking de la semana</h2>
      <p className="ranking-juego__marcas">
        <span>
          Tu mejor de la semana: <strong>{ranking.miMejorSemana.toLocaleString("es-CO")}</strong>
        </span>
        <span>
          Tu récord: <strong>{ranking.miMejorMarca.toLocaleString("es-CO")}</strong>
        </span>
      </p>
      {ranking.top.length > 0 ? (
        <ol className="ranking-juego__lista">
          {ranking.top.map((f, i) => (
            <li key={f.alias} className={i < 3 ? `ranking-juego__podio ranking-juego__podio--${i + 1}` : undefined}>
              <span className="ranking-juego__alias">{f.alias}</span>
              <span className="ranking-juego__puntaje">{f.puntaje.toLocaleString("es-CO")}</span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="vacio">Todavía nadie aparece esta semana.</p>
      )}
      <p className="ayuda-campo">
        {ranking.apareceEnRanking ? "Apareces en el ranking." : "No apareces en el ranking."} Lo cambias en <Link to="/cuenta">Mi cuenta</Link>. Se reinicia cada lunes.
      </p>
    </section>
  );
}
