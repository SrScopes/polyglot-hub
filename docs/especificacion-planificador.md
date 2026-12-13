# Especificación: Planificador, exámenes de práctica y ruta de contenido

Proyecto: **Polyglot Hub** · Documento de diseño para construir por etapas con Claude Code.
Ubicación sugerida en el repositorio: `docs/especificacion-planificador.md`.
**Versión 3 (12 dic 2026):** integra rutas, Verts, tienda, guarida, asistente, nivel C, reconocimiento de voz y método de escenas (secciones 19 y 20, subsecciones nuevas y Anexo C). Los cambios están en la tabla final, «Cambios de la v2 a la v3».
**Versión 2:** agrega perfil del usuario, estructura de niveles y unidades, localización por país, personajes, tienda, asistente animado y voces (secciones 11 a 18 y anexos).

### Glosario de la app (usar siempre estos nombres)

| Término | Qué es | Ejemplo |
|---|---|---|
| **Nivel** | Nivel del MCER | A1, B2 |
| **Subnivel** | Mitad de un nivel | A1.1, A1.2 |
| **Unidad** | Un tema dentro de un subnivel | "Presentarse" |
| **Escena** | Conversación ramificada | *Erster Tag im Deutschkurs* |
| **Modo** | Forma de practicar una escena (antes llamado "nivel 1–4") | Leer, Escuchar, Hablar, Escribir |
| **Ruta** | Temática de las escenas según el propósito o la profesión (sección 11.4) | `ingenieria-construccion`, `estudios` |
| **Verts** | Moneda de la app; solo se gana aprendiendo (sección 14) | 10 Verts por cumplir el día |
| **Guarida** | Cuarto del personaje, que se decora (sección 19) | Una repisa con libros |
| **Modo limitado** | Reconocimiento de voz con solo las frases de la pregunta (sección 18.8) | Las 4 opciones y `[unk]` |

La palabra "nivel" ya no se usa para los modos de una escena.

---

## 0. Principios que no cambian

1. **Sin APIs de IA ni servicios de pago.** Todo el contenido es estático y la app funciona sin conexión. **Única excepción:** el nivel C enlaza video y pódcast externos (sección 12.6), y cada unidad C tiene material de respaldo que funciona sin conexión.
2. **Datos locales.** El progreso de cada persona vive en su navegador. Cualquiera puede abrir la app publicada y usarla con sus propios datos; no hay cuentas.
3. **Honestidad.** La app informa con números (horas de referencia, avance real) y nunca promete resultados.
4. **Los exámenes son de práctica.** No tienen valor curricular ni de certificación (ver sección 3).
5. **Los cuatro idiomas son de primera clase.** Inglés, alemán, ruso y chino mandarín se pueden activar desde el inicio. Ningún idioma queda "para después" por diseño.
6. **Para hispanohablantes de cualquier país.** La interfaz parte de es-MX y tiene variantes (sección 13). Los ejemplos, las escenas y el reconocimiento de voz se diseñan pensando en acentos y costumbres de distintos países, no de uno solo.
7. **La voz no sale del dispositivo (meta).** El reconocimiento debe funcionar dentro de la app, sin internet, cuando se integre vosk-browser (sección 18.8). Mientras tanto, el reconocimiento local es el del navegador en el propio dispositivo. El reconocimiento del navegador por internet es opcional, viene apagado y tiene su aviso.
8. **Honestidad también en la voz.** El modo Hablar comprueba **qué opción dijiste**, no **cómo la pronunciaste**. La app no lo presenta como "pronunciación correcta".

---

## 1. Configuración inicial (asistente)

Se muestra la primera vez que alguien abre la app y puede repetirse desde Ajustes.

| Pantalla | Pregunta | Datos que guarda |
|---|---|---|
| 1 | País y variante de idioma de la interfaz (sección 13) | país, variante |
| 2 | Perfil: nombre, edad, identidad y forma de trato (sección 11) | perfil |
| 3 | ¿Para qué quieres aprender? (sección 11.4) | propósitos, profesión |
| 4 | Crea tu personaje y nombra a tu asistente (secciones 15 y 17) | avatar, nombre del asistente |
| 5 | ¿Qué idiomas quieres estudiar? (1 a 4) | idiomas activos |
| 6 | Por idioma: ¿lo has estudiado antes? | sí → examen de ubicación; no → empieza en A1 |
| 7 | ¿Cuántos minutos puedes estudiar cada día de la semana? | minutos por día (lunes a domingo) |
| 8 | Por idioma: fecha de inicio, prioridad y fecha meta (opcional) | plan inicial |

Antes de la pantalla 2 se muestra este aviso: **"Todo lo que respondas se guarda solo en este dispositivo. No se envía a ningún servidor."**
Todas las preguntas del perfil son opcionales y se pueden cambiar después en Ajustes.

Al terminar, la app ofrece aplicar el **plan sugerido** (sección 4.3) o dejar el plan tal como se configuró.

---

## 2. Planificador

### 2.1 Configuración por idioma

| Campo | Descripción |
|---|---|
| Activo | Sí / no / en pausa |
| Nivel actual | Resultado del examen de ubicación o "A1 desde cero" |
| Fecha de inicio | El idioma se activa solo en esa fecha |
| Fecha meta (opcional) | Ejemplo: examen oficial en marzo |
| Nivel meta (opcional) | Ejemplo: B2 |
| Prioridad | Principal, secundario o mantenimiento, por fase |

### 2.2 Tiempo disponible

- Minutos por **día de la semana** (ejemplo: lunes 60, sábado 150).
- La sesión de cada día se arma con ese tiempo.

### 2.3 Reparto del tiempo: fases + fecha meta

- **Base, por fases:** en cada fase hay un idioma principal, uno secundario y los demás en mantenimiento. Las fases tienen fechas que define la persona.
- **Ajuste por fecha meta:** si un idioma tiene fecha meta, recibe más tiempo conforme esta se acerca y el avance va por debajo de lo planeado.
- El ajuste es gradual y visible: la app dice cuánto tiempo movió y por qué.

---

## 3. Exámenes: solo de práctica

### 3.1 Aviso obligatorio

Texto que debe mostrarse **tal cual**:

> **Examen de práctica.** Este examen es de preparación: no tiene valor curricular ni sirve como certificación oficial. Su resultado es una estimación para ubicarte y medir tu avance dentro de la app. Para acreditar tu nivel, presenta un examen oficial (por ejemplo: TOEFL, IELTS o Cambridge para inglés; Goethe-Zertifikat para alemán; TORFL/ТРКИ para ruso; HSK para chino).

Dónde aparece:

1. **Antes de empezar** cualquier examen, con un botón "Entendido" para continuar.
2. **En la pantalla de resultados**, debajo del nivel estimado.
3. **En cualquier exportación** o vista para compartir resultados.

Reglas de redacción en toda la app:

- El resultado se llama **"Nivel estimado (práctica)"**, nunca "certificado", "acreditado" ni "nivel oficial".
- No se generan constancias, diplomas ni documentos con apariencia oficial.

### 3.2 Examen de ubicación

- **Cuándo:** al activar un idioma que la persona dice haber estudiado antes. Si nunca lo ha estudiado, empieza en A1 sin examen.
- **Formato:** adaptativo, de 15 a 20 preguntas (unos 10 minutos). Empieza en un nivel medio, sube con aciertos y baja con errores.
- **Habilidades evaluadas automáticamente:** lectura, comprensión auditiva (con la voz del navegador), gramática y vocabulario.
- **Autoevaluación** (expresión oral y escrita, que no se pueden calificar sin IA): frases del tipo "Puedo presentarme y hablar de mi trabajo", basadas en los descriptores del Marco Común Europeo de Referencia (MCER), que se marcan sí o no.
- **Resultado:**
  - nivel estimado general (ejemplo: "B1 en curso");
  - calificación **por habilidad**;
  - unidad en la que conviene empezar;
  - horas estimadas ya acumuladas, para que el Gantt no arranque en cero (método en la sección 9).

### 3.3 Examen de seguimiento: cada 2 meses

- Se programa solo, **cada 2 meses** por idioma activo, y aparece en el Gantt.
- Mismo formato que el de ubicación, con preguntas distintas.
- Muestra la comparación por habilidad contra el examen anterior: ⬆️ subió · ➡️ igual · ⬇️ bajó.

