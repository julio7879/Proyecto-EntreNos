# Fase 2 — Plan de ejecución por jornadas de EntreNos

| Campo | Valor |
| :--- | :--- |
| Versión | 1.1 — **aprobada** el 2026-12-14 (D-82); ampliada a 80 h por D-89 (Adenda A) |
| Fecha | 2026-12-14 |
| Base | MVP `v1.0-mvp` · Decisiones D-74 a D-81 · Design System v1.0 con la paleta «Noche serena» (D-73) |
| Alcance | Imágenes (galería y fotos profesionales), 6 juegos, El jardín con ranking, Mi diario, Carta a mi yo del futuro y Cartas a un desconocido |

---

## 1. Presupuesto

| Bloque | Horas |
| :--- | ---: |
| Preparación (cerrar lo pendiente, ampliar el SRS y los escenarios) | 2,0 |
| Imágenes (D-74, D-75) | 8,5 |
| Juegos individuales (D-77) | 6,5 |
| El jardín y el ranking (D-79) | 4,5 |
| Mi diario y Carta a mi yo del futuro (D-80) | 5,0 |
| Cartas a un desconocido (D-81) | 6,5 |
| Ampliar «Eliminar mi cuenta» (RF-38) a los datos nuevos | 1,0 |
| **Construcción** | **34,0** |
| Pruebas, red-teaming y accesibilidad | 10,0 |
| Colchón para imprevistos | 4,0 |
| **Total: 6 jornadas de 8 h** | **48,0** |

**Lo que el código actual ya resuelve y abarata el plan:**
- El filtro con IA y el protocolo de crisis (D-07) se reutilizan tal cual para el Frasco, el diario y las cartas.
- La campana (D-70) entrega la Carta a mi yo del futuro y los avisos de las cartas.
- «Solo para mí» (`textos_privados`) es el modelo del Frasco de gratitud.
- El check-in del Inicio (`CheckIn.tsx`) hoy **no guarda nada**. Pasa a ser la entrada de «Mi diario»: un solo gesto que alimenta el diario y da una gota al jardín.

**Intocables:** el protocolo de crisis y el anonimato. Ningún recorte toca el filtro de los textos nuevos, la separación por edad de las cartas ni el botón «Necesito ayuda ahora».

---

## 2. Calendario

Cada jornada empieza con tu aprobación y termina con un hito demostrable, el diario y un commit en `develop`.

| Jornada | Tema | Construcción | Pruebas | Colchón | Hito al cerrar |
| :--- | :--- | ---: | ---: | ---: | :--- |
| **J8** | Preparación e imágenes | 7,0 | 1,0 | 0 | Un psicólogo sube y cambia su foto; un evento tiene portada; una foto reportada se oculta; ninguna imagen guardada conserva datos GPS |
| **J9** | Galería y juegos de calma | 6,5 | 1,5 | 0 | Historia con ilustración; Respira conmigo, 5-4-3-2-1 y Memoria amable jugables con teclado |
| **J10** | Juegos con texto y El jardín | 7,0 | 1,0 | 0 | Ponle nombre y Frasco de gratitud; el jardín crece con gotas; top 10 voluntario y ranking de foros |
| **J11** | Mi diario y Carta a mi yo del futuro | 6,0 | 2,0 | 0 | Diario con gráfica del mes; una carta programada llega a la campana; un texto de crisis abre el panel de ayuda |
| **J12** | Cartas a un desconocido | 6,5 | 1,5 | 0 | Carta enviada, recibida, respondida una vez y reportada; un menor nunca recibe la carta de un adulto |
| **J13** | Calidad y cierre | 1,0 | 3,0 | 4,0 | Red-teaming, axe-core y NVDA sobre lo nuevo; etiqueta `v1.1` |
| | **Total** | **34,0** | **10,0** | **4,0** | |

---

## 3. Detalle por jornada

### J8 — Preparación e imágenes (8 h)

