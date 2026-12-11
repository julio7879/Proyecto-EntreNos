// Administración (RF-27): asignar y revocar moderadores por foro. En J5 se suman solicitudes y auditoría.
import { useEffect, useState } from "react";
import { Navigate } from "react-router";
import type { ForoConModeradores } from "../../../servidor/compartido/esquemas.ts";
import { api, FalloApi } from "../api.ts";
import { useSesion } from "../sesion.tsx";

function FilaForo({ foro, alCambiar }: { foro: ForoConModeradores; alCambiar: () => void }) {
  const [alias, setAlias] = useState("");
  const [mensaje, setMensaje] = useState("");

  async function cambiar(metodo: "PUT" | "DELETE", a: string) {
    setMensaje("");
    try {
      await api(`/admin/foros/${foro.id}/moderadores/${encodeURIComponent(a)}`, { metodo });
      setAlias("");
      alCambiar();
    } catch (e) {
      setMensaje(e instanceof FalloApi ? e.message : "No pudimos completar esto ahora.");
    }
  }

  return (
    <tr>
      <th scope="row">
        {foro.titulo}
        <span className="ayuda-campo"> · {foro.categoria}</span>
      </th>
      <td>
        {foro.moderadores.length === 0 && <span className="ayuda-campo">Sin moderadores</span>}
        <ul className="lista-moderadores">
          {foro.moderadores.map((m) => (
            <li key={m}>
              {m}{" "}
              <button type="button" className="boton boton--texto" onClick={() => cambiar("DELETE", m)} aria-label={`Revocar a ${m} en ${foro.titulo}`}>
                Revocar
              </button>
            </li>
          ))}
        </ul>
      </td>
      <td>
        <div className="acciones">
          <label className="visualmente-oculto" htmlFor={`alias-${foro.id}`}>
            Alias para moderar {foro.titulo}
          </label>
          <input id={`alias-${foro.id}`} type="text" className="campo-corto" placeholder="Alias" value={alias} onChange={(e) => setAlias(e.target.value)} />
          <button type="button" className="boton boton--secundario" disabled={!alias.trim()} onClick={() => cambiar("PUT", alias.trim())}>
            Asignar
          </button>
        </div>
        {mensaje && <p className="ayuda-campo" role="alert">{mensaje}</p>}
      </td>
    </tr>
  );
}

export function Admin() {
  const { yo, cargando } = useSesion();
  const [foros, setForos] = useState<ForoConModeradores[] | null>(null);
  const cargar = () => api<ForoConModeradores[]>("/admin/foros").then(setForos).catch(() => setForos([]));

  useEffect(() => {
    if (yo?.rol === "admin") void cargar();
  }, [yo]);

  if (cargando) return <p>Cargando…</p>;
  if (!yo || yo.rol !== "admin") return <Navigate to="/inicio" replace />;

  return (
    <section>
      <h1>Administración</h1>
      <h2>Moderadores por foro</h2>
      <p className="portada__entrada">Cada moderador solo actúa en los foros que se le asignan (RN-13).</p>
      <div className="tabla-envoltura">
        <table className="tabla">
          <thead>
            <tr>
              <th scope="col">Foro</th>
              <th scope="col">Moderadores</th>
              <th scope="col">Asignar</th>
            </tr>
          </thead>
          <tbody>
            {foros?.map((f) => (
              <FilaForo key={f.id} foro={f} alCambiar={cargar} />
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
