# Piloto de voz · Palabras trampa

> Experimento posterior al informe del Paso 5 ([`piloto-voz-resultados.md`](piloto-voz-resultados.md), secciones 4 y 7).
> Sus resultados van aparte de los del Paso 4.
>
> Este informe no incluye grabaciones ni transcripciones de la voz del usuario: solo conteos y porcentajes.

## 1. La idea

En modo limitado, Vosk solo puede «oír» palabras de la gramática, y una mala pronunciación cae en la palabra correcta más
parecida (sección 4 del informe). Una **palabra trampa** es una palabra real cuya pronunciación normal coincide con un
error típico de hispanohablantes: «berry» por «very». Si está en la gramática, el motor tiene dónde caer cuando se
pronuncia mal.

Meta, en modo limitado: grupo C (correctas mal pronunciadas) aceptado **20 % o menos**, sin perder el grupo A (**85 % o
más**) ni el B (**10 % o menos**). Voces nativas: falsas alarmas **10 % o menos** por contraste.

## 2. Lista v1

- Archivo: `tools/piloto-voz/src/trampas-lista.ts`, congelado en el commit `19c58ca` **antes de medir**. No se ajustó
  mirando las grabaciones del grupo C.
- 39 contrastes: 21 en inglés y 18 en alemán. Cada uno dice su región o «general»; las regiones son aproximadas.
- Cada trampa se comprobó en el vocabulario del modelo (`node tools/piloto-voz/scripts/vocabulario.mjs`), que se lee
  de `graph/Gr.fst`: 152,147 palabras en inglés y 223,383 en alemán. Las que no existen se anotan como **no posibles**.
- Hay errores que **no pueden tener trampa**, porque la pronunciación equivocada no forma otra palabra (la «r», la
  aspiración, «bis-chen»…). Están en `NOT_POSSIBLE`, en el mismo archivo.
- Si después se quitan trampas por falsas alarmas, eso será una **lista v2**: se reporta en su propia tabla, sin
  reemplazar la v1, y se valida con grabaciones nuevas.

## 3. Cómo se mide

Medido el 12 dic 2026 en la PC, con el código del commit `f8907ba` (`node tools/piloto-voz/scripts/resumen-trampas.mjs`).

- **Trampas:** cada trampa entra en la gramática como una variante de la frase correcta con una palabra cambiada. Solo
  las frases correctas reciben trampas, y una trampa nunca es una palabra de otra frase de la pregunta. Con **todos
  los contrastes activos a la vez**, que es probablemente el peor caso: en la app, cada persona tendría menos.
- **Regla de la trampa** (decisión del usuario, solo en el banco): si lo entendido contiene una trampa, se pide repetir
  marcando la palabra, sin guardarlo como error. Se mide también la app **sin cambios** con la gramática con trampas.
- **Audios:** las grabaciones del usuario del Paso 4 (`pc/` y `celular/`, procesadas en la PC), cada una sin trampas y
  con ellas. Son las mismas frases: inglés A 9 · B 5 · C 5; alemán A 5 · B 3 · C 2.
- **Control:** los 25 clips nativos de inglés (Common Voice, sur de EE. UU.) en modo limitado: la frase del clip y
  `[unk]`, sin trampas y con ellas.
- **Grupo C:** cada frase dice qué contraste y qué **palabra** se pidieron (`contrast` en `phrases.ts`), según la
  instrucción con que se grabó.
- **Comprobaciones:** ninguna petición fuera de localhost, ninguna recarga y todas las respuestas finales llegaron. Los
  avisos del motor de «palabra que falta en el vocabulario» son 8 palabras de las escenas (ETABS, SAP2000, STAAD,
  Bauingenieurin) o de las frases nativas; **ninguna es una trampa**.

## 4. Resultados (lista v1)

**Resumen: la lista v1 no cumple las metas.**

- Sin la regla de la trampa, las trampas no cambian nada, porque `matchSpoken()` acepta por parecido.
- Con la regla, el grupo C baja a 57 %, lejos del 20 %, y el grupo A cae a 50–57 %, lejos del 85 %.
- Las falsas alarmas en voces nativas llegan a **16 %** (meta: 10 % o menos).

