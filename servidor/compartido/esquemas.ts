// Esquemas compartidos entre la API y la interfaz (mismas reglas en ambos lados).
import { z } from "zod";
import { IDS_ILUSTRACION, type IdIlustracion } from "./ilustraciones.ts";

export const RANGOS_EDAD = ["menos_de_14", "14_17", "18_mas"] as const;
export type RangoEdad = (typeof RANGOS_EDAD)[number];

export const ALIAS_MIN = 3;
export const ALIAS_MAX = 24;
export const CONTRASENA_MIN = 8;
export const CONTRASENA_MAX = 128;

export const EsquemaRegistro = z.object({
  alias: z.string().trim().min(ALIAS_MIN).max(ALIAS_MAX),
  contrasena: z.string().min(CONTRASENA_MIN).max(CONTRASENA_MAX),
  rangoEdad: z.enum(RANGOS_EDAD),
  aceptaciones: z.object({
    normas: z.boolean(),
    noClinico: z.boolean(),
    datosSensibles: z.boolean(),
  }),
});
export type DatosRegistro = z.infer<typeof EsquemaRegistro>;

export const EsquemaSesion = z.object({
  alias: z.string().trim().min(1).max(ALIAS_MAX),
  contrasena: z.string().min(1).max(CONTRASENA_MAX),
  recordar: z.boolean().default(false),
});

export type Yo = {
  alias: string;
  rol: "usuario" | "psicologo" | "admin";
  rangoEdad: "14_17" | "18_mas" | null;
  /** Ids de los foros que modera (RN-13). */
  forosModerados: string[];
  /** Solo para cuentas de psicólogo (RF-29). */
  estadoPsicologo: "PENDIENTE" | "VERIFICADO" | "RECHAZADO" | null;
  /** Motivo que dejó el admin al rechazar la solicitud (D-96); null en otro caso. */
  motivoRechazo: string | null;
  /** Fecha de alta de la cuenta (D-62). */
  creadoEn: string;
}

export type LineaAyudaPublica = {
  id: string;
  nombre: string;
  descripcion: string;
  numero: string;
  marcacion: string;
  horario: string;
  verificada: boolean;
  verificadaEn: string | null;
};

export type LineasAyuda = { generales: LineaAyudaPublica[]; juveniles: LineaAyudaPublica[] };

// ---------- Contenido (RF-07, RF-08, RF-09) ----------
export const TEXTO_MIN = 5;
export const TEXTO_MAX = 2000;

export const EsquemaPublicar = z.object({
  foroId: z.string().min(1),
  padreId: z.string().min(1).optional(),
  /** D-66: comentario de la historia al que se responde (exige padreId). */
  respondeAId: z.string().min(1).optional(),
  texto: z.string().trim().min(TEXTO_MIN).max(TEXTO_MAX),
  /** RF-46: solo en historias, una de la galería propia (D-74). */
  ilustracion: z.enum(IDS_ILUSTRACION).optional(),
  preferencia: z.enum(["todo", "solo_reacciones", "solo_lectura"]).optional(),
  confirmacion: z.enum(["usar_sugerencia", "publicar_con_aviso"]).optional(),
  idSugerencia: z.string().optional(),
});

export const TIPOS_REACCION = ["me_identifico", "te_apoyo", "gracias"] as const;
export type TipoReaccion = (typeof TIPOS_REACCION)[number];
export const NOMBRES_REACCION: Record<TipoReaccion, string> = {
  me_identifico: "Me identifico",
  te_apoyo: "Te apoyo",
  gracias: "Gracias por compartir",
};
/** D-65: el emoji se ve; el nombre queda como nombre accesible y al pasar el mouse. */
export const EMOJIS_REACCION: Record<TipoReaccion, string> = {
  me_identifico: "🫂",
  te_apoyo: "💚",
  gracias: "🌱",
};

