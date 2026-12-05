# Documentación Maestra del Proyecto: EntreNos

> **«Un espacio donde nuestras historias se encuentran»**
>
> **Nota para el equipo:** Este documento consolida en un solo archivo el **SRS formal (estándar IEEE 830)** y el **Paquete Técnico Ágil de Repositorio** (Arquitectura MVC en Capas, Patrones de Diseño, Reglas SOLID, Directrices para Desarrollo Asistido por IA, Modelo de Datos, Contratos de API y Plan de Ejecución por Rol) para entregar el MVP de **EntreNos** el **jueves 10 de diciembre de 2026**.

## Acta de Definiciones Técnicas Cerradas

| # | Decisión | Definición Oficial del Proyecto |
| :--- | :--- | :--- |
| 1 | **Nombre e Identidad** | **EntreNos** — *«Un espacio donde nuestras historias se encuentran»* |
| 2 | **Stack Tecnológico** | **Backend:** Java + Spring Boot (Spring Web, Spring Security, Spring Data JPA) · **Frontend:** HTML5 puro, CSS3 y JavaScript (Vanilla JS) · **BD:** Relacional SQL (PostgreSQL / MySQL) |
| 3 | **Arquitectura** | **MVC en Capas (Spring MVC + API REST)** con vistas estáticas HTML/CSS/JS consumiendo JSON vía `fetch()` |
| 4 | **Patrones y Estándar de Código** | **Nativos Spring:** Repository, Singleton (IoC), DTO · **Explícitos:** Strategy + Fallback, Observer (Spring Events), Facade, Factory Method · **Principios SOLID** obligatorios |
| 5 | **Proveedor de IA del Filtro** | **Google Gemini API** (motor primario) + **Motor Local de Reglas** (respaldo automático obligatorio) |

---

# PARTE I: ESPECIFICACIÓN DE REQUISITOS DE SOFTWARE (SRS — ESTÁNDAR IEEE 830)

## Control del Documento

| Campo | Valor |
| :--- | :--- |
| **Proyecto** | **EntreNos** — Red Social de Apoyo Emocional Basada en Texto |
| **Lema** | *«Un espacio donde nuestras historias se encuentran»* |
| **Código de Documento** | `SRS-ENTRENOS-001` |
| **Versión** | `1.0` (Línea Base Oficial para Desarrollo) |
| **Fecha de Emisión** | 4 de diciembre de 2026 |
| **Fecha Límite MVP** | 10 de diciembre de 2026 |
| **Responsable de Documentación** | Líder de Documentación y QA |
| **Destinatarios** | Equipo de Desarrollo (Frontend HTML/CSS/JS, Backend Spring Boot, Base de Datos), QA y Evaluadores |

## 1. Introducción

### 1.1 Propósito

Definir de manera completa, inequívoca y verificable los requisitos funcionales, no funcionales, reglas de negocio, patrones de arquitectura e interfaces del Producto Mínimo Viable (MVP) de **EntreNos**. Este documento constituye el contrato técnico entre el responsable de documentación y los equipos de Frontend, Backend y Base de Datos para construir la plataforma dentro del plazo estipulado.

### 1.2 Alcance del Producto

**EntreNos** es una aplicación web de apoyo mutuo en formato de foros estrictamente textuales que combina:

* Anonimato obligatorio para usuarios comunes (sin recolección de datos personales identificables).
* Participación de psicólogos profesionales previamente validados por un administrador.
* Moderación preventiva impulsada por **Google Gemini API** (con respaldo local mediante patrón *Strategy + Fallback*) que sugiere reescrituras empáticas antes de publicar y activa alertas de crisis ante riesgo inminente.
* Formularios diagnósticos iniciales y periódicos para orientar al usuario hacia comunidades afines, registro inmutable de auditoría desacoplado por eventos y métricas comunitarias con base sintética.

**Límites explícitos (Fuera de alcance del MVP):**

1. Geolocalización de psicólogos en tiempo real vía GPS (se reemplaza por texto/filtro de ciudad).
2. Minijuegos interactivos de desestrés (postergado a Fase 2).
3. Carga de imágenes, videos o notas de voz en publicaciones o comentarios.
4. Mensajería privada iniciada por el psicólogo hacia un usuario.
5. Verificación documental de edad (se sustituye por consentimiento informado y protocolo de crisis).

### 1.3 Definiciones, Acrónimos y Abreviaturas

* **MVP:** Producto Mínimo Viable.
* **MVC:** Modelo-Vista-Controlador (*Model-View-Controller*).
* **SOLID:** Acrónimo de los cinco principios de diseño orientado a objetos (*Single Responsibility, Open/Closed, Liskov Substitution, Interface Segregation, Dependency Inversion*).
* **DTO:** *Data Transfer Object*, objeto de transferencia usado para desacoplar la API del modelo de persistencia y proteger el anonimato.
* **PII:** *Personally Identifiable Information* (Información Personal Identificable: nombre real, documento, teléfono, dirección exacta).
* **Foro Verificado:** Espacio temático abierto exclusivamente por un psicólogo con licencia aprobada; posee insignia visual y mayor prioridad de visibilidad.
* **Filtro Propositivo IA:** Servicio que evalúa el texto antes de persistirlo mediante Gemini API y, en caso de toxicidad o agresión, devuelve una redacción alternativa respetuosa para que el usuario la acepte o edite.
* **Datos Sintéticos Base:** Valores semilla iniciales sumados a los registros reales para evitar pantallas vacías durante la etapa temprana y la demostración.

### 1.4 Referencias

* IEEE Std 830-1998 / ISO-IEC-IEEE 29148:2018 (Especificación de Requisitos de Software).
* ISO/IEC 25010 (Modelo de Calidad del Producto Software).
* Acta y transcripción de reunión de ideación del proyecto EntreNos.

### 1.5 Visión General del Documento

La Sección 2 detalla el contexto, roles y restricciones del sistema. La Sección 3 formaliza las reglas de negocio, el catálogo de RF y RNF, las Historias de Usuario con criterios Gherkin, la matriz de trazabilidad y los casos de uso críticos. La Parte II traduce esta especificación en la arquitectura MVC con Spring Boot + HTML/CSS/JS, catálogo de patrones de diseño, reglas prácticas SOLID, directrices para programación asistida por IA, modelo de datos, contratos de API y cronograma por rol.

## 2. Descripción General

### 2.1 Perspectiva del Producto

**EntreNos** es una aplicación web cliente-servidor basada en **Spring Boot (arquitectura MVC en capas)** y una interfaz ligera en **HTML5, CSS3 y JavaScript puro**. Se integra externamente con **Google Gemini API** para la moderación preventiva del lenguaje, respaldada por un motor local de reglas para garantizar operación continua.

### 2.2 Características de los Usuarios (Roles)

| Código Rol | Nombre del Rol | Perfil y Nivel Técnico | Restricción de Identidad |
| :--- | :--- | :--- | :--- |
| `ROL-01` | **Usuario Anónimo** | Persona que busca apoyo o desea compartir vivencias. Nivel básico. | **Anonimato obligatorio:** solo alias y contraseña. Sin nombre real ni avatar. |
| `ROL-02` | **Moderador de Foro** | Usuario anónimo designado por el creador de un foro específico. | Mantiene anonimato obligatorio; privilegios limitados únicamente al foro asignado. |
| `ROL-03` | **Psicólogo Verificado** | Profesional en psicología con tarjeta/licencia aprobada por el sistema. | **Identidad pública verificada:** foto de perfil obligatoria, nombre completo, número de licencia, ciudad y medio de contacto. |
| `ROL-04` | **Administrador** | Gestor interno de la plataforma. Nivel técnico medio-alto. | Acceso exclusivo al panel de validación de licencias y consulta de logs de auditoría. |

### 2.3 Restricciones Generales

* **Restricción de Tiempo:** Desarrollo, integración y despliegue en 5 días efectivos (del 5 al 10 de diciembre de 2026).
* **Restricción Tecnológica:** Backend obligatorio en Spring Boot (Java) siguiendo arquitectura MVC en capas y principios SOLID; Frontend en HTML5, CSS3 y JavaScript puro sin frameworks pesados de SPA.
* **Restricción Ética y Legal:** La plataforma debe declarar de forma explícita y visible que **no sustituye atención psicológica clínica ni servicios médicos de emergencia**.
* **Restricción Multimedia:** Ningún endpoint de creación de foros o publicaciones debe aceptar archivos binarios, URLs embebidas de imágenes ni audio grabado por usuarios. El audio del sistema se limita estrictamente a pistas ambientales precargadas por categoría.