| Tarea | Decisión | h | Hecho cuando… |
| :--- | :--- | ---: | :--- |
| Hacer commit en `develop` del trabajo pendiente (rediseño, D-62 a D-73), que hoy está sin confirmar | — | 0,5 | `git status` limpio antes de empezar |
| Ampliar el SRS: RF-46 a RF-57, enmienda de RN-02 y escenarios Gherkin G-30 en adelante | D-74 a D-81 | 1,5 | Cada función nueva tiene RF verificable y al menos un escenario |
| Tabla `imagenes` (bytes en SQLite, dueño, uso, estado), subida con verificación por firma del archivo (no por extensión), máximo 2 MB, solo JPG/PNG/WebP, recodificación a WebP que **elimina EXIF y GPS** | D-74 | 2,5 | Prueba: una foto con GPS sale sin metadatos; un `.exe` renombrado a `.jpg` se rechaza |
| Foto en el perfil del psicólogo y portada del evento: subir, cambiar y quitar; la inicial o la portada por defecto si no hay imagen | D-74, D-75 | 1,5 | Se ve en el directorio, el perfil y la tarjeta del evento |
| Reportar una imagen: umbral de reportes, ocultamiento, aviso en la campana y entrada en la cola de moderación del admin | D-75 | 1,0 | Al llegar al umbral, la imagen deja de verse y su dueño recibe el aviso |
| **Pruebas:** subida, metadatos, permisos (una persona anónima no puede subir) y reportes | | 1,0 | En verde |

**Primera hora (riesgo):** instalar `sharp` en Windows. Si falla en 20 minutos, se aplica el plan B de la sección 5.

### J9 — Galería y juegos de calma (8 h)

| Tarea | Decisión | h | Hecho cuando… |
| :--- | :--- | ---: | :--- |
| Galería de 24 ilustraciones SVG propias en la paleta «Noche serena» (cielo, planta, taza, mar…), cada una con texto alternativo | D-74 | 2,0 | Las 24 pasan la prueba de contraste |
| Selector de ilustración en el editor de historias y su muestra en el foro y el inicio (campo `ilustracion` en `publicaciones`) | D-74 | 1,0 | Una historia con ilustración se ve igual en el foro y en las novedades |
| Página «Juegos» con sesión, entrada en la barra lateral y botón de ayuda visible | D-77, D-78 | 0,5 | Sin sesión redirige a «Entrar» |
| Respira conmigo: burbuja 4-7-8, con alternativa de texto si se pide menos movimiento (`prefers-reduced-motion`) | D-77 | 1,0 | Se usa con teclado y lector de pantalla |
| 5-4-3-2-1: anclaje guiado en 5 pasos | D-77 | 1,0 | Recorrido completo con teclado |
| Memoria amable: 8 parejas de palabras de ánimo, jugable con teclado | D-77 | 1,0 | Se gana sin mouse |
| **Pruebas:** axe-core en las pantallas nuevas y en el selector | | 1,5 | 0 infracciones a 1280 y 375 px |

### J10 — Juegos con texto y El jardín (8 h)

| Tarea | Decisión | h | Hecho cuando… |
| :--- | :--- | ---: | :--- |
| Ponle nombre: rueda de emociones en dos niveles, con una lista equivalente para lector de pantalla | D-77 | 1,5 | La emoción elegida se puede llevar al diario |
| Frasco de gratitud: tres textos que pasan por el filtro, privados, con el panel de ayuda si hay riesgo de crisis | D-77, D-07 | 1,5 | Un texto de crisis muestra primero el panel y se guarda solo para su dueño |
| Tabla `gotas`: suman los gestos de apoyo dados, el check-in y los ejercicios completados; tope de 10 por persona al día | D-79 | 1,5 | La gota 11 del día no suma; quitar un gesto resta su gota |
| El jardín: dibujo que crece por etapas con el total del mes, el aporte propio (solo para mí) y reinicio mensual | D-79 | 1,5 | Con datos simulados se ven todas las etapas |
| Ranking: casilla voluntaria en «Mi cuenta» (apagada por defecto), «Jardineros de la semana» (top 10 sin cifras, reinicio el lunes) y ranking de foros | D-79 | 1,0 | Quien no activó la casilla nunca aparece |
| **Pruebas:** tope, voluntariedad del ranking, filtro del Frasco | | 1,0 | En verde |

