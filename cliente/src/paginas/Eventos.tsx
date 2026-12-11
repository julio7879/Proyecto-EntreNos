// Calendario de charlas (RF-41) y formulario para publicar o proponer (RF-39, RF-40).
import { useCallback, useEffect, useState } from "react";
import { Navigate } from "react-router";
import type { EventoPublico } from "../../../servidor/compartido/esquemas.ts";
import { api } from "../api.ts";
import { agrupar, FormularioEvento, TarjetaEvento } from "../componentes/Eventos.tsx";
import { useSesion } from "../sesion.tsx";

export function Eventos() {
  const { yo, cargando } = useSesion();
  const [eventos, setEventos] = useState<EventoPublico[] | null>(null);
  const cargar = useCallback(() => {
    api<EventoPublico[]>("/eventos").then(setEventos).catch(() => setEventos([]));
  }, []);
  useEffect(() => {
    if (yo) cargar();
  }, [yo, cargar]);

  if (cargando) return <p>Cargando…</p>;
  if (!yo) return <Navigate to="/entrar" replace />;
  const puedeProponer = yo.rol === "psicologo" && yo.estadoPsicologo === "VERIFICADO";

  return (
    <div className="inicio">
      <section>
        <h1>Charlas y encuentros</h1>
        <p className="portada__entrada">Espacios con profesionales para hablar de temas difíciles, con el apoyo de entidades que quieren que se conversen.</p>
        {eventos?.length === 0 && <p className="vacio">Por ahora no hay charlas programadas.</p>}
        {eventos &&
          agrupar(eventos).map(({ grupo, eventos: lista }) => (
            <section key={grupo} className="grupo-eventos" aria-labelledby={`grupo-${grupo}`}>
              <h2 id={`grupo-${grupo}`}>{grupo}</h2>
              <ul className="lista-eventos">
                {lista.map((e) => (
                  <TarjetaEvento key={e.id} e={e} />
                ))}
              </ul>
            </section>
          ))}
      </section>
      <aside className="inicio__lateral">
        {yo.rol === "admin" && <FormularioEvento modo="publicar" alCrear={cargar} />}
        {puedeProponer && <FormularioEvento modo="proponer" alCrear={cargar} />}
        {!puedeProponer && yo.rol !== "admin" && (
          <div className="panel-confianza">
            <h2>Cómo funcionan</h2>
            <p>Toca una charla para ver los detalles y apuntarte. Nadie sabe quién se apuntó: solo se ve el total.</p>
            <p>Por ahora no hay transmisión en vivo; llegará en una próxima versión.</p>
          </div>
        )}
      </aside>
    </div>
  );
}