### 2.4 Supuestos y Dependencias

* Se asume que el equipo contará con acceso a un repositorio Git compartido y una clave válida de **Google Gemini API** (o en su defecto operará sobre el modo local del filtro híbrido).
* La validación de la licencia profesional en el MVP será **manual asistida** por el Administrador, no mediante integración automática con registros gubernamentales.

## 3. Requisitos Específicos

### 3.1 Reglas de Negocio (Invariantes del Sistema)

| ID | Nombre | Regla Obligatoria |
| :--- | :--- | :--- |
| **RN-01** | Anonimato Estricto | El sistema jamás solicitará correo personal visible, nombre real, documento ni foto de perfil a un `ROL-01`. El identificador público será únicamente un alias no repetible. |
| **RN-02** | Prohibición Multimedia en Contenido | Las publicaciones y respuestas aceptan únicamente texto plano sanitizado (longitud entre 5 y 2000 caracteres). La única imagen permitida en toda la app es la foto de perfil de `ROL-03`. |
| **RN-03** | Verificación Previa de Psicólogos | Ningún usuario registrado como psicólogo podrá crear foros verificados ni mostrar insignia hasta que un `ROL-04` cambie su estado de `PENDING` a `VERIFIED`. |
| **RN-04** | Iniciativa Exclusiva del Usuario | Los psicólogos no pueden iniciar conversaciones privadas ni contactar proactivamente a usuarios anónimos. El usuario decide si usa los datos de contacto públicos del profesional. |
| **RN-05** | Filtro Preventivo No Destructivo | Cuando el filtro detecte lenguaje ofensivo, discriminatorio o agresivo, no borrará el borrador del usuario; deberá preservarlo y ofrecer una alternativa reescrita editable. |
| **RN-06** | Activación Obligatoria de Protocolo de Crisis | Si el filtro detecta patrones de ideación suicida inminente o autolesión severa, el sistema deberá mostrar de inmediato un modal no bloqueable con líneas gratuitas de atención en crisis (ej. Línea 106 / 123 en Colombia y líneas internacionales). |
| **RN-07** | Inmutabilidad de Auditoría | Ningún rol (incluido `ROL-04`) podrá editar ni eliminar registros de la tabla de auditoría. Toda acción sensible genera un nuevo evento de solo escritura. |
| **RN-08** | Control de Audio Ambiental | Las pistas de relajación precargadas por categoría iniciarán siempre **en silencio/pausa por defecto** para evitar sobresaltos sensoriales. |
| **RN-09** | Acceso Sin Sesgo de Edad | No se exigirá restricción documental de edad para registrarse; en su lugar, es obligatorio aceptar términos de uso, normas de convivencia y el aviso de no reemplazo clínico. |
| **RN-10** | Transparencia de Métricas Iniciales | Los contadores públicos del home mostrarán la suma de `base_sintetica + registros_reales` para el MVP, permitiendo demostrar incremento en tiempo real. |

### 3.2 Catálogo de Requisitos Funcionales (RF)

Prioridades MoSCoW: **M** (*Must* — indispensable), **S** (*Should* — importante), **C** (*Could* — deseable si hay tiempo).

#### Módulo 1: Gestión de Identidad y Verificación

| ID | Título | Especificación Formal ("El sistema deberá...") | Prioridad | RN / HU |
| :--- | :--- | :--- | :---: | :--- |
| **RF-01** | Registro anónimo de usuario | El sistema deberá permitir el registro de usuarios comunes ingresando únicamente un `alias` único (con generador aleatorio sugerido), una contraseña segura y la aceptación explícita de los términos y aviso legal. | **M** | RN-01, RN-09 / HU-01 |
| **RF-02** | Autenticación y gestión de sesión | El sistema deberá autenticar a todos los roles mediante credenciales (`alias` + contraseña) usando Spring Security y emitir un token JWT firmado que incorpore el rol y el estado de verificación. | **M** | RN-01 / HU-01 |
| **RF-03** | Registro de solicitud de psicólogo | El sistema deberá permitir el registro de psicólogos capturando nombre completo, foto de perfil, número de licencia profesional, ciudad/ubicación (texto), medio de contacto público y contraseña, creando el perfil en estado inicial `PENDING`. | **M** | RN-02, RN-03 / HU-02 |
| **RF-04** | Validación administrativa de licencias | El sistema deberá proveer al Administrador una vista de solicitudes en estado `PENDING` para aprobarlas (`VERIFIED`) o rechazarlas (`REJECTED`) registrando obligatoriamente un motivo y generando un evento de auditoría. | **M** | RN-03, RN-07 / HU-02 |
| **RF-05** | Directorio público de psicólogos | El sistema deberá listar los psicólogos en estado `VERIFIED` permitiendo filtrar por ciudad (texto) y especialidad, mostrando su foto, licencia, ubicación y contacto sin habilitar mensajería saliente desde el profesional. | **M** | RN-03, RN-04 / HU-03 |

#### Módulo 2: Foros, Categorías y Contenido Solo Texto

| ID | Título | Especificación Formal ("El sistema deberá...") | Prioridad | RN / HU |
| :--- | :--- | :--- | :---: | :--- |
| **RF-06** | Gestión de categorías temáticas | El sistema deberá disponer de al menos 5 categorías preconfiguradas: *Prevención del suicidio*, *Depresión*, *Adicciones*, *Historias anónimas* y *Motivación*, cada una asociada a una paleta cromática calmada y a una pista ambiental. | **M** | RN-08 / HU-04 |
| **RF-07** | Creación de foros con jerarquía de alcance | El sistema deberá permitir a usuarios anónimos crear foros comunitarios (`is_verified = false`) y a psicólogos verificados crear foros verificados (`is_verified = true`), priorizando estos últimos en el ordenamiento y mostrando una insignia distintiva. | **M** | RN-02, RN-03 / HU-04 |
| **RF-08** | Publicación y comentarios solo texto | El sistema deberá permitir publicar mensajes iniciales y respuestas dentro de un foro aceptando únicamente texto plano sanitizado (5 a 2000 caracteres) y rechazando cualquier payload con archivos o etiquetas HTML/scripts. | **M** | RN-02 / HU-05 |

#### Módulo 3: Filtro Preventivo IA (Gemini) y Protocolo de Crisis

| ID | Título | Especificación Formal ("El sistema deberá...") | Prioridad | RN / HU |
| :--- | :--- | :--- | :---: | :--- |
| **RF-09** | Análisis previo de lenguaje | Antes de persistir una publicación o respuesta, el sistema deberá enviar el texto al servicio de moderación híbrido (**Google Gemini API** con respaldo automático de diccionario/reglas local) y clasificarlo como `SAFE`, `NEEDS_REWRITE` o `CRISIS_RISK`. | **M** | RN-05, RN-06 / HU-06 |
| **RF-10** | Sugerencia interactiva de reescritura | Cuando el análisis devuelva `NEEDS_REWRITE`, el sistema deberá retener la publicación, conservar el borrador del usuario y mostrar una versión reescrita respetuosa con las opciones **"Usar sugerencia"** o **"Volver a editar"**. | **M** | RN-05 / HU-06 |
| **RF-11** | Alerta automática de crisis | Cuando el análisis devuelva `CRISIS_RISK` o el usuario ingrese a la categoría *Prevención del suicidio*, el sistema deberá mostrar un banner/modal destacado con números de atención inmediata en crisis y recursos gratuitos de ayuda. | **M** | RN-06 / HU-06 |

#### Módulo 4: Interacción Empática y Moderación Delegada

| ID | Título | Especificación Formal ("El sistema deberá...") | Prioridad | RN / HU |
| :--- | :--- | :--- | :---: | :--- |
| **RF-12** | Reacciones de apoyo mutuo | El sistema deberá permitir a los participantes reaccionar a publicaciones y respuestas mediante acciones empáticas predefinidas (`ME_IDENTIFICO`, `TE_APOYO`, `GRACIAS_POR_COMPARTIR`), limitando a una reacción de cada tipo por usuario y publicación. | **M** | RN-01 / HU-07 |
| **RF-13** | Designación de moderadores locales | El sistema deberá permitir al creador de un foro (y al Administrador) asignar o revocar el rol de moderador local a otros usuarios anónimos únicamente dentro de ese foro. | **M** | RN-07 / HU-08 |
| **RF-14** | Reporte y ocultamiento de contenido | El sistema deberá permitir a cualquier usuario reportar una publicación indicando un motivo, y a los moderadores del foro, al creador o al Administrador ocultar publicaciones infractoras (`status = HIDDEN`) registrando el motivo en auditoría. | **M** | RN-07 / HU-08 |

