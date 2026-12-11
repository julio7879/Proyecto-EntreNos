// Directorio de psicólogos verificados (RF-31, RN-11, RN-12). Público, sin sesión.
import { useEffect, useId, useState } from "react";
import { Link } from "react-router";
import type { PsicologoPublico } from "../../../servidor/compartido/esquemas.ts";
import { api } from "../api.ts";
import { Helecho } from "../componentes/Ilustraciones.tsx";

export function Directorio() {
  const id = useId();
  const [ciudad, setCiudad] = useState("");
  const [lista, setLista] = useState<PsicologoPublico[] | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      api<PsicologoPublico[]>(`/psicologos${ciudad.trim() ? `?ciudad=${encodeURIComponent(ciudad.trim())}` : ""}`)
        .then(setLista)
        .catch(() => setLista([]));
    }, 250);
    return () => clearTimeout(t);
  }, [ciudad]);

  return (
    <div className="inicio">
      <section>
        <h1>Psicólogos verificados</h1>
        <p className="portada__entrada">Profesionales cuya tarjeta revisó el equipo de EntreNos. Si quieres hablar con alguno, tú decides si usar su contacto.</p>
        <div className="campo campo--filtro">
          <label htmlFor={id}>Filtrar por ciudad</label>
          <input id={id} type="text" placeholder="Por ejemplo, Cúcuta" value={ciudad} onChange={(e) => setCiudad(e.target.value)} />
        </div>
        <ul className="directorio" aria-live="polite">
          {lista?.length === 0 && <li className="vacio">No encontramos psicólogos verificados{ciudad.trim() ? ` en «${ciudad.trim()}»` : ""}.</li>}
          {lista?.map((p) => (
            <li key={p.alias} className="tarjeta-psicologo">
              <div className="tarjeta-psicologo__cabecera">
                <h2>{p.nombre}</h2>
                {p.esEjemplo && <span className="etiqueta">Ejemplo</span>}
              </div>
              <span className="insignia">Psicólogo/a verificado/a</span>
              <dl>
                <dt>Especialidad</dt>
                <dd>{p.especialidad}</dd>
                <dt>Ciudad</dt>
                <dd>{p.ciudad}</dd>
                <dt>Tarjeta profesional</dt>
                <dd>{p.tarjetaProfesional}</dd>
                <dt>Contacto</dt>
                <dd>{p.contacto}</dd>
              </dl>
            </li>
          ))}
        </ul>
      </section>
      <aside className="panel-confianza inicio__lateral" aria-labelledby="titulo-directorio">
        <Helecho className="panel-confianza__helecho" curva />
        <h2 id="titulo-directorio">Antes de escribirles</h2>
        <p>Los psicólogos nunca te contactarán por EntreNos: aquí no hay mensajes privados.</p>
        <p>Lo que respondan en los foros es orientación general, no una consulta clínica.</p>
        <p>
          ¿Eres psicólogo/a? <Link to="/psicologos/solicitud">Solicita tu verificación</Link>.
        </p>
      </aside>
    </div>
  );
}
