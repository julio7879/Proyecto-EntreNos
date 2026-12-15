// Esquema de datos de EntreNos (Arquitectura §5 y Adenda A).
// Regla de oro (RN-01, RNF-01): ninguna columna guarda datos personales de un usuario anónimo.
// Fechas en texto ISO 8601 UTC; identificadores UUID v4.
import { sql } from "drizzle-orm";
import { blob, index, integer, primaryKey, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

const ahora = sql`(strftime('%Y-%m-%dT%H:%M:%fZ','now'))`;

export const usuarios = sqliteTable(
  "usuarios",
  {
    id: text("id").primaryKey(),
    alias: text("alias").notNull(),
    // alias en minúsculas para que «BrisaSerena42» y «brisaserena42» sean el mismo
    aliasClave: text("alias_clave").notNull(),
    hashContrasena: text("hash_contrasena").notNull(),
    hashFrase: text("hash_frase"),
    rol: text("rol", { enum: ["usuario", "psicologo", "admin"] }).notNull(),
    rangoEdad: text("rango_edad", { enum: ["14_17", "18_mas"] }),
    aceptoCondicionesEn: text("acepto_condiciones_en"),
    // D-79, RN-22: aparecer en «Jardineros de la semana» es voluntario y empieza apagado.
    apareceEnRanking: integer("aparece_en_ranking", { mode: "boolean" }).notNull().default(false),
    creadoEn: text("creado_en").notNull().default(ahora),
  },
  (t) => [uniqueIndex("usuarios_alias_clave_unico").on(t.aliasClave)],
);

export const sesiones = sqliteTable(
  "sesiones",
  {
    id: text("id").primaryKey(),
    hashToken: text("hash_token").notNull(),
    usuarioId: text("usuario_id").notNull().references(() => usuarios.id, { onDelete: "cascade" }),
    recordar: integer("recordar", { mode: "boolean" }).notNull(),
    ultimaActividad: text("ultima_actividad").notNull(),
    expiraEn: text("expira_en").notNull(),
  },
  (t) => [uniqueIndex("sesiones_hash_token_unico").on(t.hashToken)],
);

export const perfilesPsicologo = sqliteTable(
  "perfiles_psicologo",
  {
    usuarioId: text("usuario_id").primaryKey().references(() => usuarios.id, { onDelete: "cascade" }),
    nombre: text("nombre").notNull(),
    tarjetaProfesional: text("tarjeta_profesional").notNull(),
    ciudad: text("ciudad").notNull(),
    especialidad: text("especialidad").notNull(),
    contacto: text("contacto").notNull(),
    // D-64: presentación y experiencia que el psicólogo edita desde «Mi cuenta».
    presentacion: text("presentacion"),
    aniosExperiencia: integer("anios_experiencia"),
    estado: text("estado", { enum: ["PENDIENTE", "VERIFICADO", "RECHAZADO"] }).notNull().default("PENDIENTE"),
    motivoEstado: text("motivo_estado"),
    revisadoPor: text("revisado_por"),
    revisadoEn: text("revisado_en"),
  },
  (t) => [
    uniqueIndex("perfiles_tarjeta_unica").on(t.tarjetaProfesional),
    index("perfiles_estado_ciudad").on(t.estado, t.ciudad),
  ],
);

export const categorias = sqliteTable("categorias", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  nombre: text("nombre").notNull(),
  descripcion: text("descripcion").notNull(),
  sensible: integer("sensible", { mode: "boolean" }).notNull(),
  orden: integer("orden").notNull(),
});

export const foros = sqliteTable("foros", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  categoriaId: text("categoria_id").notNull().references(() => categorias.id),
  titulo: text("titulo").notNull(),
  descripcion: text("descripcion").notNull(),
  creadoEn: text("creado_en").notNull().default(ahora),
});

export const moderadoresForo = sqliteTable(
  "moderadores_foro",
  {
    foroId: text("foro_id").notNull().references(() => foros.id),
    usuarioId: text("usuario_id").notNull().references(() => usuarios.id, { onDelete: "cascade" }),
    asignadoPor: text("asignado_por").notNull(),
    asignadoEn: text("asignado_en").notNull().default(ahora),
  },
  (t) => [primaryKey({ columns: [t.foroId, t.usuarioId] })],
);