#### Módulo 5: Diagnóstico, Recomendación y Auditoría

| ID | Título | Especificación Formal ("El sistema deberá...") | Prioridad | RN / HU |
| :--- | :--- | :--- | :---: | :--- |
| **RF-15** | Formulario diagnóstico inicial y periódico | El sistema deberá presentar al usuario anónimo un cuestionario estructurado (6 preguntas de opción múltiple/escala 1–5) en su primer ingreso y habilitar su repetición periódica desde su perfil para seguimiento personal anónimo. | **M** | RN-01 / HU-09 |
| **RF-16** | Motor de recomendación de foros | Con base en el puntaje ponderado por dimensión del último formulario diagnóstico, el sistema deberá calcular y mostrar el Top 3 de categorías y foros activos más relevantes (priorizando foros verificados en categorías sensibles). | **M** | RN-03 / HU-09 |
| **RF-17** | Registro y consulta de auditoría interna | El sistema deberá registrar de forma automática e inmutable los eventos críticos (`PSYCHOLOGIST_VERIFIED`, `POST_HIDDEN`, `MODERATOR_ASSIGNED`, `FILTER_TRIGGERED`, `CRISIS_ALERT_SHOWN`) y permitir al Administrador filtrarlos por fecha y tipo de evento. | **M** | RN-07 / HU-10 |

#### Módulo 6: Ambientación Sonora y Métricas

| ID | Título | Especificación Formal ("El sistema deberá...") | Prioridad | RN / HU |
| :--- | :--- | :--- | :---: | :--- |
| **RF-18** | Reproductor ambiental y métricas de comunidad | El sistema deberá incluir en cada vista de foro un reproductor de audio ambiental precargado (`<audio>` HTML5 iniciado en silencio con control de reproducir/pausar y volumen) y exponer en la pantalla principal los contadores de usuarios activos y psicólogos verificados combinando base sintética + registros reales. | **S** | RN-08, RN-10 / HU-10 |

### 3.3 Catálogo de Requisitos No Funcionales (RNF — ISO/IEC 25010)

| ID | Categoría | Especificación Verificable | Métrica / Criterio de Validación |
| :--- | :--- | :--- | :--- |
| **RNF-01** | **Seguridad y Privacidad** | Contraseñas almacenadas únicamente con `BCryptPasswordEncoder` (factor de costo $\ge 10$) provisto por Spring Security. | 0 contraseñas en texto plano en BD o logs. |
| **RNF-02** | **Privacidad (Anonimato)** | Los DTOs de respuesta para foros, publicaciones y diagnósticos nunca deben exponer correos, IPs ni metadatos vinculables a la identidad real de un `ROL-01`. | Inspección de payloads JSON: solo se retorna `userId` (UUID) y `alias`. |
| **RNF-03** | **Seguridad Web** | Protección contra XSS e inyección SQL mediante JPA/consultas parametrizadas en backend y uso estricto de `textContent` (evitando `innerHTML` con datos de usuario) en Vanilla JS. | Pruebas con payloads `<script>` y `' OR 1=1--` rechazadas o neutralizadas al 100 %. |
| **RNF-04** | **Rendimiento (General)** | El tiempo de respuesta de los endpoints CRUD estándar debe mantenerse bajo en condiciones de prueba. | Tiempo de respuesta p95 $< 500\text{ ms}$ con 50 usuarios concurrentes simulados. |
| **RNF-05** | **Rendimiento (Filtro IA)** | El endpoint de análisis con Gemini API debe responder con rapidez y activar el respaldo local ante latencia excesiva o error de red. | Timeout hacia Gemini API de $3000\text{ ms}$; ejecución del fallback local $< 300\text{ ms}$. |
| **RNF-06** | **Disponibilidad / Tolerancia a fallos** | La caída o falta de cuota de Gemini API no debe impedir la publicación ni la moderación básica de mensajes. | Conmutación automática transparente a motor local verificada desconectando la API key en pruebas. |
| **RNF-07** | **Usabilidad y Psicología del Color** | La interfaz CSS3 debe aplicar una paleta de baja saturación orientada a la calma (azules suaves, verdes salvia, fondos cálidos neutros) y cumplir accesibilidad visual. | Relación de contraste mínima 4.5:1 (**WCAG 2.1 nivel AA**) y diseño responsivo (desde 360 px). |
| **RNF-08** | **Usabilidad (Curva de aprendizaje)** | Un usuario nuevo debe poder registrarse de forma anónima, responder el diagnóstico inicial y llegar a su primer foro sin asistencia externa. | Flujo completo ejecutable en $< 2\text{ minutos}$ y en máximo 4 pasos. |
| **RNF-09** | **Auditabilidad** | Integridad de registros de auditoría y marcas de tiempo en formato estándar UTC (ISO 8601). | 100 % de eventos críticos trazables con `actor_id`, `timestamp` UTC y `event_type`. |
| **RNF-10** | **Mantenibilidad** | Separación estricta en paquetes MVC de Spring Boot, cumplimiento de principios SOLID y patrones definidos en la Sección 4.3, y variables sensibles externalizadas (`GEMINI_API_KEY`, `JWT_SECRET`, `DB_PASSWORD`). | Cero secretos en Git; archivo `.env.example` documentado; 100 % de los Pull Requests cumplen el checklist SOLID. |

### 3.4 Historias de Usuario Detalladas (Estructura INVEST + Gherkin)

#### HU-01: Registro e Ingreso Anónimo Obligatorio

* **Épica:** Identidad y Privacidad | **Prioridad:** Alta (Must) | **RF/RNF:** RF-01, RF-02, RNF-01, RNF-02
* **Descripción:** *Como* persona que busca apoyo emocional, *quiero* crear una cuenta usando solo un alias y una contraseña tras aceptar las condiciones legales, *para* expresarme libremente sin revelar mi identidad real.
* **Criterios de Aceptación (Gherkin):**
  * **Escenario 1 (Registro exitoso):** **Dado** que estoy en la pantalla de registro anónimo, **cuando** elijo el alias sugerido `"BrisaSerena42"` (o escribo uno disponible), ingreso una contraseña de al menos 8 caracteres y marco la casilla de aceptación del aviso legal de no reemplazo clínico, **entonces** el sistema crea mi cuenta con rol `ANONYMOUS`, inicia mi sesión con JWT y me redirige al formulario diagnóstico inicial.
  * **Escenario 2 (Alias duplicado):** **Dado** que ingreso un alias ya registrado, **cuando** intento crear la cuenta, **entonces** el sistema retorna `409 Conflict` con un mensaje claro y propone 2 variantes disponibles.
  * **Escenario 3 (Sin aceptación legal):** **Dado** que no marco el aviso legal, **cuando** presiono registrarme, **entonces** el botón permanece deshabilitado o el backend rechaza la solicitud con `400 Bad Request`.

#### HU-02: Registro y Verificación de Psicólogo Profesional

* **Épica:** Identidad y Privacidad | **Prioridad:** Alta (Must) | **RF/RNF:** RF-03, RF-04, RF-17, RNF-09
* **Descripción:** *Como* psicólogo, *quiero* registrar mis datos profesionales y foto de perfil para que un administrador valide mi licencia, *para* obtener la insignia de verificado y abrir foros de mayor alcance.
* **Criterios de Aceptación (Gherkin):**
  * **Escenario 1 (Solicitud en espera):** **Dado** que completo el formulario de psicólogo con nombre, foto válida (JPG/PNG $< 2\text{ MB}$), número de licencia, ciudad y contacto, **cuando** envío la solicitud, **entonces** mi cuenta queda en estado `PENDING` y veo un aviso indicando que mis funciones profesionales se activarán tras la aprobación.
  * **Escenario 2 (Aprobación administrativa):** **Dado** que soy Administrador en el panel de solicitudes, **cuando** apruebo la licencia del psicólogo con observación `"Licencia validada"`, **entonces** el estado cambia a `VERIFIED`, se habilita la insignia en su perfil y se inserta un registro `PSYCHOLOGIST_VERIFIED` en la tabla de auditoría.
  * **Escenario 3 (Intento de privilegio sin verificación):** **Dado** que mi perfil de psicólogo está en `PENDING` o `REJECTED`, **cuando** intento crear un foro verificado, **entonces** el sistema bloquea la acción con `403 Forbidden`.