### 3.4 Estancamiento y repaso de refuerzo

- **Estancamiento:** una habilidad que no mejora entre dos exámenes seguidos (umbral exacto en la sección 9).
- Cuando se detecta, la app arma un **repaso de refuerzo** de esa habilidad, a partir del banco de errores (sección 5).
- Al terminar el refuerzo, se vuelve a evaluar **solo** esos puntos.

---

## 4. Seguimiento del plan

### 4.1 Días sin estudiar: punto medio

- El tiempo no estudiado se acumula como "deuda".
- Cada día puede recuperar **como máximo 30 minutos extra** de deuda.
- Si con ese tope la deuda ya no alcanza para llegar a la fecha meta, la app avisa y propone opciones:
  1. mover la fecha meta;
  2. subir el tiempo diario;
  3. pausar o bajar de prioridad un idioma.
- La persona decide; la app nunca cambia la fecha meta sola.

### 4.2 Revisión de realismo

- Compara las horas que faltan contra las horas disponibles hasta la fecha meta.
- Referencia: horas de clase del Foreign Service Institute (FSI) de EE. UU. para nivel profesional: **alemán 900 h, ruso 1,100 h, chino 2,200 h**. El inglés no tiene valor por defecto: la meta la define la persona.
- Siempre se presenta como **referencia**, no como promesa, y aclara que el FSI calcula para angloparlantes.
- Informa; no bloquea.

### 4.3 Plan sugerido (plantilla)

| Fase | Principal | Secundario | Mantenimiento |
|---|---|---|---|
| 1 | Inglés | Alemán | — |
| 2 | Alemán | Ruso | Inglés |
| 3 | Ruso | Chino | Inglés, alemán |
| 4 | Chino | — | Inglés, alemán, ruso |

Es una plantilla: se puede aplicar, modificar o ignorar.

---

## 5. Banco de errores

### 5.1 Qué guarda

| Fuente | Ejemplo |
|---|---|
| Escenas | Opción equivocada y su tipo (gramática, trato, significado, natural) |
| Escritura (modo Escribir y tarjetas) | Lo que se escribió y la forma correcta |
| Habla (modo Hablar) | Lo que entendió el reconocimiento, si no fue la respuesta correcta. «No te oigo» no se guarda |
| Tarjetas | Cada «Otra vez» desde la 3.ª en la historia de la tarjeta |
| Exámenes | Preguntas falladas, por habilidad |

- Los errores de origen `habla` pueden ser fallas del reconocimiento, no del usuario. El repaso de refuerzo (Etapa 4) los trata aparte.
- Un resultado del reconocimiento que contenga `[unk]` cuenta como «No te oigo»: se pide repetir y **no se guarda** (decisión de la Etapa 1; requisito 6 de [`piloto-voz-resultados.md`](piloto-voz-resultados.md), sección 8).

### 5.2 Retroalimentación ampliada (en el repaso de refuerzo)

Por cada error:

1. **Por qué** está mal, no solo que está mal.
2. **Comparación con el español** cuando el error viene de ahí. Ejemplo: "En español dices 'tengo 30 años'; por eso sale 'I have 30 years'. En inglés la edad va con *be*: I'm 30."
3. **Tres ejemplos correctos** adicionales.
4. **Un mini ejercicio** con la misma trampa.

Este contenido se escribe de antemano junto con cada escena y banco de preguntas.

---

## 6. Vista Gantt ("programa de obra")

- Una barra por idioma a lo largo del tiempo, con color fijo por idioma.
- Muestra: fases (principal / secundario / mantenimiento), fechas de inicio, fechas meta, exámenes de seguimiento cada 2 meses y la línea de "hoy".
- **Avance real contra planeado**, en horas, con el desfase visible.
- **PC:** vista completa con zoom por mes, trimestre y año.
- **Celular:** lista vertical por idioma, con una barra de avance compacta. Sin desplazamiento horizontal obligatorio.

---

## 7. Kits de arranque

Sirven para que activar un idioma nunca deje la app vacía.

| Idioma | Kit |
|---|---|
| Ruso | Entrenador del alfabeto cirílico (lectura y sonido de cada letra, letras "engañosas" como Р, Н, В, С) |
| Chino | Pinyin y los 4 tonos (más el neutro), con audio y práctica de distinguirlos |
| Alemán | Juego de género der/die/das, con los colores ya definidos en la app |
| Inglés | Glosario técnico **por ruta** (sección 11.4). El primero es el de ingeniería (base del Technical Reader) |

---

## 8. Contenido: A1 a B2 en los cuatro idiomas

### 8.1 Por etapas

| Etapa | Inglés | Alemán | Ruso | Chino |
|---|---|---|---|---|
| 1 | Banco de examen B1–B2 + escenas B1 | Banco de examen + escenas A1–A2 | Kit cirílico + escenas A1 | Kit pinyin y tonos + escenas A1 |
| 2 | Escenas B2 + Technical Reader | Escenas A2–B1 | Escenas A2 | Escenas A2 + trazos de hanzi |
| 3 | Afinar hacia C1 | B1–B2 | B1 | B1 |

Los bancos de examen de cada idioma deben cubrir de A1 a B2 desde que el examen se active para ese idioma, aunque las escenas lleguen por etapas.

### 8.2 Formatos

- **Escenas:** formato JSON en `docs/escenas/`. Desde la Etapa 1 llevan `order` (orden dentro del idioma), `unit` (unidad del temario dentro de su nivel) y `route` (un id de ruta, o `null` para contenido general). Las reglas completas están en `CLAUDE.md`.
  - *Pendiente:* separar en `accept` las paráfrasis de las variantes de género. En las escenas nuevas, incluir las dos formas cuando el idioma lo pida (*Bauingenieur / Bauingenieurin*).
  - Marcar en cada escena los **términos técnicos y nombres propios** que el reconocimiento no conoce (ETABS, SAP2000…). El modo Hablar no debe depender de ellos (sección 18.8).
- **Banco de preguntas de examen:** formato nuevo, por definir en el plan de esa etapa. Cada pregunta indica idioma, nivel MCER, habilidad, enunciado, opciones, respuesta, explicación ampliada y, si aplica, texto para audio.
- **Retroalimentación ampliada:** incluida en escenas y preguntas (sección 5.2).

### 8.3 Revisión

- Todo el contenido se revisa tres veces antes de agregarlo.
- **Ningún idioma se publica sin revisión de un hablante nativo.** (En la v2 era solo lo ideal, y solo en ruso y chino.)

### 8.4 Método para crear escenas

1. **Investigar la situación real** antes de escribir: qué pasa, quién habla, qué se pregunta, qué sale mal.
2. **Fuentes de inspiración**, por preferencia: documentos oficiales y especializados (por ejemplo, materiales de seguridad de organismos públicos), corpus de frases con licencia abierta escritas por nativos (por ejemplo, Tatoeba; verificar su licencia y su obligación de atribución antes de usarlo), y foros, reportajes y entrevistas **solo como inspiración**. No usar Wikipedia como fuente.
3. **Escenas originales.** No se copian diálogos ni textos de ninguna fuente con derechos de autor. Si se toma una frase de un corpus abierto, se respeta su licencia y se registra.
4. **YouTube:** sus condiciones prohíben descargar y el acceso automatizado. Solo lo ve una persona, como inspiración.
5. **Registro de fuentes:** cada tanda de escenas anota sus fuentes de inspiración en un archivo junto a las escenas.
6. **Revisión:** tres revisiones propias y revisión nativa antes de publicar (8.3).
7. **Orden de producción:** primero las rutas `ingenieria-construccion` y `estudios` en inglés (ya planeadas, Anexo C); después el contenido general (`route: null`) y la ruta `viajes`; luego las rutas profesionales más comunes; al final, los demás idiomas.

---

## 9. Decisiones pendientes

Se definen en el plan de la etapa correspondiente:

