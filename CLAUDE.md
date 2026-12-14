# EntreNos — Contexto para Claude Code

> «Un espacio donde nuestras historias se encuentran»

Red social de apoyo emocional basada en texto: anonimato real, solo texto, filtro preventivo con IA que sugiere reescrituras empáticas, protocolo de crisis, moderación comunitaria y orientación hacia comunidades y psicólogos verificados.

## Restricciones del proyecto
- 1 solo desarrollador con asistencia intensiva de IA.
- MVP funcional y demostrable en 56 horas efectivas (7 jornadas de 8 h; ampliado desde 48 h por D-50 para eventos patrocinados e inicio en 3 columnas).

## Estado: MVP construido (J1–J7, `v1.0-mvp`) y fase 2 construida (J8–J17, `v1.1`). Pendiente: baterías contra Claude real, ensayos en vivo, prueba con NVDA de la fase 2 y la puerta de salida del piloto (ver `docs/DIARIO_EJECUCION.md`)
- **Fase 2:** `docs/PLAN_EJECUCION_EntreNos_Fase2.md` (D-82, ampliada por D-89) y Adenda B del SRS (RF-46 a RF-64, RN-21 a RN-24): fotos profesionales, galería de ilustraciones, Herramientas de calma, Mi diario, Carta a mi yo del futuro, 4 juegos con progreso y ranking voluntario, y Cartas a un desconocido.
- **Etapa 5 cerrada:** `docs/QA_RedTeam_Despliegue_EntreNos_Etapa5.md` (D-45): pruebas, red-teaming, despliegue y piloto con uso libre real tras la puerta de salida de 9 condiciones; RF-38 entra al MVP (D-44).
- **Etapa 4 cerrada:** `docs/PLAN_EJECUCION_EntreNos_Etapa4.md` (D-39): 6 jornadas de 8 h; RF-06, RF-11 y RF-23 en POST-MVP (D-38).
- **Etapa 3 cerrada:** `docs/UX_y_Prompts_EntreNos_Etapa3.md` (D-36): voz, paleta, flujos, componentes y prompt de moderación v1.
- **Etapa 1 cerrada:** `docs/SRS_EntreNos_v2_MVP48h.md` (SRS v2.0, D-20) es la fuente de verdad de los requisitos; cualquier cambio exige una nueva decisión en `docs/DECISIONES.md`.
- **Etapa 2 cerrada:** `docs/ARQUITECTURA_EntreNos_Etapa2.md` (D-28). Stack: TypeScript, Node 22 + Express 5, SQLite (Drizzle), React + Vite, Claude Haiku 5.5 (`claude-haiku-5-5`) con respaldo local. Ejecución local primero y Render gratis para testers.
- `docs/SRS_y_Paquete_Tecnico_MVP.md` (v1.0) es **solo contexto histórico**.
- Cada jornada (J1–J7) empieza con aprobación explícita del dueño del producto y termina con diario y commit en `develop`. Diseño visual: Design System v1.0 (D-57 a D-61; Adenda C del documento UX).

## Etapas
1. SRS v2.0 ✔ · 2. Arquitectura, stack, modelo de datos y API ✔ · 3. UX/UI y diseño de prompts de moderación ✔ · 4. Plan de ejecución de 48 h ✔ · 5. QA, red-teaming y despliegue ✔.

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