export const publicaciones = sqliteTable(
  "publicaciones",
  {
    id: text("id").primaryKey(),
    foroId: text("foro_id").notNull().references(() => foros.id),
    autorId: text("autor_id").notNull().references(() => usuarios.id, { onDelete: "cascade" }),
    padreId: text("padre_id"),
    // D-66: si es la respuesta a un comentario, el comentario al que responde (un solo nivel).
    // padreId sigue apuntando a la historia, así las reglas de la historia aplican igual.
    respondeAId: text("responde_a_id"),
    contenido: text("contenido").notNull(),
    // D-74, RF-46: ilustración de la galería propia (solo historias). Nunca una imagen subida.
    ilustracion: text("ilustracion"),
    preferencia: text("preferencia", { enum: ["todo", "solo_reacciones", "solo_lectura"] }).notNull().default("todo"),
    sensible: integer("sensible", { mode: "boolean" }).notNull().default(false),
    reescrita: integer("reescrita", { mode: "boolean" }).notNull().default(false),
    fuenteClasificacion: text("fuente_clasificacion", { enum: ["principal", "respaldo"] }).notNull(),
    // D-99: «eliminada» solo la tiene un comentario borrado que conserva respuestas de otras personas; su texto se vacía.
    estado: text("estado", { enum: ["visible", "oculta_provisional", "oculta", "eliminada"] }).notNull().default("visible"),
    motivoEstado: text("motivo_estado"),
    esEjemplo: integer("es_ejemplo", { mode: "boolean" }).notNull().default(false),
    creadoEn: text("creado_en").notNull().default(ahora),
  },
  (t) => [index("publicaciones_foro_estado_fecha").on(t.foroId, t.estado, t.creadoEn)],
);

export const reacciones = sqliteTable(
  "reacciones",
  {
    publicacionId: text("publicacion_id").notNull().references(() => publicaciones.id, { onDelete: "cascade" }),
    usuarioId: text("usuario_id").notNull().references(() => usuarios.id, { onDelete: "cascade" }),
    tipo: text("tipo", { enum: ["me_identifico", "te_apoyo", "gracias"] }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.publicacionId, t.usuarioId, t.tipo] })],
);

export const reportes = sqliteTable(
  "reportes",
  {
    id: text("id").primaryKey(),
    publicacionId: text("publicacion_id").notNull().references(() => publicaciones.id, { onDelete: "cascade" }),
    reportanteId: text("reportante_id").notNull().references(() => usuarios.id, { onDelete: "cascade" }),
    motivo: text("motivo").notNull(),
    creadoEn: text("creado_en").notNull().default(ahora),
    resuelto: integer("resuelto", { mode: "boolean" }).notNull().default(false),
  },
  (t) => [uniqueIndex("reportes_uno_por_cuenta").on(t.publicacionId, t.reportanteId)],
);

export const textosPrivados = sqliteTable("textos_privados", {
  id: text("id").primaryKey(),
  autorId: text("autor_id").notNull().references(() => usuarios.id, { onDelete: "cascade" }),
  contenido: text("contenido").notNull(),
  creadoEn: text("creado_en").notNull().default(ahora),
  actualizadoEn: text("actualizado_en").notNull().default(ahora),
});

// Solo agregar: los disparadores de la migración rechazan UPDATE y DELETE (RN-15).
export const eventosAuditoria = sqliteTable(
  "eventos_auditoria",
  {
    id: text("id").primaryKey(),
    tipo: text("tipo").notNull(),
    actor: text("actor").notNull(),
    objetoTipo: text("objeto_tipo"),
    objetoId: text("objeto_id"),
    motivo: text("motivo"),
    creadoEn: text("creado_en").notNull().default(ahora),
  },
  (t) => [index("auditoria_tipo_fecha").on(t.tipo, t.creadoEn)],
);