#### HU-03: Consulta del Directorio de Psicólogos Verificados

* **Épica:** Identidad y Privacidad | **Prioridad:** Alta (Must) | **RF/RNF:** RF-05, RNF-04
* **Descripción:** *Como* usuario anónimo, *quiero* explorar un directorio de psicólogos verificados filtrable por ciudad, *para* decidir por iniciativa propia si deseo contactarlos fuera de la plataforma.
* **Criterios de Aceptación (Gherkin):**
  * **Escenario 1 (Filtrado por ciudad):** **Dado** que accedo al directorio de psicólogos, **cuando** escribo `"Cúcuta"` en el filtro de ubicación, **entonces** el sistema muestra únicamente perfiles en estado `VERIFIED` que coincidan, exhibiendo foto, nombre, número de licencia, ciudad y medio de contacto.
  * **Escenario 2 (Exclusión de no verificados):** **Dado** que existen solicitudes en estado `PENDING` o `REJECTED`, **cuando** consulto el directorio, **entonces** ninguno de esos perfiles aparece en los resultados.

#### HU-04: Creación y Exploración de Foros por Categoría

* **Épica:** Foros Seguros | **Prioridad:** Alta (Must) | **RF/RNF:** RF-06, RF-07, RF-18, RNF-07
* **Descripción:** *Como* usuario anónimo o psicólogo verificado, *quiero* crear y navegar foros clasificados por tema con ambientación visual y sonora calmada, *para* encontrar un espacio seguro acorde a lo que estoy viviendo.
* **Criterios de Aceptación (Gherkin):**
  * **Escenario 1 (Prioridad de foros verificados):** **Dado** que navego la categoría *Depresión*, **cuando** se carga el listado de foros, **entonces** los foros creados por psicólogos verificados aparecen destacados al inicio con la insignia `"Foro Verificado"`.
  * **Escenario 2 (Audio ambiental seguro):** **Dado** que entro a un foro, **cuando** la página termina de cargar, **entonces** el reproductor ambiental muestra la pista asignada a la categoría en estado pausado/silenciado hasta que yo haga clic en reproducir.

#### HU-05: Publicación y Respuesta Estrictamente en Texto

* **Épica:** Foros Seguros | **Prioridad:** Alta (Must) | **RF/RNF:** RF-08, RNF-03
* **Descripción:** *Como* participante de un foro, *quiero* escribir mi historia o responder a otra persona usando únicamente texto, *para* mantener un espacio enfocado en la palabra y libre de contenido visual perturbador.
* **Criterios de Aceptación (Gherkin):**
  * **Escenario 1 (Publicación válida):** **Dado** que estoy dentro de un foro activo, **cuando** escribo un mensaje de entre 5 y 2000 caracteres sin infracciones y confirmo el envío, **entonces** el texto se guarda sanitizado y se muestra inmediatamente en el hilo con mi alias (o perfil verificado si soy psicólogo).
  * **Escenario 2 (Rechazo de código o multimedia):** **Dado** que intento inyectar etiquetas HTML (`<img src=...>`, `<script>`) o enviar un archivo adjunto al endpoint, **entonces** el sistema neutraliza/rechaza el contenido y devuelve `400 Bad Request`.

#### HU-06: Filtro Preventivo IA (Gemini) con Reescritura Sugerida y Alerta de Crisis

* **Épica:** Moderación IA y Seguridad | **Prioridad:** Alta (Must) | **RF/RNF:** RF-09, RF-10, RF-11, RF-17, RNF-05, RNF-06
* **Descripción:** *Como* participante, *quiero* que el sistema revise mi borrador antes de publicarlo y me proponga una versión más empática si detecta agresividad, o me muestre ayuda inmediata si detecta riesgo de crisis, *para* proteger la comunidad sin perder lo que escribí.
* **Criterios de Aceptación (Gherkin):**
  * **Escenario 1 (Lenguaje ofensivo con sugerencia):** **Dado** que escribo un comentario con insultos o descalificaciones, **cuando** presiono publicar, **entonces** el sistema no publica el mensaje, mantiene mi texto visible, muestra una sugerencia respetuosa generada por Gemini API (o por el motor local si la API falla) y ofrece los botones **"Usar sugerencia"** y **"Editar mi texto"**.
  * **Escenario 2 (Aceptación de sugerencia):** **Dado** que recibí una sugerencia de reescritura, **cuando** hago clic en **"Usar sugerencia"** y confirmo, **entonces** el mensaje reescrito se publica en el foro y se registra un evento `FILTER_TRIGGERED` en auditoría.
  * **Escenario 3 (Detección de crisis):** **Dado** que escribo frases que indican intención inminente de autolesión o suicidio, **cuando** el filtro analiza el texto, **entonces** el sistema despliega de inmediato un modal de emergencia con líneas gratuitas de atención psicológica 24/7 y registra un evento `CRISIS_ALERT_SHOWN`.

#### HU-07: Interacciones de Apoyo Mutuo

* **Épica:** Comunidad y Moderación | **Prioridad:** Alta (Must) | **RF/RNF:** RF-12, RNF-04
* **Descripción:** *Como* participante, *quiero* reaccionar a las vivencias de otras personas con gestos de empatía ("Me identifico", "Te apoyo"), *para* demostrar respaldo incluso cuando no sé qué escribir.
* **Criterios de Aceptación (Gherkin):**
  * **Escenario 1 (Toggle de reacción):** **Dado** que veo una publicación, **cuando** hago clic en `"Te apoyo"`, **entonces** el contador incrementa en 1 y el botón queda marcado como activo; si vuelvo a hacer clic, se retira mi reacción y el contador disminuye en 1.

#### HU-08: Delegación de Moderadores y Gestión de Reportes

* **Épica:** Comunidad y Moderación | **Prioridad:** Alta (Must) | **RF/RNF:** RF-13, RF-14, RF-17, RNF-09
* **Descripción:** *Como* creador de un foro, *quiero* nombrar a otros usuarios como moderadores de mi foro para que puedan atender reportes y ocultar contenido dañino, *para* mantener el espacio seguro de forma colaborativa.
* **Criterios de Aceptación (Gherkin):**
  * **Escenario 1 (Asignar moderador):** **Dado** que soy el creador del foro `"A"`, **cuando** selecciono al usuario `"LagoTranquilo"` y lo designo moderador, **entonces** obtiene permisos de moderación únicamente en el foro `"A"` y se registra `MODERATOR_ASSIGNED` en auditoría.
  * **Escenario 2 (Ocultar publicación reportada):** **Dado** que soy moderador del foro `"A"`, **cuando** oculto una publicación escribiendo el motivo `"Incumple norma de respeto"`, **entonces** la publicación deja de mostrarse a los usuarios (reemplazada por `"Contenido ocultado por moderación"`) y queda el registro inmutable `POST_HIDDEN`.
  * **Escenario 3 (Aislamiento de permisos):** **Dado** que soy moderador del foro `"A"`, **cuando** intento ocultar una publicación del foro `"B"`, **entonces** el backend rechaza la operación con `403 Forbidden`.

#### HU-09: Formulario Diagnóstico y Recomendación de Foros

* **Épica:** Orientación y Seguimiento | **Prioridad:** Alta (Must) | **RF/RNF:** RF-15, RF-16, RNF-02, RNF-08
* **Descripción:** *Como* usuario anónimo, *quiero* responder un cuestionario breve al ingresar y poder repetirlo periódicamente, *para* recibir recomendaciones de los foros más adecuados a mi estado emocional actual.
* **Criterios de Aceptación (Gherkin):**
  * **Escenario 1 (Diagnóstico inicial):** **Dado** que acabo de registrarme, **cuando** respondo las 6 preguntas del formulario diagnóstico, **entonces** el sistema guarda mis respuestas de forma anónima con fecha y me muestra las 3 categorías y foros mejor alineados con mi resultado.
  * **Escenario 2 (Reevaluación periódica):** **Dado** que ya completé un diagnóstico anteriormente, **cuando** entro a la sección `"Mi bienestar"` y realizo una nueva evaluación, **entonces** el sistema almacena el nuevo intento en mi historial (sin sobreescribir el anterior) y actualiza mis recomendaciones.

#### HU-10: Estadísticas Comunitarias y Auditoría Interna

