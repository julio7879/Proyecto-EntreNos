---
name: guardian-alcance-48h
description: Filtra requisitos e ideas de EntreNos con la pregunta "¿puede 1 desarrollador con IA construir, integrar y probar esto en menos de 48 horas sin romper el MVP?". Úsala al priorizar, al clasificar propuestas del panel de usuarios o cuando el alcance crece.
---

# Guardián de alcance (1 dev + IA, 48 h)

## Presupuesto
- 48 horas efectivas en total. Reserva fija: **8 h** para pruebas, corrección de errores y preparación de la demo, y **4 h** de colchón para imprevistos.
- Quedan **36 h** para construir. La suma de estimaciones `MUST-48H` + `QUICK-WIN` no puede superarlas.

## Clasificación
| Etiqueta | Criterio |
| :--- | :--- |
| `MUST-48H` | Sin esto EntreNos no cumple su promesa: anonimato, solo texto, filtro preventivo, protocolo de crisis, moderación básica |
| `QUICK-WIN` | Alto impacto en seguridad o empatía y ≤ 1 h de trabajo con IA |
| `POST-MVP` | Valioso pero pone en riesgo la entrega |
| `DESCARTADO` | Contradice la ética del producto o no aporta al objetivo; justifica |

## Cómo estimar sin stack definido
Estima en **tallas** y conviértelas: XS = 0,5 h · S = 1 h · M = 2–3 h · L = 4–6 h · XL = > 6 h (dividir o pasar a POST-MVP).
Indica la incertidumbre (baja/media/alta). Las estimaciones se recalculan en la Etapa 4, con el stack ya elegido.

## Salida
Tabla: `ID | Propuesta | Etiqueta | Talla | Horas | Justificación`, seguida de la suma de horas contra el presupuesto de 36 h.

## Reglas
- Ante la duda entre MUST-48H y POST-MVP, gana POST-MVP salvo que afecte la seguridad de una persona en crisis.
- Nunca recortes el protocolo de crisis ni el anonimato para ganar tiempo.
