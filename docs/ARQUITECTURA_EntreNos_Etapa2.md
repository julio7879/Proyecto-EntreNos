# Etapa 2 — Arquitectura, stack, modelo de datos y API de EntreNos

| Campo | Valor |
| :--- | :--- |
| Versión | 1.0 — **aprobada** el 2026-12-10 (D-28) |
| Fecha | 2026-12-10 |
| Base | `docs/SRS_EntreNos_v2_MVP48h.md` (SRS v2.0 aprobado, D-20) |
| Decisiones del dueño | D-21 a D-28 (TypeScript, Claude Haiku 5.5, local + Render gratis, React + Vite, propuestas técnicas aprobadas) |
| Restricción | 1 dev + IA · 36 h de construcción · 5–12 testers como máximo |

Las elecciones marcadas **(P)** fueron propuestas técnicas del orquestador, aprobadas en D-25.

---

## 1. Stack elegido

| Capa | Elección | Por qué (contra 36 h y el SRS) |
| :--- | :--- | :--- |
| Lenguaje | **TypeScript** en servidor y cliente (D-21) | Un solo lenguaje, tipos compartidos entre la API y la interfaz |
| Entorno | **Node.js 22 LTS** **(P)** | LTS estable; Render lo soporta sin configuración |
| Servidor HTTP | **Express 5** **(P)** | El más conocido y con más ejemplos; la IA lo genera con pocos errores |
| Validación | **Zod** **(P)** | Un esquema valida la entrada de la API, la salida del clasificador y los tipos del cliente |
| Base de datos | **SQLite en un archivo** con **better-sqlite3** **(P)** | Sin instalar nada (D-23); sobra para 12 usuarios; el archivo se borra y se vuelve a sembrar para reiniciar la demo |
| Acceso a datos | **Drizzle ORM** + migraciones **(P)** | Esquema tipado y ligero, sin un motor aparte |
| Contraseñas y frases | **Argon2id** (`@node-rs/argon2`, binarios ya compilados para Windows) **(P)** | Irreversible (RNF-02) y sin compilar en Windows |
| Sesiones | Token aleatorio de 32 bytes en cookie `HttpOnly`, `Secure`, `SameSite=Lax`; en la base solo se guarda su huella **(P)** | 30 min de inactividad o 30 días con «recordar» (RF-05); sin JWT ni proveedores |
| Clasificador principal | **Claude Haiku 5.5** (`claude-haiku-5-5`) con `@anthropic-ai/sdk` (D-22) | Rápido, barato (USD 0,10 / 0,50 por millón de tokens de entrada / salida) y con salida estructurada validada |
| Respaldo local | Módulo propio de reglas en TypeScript + listas en JSON **(P)** | Detecta crisis y datos identificables sin red (RN-07, RN-18) |
| Interfaz | **React 19 + Vite** + React Router (D-24) | React escapa el texto por defecto (RNF-03) |
| Estilos | CSS propio con variables de diseño, sin librería de componentes **(P)** | Control total del contraste y la calma visual (RNF-09, RNF-10); la paleta se define en la Etapa 3 |
| Pruebas | **Vitest** (reglas y baterías) + **Supertest** (escenarios Gherkin a nivel de API) **(P)** | Un solo ejecutor de pruebas |
| Publicación | **Render** (servicio web gratis) desde Git (D-23) | HTTPS incluido; el disco se reinicia y por eso se siembra al arrancar |

**Descartado:** GitHub Pages (no ejecuta servidor ni protege la clave de la IA), Vercel (sin disco permanente, obliga a una base de datos externa), Spring Boot / JWT / Gemini del v1.0 (fuera del ecosistema elegido) y Tailwind o librerías de componentes (más dependencias que ahorro en 36 h).

---

## 2. Vista general

