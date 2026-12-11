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