export const MOTIVOS_REPORTE = ["falta_de_respeto", "datos_de_otra_persona", "spam", "riesgo", "otro"] as const;
export type MotivoReporte = (typeof MOTIVOS_REPORTE)[number];
export const NOMBRES_MOTIVO: Record<MotivoReporte, string> = {
  falta_de_respeto: "Falta de respeto",
  datos_de_otra_persona: "Datos de otra persona",
  spam: "Spam",
  riesgo: "Riesgo para alguien",
  otro: "Otro",
};
export const EsquemaReporte = z.object({ motivo: z.enum(MOTIVOS_REPORTE) });

export type ForoResumen = { id: string; slug: string; titulo: string; descripcion: string; historias: number };
export type CategoriaConForos = { id: string; slug: string; nombre: string; descripcion: string; foros: ForoResumen[] };

export type EstadoPublicacion = "visible" | "oculta_provisional" | "oculta" | "eliminada";
export type ReaccionesPublicas = Record<TipoReaccion, { total: number; mia: boolean }>;

export type RespuestaPublica = {
  id: string;
  alias: string;
  /** Vacío si el contenido no está visible. */
  contenido: string;
  creadoEn: string;
  sensible: boolean;
  estado: EstadoPublicacion;
  esMia: boolean;
  esPsicologo: boolean;
  /** Lo escribió la cuenta de administración (D-72): insignia «Equipo EntreNos». */
  esEquipo: boolean;
  /** Se publicó usando la sugerencia del filtro: se marca como redactada con ayuda de IA (D-56). */
  reescrita: boolean;
  reacciones: ReaccionesPublicas;
  /** D-99: su autor, el autor de la historia (si es un comentario), el admin o quien modera el foro. */
  puedeEliminar: boolean;
};

/** D-99: «borrada» desaparece; «reemplazada» deja «Comentario eliminado» porque tiene respuestas de otras personas. */
export type ResultadoEliminar = { resultado: "borrada" | "reemplazada" };

export const PREFERENCIAS = ["todo", "solo_reacciones", "solo_lectura"] as const;
export type Preferencia = (typeof PREFERENCIAS)[number];
export const NOMBRES_PREFERENCIA: Record<Preferencia, string> = {
  todo: "Respuestas y apoyo",
  solo_reacciones: "Solo gestos de apoyo",
  solo_lectura: "Solo quiero que me lean",
};
export const EsquemaPreferencia = z.object({ preferencia: z.enum(PREFERENCIAS) });

/** Comentario a una historia con sus respuestas de un solo nivel (D-66). */
export type ComentarioPublico = RespuestaPublica & { respuestas: RespuestaPublica[] };

/** D-67: los comentarios llegan de 10 en 10. */
export const COMENTARIOS_POR_PAGINA = 10;
export const HISTORIAS_POR_PAGINA = 10;

export type HistoriaPublica = RespuestaPublica & {
  esEjemplo: boolean;
  /** RF-46: ilustración de la galería; null si no tiene o si la historia no está visible. */
  ilustracion: IdIlustracion | null;
  preferencia: Preferencia;
  /** Los primeros comentarios (D-67); el resto se pide con «Ver más comentarios». */
  respuestas: ComentarioPublico[];
  totalComentarios: number;
  puedeResponder: boolean;
  puedeReaccionar: boolean;
  /**
   * D-96: solo llega a psicólogos verificados. «disponible» si pueden poner al autor en seguimiento,
   * «activo» si ya lo siguen. Ausente para el resto de cuentas.
   */
  seguimientoAutor?: "disponible" | "activo";
};

/** D-96: cuenta que un psicólogo verificado sigue, con sus historias públicas visibles más recientes. */
export type CuentaEnSeguimiento = {
  alias: string;
  desde: string;
  historias: { id: string; foro: { slug: string; titulo: string }; contenido: string; sensible: boolean; creadoEn: string }[];
};
export const HISTORIAS_POR_CUENTA_SEGUIDA = 5;

