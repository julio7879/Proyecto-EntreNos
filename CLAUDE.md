# EntreNos — Contexto para Claude Code

> «Un espacio donde nuestras historias se encuentran»

Red social de apoyo emocional basada en texto: anonimato real, solo texto, filtro preventivo con IA que sugiere reescrituras empáticas, protocolo de crisis, moderación comunitaria y orientación hacia comunidades y psicólogos verificados.

## Restricciones del proyecto
- 1 solo desarrollador con asistencia intensiva de IA.
- MVP funcional y demostrable en 48 horas efectivas.

## Etapa actual: 1 — Especificación de Requisitos (SRS v2.0)
- **El stack tecnológico NO está definido.** No propongas ni asumas lenguajes, frameworks, bases de datos ni proveedores de IA hasta la Etapa 2.
- `docs/SRS_y_Paquete_Tecnico_MVP.md` (v1.0) es **solo contexto histórico**: sirve para entender la idea y rescatar requisitos, no es una base que deba respetarse. Sus decisiones técnicas (Spring Boot, Gemini, JWT, Gitflow, patrones) no aplican.
- Entregable: `docs/SRS_EntreNos_v2_MVP48h.md`.
- No avances a la Etapa 2 sin aprobación explícita del dueño del producto.

## Etapas
1. SRS v2.0 (actual) · 2. Arquitectura, stack, modelo de datos y API · 3. UX/UI y diseño de prompts de moderación · 4. Plan de ejecución de 48 h · 5. QA, red-teaming y despliegue.

## Skills del proyecto (`.claude/skills/`)
| Skill | Para qué |
| :--- | :--- |
| `grill-me` | Preguntar al dueño del producto, una pregunta a la vez, ante cualquier duda |
| `srs-ieee29148` | Redactar requisitos verificables y sin tecnología |
| `panel-usuarios-sinteticos` | Simular a los 5 usuarios (incluido el adversario) |
| `guardian-alcance-48h` | Priorizar contra el presupuesto de 48 h |
| `seguridad-emocional` | Revisar anonimato, crisis, moderación IA y marco legal |
| `escenarios-gherkin` | Criterios de aceptación en Gherkin en español |

## Reglas de trabajo
- Ante una duda que cambie un requisito, usa `grill-me`; no supongas.
- Toda decisión del dueño del producto se registra en `docs/DECISIONES.md`.
- Idioma: español técnico claro. Commits con Conventional Commits.
- Nunca recortes el protocolo de crisis ni el anonimato para ganar tiempo.
