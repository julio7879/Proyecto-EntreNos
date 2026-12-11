// Detalle de una charla (RF-42) con «Me apunto» anónimo (RF-43).
import { useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router";
import type { EventoPublico } from "../../../servidor/compartido/esquemas.ts";
import { api, FalloApi } from "../api.ts";
import { fechaEvento } from "../componentes/Eventos.tsx";
import { useSesion } from "../sesion.tsx";

export function Evento() {
  const { id = "" } = useParams();
  const { yo, cargando } = useSesion();
  const [evento, setEvento] = useState<EventoPublico | null>(null);
  const [noExiste, setNoExiste] = useState(false);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (yo)
      api<EventoPublico>(`/eventos/${encodeURIComponent(id)}`)
        .then(setEvento)
        .catch((e) => e instanceof FalloApi && e.estado === 404 && setNoExiste(true));
  }, [yo, id]);

  if (cargando) return <p>Cargando…</p>;
  if (!yo) return <Navigate to="/entrar" replace />;
  if (noExiste)
    return (
      <section className="lectura">
        <h1>No encontramos esa charla</h1>
        <Link to="/eventos">Ver todas las charlas</Link>
      </section>
    );
  if (!evento) return <p>Cargando…</p>;

  async function alternar() {
    if (!evento) return;
    setEnviando(true);
    const r = await api<{ apuntados: number; meApunte: boolean }>(`/eventos/${evento.id}/inscripcion`, {
      metodo: evento.meApunte ? "DELETE" : "PUT",
    }).catch(() => null);
    if (r) setEvento({ ...evento, ...r });
    setEnviando(false);
  }

  return (
    <article className="lectura evento">
      <nav className="migas" aria-label="Estás en">
        <Link to="/eventos">Charlas y encuentros</Link>
      </nav>
      {evento.esEjemplo && <span className="etiqueta">Ejemplo</span>}
      <h1>{evento.titulo}</h1>
      <p className="evento__apoyo">Con el apoyo de {evento.patrocinador}</p>
      <dl className="evento__datos">
        <dt>Cuándo</dt>
        <dd>{fechaEvento(evento.iniciaEn)}</dd>
        <dt>Duración</dt>
        <dd>{evento.duracionMin} minutos</dd>
        {evento.ponente && (
          <>
            <dt>Con</dt>
            <dd>
              {evento.ponente} {evento.ponenteEsPsicologo && <span className="insignia">Psicólogo/a verificado/a</span>}
            </dd>
          </>
        )}
        {evento.categoria && (
          <>
            <dt>Tema</dt>
            <dd>{evento.categoria}</dd>
          </>
        )}
      </dl>
      <p className="evento__descripcion">{evento.descripcion}</p>
      <div className="en-vivo" role="note">
        <strong>Transmisión en vivo</strong>
        <p>La transmisión en vivo estará disponible en una próxima versión de EntreNos.</p>
      </div>
      <div className="evento__apuntarse">
        {yo.rol === "usuario" && (
          <button type="button" className={evento.meApunte ? "boton boton--secundario" : "boton"} aria-pressed={evento.meApunte} disabled={enviando} onClick={alternar}>
            {evento.meApunte ? "Te apuntaste" : "Me apunto"}
          </button>
        )}
        <span>{evento.apuntados === 1 ? "1 persona se apuntó" : `${evento.apuntados} personas se apuntaron`}</span>
      </div>
      <p className="ayuda-campo">Nadie ve quién se apuntó; solo el total.</p>
    </article>
  );
}