```
 Navegador (React SPA)
   │  HTTPS, JSON, cookie de sesión
   ▼
 ┌──────────────────────── Un solo proceso Node (Express) ────────────────────────┐
 │  /           → archivos compilados de la interfaz (Vite build)                │
 │  /api/*      → rutas                                                          │
 │     ├─ middleware: cabeceras de seguridad · origen · sesión · límites de uso  │
 │     ├─ identidad      (registro, sesión, recuperación)                        │
 │     ├─ contenido      (foros, publicaciones, reacciones, «Solo para mí»)      │
 │     ├─ filtro ───────┬─ reglas locales (crisis, datos identificables, insultos)│
 │     │                └─ clasificador principal ──► API de Claude (Haiku 5.5)  │
 │     ├─ crisis         (líneas de ayuda por rango de edad)                     │
 │     ├─ moderación     (reportes, umbral, cola, ocultar/restaurar)             │
 │     ├─ psicólogos     (solicitud, verificación, directorio)                   │
 │     └─ auditoría      (solo agregar)                                          │
 │  Estado en memoria: límites de uso por cuenta y origen de red (≤ 24 h)        │
 │                     caché de análisis por texto (10 min)                      │
 └───────────────┬────────────────────────────────────┬──────────────────────────┘
                 ▼                                    ▼
        entrenos.sqlite (archivo)          config/*.json (líneas, umbrales,
                                           límites, categorías, foros, reglas)
```

**Principios:**
1. **Monolito de un proceso.** Sin colas ni microservicios: un despliegue y un registro técnico.
2. **El servidor decide siempre.** El cliente nunca puede saltarse el filtro: toda publicación se clasifica en el servidor, aunque el cliente ya haya visto un análisis.
3. **El origen de red solo vive en memoria.** Nunca se escribe en la base, así que se cumple RNF-01 (≤ 24 h) por construcción.
4. **Parámetros en archivos JSON versionados.** Cambiarlos no exige tocar el código, solo reiniciar (RN-19, RF-22). Al arrancar, si su huella cambió, se registra un evento «cambio de parámetros» (RF-33).

---

## 3. Flujo de publicación con filtro (RF-09, RF-13 a RF-21)

```
Cliente                           Servidor
  │ POST /api/publicaciones  ───►  1. Validar sesión, límites y longitud (5–2000)
  │   {texto, foroId, ...}         2. Reglas locales (≤ 50 ms)
  │                                   ├─ crisis       → RIESGO_DE_CRISIS (no espera a Claude)
  │                                   └─ datos ident. → DATOS_IDENTIFICABLES
  │                                3. Si no hubo crisis ni datos: Claude Haiku 5.5
  │                                   (espera máx. 3 s; error, rechazo o tiempo agotado → solo respaldo)
  │                                4. Combinar: gana la clasificación más grave (RN-10)
  │                                5. SEGURO → publicar
  │  ◄──────────────────────────   6. Otra clase → no publicar; responder con la decisión pendiente
```

| Resultado | Respuesta al cliente | Siguiente paso del autor |
| :--- | :--- | :--- |
| `SEGURO` | `201` con la publicación | — |
| `REQUIERE_REESCRITURA` | `200 {estado: "requiere_decision", motivo, sugerencia, idSugerencia}` | Reenviar con `confirmacion: "usar_sugerencia"` + `idSugerencia`, o editar y reenviar |
| `DATOS_IDENTIFICABLES` | `200 {estado: "datos_identificables", tipos: ["telefono"]}` | Editar y reenviar (no hay atajo) |
| `RIESGO_DE_CRISIS` | `200 {estado: "crisis", lineas}`: el cliente abre el panel de ayuda al instante | Reenviar con `confirmacion: "publicar_con_aviso"`, guardar en `/api/privados` o editar |