1. **Umbral de estancamiento:** cuánta diferencia entre exámenes cuenta como "no mejoró" (por ejemplo, menos de 5 puntos en una escala de 100).
2. **Método para estimar horas ya acumuladas** a partir del nivel del examen de ubicación. Debe mostrarse siempre como estimación.
3. **Formato exacto del banco de preguntas.**
4. **Qué pasa con el plan actual** (fases fijas) al migrar al Planificador: se convierte en el plan sugerido aplicado, sin perder datos. *(Resuelto en la Etapa 1.)*
5. **Lugar de la integración de voz** en el orden de construcción (sección 10).
6. **Precios exactos de la Tienda** más allá de las referencias de la sección 14, y cantidades de los bonos por racha y por unidad terminada.
7. **Palabras trampa:** en pausa ([`piloto-voz-trampas.md`](piloto-voz-trampas.md), sección 6). Si se retoman: un dato opcional de región en el perfil (cambio de esquema y migración) y qué cuenta como "error repetido".
8. **Validador de `unit` para el nivel C:** hoy acepta de 1 a 12, y el nivel C tiene 14 unidades (sección 12.6). Se ajusta en la etapa del contenido C.
9. **Origen de las 4 voces del asistente** (grave, media, aguda, rasposa): lo decide un piloto de voces (secciones 15.2 y 18.5).
10. **Arte de los personajes:** elegida la opción A (sección 15.3); se confirma en un piloto de arte.
11. **Marcador `{pais}` en las escenas**, como `{nombre}`, para que los ejemplos no supongan un solo país (principio 6).
12. **App descargable (Capacitor o Tauri):** cuándo y con cuál (fila «Futuro» de la sección 10). Antes de decidir, revisar la verificación de desarrolladores de Android.
13. **Variantes por forma gramatical dentro de las escenas:** cómo se muestra la respuesta principal según `practiceForms` (sección 11.3). Por ejemplo, a quien practica formas femeninas, «Bauingenieurin» como respuesta principal, con su traducción («Soy ingeniera civil.»).

---

## 10. Orden de construcción

| Etapa | Qué se construye |
|---|---|
| 0 ✅ Terminada | Publicar en GitHub Pages (repositorio público), con `CLAUDE.md` genérico y datos personales en `CLAUDE.local.md` |
| 1 ✅ Terminada | Planificador base y perfil: configuración inicial completa (sección 1), perfil y forma de trato (sección 11), glosario de nombres (modos en lugar de "niveles" de escena), migración del plan actual y **guardado detallado de errores desde ya** |
| 2 | Días sin estudiar (tope +30 min), revisión de realismo y vista Gantt |
| Voz sin internet | Integración de vosk-browser en modo limitado (sección 18.8), con su propio documento. Lugar por decidir (pendiente 5 de la sección 9); propuesta: después de la Etapa 2 |
| 3 | Exámenes de práctica: aviso obligatorio, ubicación, seguimiento cada 2 meses y calificación por habilidad |
| 4 | Banco de errores y repaso de refuerzo |
| 5 | Kits de arranque (cirílico, pinyin y tonos, der/die/das, glosario técnico) |
| 6 | Personajes: creador de avatar (primeras 10 opciones por categoría) y asistente con estados y animaciones básicas |
| 7 | Tienda, Verts, recompensas y Guarida (secciones 14 y 19) |
| 8 | Audio pregrabado por unidad y descarga bajo demanda |
| 9 | Localización por país (variantes del español) |
| Futuro | **App descargable** (Capacitor o Tauri): es la meta del proyecto. Antes de decidir, revisar la verificación de desarrolladores de Android (pendiente 12 de la sección 9) |
| En paralelo | Contenido por etapas (secciones 8 y 12), escrito fuera de Claude Code y agregado como archivos; producción de escenas por tandas (8.4); contenido de nivel C (12.6); arte de personajes hasta llegar a 50 opciones por categoría |

Cada etapa: primero el plan, luego pruebas, capturas a 375 y 1280 px, commit y pasos para probar en PC y celular.

**Nota técnica:** el archivo principal ya pasa de 500 kB. Al llegar la voz y el arte, dividir el código (*code splitting*).

---

## 11. Perfil del usuario

Todo es opcional, se guarda solo en el dispositivo y se puede cambiar en Ajustes.

### 11.1 Nombre

- Cómo quiere que lo llame el asistente.
- **Las escenas usan un marcador `{nombre}`**, nunca un nombre fijo (hecho en la Etapa 1). Si no hay nombre, se usa "Alex", que funciona en los cuatro idiomas.

### 11.2 Edad

- Se pregunta por **rango**, no fecha exacta: menos de 13 · 13–17 · 18–24 · 25–34 · 35–44 · 45–54 · 55 o más · prefiero no decirlo.
- Sirve para adaptar ejemplos (escuela, universidad o trabajo).
- Menos de 13: se recomienda usar la app con una persona adulta. Menores de 18: los ejemplos evitan temas de adultos.

### 11.3 Identidad y forma de trato

**Pregunta 1 · "¿Cómo te identificas?"**
Hombre · Mujer · Otro (campo libre: cómo se identifica y, opcional, sus pronombres) · Prefiero no decirlo.

**Pregunta 2 · "¿Cómo quieres que te hable la app?"** (se prellena según la pregunta 1)

| Opción | Ejemplo |
|---|---|
| Formas masculinas | "Bienvenido, estás listo" |
| Formas femeninas | "Bienvenida, estás lista" |
| Formas neutras (lenguaje inclusivo) | "Bienvenide, estás liste" |
| Sin marcas de género | "Te damos la bienvenida. Todo está listo" |

Reglas:

1. La interfaz se redacta **por defecto sin marcas de género**. La forma elegida se usa solo donde es inevitable.
2. Los textos con género se guardan con sus variantes (mensajes con selección por forma de trato).
3. Nunca se cuestiona ni se "corrige" la identidad de nadie. Se puede cambiar en cualquier momento.

**En los ejercicios.** Algunos idiomas obligan a elegir género gramatical: alemán *Ingenieur / Ingenieurin*, ruso *я был / я была*, *студент / студентка*, y las traducciones al español. La persona elige qué formas practicar: **masculinas, femeninas o ambas**.

### 11.4 ¿Para qué quieres aprender? (selección múltiple)

| Propósito | Qué agrega |
|---|---|
| **Trabajo** (elige profesión, Anexo B) | La ruta de su área profesional (ver «Rutas», abajo) |
| Estudios (maestría, intercambio, examen) | Escenas académicas y lectura técnica |
| Viajes | Escenas de aeropuerto, hotel, transporte, restaurante y emergencias |
| Mudarme a otro país | Trámites, vivienda, banco, salud |
| Cultura y entretenimiento | Series, música, videojuegos, redes |
| Pasatiempo / conocer gente | Conversación social |
| Otro | Campo libre |

**Rutas** (reemplazan a la «pista profesional por nivel: glosario de unos 100 términos, 3 escenas y frases técnicas» de la v2):

- **14 rutas:** 10 áreas profesionales más `viajes`, `cultura`, `estudios` y `general`. El catálogo y el mapeo de profesiones y propósitos viven en `src/lib/studyRoutes.ts` (Etapa 1).
- Cada persona tiene **1 ruta principal y, opcional, 1 secundaria**, que puede cambiar.
- **A1:** igual para todos.
- **A2:** solo vocabulario: una unidad «Mi trabajo / mis estudios» con unas 40 palabras por ruta.
- **B1–B2:** 1 escena de ruta cada 2 unidades (Anexo C).
- **C1–C2:** ver 12.6.
- Los exámenes son iguales para todos.

**Prioridad de creación:** la de la sección 8.4, punto 7.

---

## 12. Estructura de niveles y unidades

### 12.1 Organización

Cada nivel tiene **2 subniveles**; cada subnivel, **6 unidades y 1 repaso**. Total por nivel: 12 unidades y 2 repasos.
Esta estructura aplica de A1 a B2. El nivel C tiene la suya (sección 12.6).

### 12.2 Contenido de cada unidad (plantilla)

