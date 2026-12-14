// Check-in de ánimo (RF-06, D-11, Etapa 3 §2.2): una pregunta opcional por sesión. Desde la fase 2
// (RF-54, D-82) queda en «Mi diario», que solo ve su dueño.
// «Muy mal» abre el panel de ayuda; «Mal» ofrece la ayuda junto a las sugerencias.
import { useState } from "react";
import { Link } from "react-router";
import type { CategoriaConForos } from "../../../servidor/compartido/esquemas.ts";
import { api } from "../api.ts";
import { Icono } from "./Iconos.tsx";
import { useAbrirAyuda } from "./Plantilla.tsx";

const OPCIONES = [
  { clave: "bien", emoji: "🌿", texto: "Bien", sugiere: ["motivacion", "historias-anonimas"] },
  { clave: "mas_o_menos", emoji: "🌤️", texto: "Más o menos", sugiere: ["historias-anonimas", "motivacion"] },
  { clave: "cansado", emoji: "🌙", texto: "Cansado/a", sugiere: ["depresion", "historias-anonimas"] },
  { clave: "mal", emoji: "🌧️", texto: "Mal", sugiere: ["depresion", "adicciones"] },
  { clave: "muy_mal", emoji: "💙", texto: "Muy mal", sugiere: ["prevencion-suicidio"] },
  { clave: "no_decir", emoji: "🤍", texto: "Prefiero no decir", sugiere: [] },
] as const;

const CLAVE_SESION = "entrenos-checkin";

export function CheckIn({ categorias }: { categorias: CategoriaConForos[] }) {
  const abrirAyuda = useAbrirAyuda();
  const [oculto, setOculto] = useState(() => sessionStorage.getItem(CLAVE_SESION) === "hecho");
  const [eleccion, setEleccion] = useState<(typeof OPCIONES)[number] | null>(null);

  // Se abre la ayuda en el momento de elegir, no en un efecto: así nunca se reabre sola.
  function elegir(o: (typeof OPCIONES)[number]) {
    sessionStorage.setItem(CLAVE_SESION, "hecho");
    setEleccion(o);
    // RF-54: queda en «Mi diario»; el servidor suma la gota del día una sola vez (RN-22).
    void api("/diario/hoy", { metodo: "PUT", cuerpo: { animo: o.clave } }).catch(() => null);
    if (o.clave === "muy_mal") abrirAyuda();
  }

  if (oculto) return null;

  const sugeridas = eleccion ? categorias.filter((c) => eleccion.sugiere.includes(c.slug as never)) : [];

  return (
    <section className="checkin" aria-labelledby="titulo-checkin">
      <div className="checkin__cabecera">
        <div className="checkin__titulo-bloque">
          <span className="checkin__icono" aria-hidden="true">
            <Icono nombre="corazon" tamano={18} />
          </span>
          <div>
            <h2 id="titulo-checkin">¿Cómo llegas hoy?</h2>
            <p className="ayuda-campo">Queda en tu diario, que solo ves tú.</p>
          </div>
        </div>
        <button
          type="button"
          className="boton boton--texto boton--discreto"
          onClick={() => {
            sessionStorage.setItem(CLAVE_SESION, "hecho");
            setOculto(true);
          }}
        >
          Ahora no
        </button>
      </div>
      {!eleccion ? (
        <div className="checkin__opciones" role="group" aria-label="Cómo llegas hoy">
          {OPCIONES.map((o) => (
            <button key={o.clave} type="button" className="reaccion checkin__opcion" onClick={() => elegir(o)}>
              <span aria-hidden="true">{o.emoji}</span>
              <span>{o.texto}</span>
            </button>
          ))}
        </div>
      ) : (
        <div aria-live="polite" className="checkin__resultado">
          {(eleccion.clave === "mal" || eleccion.clave === "muy_mal") && (
            <div className="checkin__ayuda">
              <p>Gracias por decirlo. Si quieres hablar con alguien ahora, estas líneas atienden sin costo.</p>
              <button type="button" className="boton" onClick={abrirAyuda}>
                Ver líneas de ayuda
              </button>
            </div>
          )}
          <p className="ayuda-campo">
            Lo guardamos en <Link to="/diario">tu diario</Link>; ahí puedes añadir una nota.
          </p>
          {sugeridas.length > 0 ? (
            <>
              <p className="checkin__sub">Quizás te acompañen estos espacios:</p>
              <ul className="mini-lista checkin__sugerencias">
                {sugeridas.flatMap((c) =>
                  c.foros.slice(0, 2).map((f) => (
                    <li key={f.id} className={`checkin__sugerencia-item cat--${c.slug}`}>
                      <Link to={`/foro/${f.slug}`}>{f.titulo}</Link>
                      <span className="mini-lista__detalle">{c.nombre}</span>
                    </li>
                  )),
                )}
              </ul>
            </>
          ) : (
            eleccion.clave === "no_decir" && <p>Está bien. Todos los foros están abiertos para ti.</p>
          )}
        </div>
      )}
    </section>
  );
}
