// Piezas compartidas de eventos (Adenda A): agrupación por fecha, tarjeta editorial con portada y formulario.
import { useEffect, useId, useState, type FormEvent } from "react";
import { Link } from "react-router";
import type { CategoriaConForos, EventoPublico } from "../../../servidor/compartido/esquemas.ts";
import { api, FalloApi } from "../api.ts";
import { AvatarAlias } from "./AvatarAlias.tsx";
import { Icono } from "./Iconos.tsx";

export type Grupo = "Hoy" | "Mañana" | "Próximos 7 días" | "Más adelante";
export const GRUPOS: Grupo[] = ["Hoy", "Mañana", "Próximos 7 días", "Más adelante"];

const inicioDelDia = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

export function grupoDe(iso: string, ahora = new Date()): Grupo {
  const dias = Math.round((inicioDelDia(new Date(iso)) - inicioDelDia(ahora)) / 86400_000);
  if (dias <= 0) return "Hoy";
  if (dias === 1) return "Mañana";
  if (dias <= 7) return "Próximos 7 días";
  return "Más adelante";
}

export const fechaEvento = (iso: string) =>
  new Date(iso).toLocaleString("es-CO", { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" });
export const horaEvento = (iso: string) => new Date(iso).toLocaleTimeString("es-CO", { hour: "numeric", minute: "2-digit" });

export function portadaDeEvento(categoria?: string | null, titulo = ""): string {
  const texto = `${categoria ?? ""} ${titulo}`.toLowerCase();
  if (texto.includes("ansiedad") || texto.includes("sueño") || texto.includes("depres") || texto.includes("duelo") || texto.includes("prevenc")) {
    return "/imagenes/charla-calma.webp";
  }
  return "/imagenes/charla-comunidad.webp";
}

function insigniaFecha(iso: string) {
  const d = new Date(iso);
  return {
    dia: d.toLocaleDateString("es-CO", { day: "numeric" }),
    mes: d.toLocaleDateString("es-CO", { month: "short" }).replace(".", "").toUpperCase(),
  };
}

export function agrupar(eventos: EventoPublico[]) {
  return GRUPOS.map((g) => ({ grupo: g, eventos: eventos.filter((e) => grupoDe(e.iniciaEn) === g) })).filter((x) => x.eventos.length > 0);
}

export function TarjetaEvento({ e }: { e: EventoPublico }) {
  const { dia, mes } = insigniaFecha(e.iniciaEn);
  return (
    <li className="tarjeta-evento">
      <Link to={`/eventos/${e.id}`} className="tarjeta-evento__enlace tarjeta-evento__enlace--editorial">
        <div className="tarjeta-evento__portada">
          <img src={e.portadaUrl ?? portadaDeEvento(e.categoria, e.titulo)} alt="" aria-hidden="true" className="tarjeta-evento__imagen" loading="lazy" decoding="async" />
          <span className="fecha-insignia fecha-insignia--flotante" aria-hidden="true">
            <strong>{dia}</strong>
            <span>{mes}</span>
          </span>
          {e.categoria && <span className="tarjeta-evento__tema">{e.categoria}</span>}
        </div>
        <div className="tarjeta-evento__contenido">
          <span className="tarjeta-evento__fecha">
            <Icono nombre="charlas" tamano={14} />
            {fechaEvento(e.iniciaEn)} · {e.duracionMin} min
          </span>
          <span className="tarjeta-evento__titulo">{e.titulo}</span>
          {e.ponente && (
            <span className="tarjeta-evento__ponente">
              <AvatarAlias nombre={e.ponente} tamano="xs" verificado={e.ponenteEsPsicologo} />
              <span>Con {e.ponente}</span>
              {e.ponenteEsPsicologo && <span className="insignia">Psicólogo/a verificado/a</span>}
            </span>
          )}
          <span className="tarjeta-evento__apoyo">Con el apoyo de {e.patrocinador}</span>
          <span className="tarjeta-evento__pie">
            {e.esEjemplo && <span className="etiqueta">Ejemplo</span>}
            <span className={e.meApunte ? "etiqueta etiqueta--apuntado" : "etiqueta"}>
              {e.apuntados === 1 ? "1 persona se apuntó" : `${e.apuntados} personas se apuntaron`}
              {e.meApunte && " · tú también"}
            </span>
          </span>
        </div>
      </Link>
    </li>
  );
}

/** Formulario para publicar (admin, RF-39) o proponer (psicólogo verificado, RF-40) una charla. */
export function FormularioEvento({ modo, alCrear }: { modo: "publicar" | "proponer"; alCrear: () => void }) {
  const id = useId();
  const [categorias, setCategorias] = useState<CategoriaConForos[]>([]);
  const [datos, setDatos] = useState({ titulo: "", descripcion: "", categoriaId: "", fecha: "", duracionMin: 60, patrocinador: "", ponenteNombre: "" });
  const [mensaje, setMensaje] = useState("");
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    api<CategoriaConForos[]>("/categorias").then(setCategorias).catch(() => undefined);
  }, []);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setMensaje("");
    setEnviando(true);
    try {
      const r = await api<{ estado: string }>("/eventos", {
        metodo: "POST",
        cuerpo: {
          titulo: datos.titulo,
          descripcion: datos.descripcion,
          categoriaId: datos.categoriaId || undefined,
          iniciaEn: datos.fecha ? new Date(datos.fecha).toISOString() : "",
          duracionMin: Number(datos.duracionMin),
          patrocinador: datos.patrocinador,
          ponenteNombre: modo === "publicar" ? datos.ponenteNombre : undefined,
        },
      });
      setDatos({ titulo: "", descripcion: "", categoriaId: "", fecha: "", duracionMin: 60, patrocinador: "", ponenteNombre: "" });
      setMensaje(r.estado === "PENDIENTE" ? "Recibimos tu propuesta. La verás publicada cuando el equipo la revise." : "La charla quedó publicada.");
      alCrear();
    } catch (err) {
      setMensaje(err instanceof FalloApi ? err.message : "No pudimos guardar la charla ahora.");
    } finally {
      setEnviando(false);
    }
  }

  const campo = (clave: keyof typeof datos, etiqueta: string, props: Record<string, unknown> = {}) => (
    <div className="campo">
      <label htmlFor={`${id}-${clave}`}>{etiqueta}</label>
      <input id={`${id}-${clave}`} value={datos[clave]} onChange={(e) => setDatos({ ...datos, [clave]: e.target.value })} {...props} />
    </div>
  );

  return (
    <form className="formulario pila" onSubmit={enviar} noValidate>
      <h2>{modo === "publicar" ? "Publicar una charla" : "Proponer una charla"}</h2>
      {campo("titulo", "Título", { type: "text", maxLength: 120 })}
      <div className="campo">
        <label htmlFor={`${id}-descripcion`}>Descripción (sin datos de contacto personales)</label>
        <textarea id={`${id}-descripcion`} rows={4} maxLength={1500} value={datos.descripcion} onChange={(e) => setDatos({ ...datos, descripcion: e.target.value })} />
      </div>
      <div className="campo">
        <label htmlFor={`${id}-categoria`}>Categoría</label>
        <select id={`${id}-categoria`} value={datos.categoriaId} onChange={(e) => setDatos({ ...datos, categoriaId: e.target.value })}>
          <option value="">Sin categoría</option>
          {categorias.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nombre}
            </option>
          ))}
        </select>
      </div>
      {campo("fecha", "Fecha y hora", { type: "datetime-local" })}
      {campo("duracionMin", "Duración en minutos", { type: "number", min: 15, max: 480 })}
      {campo("patrocinador", "Entidad que la apoya", { type: "text", maxLength: 120 })}
      {modo === "publicar" && campo("ponenteNombre", "Quién da la charla", { type: "text", maxLength: 120 })}
      <p className="ayuda-campo">Las charlas son informativas: el patrocinador no vende productos ni recibe la lista de quienes se apuntan (RN-20).</p>
      <div role="status">{mensaje && <p className="aviso">{mensaje}</p>}</div>
      <button className="boton boton--ancho" disabled={enviando}>
        {enviando ? "Guardando…" : modo === "publicar" ? "Publicar charla" : "Enviar propuesta"}
      </button>
    </form>
  );
}