| # | Sección | Contenido mínimo |
|---|---|---|
| 1 | **Objetivo "Puedo…"** | 3 a 5 frases de lo que podrás hacer al terminar |
| 2 | **Frases clave** | 20 a 30, agrupadas por función (saludar, preguntar, responder, pedir aclaración…). Cada una con traducción, registro (formal / neutral / informal), cuándo usarla y audio |
| 3 | **Una idea, tres registros** | 5 ideas dichas de forma formal, neutral e informal |
| 4 | **Vocabulario temático** | Una sola palabra o expresión por entrada. Con género y plural cuando aplique, una frase de ejemplo por palabra y **colocaciones** (palabras que suelen ir juntas) |
| 5 | **Gramática** | 2 o 3 puntos. Cada uno: explicación breve, comparación con el español, tabla, **8 ejemplos** (afirmativos, negativos y preguntas) y errores típicos de hispanohablantes |
| 6 | **Mini diálogos modelo** | 3 diálogos cortos (4 a 6 líneas): formal, informal y de trabajo |
| 7 | **Escenas** | 2 escenas con sus 4 modos y, en B1–B2, 1 escena de ruta cada 2 unidades |
| 8 | **Pronunciación** | 3 a 5 sonidos clave, con pares mínimos (palabras que solo cambian en ese sonido) |
| 9 | **Cultura** | Un dato breve y útil |
| 10 | **Práctica** | 3 tareas de escritura guiada, 5 frases para repetir en voz alta (*shadowing*) y 1 ejercicio de escucha |
| 11 | **Cierre** | Mini prueba y autoevaluación "Puedo…" |

Ejemplo completo: **Anexo A**.

### 12.3 Cantidades de referencia por nivel

| Idioma | Referencia oficial | Por unidad (12 por nivel) |
|---|---|---|
| Inglés | Cambridge: unas 200 horas guiadas para subir cada nivel; acumulado A2 180–200 h, B1 350–400 h, B2 500–600 h. Sin lista oficial de palabras en las fuentes consultadas | B1 → B2: unas 12 h por unidad |
| Alemán | Goethe A1: lista de unas 650 palabras (la mitad para uso activo). Horas: A1 ≈ 150, A2 ≈ 300, B1 ≈ 450 sesiones de 45 min (≈ 112, 225 y 337 h) | A1: unas 55 palabras (27 activas) y 9 h |
| Ruso | Vocabulario mínimo oficial: 780 (A1), 1,300 (A2), 2,300 (B1). A1: 100–120 h | A1: unas 65 palabras y 9 h |
| Chino | HSK 3.0 (2021), acumulado: banda 1 = 300 caracteres, 500 palabras, 48 puntos de gramática; banda 2 = 600, 1,272, 129; banda 3 = 900, 2,245, 210; banda 4 = 1,200, 3,245, 286. **Revisión de 2026 reportada por fuentes no oficiales con cifras menores: verificar en el sitio oficial del HSK antes de escribir contenido** | Por definir tras la verificación |

Fuentes: Cambridge English (guided learning hours), Goethe-Institut (Wortliste A1 y horas por nivel), Lexical minimum del TORFL (citado en publicaciones académicas de la RUDN y la Universidad Masaryk), estándar HSK 3.0.

### 12.4 Gramática por nivel (resumen)

| | A1 | A2 | B1 | B2 |
|---|---|---|---|---|
| **Inglés** | *to be*, presente simple, artículos, plurales, sujeto-verbo-objeto | Pasado simple, *going to*, comparativos, *can/must* | Presente perfecto, pasado continuo, condicionales 1 y 2, pasiva básica, relativas | Condicional 3 y mixtos, pasiva avanzada, estilo indirecto, causativo, *hedging*, *phrasal verbs* |
| **Alemán** | Género, verbo en 2.ª posición, nominativo y acusativo, modales y separables, *nicht/kein* | Dativo, preposiciones de doble caso, Perfekt, subordinadas con verbo final | Genitivo, Konjunktiv II, pasiva, relativas, *zu* + infinitivo | Konjunktiv I, participios como adjetivo, conectores complejos |
| **Ruso** | Cirílico, género, 2 conjugaciones, nominativo, prepositivo | 6 casos en singular, pasado y futuro, aspecto, verbos de movimiento básicos | Casos en plural, aspecto, movimiento con prefijos, *бы* | Participios y gerundios, sintaxis compleja, registro formal |
| **Chino** | Pinyin y tonos, SVO, 是/有, clasificadores, 吗/呢, 不/没 | 了 y 过, 在, comparación con 比, orden temporal | Complementos de resultado y dirección, 把, 被 | Complementos potenciales, registro formal, *chengyu* |

### 12.5 Calibración de escenas

- Cada escena usa **la gramática de su nivel** como eje. Ejemplo: una escena B2 debe exigir pasiva, estilo indirecto, condicionales y *hedging*, no solo vocabulario difícil.
- Cada error incluye **comparación con el español** cuando el error viene de ahí.
- Escena revisada bajo esta regla: `en-b2-01` (junta de obra), reescrita como B2 real.

### 12.6 Nivel C

- **C1 y C2, 14 unidades por nivel.** No usan la estructura de 12.1 (ver el pendiente 8 de la sección 9).
- **Video y pódcast mezclados.** Es la única excepción al principio 1: se enlazan materiales externos, y **cada unidad tiene material de respaldo** que funciona sin conexión.
- Cada unidad tiene tres partes: **antes**, **durante** (preguntas por minuto) y **después**.
- Las partes abiertas se autoevalúan. El reconocimiento de voz queda para las escenas.
- Un script mensual revisa que los enlaces sigan vivos.
- En la ruta `estudios`: *abstracts* propios en B1–B2 y reales de acceso abierto en C1.

---

## 13. Localización por país (variantes del español)

### 13.1 Variantes

- **Base: español de México (es-MX).**
- Siguientes, en este orden: Argentina, Colombia, Chile, Perú y España; después las demás.
- El país elegido define la variante; se puede cambiar por separado.

### 13.2 Qué cambia con la variante

Interfaz, tips del asistente, traducciones y explicaciones de los ejercicios, voz del asistente y formatos (fechas, separador decimal, moneda en ejemplos). **No cambia** el idioma que se estudia.

### 13.3 Diferencias que hay que cuidar

| Tipo | Ejemplos |
|---|---|
| Tratamiento | *tú*, *vos* o *usted*. El voseo es residual en México y su uso varía mucho entre los demás países (según la RAE) |
| Vocabulario | celular / móvil · computadora / computador / ordenador · carro / auto / coche · camión (MX) / colectivo (AR) / micro (CL) / bus · departamento / apartamento / piso · plomero / gasfíter (CL, PE) / fontanero (ES) · obra / faena (CL) |
| Coloquialismos | Expresiones como "la regó" o "va" son mexicanas: cada variante necesita las suyas |
| Formatos | México usa punto decimal; Argentina, Chile y Colombia usan coma. Se resuelve con la API `Intl` del navegador |

### 13.4 Método de calidad

1. El contenido base está en es-MX; cada variante solo guarda **lo que cambia** (archivos de reemplazo).
2. Glosario por país.
3. Verificación de uso con recursos de la RAE y la ASALE: Diccionario panhispánico de dudas, Diccionario de americanismos y el corpus CORPES XXI, que permite ver en qué países se usa cada palabra.
4. **Revisión obligatoria de un hablante nativo de cada país antes de activar la variante.** Sin esa revisión, la variante no se publica.

### 13.5 Voz del asistente en español

Piper tiene voces es_MX (*ald*, *claude*), es_AR (*daniela*) y es_ES (varias). Para países sin voz propia: grabación de un hablante nativo o, mientras tanto, la variante más cercana, indicándolo.

### 13.6 Acentos y reconocimiento de voz

Antes de publicar la voz, se valida el reconocimiento con hablantes de varias regiones (México, Río de la Plata, Caribe, Andes, España y otras), no con una sola voz: hay que comprobar que la opción correcta se acepte con cada acento. Así lo pide el requisito 10 de [`piloto-voz-resultados.md`](piloto-voz-resultados.md) (sección 8).

---

## 14. Tienda y recompensas

### 14.1 Cómo se gana

- **La moneda son los Verts, y solo se ganan aprendiendo:**
  - 5 a 10 por bloque de la sesión, según el acierto;
  - +10 por cumplir el día;
  - repetir una actividad solo paga la mejora;
  - los exámenes pagan 30 fijos.
- **Bonos:** las rachas (7, 30 y 100 días) y la unidad terminada siguen dando Verts extra. Sus cantidades están por decidir (pendiente 6 de la sección 9).
- **Referencias de precio:** atuendo 40, peinado 25.
- **Sin dinero real, sin anuncios y sin compras.**
- Algunos artículos son **exclusivos por logro** y no se compran (por ejemplo, terminar un nivel completo). **Cada 10 unidades, 1 atuendo exclusivo.**
- **Libro de movimientos:** los Verts se guardan como una lista de movimientos, no como un saldo, para no duplicarlos al importar un respaldo (sección 20).

