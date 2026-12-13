# Piloto de voz · Resultados y decisión

> Informe del Paso 5 de [`piloto-voz.md`](piloto-voz.md). 12 dic 2026.
>
> **Las cifras son orientativas, no concluyentes.** Salen de una sola voz (la del usuario) y de 2 a 9 frases por
> grupo: un solo intento mueve un porcentaje entre 10 y 50 puntos. Sirven para elegir un camino, no para prometer
> una precisión.
>
> Este informe no incluye grabaciones ni transcripciones de la voz del usuario: solo porcentajes y tiempos.

## 1. Resumen

- **Motor:** vosk-browser, el único candidato que llegó a medirse (Vosklet y sherpa-onnx quedaron descartados).
- **Modo libre:** no sirve. Acepta muy pocas respuestas correctas: 11–22 % en inglés y 40 % en alemán (meta: 85 %).
- **Modo limitado:** reconoce **qué opción se dijo** (grupo A 100 %, grupo B 0 %), en menos de 200 ms en el celular y
  sin internet. Pero **no detecta la mala pronunciación**: el grupo C se acepta el 100 % de las veces (meta: 20 % o menos).
- **Ninguna combinación cumple todas las metas.**
- **Recomendación:** integrar vosk-browser en modo limitado, presentado como «dijiste la opción correcta» y no como
  «pronunciaste bien» (sección 7).
- **Palabras trampa:** se probaron después ([`piloto-voz-trampas.md`](piloto-voz-trampas.md)) y no cumplieron las metas.
  El experimento está en pausa y **las trampas quedan fuera de la integración**.

## 2. Candidatos (Paso 1)

Comprobado en npm, GitHub y el sitio oficial de Vosk el 12 dic 2026.

| | vosk-browser | Vosklet | sherpa-onnx (WebAssembly) | Whisper |
|---|---|---|---|---|
| Licencia del código | Apache 2.0 | Apache 2.0 | Apache 2.0 | — |
| Licencia de los modelos | Apache 2.0 (los de Vosk) | Apache 2.0 (los mismos de Vosk) | Varía por modelo; el de palabras clave (KWS), sin licencia encontrada | — |
| Última versión | 0.0.8, **25 dic 2022** | Retirado de npm (19 jun 2025) | 2.0.4 (actualizado el 9 dic 2026) | — |
| Inglés · alemán · ruso · chino | 40 · 45 · 45 · 42 MB | Los mismos modelos | **Sin alemán** | — |
| Vocabulario limitado y rechazo | Sí: gramática con `[unk]` | Sí | Solo con KWS (sin licencia) | No |
| Exige `SharedArrayBuffer` | **No** | **Sí** (GitHub Pages no permite los encabezados COOP/COEP) | No | — |
| Funciona en Android (navegador basado en Chromium) | **Sí** (probado en Brave) | — | No llegó a probarse | — |
| Veredicto | **Finalista y elegido** | Descartado | Descartado en el Paso 2 | Solo referencia |

- **Vosklet:** exige `SharedArrayBuffer`. `coi-serviceworker` podría activarlo, pero choca con el service worker de la
  PWA: se anota solo como observación.
- **sherpa-onnx:** sin modelo en alemán, sin licencia encontrada para el modelo de palabras clave y sin un runtime de
  reconocimiento en WebAssembly ya compilado.
- **Whisper:** pesa más y tiende a «corregir» lo que oye para que suene natural. En una app para aprender, eso
  escondería justo los errores que queremos detectar.

### Riesgo de mantenimiento de vosk-browser

El paquete no publica una versión desde el **25 dic 2022**: su último commit en la rama principal es de ese mismo
día. El repositorio no está archivado y tiene 29 issues y pull requests abiertos. Son casi 4 años sin
mantenimiento: si un navegador cambia algo, puede que nadie lo arregle. Una de sus dependencias tiene un aviso de
seguridad sin arreglo (sección 5).

Cómo se reduce ese riesgo:

- Fijar la versión exacta (`0.0.8`), sin `^`.
- Que el motor viva detrás de una interfaz en `src/lib/speech/` que solo entregue texto. Así se puede cambiar de motor
  sin tocar `match.ts` ni el modo Hablar.