* **Épica:** Confianza y Control | **Prioridad:** Media-Alta (Must/Should) | **RF/RNF:** RF-17, RF-18, RNF-09
* **Descripción:** *Como* visitante quiero ver la actividad de la comunidad y *como* administrador quiero auditar los eventos de moderación y verificación, *para* garantizar transparencia y control operativo.
* **Criterios de Aceptación (Gherkin):**
  * **Escenario 1 (Métricas del Home):** **Dado** que cargo la página de inicio, **cuando** se consultan las estadísticas, **entonces** visualizo el total de usuarios de la comunidad y psicólogos verificados calculados como `valor_sintetico_base + conteo_real_bd`.
  * **Escenario 2 (Consulta de auditoría):** **Dado** que soy Administrador, **cuando** filtro los logs por tipo `POST_HIDDEN` y rango de fechas, **entonces** veo la tabla cronológica con actor, entidad afectada, motivo y marca de tiempo UTC, sin botones de edición o borrado.

### 3.5 Matriz de Trazabilidad Bidireccional

| Objetivo Específico | Historia de Usuario | Requisitos Funcionales | Requisitos No Funcionales | Módulo Spring Boot |
| :--- | :--- | :--- | :--- | :--- |
| OE-1: Identidad y Verificación | HU-01, HU-02, HU-03 | RF-01, RF-02, RF-03, RF-04, RF-05 | RNF-01, RNF-02, RNF-04 | `auth`, `psychologist`, `factory` |
| OE-2: Foros Seguros Solo Texto | HU-04, HU-05, HU-07, HU-08 | RF-06, RF-07, RF-08, RF-12, RF-13, RF-14 | RNF-03, RNF-04, RNF-07 | `forum`, `post`, `facade`, `moderation` |
| OE-3: Moderación IA (Gemini) y Crisis | HU-06 | RF-09, RF-10, RF-11 | RNF-05, RNF-06 | `strategy` (`ModerationStrategy`) |
| OE-4: Diagnóstico, Auditoría y Métricas | HU-09, HU-10 | RF-15, RF-16, RF-17, RF-18 | RNF-02, RNF-08, RNF-09, RNF-10 | `diagnostic`, `event`, `audit`, `metrics` |

### 3.6 Especificación de Caso de Uso Crítico (CU-01: Publicar con Filtro IA Híbrido)

| Atributo | Especificación |
| :--- | :--- |
| **Código y Nombre** | **CU-01:** Publicar mensaje con moderación preventiva Gemini API y detección de crisis |
| **Actores** | Usuario Anónimo (`ROL-01`), Moderador (`ROL-02`), Psicólogo Verificado (`ROL-03`) |
| **Precondiciones** | Usuario autenticado con JWT válido; foro existente y en estado `ACTIVE`. |
| **Flujo Principal (Éxito directo)** | 1. El actor escribe su texto (5–2000 caracteres) en la vista HTML y pulsa *"Publicar"*. 2. JavaScript invoca `POST /api/v1/moderation/analyze`. 3. `ModerationOrchestratorService` evalúa primero `CrisisDetector` local y luego ejecuta `GeminiModerationStrategy` (timeout 3 s). 4. El resultado es `SAFE`. 5. JavaScript envía `POST /api/v1/forums/{forumId}/posts`. 6. `PublicationFacade` valida permisos, sanitiza, persiste vía `PostRepository` y retorna `201 Created`. |
| **Flujo Alterno A (Reescritura sugerida)** | En el paso 4, `GeminiModerationStrategy` detecta lenguaje agresivo y retorna `decision: "NEEDS_REWRITE"` junto con `suggestedText`. JavaScript muestra un modal comparativo (*Tu borrador* vs. *Sugerencia empática*). El actor elige *"Usar sugerencia"* (reemplaza el textarea y publica) o *"Editar manualmente"* (vuelve al paso 1). Se publica un evento `FilterTriggeredEvent` capturado por `AuditEventListener`. |
| **Flujo Alterno B (Alerta de crisis)** | En el paso 3 o 4, se detecta riesgo de autolesión/suicidio (`decision: "CRISIS_RISK"`). JavaScript abre un modal inmediato con líneas de emergencia (106 / 123 / ayuda internacional) y el backend emite `CrisisAlertEvent` para registro inmutable en auditoría. |
| **Flujo Alterno C (Fallo de Gemini API)** | Si Gemini API falla o supera los 3000 ms, `ModerationOrchestratorService` conmuta automáticamente a `LocalDictionaryModerationStrategy` (lista de palabras prohibidas + plantillas de suavizado) y responde en $< 300\text{ ms}$ sin interrumpir al usuario. |

---

# PARTE II: PAQUETE TÉCNICO ÁGIL DE REPOSITORIO (SPRING BOOT MVC + PATRONES + SOLID)

## 4. Arquitectura MVC en Capas, Patrones de Diseño y Estándar SOLID

Para maximizar la velocidad del equipo con **Spring Boot** y **HTML5/CSS3/JS puro**, se adopta **MVC en Capas con API REST**. Spring Boot sirve los archivos estáticos del Frontend desde `src/main/resources/static` (eliminando problemas de CORS y unificando el despliegue en un solo servicio) y expone los endpoints `/api/v1/**` consumidos dinámicamente por JavaScript mediante `fetch()`.

### 4.1 Flujo de Capas MVC

1. **Vista (`resources/static/`):** Páginas HTML5 semánticas, hojas de estilo CSS3 (variables de psicología del color, diseño responsivo) y módulos JS (`api.js`, `auth.js`, `forum.js`, `diagnostic.js`, `admin.js`) que renderizan datos de forma segura usando `textContent`.
2. **Controlador (`controller/`):** Clases `@RestController` de Spring MVC encargadas únicamente de recibir peticiones HTTP, validar DTOs (`@Valid`), verificar roles (`@PreAuthorize`) y delegar a los servicios o fachadas.
3. **Fachada y Servicios (`facade/`, `service/`, `strategy/`, `factory/`, `event/`):** Reglas de negocio puras, orquestación de flujos complejos (`PublicationFacade`), moderación híbrida (`ModerationStrategy`), creación segura de cuentas (`UserFactory`) y auditoría desacoplada por eventos (`AuditEventListener`).
4. **Modelo y Repositorios (`model/`, `dto/`, `repository/`):** Entidades JPA (`@Entity`), DTOs de entrada/salida (evitando exponer entidades directamente) e interfaces `JpaRepository`.

### 4.2 Estructura de Carpetas Recomendada (Repositorio Git)

```text
entrenos/
├── docs/
│   └── SRS_y_Paquete_Tecnico_MVP.md
├── src/main/java/com/entrenos/
│   ├── EntreNosApplication.java
│   ├── config/          # SecurityConfig, JwtFilter, RestClientConfig (Gemini), GlobalExceptionHandler
│   ├── controller/      # AuthController, ForumController, PostController, ModerationController, DiagnosticController, AdminController
│   ├── facade/          # PublicationFacade (orquesta sanitización, permisos, filtro y guardado de posts)
│   ├── service/         # AuthService, ForumService, ModerationOrchestratorService, DiagnosticService, MetricsService
│   ├── strategy/        # ModerationStrategy (interfaz), GeminiModerationStrategy, LocalDictionaryModerationStrategy, CrisisDetector
│   ├── factory/         # UserFactory (creación controlada de cuentas ANONYMOUS y PSYCHOLOGIST)
│   ├── event/           # AuditEvent (eventos de dominio) y AuditEventListener (@EventListener)
│   ├── repository/      # UserRepository, PsychologistProfileRepository, ForumRepository, PostRepository, AuditLogRepository, etc.
│   ├── model/           # Entidades JPA (@Entity) y Enums (Role, VerificationStatus, PostStatus, ReactionType)
│   └── dto/             # Request/Response records (sin PII para usuarios anónimos)
└── src/main/resources/
    ├── application.properties
    ├── data.sql         # Semilla inicial (5 categorías, 1 admin, 2 psicólogos verificados, métricas sintéticas)
    └── static/          # FRONTEND PURO (HTML5 + CSS3 + Vanilla JS)
        ├── index.html           # Home + métricas + categorías
        ├── login.html           # Login y registro anónimo / psicólogo
        ├── forum.html           # Vista de foro + reproductor <audio> + modal filtro IA y crisis
        ├── psychologists.html   # Directorio filtrable por ciudad
        ├── diagnostic.html      # Cuestionario inicial/periódico + recomendaciones
        ├── admin.html           # Validación de licencias + tabla de auditoría
        ├── css/                 # variables.css (psicología del color), styles.css
        ├── js/                  # api.js, auth.js, forum.js, diagnostic.js, admin.js
        └── audio/               # Pistas ambientales precargadas (.mp3 ligeros)
```