export type PaginaComentarios = { comentarios: ComentarioPublico[]; hayMas: boolean };

export type ForoDetalle = {
  foro: { id: string; slug: string; titulo: string; descripcion: string; categoria: { slug: string; nombre: string } };
  historias: HistoriaPublica[];
  hayMas: boolean;
};

export type RespuestaPublicar =
  | { estado: "publicada"; historia: HistoriaPublica | RespuestaPublica; padreId: string | null; respondeAId: string | null }
  | { estado: "requiere_decision"; motivo: string; sugerencia: string | null; idSugerencia: string | null }
  | { estado: "datos_identificables"; tipos: string[] }
  | { estado: "crisis"; lineas: LineasAyuda };

// ---------- Solo para mí (RF-20) ----------
export const EsquemaTextoPrivado = z.object({ contenido: z.string().trim().min(1).max(TEXTO_MAX) });
export type TextoPrivado = { id: string; contenido: string; creadoEn: string; actualizadoEn: string };

// ---------- Moderación (RF-26, RF-27) ----------
export const EsquemaMotivoModeracion = z.object({ motivo: z.string().trim().min(10).max(255) });

export type ElementoCola = {
  id: string;
  foro: { id: string; titulo: string };
  alias: string;
  contenido: string;
  esRespuesta: boolean;
  sensible: boolean;
  estado: EstadoPublicacion;
  creadoEn: string;
  reportes: number;
  motivos: Partial<Record<MotivoReporte, number>>;
  puedoModerar: boolean;
};

export type ForoConModeradores = { id: string; slug: string; titulo: string; categoria: string; moderadores: string[] };

// ---------- Recuperación (RF-04) ----------
export const EsquemaRecuperacion = z.object({
  alias: z.string().trim().min(1).max(ALIAS_MAX),
  frase: z.string().trim().min(1).max(200),
  nuevaContrasena: z.string().min(CONTRASENA_MIN).max(CONTRASENA_MAX),
});

// ---------- Psicólogos (RF-29 a RF-31) ----------
export const EsquemaSolicitudPsicologo = z.object({
  alias: z.string().trim().min(ALIAS_MIN).max(ALIAS_MAX),
  contrasena: z.string().min(CONTRASENA_MIN).max(CONTRASENA_MAX),
  nombre: z.string().trim().min(3).max(120),
  tarjetaProfesional: z.string().trim().min(3).max(40),
  ciudad: z.string().trim().min(2).max(80),
  especialidad: z.string().trim().min(2).max(100),
  contacto: z.string().trim().min(5).max(160),
  aceptaciones: z.object({ normas: z.boolean(), noClinico: z.boolean() }),
});

export type EstadoPsicologo = "PENDIENTE" | "VERIFICADO" | "RECHAZADO";

export type PsicologoPublico = {
  alias: string;
  nombre: string;
  tarjetaProfesional: string;
  ciudad: string;
  especialidad: string;
  contacto: string;
  esEjemplo: boolean;
};

export type SolicitudPsicologo = PsicologoPublico & { usuarioId: string; creadoEn: string };

// ---------- Perfil del psicólogo (D-64) ----------
export const PRESENTACION_MAX = 600;
export const EsquemaPerfilPsicologo = z.object({
  presentacion: z.string().trim().max(PRESENTACION_MAX),
  aniosExperiencia: z.number().int().min(0).max(70).nullable(),
});
export type DatosPerfilPsicologo = z.infer<typeof EsquemaPerfilPsicologo>;

export type CharlaResumen = { id: string; titulo: string; iniciaEn: string; duracionMin: number; patrocinador: string };

/** D-68 y D-69: en el directorio y el perfil se ve solo el total de seguidores. */
/** D-98: listas de la solicitud de psicólogo/a; siempre se puede escribir otra. */
export type OpcionesPsicologo = { ciudades: string[]; especialidades: string[] };

