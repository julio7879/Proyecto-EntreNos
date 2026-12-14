// Subir, cambiar o quitar una imagen profesional (D-74, D-75): foto del psicólogo o portada de charla.
// Se comprueba tipo y peso antes de enviar; el servidor vuelve a comprobarlo y quita los metadatos (RN-21).
import { useId, useRef, useState } from "react";
import { IMAGEN_MAX_BYTES, TIPOS_IMAGEN, type ImagenSubida } from "../../../servidor/compartido/esquemas.ts";
import { api, FalloApi, subirImagen } from "../api.ts";

type Props = {
  titulo: string;
  ruta: string;
  urlActual: string | null;
  forma: "cuadrada" | "panoramica";
  /** Texto bajo el título: qué se ve y quién lo ve. */
  explicacion: string;
  alCambiar: (url: string | null) => void;
};

export function SelectorImagen({ titulo, ruta, urlActual, forma, explicacion, alCambiar }: Props) {
  const id = useId();
  const entrada = useRef<HTMLInputElement>(null);
  const [mensaje, setMensaje] = useState("");
  const [trabajando, setTrabajando] = useState(false);

  async function elegir(archivo: File | undefined) {
    if (!archivo) return;
    if (!(TIPOS_IMAGEN as readonly string[]).includes(archivo.type)) {
      setMensaje("Solo se pueden subir fotos JPG, PNG o WebP.");
      return;
    }
    if (archivo.size > IMAGEN_MAX_BYTES) {
      setMensaje("La foto pesa más de 2 MB. Prueba con una más liviana.");
      return;
    }
    setTrabajando(true);
    setMensaje("Subiendo…");
    try {
      const r = await subirImagen<ImagenSubida>(ruta, archivo);
      alCambiar(r.url);
      setMensaje("Listo. Guardamos la imagen sin datos de ubicación ni del dispositivo.");
    } catch (e) {
      setMensaje(e instanceof FalloApi ? e.message : "No pudimos subir la imagen ahora.");
    } finally {
      setTrabajando(false);
      if (entrada.current) entrada.current.value = "";
    }
  }

  async function quitar() {
    setTrabajando(true);
    try {
      await api(ruta, { metodo: "DELETE" });
      alCambiar(null);
      setMensaje("Quitamos la imagen.");
    } catch (e) {
      setMensaje(e instanceof FalloApi ? e.message : "No pudimos quitar la imagen ahora.");
    } finally {
      setTrabajando(false);
    }
  }

  return (
    <div className={`selector-imagen selector-imagen--${forma}`}>
      <div className="selector-imagen__vista" aria-hidden="true">
        {urlActual ? <img src={urlActual} alt="" /> : <span>Sin imagen</span>}
      </div>
      <div className="pila">
        <strong id={`${id}-titulo`}>{titulo}</strong>
        <p className="ayuda-campo">{explicacion} JPG, PNG o WebP de hasta 2 MB.</p>
        <div className="acciones">
          <button type="button" className="boton boton--secundario boton--compacto" disabled={trabajando} aria-describedby={`${id}-titulo`} onClick={() => entrada.current?.click()}>
            {urlActual ? "Cambiar imagen" : "Subir imagen"}
          </button>
          {/* El botón visible abre el selector: así el foco y el lector de pantalla funcionan igual que en cualquier botón. */}
          <input ref={entrada} type="file" hidden tabIndex={-1} accept={TIPOS_IMAGEN.join(",")} onChange={(e) => void elegir(e.target.files?.[0])} />
          {urlActual && (
            <button type="button" className="boton boton--texto boton--compacto" disabled={trabajando} onClick={() => void quitar()}>
              Quitar
            </button>
          )}
        </div>
        {mensaje && (
          <p className="ayuda-campo" role="status">
            {mensaje}
          </p>
        )}
      </div>
    </div>
  );
}
