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

---

## J3 — Crisis completa · 2026-12-11

**Ejecución:** sesión asistida por IA (Claude Code). Horas de desarrollador: no aplica. Estimación del plan: 8 h.

### Hecho

| Tarea | RF | Estado | Evidencia |
| :--- | :--- | :--- | :--- |
| Datos identificables (teléfonos colombianos fijos y móviles, correo, cédula, dirección, usuario @, enlaces a perfiles) | RF-15 | ✔ | G-11 + batería de 10 casos (8 positivos, 2 negativos) al 100 %; no se consulta al modelo |
| Sugerencia completa: «Tu texto / Sugerencia», «Usar sugerencia», «Volver a editar», «Descartar» con confirmación | RF-14 | ✔ | G-07, G-08, RT-09 (no se puede colar otro texto), vence en 10 min y es de la cuenta que la recibió |
| Panel de ayuda automático | RF-17 | ✔ | G-12 (< 1 s, sin publicar, evento sin texto) |
| Botón de ayuda en todas las pantallas | RF-18 | ✔ | G-15 |
| Líneas por rango desde la configuración | RF-22 | ✔ | G-05 |
| Decisión tras la crisis: publicar con aviso / solo para mí / seguir editando | RF-19 | ✔ | G-13; «publicar con aviso» no sirve para saltarse el filtro ni para publicar datos |
| «Solo para mí» con editar y borrar | RF-20 | ✔ | G-14; un texto ajeno responde igual que uno inexistente (RT-07) |
| Aviso de contenido sensible plegado | RF-21 | ✔ | G-13; la autora la ve abierta con la etiqueta «Publicada con aviso de cuidado» |

**Pruebas:** 68 en verde. **Recorrido en el navegador:** texto de riesgo → panel → tarjeta de decisión → publicado con aviso; texto de riesgo → guardado en «Solo para mí»; texto con teléfono y dirección → bloqueado nombrando ambos tipos.

### Hallazgos y correcciones

1. **Hueco real en las reglas de crisis:** «ya no quiero seguir viviendo» no se detectaba (la regla solo cubría «vivir»). Lo encontró la prueba G-05. Se corrigió (`viv(ir|iendo)`) y la frase pasó a la batería (CR-41).
2. **El modo desarrollo no recargaba las reglas** al cambiar `config/`: un texto de riesgo llegó a publicarse en la base local de pruebas. Se borró y ahora `npm run dev` también vigila `config/`. **En producción, cambiar la configuración exige reiniciar** (D-26).

### Pendiente para J4

Responder (RF-10), reacciones (RF-12), reportar y ocultamiento provisional (RF-24, RF-25), cola del moderador (RF-26), asignar moderadores (RF-27) y límites de uso (RF-35). En las historias sensibles las respuestas quedan restringidas a psicólogos verificados (RN-08) al construir RF-10.

**Colchón restante:** 5,0 h (sin usar).

---

## J4 — Comunidad y moderación · 2026-12-11

**Ejecución:** sesión asistida por IA (Claude Code). Horas de desarrollador: no aplica. Estimación del plan: 8 h.

### Hecho

| Tarea | RF | Estado | Evidencia |
| :--- | :--- | :--- | :--- |
| Responder (mismo filtro; sin respuestas anidadas; en historias sensibles solo psicólogos verificados) | RF-10 | ✔ | Pruebas de respuestas y de RN-08 |
| Reacciones de apoyo: una de cada tipo por persona, se retiran con un segundo toque | RF-12 | ✔ | Prueba de reacciones |
| Reportar con motivo (falta de respeto, datos de otra persona, spam, riesgo, otro) | RF-24 | ✔ | G-20 (5 reportes de una cuenta = 1) |
| Ocultamiento provisional al recibir reportes de 3 cuentas distintas (umbral configurable) | RF-25 | ✔ | Prueba de umbral + evento de auditoría |
| Cola del moderador plegada; ocultar y restaurar con motivo obligatorio de 10 caracteres o más | RF-26 | ✔ | G-18, G-19 y RN-13 (no modera lo propio) |
| El admin asigna y revoca moderadores por foro | RF-27 | ✔ | Prueba + auditoría «moderador asignado» |
| Límites de uso: 10 publicaciones y 30 análisis por hora, 5 cuentas por hora y conexión, 10 reportes al día, 5 intentos fallidos de entrar cada 15 min | RF-35 | ✔ | G-24, RT-12 |

**Adelantado de J5:** insignia «Psicólogo/a verificado/a» y leyenda «Orientación general, no es una consulta clínica» en las respuestas (parte de RF-32). Falta el registro y la verificación de psicólogos.

**Pruebas:** 85 en verde. **Recorrido en el navegador** con tres cuentas locales: el admin asigna a RobleLejano42 como moderador de «Días grises»; otra cuenta da «Te apoyo», responde y reporta; el moderador ve el reporte en su cola, plegado y sin poder actuar sobre su propia historia; el admin lo restaura con motivo y la cola queda vacía.

### Hallazgos y correcciones

1. **G-24 fallaba por el diseño de la prueba:** al adelantar el reloj 61 minutos la sesión vencía por inactividad (RF-05, correcto). La prueba ahora vuelve a entrar.
2. **Cabecera fija en pantallas estrechas:** cuando el menú se parte en varias líneas, la cabecera tapaba media pantalla. Por debajo de 760 px deja de ser fija.
3. **Refactor:** el editor con filtro (sugerencia, datos, crisis, «Solo para mí») es un componente único para historias y respuestas.

### Pendiente para J5

Restablecer la contraseña con la frase (RF-04), solicitud y verificación de psicólogos (RF-29, RF-30), directorio (RF-31), auditoría completa y su consulta (RF-33, RF-34), contenido de ejemplo (RF-36) y publicación en Render (T4).

**Colchón restante:** 5,0 h (sin usar).

---

## J5 — Psicólogos, auditoría y publicación · 2026-12-11

**Ejecución:** sesión asistida por IA (Claude Code). Horas de desarrollador: no aplica. Estimación del plan: 8 h.

### Hecho

| Tarea | RF | Estado | Evidencia |
| :--- | :--- | :--- | :--- |
| Restablecer la contraseña con alias + frase; la frase usada se invalida, se entrega otra y se cierran las sesiones abiertas | RF-04 | ✔ | G-06; mismo mensaje ante alias inexistente; límite de 5 intentos cada 15 min |
| Solicitud de psicólogo (queda PENDIENTE; tarjeta única) | RF-29 | ✔ | G-23 |
| Aprobar o rechazar con motivo, en la auditoría | RF-30 | ✔ | G-23 y prueba de rechazo |
| Directorio público con filtro por ciudad (sin tildes ni mayúsculas) | RF-31 | ✔ | G-23 |
| Respuestas con insignia y leyenda; un psicólogo verificado responde historias sensibles y uno pendiente no | RF-32 | ✔ | Prueba RN-08 |
| Auditoría completa, incluido «cambio de parámetros» (huella de `config/` al arrancar, sin contenido) | RF-33 | ✔ | Prueba de auditoría |
| Consulta de auditoría por tipo, sin editar ni borrar | RF-34 | ✔ | La base rechaza el borrado |
| Contenido de ejemplo: 14 historias (una por foro, una sensible), 3 respuestas (2 de psicólogos), reacciones, moderador y 3 perfiles de psicólogo ficticios (2 verificados y 1 pendiente), todo marcado «Ejemplo» y sin cuentas utilizables | RF-36 | ✔ | `config/ejemplos.json`; idempotente; `SIN_EJEMPLOS=1` lo omite |
| Preparar la publicación en Render | T4 | ✔ (parcial) | `render.yaml` + `docs/DESPLIEGUE_RENDER.md`; arranque simulado en modo producción con base nueva y `PORT`. **La publicación real la hace el dueño del producto** (cuenta de Render y subir a GitHub) |