### 4.1 A, B y C (inglés y alemán juntos)

| Grabó | Variante | A (≥ 85 %) | B (≤ 10 %) | C, las 7 (≤ 20 %) | C con trampa posible | Repetir |
|---|---|---|---|---|---|---|
| PC | Sin trampas (como el Paso 4) | 100 % (14/14) ✅ | 0 % (0/8) ✅ | 100 % (7/7) ❌ | 100 % (4/4) ❌ | 3 % |
| PC | Con trampas · app sin cambios | 100 % (14/14) ✅ | 0 % (0/8) ✅ | 100 % (7/7) ❌ | 100 % (4/4) ❌ | 10 % |
| PC | Con trampas · regla de la trampa | 50 % (7/14) ❌ | 0 % (0/8) ✅ | 57 % (4/7) ❌ | 50 % (2/4) ❌ | 45 % |
| Celular | Sin trampas (como el Paso 4) | 100 % (14/14) ✅ | 0 % (0/8) ✅ | 100 % (7/7) ❌ | 100 % (4/4) ❌ | 10 % |
| Celular | Con trampas · app sin cambios | 100 % (14/14) ✅ | 0 % (0/8) ✅ | 100 % (7/7) ❌ | 100 % (4/4) ❌ | 14 % |
| Celular | Con trampas · regla de la trampa | 57 % (8/14) ❌ | 0 % (0/8) ✅ | 57 % (4/7) ❌ | 25 % (1/4) ❌ | 45 % |

Por idioma, con la regla: inglés A 44 % (PC) y 33 % (celular); alemán A 60 % (PC) y 100 % (celular).

### 4.2 Grupo C: qué se detectó

- **3 de las 7 frases no pueden tener trampa:** «just» → «yust» no está en el modelo, y los dos errores en alemán no
  forman palabra.
- De las 4 con trampa posible, **2 contrastes detectaron su error las dos veces** (grabado en la PC y en el celular):
  **v → b** («very») y **sh → ch** («shipped»). **th → t** («thank») y **er → o/a** («working») no lo detectaron
  ninguna vez.
- De los 6 rechazos del grupo C con la regla, **4 fueron por su propia trampa y 2 por una trampa de otra palabra**, es
  decir, por una falsa alarma. Contando solo la detección real, C quedaría en 71 % (10/14).

### 4.3 Falsas alarmas por contraste

Solo se cuentan los intentos cuya pregunta tenía una trampa de ese contraste. Los clips nativos son del sur de EE. UU.:
en los contrastes de vocal (\*), una falsa alarma puede venir del acento y no del motor.

| Contraste | Región | En tu A | En nativos (≤ 10 %) |
|---|---|---|---|
| en-ed (pierde -ed) | general | 67 % (4/6) | 20 % (2/10) ❌ |
| en-j-y (j ↔ y) | general | 40 % (4/10) | 50 % (1/2) ❌ |
| en-i-ii \* (i corta ↔ larga) | general | 38 % (3/8) | 20 % (1/5) ❌, puede ser del acento |
| en-z-s (z → s) | general | 100 % (2/2) | 0 % (0/1) |
| en-th-d (th → d) | general | 25 % (1/4) | 0 % (0/2) |
| de-ich (ch → sch / k) | general | 25 % (2/8) | sin clips nativos |
| en-e-i \* (e ↔ i) | Andes | 17 % (1/6) | 0 % (0/2) |
| en-s-final (pierde -s) | Caribe, costas, Chile, Río de la Plata, Andalucía | 13 % (1/8) | 8 % (1/12) ✅ |
| Los demás con intentos | — | 0 % | 0 % o sin clips con esa trampa |

- **Cuidado con «tu A»:** son tus respuestas bien dichas según tu criterio. Como hablas español, algunas
  «falsas alarmas» podrían ser errores reales, como la z del inglés dicha como s. Por eso el control limpio son las voces
  nativas.
- En los nativos, con todos los contrastes activos, 4 de 25 clips (16 %) tuvieron alguna falsa alarma, y la app con la
  regla aceptaría el 68 % en vez del 92 %.
