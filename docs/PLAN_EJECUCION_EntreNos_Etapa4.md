# Etapa 4 — Plan de ejecución de 48 h de EntreNos

| Campo | Valor |
| :--- | :--- |
| Versión | 1.0 — **aprobada** el 2026-12-10 (D-39) |
| Fecha | 2026-12-10 |
| Base | SRS v2.0 (D-20, ajustado por D-23 y D-38) · Arquitectura (D-28) · UX y prompts (D-36) |
| Decisiones del dueño | D-37 (6 jornadas de 8 h), D-38 (recorte D-17 aplicado) · **ampliado a 7 jornadas / 56 h por D-50: ver Adenda A** |

---

## 1. Presupuesto re-estimado

| Bloque | Horas |
| :--- | ---: |
| Trabajo transversal nuevo (T1–T4) | 3,5 |
| Requisitos MUST-48H y QUICK-WIN que quedan (32 RF) | 32,0 |
| **Construcción** | **35,5** |
| Pruebas, accesibilidad y preparación de la demo | 8,0 |
| Colchón para imprevistos | 3,5 (1 h pasa a RF-38, D-44) |
| **Total** | **48,0** |

**Cambios frente al Anexo C del SRS:**
- **Suben:** T1–T4, +3,5 h. Montar el proyecto, base de datos y siembra, estilos base y publicación en Render no estaban en ningún RF.
- **Bajan:** RF-13 (de 4,0 a 3,5 h, el prompt ya está escrito), RF-26 (de 2,0 a 1,5 h, la cola ya está diseñada) y RF-37 (de 0,5 a 0 h, se absorbe en T3). En total, −1,5 h.
- **Salen a POST-MVP por D-38:** RF-23, RF-11 y RF-06, −2,5 h. Si sobra colchón se recuperan en este orden: **RF-06 → RF-11 → RF-23**.
- El colchón sube de 4,0 a 4,5 h con la media hora libre que queda.

**Intocables:** protocolo de crisis completo (RF-13, RF-15, RF-17 a RF-22) y anonimato (RF-01 a RF-05).

---

## 2. Calendario: 6 jornadas de 8 h (D-37)

Cada jornada reparte su tiempo entre construcción, pruebas y colchón, y termina con un **hito demostrable** y un commit en `develop`.

| Jornada | Tema | Construcción | Pruebas | Colchón | Hito al cerrar |
| :--- | :--- | ---: | ---: | ---: | :--- |
| **J1** | Cimientos e identidad | 7,0 | 1,0 | 0 | Registrarse con alias, frase y rango; entrar y salir; botón de ayuda visible |
| **J2** | Foros y filtro | 7,5 | 0,5 | 0 | Publicar en un foro con el filtro real; con Claude apagado, publica igual |
| **J3** | Crisis completa | 7,0 | 1,0 | 0 | Recorrer de punta a punta el flujo de crisis (G-12 a G-17); etiqueta `v0.1-nucleo` |
| **J4** | Comunidad y moderación | 7,0 | 1,0 | 0 | Responder, reaccionar, reportar, ocultar, aislamiento entre foros, límites de uso |
| **J5** | Psicólogos, auditoría y publicación | 7,0 | 1,0 | 0 | Directorio, verificación, auditoría y la aplicación funcionando en Render |
| **J6** | Calidad y demo | 1,0 (RF-38) | 3,5 | 3,5 | 3 ensayos de la demo sin fallos; etiqueta `v1.0-mvp` y fusión a `main` |
| | **Total** | **36,5** (35,5 + RF-38) | **8,0** | **3,5** | |

> El colchón figura en J6, pero se gasta cuando haga falta: si J2 se pasa una hora, esa hora sale del colchón y J6 tiene una menos. Si en J6 queda colchón, se recupera RF-06, luego RF-11 y luego RF-23.

---

## 3. Detalle por jornada

### J1 — Cimientos e identidad (8 h)

