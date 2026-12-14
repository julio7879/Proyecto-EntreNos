// Frasco de gratitud (D-77, RF-51): hasta tres cosas buenas al día, solo para ti.
// El texto pasa por el filtro: si hay señales de crisis, primero se abre la ayuda (D-07).
import { useEffect, useId, useState } from "react";
import { GRATITUD_MAX, type FrascoDelDia, type RespuestaFrasco } from "../../../../servidor/compartido/esquemas.ts";
import { api, FalloApi } from "../../api.ts";
import { fechaRelativa } from "../Historia.tsx";
import { useAbrirAyuda } from "../Plantilla.tsx";

export function Frasco() {
  const id = useId();
  const abrirAyuda = useAbrirAyuda();
  const [frasco, setFrasco] = useState<FrascoDelDia | null>(null);
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [mensaje, setMensaje] = useState("");

  const cargar = () => api<FrascoDelDia>("/frasco").then(setFrasco).catch(() => setFrasco({ hoy: [], anteriores: [], quedanHoy: 0 }));
  useEffect(() => {
    void cargar();
  }, []);

  async function guardar() {
    setEnviando(true);
    setMensaje("");
    try {
      const r = await api<RespuestaFrasco>("/frasco", { metodo: "POST", cuerpo: { texto } });
      setTexto("");
      if (r.estado === "crisis") {
        abrirAyuda();
        setMensaje("Guardamos tu nota solo para ti. Parece que hoy cargas algo difícil, y no tienes que llevarlo en soledad.");
      } else setMensaje(r.quedanHoy === 0 ? "Tu frasco de hoy está lleno. Gracias por mirarte con cariño." : "Guardado en tu frasco.");
      await cargar();
    } catch (e) {
      setMensaje(e instanceof FalloApi ? e.message : "No pudimos guardar esto ahora.");
    } finally {
      setEnviando(false);
    }
  }

  async function quitar(gid: string) {
    await api(`/frasco/${gid}`, { metodo: "DELETE" }).catch(() => null);
    await cargar();
  }

  if (!frasco) return <p>Cargando…</p>;
  const largo = texto.trim().length;

  return (
    <div className="juego frasco pila">
      <div className="frasco__dibujo" aria-hidden="true">
        <div className="frasco__vidrio">
          {frasco.hoy.map((g, i) => (
            <span key={g.id} className={`frasco__nota frasco__nota--${i}`} />
          ))}
        </div>
      </div>
      <p className="ayuda-campo">Solo tú ves lo que guardas aquí. Hoy te {frasco.quedanHoy === 1 ? "queda 1 espacio" : `quedan ${frasco.quedanHoy} espacios`}.</p>

      {frasco.quedanHoy > 0 && (
        <div className="campo">
          <label htmlFor={`${id}-texto`}>Algo bueno de hoy, por pequeño que sea</label>
          <textarea id={`${id}-texto`} rows={3} maxLength={GRATITUD_MAX} value={texto} onChange={(e) => setTexto(e.target.value)} aria-describedby={`${id}-cuenta`} />
          <span id={`${id}-cuenta`} className="ayuda-campo">
            {largo} / {GRATITUD_MAX}
          </span>
          <div className="acciones">
            <button type="button" className="boton" disabled={largo < 3 || enviando} onClick={() => void guardar()}>
              {enviando ? "Guardando…" : "Guardar en mi frasco"}
            </button>
          </div>
        </div>
      )}

      <div role="status">{mensaje && <p className="aviso">{mensaje}</p>}</div>

      {frasco.hoy.length > 0 && (
        <section aria-labelledby={`${id}-hoy`} className="pila">
          <h2 id={`${id}-hoy`}>Hoy</h2>
          <ul className="frasco__lista">
            {frasco.hoy.map((g) => (
              <li key={g.id}>
                <span>{g.contenido}</span>
                <button type="button" className="boton boton--texto boton--compacto" onClick={() => void quitar(g.id)} aria-label={`Quitar «${g.contenido}»`}>
                  Quitar
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {frasco.anteriores.length > 0 && (
        <details className="frasco__anteriores">
          <summary>Lo que guardaste otros días ({frasco.anteriores.length})</summary>
          <ul className="frasco__lista">
            {frasco.anteriores.map((g) => (
              <li key={g.id}>
                <span>{g.contenido}</span>
                <time dateTime={g.creadoEn} className="ayuda-campo">
                  {fechaRelativa(g.creadoEn)}
                </time>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