**Ritmo:** 439 piezas en total, incluidas las 79 de la Guarida (unos 14,730 Verts). Se liberan unas 7 a 8 piezas por cada 7 días de estudio, hasta llegar al 90 % el día 365.

**Gratis siempre:** el cuerpo humano, los 30 tonos de piel realistas, las 5 complexiones y los 5 niveles de musculatura. Las bases y los tonos de fantasía se desbloquean. El estilo anime solo aparece en peinados, y son originales.

### 14.2 Secciones de la Tienda

Fondos · Tipografías · Atuendos y accesorios (de tu personaje y del asistente) · Guarida (sección 19). **Sin voces** (sección 18.5).

### 14.3 Aviso fijo en la sección de tipografías

> **Las tipografías solo cambian la interfaz** (menús, botones y textos de la app). Los ejercicios conservan su tipografía original, porque cada idioma necesita letras exactas: la ß, las diéresis, el cirílico, los caracteres chinos y los acentos deben verse siempre con claridad.

### 14.4 Reglas

- Tipografías con licencia libre (por ejemplo, SIL Open Font License).
- Vista previa antes de canjear.
- Lo ganado no se pierde nunca, ni al reiniciar la racha.

---

## 15. Personajes

### 15.1 Avatar del usuario

Se crea en la configuración inicial. Cinco categorías, **50 opciones cada una**:

| Categoría | Contenido |
|---|---|
| **Piel** | 30 tonos humanos (de muy claro a muy oscuro) y 20 de fantasía (verde, azul, gris piedra, dorado…) |
| **Cuerpo** | 10 bases (humano, elfo, duende, ogro, orco, enano, gnomo, hada, mediano y una criatura especial) × 5 complexiones (delgada, media, atlética, robusta, grande) |
| **Cabello** | 50 estilos; el color se elige aparte |
| **Ropa** | Oficios (ingeniería y obra con casco y chaleco, medicina, abogacía, veterinaria, docencia, cocina…), fantasía (guerrero, mago, explorador…) y casual |
| **Accesorios** | Casco de obra, estetoscopio, lentes, audífonos, mochila, libros, insignias de idioma… |

- **Musculatura:** 5 niveles, independientes de la complexión (reemplaza el deslizador de 0 a 100 de la v2).
- **Combinaciones libres:** "ingeniero ogro" = cuerpo de ogro + ropa de obra; "médica elfa" = cuerpo de elfa + bata.
- **Al inicio:** lo que es gratis siempre (sección 14.1: cuerpo humano, 30 tonos realistas, 5 complexiones y 5 niveles de musculatura) y 5 opciones libres en cada una de las demás categorías. Lo demás se ve con candado y su requisito ("Se desbloquea al terminar A1.1").

### 15.2 Asistente

- Nombre elegido por la persona.
- **Humano o criatura**, a elegir: dragoncito, búho, zorro espíritu, gólem, robot o gota de tinta.
- Esqueleto *chibi* compartido por todos. Ropa completa (torso y piernas) y atuendos desbloqueables.
- Personalidad según los estados de la sección 16.3.
- **1 voz elegida de 4 al inicio:** grave, media, aguda o rasposa. Con cada estado cambia el tono: es la misma voz con otra velocidad y entonación. De dónde salen las 4 voces lo decide un piloto de voces (pendiente 9 de la sección 9).

### 15.3 Arte (opción A elegida, por confirmar)

| Opción | Ventajas | Límites |
|---|---|---|
| **A. Estilo vectorial propio por capas** | Coherente con la interfaz, ligero, sin obligaciones de licencia | Hay que dibujarlo; crecer de 10 a 50 opciones por categoría por fases |
| **B. Banco libre LPC** (pixel art) | Ya tiene tipos de cuerpo (incluido musculoso), cabezas (humano, orco, lobo…), orejas élficas y cientos de prendas | Estilo pixel art; licencias CC-BY-SA, GPL u OGA-BY según la pieza: **atribución obligatoria** y, en algunas, compartir las modificaciones con la misma licencia |

**Elegida: opción A**, porque el esqueleto *chibi* del asistente (15.2) no encaja con LPC. Se confirma en un piloto de arte (pendiente 10 de la sección 9).

### 15.4 Rendimiento

Las piezas del personaje se cargan bajo demanda; solo se descargan las que se usan.

---

## 16. Asistente: comportamiento

### 16.1 Presencia

- Está en **todos los menús, submenús y ejercicios**.
- Control de cuánto habla: **Siempre** · **Solo cuando me atore** · **Mínimo**.

### 16.2 Tipos de ayuda

1. **Recorrido de primer uso** en cada menú (se puede saltar).
2. **Tips de contexto:** cómo usar una palabra, registro, cultura ("en Alemania se usa *Sie* con desconocidos").
3. **Pistas graduales:** recordar la regla → descartar una opción → mostrar la respuesta. Las pistas usadas se registran en el banco de errores.

### 16.3 Estados

| Estado | Cuándo | Qué hace |
|---|---|---|
| Confundido | 3 errores en la misma pregunta o más de 60 s sin responder | Ofrece una pista sin dar la respuesta |
| Detective | El banco de errores detecta un patrón | Propone un repaso de 2 minutos de ese error |
| Escuchando | Micrófono activo | Mano en la oreja, ondas de sonido |
| No te oigo | El micrófono no entiende 2 veces | Sugiere hablar más cerca o usar audífonos |
| Guía | Primera vez en un menú | Recorrido corto |
| Pensativo | Modo Escribir | Espera en silencio |
| Sorprendido | Acierto difícil a la primera | Lo celebra |
| Celebrando | Unidad terminada o récord de racha | Anuncia la recompensa |
| Animando | 8 p. m. sin haber estudiado | Propone una sesión corta de 10 minutos, sin culpa |
| Bienvenida | Regreso tras varios días | Propone un plan ligero |
| Dormido | 5 min sin actividad | Pausa el temporizador |
| Cansado | Más de 2.5 h seguidas | Sugiere un descanso |
| Modo examen | Exámenes de práctica | Solo da ánimo, nunca pistas |

### 16.4 Reglas fijas

- **Nunca tapa** opciones, campos de texto ni botones.
- Se puede mover o esconder en cualquier momento.
- Respeta "reducir movimiento": con esa opción usa poses fijas.
- En exámenes de práctica no da pistas.

---

## 17. Animaciones por dispositivo

### 17.1 Celular

| # | Animación | Descripción |
|---|---|---|
| M1 | **Globo flotante** | El asistente vive en un globo que se arrastra a cualquier lugar y se pega al borde. En reposo se ve tenue. Al estar **confundido**, el globo tiembla, se infla, revienta y el asistente cae rascándose la cabeza, con signos de interrogación girando |
| M2 | **Asomarse desde el borde** | Si estaba dormido u oculto, al equivocarte se asoma desde el borde más cercano (arriba, abajo o un costado) con la cara del estado que corresponde. Un toque lo abre; deslizar lo esconde |
| M3 | **Caminante de la barra** | Camina sobre la barra de progreso conforme avanzas. Con 5 aciertos seguidos hace malabares con letras del idioma (ä, ß, Я, 汉…) |
| M4 | **Mirón del teclado** | En modo Escribir se asoma por encima del teclado y mira lo que escribes. En modo examen sostiene un letrero de "silencio" |
| M5 | **Trompetilla** | Con el micrófono activo, acerca una trompetilla al botón de hablar. En "no te oigo", da golpecitos al micrófono |
| M6 | **Confeti** | Al celebrar, el globo suelta confeti y el asistente gira. En Android, vibración corta |

### 17.2 PC

| # | Animación | Descripción |
|---|---|---|
| P1 | **Sentado en la tarjeta** | Se sienta en el borde superior de la tarjeta de la pregunta, con las piernas colgando, y mira las opciones sin taparlas |
| P2 | **Mirada que sigue el cursor** | Sus ojos siguen el puntero. La primera vez que pasas por un menú, lo señala con un tip |
| P3 | **Entrada lateral** | Al estar confundido, entra caminando desde la barra lateral, tropieza suavemente, se rasca la cabeza y ofrece una pista |
| P4 | **Siesta en la barra lateral** | Dormido, se acurruca en una esquina con "zZz". Si te equivocas, salta asustado y muestra el estado |
| P5 | **Asentimiento** | Cuando usas las teclas 1 a 4 o Enter, asiente o levanta el pulgar |
| P6 | **Desfile de celebración** | Cruza la barra superior con un banderín del color y el símbolo del idioma (Aa, ß, Я, 汉). Se usan banderines, no banderas nacionales |