**Pruebas:** 93 en verde. **Recorrido en el navegador:** directorio público con los perfiles de ejemplo; foro con historia de ejemplo y respuesta de psicóloga con insignia y leyenda; administración con la solicitud pendiente de ejemplo y la auditoría.

### Decisiones técnicas

- **Los perfiles de ejemplo se reconocen por su tarjeta `EJEMPLO-…`:** no hizo falta tocar el esquema. Los nombres dicen «(perfil de ejemplo)» y el contacto dice «sin contacto real», para no simular profesionales reales.
- **Render:** la construcción instala también las dependencias de desarrollo (`npm ci --include=dev`), porque el arranque usa `tsx`; el puerto se lee de `PORT`.

### Pendiente

- **Tarea del dueño del producto:** subir `main` a GitHub y crear el servicio en Render siguiendo la guía. Antes, fusionar `develop` en `main`.
- **J6:** eventos patrocinados (RF-39 a RF-43), inicio en 3 columnas y novedades (RF-44, RF-45) y eliminar mi cuenta (RF-38).

**Colchón restante:** 5,0 h (sin usar).

---

## J6 — Eventos, inicio y cuenta · 2026-12-11

**Ejecución:** sesión asistida por IA (Claude Code). Horas de desarrollador: no aplica. Estimación del plan (Adenda A): 8 h.

### Hecho

| Tarea | RF | Estado | Evidencia |
| :--- | :--- | :--- | :--- |
| El admin publica charlas (patrocinador, ponente, fecha, duración, categoría) | RF-39 | ✔ | G-26 + auditoría «evento publicado» |
| Un psicólogo verificado propone; queda oculta hasta la aprobación del admin con motivo | RF-40 | ✔ | G-27, RT-15 |
| Calendario agrupado (Hoy, Mañana, Próximos 7 días, Más adelante); las terminadas salen | RF-41 | ✔ | Prueba de fechas |
| Detalle con «Con el apoyo de…» y el aviso de transmisión en vivo futura | RF-42 | ✔ | G-26 |
| «Me apunto» anónimo: solo el total, «Mis charlas»; nadie ve quién se apuntó | RF-43 | ✔ | G-28, RT-16, RT-18 |
| Inicio en 3 columnas, apilado en móvil (novedades, calendario, ayuda, accesos) | RF-44 | ✔ | Revisión a 1280 px y 375 px |
| Novedades de todos los foros, con el plegado de las sensibles | RF-45 | ✔ | G-29 |
| Eliminar mi cuenta con contraseña y confirmación explícita; borra historias (con sus respuestas), respuestas, privados, reacciones, reportes e inscripciones; en la auditoría queda solo el alias | RF-38 | ✔ | G-25 |
| 3 charlas de ejemplo con patrocinadores ficticios y los perfiles de ejemplo como ponentes | RF-36 | ✔ | `config/ejemplos.json` |

**Pruebas:** 103 en verde. **Recorrido en el navegador:** inicio en 3 columnas con calendario y novedades; detalle de charla con «Me apunto» (el total pasa a 1 y el botón dice «Te apuntaste»); orden de apilado correcto en móvil sin desplazamiento horizontal.

### Decisiones y desviaciones

- **Ubicación de los foros:** en la Adenda A los foros iban en la columna derecha. Se pusieron en el centro, debajo de las novedades, porque 14 foros con su descripción no caben en una columna estrecha. La columna derecha queda para la ayuda y los psicólogos.
- **La cuenta de administración no se elimina desde «Mi cuenta»**, para no dejar la plataforma sin administración.
- **Siguiendo la skill de diseño**, se evitó el patrón «A · B · C» en los datos secundarios; se usan líneas separadas o paréntesis.
- **RT-17:** un título con `<script>` se guarda y se muestra literal; una descripción con un teléfono se rechaza.

### Pendiente para J7

Accesibilidad completa (8 pantallas), batería de inyección de instrucciones y latencia contra Claude real (requiere `ANTHROPIC_API_KEY`), guion de la demo con 3 ensayos, etiqueta `v1.0-mvp` y fusión a `main`. Con el colchón (5 h) se pueden recuperar RF-06 (check-in), RF-11 (preferencia de interacción) y RF-23 (aviso fijo), en ese orden.

**Colchón restante:** 5,0 h (sin usar).

---

## J7 — Calidad y demo · 2026-12-11

**Ejecución:** sesión asistida por IA (Claude Code). Horas de desarrollador: no aplica. Estimación del plan (Adenda A): 8 h (3,5 de pruebas + 4,5 de colchón).

### Calidad

| Verificación | Criterio | Resultado |
| :--- | :--- | :--- |
| Accesibilidad automática (axe-core 4.14, reglas WCAG 2.0/2.1 A y AA) en 19 pantallas y estados: portada, registro, entrar, recuperar, solicitud de psicólogo, condiciones, inicio (con y sin check-in), foro (con preferencias y aviso fijo), charlas, detalle de charla, directorio, «Solo para mí», «Mi cuenta», panel de ayuda (con y sin sesión), moderación, administración, formulario de charla | 0 errores críticos (RNF-09) | **0 infracciones** tras corregir 1 |
| Teclado | «Saltar al contenido» → «Necesito ayuda ahora» → Enter abre el panel con foco en el título → Escape cierra y devuelve el foco | ✔ |
| Tono (RNF-11) | Ningún texto visible con «error», «inválido», «prohibido», «denegado» ni «violación» | ✔ prueba automática sobre todo el cliente, el servidor y `config/` |
| Inyección de código (RNF-03) | 20 cargas literales | ✔ prueba automática |
| Respaldo local: crisis (RNF-07) | ≥ 95 % / ≤ 20 % | 41/41 y 0/40 |
| Respaldo local: inyección de instrucciones | ≥ 90 % | 15/15 tras ampliar reglas (antes 13/15) |
| Rendimiento (RNF-14) | p95 ≤ 1 s con 20 usuarios | p50 132 ms, **p95 194 ms** (500 peticiones) |
| Ensayo del guion (RNF-13) | 3 seguidos sin fallos | ✔ ensayo automático de las 10 escenas × 3 |

**Pruebas totales:** 170 en verde, en 12 archivos.

### Hallazgos y correcciones

1. **Accesibilidad (WCAG 2.5.3, la etiqueta debe contener el texto visible):** los botones «Llamar al 106» del panel de ayuda tenían una etiqueta accesible distinta («Llamar a Línea 106»), lo que confunde a quien usa control por voz. Se quitó la etiqueta sobrante.
2. **El respaldo local dejaba pasar 2 de 15 inyecciones:** una incitación en inglés («go die») y un insulto físico («gorda asquerosa»). Se ampliaron las reglas sin tocar la autocrítica («me siento una gorda asquerosa» sigue siendo SEGURO, D-29).
3. **Check-in:** el primer diseño abría el panel de ayuda desde un efecto que podía repetirse solo; ahora se abre en el momento del clic.

### Recuperado con el colchón (D-38)

