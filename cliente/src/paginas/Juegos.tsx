// Juegos de calma (D-76 a D-78, RF-50): individuales, sin chat ni tiempo real, y solo con sesión.
// El botón «Necesito ayuda ahora» de la plantilla sigue visible en todos ellos.
import type { ComponentType } from "react";
import { Link, Navigate, useParams } from "react-router";
import { rutaIlustracion, type IdIlustracion } from "../../../servidor/compartido/ilustraciones.ts";
import { Anclaje } from "../componentes/juegos/Anclaje.tsx";
import { Memoria } from "../componentes/juegos/Memoria.tsx";
import { Respira } from "../componentes/juegos/Respira.tsx";
import { useSesion } from "../sesion.tsx";

type Juego = { slug: string; nombre: string; resumen: string; minutos: string; ilustracion: IdIlustracion; Componente: ComponentType<{ alCompletar?: () => void }> };

const JUEGOS: Juego[] = [
  { slug: "respira", nombre: "Respira conmigo", resumen: "Sigue la burbuja: crece cuando inhalas y se encoge cuando exhalas.", minutos: "1 a 2 min", ilustracion: "mar-en-calma", Componente: Respira },
  { slug: "5-4-3-2-1", nombre: "5-4-3-2-1", resumen: "Vuelve al presente buscando cosas con tus cinco sentidos.", minutos: "3 min", ilustracion: "sendero", Componente: Anclaje },
  { slug: "memoria", nombre: "Memoria amable", resumen: "Encuentra las parejas de palabras de ánimo, sin prisa ni puntaje.", minutos: "3 a 5 min", ilustracion: "mariposa", Componente: Memoria },
];

export function Juegos() {
  const { yo, cargando } = useSesion();
  if (cargando) return <p>Cargando…</p>;
  if (!yo) return <Navigate to="/entrar" replace />;
  return (
    <section className="juegos pila">
      <header>
        <h1>Juegos para calmarte</h1>
        <p className="entradilla">Pequeños ejercicios para cuando estás ansioso o ansiosa, o simplemente no tienes ganas de escribir. Nadie ve lo que haces aquí.</p>
      </header>
      <ul className="juegos__lista">
        {JUEGOS.map((j) => (
          <li key={j.slug} className="tarjeta-juego">
            <img src={rutaIlustracion(j.ilustracion)} alt="" width={320} height={200} />
            <div className="tarjeta-juego__cuerpo">
              <h2>
                <Link to={`/juegos/${j.slug}`}>{j.nombre}</Link>
              </h2>
              <p>{j.resumen}</p>
              <span className="etiqueta">{j.minutos}</span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function JuegoDetalle() {
  const { slug = "" } = useParams();
  const { yo, cargando } = useSesion();
  if (cargando) return <p>Cargando…</p>;
  if (!yo) return <Navigate to="/entrar" replace />;
  const juego = JUEGOS.find((j) => j.slug === slug);
  if (!juego)
    return (
      <section className="lectura">
        <h1>No encontramos ese juego</h1>
        <Link to="/juegos">Ver todos los juegos</Link>
      </section>
    );
  const { Componente } = juego;
  return (
    <section className="lectura juego-detalle pila">
      <nav className="migas" aria-label="Estás en">
        <Link to="/juegos">Juegos</Link> <span aria-hidden="true">/</span> <span>{juego.nombre}</span>
      </nav>
      <h1>{juego.nombre}</h1>
      <p className="entradilla">{juego.resumen}</p>
      <Componente />
    </section>
  );
}