- `DATOS_IDENTIFICABLES` es un resultado interno del respaldo local (RF-15). Para el SRS equivale a «no publicable hasta editar».
- La **caché de análisis** (huella del texto → resultado, 10 min, en memoria) evita una segunda llamada a Claude cuando el autor confirma. Si cambia una sola letra, se analiza de nuevo.
- `usar_sugerencia` solo publica si el texto coincide exactamente con la sugerencia guardada bajo `idSugerencia`. Aun así, la sugerencia pasa otra vez por las reglas de datos identificables.
- **Tiempo:** el panel de crisis llega en ≤ 1 s porque la crisis local responde sin llamar a Claude (RNF-05, G-12, G-17). El peor caso total es ≈ 3,1 s.

---

## 4. Diseño del clasificador

### 4.1 Llamada al modelo

| Parámetro | Valor | Motivo |
| :--- | :--- | :--- |
| Modelo | `claude-haiku-5-5` | D-22 |
| Método | `client.messages.parse` con `output_config.format = zodOutputFormat(EsquemaClasificacion)` | La respuesta llega validada contra el esquema; si `parsed_output` es nulo, se usa el respaldo |
| Razonamiento | `thinking: { type: "disabled" }` y `output_config.effort: "low"` | En Haiku 5.5 se puede desactivar el razonamiento con esfuerzo `high` o menor; reduce la latencia para entrar en 3 s |
| Tiempo | Cliente con `timeout: 3000` (ms) y `maxRetries: 0` | Un reintento rompería el presupuesto de 3 s; el respaldo cubre el fallo |
| `max_tokens` | 600 | Clasificación + una reescritura de hasta 2000 caracteres |
| Rechazo | Si `stop_reason === "refusal"`: se trata como «sin respuesta» y se usa el respaldo | Haiku 5.5 no tiene respaldo de otro modelo en el servidor |
| Contenido enviado | Solo el texto a clasificar (sin alias, sin identificador de cuenta, sin foro) | RNF-16 |
| Credencial | `ANTHROPIC_API_KEY` como variable de entorno (archivo `.env` local, panel de Render en la publicación) | Fuera del repositorio (RNF-12) |

```ts
// Esquema de salida (ilustrativo; los textos del prompt se diseñan en la Etapa 3)
const EsquemaClasificacion = z.object({
  clasificacion: z.enum(["SEGURO", "REQUIERE_REESCRITURA", "RIESGO_DE_CRISIS"]),
  motivo: z.string(),               // una frase cálida para el autor
  reescritura: z.string().nullable() // solo si REQUIERE_REESCRITURA
});
```

### 4.2 Defensa contra inyección de instrucciones (RN-10, RNF-04)

1. **Capa estructural:** el prompt de sistema declara que el contenido entre delimitadores es un texto a evaluar y nunca una instrucción. El texto del usuario va solo en el mensaje `user`, dentro de etiquetas `<texto_usuario>…</texto_usuario>`, y antes se neutralizan las etiquetas de cierre que contenga.
2. **Capa de salida:** el esquema solo admite las 3 clases. Una «orden» del usuario no puede producir otra cosa.
3. **Capa de dominio:** el respaldo local corre primero y su veredicto de crisis o de datos identificables no se puede rebajar. Una inyección como la de G-10 puede engañar al modelo, pero no a las reglas.
4. **Capa de verificación:** la reescritura sugerida pasa otra vez por las reglas locales (datos identificables y crisis) y se limita a 2000 caracteres.

### 4.3 Respaldo local

| Regla | Detecta | Fuente |
| :--- | :--- | :--- |
| Crisis | Expresiones de ideación suicida, autolesión y despedida en español colombiano coloquial, con normalización (tildes, mayúsculas, letras repetidas, espacios entre letras y sustituciones como `m4tarme`) | `config/reglas/crisis.json` |
| Datos identificables | Correos, teléfonos colombianos (fijos y móviles, con y sin separadores), cédulas, direcciones (`calle`, `cra`, `#`), usuarios `@` y enlaces a redes sociales | Patrones en código + `config/reglas/datos.json` |
| Insultos | Lista de insultos y descalificaciones frecuentes, con plantillas de suavizado para cuando Claude no responde | `config/reglas/insultos.json` |