### 17.3 Reglas compartidas

- Tamaño máximo limitado; nunca tapa contenido.
- Siempre se puede descartar con un toque o un clic.
- Con "reducir movimiento", poses fijas sin animación.

---

## 18. Voces y audio

### 18.1 Objetivo

Que cada idioma suene con **voz nativa y coherente**, y que la app **pese poco** en el celular.

### 18.2 Estrategia: audio pregrabado

- Todo el contenido fijo (escenas, frases clave, vocabulario, mini diálogos) se **genera una vez en la PC** con motores de voz libres y se guarda como audio.
- La app solo reproduce archivos. La **voz del sistema** queda solo para texto libre, como las tarjetas creadas a mano.

### 18.3 Motores y voces candidatas

| Idioma | Opción |
|---|---|
| Inglés | Piper (en_US y en_GB, muchas voces) |
| Alemán | Piper (de_DE: *thorsten*, *kerstin*, *eva_k*, entre otras) |
| Ruso | Piper (ru_RU: *denis*, *dmitri*, *irina*, *ruslan*) |
| Chino | Kokoro (licencia Apache 2.0, incluye chino mandarín). Piper solo tiene una voz china (*huayan*) |
| Español (asistente) | Piper (es_MX, es_AR, es_ES) |

**Licencia por voz:** el motor Piper es MIT, pero cada voz tiene su propia licencia y algunas son **solo para uso personal no comercial**. Antes de publicar audio, se revisa la ficha de cada voz.

**Candidatas a revisar primero:** Thorsten (alemán), Dmitri y Denis (ruso). Su licencia está **por verificar** en la ficha de cada voz antes de usarlas.

### 18.4 Peso

- La app base se instala **sin audio**.
- El audio de cada unidad se descarga **al entrar en ella** y queda guardado para usarse sin internet. Estimación: 1 a 2 MB por unidad (MP3 de voz a unos 32 kbps).
- Opción "Descargar unidad para estudiar sin internet" y opción para borrar descargas.

### 18.5 Voces de personajes

- Cada personaje tiene una voz fija por idioma, la misma en todas las escenas.
- **Las voces no están en la Tienda** (en la v2 eran paquetes alternativos). El asistente usa la voz elegida al inicio (15.2); su tono cambia con el estado, con la misma voz a otra velocidad y entonación.

### 18.6 Voz propia (opcional)

Grabar la voz del asistente con la voz de la persona, o entrenar un modelo de voz con sus grabaciones. **Solo con voz propia o con consentimiento explícito; nunca clonar voces de terceros.**

**Common Voice:** sus términos prohíben crear sistemas de clonación de voz (ver [`piloto-voz-resultados.md`](piloto-voz-resultados.md), sección 3.7). Además, el proyecto decide **no usar nunca** sus clips para ninguna voz sintética: solo sirven para medir el reconocimiento.

### 18.7 Control de calidad

- Escuchar una muestra de cada unidad antes de publicarla. Un hablante nativo la revisa antes de publicar el idioma (sección 8.3; en la v2 era solo lo ideal).
- Lista de pronunciaciones especiales: nombres propios y siglas (por ejemplo, HVAC).

### 18.8 Reconocimiento de voz

Resumen del piloto. El detalle y los requisitos completos están en [`piloto-voz-resultados.md`](piloto-voz-resultados.md), sección 8.

- **Motor:** vosk-browser `0.0.8`, con la versión fijada y aislado detrás de `src/lib/speech/`. Riesgo de mantenimiento: no publica una versión desde el 25 dic 2022 (sección 2 del informe).
- **Modo limitado:** la gramática lleva solo las frases de la pregunta y `[unk]`. **Sin palabras trampa** ([`piloto-voz-trampas.md`](piloto-voz-trampas.md), sección 6).
- **Un modelo por idioma, bajo pedido** (39 a 44 MB), servido desde la propia GitHub Pages. Los modelos no van en git: el workflow los descarga, verifica su SHA-256 e incluye su licencia.
- La app guarda el worklet y los scripts para usarse sin conexión. La prueba de modo avión se repite en la app instalada.
- **Pendiente de medir en la app:** la primera descarga en el celular, el modo avión, el modo limitado en ruso y chino, más dispositivos y más regiones (13.6).

---

## 19. Guarida

- Un cuarto sencillo desde el inicio.
- Se decora en una cuadrícula: se arrastra en la PC y se toca en el celular.
- **79 piezas en 9 tipos:** paredes, tapices, pisos, ventanas, mesas con PC, asientos y puf, camas, repisas y decoración.
- Las piezas se ganan con Verts (sección 14) y forman parte de las 439 de la Tienda. Se construye en la Etapa 7, con la Tienda (sección 10).

---

## 20. Respaldo: exportar e importar

- Aviso de que es una **opción extra**: los datos viven en el dispositivo.
- Mostrar la fecha de la **última exportación**.
- Aviso si se importa un **archivo viejo**.
- Los Verts se importan como libro de movimientos, sin duplicar (sección 14.1).

---

## Anexo A · Ejemplo de unidad completa

**Alemán · A1.1 · Unidad 1: Presentarse (*Sich vorstellen*)**

### A.1 Objetivo "Puedo…"

- Saludar y despedirme de forma formal e informal.
- Decir mi nombre, de dónde soy, dónde vivo y mi profesión.
- Preguntarle lo mismo a otra persona, de *Sie* y de *du*.
- Pedir que me repitan o que hablen más despacio.

### A.2 Frases clave

| Función | Alemán | Español | Registro |
|---|---|---|---|
| Saludar | Guten Morgen! / Guten Tag! / Guten Abend! | ¡Buenos días! / ¡Buen día! / ¡Buenas noches! | Formal o neutral |
| Saludar | Hallo! / Hi! | ¡Hola! | Neutral / informal |
| Presentarse | Ich heiße … / Ich bin … / Mein Name ist … | Me llamo… / Soy… / Mi nombre es… | Todos |
| Preguntar el nombre | Wie heißen Sie? / Wie heißt du? | ¿Cómo se llama? / ¿Cómo te llamas? | Formal / informal |
| Origen | Woher kommen Sie? / Woher kommst du? | ¿De dónde es usted? / ¿De dónde eres? | Formal / informal |
| Origen | Ich komme aus Mexiko. | Soy de México. | Todos |
| Residencia | Wo wohnen Sie? / Wo wohnst du? | ¿Dónde vive? / ¿Dónde vives? | Formal / informal |
| Residencia | Ich wohne in Mexiko-Stadt. | Vivo en la Ciudad de México. | Todos |
| Profesión | Was sind Sie von Beruf? / Was bist du von Beruf? | ¿A qué se dedica? / ¿A qué te dedicas? | Formal / informal |
| Profesión | Ich bin Bauingenieur. / Ich bin Bauingenieurin. | Soy ingeniero civil. / Soy ingeniera civil. | Todos |
| Idiomas | Welche Sprachen sprechen Sie? | ¿Qué idiomas habla? | Formal |
| Idiomas | Ich spreche Spanisch und ein bisschen Englisch. | Hablo español y un poco de inglés. | Todos |
| Cortesía | Freut mich. / Danke. / Bitte. / Entschuldigung. | Mucho gusto. / Gracias. / Por favor (o de nada). / Disculpe. | Todos |
| Aclaración | Wie bitte? | ¿Perdón? ¿Cómo dijo? | Todos |
| Aclaración | Können Sie das bitte wiederholen? | ¿Puede repetirlo, por favor? | Formal |
| Aclaración | Langsamer, bitte. / Ich verstehe nicht. | Más despacio, por favor. / No entiendo. | Todos |
| Despedirse | Auf Wiedersehen! / Tschüss! / Bis später! / Bis morgen! | ¡Adiós! (formal) / ¡Adiós! / ¡Hasta luego! / ¡Hasta mañana! | Formal / informal |

### A.3 Una idea, tres registros