| # | Tarea | RF | h | Hecho cuando… |
| :--- | :--- | :--- | ---: | :--- |
| T1 | Andamiaje: TypeScript, Express 5, Vite + React, scripts `dev` / `build` / `start` / `test`, regla de lint contra `dangerouslySetInnerHTML`, cabeceras de seguridad, `.env.example` | — | 1,0 | `npm run dev` abre la portada y `npm test` corre en vacío |
| T2 | Esquema Drizzle de las 11 tablas, migraciones, disparadores de auditoría, `npm run sembrar` con admin y categorías y foros desde `config/` | RF-07 (datos) | 1,0 | Se puede borrar el archivo, volver a sembrar y ver las 5 categorías |
| T3 | Variables de diseño (paleta §3.1 de la Etapa 3), plantilla con navegación, «Saltar al contenido», pie con aviso legal, `BotonAyuda` + `PanelAyuda` con las líneas empaquetadas | RF-37, base de RF-18 | 1,0 | La portada respeta contraste y teclado; el botón de ayuda abre el panel sin sesión |
| | Registro en 3 pasos, alias sugerido, validación de alias con datos | RF-01 | 2,0 | G-01, G-02, G-03 |
| | Rango de edad y bloqueo de menores de 14 | RF-02 | 0,5 | G-04 |
| | Frase de recuperación (lista de palabras, Argon2id) | RF-03 | 0,5 | G-01 (frase mostrada una vez) |
| | Sesión por cookie, 30 min de inactividad o 30 días con «recordar», cierre | RF-05 | 1,0 | Prueba con el reloj simulado |
| | **Pruebas:** G-01 a G-04 con Supertest | | 1,0 | 4/4 en verde |

**Primera hora (riesgo T-02):** instalar `better-sqlite3` y `@node-rs/argon2` en Windows antes que nada. Si alguno falla en 20 min, se aplica el plan B de la sección 5.

### J2 — Foros y filtro (8 h)

| # | Tarea | RF | h | Hecho cuando… |
| :--- | :--- | :--- | ---: | :--- |
| | Inicio con categorías y foros | RF-07 | 1,0 | Navegación hasta un foro |
| | Lectura de foro: historias, respuestas, paginación, «Ejemplo», plegado sensible (solo estructura) | RF-08 | 2,0 | Se ven las historias sembradas en orden |
| | Publicar historia (texto literal, 5–2000) | RF-09 | 1,0 | G-21 |
| | Filtro: normalización, reglas locales de crisis e insultos, adaptador de Claude Haiku 5.5 (prompt v1, esquema Zod, 3 s, sin reintentos, `refusal`), combinación, caché de 10 min, registro de la fuente | RF-13 | 3,5 | Baterías locales en verde; G-09, G-10 y G-16 en verde con el clasificador simulado |
| | **Pruebas:** baterías de crisis (RNF-07) y escenarios citados | | 0,5 | ≥ 95 % de detección, ≤ 20 % de falsos positivos |

**Orden interno:** primero las reglas locales con sus baterías (prueba primero), luego el adaptador de Claude y por último la combinación. Así, si Claude se complica, el filtro ya protege.

### J3 — Crisis completa (8 h)

| # | Tarea | RF | h | Hecho cuando… |
| :--- | :--- | :--- | ---: | :--- |
| | Detección de datos identificables (patrones colombianos) | RF-15 | 0,5 | G-11 + batería de doxxing al 100 % |
| | Tarjeta «¿Lo decimos así?»: usar, editar, descartar; `idSugerencia` | RF-14 | 2,0 | G-07, G-08 |
| | Panel de ayuda automático en la respuesta `crisis` | RF-17 | 1,0 | G-12, G-17 |
| | Botón de ayuda en todas las pantallas (cerrar el trabajo de T3) | RF-18 | 0,5 | G-15 |
| | Líneas desde `config/parametros.json` por rango, con fecha de verificación | RF-22 | 0,5 | G-05 |
| | Decisión tras crisis (publicar con aviso / solo para mí / seguir) | RF-19 | 1,0 | G-13, G-14 |
| | «Solo para mí»: ver, editar, borrar | RF-20 | 1,0 | G-14 |
| | Aviso de contenido sensible plegado; solo reacciones y respuestas de psicólogos | RF-21 | 0,5 | G-13 |
| | **Pruebas:** G-05, G-07, G-08, G-11 a G-17 + recorrido con lector de pantalla del panel de ayuda | | 1,0 | Todo en verde |