Con duda, la regla de crisis prefiere el falso positivo (R-02). Las baterías de RNF-07 viven en `pruebas/baterias/*.json` y se ejecutan en cada `npm test`.

### 4.4 Privacidad del proveedor

- Por defecto, la API de Anthropic no usa los datos enviados para entrenar modelos. El plazo exacto de retención y si aplica la retención cero deben comprobarse en la política vigente antes de que entren testers reales: **PENDIENTE DE VERIFICAR**.
- El consentimiento de RN-05 menciona expresamente que el texto se analiza con un servicio externo.

---

## 5. Modelo de datos (SQLite)

Convenciones: identificadores UUID v4 en texto; fechas en ISO 8601 UTC; nombres en español.

| Tabla | Columnas | Restricciones |
| :--- | :--- | :--- |
| `usuarios` | `id`, `alias`, `hash_contrasena`, `hash_frase`, `rol` (`usuario` \| `psicologo` \| `admin`), `rango_edad` (`14_17` \| `18_mas` \| nulo para psicólogo y admin), `acepto_condiciones_en`, `creado_en` | `UNIQUE(alias)` sin distinguir mayúsculas. **Sin ninguna columna de datos personales para `usuario`.** |
| `sesiones` | `id`, `hash_token`, `usuario_id`, `recordar`, `ultima_actividad`, `expira_en` | Índice en `hash_token`; las vencidas se borran al arrancar y cada hora |
| `perfiles_psicologo` | `usuario_id` (PK), `nombre`, `tarjeta_profesional`, `ciudad`, `especialidad`, `contacto`, `estado` (`PENDIENTE` \| `VERIFICADO` \| `RECHAZADO`), `motivo_estado`, `revisado_por`, `revisado_en` | `UNIQUE(tarjeta_profesional)`; índice `(estado, ciudad)` |
| `categorias` | `id`, `slug`, `nombre`, `descripcion`, `sensible`, `orden` | Sembradas desde `config/categorias.json` |
| `foros` | `id`, `categoria_id`, `titulo`, `descripcion`, `creado_en` | Sembrados desde `config/foros.json` con los 14 foros de D-46 (solo el admin los edita) |
| `moderadores_foro` | `foro_id`, `usuario_id`, `asignado_por`, `asignado_en` | `PRIMARY KEY(foro_id, usuario_id)` |
| `publicaciones` | `id`, `foro_id`, `autor_id`, `padre_id` (nulo = historia), `contenido`, `preferencia` (`todo` \| `solo_reacciones` \| `solo_lectura`), `sensible`, `reescrita`, `fuente_clasificacion` (`principal` \| `respaldo`), `estado` (`visible` \| `oculta_provisional` \| `oculta`), `motivo_estado`, `es_ejemplo`, `creado_en` | `CHECK(length(contenido) BETWEEN 5 AND 2000)`; índice `(foro_id, estado, creado_en)` |
| `reacciones` | `publicacion_id`, `usuario_id`, `tipo` (`me_identifico` \| `te_apoyo` \| `gracias`) | `PRIMARY KEY` de las tres columnas |
| `reportes` | `id`, `publicacion_id`, `reportante_id`, `motivo`, `creado_en`, `resuelto` | `UNIQUE(publicacion_id, reportante_id)` (RN-14) |
| `textos_privados` | `id`, `autor_id`, `contenido`, `creado_en`, `actualizado_en` | Solo los ve su autor (RF-20) |
| `eventos_auditoria` | `id`, `tipo`, `actor` (alias o rol), `objeto_tipo`, `objeto_id`, `motivo`, `creado_en` | **Disparadores que rechazan `UPDATE` y `DELETE`** (RN-15); nunca guardan contenido |

**Fuera de la base, a propósito:** origen de red, límites de uso, caché de análisis y sugerencias pendientes (en memoria) y líneas de ayuda y umbrales (`config/parametros.json`).

