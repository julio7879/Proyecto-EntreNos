---
name: srs-ieee29148
description: Redacta y revisa requisitos de software de EntreNos según ISO/IEC/IEEE 29148 (sucesor de IEEE 830), independientes de la tecnología. Úsala al escribir o auditar el SRS, requisitos funcionales (RF), no funcionales (RNF), reglas de negocio (RN) o la matriz de trazabilidad.
---

# Redacción de requisitos (ISO/IEC/IEEE 29148)

## Regla de oro de la Etapa 1
Los requisitos describen **qué** hace el sistema, nunca **cómo**. Prohibido nombrar lenguajes, frameworks, bases de datos, librerías, proveedores de IA o patrones de diseño. Si una restricción tecnológica es inevitable, va en la sección "Restricciones" con su justificación y queda marcada para la Etapa 2.

Ejemplo:
- ❌ "El sistema deberá usar JWT con Spring Security."
- ✅ "El sistema deberá invalidar la sesión de un usuario tras 30 minutos de inactividad."
- ❌ "El filtro usará Gemini API."
- ✅ "El sistema deberá clasificar cada texto antes de publicarlo en SEGURO, REQUIERE_REESCRITURA o RIESGO_DE_CRISIS, y seguir funcionando si el servicio de clasificación principal no responde."

## Formato de cada requisito
| Campo | Regla |
| :--- | :--- |
| ID | `RF-XX`, `RNF-XX`, `RN-XX`; nunca reutilizar un ID eliminado |
| Nombre | 2–6 palabras |
| Enunciado | "El sistema deberá…" + un solo comportamiento |
| Prioridad | `MUST-48H`, `QUICK-WIN` o `POST-MVP` |
| Origen | RF/RN del SRS v1.0, decisión `D-XX` o hallazgo de un usuario sintético |
| Verificación | prueba, inspección, demostración o análisis + criterio medible |

## Las 9 características de un buen requisito (29148 §5.2.5)
Necesario, apropiado, inequívoco, completo, singular, factible, verificable, correcto y conforme. Revisa cada RF contra esta lista.

## Palabras prohibidas (ambigüedad)
"rápido", "fácil", "amigable", "seguro" (sin métrica), "adecuado", "etc.", "y/o", "según sea necesario", "lo antes posible", "normalmente", "algunos". Reemplázalas por una cifra o un criterio observable.

## Trazabilidad obligatoria
- Tabla **v1.0 → v2.0**: cada RF-01…RF-18 y RN-01…RN-10 del documento de contexto con su destino (mantenido / reformulado / POST-MVP / eliminado) y el motivo.
- Cada RF nuevo apunta a su origen y a al menos un escenario Gherkin.

## Si hay dudas
Usa la skill `grill-me` antes de inventar un valor.