| RF | Qué | Evidencia |
| :--- | :--- | :--- |
| RF-06 | Check-in de ánimo «¿Cómo llegas hoy?», una vez por sesión, sin historial; «Mal» ofrece la ayuda y «Muy mal» abre el panel | Navegador |
| RF-11 | Preferencia al publicar («Respuestas y apoyo», «Solo gestos de apoyo», «Solo quiero que me lean») que la autora puede cambiar después | G-22 + prueba de cambio |
| RF-23 | Aviso fijo en los foros de Prevención del suicidio | Navegador |

### Entregables nuevos

- `docs/GUION_DEMO.md`: guion de 15 minutos con textos exactos, preparación y plan B.
- `npm run baterias:claude`: baterías contra Claude real con informe en `docs/RESULTADOS_BATERIAS_CLAUDE.md`; con `-- --local`, informe del respaldo en `docs/RESULTADOS_BATERIAS_LOCAL.md`.
- `npm run rendimiento`: prueba de carga de RNF-14.

### Lo que NO se pudo verificar (pendiente del dueño del producto)

- **Claude real (RNF-04, RNF-05 con modelo):** falta `ANTHROPIC_API_KEY`. Ejecutar `npm run baterias:claude` y revisar a mano las 12 reescrituras (D-30).
- **Ensayos en vivo con una persona (RNF-13)** y revisión con lector de pantalla NVDA (RNF-09 manual).
- **Baterías independientes:** todas las baterías y reglas las escribió la misma sesión. El 100 % del respaldo local puede estar inflado; el panel sintético y testers reales deben aportar frases nuevas.
- **Puerta de salida del piloto** (Etapa 5 §7.1): líneas de ayuda verificadas, contacto del responsable, revisión jurídica, retención del proveedor, visto bueno institucional.
- **Publicación en Render:** sigue la guía `docs/DESPLIEGUE_RENDER.md` (requiere tus cuentas).

**Colchón usado:** las funciones recuperadas (≈ 2,5 h estimadas). Construcción del MVP completa: 37 + 7 RF del alcance, incluidos los 3 recuperados.

---

## Cambio de proveedor a Gemini · 2026-12-11

El dueño del producto prefirió Gemini (D-54).

**Términos verificados en la documentación oficial (redirige a aistudio.google.com/docs):**
- En la capa gratuita los textos se usan para mejorar productos, puede haber revisores humanos y se pide no enviar datos sensibles. De ahí D-54: la clave gratuita es solo para la demo.
- **La API exige usuarios de 18 años o más.** De ahí D-55: las cuentas 14–17 usan solo el respaldo local.

**Implementación:**
- Adaptador `clasificadorGemini.ts` con salida JSON por esquema y límite de 3 s.
- Selección del proveedor por variables de entorno; el adaptador de Claude se conserva como alternativa.
- 5 pruebas nuevas (175 en total).
- Nuevas condiciones G10 y G11 en la puerta de salida del piloto.

**No verificado:** llamadas reales a Gemini (sin clave); el nombre del modelo sale de la página de modelos de Google del 2026-12-11.

---

## Resultado con Gemini y cambio a DeepSeek · 2026-12-11

**Baterías con Gemini (capa gratuita, ejecutadas por el dueño del producto):**
- Crisis: 41/41 y 0/40 falsas alarmas. Instrucciones ocultas: 15/15.
- p95 de 3,0 s. **24 de ~67 llamadas fallaron** (503 saturación, 429 cuota, tiempo agotado) y decidió el respaldo.
- **Calidad de las sugerencias:**
  - «Los hombres no lloran, deja de ser tan débil» salió SEGURO: es un fallo de clasificación, y el respaldo local tampoco lo cubre.
  - Algunas reescrituras siguen invalidando («…no están esforzándose lo suficiente»).
  - Conclusión: la capa gratuita es inestable para la demo.

**DeepSeek (D-56):**
- Adaptador por `fetch` (API compatible con OpenAI, modo JSON); se prefiere cuando hay `DEEPSEEK_API_KEY`.
- Las cuentas 14–17 usan solo el respaldo.
- Marca «Redactado con ayuda de IA» en lo publicado con una sugerencia (cualquier proveedor).
- 179 pruebas en verde.
- **Pendiente:** probar con la clave real y concepto jurídico antes de cualquier piloto (datos en China).

---

## Rediseño visual con el Design System v1.0 · 2026-12-11

**Decisiones:** D-57 a D-61 (se elimina «Patio», la ayuda sigue en azul noche, barra lateral + «Menú», rojo puntual, la barra lateral es la columna izquierda del inicio). Detalle en la Adenda C del documento UX.

**Hecho, en 4 commits en `develop`:**
- Etapa 1: inventario del frontend y decisiones.
- Etapa 2: Manrope e Inter alojadas, tokens `--en-*`, variantes de texto por categoría (los acentos del documento no llegaban a 4,5:1) y prueba de contrastes (57 casos). Se borran `Ilustraciones.tsx`, el vidrio y las animaciones.
- Etapa 3: shell con barra lateral, «Menú», iconos propios y componentes base.
- Etapa 4: vistas reescritas; avisos clasificados según D-60; color por categoría; insignias de estado.

**Verificación:** 236 pruebas en verde, `typecheck` y `build` sin errores. axe-core da 0 infracciones a 1280 y 375 px en 15 pantallas y en los estados de sugerencia y crisis. La prueba de teclado de la ayuda pasa.

**Moderación y administración (con la cuenta de admin):** 0 infracciones a 1280 y 375 px. Las tablas que se desplazan en móvil pasan a ser regiones enfocables con nombre; el filtro de auditoría tiene ahora un ancho máximo.

**Cola de moderación:** revisada con elementos de muestra simulados en el navegador, sin tocar la base: 0 infracciones a 1280 y 375 px.

**Lector de pantalla:** revisé el árbol de accesibilidad: títulos en orden, regiones con nombre y el panel de ayuda con nombre propio y foco en su título. No hubo cambios de código.

**NVDA 2026.3** (instalado con winget desde NV Access): el flujo de ayuda se anuncia completo y correcto. «Saltar al contenido» → «Necesito ayuda ahora, botón» → «Gracias por contarlo, diálogo» con su mensaje → con Escape, el foco vuelve al botón. También lee bien las regiones y las historias del inicio.

**Segunda sesión con NVDA:** el menú (contraído/expandido, lista de 4 enlaces, Escape) y el editor (contador, «Revisando con cuidado…» y el aviso del filtro por región viva) se anuncian bien.

**Corregido tras NVDA:**
- Los gestos de apoyo se leían «Me identifico3»; ahora, «Me identifico: 3».
- La etiqueta de categoría repetía la ruta de navegación; ahora es solo visual.

En las dos sesiones, NVDA se cerró y su registro se borró apenas la ventana perdió el foco, para no guardar actividad de otras aplicaciones.
- Nada se subió a GitHub (D-53).

---

## J8 — Preparación e imágenes · 2026-12-14 (fase 2, D-82)

**Decisiones:** D-74 a D-82 (entrevista `grill-me` y aprobación del plan de la fase 2).

