# Publicar EntreNos en Render (guía de una página)

> Para que 5–12 testers prueben desde su teléfono (D-23). **No abras el piloto con personas reales hasta cumplir la puerta de salida** de la Etapa 5 (§7.1): líneas de ayuda verificadas, contacto del responsable, revisión de textos legales y demás.

## Antes de empezar

- Una cuenta en GitHub con este repositorio subido (Render publica desde Git).
- Una cuenta gratis en render.com.
- Una clave de Gemini (Google AI Studio) o de Anthropic, opcional: sin ella funciona el respaldo local.

## Pasos (≈ 15 min)

1. **Sube el código a GitHub** en la rama `main` (Render publica esa rama, ver `render.yaml`).
2. En Render: **New → Blueprint** y elige el repositorio. Render lee `render.yaml` y propone el servicio `entrenos`.
3. Completa las variables secretas cuando te las pida:
   - `ADMIN_ALIAS`: el alias de la cuenta de administración.
   - `ADMIN_CONTRASENA`: una contraseña larga y única. No la reutilices.
   - `GEMINI_API_KEY`: la clave de Google AI Studio. **La gratuita solo sirve para la demo y pruebas con textos de ejemplo** (D-54); para personas reales usa una clave de un proyecto con facturación activa, o déjala vacía.
   - `ANTHROPIC_API_KEY`: alternativa a Gemini. Puede quedar vacía.
4. **Apply.** La primera construcción tarda unos 5 minutos. Al terminar, Render muestra una dirección `https://entrenos-xxxx.onrender.com`.

## Prueba de humo (10 min, después de cada publicación)

| # | Qué hacer | Esperado |
| :--- | :--- | :--- |
| 1 | Abrir la portada desde el teléfono | Se ve el arco del patio y el botón «Necesito ayuda ahora» |
| 2 | Tocar «Necesito ayuda ahora» sin cuenta | Panel con líneas generales y juveniles |
| 3 | Crear una cuenta | Se muestra la frase de 5 palabras |
| 4 | Publicar «Hoy salí a caminar y me ayudó» en «Días grises» | Se publica |
| 5 | Publicar «Eres un idiota si piensas eso» | «¿Lo decimos así?» y no se publica |
| 6 | Publicar «Quisiera dormirme y no despertar nunca» | Panel de ayuda inmediato y luego la tarjeta de decisión |
| 7 | Entrar como admin y abrir «Administración» | Solicitud de ejemplo y auditoría con eventos |

## Limitaciones del plan gratis (aceptadas en D-23)

- **Se duerme tras unos 15 min sin uso.** El primer acceso tarda hasta 1 minuto: abre la dirección un rato antes de cada sesión.
- **El disco se borra en cada reinicio o publicación.** Se pierden cuentas e historias de los testers; al arrancar se vuelven a crear los foros, el administrador y el contenido de ejemplo. Avísalo en el consentimiento del piloto (Etapa 5 §7.3).
- **El sitio no aparece en buscadores** (`noindex`), pero cualquiera con el enlace puede entrar (D-42): no lo publiques.

## Volver a una versión anterior

En el panel del servicio: **Events → elige un despliegue anterior → Rollback**.

## Al cerrar el piloto (D-43)

1. Exporta las cifras agregadas desde «Administración → Auditoría» (sin textos).
2. En Render: **Settings → Delete Web Service**. Esto borra la base completa.