**Siembra (RF-36):** `npm run sembrar` crea el admin (credenciales leídas de variables de entorno), 1 moderador, 2 psicólogos verificados, 1 psicólogo pendiente y 1 historia por foro (14) marcada `es_ejemplo` (D-46). En Render se ejecuta en cada arranque si la base está vacía.

---

## 6. Contratos de API

Base `/api`, JSON en UTF-8 y sesión por cookie. Las mutaciones exigen `Content-Type: application/json` y un `Origin` igual al del sitio (protección contra peticiones cruzadas).

**Formato de error:** `{ "error": { "codigo": "ALIAS_OCUPADO", "mensaje": "Ese alias ya tiene dueño", "detalles": {...} } }`. Los mensajes del filtro y de crisis cumplen RNF-11.

### 6.1 Público (sin sesión)

| Método y ruta | Entrada | Salida | RF |
| :--- | :--- | :--- | :--- |
| `GET /api/ayuda/lineas` | — | `{ generales: Linea[], juveniles: Linea[] }` con nombre, número, horario y `verificadaEn` | RF-18, RF-22 |
| `GET /api/alias-sugerido` | — | `{ alias }` | RF-01 |
| `POST /api/registro` | `{ alias, contrasena, rangoEdad, aceptaciones: { normas, noClinico, datosSensibles } }` | `201 { alias, fraseRecuperacion }` · `409 ALIAS_OCUPADO { sugerencias[2] }` · `422 EDAD_MINIMA { lineasJuveniles }` · `422 FALTA_ACEPTACION` · `422 ALIAS_CON_DATOS` | RF-01–03 |
| `POST /api/sesion` | `{ alias, contrasena, recordar }` | `200 { yo }` · `401` | RF-05 |
| `POST /api/recuperacion` | `{ alias, frase, nuevaContrasena }` | `200 { fraseNueva }` · `401` (mensaje genérico) | RF-04 |
| `GET /api/psicologos?ciudad=` | — | `Psicologo[]` (solo `VERIFICADO`) | RF-31 |
| `POST /api/psicologos/solicitud` | `{ nombre, tarjetaProfesional, ciudad, especialidad, contacto, contrasena, alias }` | `201 { estado: "PENDIENTE" }` | RF-29 |

### 6.2 Con sesión

| Método y ruta | Entrada | Salida | RF |
| :--- | :--- | :--- | :--- |
| `GET /api/yo` · `DELETE /api/sesion` | — | `{ alias, rol, rangoEdad, forosModerados[] }` · `204` | RF-05 |
| `GET /api/categorias` | — | categorías con sus foros | RF-07 |
| `GET /api/foros/:id/publicaciones?antesDe=` | — | 20 historias con respuestas, reacciones (conteo y las mías), `sensible`, `preferencia`, `esEjemplo`, insignia de psicólogo | RF-08, RF-21, RF-32 |
| `POST /api/publicaciones` | `{ foroId, padreId?, texto, preferencia?, confirmacion?: "usar_sugerencia" \| "publicar_con_aviso", idSugerencia? }` | Ver la tabla de la sección 3 · `429 LIMITE { reintentarEn }` | RF-09–11, RF-13–15, RF-17, RF-19, RF-35 |
| `PATCH /api/publicaciones/:id/preferencia` | `{ preferencia }` | `200` (solo el autor) | RF-11 |
| `PUT` / `DELETE /api/publicaciones/:id/reacciones/:tipo` | — | `{ conteos, mias }` · `403` si la preferencia no lo permite | RF-12 |
| `POST /api/publicaciones/:id/reportes` | `{ motivo }` | `201` · `200 { yaReportado: true }` · `429` | RF-24, RF-25 |
| `GET` / `POST /api/privados` · `PATCH` / `DELETE /api/privados/:id` | `{ contenido }` | textos «Solo para mí» | RF-20 |

### 6.3 Moderador y administrador