### 4.3 Catálogo de Patrones de Diseño de EntreNos

Para mantener el código limpio y evitar sobreingeniería antes del jueves, el equipo utilizará exactamente estos patrones, distinguiendo los provistos por Spring Boot de los que se codifican de forma explícita.

#### A. Patrones nativos de Spring Boot (Uso correcto obligatorio)

| Patrón | Aplicación en EntreNos | Regla obligatoria para el equipo |
| :--- | :--- | :--- |
| **Repository** *(evolución de DAO)* | Interfaces `JpaRepository` (`UserRepository`, `ForumRepository`, `PostRepository`, `AuditLogRepository`). | Aísla el acceso a datos SQL/JPA de la lógica de negocio. **Prohibido** inyectar un `Repository` directamente en un `@RestController`. |
| **Singleton** *(Contenedor IoC)* | Todos los `@Service`, `@Repository`, `@Component` y `@RestController` son Singleton por defecto gestionados por Spring. | **Prohibido** escribir Singletons manuales (`getInstance()`) y **prohibido** guardar estado de usuario en atributos de instancia de un `@Service` (rompería la concurrencia). |
| **DTO** *(Data Transfer Object)* | Records/clases dedicadas para entrada y salida (`PostRequestDTO`, `UserPublicDTO`, `ModerationResultDTO`). | Barrera técnica de la regla **RN-01 (Anonimato)**: jamás se retorna una entidad `@Entity` desde un controlador, impidiendo fugas de `password_hash` o metadatos internos. |

#### B. Patrones de diseño a implementar explícitamente

| Patrón | Clases e Interfaces en EntreNos | Problema que resuelve |
| :--- | :--- | :--- |
| **Strategy + Fallback** | Interfaz `ModerationStrategy` con `analyze(String text)`. Implementaciones: `GeminiModerationStrategy` (primaria) y `LocalDictionaryModerationStrategy` (respaldo), coordinadas por `ModerationOrchestratorService`. | Permite cambiar de proveedor IA o conmutar automáticamente al diccionario local si Gemini tarda $> 3\text{ s}$ o falla en la sustentación (**RF-09**, **RNF-05**, **RNF-06**), sin tocar los controladores. |
| **Observer (Spring Events)** | Eventos inmutables (`PsychologistVerifiedEvent`, `PostHiddenEvent`, `ModeratorAssignedEvent`, `FilterTriggeredEvent`, `CrisisAlertEvent`) publicados vía `ApplicationEventPublisher` y consumidos por `AuditEventListener` (`@EventListener`). | Desacopla la auditoría (**RF-17**, **RN-07**): los servicios de negocio no necesitan inyectar `AuditLogRepository`; solo emiten el evento y un único listener lo persiste de forma uniforme. |
| **Facade** | `PublicationFacade` (expone métodos simples como `publishPost(...)` y `hidePost(...)`). | Encapsula flujos de varios pasos (**CU-01**: validar pertenencia al foro, sanitizar texto, invocar moderación/crisis, guardar post y emitir evento de auditoría), evitando controladores saturados con múltiples servicios. |
| **Factory Method** *(ligero)* | `UserFactory` con métodos `createAnonymousUser(...)` y `createPsychologistUser(...)`. | Garantiza en un solo lugar las invariantes **RN-01** y **RN-03**: el usuario anónimo nace sin PII ni foto y con aceptación legal; el psicólogo nace obligatoriamente en estado `PENDING` con licencia y foto. |

### 4.4 Reglas Prácticas de Principios SOLID (Checklist de Pull Request)

Todo código subido a la rama `develop` debe superar estas 5 verificaciones objetivas:

| Principio | Regla concreta y verificable en EntreNos |
| :--- | :--- |
| **S — Responsabilidad Única (SRP)** | Cada clase tiene un solo motivo de cambio: `Controller` solo gestiona HTTP/DTOs, `Facade/Service` ejecuta lógica de negocio, `Repository` accede a BD y `AuditEventListener` persiste auditoría. |
| **O — Abierto/Cerrado (OCP)** | Agregar un nuevo proveedor IA o una nueva regla de puntaje diagnóstico se hace creando una nueva implementación de interfaz (`ModerationStrategy`), no ampliando bloques `if/else` en clases existentes. |
| **L — Sustitución de Liskov (LSP)** | `GeminiModerationStrategy` y `LocalDictionaryModerationStrategy` respetan exactamente el mismo contrato de entrada/salida (`ModerationResultDTO`) y nunca devuelven `null` ni lanzan excepciones no controladas hacia el cliente. |
| **I — Segregación de Interfaces (ISP)** | Interfaces pequeñas y enfocadas: separar `CrisisDetector` (reglas determinísticas inmediatas de riesgo vital) de `ModerationStrategy` (análisis y reescritura de tono), evitando interfaces con métodos vacíos. |
| **D — Inversión de Dependencias (DIP)** | Inyectar siempre **abstracciones/dependencias por constructor** (`private final ModerationStrategy primaryStrategy;`), nunca usar `@Autowired` sobre campos ni instanciar servicios con `new`. |

### 4.5 Directrices para Programación Asistida por IA (Estándar del Equipo)

Para evitar que los asistentes de IA de los distintos desarrolladores generen código incompatible, todos los integrantes deben incluir este bloque de contexto al pedir código para **EntreNos**:

```text
Contexto obligatorio de EntreNos:
- Stack: Java + Spring Boot (MVC en capas: controller -> facade/service -> repository) + HTML5/CSS3/Vanilla JS en resources/static.
- Reglas de arquitectura:
  1. Nunca inyectar Repositories en Controllers ni devolver Entities JPA directamente; usar siempre DTOs (Java records).
  2. Usar inyección de dependencias únicamente por constructor (DIP).
  3. Toda auditoría se registra emitiendo eventos con ApplicationEventPublisher hacia AuditEventListener (Observer), nunca llamando a AuditLogRepository desde servicios de negocio.
  4. El filtro de lenguaje implementa ModerationStrategy (GeminiModerationStrategy con timeout 3s + LocalDictionaryModerationStrategy como fallback).
  5. Usuarios ANONYMOUS nunca almacenan ni exponen PII (RN-01). En Frontend JS usar siempre textContent para datos de usuario (nunca innerHTML) para prevenir XSS.
```

## 5. Modelo de Datos Relacional Normalizado (3FN)

Compatible con PostgreSQL o MySQL 8+ (mapeado con Spring Data JPA / Hibernate).