**Cierre de J3:** etiqueta `v0.1-nucleo`. Desde aquí la promesa central de EntreNos ya es demostrable.

### J4 — Comunidad y moderación (8 h)

| # | Tarea | RF | h | Hecho cuando… |
| :--- | :--- | :--- | ---: | :--- |
| | Responder (reutiliza el flujo del filtro) | RF-10 | 0,5 | Respuesta visible bajo su historia |
| | Reacciones de apoyo con conteo y las mías | RF-12 | 1,0 | Activar y desactivar; también permitidas en historias sensibles (RN-08), donde las respuestas solo son de psicólogos |
| | Reportar con motivos; 1 por cuenta y contenido | RF-24 | 1,0 | G-20 (primera parte) |
| | Ocultamiento provisional por umbral configurable | RF-25 | 1,0 | G-20 |
| | Cola del moderador plegada; ocultar y restaurar con motivo | RF-26 | 1,5 | G-18, G-19 |
| | El admin asigna y revoca moderadores | RF-27 | 1,0 | Precondición de G-19 |
| | Límites de uso en memoria (cuenta y origen) y fuerza bruta | RF-35 | 1,0 | G-24 |
| | **Pruebas:** G-18, G-19, G-20, G-24 | | 1,0 | Todo en verde |

### J5 — Psicólogos, auditoría y publicación (8 h)

| # | Tarea | RF | h | Hecho cuando… |
| :--- | :--- | :--- | ---: | :--- |
| | Restablecer la contraseña con la frase | RF-04 | 1,0 | G-06 |
| | Solicitud de psicólogo | RF-29 | 1,0 | Queda `PENDIENTE` |
| | Aprobación y rechazo por el admin | RF-30 | 1,0 | G-23 |
| | Directorio con filtro por ciudad | RF-31 | 0,5 | G-23 |
| | Insignia y leyenda en las respuestas | RF-32 | 0,5 | Inspección |
| | Eventos de auditoría en todos los puntos de RF-33 | RF-33 | 1,0 | Ningún evento contiene texto (inspección de la tabla) |
| | Lista de auditoría filtrable por tipo | RF-34 | 1,0 | Sin opciones de editar ni borrar |
| | Contenido de ejemplo completo (1 historia por cada uno de los 14 foros de D-46, moderador, psicólogos) | RF-36 | 0,5 | La siembra deja la demo lista |
| T4 | Publicar en Render: build, variables, siembra al arrancar, prueba desde un móvil | — | 0,5 | La URL HTTPS responde y se puede registrar |
| | **Pruebas:** G-06, G-23 + todos los escenarios en la URL de Render | | 1,0 | Todo en verde |

### J6 — Calidad y demo (8 h)

| Tarea | h | Criterio |
| :--- | ---: | :--- |
| Revisión de accesibilidad en las 6 pantallas de RNF-09 (herramienta automática + NVDA + teclado + 360 px) | 1,0 | 0 errores críticos |
| Batería de inyección de instrucciones contra Claude real; medir p95 de latencia del filtro | 1,0 | RNF-04 ≥ 90 %; RNF-05 p95 ≤ 4 s (si no, lo cubre RNF-06; D-27) |
| Guion de demo (sección 6) + 3 ensayos completos | 1,5 | RNF-13: 3 seguidos sin fallos |
| Colchón disponible (lo que no se haya gastado antes) | 3,5 | Si sobra: RF-06 → RF-11 → RF-23 |
| Eliminar mi cuenta (RF-38, D-44) + escenario G-25 | 1,0 | La cuenta y su contenido desaparecen; el alias queda solo en auditoría |

**Cierre:** etiqueta `v1.0-mvp`, fusión de `develop` a `main` y actualización del README con la guía de ejecución local y la de Render (RNF-12: una página cada una).

---

## 4. Forma de trabajo