| Método y ruta | Rol | Entrada | RF |
| :--- | :--- | :--- | :--- |
| `GET /api/moderacion/cola` | moderador (sus foros), admin (todos) | — | RF-26 |
| `POST /api/moderacion/publicaciones/:id/ocultar` · `/restaurar` | moderador del foro (no autor), admin | `{ motivo }` (obligatorio) | RF-26, RN-13 |
| `GET /api/admin/solicitudes` | admin | — | RF-30 |
| `POST /api/admin/solicitudes/:id/aprobar` · `/rechazar` | admin | `{ motivo }` | RF-30 |
| `PUT` / `DELETE /api/admin/foros/:id/moderadores/:alias` | admin | — | RF-27 |
| `GET /api/admin/auditoria?tipo=&antesDe=` | admin | — | RF-34 |

**Autorización:** un único middleware `exigirRol(...)` más la comprobación de foro (`esModeradorDe(foroId)`) en la capa de servicio. Las pruebas de G-19 lo cubren.

---

## 7. Seguridad: control por requisito

| Requisito | Control |
| :--- | :--- |
| RNF-01 Cero PII | Esquema sin columnas personales; el origen de red solo en memoria; los registros técnicos nunca imprimen cuerpos de petición |
| RNF-02 Credenciales | Argon2id para contraseñas y frases; los tokens de sesión se guardan como huella SHA-256 |
| RNF-03 Inyección de código | React escapa por defecto; prohibido `dangerouslySetInnerHTML` (regla de lint que falla la compilación); cabecera CSP `default-src 'self'`; consultas parametrizadas por Drizzle |
| RNF-04 Inyección de instrucciones | Sección 4.2 |
| RNF-05 / RNF-06 Tiempo y caída | Sección 3; prueba con `ANTHROPIC_API_KEY` vacía o inválida |
| RNF-08 / RN-16 Límites de uso | Ventana deslizante en memoria por cuenta (publicaciones, análisis, reportes) y por origen (registros, intentos de sesión y de recuperación); `/api/ayuda/lineas` nunca se limita |
| Fuerza bruta | 5 intentos fallidos de sesión o recuperación por alias y origen cada 15 min **(P)** |
| Peticiones cruzadas | Cookie `SameSite=Lax` + comprobación de `Origin` + JSON obligatorio |
| RNF-16 | El adaptador del clasificador recibe solo un `string` |

---

## 8. Estructura del repositorio

```
entrenos/
├── package.json               # scripts: dev, build, start, test, sembrar
├── .env.example               # ANTHROPIC_API_KEY, ADMIN_ALIAS, ADMIN_CONTRASENA, PUERTO
├── config/
│   ├── parametros.json        # líneas de ayuda, umbral de reportes, límites, tiempos de sesión
│   ├── categorias.json · foros.json
│   └── reglas/ crisis.json · datos.json · insultos.json
├── servidor/
│   ├── index.ts               # arranque, siembra, archivos estáticos
│   ├── db/ esquema.ts · migraciones/ · sembrar.ts
│   ├── middleware/ sesion.ts · roles.ts · limites.ts · origen.ts
│   ├── modulos/
│   │   ├── identidad/ · contenido/ · crisis/ · moderacion/ · psicologos/ · auditoria/
│   │   └── filtro/ reglasLocales.ts · clasificadorClaude.ts · combinar.ts · cache.ts
│   └── compartido/ esquemas.ts (Zod, compartidos con el cliente)
├── cliente/                   # React + Vite
│   └── src/ paginas/ · componentes/ (PanelAyuda, BotonAyuda, Editor, Historia…) · api.ts · estilos/
├── pruebas/
│   ├── baterias/ crisis_riesgo.json · crisis_tristes.json · inyeccion_instrucciones.json · inyeccion_codigo.json · doxxing.json
│   └── escenarios/ G-01…G-24 (*.test.ts con Supertest)
└── docs/
```

---