| Idea | Formal | Neutral | Informal |
|---|---|---|---|
| Saludar | Guten Tag! | Hallo! | Hi! |
| Despedirse | Auf Wiedersehen! | Tschüss! | Bis dann! |
| Preguntar cómo está | Wie geht es Ihnen? | Wie geht's? | Alles gut? |
| Agradecer | Vielen Dank! | Danke! | Danke dir! |
| Preguntar el nombre | Wie ist Ihr Name? | Wie heißen Sie? | Wie heißt du? |

### A.4 Vocabulario y colocaciones

| Palabra | Ejemplo |
|---|---|
| heißen (llamarse) | Ich heiße Carlos. |
| kommen aus + país (venir de) | Ich komme aus Mexiko. |
| wohnen in + ciudad (vivir en) | Sie wohnt in Berlin. |
| von Beruf sein (ser de profesión) | Was bist du von Beruf? |
| Deutsch / Spanisch / Englisch sprechen | Ich spreche ein bisschen Deutsch. |
| der Beruf, die Berufe (la profesión) | Mein Beruf ist interessant. |
| das Land, die Länder (el país) | Mexiko ist ein großes Land. |
| die Stadt, die Städte (la ciudad) | Berlin ist eine Stadt. |
| die Sprache, die Sprachen (el idioma) | Deutsch ist eine schöne Sprache. |
| neu (nuevo) | Ich bin neu hier. |

### A.5 Gramática

**Punto 1 · Verbo *sein* (ser/estar)**

| Persona | Forma |
|---|---|
| ich | bin |
| du | bist |
| er / sie / es | ist |
| wir | sind |
| ihr | seid |
| sie / Sie | sind |

Comparación: en español "ser" y "estar" son dos verbos; en alemán *sein* cubre los dos usos en este nivel.

Ejemplos: Ich bin Carlos. · Du bist neu hier. · Er ist Ingenieur. · Sie ist Ärztin. · Wir sind aus Mexiko. · Ihr seid im Kurs. · Sind Sie Frau Becker? · Bist du Student? — Nein, ich bin kein Student.

**Punto 2 · Presente de verbos regulares (*kommen*, *wohnen*) y *heißen***

| Persona | kommen | wohnen | heißen |
|---|---|---|---|
| ich | komme | wohne | heiße |
| du | kommst | wohnst | heißt |
| er / sie / es | kommt | wohnt | heißt |
| wir | kommen | wohnen | heißen |
| ihr | kommt | wohnt | heißt |
| sie / Sie | kommen | wohnen | heißen |

Comparación: como en español, la terminación cambia según la persona (vivo, vives, vive). Ojo: con *heißen*, la forma de *du* es *heißt*, no *heißst*.

Ejemplos: Ich komme aus Mexiko. · Woher kommst du? · Sie kommt aus Peru. · Wir wohnen in Berlin. · Wohnt ihr in München? · Ich wohne nicht in Berlin. · Wo wohnen Sie? · Er heißt Jonas.

**Punto 3 · Preguntas y posición del verbo**

- Con palabra interrogativa (*W-Fragen*), el verbo va en **segunda posición**: *Woher kommst du?*
- Sin palabra interrogativa (sí o no), el verbo va **primero**: *Kommst du aus Mexiko?*

Comparación: en español el orden es más libre ("¿De dónde tú vienes?" se entiende en algunas regiones); en alemán el lugar del verbo es fijo.

Ejemplos: Wie heißt du? · Woher kommen Sie? · Wo wohnst du? · Was bist du von Beruf? · Welche Sprachen sprichst du? · Kommst du aus Mexiko? — Ja. · Wohnen Sie in Berlin? — Nein, in Hamburg. · Bist du neu hier? — Ja, ich bin neu.

**Errores típicos de hispanohablantes**

| Error | Correcto | Por qué |
|---|---|---|
| Ich heißt Carlos. | Ich heiße Carlos. | Con *ich*, terminación -e |
| Ich komme in Mexiko. | Ich komme aus Mexiko. | El origen va con *aus* |
| Ich bin ein Ingenieur. | Ich bin Ingenieur. | La profesión va sin artículo |
| Woher du kommst? | Woher kommst du? | El verbo va en segunda posición |
| Ich habe 30 Jahre. | Ich bin 30 (Jahre alt). | La edad va con *sein*, no con "tener" |

### A.6 Mini diálogos

**Formal**
— Guten Tag! Ich heiße Anna Müller. Wie heißen Sie?
— Guten Tag, Frau Müller. Mein Name ist Carlos Ruiz.
— Freut mich, Herr Ruiz. Woher kommen Sie?
— Ich komme aus Mexiko.

**Informal**
— Hi, ich bin Lena. Und du?
— Ich bin Carlos.
— Woher kommst du, Carlos?
— Aus Mexiko. Und du?
— Aus Hamburg.

**Trabajo**
— Was sind Sie von Beruf?
— Ich bin Bauingenieurin. Und Sie?
— Ich bin Architekt.
— Interessant!

### A.7 Pronunciación

| Sonido | Ejemplos | Nota |
|---|---|---|
| ß = "ss" | heißen | Siempre suena como una s fuerte |
| ei = "ai" | mein, heißen | Se escribe *ei*, se pronuncia *ai* |
| ie = "i" larga | Sie, wie | Se escribe *ie*, se pronuncia una *i* alargada |
| w = "v" | wohnen, wie, woher | Labio inferior contra los dientes, como la *v* del inglés |
| eu = "oi" | Deutsch, freut | Se escribe *eu*, se pronuncia *oi* |
| ch suave | ich, sprechen | Sonido suave, como soplar con la lengua cerca del paladar, sin tocarlo |

Pares mínimos: **Wien / Wein** (Viena / vino), **Lied / Leid** (canción / pena).

### A.8 Cultura

- *Sie* se usa con desconocidos, en el trabajo y con personas mayores; *du*, con amigos, familia y compañeros jóvenes.
- En situaciones formales se dice *Herr* o *Frau* + **apellido**, nunca + nombre.
- Es común dar la mano al saludar en contextos formales.

### A.9 Práctica

- **Escritura guiada:** (1) escribe 3 frases sobre ti: nombre, origen y profesión; (2) llena un formulario (*Name, Land, Wohnort, Beruf*); (3) responde este mensaje: *"Hi! Ich bin Lena. Und du?"*.
- **Repetir en voz alta (shadowing):** Ich heiße … · Ich komme aus Mexiko. · Ich wohne in Mexiko-Stadt. · Was sind Sie von Beruf? · Können Sie das bitte wiederholen?
- **Escucha:** un audio de 4 personas que se presentan; identificar de dónde es cada una.

### A.10 Cierre

Mini prueba de 8 preguntas y autoevaluación con las frases "Puedo…" del inicio.

---

## Anexo B · Profesiones (lista para la pregunta "¿Para qué quieres aprender?")

> **Es una referencia.** La lista sirve para todos los países hispanohablantes, aunque parte de una clasificación mexicana; los nombres se ajustan por variante (ver «Otros países», al final). **Los números no cambian:** el perfil los guarda (`src/lib/studyRoutes.ts`).

Basada en la clasificación de carreras del Observatorio Laboral (STPS) y del INEGI. Las carreras con más personas ocupadas en México, según el Observatorio Laboral (segundo trimestre de 2026), son **Administración y gestión de empresas, Derecho y Contabilidad y fiscalización**. Las demás se agrupan por área; el orden exacto por número de ocupados se toma del Observatorio Laboral al construir.

| Área | Profesiones |
|---|---|
| Administración y negocios | 1. Administración de empresas · 2. Contaduría · 3. Finanzas, banca y seguros · 4. Mercadotecnia y publicidad · 5. Negocios y comercio internacional · 6. Recursos humanos · 7. Logística y cadena de suministro · 8. Turismo y hotelería |
| Derecho y ciencias sociales | 9. Derecho · 10. Psicología · 11. Ciencias de la comunicación y periodismo · 12. Economía · 13. Ciencias políticas y relaciones internacionales · 14. Trabajo social y sociología · 15. Criminología y criminalística |
| Educación | 16. Docencia (preescolar, primaria, secundaria) · 17. Pedagogía y ciencias de la educación · 18. Enseñanza de idiomas |
| Salud | 19. Medicina · 20. Enfermería · 21. Odontología · 22. Nutrición · 23. Fisioterapia y rehabilitación · 24. Farmacia y químico farmacéutico · 25. Medicina veterinaria y zootecnia |
| Ingeniería, manufactura y construcción | 26. Ingeniería civil y construcción · 27. Arquitectura · 28. Ingeniería industrial · 29. Ingeniería mecánica · 30. Ingeniería eléctrica · 31. Ingeniería electrónica y mecatrónica · 32. Ingeniería química · 33. Minería y metalurgia · 34. Ingeniería automotriz y aeronáutica · 35. Ingeniería ambiental · 36. Ingeniería en energía y petróleo · 37. Industria alimentaria |
| Tecnologías de la información | 38. Ingeniería en sistemas y computación · 39. Tecnologías de la información y desarrollo de software · 40. Matemáticas, actuaría y ciencia de datos |
| Artes y humanidades | 41. Diseño gráfico · 42. Diseño industrial, de interiores y de modas · 43. Artes (música, artes plásticas, artes escénicas) · 44. Literatura, historia y filosofía · 45. Traducción e interpretación |
| Ciencias naturales y agro | 46. Biología · 47. Química · 48. Física · 49. Agronomía |
| Servicios | 50. Gastronomía |