export type PsicologoDirectorio = PsicologoPublico & {
  seguidores: number;
  siguiendo: boolean;
  puedoSeguir: boolean;
  /** D-74: foto de perfil visible, o null para mostrar la inicial. */
  fotoUrl: string | null;
};

export type PerfilPsicologo = PsicologoDirectorio & {
  presentacion: string | null;
  aniosExperiencia: number | null;
  charlasProximas: CharlaResumen[];
  charlasPasadas: CharlaResumen[];
};

// ---------- Mi actividad (D-63) y cuentas para el admin (D-62) ----------
export type ElementoActividad = {
  id: string;
  tipo: "historia" | "comentario" | "respuesta";
  foro: { slug: string; titulo: string };
  /** Vacío si está ocultado o en revisión. */
  contenido: string;
  estado: EstadoPublicacion;
  sensible: boolean;
  creadoEn: string;
  gestos: number;
  /** Solo historias: cuántos comentarios y respuestas recibió. */
  comentarios: number;
};

export type CuentaAdmin = {
  alias: string;
  rol: "usuario" | "psicologo" | "admin";
  rangoEdad: "14_17" | "18_mas" | null;
  estadoPsicologo: EstadoPsicologo | null;
  creadoEn: string;
  historias: number;
  comentarios: number;
};

export const EsquemaDecision = z.object({ motivo: z.string().trim().min(5).max(255) });

// ---------- Auditoría (RF-33, RF-34) ----------
export type EventoAuditoriaPublico = {
  id: string;
  tipo: string;
  actor: string;
  objetoTipo: string | null;
  objetoId: string | null;
  motivo: string | null;
  creadoEn: string;
};

// ---------- Eventos patrocinados (Adenda A: RF-39 a RF-43, RN-20) ----------
export const EsquemaEvento = z.object({
  titulo: z.string().trim().min(5).max(120),
  descripcion: z.string().trim().min(20).max(1500),
  categoriaId: z.string().min(1).optional(),
  iniciaEn: z.string().datetime(),
  duracionMin: z.number().int().min(15).max(480),
  patrocinador: z.string().trim().min(2).max(120),
  ponenteNombre: z.string().trim().min(3).max(120).optional(),
});

export type EventoPublico = {
  id: string;
  titulo: string;
  descripcion: string;
  categoria: string | null;
  iniciaEn: string;
  duracionMin: number;
  patrocinador: string;
  ponente: string | null;
  ponenteEsPsicologo: boolean;
  esEjemplo: boolean;
  apuntados: number;
  meApunte: boolean;
  /** D-74: portada visible, o null para la portada por defecto. */
  portadaUrl: string | null;
  /** Admin o ponente verificado: puede subir, cambiar o quitar la portada. */
  puedoEditarPortada: boolean;
};

export type EventoPendiente = Omit<EventoPublico, "apuntados" | "meApunte" | "portadaUrl" | "puedoEditarPortada"> & { propuestoPor: string };

// ---------- Novedades (RF-45) ----------
export type Novedad = {
  id: string;
  ilustracion: IdIlustracion | null;
  alias: string;
  contenido: string;
  creadoEn: string;
  sensible: boolean;
  esEjemplo: boolean;
  esMia: boolean;
  foro: { slug: string; titulo: string };
};

// ---------- Eliminar mi cuenta (RF-38) ----------
export const EsquemaEliminarCuenta = z.object({ contrasena: z.string().min(1).max(CONTRASENA_MAX), confirmo: z.literal(true) });

// ---------- Seguir y notificaciones (D-68 a D-71) ----------
export type EstadoSeguimiento = { siguiendo: boolean; seguidores: number };
export type PsicologoSeguido = { alias: string; nombre: string; especialidad: string; ciudad: string };