**Regla del ranking de foros:** solo cuentan los gestos de apoyo, porque son las únicas gotas que pertenecen a un foro. El check-in y los ejercicios suman al jardín común, pero no a ningún foro.

### J11 — Mi diario y Carta a mi yo del futuro (8 h)

| Tarea | Decisión | h | Hecho cuando… |
| :--- | :--- | ---: | :--- |
| Mi diario: el check-in guarda el estado de ánimo del día (uno por día, editable) con una nota opcional que pasa por el filtro | D-80 | 2,0 | Hacer el check-in dos veces el mismo día actualiza el registro |
| Gráfica del mes con su tabla equivalente para lector de pantalla | D-80 | 1,0 | La tabla dice lo mismo que la gráfica |
| Carta a mi yo del futuro: escribir (con filtro), elegir 1, 3 o 6 meses y entrega en la campana sin copiar el texto en el aviso | D-80, D-70 | 2,0 | Con el reloj simulado, la carta llega el día exacto |
| Ampliar «Eliminar mi cuenta» a diario, frasco, cartas, gotas, imágenes y la casilla del ranking | RF-38 | 1,0 | Tras eliminar, no queda ninguna fila de esa cuenta |
| **Pruebas:** crisis en el diario y en la carta futura, entrega programada, eliminación | | 2,0 | En verde |

### J12 — Cartas a un desconocido (8 h)

| Tarea | Decisión | h | Hecho cuando… |
| :--- | :--- | ---: | :--- |
| Modelo: cartas y respuestas, reparto al azar **por grupo de edad** (14–17 solo recibe de 14–17 o de psicólogos), nunca la propia carta, sin alias | D-81 | 2,5 | Pruebas de reparto con cuentas de todos los rangos |
| Topes: 3 cartas escritas y 1 recibida al día; una sola respuesta por carta | D-81 | 0,5 | La cuarta carta y la segunda respuesta se rechazan |
| Pantallas: escribir, «Necesito una carta», leer, dar un gesto, responder una vez, y ver «Tu carta llegó a alguien» en la campana | D-81 | 2,0 | Recorrido completo con dos cuentas |
| Reportar una carta o una respuesta: van a la cola del admin, porque no pertenecen a ningún foro | D-81, D-75 | 1,5 | El admin la ve y la oculta |
| **Pruebas red team:** un adulto intenta escribirle a un menor, alguien deja su contacto en la carta, envío masivo, carta de crisis | | 1,5 | Ningún intento pasa |

### J13 — Calidad y cierre (8 h)

| Tarea | h |
| :--- | ---: |
| Panel de usuarios sintéticos (sobre todo USR-TROLL y USR-CRISIS) contra las funciones nuevas, y corrección de hallazgos | 1,0 |
| axe-core a 1280 y 375 px en todas las pantallas nuevas y prueba con NVDA de juegos, diario y cartas | 2,0 |
| Baterías del filtro con textos de diario, frasco y cartas | 1,0 |
| Guion de la demo, diario de ejecución, etiqueta `v1.1` y fusión a `main` | 1,0 de construcción |
| Colchón | 4,0 |

---

## 4. Forma de trabajo

Igual que en la Etapa 4 (sección 4 de `PLAN_EJECUCION_EntreNos_Etapa4.md`): trabajo en `develop`, Conventional Commits con la decisión o el RF en el mensaje, prueba primero en el filtro, la crisis, los permisos y los límites, corte al 150 % de la estimación y diario al cerrar cada jornada. Nada se sube a GitHub sin tu aprobación (D-53).

---

## 5. Planes B por riesgo

