# EntreNos — Contexto para Claude Code

> «Un espacio donde nuestras historias se encuentran»

Red social de apoyo emocional basada en texto: anonimato real, solo texto, filtro preventivo con IA que sugiere reescrituras empáticas, protocolo de crisis, moderación comunitaria y orientación hacia comunidades y psicólogos verificados.

## Restricciones del proyecto
- 1 solo desarrollador con asistencia intensiva de IA.
- MVP funcional y demostrable en 48 horas efectivas.

## Etapa actual: 2 — Arquitectura, stack, modelo de datos y API (desbloqueada, sin iniciar)
- **Etapa 1 cerrada:** `docs/SRS_EntreNos_v2_MVP48h.md` (SRS v2.0) fue aprobado el 2026-12-10 (D-20). Es la fuente de verdad de los requisitos; cualquier cambio en él requiere una nueva decisión en `docs/DECISIONES.md`.
- La Etapa 2 parte de la sección 10 del SRS («Insumos para la Etapa 2») y debe cubrir los 35 RF dentro del presupuesto de 36 h.
- `docs/SRS_y_Paquete_Tecnico_MVP.md` (v1.0) es **solo contexto histórico**: sus decisiones técnicas (Spring Boot, Gemini, JWT, Gitflow, patrones) no aplican salvo que se vuelvan a elegir de forma justificada en la Etapa 2.
- No avances a la Etapa 3 sin aprobación explícita del dueño del producto.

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
