// Perfil público de un psicólogo verificado (D-64): datos verificados, presentación y charlas.
// Público como el directorio (RF-31); el detalle de cada charla pide sesión (RF-42).
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import type { CharlaResumen, PerfilPsicologo as Perfil } from "../../../servidor/compartido/esquemas.ts";
import { api, FalloApi } from "../api.ts";
import { AvatarAlias } from "../componentes/AvatarAlias.tsx";
import { BotonSeguir } from "../componentes/BotonSeguir.tsx";
import { fechaEvento } from "../componentes/Eventos.tsx";
import { Icono } from "../componentes/Iconos.tsx";
import { Reportar } from "../componentes/Historia.tsx";
import { useSesion } from "../sesion.tsx";

function ListaCharlas({ charlas, conSesion, vacio }: { charlas: CharlaResumen[]; conSesion: boolean; vacio: string }) {
  if (charlas.length === 0) return <p className="vacio">{vacio}</p>;
  return (
    <ul className="charlas">
      {charlas.map((c) => (
        <li key={c.id} className="charla-fila">
          <span className="charlas__fecha">{fechaEvento(c.iniciaEn)}</span>
          {conSesion ? <Link to={`/eventos/${c.id}`}>{c.titulo}</Link> : <strong>{c.titulo}</strong>}
          <span className="ayuda-campo"> · {c.duracionMin} min · con el apoyo de {c.patrocinador}</span>
        </li>
      ))}
    </ul>
  );
}

export function PerfilPsicologo() {
  const { alias = "" } = useParams();
  const { yo } = useSesion();
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [noExiste, setNoExiste] = useState(false);

  useEffect(() => {
    api<Perfil>(`/psicologos/${encodeURIComponent(alias)}`)
      .then(setPerfil)
      .catch((e) => e instanceof FalloApi && e.estado === 404 && setNoExiste(true));
  }, [alias]);

  if (noExiste)
    return (
      <section className="lectura pila">
        <h1>No encontramos a ese psicólogo verificado</h1>
        <Link to="/psicologos">Ver el directorio</Link>
      </section>
    );
  if (!perfil) return <p>Cargando…</p>;

  return (
    <div className="inicio">
      <section className="pila">
        <nav className="migas" aria-label="Estás en">
          <Link to="/psicologos">Psicólogos</Link> <span aria-hidden="true">/</span> <span>{perfil.nombre}</span>
        </nav>

        <header className="perfil-psicologo-hero">
          <div className="tarjeta-psicologo__franja">
            <Icono nombre="checkCirculo" tamano={15} />
            <span>Perfil verificado en el directorio público de EntreNos</span>
          </div>
          <div className="perfil-psicologo-hero__cuerpo">
            <AvatarAlias nombre={perfil.nombre} tamano="xl" verificado fotoUrl={perfil.fotoUrl} />
            <div>
              <div className="perfil-psicologo__cabecera">
                <h1>{perfil.nombre}</h1>
                {perfil.esEjemplo && <span className="etiqueta">Ejemplo</span>}
              </div>
              <p className="perfil-psicologo-hero__esp">{perfil.especialidad}</p>
              <div className="perfil-psicologo-hero__chips">
                <span className="insignia">Psicólogo/a verificado/a</span>
                <span className="etiqueta">
                  <Icono nombre="ubicacion" tamano={13} />
                  {perfil.ciudad}
                </span>
                {perfil.aniosExperiencia !== null && (
                  <span className="etiqueta">
                    {perfil.aniosExperiencia} {perfil.aniosExperiencia === 1 ? "año" : "años"} de experiencia
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="perfil-psicologo-hero__seguir">
            <BotonSeguir
              alias={perfil.alias}
              nombre={perfil.nombre}
              siguiendo={perfil.siguiendo}
              seguidores={perfil.seguidores}
              puedoSeguir={perfil.puedoSeguir}
              conSesion={!!yo}
            />
            {perfil.puedoSeguir && <p className="ayuda-campo">La campana te avisa cuando publique una charla. Nadie ve a quién sigues.</p>}
            {/* D-75: la foto se publica de inmediato y cualquiera con sesión puede reportarla. */}
            {yo && perfil.fotoUrl && yo.alias !== perfil.alias && (
              <Reportar ruta={`/imagenes/${perfil.fotoUrl.split("/").pop()}/reportes`} etiqueta="Reportar foto" />
            )}
          </div>
        </header>

        <section className="tarjeta pila" aria-labelledby="titulo-sobre">
          <h2 id="titulo-sobre">Sobre mí</h2>
          {perfil.presentacion ? (
            <p className="perfil-psicologo__presentacion">{perfil.presentacion}</p>
          ) : (
            <p className="vacio">Todavía no escribió su presentación.</p>
          )}
        </section>

        <section className="tarjeta" aria-labelledby="titulo-profesional">
          <h2 id="titulo-profesional">Información profesional</h2>
          <dl className="evento__datos">
            <dt>Especialidad</dt>
            <dd>{perfil.especialidad}</dd>
            {perfil.aniosExperiencia !== null && (
              <>
                <dt>Experiencia</dt>
                <dd>
                  {perfil.aniosExperiencia} {perfil.aniosExperiencia === 1 ? "año" : "años"}
                </dd>
              </>
            )}
            <dt>Ciudad</dt>
            <dd>{perfil.ciudad}</dd>
            <dt>Tarjeta profesional</dt>
            <dd>{perfil.tarjetaProfesional}</dd>
            <dt>Contacto</dt>
            <dd>{perfil.contacto}</dd>
          </dl>
        </section>

        <section className="pila" aria-labelledby="titulo-proximas">
          <h2 id="titulo-proximas">Próximas charlas</h2>
          <ListaCharlas charlas={perfil.charlasProximas} conSesion={!!yo} vacio="No tiene charlas programadas por ahora." />
        </section>
        <section className="pila" aria-labelledby="titulo-pasadas">
          <h2 id="titulo-pasadas">Charlas que ya dio</h2>
          <ListaCharlas charlas={perfil.charlasPasadas} conSesion={!!yo} vacio="Todavía no ha dado charlas en EntreNos." />
        </section>
        {!yo && (perfil.charlasProximas.length > 0 || perfil.charlasPasadas.length > 0) && (
          <p className="ayuda-campo">
            <Link to="/entrar">Entra con tu alias</Link> para ver el detalle de cada charla y apuntarte.
          </p>
        )}
      </section>
      <aside className="panel-confianza inicio__lateral" aria-labelledby="titulo-antes">
        <h2 id="titulo-antes">Antes de escribirle</h2>
        <p>Los psicólogos nunca te contactarán por EntreNos: aquí no hay mensajes privados.</p>
        <p>Lo que respondan en los foros es orientación general, no una consulta clínica.</p>
      </aside>
    </div>
  );
}
