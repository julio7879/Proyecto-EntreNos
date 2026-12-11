// Inicio (RF-07): las categorías con sus foros. Las 3 columnas y las novedades llegan en J6 (RF-44, RF-45).
import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router";
import type { CategoriaConForos } from "../../../servidor/compartido/esquemas.ts";
import { api } from "../api.ts";
import { Helecho } from "../componentes/Ilustraciones.tsx";
import { useAbrirAyuda } from "../componentes/Plantilla.tsx";
import { useSesion } from "../sesion.tsx";

const historias = (n: number) => (n === 0 ? "Aún sin historias" : n === 1 ? "1 historia" : `${n} historias`);

export function Inicio() {
  const { yo, cargando } = useSesion();
  const abrirAyuda = useAbrirAyuda();
  const [categorias, setCategorias] = useState<CategoriaConForos[] | null>(null);
  const [fallo, setFallo] = useState(false);

  useEffect(() => {
    if (yo) api<CategoriaConForos[]>("/categorias").then(setCategorias).catch(() => setFallo(true));
  }, [yo]);

  if (cargando) return <p>Cargando…</p>;
  if (!yo) return <Navigate to="/entrar" replace />;

  return (
    <div className="inicio">
      <section className="inicio__principal">
        <h1>Hola, {yo.alias}</h1>
        <p className="portada__entrada">Elige el espacio que se parezca a lo que estás viviendo.</p>
        {yo.estadoPsicologo === "PENDIENTE" && (
          <p className="aviso">Recibimos tu solicitud de psicólogo/a. Cuando el equipo verifique tu tarjeta podrás responder con tu insignia y aparecerás en el directorio.</p>
        )}
        {yo.estadoPsicologo === "RECHAZADO" && <p className="aviso">Tu solicitud de verificación no fue aprobada. Puedes leer los foros, pero no responder como psicólogo/a.</p>}
        {yo.estadoPsicologo === "VERIFICADO" && <p className="aviso">Tu cuenta está verificada: puedes responder con tu insignia, también en historias publicadas con aviso de cuidado.</p>}
        {fallo && <p className="aviso">No pudimos cargar los foros ahora. Inténtalo de nuevo en un momento.</p>}
        {categorias?.map((c) => (
          <section key={c.id} className="categoria" aria-labelledby={`cat-${c.slug}`}>
            <h2 id={`cat-${c.slug}`}>{c.nombre}</h2>
            <p className="categoria__descripcion">{c.descripcion}</p>
            <ul className="foros">
              {c.foros.map((f) => (
                <li key={f.id}>
                  <Link to={`/foro/${f.slug}`} className="foro-enlace">
                    <span className="foro-enlace__titulo">{f.titulo}</span>
                    <span className="foro-enlace__descripcion">{f.descripcion}</span>
                    <span className="foro-enlace__conteo">{historias(f.historias)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </section>
      <aside className="panel-confianza inicio__lateral" aria-labelledby="titulo-recuerda">
        <Helecho className="panel-confianza__helecho" curva />
        <h2 id="titulo-recuerda">Recuerda</h2>
        <p>Nadie sabe quién eres: solo ven tu alias.</p>
        <p>Si en algún momento te sientes mal, la ayuda está a un toque.</p>
        <button type="button" className="boton" onClick={abrirAyuda}>
          Ver líneas de ayuda
        </button>
      </aside>
    </div>
  );
}