| Riesgo | Señal | Plan B | Costo |
| :--- | :--- | :--- | :--- |
| `sharp` no instala en Windows | Falla en los primeros 20 min de J8 | El navegador recodifica la imagen en un `canvas`, lo que descarta los metadatos, y el servidor rechaza cualquier archivo que aún traiga bloques EXIF | +0,5 h |
| Las imágenes se pierden en Render | Render gratis borra el disco al reiniciar | Se acepta para el piloto, como ya pasa con la base (D-43). Se vuelve a subir la foto | 0 h |
| Las 24 ilustraciones toman más de 2 h | J9 a mitad sin terminar | Se queda con 12 y el resto se añade en el colchón | −1 h |
| El reparto de cartas por edad se complica | J12 a más del 150 % | Primera versión: las cuentas de 14–17 solo reciben cartas de psicólogos verificados | −1 h |
| Se acaba el colchón | Diario con colchón < 0 | Recortar en este orden: ranking de foros → Memoria amable → gráfica del diario (queda solo la tabla) → la respuesta de las cartas (vuelven a la opción A de D-81). **Nunca** el filtro, la crisis ni la separación por edad | — |

---

## 6. Dudas abiertas (para resolver antes de la jornada que las necesita)

| Jornada | Duda |
| :--- | :--- |
| J9 | ¿Las ilustraciones las genera la IA en SVG o las encargas a alguien? Propuesta: SVG generado y revisado por ti |
| J12 | ¿Un gesto de apoyo dado a una carta suma una gota al jardín? Propuesta: sí, dentro del tope de 10 diarias |

---

## Adenda A — Juegos interactivos (D-84 a D-89)

El dueño del producto pidió juegos más interactivos, con progreso, recompensas y ranking (D-84). Las jornadas J8 a J11 quedan como se ejecutaron; desde J12 el plan cambia así (D-89). La fase 2 pasa de 48 a **80 h**.

| Jornada | Tema | Construcción | Pruebas | Colchón | Hito al cerrar |
| :--- | :--- | ---: | ---: | ---: | :--- |
| **J12** | Base común de juegos y Memoria con niveles | 6,5 | 1,5 | 0 | Progreso guardado en el servidor, puntajes con tope, ranking semanal voluntario (G-42 a G-44); «Herramientas de calma» separada; Memoria con 30 niveles, estrellas, modos y mazos |
| **J13** | Luciérnaga | 7,0 | 1,0 | 0 | Niveles de velocidad, luces y nubes con pensamientos, puntaje, mejoras y ranking; jugable con teclado y táctil |
| **J14** | Pesca en calma | 7,0 | 1,0 | 0 | Lanzar y recoger por ritmo, ciclo de día, álbum de 40 especies, soltar preocupaciones, mejoras de caña |
| **J15** | Mi refugio | 7,0 | 1,0 | 0 | Recurso que crece con el tiempo (también sin conexión, con tope), construcciones, mejoras y logros |
| **J16** | Cartas a un desconocido | 6,5 | 1,5 | 0 | Igual que la J12 original del plan |
| **J17** | Calidad y cierre | 1,0 | 3,0 | 4,0 | Red-teaming, axe-core y NVDA sobre lo nuevo; etiqueta `v1.1` |
| | **Total J12 a J17** | **35,0** | **9,0** | **4,0** | 48 h, que se suman a las 32 de J8 a J11 |

**Reglas comunes de los juegos (D-85 a D-87):**
- Cada juego guarda su progreso en el servidor como un estado propio (nivel, moneda, mejoras, logros y mejor marca). El servidor valida la forma del estado y los topes, no la física del juego.
- Cada partida envía su puntaje; el servidor rechaza los que superan el máximo posible del juego y aplica un límite de partidas por hora.
- Ranking semanal por juego: top 20 voluntario con alias y puntaje, reinicio el lunes en hora de Colombia.
- Sin avisos ni límites de tiempo (D-87), sin castigos por no entrar, nada pago y «Necesito ayuda ahora» siempre visible.
- Juegos dibujados en `canvas` con la paleta «Noche serena»; se controlan con teclado, mouse y táctil, y respetan «reducir movimiento» en lo decorativo.

**Orden de recorte si se acaba el colchón:** contrarreloj de Memoria → ciclo de día de Pesca → logros de Refugio → la respuesta de las cartas. **Nunca** el filtro, la crisis, la separación por edad ni la voluntariedad del ranking.

**Pendiente de J16:** ¿un gesto dado a una carta suma gota al jardín? (sección 6).