- Correr `npm audit` cada vez que cambien las dependencias.
- Los modelos vienen de Alpha Cephei (el proyecto Vosk), que sí se mantiene, y no de este paquete.

## 3. Resultados medidos (Paso 4)

**Cómo leer las tablas**

- **A:** respuestas correctas aceptadas (meta: 85 % o más). **B:** respuestas equivocadas aceptadas por error (meta:
  10 % o menos). **C:** respuestas correctas mal pronunciadas a propósito y aceptadas por error (meta: 20 % o menos).
- **Grabó → procesó:** el micrófono con que se grabó y el equipo que reconoció.
- **Repetir:** de todas las frases, las que la app no pudo asignar a ninguna opción.
- La decisión es la de la app: `matchSpoken()` sin cambios.
- `en-a-02` (vocabulario técnico) no entra en el grupo A: se reporta en la sección 3.5.
- Frases por grupo: inglés A 9 · B 5 · C 5; alemán A 5 · B 3 · C 2.

### 3.1 Modo libre

| Idioma | Grabó → procesó | A | B | C | Repetir |
|---|---|---|---|---|---|
| Inglés | PC → PC | 22 % (2/9) ❌ | 0 % (0/5) ✅ | 40 % (2/5) ❌ | 74 % |
| Inglés | Celular → PC | 11 % (1/9) ❌ | 0 % (0/5) ✅ | 40 % (2/5) ❌ | 79 % |
| Inglés | Celular → celular | 11 % (1/9) ❌ | 0 % (0/5) ✅ | 40 % (2/5) ❌ | 79 % |
| Alemán | PC → PC | 40 % (2/5) ❌ | 0 % (0/3) ✅ | 50 % (1/2) ❌ | 50 % |
| Alemán | PC → celular (dato extra) | 40 % (2/5) ❌ | 0 % (0/3) ✅ | 50 % (1/2) ❌ | 50 % |
| Alemán | Celular → PC | 40 % (2/5) ❌ | 33 % (1/3) ❌ | 50 % (1/2) ❌ | 50 % |
| Alemán | Celular → celular | 40 % (2/5) ❌ | 33 % (1/3) ❌ | 50 % (1/2) ❌ | 50 % |
| Inglés y alemán | PC → PC | 29 % (4/14) ❌ | 0 % (0/8) ✅ | 43 % (3/7) ❌ | 66 % |
| Inglés y alemán | Celular → PC | 21 % (3/14) ❌ | 13 % (1/8) ❌ | 43 % (3/7) ❌ | 69 % |
| Inglés y alemán | Celular → celular | 21 % (3/14) ❌ | 13 % (1/8) ❌ | 43 % (3/7) ❌ | 69 % |

**De qué idioma es cada cifra del grupo A:**

- **11–22 % es solo inglés:** 11 % con lo grabado en el celular y 22 % con lo grabado en la PC.
- **21–29 % es inglés y alemán juntos:** 21 % con lo grabado en el celular y 29 % con lo grabado en la PC.
- **El alemán solo da 40 %** con las grabaciones de los dos equipos.

### 3.2 Modo limitado (las opciones de la pregunta más `[unk]`)

