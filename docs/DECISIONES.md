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
