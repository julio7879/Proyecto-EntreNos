// Juegos (D-84 a D-87; RF-58 a RF-63): interactivos, con niveles, progreso, recompensas y ranking
// semanal voluntario. Sin castigos por no entrar (RN-24) y con «Necesito ayuda ahora» siempre visible.
import type { ComponentType } from "react";
import { Link, Navigate, useParams } from "react-router";
import { rutaIlustracion, type IdIlustracion } from "../../../servidor/compartido/ilustraciones.ts";
import { MemoriaNiveles } from "../componentes/juegos/MemoriaNiveles.tsx";
import { Luciernaga } from "../componentes/juegos/luciernaga/Luciernaga.tsx";
import { Pesca } from "../componentes/juegos/pesca/Pesca.tsx";
import { Refugio } from "../componentes/juegos/refugio/Refugio.tsx";
import { useSesion } from "../sesion.tsx";
import { HERRAMIENTAS } from "./Calma.tsx";

type Juego = {
  slug: string;
  nombre: string;
  resumen: string;
  idea: string;
  ilustracion: IdIlustracion;
  /** null: llega en una próxima jornada (plan de la fase 2, D-89). */
  Componente: ComponentType | null;
};

const JUEGOS: Juego[] = [
  {
    slug: "memoria",
    nombre: "Memoria amable",
    resumen: "30 niveles de parejas, estrellas, modo zen o contrarreloj y mazos que se desbloquean.",
    idea: "Cada mazo trae palabras que te hablan con cariño.",
    ilustracion: "mariposa",
    Componente: MemoriaNiveles,
  },
  {
    slug: "luciernaga",
    nombre: "Luciérnaga",
    resumen: "20 niveles cada vez más rápidos: crece atrapando luces, esquiva nubes grises y mejora tu luciérnaga.",
    idea: "Atrapa pensamientos amables y esquiva los que te frenan.",
    ilustracion: "cielo-estrellado",
    Componente: Luciernaga,
  },
  {
    slug: "pesca",
    nombre: "Pesca en calma",
    resumen: "Un lago que cambia con la hora, 40 especies para tu álbum y una caña que mejora.",
    idea: "Pesca tus preocupaciones y aprende a soltarlas.",
    ilustracion: "mar-en-calma",
    Componente: Pesca,
  },
  {
    slug: "refugio",
    nombre: "Mi refugio",
    resumen: "Respira, construye y mira crecer un refugio acogedor que sigue avanzando aunque no estés.",
    idea: "El progreso de verdad es gradual.",
    ilustracion: "faro",
    Componente: Refugio,
  },
];

export function Juegos() {
  const { yo, cargando } = useSesion();
  if (cargando) return <p>Cargando…</p>;
  if (!yo) return <Navigate to="/entrar" replace />;
  // D-96: herramientas personales; la cuenta de administración no las usa.
  if (yo.rol === "admin") return <Navigate to="/admin" replace />;
  return (
    <section className="juegos pila">
      <header>
        <h1>Juegos</h1>
        <p className="entradilla">Para despejar la mente un buen rato. Tu progreso se guarda y cada semana hay ranking, si quieres aparecer.</p>
      </header>
      <ul className="juegos__lista">
        {JUEGOS.map((j) => (
          <li key={j.slug} className={`tarjeta-juego ${j.Componente ? "" : "tarjeta-juego--pronto"}`}>
            <img src={rutaIlustracion(j.ilustracion)} alt="" width={320} height={200} />
            <div className="tarjeta-juego__cuerpo">
              <h2>{j.Componente ? <Link to={`/juegos/${j.slug}`}>{j.nombre}</Link> : j.nombre}</h2>
              <p>{j.resumen}</p>
              <p className="tarjeta-juego__idea">{j.idea}</p>
              {!j.Componente && <span className="etiqueta">Muy pronto</span>}
            </div>
          </li>
        ))}
      </ul>
      <p className="ayuda-campo">
        ¿Buscas algo más tranquilo para un mal momento? Prueba las <Link to="/calma">herramientas de calma</Link>.
      </p>
    </section>
  );
}

export function JuegoDetalle() {
  const { slug = "" } = useParams();
  const { yo, cargando } = useSesion();
  if (cargando) return <p>Cargando…</p>;
  if (!yo) return <Navigate to="/entrar" replace />;
  // D-96: herramientas personales; la cuenta de administración no las usa.
  if (yo.rol === "admin") return <Navigate to="/admin" replace />;
  // Las herramientas de calma vivían en /juegos/… antes de D-88.
  if (HERRAMIENTAS.some((h) => h.slug === slug)) return <Navigate to={`/calma/${slug}`} replace />;
  const juego = JUEGOS.find((j) => j.slug === slug && j.Componente);
  if (!juego?.Componente)
    return (
      <section className="lectura">
        <h1>Ese juego todavía no está listo</h1>
        <Link to="/juegos">Ver los juegos</Link>
      </section>
    );
  const { Componente } = juego;
  return (
    <section className="juego-detalle pila">
      <nav className="migas" aria-label="Estás en">
        <Link to="/juegos">Juegos</Link> <span aria-hidden="true">/</span> <span>{juego.nombre}</span>
      </nav>
      <h1>{juego.nombre}</h1>
      <p className="entradilla">{juego.idea}</p>
      <Componente />
    </section>
  );
}