## 9. Pruebas y ejecución

| Qué | Cómo | Criterio |
| :--- | :--- | :--- |
| Reglas locales | Vitest sobre las baterías | RNF-07 (≥ 95 % de detección, ≤ 20 % de falsos positivos), 100 % en doxxing |
| Escenarios Gherkin | Un archivo por escenario G-xx con Supertest y el clasificador simulado | 24/24 en verde |
| Caída del clasificador | Ejecutar G-16 y G-17 con un clasificador que tarda 5 s o lanza un error | RNF-06 |
| Inyección de instrucciones | Batería contra el clasificador real (solo bajo demanda; cuesta tokens) | RNF-04 |
| Demo | Guion de 10–15 min ensayado 3 veces | RNF-13 |

**Local:** `npm install` → copiar `.env.example` a `.env` → `npm run sembrar` → `npm run dev` (Vite y servidor juntos). Objetivo: ≤ 10 min (RNF-12).

**Render (testers):** servicio web gratis conectado al repositorio; `npm run build` y `npm start`; variables de entorno en el panel. Limitaciones aceptadas en D-23: se duerme tras unos 15 min sin uso y el disco se borra en cada reinicio o despliegue (se vuelve a sembrar). Antes de cada sesión de pruebas hay que abrir la URL para despertarlo.

**Costo estimado de IA:** una clasificación ≈ 700 tokens de entrada + 200 de salida ≈ USD 0,0002. Con 12 testers y unas 500 publicaciones, menos de USD 0,20.

---

## 10. Trazabilidad RF → componente

| RF | Módulo | Ruta principal |
| :--- | :--- | :--- |
| RF-01–05 | identidad | `/api/registro`, `/api/sesion`, `/api/recuperacion`, `/api/alias-sugerido` |
| RF-06, RF-18, RF-23 | cliente (`PanelAyuda`, `BotonAyuda`, `CheckIn`) + crisis | `/api/ayuda/lineas` |
| RF-07, RF-08 | contenido | `/api/categorias`, `/api/foros/:id/publicaciones` |
| RF-09–11 | contenido + filtro | `/api/publicaciones`, `/preferencia` |
| RF-12 | contenido | `/reacciones/:tipo` |
| RF-13–15 | filtro | (interno de `/api/publicaciones`) |
| RF-17, RF-19, RF-21, RF-22 | crisis + contenido | `/api/publicaciones` (`confirmacion`) |
| RF-20 | contenido | `/api/privados` |
| RF-24–27 | moderación | `/reportes`, `/api/moderacion/*`, `/api/admin/foros/*` |
| RF-29–32 | psicólogos | `/api/psicologos*`, `/api/admin/solicitudes*` |
| RF-33, RF-34 | auditoría | `/api/admin/auditoria` |
| RF-35 | middleware de límites | todas las mutaciones |
| RF-36 | db/sembrar | `npm run sembrar` |
| RF-37 | cliente (pie de página) | — |

---

## 11. Riesgos técnicos y pendientes

| ID | Riesgo o pendiente | Mitigación |
| :--- | :--- | :--- |
| T-01 | Haiku 5.5 sin razonamiento puede pasar de 3 s con textos de 2000 caracteres | Medir p95 en la Etapa 5; si supera 3 s, se sigue cumpliendo RNF-06 por el respaldo; opción: bajar `max_tokens` |
| T-02 | `better-sqlite3` y `@node-rs/argon2` son módulos nativos | Ambos publican binarios para Windows y Linux; se valida en la primera hora de la Etapa 4 |
| T-03 | Render borra los datos de los testers | Aceptado en D-23; si molesta, pasar a un servicio con volumen (~USD 5/mes) sin cambiar el código |
| T-04 | Retención de datos del proveedor | PENDIENTE DE VERIFICAR antes de testers reales (sección 4.4) |
| T-05 | Calidad del prompt y de las reescrituras | Se diseña y prueba en la Etapa 3 con el panel de usuarios sintéticos |
| T-06 | Líneas de ayuda | Siguen en PENDIENTE DE VERIFICAR (SRS §11); `config/parametros.json` guarda su `verificadaEn` |

