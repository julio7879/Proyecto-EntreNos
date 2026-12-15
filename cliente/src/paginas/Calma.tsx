// Herramientas de calma (D-88, RF-64): ejercicios para un mal momento, separados de «Juegos».
// Individuales, sin chat ni tiempo real y solo con sesión; «Necesito ayuda ahora» sigue visible.
import { useState, type ComponentType } from "react";
import { Link, Navigate, useParams } from "react-router";
import type { RespuestaGota } from "../../../servidor/compartido/esquemas.ts";
import { rutaIlustracion, type IdIlustracion } from "../../../servidor/compartido/ilustraciones.ts";
import { api } from "../api.ts";
import { Anclaje } from "../componentes/juegos/Anclaje.tsx";
import { Frasco } from "../componentes/juegos/Frasco.tsx";
import { Jardin } from "../componentes/juegos/Jardin.tsx";
import { PonleNombre } from "../componentes/juegos/PonleNombre.tsx";
import { Respira } from "../componentes/juegos/Respira.tsx";
import { useSesion } from "../sesion.tsx";

/** `gota`: el juego suma una gota al jardín al terminarlo (una vez al día, RN-22). */
type Herramienta = {
  slug: string;
  nombre: string;
  resumen: string;
  minutos: string;
  ilustracion: IdIlustracion;
  gota: boolean;
  Componente: ComponentType<{ alCompletar?: () => void }>;
};

export const HERRAMIENTAS: Herramienta[] = [
  { slug: "respira", nombre: "Respira conmigo", resumen: "Sigue la burbuja: crece cuando inhalas y se encoge cuando exhalas.", minutos: "1 a 2 min", ilustracion: "mar-en-calma", gota: true, Componente: Respira },
  { slug: "5-4-3-2-1", nombre: "5-4-3-2-1", resumen: "Vuelve al presente buscando cosas con tus cinco sentidos.", minutos: "3 min", ilustracion: "sendero", gota: true, Componente: Anclaje },
  { slug: "ponle-nombre", nombre: "Ponle nombre", resumen: "Una rueda de emociones para decir con precisión cómo te sientes.", minutos: "1 min", ilustracion: "luna-nubes", gota: true, Componente: PonleNombre },
  { slug: "frasco", nombre: "Frasco de gratitud", resumen: "Guarda hasta tres cosas buenas de hoy. Solo tú las ves.", minutos: "2 min", ilustracion: "vela", gota: false, Componente: Frasco },
  { slug: "jardin", nombre: "El jardín de EntreNos", resumen: "Un jardín común que crece cada vez que alguien cuida a otra persona o a sí mismo.", minutos: "Cada mes", ilustracion: "loto", gota: false, Componente: Jardin },
];

export function Calma() {
  const { yo, cargando } = useSesion();
  if (cargando) return <p>Cargando…</p>;
  if (!yo) return <Navigate to="/entrar" replace />;
  // D-96: herramientas personales; la cuenta de administración no las usa.
  if (yo.rol === "admin") return <Navigate to="/admin" replace />;
  return (
    <section className="juegos pila">
      <header>
        <h1>Herramientas de calma</h1>
        <p className="entradilla">Pequeños ejercicios para cuando estás ansioso o ansiosa, o simplemente no tienes ganas de escribir. Nadie ve lo que haces aquí.</p>
      </header>
      <ul className="juegos__lista">
        {HERRAMIENTAS.map((j) => (
          <li key={j.slug} className="tarjeta-juego">
            <img src={rutaIlustracion(j.ilustracion)} alt="" width={320} height={200} />
            <div className="tarjeta-juego__cuerpo">
              <h2>
                <Link to={`/calma/${j.slug}`}>{j.nombre}</Link>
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

export function HerramientaDetalle() {
  const { slug = "" } = useParams();
  const { yo, cargando } = useSesion();
  if (cargando) return <p>Cargando…</p>;
  if (!yo) return <Navigate to="/entrar" replace />;
  // D-96: herramientas personales; la cuenta de administración no las usa.
  if (yo.rol === "admin") return <Navigate to="/admin" replace />;
  const juego = HERRAMIENTAS.find((j) => j.slug === slug);
  if (!juego)
    return (
      <section className="lectura">
        <h1>No encontramos esa herramienta</h1>
        <Link to="/calma">Ver todas las herramientas</Link>
      </section>
    );
  const { Componente } = juego;
  return (<DetalleJuego juego={juego} Componente={Componente} />);
}

function DetalleJuego({ juego, Componente }: { juego: Herramienta; Componente: Herramienta["Componente"] }) {
  const [gota, setGota] = useState("");
  async function completar() {
    if (!juego.gota) return;
    const r = await api<RespuestaGota>("/jardin/gotas", { metodo: "POST", cuerpo: { origen: "ejercicio", juego: juego.slug } }).catch(() => null);
    if (r?.sumada) setGota("💧 Regaste una gota del jardín de EntreNos.");
  }
  return (
    <section className="lectura juego-detalle pila">
      <nav className="migas" aria-label="Estás en">
        <Link to="/calma">Herramientas de calma</Link> <span aria-hidden="true">/</span> <span>{juego.nombre}</span>
      </nav>
      <h1>{juego.nombre}</h1>
      <p className="entradilla">{juego.resumen}</p>
      <Componente alCompletar={() => void completar()} />
      <p role="status" className="ayuda-campo juego-detalle__gota">
        {gota && (
          <>
            {gota} <Link to="/calma/jardin">Ver el jardín</Link>
          </>
        )}
      </p>
    </section>
  );
}