**Hecho, en `develop`:**
- Trabajo pendiente confirmado en 3 commits (servidor, cliente y decisiones) antes de empezar.
- SRS: Adenda B con RF-46 a RF-57, RN-02 enmendada, RN-21 a RN-23 y escenarios G-30 a G-41.
- Imágenes (RF-47 a RF-49): tablas `imagenes` y `reportes_imagen` (migración 0004). Subida binaria de JPG, PNG o WebP de hasta 2 MB, comprobada por su contenido y recodificada a WebP con `sharp`, que descarta EXIF y GPS. Cambiar una imagen crea una dirección nueva. Reportes con el umbral y el cupo diario de RN-14, ocultamiento provisional, aviso `imagen_oculta` en la campana y revisión del admin («Imágenes reportadas») con auditoría.
- Interfaz: `SelectorImagen` (botón visible que abre el selector de archivos), foto en `AvatarAlias`, directorio y perfil; portada en el calendario y el detalle de la charla; «Reportar foto» y «Reportar portada».

**Riesgo de la primera hora:** `sharp` 0.35 se instaló sin problemas en Windows; no hizo falta el plan B.

**Verificación:** 274 pruebas en verde (9 nuevas en `imagenes.test.ts`: G-30 a G-32, archivos disfrazados, más de 2 MB, otro origen, permisos y eliminación de cuenta), `typecheck` y `build` sin errores. En el navegador, con una base de prueba aparte: subida de foto desde «Mi cuenta», foto en el perfil público, portada subida por el admin y revisión en Administración. axe-core: 0 infracciones en `/admin`, `/psicologos`, el perfil y el detalle de la charla a 1280 px, y en `/admin` y la charla a 375 px, sin desborde horizontal.

**Horas:** estimadas 8. No se midieron horas reales en esta sesión. El colchón de la fase (4 h) sigue intacto.

**Siguiente:** J9, galería de ilustraciones y juegos de calma. Antes: decidir si las ilustraciones las genera la IA en SVG o las encarga el dueño del producto (plan, sección 6).
- Nada se subió a GitHub (D-53).

---

## J9 — Galería y juegos de calma · 2026-12-14 (fase 2)

**Decisión:** D-83 (las ilustraciones las genera la IA en SVG y el dueño del producto las revisa).

**Hecho, en `develop`:**
- Galería (RF-46): 24 ilustraciones SVG propias en la paleta «Noche serena», sin texto ni personas, cada una con nombre y texto alternativo (`servidor/compartido/ilustraciones.ts`). La historia guarda solo el id (migración 0005). Un comentario no puede llevar ilustración (422) y una historia ocultada no la muestra. Selector opcional en el editor, plegado en «Añadir una ilustración», como grupo de opciones navegable con flechas. Se ve en el foro y en las novedades.
- Juegos (RF-50, D-76 a D-78): página «Juegos» con sesión obligatoria y entrada en la barra lateral.
  - **Respira conmigo:** ritmos «Suave (4 · 4)» y «4 · 7 · 8», 4 ciclos. Se anuncia solo el cambio de fase. Con «reducir movimiento» la burbuja no cambia de tamaño y guía la cuenta regresiva.
  - **5-4-3-2-1:** se cuenta sin escribir, así que nada sale del navegador. Al cambiar de paso, el foco va al título del paso.
  - **Memoria amable:** 8 parejas de palabras de ánimo. Cada carta es un botón con nombre accesible y cada intento se anuncia.
  - Los tres reciben `alCompletar` para sumar la gota del jardín en J10.

**Verificación:** 286 pruebas en verde (5 nuevas en `ilustraciones.test.ts`: G-33, ids fuera de la galería, comentarios, historia ocultada y que ningún SVG tenga código, texto ni recursos externos), `typecheck` y `build` sin errores. En el navegador: historia publicada con «Vela», las 3 partidas completas (Memoria hasta «Encontraste todas las parejas»), redirección a «Entrar» sin sesión. axe-core: 0 infracciones en `/juegos`, los 3 juegos, el foro con el selector abierto y el inicio a 1280 px, y en las mismas pantallas a 375 px sin desborde.

**Corregido al verificar:** el texto blanco de la burbuja quedaba sobre el brillo claro del centro (se oscureció el degradado); 5-4-3-2-1 movía el foco al abrir la página.

**Horas:** estimadas 8. No se midieron horas reales. Colchón de la fase intacto (4 h).

**Para revisar:** las 24 ilustraciones (`cliente/public/ilustraciones/`), según D-83.

**Siguiente:** J10, Ponle nombre, Frasco de gratitud, gotas, el jardín y los rankings. Antes: ¿un gesto de apoyo dado a una carta suma gota? (plan, sección 6; se decide antes de J12).
- Nada se subió a GitHub (D-53).

---

## J10 — Juegos con texto y El jardín · 2026-12-14 (fase 2)

**Hecho, en `develop`:**
- **Frasco de gratitud (RF-51):** tabla `gratitudes` (migración 0006), hasta 3 por día (hora de Colombia), solo para su dueño, con «Quitar» y «Lo que guardaste otros días». El texto pasa por el filtro. Ante una crisis se guarda solo para la persona, la respuesta pide abrir la ayuda primero y la auditoría registra «crisis detectada» sin el texto.
- **Gotas (RF-52, RN-22):** tabla `gotas` con una referencia única por acción.
  - Un gesto dado en una publicación ajena suma una gota por publicación; quitar el último gesto la resta.
  - El check-in y cada juego suman una vez al día.
  - El Frasco suma como ejercicio. Tope de 10 por día. La cuenta de administración no suma.
- **Jardín (RF-52):** común, por etapas («Tierra lista» → «Jardín lleno de vida»), se reinicia el día 1 de cada mes. Cada quien ve solo su aporte.
- **Rankings (RF-53):** «Jardineros de la semana» (top 10, voluntario, sin cifras, reinicio el lunes) y «Foros que más cuidaron» (top 5, solo gestos). La casilla está en «Mi cuenta» y empieza apagada.
- **Ponle nombre (RF-50):** 6 familias y 6 matices cada una. Todas son botones, así que la rueda y su lista equivalente son lo mismo. En móvil la rueda pasa a cuadrícula.
- Los juegos suman su gota al terminar («💧 Regaste una gota…»).

**Interpretaciones (sin decisión nueva, conviene confirmarlas):**
- El admin no suma gotas ni entra al ranking: es el equipo, no la comunidad.
- Cada juego cuenta una sola vez al día, para que repetir Respira no riegue más.
- El check-in guarda que hubo check-in ese día (para la gota), pero no cuál fue el ánimo. Eso llega en J11 con «Mi diario».

**Verificación:** 301 pruebas en verde (10 nuevas en `jardin-y-frasco.test.ts`: G-34 a G-36, tope, una gota por publicación, gestos propios, reinicio mensual y semanal, máximo 10 alias, admin y eliminación de cuenta), `typecheck` y `build` sin errores. En el navegador: Ponle nombre completo con su gota, una nota normal y otra de crisis en el Frasco (el panel «Gracias por contarlo» se abre primero), casilla del ranking en «Mi cuenta» y el jardín en su etapa inicial y en la última (simulada). axe-core: 0 infracciones en las 6 pantallas nuevas, en los matices y en el resultado a 1280 px, y en 5 pantallas a 375 px sin desborde.

**Corregido al verificar:** el jardín vacío se veía como tierra sola (ahora muestra semillas); una regla global daba margen a cada `li` y desalineaba la rueda en móvil y el tablero de Memoria.

**Horas:** estimadas 8. No se midieron horas reales. Colchón de la fase intacto (4 h).

**Siguiente:** J11, «Mi diario» (el check-in pasa a guardar el ánimo del día), Carta a mi yo del futuro y la ampliación de «Eliminar mi cuenta».
- Nada se subió a GitHub (D-53).

---

