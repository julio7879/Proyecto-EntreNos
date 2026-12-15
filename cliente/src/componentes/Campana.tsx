// Campana de avisos (D-70, D-71): número sin leer, lista al abrirla y se marcan como leídos.
// Se consulta cada minuto y al cambiar de pantalla; sin avisos del navegador ni datos de contacto.
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import type { Notificaciones } from "../../../servidor/compartido/esquemas.ts";
import { api } from "../api.ts";
import { fechaRelativa } from "./Historia.tsx";
import { Icono, type NombreIcono } from "./Iconos.tsx";

const ICONOS: Record<Notificaciones["lista"][number]["tipo"], NombreIcono> = {
  charla_nueva: "charlas",
  recordatorio_charla: "pendiente",
  comentario: "comentar",
  gestos: "check",
  imagen_oculta: "oculto",
  carta_gesto: "corazon",
  carta_respuesta: "comentar",
  carta_oculta: "oculto",
  cartas_pausa: "info",
  carta_futuro: "escribir",
  solicitud_psicologo: "verificado",
  verificacion_psicologo: "verificado",
};

export function Campana() {
  const id = useId();
  const ubicacion = useLocation();
  const [sinLeer, setSinLeer] = useState(0);
  const [abierta, setAbierta] = useState(false);
  const [datos, setDatos] = useState<Notificaciones | null>(null);
  const caja = useRef<HTMLDivElement>(null);
  const boton = useRef<HTMLButtonElement>(null);

  const contar = useCallback(() => {
    api<{ sinLeer: number }>("/notificaciones/sin-leer")
      .then((r) => setSinLeer(r.sinLeer))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    contar();
    const t = setInterval(contar, 60_000);
    return () => clearInterval(t);
  }, [contar]);
  useEffect(() => {
    setAbierta(false);
    contar();
  }, [ubicacion.pathname, contar]);

  // Escape o un clic fuera la cierran.
  useEffect(() => {
    if (!abierta) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAbierta(false);
        boton.current?.focus();
      }
    };
    const clic = (e: MouseEvent) => {
      if (caja.current && !caja.current.contains(e.target as Node)) setAbierta(false);
    };
    document.addEventListener("keydown", tecla);
    document.addEventListener("mousedown", clic);
    return () => {
      document.removeEventListener("keydown", tecla);
      document.removeEventListener("mousedown", clic);
    };
  }, [abierta]);

  async function alternar() {
    if (abierta) return setAbierta(false);
    setAbierta(true);
    const r = await api<Notificaciones>("/notificaciones").catch(() => null);
    setDatos(r);
    if (r && r.sinLeer > 0) {
      // Se marcan como leídos, pero en esta apertura siguen resaltados los nuevos.
      await api("/notificaciones/leidas", { metodo: "POST" }).catch(() => undefined);
      setSinLeer(0);
    }
  }

  return (
    <div className="campana" ref={caja}>
      <button
        ref={boton}
        type="button"
        className="barra-superior__icono campana__boton"
        aria-expanded={abierta}
        aria-controls={`${id}-panel`}
        title="Avisos"
        onClick={alternar}
      >
        <Icono nombre="campana" tamano={19} />
        <span className="visualmente-oculto">Avisos{sinLeer > 0 ? `: ${sinLeer} sin leer` : ""}</span>
        {sinLeer > 0 && (
          <span className="campana__globo" aria-hidden="true">
            {sinLeer > 9 ? "9+" : sinLeer}
          </span>
        )}
      </button>
      {abierta && (
        <div id={`${id}-panel`} className="campana__panel" role="region" aria-label="Avisos">
          <p className="campana__titulo">Avisos</p>
          {datos === null && <p className="campana__vacio">Cargando…</p>}
          {datos?.lista.length === 0 && (
            <p className="campana__vacio">Todavía no tienes avisos. Sigue a un psicólogo para enterarte de sus charlas.</p>
          )}
          {datos && datos.lista.length > 0 && (
            <ul className="campana__lista">
              {datos.lista.map((n) => (
                <li key={n.id}>
                  <Link to={n.enlace} className={n.leida ? "campana__aviso" : "campana__aviso campana__aviso--nuevo"} onClick={() => setAbierta(false)}>
                    <Icono nombre={ICONOS[n.tipo]} tamano={18} />
                    <span>
                      {!n.leida && <span className="visualmente-oculto">Nuevo: </span>}
                      {n.texto}
                      <time dateTime={n.creadoEn} className="campana__fecha">
                        {fechaRelativa(n.creadoEn)}
                      </time>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