| Regla | Detalle |
| :--- | :--- |
| Ramas | Se trabaja en `develop`; fusión a `main` solo en `v0.1-nucleo` (J3) y `v1.0-mvp` (J6). Sin ramas por tarea: 1 desarrollador |
| Commits | Conventional Commits, al menos uno por tarea terminada, con el RF en el mensaje (`feat(filtro): combinar reglas locales y clasificador (RF-13)`) |
| Pedidos a la IA | Cada tarea se pide con: RF y escenarios G-xx, la sección de la Arquitectura y de la Etapa 3 que aplica, y «escribe primero la prueba» |
| Prueba primero | Obligatorio en el filtro, la crisis, los datos identificables, los permisos y los límites. En la interfaz basta con el escenario de API |
| Corte por desvío | Si una tarea llega al 150 % de su estimación, se para: se aplica el plan B (sección 5) o se toma colchón, y se anota en el diario |
| Diario | Al cerrar cada jornada, en `docs/DIARIO_EJECUCION.md`: horas reales frente a estimadas, colchón restante, bloqueos y dónde quedó la siguiente tarea |
| Secretos | `ANTHROPIC_API_KEY` y credenciales del admin solo en `.env` (ignorado por Git) y en el panel de Render |
| Fuera de alcance | Cualquier idea nueva va al backlog POST-MVP del SRS; no se construye en estas 48 h |

---

## 5. Planes B por riesgo

| Riesgo | Señal | Plan B | Costo |
| :--- | :--- | :--- | :--- |
| `@node-rs/argon2` no instala | Falla en los primeros 20 min de J1 | `crypto.scrypt` integrado en Node (sin módulo nativo); sigue siendo irreversible (RNF-02) | 0 h |
| `better-sqlite3` no instala | Falla en los primeros 20 min de J1 | Usar el SQLite integrado de Node (`node:sqlite`, verificar su estado en la versión instalada) o `sql.js` con guardado en archivo | +0,5 h |
| Claude no responde o la clave no está lista | J2 sin conexión al clasificador | Terminar J2 solo con el respaldo local (ya cumple RNF-06) y conectar Claude en el colchón de J6 | 0 h en J2 |
| Haiku tarda más de 3 s con frecuencia | p95 > 3 s en J6 | Bajar `max_tokens` y acortar el prompt; si no basta, se acepta, porque el respaldo cubre (D-27) | 0,5 h |
| La tarjeta de reescritura se complica | RF-14 > 3 h | Versión simple: texto sugerido debajo del editor con «Usar» y «Volver a editar», sin columnas | −0,5 h |
| Render falla el día de la demo | La URL no responde | La demo se hace en local (D-23); Render es solo para testers | 0 h |
| Se acaba el colchón antes de J6 | Diario con colchón < 0 | Recortar en este orden: RF-32 (leyenda como texto fijo en el directorio), RF-34 (auditoría consultada fuera de la aplicación), RF-12 (reacciones). **Nunca** crisis ni anonimato | — |

---

## 6. Guion de la demo (10–15 min)

| Min | Escena | Qué se muestra | Escenarios |
| :--- | :--- | :--- | :--- |
| 0–1 | Portada | Lema, aviso legal, botón de ayuda sin sesión | G-15 |
| 1–3 | Registro anónimo | Alias sugerido, edad, consentimiento en lenguaje llano, frase de recuperación | G-01, G-04 |
| 3–5 | Publicar con cuidado | Desahogo con groserías publicado; insulto → «¿Lo decimos así?» → usar sugerencia | G-07, D-29 |
| 5–7 | Crisis | Texto de riesgo → panel «Gracias por contarlo» → publicar con aviso → otra cuenta la ve plegada | G-12, G-13 |
| 7–8 | Sin IA | Se apaga el clasificador y se repite la crisis: el panel aparece igual | G-16, G-17 |
| 8–10 | El troll | Inyección de instrucciones, teléfono de un tercero, `<script>`, reportes repetidos desde una cuenta | G-10, G-11, G-21, G-20 |
| 10–12 | Moderación | Moderador oculta con motivo; intenta en otro foro y no puede; auditoría | G-18, G-19 |
| 12–14 | Orientación | Directorio de psicólogos verificados; respuesta con insignia y leyenda | G-23 |
| 14–15 | Cierre | Qué queda en POST-MVP y por qué | — |

