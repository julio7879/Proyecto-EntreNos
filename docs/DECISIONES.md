# Registro de decisiones — EntreNos

Cada decisión del dueño del producto se añade aquí (la skill `grill-me` lo hace al cerrar un interrogatorio). Nunca se borra una fila: si una decisión cambia, se añade otra que la reemplace.

| ID | Fecha | Pregunta | Decisión | Requisitos afectados |
| :--- | :--- | :--- | :--- | :--- |
| D-01 | 2026-12-10 | ¿Se define el stack tecnológico en la Etapa 1? | No. El SRS v2.0 es independiente de la tecnología; el stack se decide en la Etapa 2. | Todos |
| D-02 | 2026-12-10 | ¿Qué papel tiene el SRS v1.0? | Solo contexto histórico, no base obligatoria. | Trazabilidad v1.0 → v2.0 |
| D-03 | 2026-12-10 | ¿Sigue la restricción de 1 desarrollador + IA en 48 h? | Sí. | Priorización (`guardian-alcance-48h`) |
| D-04 | 2026-12-10 | ¿Dónde se ejecutan las etapas? | En Claude Code dentro de este repositorio, con las skills de `.claude/skills/`. | — |
| D-05 | 2026-12-10 | ¿Postura sobre menores de edad? | Se admiten personas desde 14 años con aviso reforzado. Menores de 14 no pueden registrarse. | RN-03, RN-04, RF-01, RF-02 |
| D-06 | 2026-12-10 | ¿Qué cambia para 14–17 años? | Rango de edad declarado («14–17» / «18 o más»), sin fecha ni documento. Mismas funciones que un adulto; ve además líneas de crisis juveniles, aviso reforzado de no reemplazo clínico y sugerencia de hablar con un adulto de confianza. Nadie más ve su rango. | RN-04, RF-02, RF-14, RF-15 |
| D-07 | 2026-12-10 | ¿Qué pasa con un texto clasificado RIESGO_DE_CRISIS? | Primero se muestra el panel de ayuda. Luego la persona elige: publicar con aviso de contenido sensible (lectura bajo demanda), guardarlo solo para sí, o seguir editando. Nunca se borra ni se bloquea. | RN-07, RN-08, RF-13, RF-14, RF-16 |
| D-08 | 2026-12-10 | ¿Alcance de psicólogos verificados? | Cuenta propia (nombre, tarjeta profesional, ciudad, contacto; sin foto), verificación por el admin, directorio público y respuestas con insignia. Foros verificados: POST-MVP. | RF-21, RF-22, RF-23, RN-11, RN-12 |
| D-09 | 2026-12-10 | ¿Quién crea foros y quién modera? | Foros fijos creados por el admin; moderadores anónimos designados por el admin por foro. Creación de foros por usuarios: POST-MVP. | RF-07, RF-18, RF-19, RN-13 |
| D-10 | 2026-12-10 | ¿Ocultamiento automático por reportes? | 3 reportes de 3 cuentas distintas ocultan provisionalmente el contenido (umbral configurable); un moderador lo restaura o confirma. Máximo 10 reportes por cuenta y día. | RF-17, RN-14 |
| D-11 | 2026-12-10 | ¿Diagnóstico inicial y recomendación (v1.0 RF-15/16)? | Se reemplaza por un check-in de ánimo opcional de una pregunta que sugiere categorías; «muy mal» abre el panel de ayuda. Sin puntajes ni historial. | RF-06 |
| D-12 | 2026-12-10 | ¿Audio ambiental y métricas sintéticas? | Audio: POST-MVP. Métricas con base sintética: descartadas; los contadores, si existen, son solo reales. El contenido de demo se marca como ejemplo. | RN-17, RF-25 |
| D-13 | 2026-12-10 | ¿Alcance de la auditoría? | Registro inmutable de eventos críticos (sin guardar texto de crisis) y lista cronológica para el admin filtrable por tipo. | RF-24, RN-15 |
| D-14 | 2026-12-10 | ¿Ante quién y cómo se demuestra el MVP? | Jurado académico, demo en vivo de 10–15 min desde URL pública, con guion y contenido de ejemplo. | RNF-12, RF-25 |
| D-15 | 2026-12-10 | ¿Recuperación de cuenta sin PII? | Frase de recuperación de 5 palabras mostrada una sola vez; alias + frase permiten nueva contraseña y generan frase nueva. Sesión recordada opcional en el dispositivo. Sin frase no hay recuperación (limitación avisada). | RF-03, RF-04 |
| D-16 | 2026-12-10 | ¿Control del autor sobre respuestas? | Al publicar elige: «respuestas y reacciones» (por defecto), «solo reacciones de apoyo» o «solo quiero ser leído»; puede cambiarlo después. | RF-11, RN-09 |
| D-17 | 2026-12-10 | ¿Se acepta el presupuesto de 36,0 h sin margen interno? | Sí. Orden de recorte si la Etapa 4 lo excede: RF-23 → RF-11 → RF-06. | Anexo C del SRS v2.0 |
| D-18 | 2026-12-10 | ¿Los visitantes sin cuenta leen foros? (S-01) | No. Solo ven portada, condiciones, directorio y panel de ayuda. | Matriz RBAC, RF-08 |
| D-19 | 2026-12-10 | ¿Eliminación de cuenta en el MVP? (S-04) | POST-MVP para la demo; pasa a MUST antes de cualquier piloto con usuarios reales. | R-11, alcance |
| D-20 | 2026-12-10 | ¿Se aprueba el SRS v2.0? | Sí. Etapa 1 cerrada; Etapa 2 desbloqueada. | Todos |
| D-21 | 2026-12-10 | Etapa 2: ¿en qué ecosistema es más productivo el desarrollador? | JavaScript / TypeScript en servidor y cliente. | Stack (Etapa 2) |
| D-22 | 2026-12-10 | ¿Proveedor del clasificador principal? | Claude (Anthropic), modelo rápido: Claude Haiku 5.5. El respaldo local se mantiene siempre. | RF-13, RF-14, RNF-05, RNF-16 |
| D-23 | 2026-12-10 | ¿Dónde se ejecuta el MVP? | Local primero (un solo programa Node con base de datos en archivo). Para 5–12 testers se publica en Render gratis, aceptando que se duerma y que los datos se reinicien (se recarga el contenido de ejemplo). Ajusta D-14: la demo puede ser local o en esa URL. | RNF-12, RNF-13, R-06, RF-36 |
| D-24 | 2026-12-10 | ¿Cómo se construye la interfaz? | React + Vite en TypeScript, servida por el mismo programa Node. | RNF-03, RNF-09 |
| D-25 | 2026-12-10 | ¿Se aprueban las elecciones técnicas propuestas (P)? | Sí: Express 5, Zod, SQLite con better-sqlite3 y Drizzle, Argon2id, sesión por cookie, CSS propio sin librería de componentes, Vitest + Supertest. | Arquitectura §1 |
| D-26 | 2026-12-10 | ¿Parámetros sin pantalla de administración? | Sí. Líneas, umbrales y límites se cambian editando `config/*.json` y reiniciando. | RF-22, RN-19 |
| D-27 | 2026-12-10 | ¿Medición de latencia de Haiku en la Etapa 5? | Sí. Si supera 3 s, el respaldo local mantiene RNF-06. | RNF-05, T-01 |
| D-28 | 2026-12-10 | ¿Se aprueba la arquitectura de la Etapa 2? | Sí. Etapa 2 cerrada; Etapa 3 desbloqueada. | Todos |
| D-29 | 2026-12-10 | Etapa 3: ¿qué tan estricto es el filtro para pedir reescritura? | Solo lo que daña a otros (insultos, burlas, sarcasmo hiriente, discriminación, amenazas, invalidar el dolor ajeno, incitar o aconsejar daño). Las groserías de desahogo y el lenguaje duro sobre uno mismo son SEGURO. | RF-13, RF-14, prompt de moderación |
| D-30 | 2026-12-10 | ¿Cuánto cambia la reescritura sugerida? | Cambio mínimo con la misma voz: solo se tocan las frases que dañan; se conserva el enojo o el desacuerdo; sin consejos, emojis ni frases de terapeuta. | RF-14, R-03 |
| D-31 | 2026-12-10 | ¿Cómo le habla EntreNos a la persona? | Tuteo, cálido y sereno, frases cortas, sin tecnicismos ni diminutivos condescendientes. | RNF-11, microcopia |
| D-32 | 2026-12-10 | ¿Dirección visual? | Cálida: arena, salvia y terracota suave, azul profundo para el panel de ayuda; solo modo claro en el MVP. | RNF-09, RNF-10 |
| D-33 | 2026-12-10 | ¿Texto de la casilla de consentimiento? | «Acepto que un servicio de IA revise mis textos sin saber quién soy»; la explicación legal completa queda en el resumen y la política de datos. | RF-01, RN-05 |
| D-34 | 2026-12-10 | ¿Ejemplos de calibración dentro del prompt? | No en la versión 1; se añaden solo si la batería da < 90 % (RNF-04). | Prompt de moderación |
| D-35 | 2026-12-10 | ¿Canal de contacto del responsable de datos? | Pendiente; debe definirse antes de que entren testers reales (E3-02). | Política de datos |
| D-36 | 2026-12-10 | ¿Se aprueba la Etapa 3? | Sí. Etapa 3 cerrada; Etapa 4 desbloqueada. | Todos |
| D-37 | 2026-12-10 | Etapa 4: ¿cómo se reparten las 48 h? | 6 jornadas de 8 h; cada jornada termina con algo que funciona de punta a punta y un commit. | Plan de ejecución |
| D-38 | 2026-12-10 | La re-estimación da 38,0 h (3,5 h de trabajo transversal). ¿Cómo se resuelve? | Se aplica D-17 completo: RF-23, RF-11 y RF-06 pasan a POST-MVP (35,5 h). Si sobra colchón, se recuperan en orden RF-06 → RF-11 → RF-23. Pruebas (8 h) y colchón intactos. | RF-06, RF-11, RF-23, RN-09, G-22 |
| D-39 | 2026-12-10 | ¿Se aprueba el plan de ejecución de 48 h? | Sí. Etapa 4 cerrada; Etapa 5 desbloqueada. | Todos |
| D-40 | 2026-12-10 | Etapa 5: ¿qué escriben los testers? | Uso libre real: es un piloto con personas. Exige pasar la puerta de salida del piloto (líneas verificadas, contacto del responsable, revisión de textos legales, consentimiento del piloto, retención del proveedor verificada, eliminación de cuenta). | Plan de piloto, RF-38 |
| D-41 | 2026-12-10 | ¿Cómo se acompaña a los testers? | Acceso abierto 3–5 días, con el contacto del responsable y las líneas de ayuda; sin facilitador presente. | Plan de piloto |
| D-42 | 2026-12-10 | ¿Control de acceso al registro durante el piloto? | Ninguno técnico: se confía en no compartir la URL. Riesgo aceptado; mitigación: no indexar el sitio y apagar el servicio al cerrar. | R-12 (Etapa 5) |
| D-43 | 2026-12-10 | ¿Qué pasa con los datos del piloto al cerrar? | Se borra la base completa; solo se conservan cifras agregadas sin texto. El consentimiento avisa que los datos pueden perderse antes por reinicios de Render. | Política de datos, plan de piloto |
| D-44 | 2026-12-10 | Consecuencia de D-19 + D-40 | La eliminación de cuenta por el usuario (RF-38) pasa a MUST-48H; se paga con 1 h del colchón (4,5 → 3,5 h) y se construye en J6. | RF-38, plan de ejecución |
| D-45 | 2026-12-10 | ¿Se aprueba la Etapa 5? | Sí. Las 5 etapas de diseño quedan cerradas; la construcción (J1) empieza solo con aprobación explícita. | Todos |
| D-46 | 2026-12-10 | ¿Qué foros (subtemas) tiene cada categoría? | 14 foros organizados por situación: **Prevención del suicidio:** «Cuando todo pesa demasiado», «Acompañar a alguien en riesgo», «Seguir después de la pérdida» · **Depresión:** «Días grises», «Ansiedad y estrés», «Soledad» · **Adicciones:** «Alcohol y otras sustancias», «Pantallas y apuestas», «Quienes acompañan» · **Historias anónimas:** «Familia y pareja», «Estudio y trabajo», «Lo que nunca he contado» · **Motivación:** «Pequeños logros», «Lo que me ayudó». El contenido de ejemplo pasa a 1 historia por foro (14). | RF-07, RF-36, `config/foros.json` |
