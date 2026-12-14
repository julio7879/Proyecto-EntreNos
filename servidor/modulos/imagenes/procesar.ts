// RN-21: toda imagen se comprueba por su contenido (no por su nombre ni por la cabecera)
// y se recodifica a WebP. sharp no copia metadatos salvo que se le pida, así que la
// imagen guardada sale sin ubicación, dispositivo ni fecha.
import sharp from "sharp";
import { ErrorApi } from "../../errores.ts";
import { IMAGEN_MAX_BYTES, type UsoImagen } from "../../compartido/esquemas.ts";

const FORMATOS = new Set(["jpeg", "png", "webp"]);
const MEDIDAS: Record<UsoImagen, { ancho: number; alto: number }> = {
  foto_psicologo: { ancho: 512, alto: 512 },
  portada_evento: { ancho: 1280, alto: 720 },
};
/** Evita las «bombas» de descompresión: una imagen pequeña que se abre en millones de píxeles. */
const MAX_PIXELES = 40_000_000;

const noEsImagen = () => new ErrorApi(422, "IMAGEN_NO_RECONOCIDA", "Solo se pueden subir fotos JPG, PNG o WebP.");

export type ImagenProcesada = { datos: Buffer; ancho: number; alto: number };

export async function procesarImagen(entrada: Buffer, uso: UsoImagen): Promise<ImagenProcesada> {
  if (entrada.length === 0) throw noEsImagen();
  if (entrada.length > IMAGEN_MAX_BYTES) throw new ErrorApi(413, "IMAGEN_MUY_GRANDE", "La foto pesa más de 2 MB. Prueba con una más liviana.");

  let formato: string | undefined;
  try {
    formato = (await sharp(entrada, { limitInputPixels: MAX_PIXELES }).metadata()).format;
  } catch {
    throw noEsImagen();
  }
  if (!formato || !FORMATOS.has(formato)) throw noEsImagen();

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