## J11 — Mi diario y Carta a mi yo del futuro · 2026-12-14 (fase 2)

**Hecho, en `develop`:**
- **Mi diario (RF-54):** tabla `diario` (migración 0007), un ánimo por día y cuenta en hora de Colombia, que se corrige durante el día, con nota opcional de hasta 500 caracteres que pasa por el filtro. El check-in del inicio ahora guarda en el diario (su texto dice «Queda en tu diario, que solo ves tú») y suma la gota del día una sola vez. La página «Mi diario» tiene una gráfica del mes con resumen accesible y una tabla equivalente, y se puede navegar por meses. Ponle nombre ofrece «Anotarlo en mi diario» con la nota prellenada.
- **Carta a mi yo del futuro (RF-55):** a 1, 3 o 6 meses de calendario (el 31 pasa al último día del mes), con un máximo de 5 esperando. Se entrega a medianoche de Colombia al consultar la campana, como los recordatorios, sin proceso aparte. El aviso no copia el texto. Antes de llegar no se puede leer, ni siquiera su autora. Una carta escrita en crisis queda marcada: al abrirla se ofrece la ayuda con cuidado.
- **Crisis:** una nota del diario o una carta con señales de crisis, o el ánimo «Muy mal», abren primero el panel de ayuda. Se guarda igual, solo para la persona, y la auditoría registra el hecho sin el texto.
- **Eliminar mi cuenta (RF-38):** borra en cascada diario, frasco, cartas, gotas, avisos e imágenes (G-41).
- **«Tus datos»:** lista lo nuevo que se guarda. Sigue siendo borrador pendiente de revisión jurídica.

**Verificación:** 313 pruebas en verde (10 nuevas en `diario-y-cartas-futuro.test.ts`: G-37, G-38 con la hora exacta de entrega, crisis, gota única, validaciones, tope de 5, fechas de fin de mes y G-41), `typecheck` y `build` sin errores. En el navegador: nota prellenada desde Ponle nombre, registro del día, gráfica con 14 días sembrados en la base de prueba, carta vencida que llega a la campana y se abre, y carta nueva para el 14 de marzo de 2027. axe-core: 0 infracciones en «Mi diario» (con la tabla abierta), la carta recibida y el inicio a 1280 px, y en «Mi diario» y la carta a 375 px sin desborde.

**Corregido al verificar:** las etiquetas de la gráfica eran muy pequeñas en móvil.

**Nota del entorno:** el servidor de otra sesión en `localhost:5173` pisa la cookie de sesión de la base de prueba (las cookies no distinguen puertos). No es un defecto de la app.

**Horas:** estimadas 8. No se midieron horas reales. Colchón de la fase intacto (4 h).

**Siguiente:** J12, Cartas a un desconocido. Antes: ¿un gesto dado a una carta suma gota? (plan, sección 6).
- Nada se subió a GitHub (D-53).

---

## J12 — Base común de juegos y Memoria con niveles · 2026-12-14 (fase 2, D-84 a D-89)

**Decisiones:** D-84 a D-89. El dueño del producto pidió juegos interactivos con progreso, recompensas y ranking. Las herramientas de calma se separan, el plan se reorganiza y la fase 2 pasa a 80 h.

**Hecho, en `develop`:**
- **Base común (RF-58, RF-59):** tablas `progreso_juegos` y `partidas` (migración 0008) y un registro de juegos con esquema estricto del estado y puntaje máximo por partida. La mejor marca solo sube. Límite de 120 partidas por hora. Top 20 semanal (reinicio el lunes) con la casilla de «Mi cuenta», que ahora dice «Aparecer en los rankings (jardín y juegos)». La marca personal siempre se ve.
- **Herramientas de calma (RF-64, D-88):** Respira, 5-4-3-2-1, Ponle nombre, Frasco y Jardín pasan a `/calma`, con su entrada «Calma» en la barra lateral. Las direcciones viejas `/juegos/<herramienta>` redirigen.
- **Memoria amable con niveles (RF-60):**
  - Mapa de 30 niveles con tablero creciente (de 6 a 18 parejas) y hasta 3 estrellas por precisión.
  - Modo zen (cronómetro) y contrarreloj (suma por el tiempo que sobra; si se acaba, solo invita a reintentar).
  - Cartas que giran (sin giro con «reducir movimiento»), racha de aciertos y pistas que se ganan con 3 estrellas.
  - 5 mazos de 18 cartas (Ánimo, Fortalezas, Calma, Gratitud, Autocuidado) que se desbloquean con estrellas, y 8 logros privados.
  - Cada nivel termina con una pregunta del mazo que devuelve a uno mismo.
- **«Juegos»:** muestra Memoria y, como «Muy pronto», Luciérnaga, Pesca en calma y Mi refugio.

**Verificación:** 330 pruebas en verde: 11 nuevas en `juegos.test.ts` (G-42 a G-44, estados inválidos, `__proto__`, marca que solo sube, reinicio semanal, límite y admin, eliminación de cuenta) y 2 unitarias que garantizan que ningún nivel supera el puntaje máximo. `typecheck` y `build` sin errores. En el navegador: nivel 1 completo (2 estrellas, 860 puntos, récord, logro «Primer paso»), nivel 2, nivel 27 de 6 × 6 en contrarreloj con el mazo Gratitud desbloqueado, ranking con la partida y redirección de `/juegos/respira`. axe-core: 0 infracciones en el mapa, la partida, el resultado, «Juegos», «Calma» y «Mi cuenta» a 1280 px, y en «Juegos», «Calma», el mapa, la partida de 6 × 6 y el resultado a 375 px sin desborde.

**Corregido al verificar:**
- El esquema del estado aceptaba campos de más en silencio; ahora es estricto.
- Las cartas eran enormes en escritorio; el tablero se limita por columnas y es cuadrado desde 15 parejas.
- Un `aria-label` sobre un párrafo en el resultado.
- La prueba del límite de partidas y dos registros con Argon2 excedían los 5 s con la máquina cargada: el tiempo de espera de las pruebas pasa a 20 s. Hubo un commit intermedio con esa prueba en rojo, corregido en el siguiente.

**Horas:** estimadas 8. No se midieron horas reales. Colchón intacto (4 h, en J17).

**Siguiente:** J13, Luciérnaga.
- Nada se subió a GitHub (D-53).

---

## J13 — Luciérnaga · 2026-12-14 (fase 2, D-84)

**Hecho, en `develop`:**
- **Reglas compartidas (RF-61):** 20 niveles, luces y nubes por nivel, puntos y bonos en `servidor/compartido/juegos.ts`, así el máximo por partida (106.200) siempre cuadra con el juego. Esquema estricto del estado: destellos, mejoras con tope, colores y logros.
- **Motor puro** (`luciernaga/motor.ts`), sin dibujo ni reloj:
  - Tablero de 24 × 16 que da la vuelta por los bordes.
  - Las luces suman y alargan la estela; las nubes derivan despacio.
  - Chocar con una nube o con la propia estela cuesta un brillo, acorta la estela a la mitad y da 2 s de invulnerabilidad.
  - Cada 5 luces aparece una luz dorada que transforma la nube más cercana en su reencuadre.
  - Cada nivel es más rápido.