// Adenda A (D-47 a D-50): eventos patrocinados.
export const eventos = sqliteTable(
  "eventos",
  {
    id: text("id").primaryKey(),
    titulo: text("titulo").notNull(),
    descripcion: text("descripcion").notNull(),
    categoriaId: text("categoria_id").references(() => categorias.id),
    iniciaEn: text("inicia_en").notNull(),
    duracionMin: integer("duracion_min").notNull(),
    patrocinador: text("patrocinador").notNull(),
    ponenteNombre: text("ponente_nombre"),
    ponentePsicologoId: text("ponente_psicologo_id").references(() => usuarios.id, { onDelete: "set null" }),
    propuestoPor: text("propuesto_por").notNull(),
    estado: text("estado", { enum: ["PENDIENTE", "PUBLICADO", "RECHAZADO"] }).notNull(),
    motivoEstado: text("motivo_estado"),
    revisadoPor: text("revisado_por"),
    esEjemplo: integer("es_ejemplo", { mode: "boolean" }).notNull().default(false),
    creadoEn: text("creado_en").notNull().default(ahora),
  },
  (t) => [index("eventos_estado_inicio").on(t.estado, t.iniciaEn)],
);

export const inscripcionesEvento = sqliteTable(
  "inscripciones_evento",
  {
    eventoId: text("evento_id").notNull().references(() => eventos.id, { onDelete: "cascade" }),
    usuarioId: text("usuario_id").notNull().references(() => usuarios.id, { onDelete: "cascade" }),
    creadoEn: text("creado_en").notNull().default(ahora),
  },
  (t) => [primaryKey({ columns: [t.eventoId, t.usuarioId] })],
);

// D-68 y D-69: seguir a psicólogos verificados. Nadie ve los alias de quienes siguen, solo el total.
export const seguimientos = sqliteTable(
  "seguimientos",
  {
    seguidorId: text("seguidor_id").notNull().references(() => usuarios.id, { onDelete: "cascade" }),
    psicologoId: text("psicologo_id").notNull().references(() => usuarios.id, { onDelete: "cascade" }),
    creadoEn: text("creado_en").notNull().default(ahora),
  },
  (t) => [primaryKey({ columns: [t.seguidorId, t.psicologoId] }), index("seguimientos_psicologo").on(t.psicologoId)],
);

// D-96: un psicólogo verificado pone en seguimiento, de forma discreta, las historias públicas de una cuenta
// adulta. Solo él ve la lista; la cuenta seguida no recibe aviso ni ve quién la sigue.
export const seguimientosCuenta = sqliteTable(
  "seguimientos_cuenta",
  {
    psicologoId: text("psicologo_id").notNull().references(() => usuarios.id, { onDelete: "cascade" }),
    cuentaId: text("cuenta_id").notNull().references(() => usuarios.id, { onDelete: "cascade" }),
    creadoEn: text("creado_en").notNull().default(ahora),
  },
  (t) => [primaryKey({ columns: [t.psicologoId, t.cuentaId] }), index("seguimientos_cuenta_cuenta").on(t.cuentaId)],
);

// D-70 y D-71: avisos dentro de EntreNos (campana). El texto no copia lo que escribió nadie.
export const notificaciones = sqliteTable(
  "notificaciones",
  {
    id: text("id").primaryKey(),
    usuarioId: text("usuario_id").notNull().references(() => usuarios.id, { onDelete: "cascade" }),
    tipo: text("tipo", { enum: ["charla_nueva", "recordatorio_charla", "comentario", "gestos", "imagen_oculta", "carta_futuro", "carta_gesto", "carta_respuesta", "carta_oculta", "cartas_pausa", "solicitud_psicologo", "verificacion_psicologo"] }).notNull(),
    // Agrupa o evita repetir avisos: «gestos:<publicación>», «charla:<evento>», «recordatorio:<evento>».
    clave: text("clave"),
    texto: text("texto").notNull(),
    enlace: text("enlace").notNull(),
    cantidad: integer("cantidad").notNull().default(1),
    leida: integer("leida", { mode: "boolean" }).notNull().default(false),
    creadoEn: text("creado_en").notNull().default(ahora),
  },
  (t) => [index("notificaciones_usuario_fecha").on(t.usuarioId, t.creadoEn), index("notificaciones_usuario_clave").on(t.usuarioId, t.clave)],
);

