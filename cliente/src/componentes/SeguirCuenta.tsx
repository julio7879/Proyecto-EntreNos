// D-96: un psicólogo verificado pone en seguimiento, de forma discreta, las historias públicas de una cuenta.
// Todas las historias del mismo alias en pantalla se actualizan juntas.
import { useEffect, useState } from "react";
import { api, FalloApi } from "../api.ts";
import { Icono } from "./Iconos.tsx";

const EVENTO = "entrenos:seguimiento-cuenta";
type Detalle = { alias: string; activo: boolean };

export function SeguirCuenta({ alias, activo: inicial }: { alias: string; activo: boolean }) {
  const [activo, setActivo] = useState(inicial);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const oir = (e: Event) => {
      const d = (e as CustomEvent<Detalle>).detail;
      if (d.alias === alias) setActivo(d.activo);
    };
    window.addEventListener(EVENTO, oir);
    return () => window.removeEventListener(EVENTO, oir);
  }, [alias]);

  async function alternar() {
    setEnviando(true);
    setError("");
    try {
      const r = await api<{ enSeguimiento: boolean }>(`/cuentas/${encodeURIComponent(alias)}/seguimiento`, { metodo: activo ? "DELETE" : "PUT" });
      window.dispatchEvent(new CustomEvent<Detalle>(EVENTO, { detail: { alias, activo: r.enSeguimiento } }));
    } catch (e) {
      setError(e instanceof FalloApi ? e.message : "No pudimos guardar esto ahora.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className="boton-social"
        aria-pressed={activo}
        aria-label={activo ? `${alias} está en tu seguimiento. Quitar del seguimiento` : `Poner a ${alias} en seguimiento`}
        title="Solo tú ves a quién sigues; la cuenta no recibe aviso."
        disabled={enviando}
        onClick={alternar}
      >
        <Icono nombre={activo ? "check" : "seguir"} tamano={18} />
        {activo ? "En seguimiento" : "Seguimiento"}
      </button>
      {error && (
        <span className="mensaje-campo" role="alert">
          {error}
        </span>
      )}
    </>
  );
}