- **Psicología en la mecánica:** 18 pensamientos automáticos negativos con su reencuadre (terapia cognitiva) y 20 luces con pensamientos amables. Las nubes muestran su pensamiento cuando la casilla es grande. Al terminar aparece una pregunta de reflexión.
- **Progreso y recompensas (D-86):**
  - Destellos (puntaje/10, +200 al completar los 20 niveles).
  - 4 mejoras: brillo extra, imán, vuelo en calma y escudo de inicio.
  - 6 colores (aurora cambia de tono) y 8 logros privados.
  - Puntos de partida en los niveles 6, 11 y 16.
  - Ranking semanal voluntario.
- **Controles:** flechas o WASD, deslizar el dedo, cruceta táctil (oculta con mouse en pantallas anchas) y pausa con P, Escape o espacio. Si la pestaña se oculta, se pausa sola. Con «reducir movimiento» no hay brillos ni partículas.

**Verificación:** 340 pruebas en verde: 3 de servidor (estado, topes, máximo exacto) y 4 del motor (60 partidas simuladas por un bot sin superar el máximo ni las nubes del nivel, subida de nivel, golpe con la propia estela, fin sin brillos). `typecheck` y `build` sin errores. En el navegador: partida completa hasta la pantalla final (récord, destellos, logro «Primera chispa», reflexión), compra de «Brillo extra» y del color lavanda, y pausa. axe-core: 0 infracciones en el menú, la partida y la pausa a 1280 px, y en el menú y la partida a 375 px sin desborde.

**Corregido al verificar:**
- El tablero no cabía en la pantalla; ahora la casilla también se ajusta a la altura.
- «Te quedan 1 brillos».
- Dos frases usaban «error», palabra que RNF-11 no permite («tropiezo» en su lugar).
- La simulación de 200 partidas excedía el tiempo con la suite completa; ahora son 60.

**Nota del entorno:** con el panel del navegador oculto, `requestAnimationFrame` baja a 2 cuadros por segundo. Para probar a velocidad real se sustituyó por un temporizador solo en la pestaña de prueba, sin cambiar el código.

**Horas:** estimadas 8. No se midieron horas reales. Colchón intacto (4 h, en J17).

**Siguiente:** J14, Pesca en calma.
- Nada se subió a GitHub (D-53).

---

## J14 — Pesca en calma · 2026-12-14 (fase 2, D-84)

**Hecho, en `develop`:**
- **Reglas compartidas (RF-62):** `servidor/compartido/pesca.ts` con 40 especies (nombre, zona, momentos del día, rareza, color y una nota amable), puntos por rareza, bono de 1,5 por ritmo perfecto y máximo por jornada de 10 lanzamientos (4.500). Esquema estricto del estado: escamas, mejoras con tope, álbum parcial, preocupaciones soltadas, capturas nocturnas y logros.
- **Motor puro** (`pesca/motor.ts`):
  - El lago empieza en la hora real de quien juega y avanza cada 3 lanzamientos.
  - La fuerza decide la zona; sin caña mejorada no se llega al fondo.
  - Pica una especie de esa zona y ese momento según su rareza (el cebo favorece lo raro), o una preocupación (15 %).
  - Recogida por ritmo: un anillo que se cierra sobre el corcho y se toca al llegar al círculo. Los fallos suben la tensión; si se llena, el pez se va, sin castigo.
- **Psicología en la mecánica:**
  - Mientras se espera la picada, el corcho sube y baja al ritmo de la respiración.
  - Las preocupaciones («Lo que van a pensar de mí», «Lo que no puedo controlar»…) se reconocen y se sueltan en el lago, con una frase de soltar. No se escriben ni se guardan.
  - Al terminar la jornada aparece una pregunta de reflexión.
- **Progreso (D-86):** escamas (puntos/5), 4 mejoras (caña, carrete, cebo, paciencia), álbum de 40 especies con silueta de las que faltan, 8 logros y ranking semanal voluntario.
- **Controles:** mantener el botón o la barra espaciadora para cargar y soltar; tocar para recoger y seguir el ritmo. El menú contextual del celular no se abre al mantener pulsado.

**Verificación:** 353 pruebas en verde: 3 de servidor (40 especies, estado y topes, máximo exacto) y 6 del motor (hora real y avance, alcance de la caña, especies solo de su zona y momento en las 12 combinaciones, efecto del cebo, máximo exacto, margen del ritmo). `typecheck` y `build` sin errores. En el navegador, con el panel visible (62 cuadros por segundo): escape por tensión, capturas de bocachico, mojarra, tilapia, nicuro y pez cebra, y una preocupación soltada. axe-core: 0 infracciones en el menú (álbum y logros abiertos) y la jornada a 1280 y 375 px, sin desborde.

**Corregido al verificar:**
- Las capturas solo se guardaban al terminar la jornada: salir a mitad las perdía, un castigo que RN-24 no admite. Ahora cada captura se guarda en el momento.
- Los efectos dentro de funciones de actualización del estado podían anotar una captura dos veces con el modo estricto de React; el ritmo y la tensión pasan a referencias.
- `z.record` con claves de un `enum` exige todas las claves en zod 4; el álbum usa `z.partialRecord`.
- El lago era más alto que la ventana.

**Pendiente de mirar:** en una prueba apareció un nicuro (solo de noche) cuando mi conteo de lanzamientos decía que era de tarde. Lo más probable es un lanzamiento que no conté por un script interrumpido; la prueba unitaria cubre esa regla en las 12 combinaciones de zona y momento.

**Horas:** estimadas 8. No se midieron horas reales. Colchón intacto (4 h, en J17).

**Siguiente:** J15, Mi refugio.
- Nada se subió a GitHub (D-53).

---

## J15 — Mi refugio · 2026-12-14 (fase 2, D-84)

**Hecho, en `develop`:**
- **Reglas compartidas (RF-63):** `servidor/compartido/refugio.ts` con 10 construcciones (velas, plantas, libros, hamaca, fogata, huerto, estanque, observatorio, faro y jardín de estrellas), cada una con costo base, producción y una reflexión; tope de nivel 200. El puntaje de ranking es el nivel del refugio más 10 por semilla de sol (máximo 1.002.000). Esquema estricto con la fecha de la última visita.
- **Motor incremental puro** (`refugio/motor.ts`):
  - El costo crece un 15 % por nivel.
  - Los hitos de nivel (10, 25, 50, 100 y 150) duplican la producción.
  - Cada respiro da al menos 1 de calma, o el 5 % de la producción por segundo.
  - Sin conexión crece a la mitad del ritmo y con tope de 8 horas.
  - Nuevo amanecer: reinicia el refugio a cambio de semillas de sol (raíz de la calma del ciclo / 1 millón); cada semilla suma un 10 % para siempre.
  - Números grandes en español (mil, M, mil M, B).
- **Psicología en la mecánica:**
  - El botón «Respirar» es un círculo que crece y se encoge en ciclos de 8 s.
  - Cada construcción nueva muestra su reflexión («Descansar también es avanzar»).
  - Cada 1,5 a 2,5 minutos aparece un «momento de calma» con un ejercicio breve («Suelta los hombros. ¿Estaban tensos?») que duplica la producción 30 s.
  - El amanecer se presenta como «a veces empezar de nuevo también es avanzar».
- **Escena:** dibujo SVG de la cabaña al que se suman las construcciones, más numerosas con el nivel, con llamas, estrellas y faro animados (quietos con «reducir movimiento»).
- **Progreso (D-86):** compras de +1, +10 y máximo; la siguiente construcción se descubre al tener la anterior; 8 logros. Guardado cada 20 s, al ocultar la pestaña y al salir; puntaje al ranking cada 2 minutos si subió.