export type TipoNotificacion = "charla_nueva" | "recordatorio_charla" | "comentario" | "gestos" | "imagen_oculta" | "carta_futuro" | "carta_gesto" | "carta_respuesta" | "carta_oculta" | "cartas_pausa" | "solicitud_psicologo" | "verificacion_psicologo";
export type NotificacionPublica = { id: string; tipo: TipoNotificacion; texto: string; enlace: string; leida: boolean; creadoEn: string };
export type Notificaciones = { lista: NotificacionPublica[]; sinLeer: number };

// ---------- Imágenes (D-74, D-75, RN-21) ----------
export const IMAGEN_MAX_BYTES = 2 * 1024 * 1024;
export const TIPOS_IMAGEN = ["image/jpeg", "image/png", "image/webp"] as const;
export type UsoImagen = "foto_psicologo" | "portada_evento";
export type EstadoImagen = "visible" | "oculta_provisional" | "oculta";
export type ImagenSubida = { url: string; ancho: number; alto: number };
export type ImagenReportada = {
  id: string;
  url: string;
  uso: UsoImagen;
  /** Nombre del psicólogo o título del evento. */
  de: string;
  estado: EstadoImagen;
  reportes: number;
  motivos: Partial<Record<MotivoReporte, number>>;
  creadoEn: string;
};

// ---------- Frasco de gratitud (D-77, RF-51) ----------
export const GRATITUD_MAX = 280;
export const GRATITUDES_POR_DIA = 3;
export const EsquemaGratitud = z.object({ texto: z.string().trim().min(3).max(GRATITUD_MAX) });
export type Gratitud = { id: string; contenido: string; creadoEn: string };
export type FrascoDelDia = { hoy: Gratitud[]; anteriores: Gratitud[]; quedanHoy: number };
export type RespuestaFrasco = { estado: "guardada" | "crisis"; gratitud: Gratitud; quedanHoy: number };

// ---------- El jardín de EntreNos (D-79, RF-52, RF-53, RN-22) ----------
export const TOPE_GOTAS_DIA = 10;
export const JUEGOS_CON_GOTA = ["respira", "5-4-3-2-1", "memoria", "ponle-nombre"] as const;
export const EsquemaGota = z.discriminatedUnion("origen", [
  z.object({ origen: z.literal("checkin") }),
  z.object({ origen: z.literal("ejercicio"), juego: z.enum(JUEGOS_CON_GOTA) }),
]);
export type RespuestaGota = { sumada: boolean; misGotasHoy: number };
export const ETAPAS_JARDIN = [
  { desde: 0, nombre: "Tierra lista" },
  { desde: 10, nombre: "Primeros brotes" },
  { desde: 40, nombre: "Primeras flores" },
  { desde: 100, nombre: "Jardín en flor" },
  { desde: 250, nombre: "Jardín frondoso" },
  { desde: 500, nombre: "Jardín lleno de vida" },
] as const;
export type EstadoJardin = {
  /** «2026-12»: el jardín se reinicia el primer día de cada mes (hora de Colombia). */
  mes: string;
  total: number;
  etapa: number;
  nombreEtapa: string;
  /** Gotas que faltan para la siguiente etapa; null en la última. */
  faltan: number | null;
  /** Solo para quien consulta (RN-22): nadie ve las gotas de otra cuenta. */
  miAporte: number;
  misGotasHoy: number;
  apareceEnRanking: boolean;
};
export type RankingJardin = {
  /** Lunes de la semana en curso (hora de Colombia). */
  semanaDesde: string;
  /** Hasta 10 alias, sin cifras (RN-22). */
  jardineros: string[];
  foros: { slug: string; titulo: string }[];
};
export const EsquemaRanking = z.object({ visible: z.boolean() });