| Idioma | Grabó → procesó | A | B | C | Repetir |
|---|---|---|---|---|---|
| Inglés | PC → PC | 100 % (9/9) ✅ | 0 % (0/5) ✅ | 100 % (5/5) ❌ | 5 % |
| Inglés | Celular → PC | 100 % (9/9) ✅ | 0 % (0/5) ✅ | 100 % (5/5) ❌ | 21 % |
| Inglés | Celular → celular | 100 % (9/9) ✅ | 0 % (0/5) ✅ | 100 % (5/5) ❌ | 21 % |
| Alemán | PC → PC | 100 % (5/5) ✅ | 0 % (0/3) ✅ | 100 % (2/2) ❌ | 0 % |
| Alemán | PC → celular (dato extra) | 100 % (5/5) ✅ | 0 % (0/3) ✅ | 100 % (2/2) ❌ | 0 % |
| Alemán | Celular → PC | 100 % (5/5) ✅ | 0 % (0/3) ✅ | 100 % (2/2) ❌ | 0 % |
| Alemán | Celular → celular | 100 % (5/5) ✅ | 0 % (0/3) ✅ | 100 % (2/2) ❌ | 0 % |
| Inglés y alemán | PC → PC | 100 % (14/14) ✅ | 0 % (0/8) ✅ | 100 % (7/7) ❌ | 3 % |
| Inglés y alemán | Celular → PC | 100 % (14/14) ✅ | 0 % (0/8) ✅ | 100 % (7/7) ❌ | 14 % |
| Inglés y alemán | Celular → celular | 100 % (14/14) ✅ | 0 % (0/8) ✅ | 100 % (7/7) ❌ | 14 % |

**Regla `[unk]`** (solo en el banco): si en modo limitado lo entendido contiene `[unk]`, no se acepta ni cuenta como
error; se pide repetir. **No cambió ningún resultado**, y su tabla es idéntica a las dos de arriba, porque `[unk]` casi
no apareció. En las mediciones del modo limitado (100 en total) salió **3 veces, las 3 en `en-a-02`**, el vocabulario
técnico que queda fuera de los porcentajes (sección 3.5). En las 97 que cuentan para A, B y C, **ninguna vez**.

**Los «Repetir» del modo limitado no son `[unk]`.** Son 9, todos respuestas equivocadas del grupo B en inglés
(`en-b-02` a `en-b-05`). El motor devolvió una frase que mezcla palabras de varias opciones y que no es ninguna opción
entera: la gramática limita las **palabras**, no obliga a decir una frase completa de la lista. `matchSpoken()` es
estricto con los errores (solo cuenta uno si coincide palabra por palabra), así que pidió repetir en vez de marcarlo.
Ninguno se aceptó como correcto.

**Grabó en la PC → procesó en el celular** solo se midió en alemán. Da lo mismo que procesar en la PC.

### 3.3 Latencia (desde que termina el audio hasta el resultado)

| Grabó → procesó | Modo | Mediana | Percentil 90 | Sin respuesta final |
|---|---|---|---|---|
| PC → PC | Libre | 48 ms | 75 ms | 0 |
| PC → PC | Limitado | 40 ms | 52 ms | 0 |
| PC → celular (solo alemán) | Libre | 118 ms | 147 ms | 0 |
| PC → celular (solo alemán) | Limitado | 86 ms | 124 ms | 0 |
| Celular → PC | Libre | 49 ms | 73 ms | 0 |
| Celular → PC | Limitado | 41 ms | 45 ms | 0 |
| Celular → celular | Libre | 141 ms | 195 ms | 1 |
| Celular → celular | Limitado | 113 ms | 148 ms | 0 |

Meta en el celular: menos de 2 segundos. ✅ Se cumple con mucho margen.

### 3.4 Carga del modelo

| Equipo | Con descarga | Desde el navegador (IndexedDB) |
|---|---|---|
| PC (perfil nuevo) | 1.2 s | 0.55 s |
| Celular | **No medida** | Inglés 1.3 s y 1.2 s · alemán 1.5 s y 1.5 s (probablemente) |

vosk-browser guarda el modelo en IndexedDB (base `/vosk`) y desde la segunda vez no lo vuelve a pedir: el servidor
recibió una sola petición del modelo. En el celular no se borraron antes los datos del sitio, así que las dos cargas
medidas salieron, probablemente, de IndexedDB.

### 3.5 Vocabulario técnico (`en-a-02`: ETABS, SAP2000, STAAD.Pro)

La app pidió repetir en las 6 combinaciones (los dos modos, en todos los equipos). En modo limitado, el motor marcó
`[unk]` en las 3 mediciones: los nombres de programas no están en el modelo pequeño de inglés. Con Vosk, las escenas
con este vocabulario no se pueden practicar hablando.

### 3.6 Nombres propios

