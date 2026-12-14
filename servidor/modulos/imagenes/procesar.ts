// RN-21: toda imagen se comprueba por su contenido (no por su nombre ni por la cabecera)
// y se recodifica a WebP. sharp no copia metadatos salvo que se le pida, así que la
// imagen guardada sale sin ubicación, dispositivo ni fecha.
import sharp, { type Metadata } from "sharp";
import { ErrorApi } from "../../errores.ts";
import { IMAGEN_MAX_BYTES, type UsoImagen } from "../../compartido/esquemas.ts";

const FORMATOS = new Set(["jpeg", "png", "webp"]);
const MEDIDAS: Record<UsoImagen, { ancho: number; alto: number }> = {
  foto_psicologo: { ancho: 512, alto: 512 },
  portada_evento: { ancho: 1280, alto: 720 },
};
/**
 * Evita las «bombas» de descompresión: una imagen pequeña que se abre en millones de píxeles.
 * 24 MP (6000 × 4000) cubre las fotos de celular; decodificada ocupa como mucho ~96 MB.
 */
const MAX_PIXELES = 24_000_000;
// Sin caché de sharp: en Render gratis la memoria es poca y cada imagen se procesa una sola vez.
sharp.cache(false);
sharp.concurrency(1);

/** Una imagen a la vez: varias subidas simultáneas esperan su turno en lugar de sumar memoria. */
let cola: Promise<unknown> = Promise.resolve();
function enTurno<T>(tarea: () => Promise<T>): Promise<T> {
  const siguiente = cola.then(tarea, tarea);
  cola = siguiente.catch(() => undefined);
  return siguiente;
}

const noEsImagen = () => new ErrorApi(422, "IMAGEN_NO_RECONOCIDA", "Solo se pueden subir fotos JPG, PNG o WebP.");

export type ImagenProcesada = { datos: Buffer; ancho: number; alto: number };

export function procesarImagen(entrada: Buffer, uso: UsoImagen): Promise<ImagenProcesada> {
  return enTurno(() => procesar(entrada, uso));
}

async function procesar(entrada: Buffer, uso: UsoImagen): Promise<ImagenProcesada> {
  if (entrada.length === 0) throw noEsImagen();
  if (entrada.length > IMAGEN_MAX_BYTES) throw new ErrorApi(413, "IMAGEN_MUY_GRANDE", "La foto pesa más de 2 MB. Prueba con una más liviana.");

  // Solo lee la cabecera: las medidas se comprueban antes de abrir la imagen completa.
  let meta: Metadata;
  try {
    meta = await sharp(entrada, { limitInputPixels: false }).metadata(); // solo cabecera: no decodifica píxeles
  } catch {
    throw noEsImagen();
  }
  if (!meta.format || !FORMATOS.has(meta.format)) throw noEsImagen();
  if (!meta.width || !meta.height) throw noEsImagen();
  if (meta.width * meta.height > MAX_PIXELES || (meta.pages ?? 1) > 1) {
    throw new ErrorApi(413, "IMAGEN_MUY_GRANDE", "La foto es demasiado grande. Prueba con una de menor resolución.");
  }

  const { ancho, alto } = MEDIDAS[uso];
  try {
    const { data, info } = await sharp(entrada, { limitInputPixels: MAX_PIXELES })
      .rotate() // aplica la orientación de la cámara antes de descartar los metadatos
      .resize(ancho, alto, { fit: "cover", position: "attention" })
      .webp({ quality: 82 })
      .toBuffer({ resolveWithObject: true });
    return { datos: data, ancho: info.width, alto: info.height };
  } catch {
    throw noEsImagen();
  }
}