**Otros propósitos (no profesionales):** Viajes · Estudios · Mudarme a otro país · Cultura y entretenimiento · Pasatiempo · Conocer gente · Otro.

**Otros países:** la lista se reutiliza ajustando nombres de carreras por variante (sección 13); por ejemplo, *Contaduría* (MX) / *Contador Público* (AR, CO) / *Contabilidad* (ES).

---

## Anexo C · Escenas de ruta en inglés

Aprobadas, con historia continua. Escritas (✅): `en-b1-01`, `en-b1-02`, `en-b2-01` y `en-b2-02`.

### B1

| U | Gramática | Ingeniería | Estudios |
|---|---|---|---|
| 2 | Presente perfecto | Primer día: el residente te pregunta qué has hecho ✅ `en-b1-02` | Entrevista de admisión ✅ `en-b1-01` |
| 4 | Pasado continuo | Reporte de incidente sin heridos | Le explicas a tu asesor qué investigabas cuando cambió tu tema |
| 6 | Condicional 1 | Negocias con un proveedor | Pides una prórroga |
| 8 | Condicional 2 | Junta de diseño | Seminario |
| 10 | Pasiva básica | Visita del inspector | Describes tu metodología |
| 12 | Relativas | Explicas planos a un cliente | Presentas un artículo |

### B2

| U | Gramática | Ingeniería | Estudios |
|---|---|---|---|
| 2 | Condicional 3 y mixtos | Junta de obra con Laura Chen ✅ `en-b2-01` | Preguntas del comité de tesis ✅ `en-b2-02` |
| 4 | Pasiva avanzada | Informe de grietas | Resumes un *abstract* |
| 6 | Estilo indirecto | Le reportas a tu jefe lo que dijo el cliente | Resumes lo que dijo el revisor |
| 8 | Causativo | Mandar probar la losa | Certificar documentos |
| 10 | *Hedging* | Presentas riesgos sin prometer de más | Discutes resultados en un congreso |
| 12 | *Phrasal verbs* | Llamada informal con el capataz | *Networking* en un congreso |

- A2: unidad "Mi trabajo / mis estudios", ~40 palabras por ruta.
- Estudios: más lectura; *abstracts* propios en B1–B2, reales de acceso abierto en C1.

---

## Cambios de la v2 a la v3

Fuentes: **Pendientes** = `pendientes-diseno.md` (8 dic 2026, ya integrado). **Piloto** = [`piloto-voz-resultados.md`](piloto-voz-resultados.md). **Trampas** = [`piloto-voz-trampas.md`](piloto-voz-trampas.md). **Etapa 1** = [`etapa-1-perfil-y-planificador.md`](etapa-1-perfil-y-planificador.md) y lo construido en ella. **Decisión 12 dic** = contradicciones resueltas por el usuario al preparar la v3.

| Sección | Qué cambió | De dónde salió |
|---|---|---|
| Encabezado | Versión 3 | Esta revisión |
| Glosario | Nuevos: Ruta, Verts, Guarida y Modo limitado | Pendientes, Piloto |
| 0 | Principio 1: excepción del nivel C (enlaces externos con respaldo sin conexión) | Decisión 12 dic |
| 0 | Principios nuevos 6 (cualquier país), 7 (la voz no sale del dispositivo, como meta) y 8 (honestidad en la voz) | Piloto (secciones 7 y 8), Decisión 12 dic |
| 5.1 | «Nivel 3 y 4» pasan a «modo Hablar y Escribir». En Habla se guarda lo que se entendió mal, no lo que no se entendió. Tarjetas: desde la 3.ª «Otra vez». Errores de `habla` aparte; `[unk]` = «No te oigo» y no se guarda | Glosario, Etapa 1, Piloto (requisito 6) |
| 7 | Kit de inglés: glosario técnico por ruta, no solo de ingeniería | Decisión 12 dic |
| 8.2 | Escenas con `order`, `unit` y `route`; pendientes de `accept` y de los términos que el reconocimiento no conoce | Etapa 1, Pendientes, Piloto (3.5) |
| 8.3 | Revisión nativa obligatoria en todos los idiomas (antes: ideal, solo en ruso y chino) | Spec v3 |
| 8.4 | Nueva: método para crear escenas, con orden de producción | Spec v3, Decisión 12 dic |
| 9 | Pendiente 4 marcado como resuelto; nuevos del 5 al 13 (12: app descargable; 13: variantes por forma gramatical) | Spec v3, Trampas, Pendientes, Decisión 12 dic |
| 10 | Etapas 0 y 1 terminadas; fila «Voz sin internet»; Etapa 7 con Verts y Guarida; Etapa 8 sin paquetes de voz; escenas por tandas y nivel C en paralelo; nota de *code splitting*; fila «Futuro: app descargable (Capacitor o Tauri)» | Pendientes, Piloto, Decisión 12 dic |
| 11.1 | `{nombre}` ya está hecho | Etapa 1 |
| 11.4 | La pista profesional pasa a ser el modelo de 14 rutas (1 principal y 1 secundaria opcional); se quita la prioridad por «ocupados en México» | Pendientes, Etapa 1, Decisión 12 dic |
| 12.1 | Aplica de A1 a B2 | Decisión 12 dic |
| 12.2 | Fila 4: una palabra o expresión por entrada. Fila 7: 1 escena de ruta cada 2 unidades (antes, 1 por unidad) | Pendientes |
| 12.6 | Nueva: nivel C | Pendientes, Decisión 12 dic |
| 13.6 | Nueva: validar el reconocimiento con acentos de varias regiones | Piloto (requisito 10), Trampas (5.1) |
| 14.1 | «Monedas» pasan a ser Verts con sus cantidades; rachas y unidad terminada como bonos; libro de movimientos; ritmo de 439 piezas (incluye la Guarida); gratis siempre | Pendientes, Decisión 12 dic |
| 14.2 | Sale «Voces»; entra «Guarida» | Pendientes, Decisión 12 dic |
| 15.1 | Musculatura en 5 niveles (antes, deslizador de 0 a 100); opciones libres al inicio | Pendientes, Decisión 12 dic |
| 15.2 | Asistente: humano o criatura, *chibi*, ropa completa, 1 voz de 4 con tono por estado (antes, «diseño propio») | Pendientes, Decisión 12 dic |
| 15.3 | Opción A elegida, por confirmar en un piloto de arte | Decisión 12 dic |
| 16.3 | «Animando» propone una sesión de 10 minutos (el día mínimo ya no existe) | Etapa 1, Decisión 12 dic |
| 18.3 | Candidatas Thorsten, Dmitri y Denis, con licencia por verificar | Spec v3, Decisión 12 dic |
| 18.5 | Sin voces en la Tienda | Pendientes |
| 18.6 | Common Voice: sus términos y la decisión del proyecto, por separado | Piloto (3.7), Decisión 12 dic |
| 18.7 | Revisión nativa antes de publicar (antes, «idealmente») | Spec v3 (8.3) |
| 18.8 | Nueva: reconocimiento de voz | Piloto, Trampas |
| 19 | Nueva: Guarida | Pendientes, Decisión 12 dic |
| 20 | Nueva: Respaldo | Pendientes |
| Anexo B | Nota: es una referencia y los números no cambian | Decisión 12 dic |
| Anexo C | Nuevo: escenas de ruta en inglés, con 4 escritas | Pendientes, Decisión 12 dic |