En modo limitado, **Alex**, **Jonas** y **«Mexiko»** nunca salieron como `[unk]` (0 intentos). Con estos nombres,
`{nombre}` no da problemas. Otros nombres que no estén en el modelo podrían darlos: no se probaron.

### 3.7 Voces nativas (Common Voice, modo libre, procesadas en la PC)

Prueba extra, aparte de las grabaciones del usuario. Para cada clip se armó una pregunta con una sola opción correcta:
la frase leída.

| Idioma | Conjunto | Clips | Tasa de error | La app lo aceptaría | Latencia mediana |
|---|---|---|---|---|---|
| Inglés | Scripted Speech 26.0, inglés del sur de EE. UU. | 25 | WER 25.2 % | 76 % | 46 ms |
| Chino | Scripted Speech 26.0, chino de Pekín | 50 | CER 23.2 % | 50 % | 49 ms |
| Alemán | — | — | **No disponible** | — | — |
| Ruso | — | — | **No disponible** (solo se comprobó que el modelo carga) | — | — |

- **WER:** palabras mal reconocidas. **CER:** caracteres mal reconocidos (el chino no separa palabras).
- Con voces nativas, el modo libre acepta bastante más que con la voz del usuario (76 % contra 11–22 % en inglés).
  Es razonable, porque el modelo se entrenó con hablantes nativos. Pero con 25 clips de un solo acento no se
  concluye más.
- Alemán y ruso: Common Voice no aparece en el catálogo de Mozilla Data Collective para esos idiomas. El usuario
  decidió no usar VoxForge (GPL-3.0) ni voces de síntesis.
- Los clips solo se usan para medir reconocimiento. Sus términos prohíben volver a compartirlos, intentar identificar
  a los hablantes y crear sistemas de clonación de voz.

### 3.8 Metas fijas

| Meta | Resultado |
|---|---|
| Modelo de 60 MB o menos por idioma | ✅ 39–44 MB (inglés 39.3 · chino 41.8 · ruso 44.1 · alemán 44.3, ya reempaquetados) |
| Ninguna petición a internet al reconocer | ✅ Comprobado con el registro de red de puppeteer |
| Funciona en GitHub Pages sin encabezados especiales | ✅ vosk-browser no necesita `SharedArrayBuffer` |
| Funciona en modo avión | ❌ **En el banco, no** (ver abajo). Queda pendiente para la app |

**Modo avión (celular):** al pulsar Grabar sale `AbortError: Failed to load worklet module script` (el worklet
captura el audio del micrófono). Ocurre incluso después de grabar una vez con conexión. Es una limitación del banco:
Vite sirve todo con `Cache-Control: no-cache`, así que el navegador vuelve a pedir el worklet al servidor. No se
comprobó si también influye el certificado autofirmado. La app real debe guardar todo para usarse sin conexión
(sección 8).

## 4. Hallazgo principal: palabras, no sonidos

Vosk reconoce **palabras**; no evalúa **fonemas** (los sonidos). Con la gramática limitada, arma lo que oyó solo con
palabras de las opciones, y una pronunciación equivocada cae en la palabra correcta más parecida. Ejemplos del grupo C:

- `en-c-01`: «working» dicho como «walking» → aceptado.
- `en-c-05`: «very» dicho como «berry» → aceptado.
- `de-c-01`: la «g» de «Bauingenieur» dicha como la «j» del español → aceptado.

Por eso el modo limitado acierta qué opción se eligió, pero no puede decir si se pronunció bien.

## 5. Seguridad

### Modelos (fuente oficial: `alphacephei.com/vosk/models`)

