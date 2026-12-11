# EntreNos

«Un espacio donde nuestras historias se encuentran».

Red social de apoyo emocional basada en texto: anonimato real, filtro preventivo con IA, protocolo de crisis y moderación comunitaria. Proyecto académico; el diseño completo está en [`docs/`](docs/).

> EntreNos no reemplaza la atención psicológica ni de emergencia.

## Ejecutar en local

Requisitos: Node.js 22 LTS.

1. `npm install`
2. Copia `.env.example` como `.env` y completa `ADMIN_ALIAS` y `ADMIN_CONTRASENA`. Desde la jornada J2 hace falta también `ANTHROPIC_API_KEY`.
3. `npm run sembrar` crea la base con las categorías, los foros, el administrador y el contenido de ejemplo (`SIN_EJEMPLOS=1` para omitirlo).
4. `npm run dev` y abre http://localhost:5173.

## Comandos

| Comando | Qué hace |
| :--- | :--- |
| `npm run dev` | API (puerto 3000) e interfaz (puerto 5173) con recarga automática |
| `npm test` | Pruebas de escenarios y reglas |
| `npm run typecheck` | Comprobación de tipos |
| `npm run build` y `npm start` | Compila la interfaz y la sirve desde el mismo proceso (modo producción) |
| `npm run sembrar` | Siembra la base (se puede repetir sin duplicar) |

## Publicar para testers

Ver [`docs/DESPLIEGUE_RENDER.md`](docs/DESPLIEGUE_RENDER.md): Render gratis desde `render.yaml`, prueba de humo y limitaciones.

## Documentación

SRS, arquitectura, UX y prompts, plan de ejecución, QA y piloto: ver [`docs/`](docs/). Las decisiones del dueño del producto están en [`docs/DECISIONES.md`](docs/DECISIONES.md) y el avance diario en [`docs/DIARIO_EJECUCION.md`](docs/DIARIO_EJECUCION.md).
