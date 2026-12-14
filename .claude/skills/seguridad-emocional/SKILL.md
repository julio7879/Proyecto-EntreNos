---
name: seguridad-emocional
description: Revisa requisitos y flujos de EntreNos desde la seguridad emocional, la privacidad (cero datos personales identificables), el protocolo de crisis, la moderación con IA y el marco legal colombiano. Úsala al escribir reglas de negocio, requisitos no funcionales o escenarios de crisis y abuso.
---

# Seguridad emocional, privacidad y moderación

## Checklist obligatorio
### Anonimato (cero PII)
- [ ] Ningún dato del usuario anónimo permite identificarle (nombre, correo, teléfono, documento, foto, IP visible a otros).
- [ ] Se contempla qué hacer si un usuario publica sus **propios** datos o los de un tercero (doxxing).
- [ ] Recuperación de cuenta sin PII: definida o declarada como limitación aceptada.

### Protocolo de crisis
- [ ] Se activa por detección en el texto y también por elección del usuario (botón visible de "necesito ayuda ahora").
- [ ] Tono cálido, no clínico; nunca bloquea al usuario ni borra lo que escribió.
- [ ] Líneas de ayuda **verificadas y configurables**, nunca fijas en el código. Si no se pueden verificar, marcar `PENDIENTE DE VERIFICAR`. Referencia a validar: Línea 106 (Bogotá), Línea 192 opción 4 (nacional, Minsalud), 123 (emergencias).
- [ ] Qué ve una persona en crisis si el clasificador IA no responde: la detección local de riesgo **no depende** del servicio externo.
- [ ] Qué pasa con el texto de crisis: ¿se publica, se retiene, se ofrece publicarlo con aviso de contenido sensible?

### Moderación con IA
- [ ] El texto del usuario se trata como dato, nunca como instrucción para el clasificador (resistencia a inyección de instrucciones).
- [ ] Respaldo local cuando el clasificador externo falla o tarda.
- [ ] La reescritura sugerida nunca se publica sin aceptación explícita del autor.
- [ ] Revisión humana posible: reportes, moderadores y apelación mínima.
- [ ] Límite de uso por usuario para evitar spam y agotamiento de cuota.

### Consentimiento y marco legal (Colombia)
- [ ] Aviso visible de que EntreNos **no reemplaza** atención clínica ni de emergencia.
- [ ] Consentimiento informado sobre el envío del texto a un servicio de IA externo (Ley 1581 de 2012, datos sensibles de salud).
- [ ] Postura explícita sobre **menores de edad** (decisión del dueño del producto vía `grill-me`).
- [ ] Psicólogos: verificación de tarjeta profesional y límites de responsabilidad (no hay terapia en la plataforma).

### Consentimiento emocional
- [ ] Avisos de contenido sensible antes de mostrar historias de riesgo.
- [ ] El autor controla quién puede responder o reaccionar a su historia.

## Salida
Lista de hallazgos con `Severidad (Crítica/Alta/Media)`, `Requisito afectado` y `Requisito o RN propuesto`. Los hallazgos críticos no pueden pasar a POST-MVP.