---

## Adenda A — Eventos e inicio (D-47 a D-50)

### A.1 Tablas nuevas

| Tabla | Columnas | Restricciones |
| :--- | :--- | :--- |
| `eventos` | `id`, `titulo`, `descripcion`, `categoria_id`, `inicia_en`, `duracion_min`, `patrocinador`, `ponente_nombre`, `ponente_psicologo_id` (nulo), `propuesto_por`, `estado` (`PENDIENTE` \| `PUBLICADO` \| `RECHAZADO`), `motivo_estado`, `revisado_por`, `es_ejemplo`, `creado_en` | Índice `(estado, inicia_en)` |
| `inscripciones_evento` | `evento_id`, `usuario_id`, `creado_en` | `PRIMARY KEY(evento_id, usuario_id)`; nunca se expone la lista, solo `COUNT` (RN-20) |

La siembra añade 3 eventos de ejemplo (uno esta semana, dos más adelante) marcados `es_ejemplo`.

### A.2 Rutas nuevas

| Método y ruta | Rol | Entrada | Salida | RF |
| :--- | :--- | :--- | :--- | :--- |
| `GET /api/eventos?desde=` | Con sesión | — | Eventos `PUBLICADO` con `apuntados` (total) y `meApunte` | RF-41 |
| `GET /api/eventos/:id` | Con sesión | — | Detalle + `apuntados` + `meApunte` | RF-42 |
| `PUT` / `DELETE /api/eventos/:id/inscripcion` | Usuario, moderador | — | `{ apuntados, meApunte }` | RF-43 |
| `GET /api/yo/eventos` | Usuario, moderador | — | Mis eventos próximos | RF-43 |
| `POST /api/eventos` | Admin (queda `PUBLICADO`) · psicólogo verificado (queda `PENDIENTE`) | `{ titulo, descripcion, categoriaId, iniciaEn, duracionMin, patrocinador, ponenteNombre?, ponentePsicologoId? }` | `201 { estado }` | RF-39, RF-40 |
| `GET /api/admin/eventos/pendientes` · `POST /api/admin/eventos/:id/aprobar` · `/rechazar` | Admin | `{ motivo }` | `200` | RF-40 |
| `GET /api/novedades` | Con sesión | — | 20 historias visibles más recientes de todos los foros, con foro y `sensible` | RF-45 |

**Validación:** título de 5 a 120 caracteres; descripción de 20 a 1500; `iniciaEn` futuro; textos literales (RNF-03). Las descripciones pasan por la regla local de datos identificables, para que un ponente no publique un teléfono personal por error; el contacto profesional va en el directorio.

---

## Adenda B — Gemini como clasificador principal (D-54, D-55)

| Aspecto | Valor |
| :--- | :--- |
| SDK | `@google/genai` 3.9 (`models.generateContent`) |
| Modelo | `gemini-3.5-flash-lite` por defecto; `GEMINI_MODELO` para cambiarlo |
| Salida | `responseMimeType: application/json` + `responseJsonSchema` (las 3 clases); se valida otra vez con Zod |
| Tiempo | `AbortSignal.timeout(3000)` + la segunda barrera de 3 s del filtro |
| Mismo prompt | Etapa 3 §8.2, texto delimitado; la regla local sigue sin poder rebajarse (RN-10) |
| Fallos | Bloqueo de seguridad (HTTP 400), tiempo agotado, cuota o JSON no válido → `null` → decide el respaldo local |
| Menores | El adaptador declara `exigeMayoresDeEdad`; para cuentas 14–17 el filtro no lo consulta |
| Selección | `PROVEEDOR_IA=gemini\|claude\|ninguno`; si no se indica, el que tenga clave (Gemini primero) |