| Tabla | Columnas Principales y Tipos | Restricciones e Índices Clave |
| :--- | :--- | :--- |
| **`users`** | `id` (PK), `alias` (VARCHAR 40), `password_hash` (VARCHAR 255), `role` (ENUM: `ANONYMOUS`, `PSYCHOLOGIST`, `ADMIN`), `accepted_legal_at` (TIMESTAMP), `created_at` (TIMESTAMP) | `UNIQUE(alias)`, `NOT NULL` en todos. **Cero columnas PII.** |
| **`psychologist_profiles`** | `user_id` (PK, FK → `users.id`), `full_name` (VARCHAR 120), `photo_url` (VARCHAR 500), `license_number` (VARCHAR 60), `city` (VARCHAR 80), `specialty` (VARCHAR 100), `contact_info` (VARCHAR 160), `verification_status` (ENUM: `PENDING`, `VERIFIED`, `REJECTED`), `verified_by` (FK → `users.id`, NULL), `verified_at` (TIMESTAMP NULL) | `UNIQUE(license_number)`, índice en `(verification_status, city)`. Relación 1:1 exclusiva para `role = PSYCHOLOGIST`. |
| **`categories`** | `id` (PK), `slug` (VARCHAR 50), `name` (VARCHAR 80), `description` (TEXT), `color_hex` (VARCHAR 7), `ambient_audio_url` (VARCHAR 300), `is_sensitive` (BOOLEAN) | `UNIQUE(slug)`. Semilla fija con las 5 categorías base. |
| **`forums`** | `id` (PK), `category_id` (FK → `categories.id`), `creator_id` (FK → `users.id`), `title` (VARCHAR 140), `description` (VARCHAR 500), `is_verified_forum` (BOOLEAN), `status` (ENUM: `ACTIVE`, `ARCHIVED`), `created_at` (TIMESTAMP) | Índice compuesto `(category_id, is_verified_forum DESC, created_at DESC)` para priorizar foros verificados. |
| **`forum_moderators`** | `forum_id` (FK → `forums.id`), `user_id` (FK → `users.id`), `assigned_by` (FK → `users.id`), `assigned_at` (TIMESTAMP) | `PRIMARY KEY (forum_id, user_id)`. Garantiza alcance local por foro. |
| **`posts`** | `id` (PK), `forum_id` (FK → `forums.id`), `author_id` (FK → `users.id`), `parent_post_id` (FK → `posts.id`, NULL), `content` (TEXT), `was_ai_rewritten` (BOOLEAN), `status` (ENUM: `VISIBLE`, `HIDDEN`), `hidden_reason` (VARCHAR 255 NULL), `created_at` (TIMESTAMP) | `CHECK (LENGTH(content) BETWEEN 5 AND 2000)`. Índice en `(forum_id, status, created_at)`. |
| **`reactions`** | `id` (PK), `post_id` (FK → `posts.id`), `user_id` (FK → `users.id`), `reaction_type` (ENUM: `ME_IDENTIFICO`, `TE_APOYO`, `GRACIAS_POR_COMPARTIR`), `created_at` (TIMESTAMP) | `UNIQUE(post_id, user_id, reaction_type)`. Evita duplicados. |
| **`reports`** | `id` (PK), `post_id` (FK → `posts.id`), `reporter_id` (FK → `users.id`), `reason` (VARCHAR 255), `status` (ENUM: `OPEN`, `RESOLVED`, `DISMISSED`), `resolved_by` (FK → `users.id`, NULL), `created_at` (TIMESTAMP) | Índice en `(status, post_id)`. |
| **`diagnostic_assessments`** | `id` (PK), `user_id` (FK → `users.id`), `answers_json` (JSON/TEXT), `scores_by_category_json` (JSON/TEXT), `recommended_category_ids` (JSON/TEXT), `created_at` (TIMESTAMP) | Índice en `(user_id, created_at DESC)` para historial periódico. |
| **`audit_logs`** | `id` (PK), `actor_id` (FK → `users.id`, NULL), `event_type` (VARCHAR 50), `target_entity` (VARCHAR 40), `target_id` (VARCHAR 64), `reason` (VARCHAR 255 NULL), `metadata_json` (JSON/TEXT NULL), `created_at` (TIMESTAMP) | **Solo `INSERT` y `SELECT`.** Índice en `(event_type, created_at DESC)`. |
| **`platform_metrics_seed`** | `metric_key` (PK, VARCHAR 50), `synthetic_baseline` (INT), `updated_at` (TIMESTAMP) | Claves semilla: `community_users` (ej. 120), `verified_psychologists` (ej. 8). |

## 6. Contratos de API REST (Frontend JS ↔ Backend Spring Boot)

* **Prefijo base:** `/api/v1`
* **Autenticación:** Header `Authorization: Bearer <JWT>`
* **Formato estándar de error (`@ControllerAdvice`):**

```json
{
  "error": {
    "code": "FORBIDDEN_ROLE",
    "message": "Solo los psicólogos verificados pueden crear foros verificados.",
    "details": []
  }
}
```

### 6.1 Autenticación, Psicólogos y Administración

| Método y Ruta | Roles | Request Body (Resumen) | Respuesta Esperada |
| :--- | :--- | :--- | :--- |
| `POST /auth/register/anonymous` | Público | `{ "alias": "Brisa42", "password": "***", "acceptedLegal": true }` | `201 Created` → `{ token, user: { id, alias, role } }` |
| `POST /auth/register/psychologist` | Público | `multipart/form-data` o JSON con `photoUrl`, `fullName`, `licenseNumber`, `city`, `specialty`, `contactInfo`, `alias`, `password`, `acceptedLegal` | `201 Created` → `{ user, verificationStatus: "PENDING" }` |
| `POST /auth/login` | Público | `{ "alias": "Brisa42", "password": "***" }` | `200 OK` → `{ token, user }` (`401` si credenciales inválidas) |
| `GET /psychologists?city=...` | Público / Auth | Query param opcional `city`, `specialty` | `200 OK` → Array de psicólogos `VERIFIED` |
| `GET /admin/psychologists?status=PENDING` | `ADMIN` | Query `status` | `200 OK` → Solicitudes pendientes de validación |
| `PATCH /admin/psychologists/:userId/verify` | `ADMIN` | `{ "decision": "VERIFIED" \| "REJECTED", "reason": "Licencia comprobada" }` | `200 OK` → Perfil actualizado + evento en `audit_logs` |

### 6.2 Foros, Publicaciones y Filtro IA Híbrido (Google Gemini API)

| Método y Ruta | Roles | Request Body | Respuesta Esperada |
| :--- | :--- | :--- | :--- |
| `GET /categories` | Público | — | `200 OK` → Categorías con `colorHex`, `ambientAudioUrl`, `isSensitive` |
| `GET /forums?categoryId=...` | Público | Query `categoryId`, `search` | `200 OK` → Foros ordenados por `isVerifiedForum DESC, createdAt DESC` |
| `POST /forums` | `ANONYMOUS`, `PSYCHOLOGIST` | `{ "categoryId": "...", "title": "...", "description": "..." }` | `201 Created` → Backend asigna `isVerifiedForum = true` solo si el creador es `PSYCHOLOGIST` + `VERIFIED` |
| `POST /moderation/analyze` | Auth | `{ "content": "Texto borrador del usuario" }` | `200 OK` → Ver ejemplo JSON abajo |
| `POST /forums/:forumId/posts` | Auth | `{ "content": "...", "parentPostId": null, "wasAiRewritten": false }` | `201 Created` → Post guardado vía `PublicationFacade` (re-valida longitud y sanitización) |
| `POST /posts/:postId/reactions` | Auth | `{ "reactionType": "TE_APOYO" }` | `200 OK` → `{ active: true, counts: { ME_IDENTIFICO: 4, TE_APOYO: 9 } }` |

**Ejemplo de respuesta de `POST /api/v1/moderation/analyze`:**

```json
{
  "decision": "NEEDS_REWRITE",
  "engineUsed": "GEMINI_API",
  "originalText": "Eso que dices es una estupidez, nadie te va a ayudar.",
  "suggestedText": "No comparto esa perspectiva, pero entiendo que estás pasando por un momento difícil; quizá valga la pena buscar apoyo.",
  "reason": "Se detectó lenguaje descalificador que puede afectar a otros participantes.",
  "crisisAlert": {
    "triggered": false,
    "helplines": []
  }
}
```

*(Si `decision` es `"CRISIS_RISK"`, `crisisAlert.triggered` viaja en `true` y `helplines` incluye las líneas gratuitas de atención inmediata para renderizar el modal).*

### 6.3 Moderación Delegada, Diagnóstico, Auditoría y Métricas

| Método y Ruta | Roles | Request Body / Query | Respuesta Esperada |
| :--- | :--- | :--- | :--- |
| `POST /forums/:forumId/moderators` | Creador foro / `ADMIN` | `{ "targetAlias": "LagoTranquilo" }` | `201 Created` + evento `MODERATOR_ASSIGNED` |
| `POST /posts/:postId/reports` | Auth | `{ "reason": "Comentario ofensivo" }` | `201 Created` → Reporte `OPEN` |
| `PATCH /posts/:postId/hide` | Moderador foro / Creador / `ADMIN` | `{ "reason": "Incumple norma de respeto" }` | `200 OK` → `status: "HIDDEN"` + evento `POST_HIDDEN` |
| `POST /diagnostics/assessments` | `ANONYMOUS` | `{ "answers": [{ "questionId": 1, "score": 4 }] }` | `201 Created` → `{ assessmentId, recommendedCategories, recommendedForums }` |
| `GET /diagnostics/history` | `ANONYMOUS` | — | `200 OK` → Historial cronológico de evaluaciones del usuario |
| `GET /admin/audit-logs?eventType=...&from=...` | `ADMIN` | Filtros opcionales | `200 OK` → Lista paginada inmutable de eventos |
| `GET /metrics/public` | Público | — | `200 OK` → `{ communityUsers: 134, verifiedPsychologists: 11, activeForums: 18 }` |

## 7. Plan de Ejecución y Reparto de Tareas por Rol (5 al 10 de Diciembre)

Diseñado para un equipo de **8 personas** (1 Líder de Documentación/QA + 7 Desarrolladores; si son 6 desarrolladores, fusiona los tracks Backend Core y Backend IA).

### Distribución de Roles

