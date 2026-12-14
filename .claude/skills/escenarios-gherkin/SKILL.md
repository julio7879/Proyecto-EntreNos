---
name: escenarios-gherkin
description: Escribe criterios de aceptación de EntreNos en Gherkin en español (Característica, Escenario, Dado, Cuando, Entonces), independientes de la tecnología. Úsala al cerrar requisitos funcionales o al definir casos borde de seguridad, crisis y abuso.
---

# Escenarios Gherkin

## Formato
```gherkin
# language: es
Característica: <nombre> (RF-XX)

  Escenario: <resultado esperado en pocas palabras>
    Dado <estado inicial observable>
    Y <condición adicional>
    Cuando <una sola acción del usuario o del sistema>
    Entonces <resultado observable y medible>
    Y <efecto secundario verificable>
```

## Reglas
- Un `Cuando` por escenario.
- Sin tecnología: nada de "endpoint", "JSON", "código 403", "tabla" o "JWT". Usa lo que la persona ve o lo que queda registrado ("el sistema rechaza la acción y muestra…").
- Datos concretos de ejemplo (alias, textos, cantidades) en lugar de valores vagos.
- Cada escenario indica el RF o RN que verifica.

## Cobertura mínima de la Etapa 1
1. Registro anónimo: éxito, alias repetido, sin aceptar condiciones.
2. Publicación con reescritura IA: aceptar sugerencia y volver a editar.
3. Evasión del filtro: insulto velado e inyección de instrucciones.
4. Protocolo de crisis: detección automática y petición manual de ayuda.
5. Caída del clasificador IA: la publicación y la detección de crisis siguen funcionando.
6. Moderación de foro: ocultar contenido y aislamiento entre foros.
7. Inyección de código en el texto.
