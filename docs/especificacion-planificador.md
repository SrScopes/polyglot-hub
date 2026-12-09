# Especificación: Planificador, exámenes de práctica y ruta de contenido

Proyecto: **Polyglot Hub** · Documento de diseño para construir por etapas con Claude Code.
Ubicación sugerida en el repositorio: `docs/especificacion-planificador.md`.
**Versión 2:** agrega perfil del usuario, estructura de niveles y unidades, localización por país, personajes, tienda, asistente animado y voces (secciones 11 a 18 y anexos).

### Glosario de la app (usar siempre estos nombres)

| Término | Qué es | Ejemplo |
|---|---|---|
| **Nivel** | Nivel del MCER | A1, B2 |
| **Subnivel** | Mitad de un nivel | A1.1, A1.2 |
| **Unidad** | Un tema dentro de un subnivel | "Presentarse" |
| **Escena** | Conversación ramificada | *Erster Tag im Deutschkurs* |
| **Modo** | Forma de practicar una escena (antes llamado "nivel 1–4") | Leer, Escuchar, Hablar, Escribir |

La palabra "nivel" ya no se usa para los modos de una escena.

---

## 0. Principios que no cambian

1. **Sin APIs de IA ni servicios de pago.** Todo el contenido es estático y la app funciona sin conexión.
2. **Datos locales.** El progreso de cada persona vive en su navegador. Cualquiera puede abrir la app publicada y usarla con sus propios datos; no hay cuentas.
3. **Honestidad.** La app informa con números (horas de referencia, avance real) y nunca promete resultados.
4. **Los exámenes son de práctica.** No tienen valor curricular ni de certificación (ver sección 3).
5. **Los cuatro idiomas son de primera clase.** Inglés, alemán, ruso y chino mandarín se pueden activar desde el inicio. Ningún idioma queda "para después" por diseño.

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
| Escritura (nivel 4 y tarjetas) | Lo que se escribió y la forma correcta |
| Habla (nivel 3) | Frases que el reconocimiento no entendió |
| Tarjetas | Tarjetas calificadas "Otra vez" varias veces |
| Exámenes | Preguntas falladas, por habilidad |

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
| Inglés | Glosario técnico de ingeniería (base del Technical Reader) |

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

- **Escenas:** formato JSON actual en `docs/escenas/` (sin cambios).
- **Banco de preguntas de examen:** formato nuevo, por definir en el plan de esa etapa. Cada pregunta indica idioma, nivel MCER, habilidad, enunciado, opciones, respuesta, explicación ampliada y, si aplica, texto para audio.
- **Retroalimentación ampliada:** incluida en escenas y preguntas (sección 5.2).

### 8.3 Revisión

- Todo el contenido se revisa tres veces antes de agregarlo.
- En ruso y chino, lo ideal es una revisión adicional de un hablante nativo cuando sea posible.

---

## 9. Decisiones pendientes

Se definen en el plan de la etapa correspondiente:

1. **Umbral de estancamiento:** cuánta diferencia entre exámenes cuenta como "no mejoró" (por ejemplo, menos de 5 puntos en una escala de 100).
2. **Método para estimar horas ya acumuladas** a partir del nivel del examen de ubicación. Debe mostrarse siempre como estimación.
3. **Formato exacto del banco de preguntas.**
4. **Qué pasa con el plan actual** (fases fijas) al migrar al Planificador: se convierte en el plan sugerido aplicado, sin perder datos.

---

## 10. Orden de construcción

| Etapa | Qué se construye |
|---|---|
| 0 | Publicar en GitHub Pages (repositorio público), con `CLAUDE.md` genérico y datos personales en `CLAUDE.local.md` |
| 1 | Planificador base y perfil: configuración inicial completa (sección 1), perfil y forma de trato (sección 11), glosario de nombres (modos en lugar de "niveles" de escena), migración del plan actual y **guardado detallado de errores desde ya** |
| 2 | Días sin estudiar (tope +30 min), revisión de realismo y vista Gantt |
| 3 | Exámenes de práctica: aviso obligatorio, ubicación, seguimiento cada 2 meses y calificación por habilidad |
| 4 | Banco de errores y repaso de refuerzo |
| 5 | Kits de arranque (cirílico, pinyin y tonos, der/die/das, glosario técnico) |
| 6 | Personajes: creador de avatar (primeras 10 opciones por categoría) y asistente con estados y animaciones básicas |
| 7 | Tienda, monedas y recompensas |
| 8 | Audio pregrabado por unidad, descarga bajo demanda y paquetes de voz |
| 9 | Localización por país (variantes del español) |
| En paralelo | Contenido por etapas (secciones 8 y 12), escrito fuera de Claude Code y agregado como archivos; arte de personajes hasta llegar a 50 opciones por categoría |

Cada etapa: primero el plan, luego pruebas, capturas a 375 y 1280 px, commit y pasos para probar en PC y celular.

---

## 11. Perfil del usuario

Todo es opcional, se guarda solo en el dispositivo y se puede cambiar en Ajustes.

### 11.1 Nombre