- **Sin datos de detección:** todos los contrastes menos v → b, sh → ch, th → t y er → o/a.
- **Sin cobertura en las escenas actuales:** 12 de los 18 contrastes del alemán, porque hoy hay una sola escena
  (6 preguntas). En inglés, todos los contrastes aparecen al menos en una de las 25 preguntas.

### 4.4 Mezcla y latencia

- **Mezcla** (lo entendido no es una frase entera de la gramática): A pasa de 39 % a 43 % con trampas, B de 25 % a 44 % y
  C se queda en 36 %. En 7 de los 28 intentos del grupo A, la trampa apareció dentro de una mezcla: el motor junta la
  trampa con palabras de otras frases, como pasó con el grupo B en el Paso 4.
- **Latencia:** sin cambio (mediana 41 ms sin trampas y 42 ms con trampas en la PC), aunque la gramática crece una
  mediana de 8 variantes por pregunta en inglés (máximo 49) y de 16 en alemán.

### 4.5 Qué significa

- Las trampas **sí pueden detectar** algunos errores: v → b y sh → ch los detectaron todas las veces, en los dos
  micrófonos. Pero con todos los contrastes activos, **las falsas alarmas tumban el grupo A**.
- Una trampa solo sirve cuando el error forma otra palabra del modelo: 3 de las 7 frases C quedaron fuera por eso.
- Con 4 frases C posibles y 25 clips nativos, cada intento mueve los porcentajes entre 4 y 25 puntos. Las cifras
  sirven para elegir el siguiente paso, no para concluir.

### 4.6 Lista v2

Todavía no existe. Si se quitan contrastes por sus falsas alarmas, el criterio debe salir **solo** de las falsas alarmas
(grupo A y nativos), no de la detección del grupo C. La v2 tendrá su propia tabla y se validará con grabaciones nuevas.

## 5. Requisitos antes de usarlo en la app

1. **Validar con hablantes de varias regiones antes de publicar la voz**, no solo con la voz del usuario: México, Río de
   la Plata, Caribe, Andes, España y otras. También va en la sección 8 del informe del Paso 5.
2. **Región en el perfil.** Para activar solo los contrastes de cada persona, `profile` necesita un dato **opcional** de
   región (`null` si no se responde). Es un cambio de esquema: sube `SCHEMA_VERSION` y lleva un paso en `migrate()` con
   su prueba de datos viejos escritos tal cual.
3. Activar contrastes por **errores repetidos**, además de por región, necesita una regla que defina «repetido». Queda
   por decidir.

## 6. Decisión

**Se pausa el experimento (decisión del usuario, 12 dic 2026). No hay lista v2 por ahora.** Motivos:

- **Detecta poco.** Solo 2 de los 4 contrastes con trampa posible detectaron su error (v → b y sh → ch); th → t y
  er → o/a no lo detectaron nunca.
- **No cubre muchos errores.** 3 de los 7 errores del grupo C no pueden tener trampa: no forman otra palabra del modelo.
- **Rechaza respuestas bien dichas.** Con la regla de la trampa, el grupo A cae a 50–57 % (meta: 85 % o más).
- **Faltan datos.** Cada contraste tiene entre 1 y 12 intentos: es muy poco para decidir qué quitar en una lista v2.

**Cuándo se retoma:** cuando haya más escenas en alemán (hoy 12 de sus 18 contrastes no aparecen en ninguna pregunta)
y voces de hablantes de varias regiones. La lista v1, el código del banco y estos resultados se quedan como punto de
partida. Las grabaciones del usuario (`tools/piloto-voz/grabaciones/`) y los clips nativos
(`tools/piloto-voz/nativos/`) **se conservan**, siempre fuera de git.

**En la integración, las trampas quedan fuera.** El modo Hablar solo comprueba qué opción se dijo (sección 8 del
informe del Paso 5). Por lo mismo, los requisitos de la sección 5 de este informe (región en el perfil y activar por
errores repetidos) solo aplican si el experimento se retoma.

**Para evaluar la pronunciación**, el camino a futuro es la **evaluación por fonema**, no las palabras trampa.