| Rol en el Equipo | Integrantes | Responsabilidad Principal |
| :--- | :---: | :--- |
| **Documentación, Producto y QA** | 1 | Mantener congelado el SRS v1.0, verificar checklist SOLID en PRs, coordinar el tablero diario, ejecutar pruebas Gherkin, preparar datos semilla y guion de sustentación de **EntreNos**. |
| **Base de Datos y Configuración Spring** | 1 | Crear el proyecto base Spring Boot con la estructura de paquetes MVC, entidades JPA, DTOs base, script DDL/semilla (`data.sql` con 5 categorías, 1 admin, 2 psicólogos verificados y métricas sintéticas) y conexión SQL. |
| **Backend Spring Boot (Core)** | 2 | Dev 1: Spring Security + JWT, `UserFactory`, `AuthController`, `AdminController` y `AuditEventListener` (Observer). Dev 2: `ForumController`, `PublicationFacade` (Facade), `PostController`, reacciones y moderación delegada. |
| **Backend Spring Boot (Gemini IA y Diagnóstico)** | 1 | Implementar `ModerationStrategy` (Strategy + Fallback: `GeminiModerationStrategy` con timeout 3 s + `LocalDictionaryModerationStrategy`), `CrisisDetector` y `DiagnosticService`. |
| **Frontend HTML/CSS/JS (UI y Foros)** | 2 | Dev 1: `variables.css` (psicología del color), `index.html`, `forum.html`, reproductor `<audio>` y modales de reescritura IA / alerta de crisis. Dev 2: Reacciones, reportes y controles de moderador local vía `fetch()`. |
| **Frontend HTML/CSS/JS (Auth, Diagnóstico y Admin)** | 1 | `login.html` (anónimo/psicólogo), `psychologists.html` (filtro por ciudad), `diagnostic.html` (cuestionario + Top 3) y `admin.html` (verificación + auditoría). |

### Cronograma Día a Día (Sábado 5 → Jueves 10 de Diciembre)

| Día | Hito Crítico del Día | Entregables Verificables al Cierre del Día |
| :--- | :--- | :--- |
| **Sábado 5 (Mañana)** | **Kickoff y estructura base** | Crear repositorio Git (`main`, `develop`, `feature/*`), inicializar proyecto Spring Boot con la estructura MVC + interfaces base (`ModerationStrategy`, `AuditEvent`), levantar BD SQL + `data.sql` y crear `variables.css` + `api.js`. |
| **Sábado 5 (Tarde) y Domingo 6** | **Sprint 1: Identidad y Esqueleto de Foros** | Backend entrega Spring Security JWT, `UserFactory`, registro anónimo/psicólogo, verificación Admin + `AuditEventListener` y CRUD de foros/categorías. Frontend maqueta `index.html`, `login.html` y listado de foros consumiendo la API. |
| **Lunes 7** | **Sprint 2: Filtro Gemini IA, Crisis y Moderación** | Backend integra `POST /moderation/analyze` (`GeminiModerationStrategy` + fallback local + `CrisisDetector`), `PublicationFacade`, posts solo texto, reacciones y moderadores delegados. Frontend conecta el modal de reescritura y el modal de emergencia en `forum.html`. |
| **Martes 8** | **Sprint 3: Diagnóstico, Auditoría y Audio** | Se completan `diagnostic.html` con recomendación Top 3, `admin.html` (verificación + auditoría), `psychologists.html`, pistas `.mp3` precargadas (silenciadas por defecto) y métricas híbridas. |
| **Miércoles 9** | **Congelamiento de Código, QA y Despliegue** | **Feature freeze al mediodía.** Revisión final de checklist SOLID y ejecución de la matriz de pruebas Gherkin (incluyendo prueba desconectando `GEMINI_API_KEY` y prueba XSS). Corrección de bugs críticos y despliegue en nube. |
| **Jueves 10** | **Validación Final y Sustentación** | Smoke test en producción 2 horas antes con usuarios de prueba listos. Presentación de **EntreNos**, valor innovador, arquitectura MVC + Patrones + SOLID, demo en vivo y entrega formal del SRS v1.0 + repositorio. |

---

## 8. Metodología de Trabajo y Gobernanza Gitflow

El equipo trabajará estrictamente bajo la metodología **Gitflow**, adaptada al ciclo rápido del MVP (5 días efectivos), para garantizar integración ordenada, trazabilidad de cambios y estabilidad en la rama de producción durante la sustentación.

### 8.1 Estructura y Propósito de Ramas

| Tipo de Rama | Nombre / Patrón | Rama Base (Origen) | Rama Destino (Merge) | Propósito y Reglas |
| :--- | :--- | :--- | :--- | :--- |
| **Producción** *(Permanente)* | `main` | — | — | Código estable, probado y listo para despliegue/sustentación. **Prohibido hacer commits o push directos.** Solo recibe merges desde `release/*` o `hotfix/*` mediante Pull Request. |
| **Integración** *(Permanente)* | `develop` | `main` | — | Rama principal de desarrollo donde convergen todas las funcionalidades del MVP. **Prohibido hacer push directo.** Toda integración entra por Pull Request aprobado. |
| **Funcionalidad** *(Temporal)* | `feature/<modulo>-<descripcion>` | `develop` | `develop` | Desarrollo de nuevas historias de usuario o módulos (ej. `feature/auth-jwt`, `feature/ia-gemini-filter`, `feature/ui-forum-view`). Se elimina tras el merge. |
| **Corrección** *(Temporal)* | `fix/<modulo>-<descripcion>` | `develop` | `develop` | Corrección de errores detectados en `develop` antes del congelamiento de código (ej. `fix/forum-xss-sanitization`). Se elimina tras el merge. |
| **Lanzamiento** *(Temporal)* | `release/v<X.Y.Z>` | `develop` | `main` y `develop` | Preparación de entrega (se abre en el *feature freeze* del miércoles 9 como `release/v1.0.0`). Solo admite ajustes finales, QA, configuración y documentación. Al aprobarse, se fusiona a `main` (con tag `v1.0.0`) y se sincroniza de vuelta a `develop`. |
| **Emergencia** *(Temporal)* | `hotfix/<descripcion>` | `main` | `main` y `develop` | Corrección urgente de un fallo crítico detectado en `main` (ej. `hotfix/gemini-timeout-fallback`). Se fusiona tanto a `main` como a `develop`. |

### 8.2 Convención de Commits (Conventional Commits)

Todos los commits deben seguir el formato `<tipo>(<alcance>): <descripción breve en imperativo>`:

* `feat`: nueva funcionalidad (ej. `feat(auth): implementar registro anónimo con alias único`).
* `fix`: corrección de error (ej. `fix(moderation): activar fallback local ante timeout de Gemini`).
* `docs`: cambios en documentación (ej. `docs(srs): documentar flujo Gitflow en el paquete técnico`).
* `refactor`: refactorización sin cambio funcional (ej. `refactor(post): extraer PublicationFacade`).
* `test`: adición o ajuste de pruebas (ej. `test(crisis): validar detección de palabras de riesgo`).
* `chore`: tareas de configuración, dependencias o semilla (ej. `chore(db): agregar script inicial data.sql`).

### 8.3 Flujo Operativo del Equipo y Pull Requests

1. **Sincronizar antes de empezar:** Cada integrante parte siempre desde `develop` actualizado (`git checkout develop && git pull origin develop`).
2. **Crear rama de trabajo:** Abrir una rama `feature/...` o `fix/...` con alcance pequeño y enfocado en una tarea o Historia de Usuario.
3. **Publicar y abrir Pull Request (PR):** Al finalizar la tarea, subir la rama (`git push -u origin feature/...`) y abrir un PR hacia `develop`.
4. **Revisión obligatoria (Checklist SOLID + Calidad):**
   * El PR debe incluir una breve descripción de lo implementado y los endpoints/vistas probados.
   * Debe superar el **Checklist SOLID** de la Sección 4.4 (sin `Repository` en `Controller`, sin `Entity` expuesta en respuestas, inyección por constructor, auditoría por eventos, uso de `textContent` en JS y cero secretos en el código).
   * Requiere al menos **1 aprobación** de otro integrante del equipo (o del Líder de Documentación/QA) antes de hacer merge a `develop`.
5. **Cierre de Sprint / Feature Freeze (Miércoles 9):** Se crea `release/v1.0.0` desde `develop` para ejecutar la matriz Gherkin y pruebas de humo; una vez validada, se fusiona a `main` con etiqueta `v1.0.0` y se actualiza `develop`.
