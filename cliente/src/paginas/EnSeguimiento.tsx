// D-96: cuentas que un psicólogo verificado sigue y sus historias públicas más recientes.
// Solo el propio psicólogo ve esta lista; las cuentas seguidas no reciben aviso.
import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router";
import { HISTORIAS_POR_CUENTA_SEGUIDA, type CuentaEnSeguimiento } from "../../../servidor/compartido/esquemas.ts";
import { api, FalloApi } from "../api.ts";
import { fechaRelativa } from "../componentes/Historia.tsx";
import { SeguirCuenta } from "../componentes/SeguirCuenta.tsx";
import { useSesion } from "../sesion.tsx";

export function EnSeguimiento() {
  const { yo, cargando } = useSesion();
  const [lista, setLista] = useState<CuentaEnSeguimiento[] | null>(null);
  const [error, setError] = useState("");
  const verificado = yo?.rol === "psicologo" && yo.estadoPsicologo === "VERIFICADO";

  useEffect(() => {
    if (!verificado) return;
    api<CuentaEnSeguimiento[]>("/yo/cuentas-en-seguimiento")
      .then(setLista)
      .catch((e) => setError(e instanceof FalloApi ? e.message : "No pudimos cargar la lista ahora."));
  }, [verificado]);

  if (cargando) return <p>Cargando…</p>;
  if (!yo) return <Navigate to="/entrar" replace />;
  if (!verificado) return <Navigate to="/inicio" replace />;

  return (
    <section className="lectura pila">
      <h1>En seguimiento</h1>
      <p className="entradilla">
        Cuentas cuyas historias públicas quieres tener a la vista. Solo tú ves esta lista y las cuentas no reciben aviso. Para añadir una, usa «Seguimiento» en cualquier historia de los
        foros. No se pueden seguir cuentas de menores de edad.
      </p>
      {error && <p className="aviso aviso--advertencia">{error}</p>}
      {lista === null && !error && <p>Cargando…</p>}
      {lista?.length === 0 && <p className="vacio">Todavía no tienes cuentas en seguimiento.</p>}
      {lista && lista.length > 0 && (
        <ul className="lineas">
          {lista.map((c) => (
            <li key={c.alias} className="tarjeta pila">
              <div className="historia__meta">
                <strong>{c.alias}</strong>
                <span className="ayuda-campo">En seguimiento desde {fechaRelativa(c.desde)}</span>
              </div>
              {c.historias.length === 0 ? (
                <p className="vacio">No tiene historias públicas visibles por ahora.</p>
              ) : (
                <>
                  <p className="ayuda-campo">Sus {HISTORIAS_POR_CUENTA_SEGUIDA} historias más recientes como máximo:</p>
                  <ul className="actividad">
                    {c.historias.map((h) => (
                      <li key={h.id} className="actividad__item">
                        <div className="historia__meta">
                          <span>
                            Historia en <Link to={`/foro/${h.foro.slug}`}>{h.foro.titulo}</Link>
                          </span>
                          <time dateTime={h.creadoEn}>{fechaRelativa(h.creadoEn)}</time>
                        </div>
                        {h.sensible && <span className="etiqueta etiqueta--cuidado">Con aviso de cuidado</span>}
                        <p className="actividad__texto">{h.contenido}</p>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              <div className="acciones">
                <SeguirCuenta alias={c.alias} activo />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
