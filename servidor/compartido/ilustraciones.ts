// Galería propia de EntreNos (D-74, D-83, RF-46): ilustraciones SVG de la paleta «Noche serena»,
// sin texto ni personas. Las personas anónimas no suben imágenes: eligen una de estas (RN-02).
// Los archivos viven en cliente/public/ilustraciones/<id>.svg.

export const ILUSTRACIONES = [
  { id: "cielo-estrellado", nombre: "Cielo estrellado", alt: "Cielo nocturno con luna creciente y estrellas" },
  { id: "amanecer", nombre: "Amanecer", alt: "Sol que sale detrás de colinas suaves" },
  { id: "taza-te", nombre: "Taza de té", alt: "Taza de té humeante" },
  { id: "brote", nombre: "Brote", alt: "Brote verde que crece en una maceta" },
  { id: "mar-en-calma", nombre: "Mar en calma", alt: "Mar en calma con olas suaves bajo el sol" },
  { id: "montanas", nombre: "Montañas", alt: "Montañas al atardecer" },
  { id: "lluvia", nombre: "Lluvia en la ventana", alt: "Gotas de lluvia en una ventana" },
  { id: "vela", nombre: "Vela", alt: "Vela encendida con luz cálida" },
  { id: "libro", nombre: "Libro abierto", alt: "Libro abierto" },
  { id: "hojas", nombre: "Hojas al viento", alt: "Hojas de colores que caen con el viento" },
  { id: "luna-nubes", nombre: "Luna entre nubes", alt: "Luna llena entre nubes" },
  { id: "faro", nombre: "Faro", alt: "Faro que ilumina el mar de noche" },
  { id: "globo", nombre: "Globo", alt: "Globo aerostático flotando en el cielo" },
  { id: "arcoiris", nombre: "Arcoíris", alt: "Arcoíris entre nubes después de la lluvia" },
  { id: "loto", nombre: "Flor de loto", alt: "Flor de loto sobre el agua" },
  { id: "sendero", nombre: "Sendero", alt: "Sendero que se pierde entre árboles" },
  { id: "mariposa", nombre: "Mariposa", alt: "Mariposa con alas abiertas" },
  { id: "dos-tazas", nombre: "Dos tazas", alt: "Dos tazas juntas sobre una mesa" },
  { id: "cometa", nombre: "Cometa", alt: "Cometa que vuela alto en el cielo" },
  { id: "pajaro", nombre: "Pájaro en una rama", alt: "Pájaro posado en una rama con flores" },
  { id: "cactus", nombre: "Cactus en flor", alt: "Cactus con una flor rosada" },
  { id: "bosque", nombre: "Bosque con niebla", alt: "Bosque de pinos con niebla" },
  { id: "puente", nombre: "Puente", alt: "Puente sobre un río tranquilo" },
  { id: "estrella-fugaz", nombre: "Estrella fugaz", alt: "Estrella fugaz en el cielo nocturno" },
] as const;

export type IdIlustracion = (typeof ILUSTRACIONES)[number]["id"];
export const IDS_ILUSTRACION = ILUSTRACIONES.map((i) => i.id) as [IdIlustracion, ...IdIlustracion[]];

export const ilustracionPorId = (id: string | null | undefined) => ILUSTRACIONES.find((i) => i.id === id) ?? null;
export const rutaIlustracion = (id: IdIlustracion) => `/ilustraciones/${id}.svg`;