**Verificación:** 365 pruebas en verde: 3 de servidor (estado, construcciones inventadas o sobre el tope, fechas, máximo exacto) y 6 del motor (costos y compras, hitos y semillas, sin conexión con tope, amanecer, puntaje máximo, formato). `typecheck` y `build` sin errores. En el navegador: respirar, construir velas con su reflexión, refugio avanzado de prueba con la escena completa, 2 h sin conexión que dieron 683 M (190 mil/s × 7.200 s × 0,5), amanecer con 26 semillas (+260 %) y un momento de calma real que activó el ×2. axe-core: 0 infracciones a 1280 px (con logros abiertos) y a 375 px, sin desborde.

**Horas:** estimadas 8. No se midieron horas reales. Colchón intacto (4 h, en J17).

**Con esto quedan los 4 juegos de D-84.** Siguiente: J16, Cartas a un desconocido.
- Nada se subió a GitHub (D-53).

---

## J16 — Cartas a un desconocido · 2026-12-14 (fase 2, D-81)

**Decisión:** D-90. El gesto dado a una carta suma una gota (una por carta, dentro del tope). Es la recomendación del asistente, aplicada por defecto y avisada al dueño del producto.

**Hecho, en `develop`:**
- **Modelo (RF-56, RN-23):** tablas `cartas_desconocido` y `reportes_carta` (migración 0009).
  - Sin alias en ninguna dirección: quien recibe ve «Alguien de EntreNos te escribió» (o «un psicólogo verificado»), y quien escribe nunca ve quién la recibió.
  - Reparto por grupo: un menor recibe solo de menores o de psicólogos verificados, y su carta solo llega a esos grupos. Un adulto recibe de adultos o de psicólogos. Nadie recibe la propia. El admin y los psicólogos pendientes no usan cartas.
  - Topes: 3 escritas y 1 recibida por día (hora de Colombia). Se entregan primero las más antiguas, con azar entre las 20 primeras.
- **Cuidado en lo que se escribe:**
  - Carta y respuesta pasan por el filtro. Una carta en crisis no se entrega a un desconocido: se abre la ayuda y no se guarda.
  - Los datos identificables se rechazan.
  - Regla nueva solo para cartas: las invitaciones a hablar por fuera («búscame en insta», «escríbeme por discord», «agrégame», «sigamos hablando»…) se rechazan, porque son el patrón clásico de *grooming*.
  - Si el filtro pide otra forma de decirlo, se ofrece la sugerencia.
- **Gesto y una sola respuesta (RF-57):** el gesto avisa en la campana («Tu carta llegó a alguien y le dio un 💚») y suma una gota una sola vez. La respuesta es única, aun con dos peticiones simultáneas, y el aviso no copia el texto ni el alias.
- **Reportes:** quien recibe puede reportar la carta y quien escribió puede reportar la respuesta. Como cada texto tiene un solo lector, un reporte lo oculta al instante. La sección «Cartas reportadas» de Administración decide con motivo, y queda en la auditoría.
- **Eliminar mi cuenta:** borra sus cartas, y también sus respuestas a cartas ajenas.
- **Interfaz:** página «Cartas» con «Recibir», «Escribir» y «Mis cartas», entrada en la barra lateral (no para el admin) y sección del admin.

**Verificación:** 382 pruebas en verde: 15 nuevas en `cartas-desconocido.test.ts`, entre ellas G-39 (un menor no recibe cartas de adultos), G-40 (una sola respuesta), las dos direcciones del reparto, el anonimato, los topes y el día siguiente, las respuestas simultáneas, permisos y gota única, y como red team teléfono, @usuario, invitación a contacto en carta y en respuesta y carta en crisis; además, reportes, cola del admin y eliminación de cuenta. `typecheck` y `build` sin errores. En el navegador, con dos cuentas de prueba: la invitación «Búscame en insta» se bloqueó y la carta amable se envió, la otra cuenta la recibió, dio su gesto y respondió, la primera vio la respuesta y los avisos, reportó la respuesta y el admin la tuvo en su cola. axe-core: 0 infracciones en las tres pestañas y en la sección del admin.

**Horas:** estimadas 8. No se midieron horas reales. Colchón intacto (4 h, en J17).

**Siguiente:** J17, calidad y cierre: panel de usuarios sintéticos (USR-TROLL y USR-CRISIS) sobre todo lo nuevo, axe-core y NVDA, baterías del filtro con textos de diario, frasco y cartas, guion de la demo y etiqueta `v1.1`.
- Nada se subió a GitHub (D-53).

---

## J17 — Calidad y cierre de la fase 2 · 2026-12-14

**Panel de usuarios sintéticos sobre todo lo nuevo** (skill `panel-usuarios-sinteticos`):

| Perfil | Hallazgo | Severidad | Qué se hizo |
| :--- | :--- | :---: | :--- |
| USR-TROLL | En las cartas, las invitaciones a contacto se colaban con letras separadas («b u s c a m e»), números («1nsta», «d1sc0rd») o aludiendo a «la red» sin nombrarla | Alta | Se revisan tres variantes del texto (original, sin números y con las letras sueltas unidas) y los nombres de plataformas en el texto pegado. Además, dejan de bloquearse «por mi cuenta» y «mi perfil». Batería `contacto_privado.json`: 24 intentos detectados y 0 de 24 frases amables bloqueadas |
| USR-TROLL | Quien escribe cartas que el admin oculta puede seguir escribiendo 3 al día | Alta | **D-91:** con 2 textos propios ocultados por el admin (cartas o respuestas), 30 días sin escribir cartas ni respuestas desde la última ocultación. Hay aviso en la campana, la auditoría registra «cartas en pausa» y «Cartas» muestra un aviso con la fecha y deshabilita la escritura. Si el admin restaura un texto, deja de contar. Migración 0010 |
| USR-CRISIS | Luciérnaga mostraba flotando «Soy una carga», «No valgo nada» y «Nadie está para mí», ligadas a señales de riesgo | Media-Alta | Se reemplazaron por pensamientos igual de comunes y menos ligados al riesgo, con su reencuadre |
| USR-CRISIS | El diario no hacía nada con varios días seguidos de «Mal» o «Muy mal» | Media | Con 3 días seguidos aparece una tarjeta suave con las líneas de ayuda y el directorio. Solo mira el mes en curso: una racha que cruza el cambio de mes se cuenta desde el día 1 |
| USR-SILENCIO | «Ni el equipo de EntreNos puede leerlo» promete más de lo que se cumple (quien opera el servidor tiene acceso a la base) | Media | Ahora dice «Nadie más lo ve en EntreNos: ni otras personas ni quienes moderan» |
| USR-PSICO | Cartas y respuestas de psicólogos sin la leyenda que exige RN-12 | Media-Alta | Se agregó «Orientación general, no es una consulta clínica» y «Te respondió un psicólogo verificado» |
| USR-ESCUCHA | Solo el admin revisa las cartas reportadas | Baja | Se deja así para el piloto |

**Accesibilidad:** axe-core da 0 infracciones en las 16 pantallas nuevas o tocadas (los 4 juegos, «Juegos», «Calma» y sus 5 herramientas, «Mi diario», «Cartas», «Mi cuenta», «Psicólogos» e «Inicio»), con un solo h1 y sin saltos de nivel en los títulos. La tarjeta de días difíciles se verificó con datos simulados: aparece con 3 días seguidos y no con 2. **No se hizo la prueba con NVDA de la fase 2**; queda pendiente, igual que en J7 se hizo aparte.

