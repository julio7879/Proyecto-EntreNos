// Detalle de una charla (RF-42) con portada editorial y «Me apunto» anónimo (RF-43).
import { useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router";
import type { EventoPublico } from "../../../servidor/compartido/esquemas.ts";
import { api, FalloApi } from "../api.ts";
import { AvatarAlias } from "../componentes/AvatarAlias.tsx";
import { fechaEvento, portadaDeEvento } from "../componentes/Eventos.tsx";
import { Icono } from "../componentes/Iconos.tsx";
import { Reportar } from "../componentes/Historia.tsx";
import { SelectorImagen } from "../componentes/SelectorImagen.tsx";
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
    <article className="lectura evento evento-detalle">
      <nav className="migas" aria-label="Estás en">
        <Link to="/eventos">Charlas y encuentros</Link>
      </nav>

      <div className="evento-detalle__tarjeta">
        <div className="evento-detalle__portada">
          <img src={evento.portadaUrl ?? portadaDeEvento(evento.categoria, evento.titulo)} alt="" aria-hidden="true" className="evento-detalle__imagen" />
          <div className="evento-detalle__etiquetas">
            {evento.categoria && <span className="etiqueta">{evento.categoria}</span>}
            {evento.esEjemplo && <span className="etiqueta">Ejemplo</span>}
          </div>
        </div>

        <div className="evento-detalle__cuerpo">
          {evento.ponente && (
            <div className="evento-detalle__ponente">
              <AvatarAlias nombre={evento.ponente} tamano="md" verificado={evento.ponenteEsPsicologo} />
              <div>
                <strong>{evento.ponente}</strong>
                {evento.ponenteEsPsicologo && <span className="insignia">Psicólogo/a verificado/a</span>}
                <span className="mini-lista__detalle">Con el apoyo de {evento.patrocinador}</span>
              </div>
            </div>
          )}

          <h1>{evento.titulo}</h1>
          {!evento.ponente && <p className="evento__apoyo">Con el apoyo de {evento.patrocinador}</p>}

          <dl className="evento__datos evento-detalle__datos">
            <dt>Cuándo</dt>
            <dd>{fechaEvento(evento.iniciaEn)}</dd>
            <dt>Duración</dt>
            <dd>{evento.duracionMin} minutos</dd>
            {evento.categoria && (
              <>
                <dt>Tema</dt>
                <dd>{evento.categoria}</dd>
              </>
            )}
          </dl>

          <p className="evento__descripcion">{evento.descripcion}</p>

          <div className="en-vivo" role="note">
            <Icono nombre="info" tamano={18} />
            <div>
              <strong>Transmisión en vivo</strong>
              <p>La transmisión en vivo estará disponible en una próxima versión de EntreNos.</p>
            </div>
          </div>

          <div className="evento__apuntarse">
            {yo.rol === "usuario" && (
              <button type="button" className={evento.meApunte ? "boton boton--secundario" : "boton"} aria-pressed={evento.meApunte} disabled={enviando} onClick={alternar}>
                <Icono nombre={evento.meApunte ? "check" : "charlas"} tamano={17} />
                {evento.meApunte ? "Te apuntaste" : "Me apunto"}
              </button>
            )}
            <span className="etiqueta">{evento.apuntados === 1 ? "1 persona se apuntó" : `${evento.apuntados} personas se apuntaron`}</span>
          </div>
          <p className="ayuda-campo">Nadie ve quién se apuntó; solo el total.</p>

          {evento.portadaUrl && !evento.puedoEditarPortada && (
            <Reportar ruta={`/imagenes/${evento.portadaUrl.split("/").pop()}/reportes`} etiqueta="Reportar portada" />
          )}
        </div>
      </div>

      {evento.puedoEditarPortada && (
        <section className="tarjeta" aria-label="Portada de la charla">
          <SelectorImagen
            titulo="Portada de la charla"
            ruta={`/eventos/${evento.id}/portada`}
            urlActual={evento.portadaUrl}
            forma="panoramica"
            explicacion="Se publica de inmediato y cualquiera puede reportarla. Sin portada se usa la ilustración de EntreNos."
            alCambiar={(url) => setEvento({ ...evento, portadaUrl: url })}
          />
        </section>
      )}
    </article>
  );
}
