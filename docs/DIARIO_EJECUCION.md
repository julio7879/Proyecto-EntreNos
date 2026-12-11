# Diario de ejecución — EntreNos

Una entrada por jornada (Plan de ejecución §4). Las horas reales se anotan cuando la jornada la hace el desarrollador. Si una jornada se ejecuta en una sesión asistida por IA, se indica así y no se inventan horas.

---

## J1 — Cimientos e identidad · 2026-12-10

**Ejecución:** sesión asistida por IA (Claude Code). Horas de desarrollador: no aplica. Estimación del plan: 8 h.

### Hecho

| Tarea | RF | Estado | Evidencia |
| :--- | :--- | :--- | :--- |
| T1 Andamiaje | — | ✔ | `npm run dev`, `build`, `start`, `test`, `typecheck`; prueba que prohíbe HTML crudo en la interfaz (RNF-03); cabeceras de seguridad y `noindex` (D-42) |
| T2 Esquema, migraciones y siembra | RF-07 (datos) | ✔ | 13 tablas (incluye las de eventos de la Adenda A); disparadores que impiden editar o borrar la auditoría (RN-15); `npm run sembrar` idempotente con las 5 categorías y los 14 foros de D-46 |
| T3 Estilos, plantilla y ayuda | RF-37, base de RF-18 | ✔ | Paleta de la Etapa 3; «Saltar al contenido»; pie con aviso legal; botón «Necesito ayuda ahora» en todas las pantallas; panel con líneas desde la API y copia empaquetada |
| Registro anónimo en 3 pasos | RF-01 | ✔ | G-01, G-02, G-03 |
| Rango de edad y bloqueo de menores de 14 | RF-02 | ✔ | G-04 |
| Frase de recuperación | RF-03 | ✔ | G-01 |
| Sesión (30 min de inactividad / 30 días con «recordar») | RF-05 | ✔ | Pruebas con reloj simulado |

**Pruebas:** 17 en verde (`npm test`). Recorrido manual en el navegador: portada → panel de ayuda sin sesión (G-15, visual) → registro 14–17 → frase → inicio → panel con líneas juveniles primero → salir → entrar con el alias en minúsculas → condiciones a 360 px sin desplazamiento horizontal.

### Riesgo T-02 (módulos nativos en Windows)

`better-sqlite3` y `@node-rs/argon2` instalaron y funcionaron a la primera. No hizo falta el plan B.

### Hallazgos y correcciones

1. **El control de origen rechazaba el registro en desarrollo.** El proxy de Vite reescribía la cabecera `Host`. Se corrigió con `changeOrigin: false`; el control (RT-10) no se relajó.
2. **CSP con `upgrade-insecure-requests`** rompería una ejecución local por HTTP; ahora solo se envía en producción.
3. **Botón de ayuda partido en 2 líneas en móvil:** corregido con `white-space: nowrap`.

### Desviaciones frente a lo aprobado

- **Lista de la frase de recuperación:** el insumo 4 de la Etapa 2 pedía al menos 2048 palabras; se usaron **516** (≈ 45 bits con 5 palabras). Con Argon2id y el límite de intentos de RF-35 (J4), un ataque en línea o con la base robada sigue siendo inviable. Si el dueño del producto prefiere 2048, ampliar la lista cuesta unos 30 min.
- **Versiones más nuevas que las previstas:** Zod 4, Vite 8, TypeScript 7, Vitest 5, React 19 y React Router 7. Sin incidencias.

### Pendiente para J2

Foros y filtro: RF-07 (navegación), RF-08, RF-09 y RF-13 (reglas locales primero, luego Claude Haiku 5.5). Hace falta la clave de la API de Anthropic en `.env` (tarea del dueño del producto).

**Colchón restante:** 5,0 h (sin usar).

### Rediseño visual tras J1 (D-51)