| Modelo | MB | SHA-256 del .zip oficial | SHA-256 del .tar.gz reempaquetado |
|---|---|---|---|
| vosk-model-small-en-us-0.15 | 39.3 | `30f26242c4eb449f948e42cb302dd7a686cb29a3423a8367f99ff41780942498` | `42e01c1c034a8b6dac6d5efdcdf6059860f59a90f3ab210d2fa1cf7a3e44963a` |
| vosk-model-small-de-0.15 | 44.3 | `b7e53c90b1f0a38456f4cd62b366ecd58803cd97cd42b06438e2c131713d5e43` | `ef12e1647f8ed8e8b1e2def3e3e7a7cad3a5a8d3d98c5465c3cbac3d20837f80` |
| vosk-model-small-ru-0.22 | 44.1 | `961d5ff98a17f4aa6de69864d0aa71fa5bac682301d2b5d17a3f24c5c99a46d4` | `bebb3d0e7a513bc2436ba4743c645ee38f3b983e0ef72a8f49d993156c533ca7` |
| vosk-model-small-cn-0.22 | 41.8 | `3af8b0e7e0f835ae9d414ce5df580237a3cfb08d586c9fbbb0f7ff29ad5b14ba` | `9465459d0b5957ef88c2b7b3a8c5391649c03498ec61837eb46ff949c7af5a7e` |

**Qué garantizan estas sumas, y qué no:**

- El sitio de Vosk **no publica sumas oficiales**. Las del `.zip` se calcularon sobre las descargas del piloto, hechas
  **por HTTPS desde el sitio oficial** (`https://alphacephei.com/vosk/models/…`). Las del `.tar.gz` son de nuestro
  reempaquetado.
- Solo comprueban que **el archivo no cambie** de una descarga a otra: si alguien lo modificara después, la suma
  dejaría de coincidir.
- **No prueban su autenticidad original:** no hay firma ni suma publicada por los autores con que compararlas. Si el
  archivo del sitio ya era distinto del que publicaron los autores, estas sumas no lo detectarían. HTTPS solo asegura
  que llegó sin cambios desde `alphacephei.com`.

**Licencia de los modelos:** la página oficial dice «Apache 2.0» para los cuatro y no pide ningún aviso adicional
(NOTICE) ni atribución. Solo el `.zip` alemán trae el texto de la licencia (`COPYING`, Apache 2.0); los de inglés,
ruso y chino traen solo un `README`.

### `npm audit` en `tools/piloto-voz/` (12 dic 2026)

**2 avisos moderados, sin arreglo disponible**, los dos por la misma causa:

- `uuid` 9.0.0 (menor que 11.1.1), que llega a través de `vosk-browser`: *Missing buffer bounds check in v3/v5/v6
  when buf is provided* ([GHSA-w5hq-g745-h8pq](https://github.com/advisories/GHSA-w5hq-g745-h8pq)).
- **No afecta al uso actual:** vosk-browser solo llama a `v4()`, sin argumentos (línea 733 de `dist/vosk.js`). El
  aviso es para `v3`, `v5` y `v6` cuando se les pasa `buf`. Aun así, es una dependencia vieja que nadie actualiza
  (sección 2).

### Llave de la API y clips nativos

La prueba de bloqueo (`scripts/probar-bloqueo.mjs`) pasó **22/22** ✅: la llave de Mozilla Data Collective y los clips
nativos no se sirven a la red local, ni siquiera con mayúsculas cambiadas, caracteres codificados o rutas `/@fs/`.
La llave no aparece en este informe ni en git.

## 6. Lo que NO se probó

- **Modo limitado en ruso y chino.** El chino solo se midió en modo libre, con voces nativas. Del ruso solo se
  comprobó que el modelo existe, tiene licencia válida, pesa 44 MB y carga en el navegador.
- **Más de un hablante.** Todas las grabaciones son de una sola voz: la del usuario, hispanohablante. Otras voces,
  edades o acentos pueden dar cifras distintas.
- **Suficientes frases por grupo.** Inglés A 9 · B 5 · C 5; alemán A 5 · B 3 · C 2. Con tan pocas, un intento mueve
  el porcentaje entre 10 y 50 puntos.
- **La primera carga con descarga en el celular.** Las dos cargas medidas salieron, probablemente, de IndexedDB.
- **El modo avión en la app real.** En el banco falla por el worklet; hay que repetir la prueba en la app instalada.
- Voces nativas en alemán y ruso, y Spontaneous Speech en alemán: no disponibles.
- Otros celulares, navegadores e iPhone: solo se probó un Android con **Brave** (basado en Chromium). Ni Chrome ni
  Firefox en Android, ni Safari en iPhone.
- Ruido de fondo y otros micrófonos.
- sherpa-onnx (descartado en el Paso 2) y Whisper (solo referencia).
- Evaluación de pronunciación por fonema: idea sin implementar (sección 7). Las «palabras trampa» ya se midieron
  aparte, en [`piloto-voz-trampas.md`](piloto-voz-trampas.md): la lista v1 no cumple las metas.

## 7. Recomendación

**Ninguna combinación cumple todas las metas.** El modo libre falla el grupo A y el modo limitado falla el grupo C.

**Se recomienda integrar vosk-browser en modo limitado** (la gramática con las opciones de la pregunta más `[unk]`),
porque:

- distingue la opción correcta de las equivocadas (A 100 %, B 0 %) en inglés y alemán, en la PC y en el celular;
- responde en menos de 200 ms en el celular;
- funciona sin internet, sin encabezados especiales y en GitHub Pages;
- sus modelos pesan 39–44 MB por idioma, y el código y los modelos son Apache 2.0.

**Con tres condiciones:**

1. **Decir lo que hace y lo que no.** En el modo Hablar, el motor comprueba **qué opción dijiste**, no **cómo la
   pronunciaste**. La interfaz no debe presentarlo como «pronunciación correcta».
2. **El reconocimiento del navegador por internet se queda** como opción voluntaria, apagada por defecto y con su
   aviso, como hoy.
3. **Nada sobre pronunciación por ahora.** La idea de «palabras trampa» (agregar a la gramática las formas mal
   pronunciadas típicas, como «walking» o «berry», para que el motor tenga dónde caer) ya se probó en el banco
   ([`piloto-voz-trampas.md`](piloto-voz-trampas.md)). Detectó poco y rechazó respuestas bien dichas: el experimento
   está en pausa y queda fuera de la integración. El camino a futuro para evaluar la pronunciación es la evaluación
   por fonema. Las grabaciones (`tools/piloto-voz/grabaciones/`) y los clips nativos (`tools/piloto-voz/nativos/`)
   **se conservan**, siempre fuera de git.

El riesgo de mantenimiento (sección 2) no impide la recomendación, pero obliga a aislar el motor detrás de una
interfaz.

## 8. Requisitos para la integración

La integración tendrá su propio documento. Esta es la lista de lo que debe cubrir:

1. **Dependencia:** `vosk-browser` `0.0.8`, fijada, explicando por qué hace falta (regla de `CLAUDE.md`). Su
   `dist/vosk.js` pesa **5.5 MB**, más que el límite de la precaché de Workbox (2 MiB por archivo). Hay que subir
   `maximumFileSizeToCacheInBytes` solo para ese archivo, o guardarlo aparte junto con el modelo.
2. **Un modelo por idioma, bajo pedido** (39–44 MB), fuera de la precaché, para no hacer que todos descarguen los
   cuatro. vosk-browser ya lo guarda en IndexedDB (`/vosk`). Hace falta:
   - pedir almacenamiento persistente (`navigator.storage.persist()`);
   - mostrar el peso antes de descargar;
   - ofrecer borrar el modelo.
3. **Los modelos no van en git.** El workflow `.github/workflows/deploy.yml`, al publicar:
   - descarga cada `.zip` oficial de `alphacephei.com/vosk/models`, con caché de Actions según el SHA-256 para no
     bajarlo en cada push;
   - **comprueba su SHA-256** contra la tabla de la sección 5; si no coincide, falla y no publica nada;
   - lo reempaqueta a `.tar.gz` (el formato que pide vosk-browser) y lo pone en `dist/` antes de subir el artefacto de
     Pages;
   - **incluye la licencia al redistribuirlo:** junto a cada modelo, el texto de Apache 2.0 y una nota con nombre,
     versión, fuente y licencia. El `COPYING` del modelo alemán se conserva; para los otros tres se agrega el texto
     de Apache 2.0, porque el `.zip` no lo trae. Desde Ajustes, la app enlaza a esas licencias.

   La app pide el modelo a su propia dirección de GitHub Pages: ninguna petición a terceros al reconocer.
4. **Sin conexión:** la PWA guarda el worklet de captura y los scripts del motor. **Se repite la prueba de modo avión
   en la app instalada** (PC y celular).
5. **Encaje con el código actual:** en `src/lib/speech/`, el motor solo entrega texto (`string[]`) a `useListening`;
   `matchSpoken()` (`src/lib/scenes/match.ts`) no cambia. La gramática se arma con las opciones de la pregunta y sus
   `accept`, después de que `personalizeScene()` sustituya `{nombre}`.
6. **`[unk]` cuenta como «No te oigo»: no se guarda en el registro de errores.** Así se decidió en la Etapa 1, y así
   funciona hoy el código:
   - `sceneError()` (`src/lib/errorRecords.ts`) no guarda nada cuando lo entendido está vacío («No te oigo»). Lo
     comprueba `errorRecords.test.ts`.
   - Pero `SpeakReply.tsx` llama a `onUnclear()` siempre que lo entendido **no** esté vacío, y `ScenePlayer.tsx` lo
     guarda como error sin tipo. Un resultado de Vosk como «[unk] bin Bauingenieur» no está vacío: si llegara tal
     cual, se guardaría como error. En el banco pasó 3 veces, todas con el vocabulario técnico (`en-a-02`, secciones
     3.2 y 3.5); con más vocabulario técnico o nombres poco comunes podría pasar más.
   - Los otros «Repetir» del modo limitado (los 9 del grupo B, sin `[unk]`) sí llegarían a `onUnclear()` y se
     guardarían como error sin tipo. Eso sigue la regla actual: al hablar, se guarda lo que entendió el reconocimiento
     si no fue la respuesta correcta.
   - Por eso, el adaptador de Vosk convierte un resultado con `[unk]` en «no entendido» **antes** de `matchSpoken()` y
     de `onUnclear()`: se pide repetir, se marca qué parte no se entendió y no se guarda nada. El texto `[unk]` nunca
     llega a `match.ts` ni a `errorRecords.ts`. Una prueba nueva lo comprueba.
7. **Texto de la interfaz** sobre el límite de la sección 7: comprueba qué opción dijiste, no cómo la pronunciaste.
   **Sin palabras trampa:** la gramática lleva solo las frases de la pregunta y `[unk]`. El modo Hablar solo
   comprueba qué opción se dijo; no marca errores de pronunciación.
8. **Mediciones pendientes, ya en la app:** la primera descarga del modelo en el celular, el modo avión, el modo
   limitado en ruso y chino, y algún celular más.
9. **Datos guardados:** si se guarda algo nuevo (por ejemplo, qué modelos se descargaron o una preferencia de motor),
   hay que subir `SCHEMA_VERSION`, agregar un paso en `migrate()` y una prueba con los datos viejos escritos tal cual.
10. **Validar con hablantes de varias regiones antes de publicar la voz.** Todo lo medido en el piloto sale de una sola
    voz, la del usuario. Antes de ofrecer el modo Hablar con Vosk a todos (y, si se usan, las palabras trampa), se
    prueba con hablantes de varias regiones: México, Río de la Plata, Caribe, Andes, España y otras. Hay que comprobar
    que la opción correcta se acepte con cada acento.
11. **Solo si se retoman las palabras trampa: región en el perfil.** Hoy no aplica, porque las trampas quedan fuera
    (punto 7). La idea del experimento ([`piloto-voz-trampas.md`](piloto-voz-trampas.md)) era activar solo los
    contrastes de cada persona, según su región o sus errores repetidos. Para eso, `profile` necesitaría un dato
    **opcional** de región (`null` si no se responde; no se inventa). Sería un dato nuevo: sube `SCHEMA_VERSION` y lleva
    un paso en `migrate()` con su prueba de datos viejos escritos tal cual (punto 9).

## Anexo · Cómo repetir las cifras

```
node tools/piloto-voz/scripts/resumen.mjs
```

Lee los resultados guardados del banco (que git ignora) y escribe todas las tablas de la sección 3 y los SHA-256 de la
sección 5, sin transcripciones.