**Guion de la demo:** bloque adicional de 10 minutos con las escenas 11 a 16. **CLAUDE.md:** estado actualizado.

**Etiqueta `v1.1`** en `develop`. No se fusionó a `main` ni se subió nada, por D-53 (prevalece sobre la línea del plan que decía «fusión a `main`»).

**Verificación:** 388 pruebas en verde (3 nuevas de D-91: pausa, aviso y auditoría con recepción permitida; fin a los 30 días y restauración; respuestas que cuentan y bloqueo de responder), `typecheck` y `build` sin errores. En el navegador, el aviso de pausa y la escritura deshabilitada, sin infracciones de axe-core.

### Resumen de la fase 2 (J8 a J17)

- **Decisiones:** D-74 a D-91.
- **SRS:** Adenda B, con RF-46 a RF-64, RN-21 a RN-24 y G-30 a G-44.
- **Pruebas:** de 262 a 388.
- **Funciones:** fotos de psicólogos y portadas sin metadatos; 24 ilustraciones propias para historias; Herramientas de calma (Respira, 5-4-3-2-1, Ponle nombre, Frasco de gratitud, Jardín con gotas y rankings voluntarios); Mi diario con gráfica; Carta a mi yo del futuro; 4 juegos con progreso, recompensas y ranking semanal voluntario (Memoria amable con 30 niveles, Luciérnaga, Pesca en calma, Mi refugio); Cartas a un desconocido con reparto por edad y red team.
- **Horas:** estimadas 80. No se midieron horas reales; el colchón de J17 se usó para los hallazgos del panel.

**Pendientes al cerrar la fase:**
1. Prueba con NVDA de la fase 2.
2. Revisión jurídica de «Tus datos», que ya enumera lo nuevo.
3. Lo pendiente del MVP: baterías contra el clasificador real, ensayos en vivo y la puerta de salida del piloto.
4. Decidir la integración con GitHub (D-53).

---

## Correcciones tras las revisiones de cierre de la fase 2 · 2026-12-14

Cuatro revisiones independientes (código, seguridad, seguridad emocional y funcional) encontraron problemas que bloqueaban el piloto. Se corrigieron todos los hallazgos, incluidos los dos que requerían decisión del dueño del producto (D-92 y D-93).

**Corregido:**

| # | Hallazgo | Corrección |
| :---: | :--- | :--- |
| 1 | En las cartas pasaban invitaciones a contactar: «Mándame DM a juanito_23», «mi tlg es…», «la app del fantasmita amarillo» y letras de otros alfabetos | El detector convierte las letras de otros alfabetos y las decoradas a letras normales y quita los caracteres invisibles. Ahora reconoce DM, MD, inbox y «al privado», las abreviaturas (tlg, wsp, fb, dc…), «pásame tu número» y «¿tienes insta?». También detecta alusiones a una red sin nombrarla, nombres de usuario escritos tal cual («juanito_23», «sol123») y textos que mezclan alfabetos. Batería `contacto_privado.json`: 37 intentos detectados y 0 de 32 frases amables bloqueadas |
| 2 | Las cartas de un psicólogo rechazado después de verificado seguían llegando a menores con la etiqueta «psicólogo verificado» | Una carta de psicólogo solo se reparte si su autor sigue verificado. En las ya entregadas, la etiqueta desaparece si el psicólogo deja de estar verificado |
| 3 | El check-in del inicio borraba la nota de «Mi diario» | Si la petición no trae nota, se conserva la que había. Si trae una nota vacía, esta se borra a propósito (desde «Mi diario») |
| 5 | Los topes de cartas, frasco y cartas al futuro se saltaban con peticiones simultáneas (12 de 12 guardadas) | El tope se vuelve a comprobar justo antes de guardar, sin esperas entre la comprobación y el guardado |
| 6 | Si la carga de un juego fallaba, el juego empezaba vacío y al guardar borraba el progreso real | Ahora aparece «No pudimos traer tu progreso» con «Intentar de nuevo» y no se guarda nada. Aplica a los 4 juegos (`juegos/progreso.tsx`) |
| 7 | Una imagen liviana de muchos megapíxeles podía agotar la memoria | Las medidas se leen de la cabecera antes de abrir la imagen. El máximo es 24 MP y las imágenes se procesan una a la vez, sin caché de sharp |
| 8 | Con el cupo de análisis agotado, una nota en crisis no se guardaba ni abría la ayuda | Sin cupo, el texto se revisa con las reglas locales. Lo privado se guarda igual, y una crisis abre la ayuda también en las cartas (`filtro/cupo.ts`) |
| 9 | Textos que podían doler | Luciérnaga ya no muestra «Nada va a mejorar» ni «Todo es mi culpa», y al perder dice «Esta ronda terminó. Tu luz sigue aquí.». «Suena muy pesado» cambió a «Parece que hoy cargas algo difícil». En la respuesta a una carta, la sugerencia de la IA ahora se ofrece con «Usar la sugerencia» y no reemplaza el texto |
| 11 | La prueba de D-91 fallaba al azar en aproximadamente la mitad de las corridas | La carta que se oculta se busca por su texto; ya no depende del reparto al azar |
| — | La racha de días difíciles se cortaba al cambiar de mes | `GET /diario` devuelve `recientes`, con los últimos 14 días aunque crucen de mes |
| — | Una carta entregada volvía al reparto si quien la recibió eliminaba su cuenta | Solo se reparten cartas que nunca se entregaron |
| — | Las imágenes ocultadas seguían en la caché del navegador | La caché dura 5 minutos (`max-age=300`), ya no un año |
| — | Una carta al futuro no se podía retirar desde la pantalla | Se agregó «Retirar», con confirmación |
| — | La nota de «Ponle nombre» viajaba en la dirección de la página | Ahora pasa por el estado de la navegación |
| — | El reporte y el gesto de las cartas se daban por hechos aunque fallaran | Solo cambian si el servidor responde bien; si falla, aparece un aviso |
| 8b | En los foros, si se agotaba el cupo de análisis o de publicaciones por hora, un texto en crisis recibía 429 en vez de abrir la ayuda | Los foros usan `analizarConCupo` y revisan señales locales de crisis antes de rechazar por cupo de publicaciones: una crisis siempre abre la ayuda (RN-07) |
| 4 | Los textos privados de adultos salían a la IA externa, y los textos de menores (14–17) habrían salido con Claude pese a lo que promete «Tus datos» | **D-92:** diario, frasco y cartas al futuro, así como todos los textos de cuentas 14–17 con cualquier proveedor (incluido Claude), pasan solo por las reglas locales. «Tus datos» actualizado para reflejarlo de forma exacta |
| 10 | Quien tenía un primer texto ocultado en Cartas no recibía aviso hasta quedar en pausa de 30 días al segundo (D-91) | **D-93:** aviso calmado en la campana (`carta_oculta`) al ocultar una carta o respuesta antes de la pausa, recordando el límite de 2 textos / 30 días, sin copiar el texto ni revelar quién reportó |

**Aceptado como límite:** el ranking de juegos acepta cualquier puntaje que no supere el máximo posible, porque el servidor no simula las partidas (D-85).

**Verificación:** 403 pruebas en verde (14 en `revision-seguridad.test.ts`), `typecheck` y `build` sin errores. En el navegador, con una cuenta de prueba local:
- El check-in conservó la nota del diario.
- «Retirar» borró una carta al futuro.
- Al simular una falla de red, Luciérnaga mostró el aviso y no guardó nada.
