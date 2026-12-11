---
name: grill-me
description: Entrevista al dueño del producto EntreNos, una pregunta a la vez, hasta resolver toda ambigüedad antes de escribir o cerrar un requisito. Úsala cuando haya dudas sobre alcance, roles, reglas de negocio, seguridad emocional o prioridades, o cuando el usuario escriba /grill-me.
---

# Grill me — Interrogatorio de requisitos

Objetivo: llegar a un entendimiento compartido con el dueño del producto **antes** de escribir requisitos. Nunca rellenes un vacío con una suposición silenciosa.

## Cuándo activarla
- Un requisito admite dos o más interpretaciones razonables.
- Falta un dato que cambia el alcance, la prioridad o una regla de negocio.
- Una decisión ética o legal (crisis, menores, datos sensibles) no está tomada.
- Dos fuentes se contradicen (por ejemplo, el SRS v1.0 y una decisión nueva).

## Cómo preguntar
1. **Una pregunta por turno.** Espera la respuesta antes de la siguiente.
2. Cada pregunta incluye:
   - **Por qué importa:** qué requisito o riesgo depende de ella (1 línea).
   - **Opciones:** 2 a 4 alternativas concretas.
   - **Recomendación:** la opción que eliges y por qué, marcada como *(Recomendada)*.
3. Ordena las preguntas de mayor a menor impacto: primero lo que bloquea muchos requisitos.
4. Recorre el árbol de decisiones: si una respuesta abre nuevas dudas, síguelas antes de cambiar de tema.
5. Si la respuesta se puede deducir del repositorio o de `docs/DECISIONES.md`, no preguntes: búscala.
6. No preguntes por tecnología (lenguaje, framework, base de datos) en la Etapa 1: eso es de la Etapa 2.

## Cierre
- Para cuando no queden dudas que cambien requisitos, o cuando el usuario diga "basta".
- Registra cada decisión en `docs/DECISIONES.md` con el formato:
  `| D-XX | fecha | pregunta | decisión | requisitos afectados |`
- Resume en 3–5 líneas lo decidido antes de volver a la tarea.