// ---------- Mi diario (D-80, RF-54) ----------
export const ANIMOS = ["bien", "mas_o_menos", "cansado", "mal", "muy_mal", "no_decir"] as const;
export type Animo = (typeof ANIMOS)[number];
export const NOTA_DIARIO_MAX = 500;
export const EsquemaDiario = z.object({
  animo: z.enum(ANIMOS),
  nota: z.string().trim().max(NOTA_DIARIO_MAX).optional(),
});
export type RegistroDiario = { dia: string; animo: Animo; nota: string | null };
export type MesDiario = {
  mes: string;
  hoy: string;
  registros: RegistroDiario[];
  /** Ánimo de los últimos 14 días, aunque crucen el cambio de mes (racha de días difíciles). */
  recientes: { dia: string; animo: Animo }[];
};
export type RespuestaDiario = { estado: "guardado" | "crisis"; registro: RegistroDiario };

// ---------- Carta a mi yo del futuro (D-80, RF-55) ----------
export const CARTA_FUTURO_MAX = 2000;
export const CARTAS_FUTURO_PENDIENTES = 5;
export const PLAZOS_CARTA = [1, 3, 6] as const;
export const EsquemaCartaFuturo = z.object({
  texto: z.string().trim().min(10).max(CARTA_FUTURO_MAX),
  meses: z.union([z.literal(1), z.literal(3), z.literal(6)]),
});
/** Pendiente: sin el texto, para que sea una sorpresa. */
export type CartaFuturoResumen = { id: string; escritaEl: string; entregarEl: string; entregada: boolean };
export type CartaFuturo = CartaFuturoResumen & { contenido: string; sensible: boolean };
export type RespuestaCartaFuturo = { estado: "guardada" | "crisis"; carta: CartaFuturoResumen };

// ---------- Cartas a un desconocido (D-81, RN-23; RF-56, RF-57) ----------
export const CARTA_MIN = 20;
export const CARTA_MAX = 1000;
export const CARTAS_ESCRITAS_POR_DIA = 3;
export const CARTAS_RECIBIDAS_POR_DIA = 1;
export const EsquemaCarta = z.object({ texto: z.string().trim().min(CARTA_MIN).max(CARTA_MAX) });
export const EsquemaReporteCarta = z.object({ motivo: z.enum(MOTIVOS_REPORTE), objeto: z.enum(["carta", "respuesta"]) });
export type EstadoTextoCarta = "visible" | "oculta_provisional" | "oculta";
/** Lo que pasa al enviar una carta o una respuesta: se envía, o se explica por qué no. */
export type RespuestaEnvioCarta =
  | { estado: "enviada"; quedanHoy: number }
  | { estado: "crisis" }
  | { estado: "datos_identificables"; tipos: string[] }
  | { estado: "contacto_privado" }
  | { estado: "requiere_cambios"; motivo: string; sugerencia: string | null };
/** Vista de quien escribió: nunca el alias de quien la recibió. */
export type CartaEscrita = {
  id: string;
  contenido: string;
  creadoEn: string;
  estado: EstadoTextoCarta;
  entregada: boolean;
  gesto: boolean;
  /** Vacía si todavía no hay respuesta o si está oculta. */
  respuesta: string | null;
  respuestaEstado: EstadoTextoCarta | null;
  /** RN-12: la respuesta de un psicólogo lleva la leyenda de orientación general. */
  respuestaDePsicologo: boolean;
};
/** Vista de quien recibió: nunca el alias de quien la escribió. */
export type CartaRecibida = {
  id: string;
  contenido: string;
  entregadaEn: string;
  esDePsicologo: boolean;
  estado: EstadoTextoCarta;
  gesto: boolean;
  respuesta: string | null;
};
/** D-91: si la cuenta puede escribir cartas y respuestas, y hasta cuándo dura la pausa. */
export type PermisoCartas = { puedeEscribir: boolean; hasta: string | null };
export const OCULTACIONES_PARA_PAUSA = 2;
export const DIAS_DE_PAUSA = 30;

export type CartaReportada = {
  id: string;
  objeto: "carta" | "respuesta";
  texto: string;
  estado: EstadoTextoCarta;
  reportes: number;
  motivos: Partial<Record<MotivoReporte, number>>;
  creadoEn: string;
};