// D-74, D-75 y RN-21: solo fotos de psicólogos y portadas de eventos. Se guardan ya recodificadas
// a WebP, sin metadatos (ubicación, dispositivo, fecha). Una imagen por uso y objeto.
export const imagenes = sqliteTable(
  "imagenes",
  {
    id: text("id").primaryKey(),
    duenoId: text("dueno_id").notNull().references(() => usuarios.id, { onDelete: "cascade" }),
    uso: text("uso", { enum: ["foto_psicologo", "portada_evento"] }).notNull(),
    // usuarioId del psicólogo o id del evento.
    objetoId: text("objeto_id").notNull(),
    datos: blob("datos", { mode: "buffer" }).notNull(),
    ancho: integer("ancho").notNull(),
    alto: integer("alto").notNull(),
    estado: text("estado", { enum: ["visible", "oculta_provisional", "oculta"] }).notNull().default("visible"),
    motivoEstado: text("motivo_estado"),
    creadoEn: text("creado_en").notNull().default(ahora),
  },
  (t) => [uniqueIndex("imagenes_uso_objeto").on(t.uso, t.objetoId)],
);

export const reportesImagen = sqliteTable(
  "reportes_imagen",
  {
    id: text("id").primaryKey(),
    imagenId: text("imagen_id").notNull().references(() => imagenes.id, { onDelete: "cascade" }),
    reportanteId: text("reportante_id").notNull().references(() => usuarios.id, { onDelete: "cascade" }),
    motivo: text("motivo").notNull(),
    creadoEn: text("creado_en").notNull().default(ahora),
    resuelto: integer("resuelto", { mode: "boolean" }).notNull().default(false),
  },
  (t) => [uniqueIndex("reportes_imagen_uno_por_cuenta").on(t.imagenId, t.reportanteId)],
);

// D-79, RN-22: gotas de cuidado que hacen crecer el jardín común. «dia» es la fecha de Colombia.
// «referencia» evita contar dos veces lo mismo: «gesto:<publicación>», «checkin:<día>», «ejercicio:<juego>:<día>».
export const gotas = sqliteTable(
  "gotas",
  {
    id: text("id").primaryKey(),
    usuarioId: text("usuario_id").notNull().references(() => usuarios.id, { onDelete: "cascade" }),
    origen: text("origen", { enum: ["gesto", "checkin", "ejercicio"] }).notNull(),
    // Solo los gestos pertenecen a un foro (ranking de foros).
    foroId: text("foro_id").references(() => foros.id, { onDelete: "set null" }),
    referencia: text("referencia").notNull(),
    dia: text("dia").notNull(),
    creadoEn: text("creado_en").notNull().default(ahora),
  },
  (t) => [uniqueIndex("gotas_usuario_referencia").on(t.usuarioId, t.referencia), index("gotas_dia").on(t.dia)],
);

// D-77, RF-51: Frasco de gratitud. Solo lo ve su dueño; pasa por el filtro para cuidar ante una crisis.
export const gratitudes = sqliteTable(
  "gratitudes",
  {
    id: text("id").primaryKey(),
    autorId: text("autor_id").notNull().references(() => usuarios.id, { onDelete: "cascade" }),
    contenido: text("contenido").notNull(),
    dia: text("dia").notNull(),
    creadoEn: text("creado_en").notNull().default(ahora),
  },
  (t) => [index("gratitudes_autor_dia").on(t.autorId, t.dia)],
);

// D-80, RF-54: «Mi diario». Un ánimo por día y cuenta (hora de Colombia); solo lo ve su dueño.
export const diario = sqliteTable(
  "diario",
  {
    id: text("id").primaryKey(),
    usuarioId: text("usuario_id").notNull().references(() => usuarios.id, { onDelete: "cascade" }),
    dia: text("dia").notNull(),
    animo: text("animo", { enum: ["bien", "mas_o_menos", "cansado", "mal", "muy_mal", "no_decir"] }).notNull(),
    nota: text("nota"),
    creadoEn: text("creado_en").notNull().default(ahora),
    actualizadoEn: text("actualizado_en").notNull().default(ahora),
  },
  (t) => [uniqueIndex("diario_usuario_dia").on(t.usuarioId, t.dia)],
);

// D-80, RF-55: Carta a mi yo del futuro. Se entrega en la campana sin copiar su texto.
export const cartasFuturo = sqliteTable(
  "cartas_futuro",
  {
    id: text("id").primaryKey(),
    autorId: text("autor_id").notNull().references(() => usuarios.id, { onDelete: "cascade" }),
    contenido: text("contenido").notNull(),
    // Si al escribirla el filtro vio señales de crisis: al abrirla se ofrece la ayuda con cuidado.
    sensible: integer("sensible", { mode: "boolean" }).notNull().default(false),
    entregarEn: text("entregar_en").notNull(),
    entregada: integer("entregada", { mode: "boolean" }).notNull().default(false),
    creadoEn: text("creado_en").notNull().default(ahora),
  },
  (t) => [index("cartas_futuro_autor_entrega").on(t.autorId, t.entregada, t.entregarEn)],
);

