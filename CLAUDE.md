# EntreNos — Contexto para Claude Code

> «Un espacio donde nuestras historias se encuentran»

Red social de apoyo emocional basada en texto: anonimato real, solo texto, filtro preventivo con IA que sugiere reescrituras empáticas, protocolo de crisis, moderación comunitaria y orientación hacia comunidades y psicólogos verificados.

## Restricciones del proyecto
- 1 solo desarrollador con asistencia intensiva de IA.
- MVP funcional y demostrable en 48 horas efectivas.

## Etapa actual: 4 — Plan de ejecución de 48 h (en curso)
- **Etapa 3 cerrada:** `docs/UX_y_Prompts_EntreNos_Etapa3.md` (D-36): voz, paleta, flujos, componentes y prompt de moderación v1.
- **Etapa 1 cerrada:** `docs/SRS_EntreNos_v2_MVP48h.md` (SRS v2.0, D-20) es la fuente de verdad de los requisitos; cualquier cambio exige una nueva decisión en `docs/DECISIONES.md`.
- **Etapa 2 cerrada:** `docs/ARQUITECTURA_EntreNos_Etapa2.md` (D-28). Stack: TypeScript, Node 22 + Express 5, SQLite (Drizzle), React + Vite, Claude Haiku 5.5 (`claude-haiku-5-5`) con respaldo local. Ejecución local primero y Render gratis para testers.
- `docs/SRS_y_Paquete_Tecnico_MVP.md` (v1.0) es **solo contexto histórico**.
- No avances a la Etapa 5 sin aprobación explícita del dueño del producto.

## Etapas
1. SRS v2.0 ✔ · 2. Arquitectura, stack, modelo de datos y API ✔ · 3. UX/UI y diseño de prompts de moderación ✔ · 4. Plan de ejecución de 48 h (actual) · 5. QA, red-teaming y despliegue.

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