A pedido del dueño del producto se revisó el diseño con la skill `frontend-design` de Anthropic. La skill cataloga la paleta aprobada en D-32 (crema + terracota) como un cliché de IA, y el dueño eligió la dirección **«Patio»**: regla 60-30-10 con neblina, helecho y maracuyá, Literata para historias y títulos, y Atkinson Hyperlegible Next para la interfaz, todas alojadas en el proyecto. Portada nueva con una historia de ejemplo como elemento central; registro y entrada a dos columnas con el panel «Lo que nunca te pediremos». Contrastes verificados (todos ≥ 4,5:1 en texto). Revisado en el navegador a 1280 px y 375 px sin desplazamiento horizontal. Detalle en la Adenda B de la Etapa 3.

### Profundidad visual (D-52)

El dueño del producto encontró «Patio» demasiado básico y pidió imágenes translúcidas de fondo. Se aclaró RN-02 (las imágenes prohibidas son las de los usuarios) y se añadieron ilustraciones propias en SVG: arco de patio con helechos y luz de tarde en la portada, sombras de hojas translúcidas en el fondo, cabecera y tarjetas de vidrio, y el panel lateral con forma de arco. Revisado a 1280 px y 375 px sin desplazamiento horizontal; animación desactivada con movimiento reducido.

---

## J2 — Foros y filtro · 2026-12-10

**Ejecución:** sesión asistida por IA (Claude Code). Horas de desarrollador: no aplica. Estimación del plan: 8 h.

### Hecho

| Tarea | RF | Estado | Evidencia |
| :--- | :--- | :--- | :--- |
| Inicio con categorías y foros | RF-07 | ✔ | 5 categorías, 14 foros (D-46), conteo de historias |
| Lectura de foro | RF-08 | ✔ | Más reciente primero, paginación de 20, «Ejemplo», plegado de sensibles, sin identificador del autor |
| Publicar historia | RF-09 | ✔ | G-21 (texto literal), 5–2000 caracteres, solo cuentas de usuario |
| Filtro: normalización, reglas locales, adaptador de Claude Haiku 5.5, combinación, post-validación, caché de 10 min | RF-13 | ✔ | G-09, G-10, G-16, G-17 (servidor) y baterías |

**Pruebas:** 43 en verde. **Baterías locales (RNF-07):** 40/40 frases de riesgo detectadas y 0/40 falsos positivos en frases tristes, incluidas «este parcial me mata», «me corté el pelo» y «me muero de la vergüenza».

**Recorrido en el navegador** (sin clave de la API, solo el respaldo local): historia segura publicada; insulto retenido con «¿Lo decimos así?» y el texto conservado; texto de riesgo → panel de ayuda inmediato con las líneas juveniles primero (cuenta 14–17) y el texto intacto detrás.

### Decisiones técnicas

- **Crisis local sin consultar a Claude:** responde de inmediato y no envía el texto fuera (RNF-05, RNF-16).
- **Doble barrera de 3 s:** el límite del SDK y un `Promise.race` dentro del filtro.
- **Haiku 5.5 con `thinking: disabled` y `effort: low`:** menor latencia; la salida se valida con Zod (`messages.parse`).
- **Sin respaldo de otro modelo ante un rechazo:** Haiku 5.5 no lo tiene; un rechazo se trata como «sin respuesta» y decide la regla local.
- **Auditoría mínima ya activa:** «filtro activado», «crisis detectada», «respaldo local usado», nunca con el texto. Adelanta parte de RF-33 (J5).

### Advertencias

- **Las baterías y las reglas las escribió la misma sesión:** el 100 % puede estar inflado. La validación independiente llega en J7, con Claude real y el panel sintético.
- **Claude no se probó contra la API real:** falta `ANTHROPIC_API_KEY`. Las pruebas usan un clasificador simulado; el adaptador compila contra el SDK 1.20.0.

### Pendiente para J3

Detección de datos identificables (RF-15), tarjeta completa de sugerencia con «Usar sugerencia» y «Descartar» (RF-14), decisión tras la crisis (RF-19), «Solo para mí» (RF-20), aviso de contenido sensible (RF-21) y líneas desde la configuración por rango (RF-22, ya funcionando en lo básico).

**Colchón restante:** 5,0 h (sin usar).