// D-84 a D-86, RF-58: progreso de cada juego (estado propio en JSON) y mejor marca histórica.
export const progresoJuegos = sqliteTable(
  "progreso_juegos",
  {
    usuarioId: text("usuario_id").notNull().references(() => usuarios.id, { onDelete: "cascade" }),
    juego: text("juego").notNull(),
    estado: text("estado").notNull(),
    mejorMarca: integer("mejor_marca").notNull().default(0),
    actualizadoEn: text("actualizado_en").notNull().default(ahora),
  },
  (t) => [primaryKey({ columns: [t.usuarioId, t.juego] })],
);

// D-85, RF-59: puntaje de cada partida; el ranking semanal toma la mejor de cada cuenta.
export const partidas = sqliteTable(
  "partidas",
  {
    id: text("id").primaryKey(),
    usuarioId: text("usuario_id").notNull().references(() => usuarios.id, { onDelete: "cascade" }),
    juego: text("juego").notNull(),
    puntaje: integer("puntaje").notNull(),
    semana: text("semana").notNull(),
    creadoEn: text("creado_en").notNull().default(ahora),
  },
  (t) => [index("partidas_juego_semana").on(t.juego, t.semana, t.puntaje)],
);

// D-81, RN-23 (RF-56, RF-57): cartas a un desconocido. Sin alias, reparto por grupo de edad,
// una sola respuesta. Quien recibe es el único lector de la carta; quien escribe, de la respuesta.
export const cartasDesconocido = sqliteTable(
  "cartas_desconocido",
  {
    id: text("id").primaryKey(),
    autorId: text("autor_id").notNull().references(() => usuarios.id, { onDelete: "cascade" }),
    /** Grupo del autor al escribir: decide a quién puede llegar (RN-23). */
    grupoAutor: text("grupo_autor", { enum: ["menor", "adulto", "psicologo"] }).notNull(),
    contenido: text("contenido").notNull(),
    estado: text("estado", { enum: ["visible", "oculta_provisional", "oculta"] }).notNull().default("visible"),
    destinatarioId: text("destinatario_id").references(() => usuarios.id, { onDelete: "set null" }),
    entregadaEn: text("entregada_en"),
    diaEntrega: text("dia_entrega"),
    gesto: integer("gesto", { mode: "boolean" }).notNull().default(false),
    respuesta: text("respuesta"),
    respuestaEn: text("respuesta_en"),
    respuestaEstado: text("respuesta_estado", { enum: ["visible", "oculta_provisional", "oculta"] }),
    // D-91: cuándo el admin ocultó la carta o la respuesta (cuenta para la pausa de 30 días).
    ocultadaPorAdminEn: text("ocultada_por_admin_en"),
    respuestaOcultadaPorAdminEn: text("respuesta_ocultada_por_admin_en"),
    diaEscrita: text("dia_escrita").notNull(),
    creadoEn: text("creado_en").notNull().default(ahora),
  },
  (t) => [index("cartas_pendientes").on(t.destinatarioId, t.estado, t.grupoAutor), index("cartas_destinatario_dia").on(t.destinatarioId, t.diaEntrega)],
);

export const reportesCarta = sqliteTable(
  "reportes_carta",
  {
    id: text("id").primaryKey(),
    cartaId: text("carta_id").notNull().references(() => cartasDesconocido.id, { onDelete: "cascade" }),
    reportanteId: text("reportante_id").notNull().references(() => usuarios.id, { onDelete: "cascade" }),
    objeto: text("objeto", { enum: ["carta", "respuesta"] }).notNull(),
    motivo: text("motivo").notNull(),
    creadoEn: text("creado_en").notNull().default(ahora),
    resuelto: integer("resuelto", { mode: "boolean" }).notNull().default(false),
  },
  (t) => [uniqueIndex("reportes_carta_uno").on(t.cartaId, t.reportanteId, t.objeto)],
);