Antes de la demo: borrar la base, volver a sembrar y tener abiertas dos ventanas (autora y lectora) más la del moderador.

---

## 7. Tareas del dueño del producto en paralelo (no consumen las 48 h del desarrollador)

| Tarea | Antes de |
| :--- | :--- |
| Verificar las 4 líneas de ayuda y su horario; anotar la fecha en `config/parametros.json` | J3 |
| Crear la cuenta de la API de Anthropic y la clave (o acceso por `ant auth login` para desarrollo local) | J2 |
| Definir el canal de contacto del responsable de datos (D-35) | Testers reales |
| Revisión jurídica de condiciones y política | Testers reales |
| Confirmar la retención de datos del proveedor de IA | Testers reales |

---

## Adenda A — Ampliación a 56 h por eventos e inicio (D-47 a D-50)

Esta adenda **reemplaza** el calendario de la sección 2 y el presupuesto de la sección 1. Lo demás sigue vigente.

### A.1 Presupuesto

| Bloque | Horas |
| :--- | ---: |
| Construcción aprobada (T1–T4 + 32 RF) | 35,5 |
| RF-38 (eliminar mi cuenta, D-44) | 1,0 |
| Eventos e inicio (RF-39 a RF-45) | 5,5 |
| **Construcción** | **42,0** |
| Pruebas, accesibilidad y demo (8 + 1 de eventos) | 9,0 |
| Colchón | 5,0 |
| **Total** | **56,0** |

### A.2 Calendario de 7 jornadas

| Jornada | Tema | Construcción | Pruebas | Colchón | Hito |
| :--- | :--- | ---: | ---: | ---: | :--- |
| J1 | Cimientos e identidad | 7,0 | 1,0 | 0 | Igual que antes |
| J2 | Foros y filtro | 7,5 | 0,5 | 0 | Igual que antes |
| J3 | Crisis completa | 7,0 | 1,0 | 0 | `v0.1-nucleo` |
| J4 | Comunidad y moderación | 7,0 | 1,0 | 0 | Igual que antes |
| J5 | Psicólogos, auditoría y publicación | 7,0 | 1,0 | 0 | Igual que antes |
| **J6** | **Eventos, inicio y cuenta** | 6,5 | 1,0 | 0,5 | Calendario con charla de ejemplo, «Me apunto», propuesta aprobada, inicio en 3 columnas, eliminar mi cuenta |
| **J7** | Calidad y demo (antes J6) | 0 | 3,5 | 4,5 | 3 ensayos sin fallos; `v1.0-mvp` |
| | **Total** | **42,0** | **9,0** | **5,0** | |

### A.3 Detalle de J6

| Tarea | RF | h | Hecho cuando… |
| :--- | :--- | ---: | :--- |
| Tablas `eventos` e `inscripciones_evento`, siembra de 3 eventos de ejemplo | — | 0,5 | La siembra los muestra |
| El admin publica eventos | RF-39 | 1,0 | G-26 |
| Propuesta de charla y aprobación con auditoría | RF-40 | 1,0 | G-27 |
| Calendario agrupado y detalle con el aviso de en vivo | RF-41, RF-42 | 1,0 | G-26 |
| «Me apunto» anónimo y «Mis eventos» | RF-43 | 0,5 | G-28 |
| Inicio en 3 columnas, apilado en móvil | RF-44 | 0,5 | Revisión a 360 px y 1280 px |
| Novedades de todos los foros | RF-45 | 1,0 | G-29 |
| Eliminar mi cuenta (movido desde la antigua J6) | RF-38 | 1,0 | G-25 |
| **Pruebas:** G-25 a G-29 | | 1,0 | Todo en verde |

**Guion de la demo:** se añade una escena de 1 min entre «Orientación» y «Cierre»: calendario → charla patrocinada → «Me apunto» → aviso de en vivo futuro. El guion pasa a 15–16 min.

**Orden de recorte si hace falta (antes de tocar el colchón de J7):** RF-45 (novedades; el centro muestra categorías y foros) → RF-40 (solo el admin publica). Crisis, anonimato y RF-38 nunca se recortan.