- Cómo quiere que lo llame el asistente.
- **Las escenas usan un marcador `{nombre}`** en lugar del nombre fijo que tienen hoy. Si no hay nombre, se usa "Alex", que funciona en los cuatro idiomas.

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
| **Trabajo** (elige profesión, Anexo B) | Pista profesional por nivel: glosario de unos 100 términos, 3 escenas y frases técnicas |
| Estudios (maestría, intercambio, examen) | Escenas académicas y lectura técnica |
| Viajes | Escenas de aeropuerto, hotel, transporte, restaurante y emergencias |
| Mudarme a otro país | Trámites, vivienda, banco, salud |
| Cultura y entretenimiento | Series, música, videojuegos, redes |
| Pasatiempo / conocer gente | Conversación social |
| Otro | Campo libre |

**Prioridad de creación de pistas profesionales:** primero ingeniería civil y construcción, después las profesiones con más personas ocupadas en México (Anexo B).

---

## 12. Estructura de niveles y unidades

### 12.1 Organización

Cada nivel tiene **2 subniveles**; cada subnivel, **6 unidades y 1 repaso**. Total por nivel: 12 unidades y 2 repasos.

### 12.2 Contenido de cada unidad (plantilla)

| # | Sección | Contenido mínimo |
|---|---|---|
| 1 | **Objetivo "Puedo…"** | 3 a 5 frases de lo que podrás hacer al terminar |
| 2 | **Frases clave** | 20 a 30, agrupadas por función (saludar, preguntar, responder, pedir aclaración…). Cada una con traducción, registro (formal / neutral / informal), cuándo usarla y audio |
| 3 | **Una idea, tres registros** | 5 ideas dichas de forma formal, neutral e informal |
| 4 | **Vocabulario temático** | Con género y plural cuando aplique, una frase de ejemplo por palabra y **colocaciones** (palabras que suelen ir juntas) |
| 5 | **Gramática** | 2 o 3 puntos. Cada uno: explicación breve, comparación con el español, tabla, **8 ejemplos** (afirmativos, negativos y preguntas) y errores típicos de hispanohablantes |
| 6 | **Mini diálogos modelo** | 3 diálogos cortos (4 a 6 líneas): formal, informal y de trabajo |
| 7 | **Escenas** | 2 escenas con sus 4 modos, más 1 de la pista profesional si aplica |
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

---

## 14. Tienda y recompensas

### 14.1 Cómo se gana

- **Monedas que solo se ganan aprendiendo:** unidad terminada, repaso de subnivel, rachas de 7, 30 y 100 días y mejora en un examen de seguimiento.
- **Sin dinero real, sin anuncios y sin compras.**
- Algunos artículos son **exclusivos por logro** y no se compran (por ejemplo, terminar un nivel completo).

### 14.2 Secciones de la Tienda

Fondos · Tipografías · Voces · Atuendos y accesorios (de tu personaje y del asistente).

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

- **Musculatura:** deslizador de 0 a 100, independiente de la complexión.
- **Combinaciones libres:** "ingeniero ogro" = cuerpo de ogro + ropa de obra; "médica elfa" = cuerpo de elfa + bata.
- **Al inicio:** 5 opciones libres por categoría. Las demás se ven con candado y su requisito ("Se desbloquea al terminar A1.1").

### 15.2 Asistente

- Nombre elegido por la persona.
- Diseño propio y atuendos desbloqueables.

### 15.3 Arte (decisión pendiente)

| Opción | Ventajas | Límites |
|---|---|---|
| **A. Estilo vectorial propio por capas** | Coherente con la interfaz, ligero, sin obligaciones de licencia | Hay que dibujarlo; crecer de 10 a 50 opciones por categoría por fases |
| **B. Banco libre LPC** (pixel art) | Ya tiene tipos de cuerpo (incluido musculoso), cabezas (humano, orco, lobo…), orejas élficas y cientos de prendas | Estilo pixel art; licencias CC-BY-SA, GPL u OGA-BY según la pieza: **atribución obligatoria** y, en algunas, compartir las modificaciones con la misma licencia |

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
| Animando | 8 p. m. sin haber estudiado | Propone el día mínimo, sin culpa |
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

### 18.4 Peso

- La app base se instala **sin audio**.
- El audio de cada unidad se descarga **al entrar en ella** y queda guardado para usarse sin internet. Estimación: 1 a 2 MB por unidad (MP3 de voz a unos 32 kbps).
- Opción "Descargar unidad para estudiar sin internet" y opción para borrar descargas.

### 18.5 Voces de personajes

- Cada personaje tiene una voz fija por idioma, la misma en todas las escenas.
- Las **voces de la Tienda** son paquetes de audio alternativos: solo se descarga el que se elige.

### 18.6 Voz propia (opcional)

Grabar la voz del asistente con la voz de la persona, o entrenar un modelo de voz con sus grabaciones. **Solo con voz propia o con consentimiento explícito; nunca clonar voces de terceros.**

### 18.7 Control de calidad

- Escuchar una muestra de cada unidad antes de publicarla (idealmente un hablante nativo).
- Lista de pronunciaciones especiales: nombres propios y siglas (por ejemplo, HVAC).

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
