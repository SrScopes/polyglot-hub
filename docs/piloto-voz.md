# Piloto de voz · Reconocimiento sin internet

> Documento de trabajo para Claude Code. Léelo completo antes de planear.
> Trabaja en **modo plan** y **detente en cada punto de control (🛑)** hasta que el usuario apruebe.
> Contexto: `docs/pendientes-diseno.md`, sección "Reconocimiento de voz".

## Objetivo

Decidir **con datos** qué motor de reconocimiento de voz usar en el modo **Hablar**, para que funcione **sin internet** en PC y celular. Hoy en el celular (Chrome) el reconocimiento solo funciona enviando la voz a Google, y esa opción está apagada por privacidad.

Este piloto **no toca la app**. Construye un banco de pruebas aparte, mide y entrega un informe. La integración en la app será una etapa posterior, con su propio documento.

## Fuera de alcance

- Cambiar el modo Hablar de la app, `src/lib/speech/` o los datos guardados.
- Voces de síntesis (TTS). Son otro tema.
- Precisión en ruso y chino: el usuario aún no habla esos idiomas. Solo se revisa que existan modelos y cuánto pesan.

## Reglas del piloto

1. **Todo vive en `tools/piloto-voz/`**, con su propio `package.json`. **No se agregan dependencias a la app.**
2. **Las grabaciones de voz son datos personales.** Van en `tools/piloto-voz/grabaciones/`, que se agrega a `.gitignore` **antes** de grabar nada. Nunca se suben, nunca se publican y al final se pregunta si se borran.
3. **Los modelos no se suben a git** (pesan decenas de MB): `tools/piloto-voz/modelos/` también va en `.gitignore`.
4. **Seguridad de cada descarga:**
   - solo fuentes oficiales (repositorio u organización oficial en GitHub, npm del autor, sitio oficial del proyecto);
   - SHA-256 de cada modelo descargado, anotado en el informe, comparado con el oficial si existe;
   - `npm audit` en `tools/piloto-voz/`;
   - revisar actividad del proyecto e issues de seguridad abiertos.
5. **Licencias:** se revisa la del **código y la del modelo por separado**, porque pueden ser distintas. Solo se aceptan licencias que permitan usarlo en una app pública gratuita (Apache 2.0, MIT, BSD). Los modelos con LGPL o licencias no comerciales quedan fuera.
6. Pruebas en navegador con **puppeteer-core y perfil temporal**. Nunca el navegador del usuario.
7. Commits con archivos nombrados. Push solo al final, con aprobación: `git push origin main`, sin `--tags`, `--all` ni `--mirror`.

---

## Paso 0 · Diagnóstico (solo lectura) 🛑

1. Revisa `git status`: si `docs/pendientes-diseno.md` no tiene commit, avisa.
2. Resume cómo funciona hoy el modo Hablar: `src/lib/speech/` (`recognition.ts`, `useListening.ts`, `transcript.ts`) y cómo `match.ts` compara lo que se oyó con las opciones.
3. Explica qué parte de ese flujo se podría reutilizar con otro motor (idealmente, el motor solo cambia "audio → texto" y la comparación sigue igual).

**Entrega:** resumen breve y plan del Paso 1.

---

## Paso 1 · Investigar candidatos 🛑

Compara estos tres, con fuentes oficiales:

| Candidato | Qué es |
|---|---|
| **vosk-browser** | Vosk compilado a WebAssembly (Apache 2.0). Modelos pequeños de unos 40–50 MB |
| **Vosklet** | Otra versión de Vosk para navegador (Apache 2.0) |
| **sherpa-onnx (WebAssembly)** | Motor de k2-fsa (Apache 2.0), con modelos *zipformer* y *paraformer* |

Modelos pequeños de Vosk publicados en su sitio oficial (verifícalo):

| Idioma | Modelo | Tamaño | Licencia |
|---|---|---|---|
| Inglés | `vosk-model-small-en-us-0.15` | 40 MB | Apache 2.0 |
| Alemán | `vosk-model-small-de-0.15` | 45 MB | Apache 2.0 |
| Ruso | `vosk-model-small-ru-0.22` | 45 MB | Apache 2.0 |
| Chino | `vosk-model-small-cn-0.22` | 42 MB | Apache 2.0 |
| Español | `vosk-model-small-es-0.42` | 39 MB | Apache 2.0 |

**No usar** los modelos *zamia*: tienen licencia LGPL-3.0.

**Para cada candidato, una tabla con:**

- licencia del código y de cada modelo;
- última versión publicada y actividad reciente;
- idiomas disponibles (inglés, alemán, ruso, chino) y tamaño de cada modelo;
- si permite **limitar el vocabulario** a una lista de frases, y si en ese modo puede **rechazar** lo que no coincide (por ejemplo, con un comodín como `[unk]` en Vosk);
- si necesita `SharedArrayBuffer`. **Importante:** GitHub Pages no permite configurar encabezados propios (COOP/COEP), así que un motor que los exija no sirve. Verifícalo;
- si funciona en Chrome de Android.

**Por qué no Whisper:** pesa más y tiende a "corregir" lo que oye para que suene natural. En una app para aprender, eso escondería justo los errores que queremos detectar. Inclúyelo en el informe solo como referencia, no como finalista.

**Entrega:** la tabla y **dos finalistas** propuestos.

---

## Paso 2 · Banco de pruebas 🛑

Una página aparte en `tools/piloto-voz/` (no dentro de la app) que:

1. Carga el modelo del idioma elegido y muestra cuánto pesó y cuánto tardó en cargar.
2. **Modo micrófono:** escucha, muestra el texto reconocido y el tiempo de respuesta.
3. **Modo archivo:** procesa grabaciones WAV de `grabaciones/`, para comparar los motores **con el mismo audio**.
4. Dos formas de reconocer:
   - **Libre:** el motor escucha cualquier cosa.
   - **Limitado:** el motor solo espera las frases de las opciones de esa pregunta de la escena (más el comodín de rechazo, si existe).
5. Decide si la respuesta se acepta usando **la misma comparación de la app** (`match.ts`), importada sin modificarla.
6. Registra cada intento en un archivo de resultados (CSV o JSON) dentro de `grabaciones/`.

**El micrófono en el celular necesita HTTPS.** Por la red local (`http://192.168…`) el navegador lo bloquea. Propón la forma más simple y segura de servir el banco de pruebas al celular por HTTPS (por ejemplo, un certificado local para desarrollo) y explícale al usuario los pasos. La página **no debe hacer ninguna petición a internet** al reconocer; compruébalo con el registro de red de puppeteer.

---

## Paso 3 · Lista de frases y grabación 🛑

Genera la lista a partir de las escenas actuales:

| Grupo | Cantidad | Qué es |
|---|---|---|
| A · Correctas bien dichas | 10 inglés · 5 alemán | Respuestas correctas de las escenas, pronunciadas con normalidad |
| B · Respuestas equivocadas | 5 inglés · 3 alemán | Opciones de error de las escenas, dichas con claridad. **No deben aceptarse** |
| C · Correctas mal pronunciadas | 5 inglés · 2 alemán | Respuestas correctas con un error de pronunciación a propósito (por ejemplo, *"I'm thirty"* dicho como *"I'm dirty"*). **No deben aceptarse** |

- Escenas de inglés: `en-b1-01`, `en-b1-02`, `en-b2-01`, `en-b2-02`. Alemán: `de-a1-01`. Donde haya `{nombre}`, usa "Alex".
- Muestra la lista con instrucciones claras para el grupo C (qué decir y cómo equivocarse).
- **El usuario graba** cada frase una vez en la **PC** y una vez en el **celular**, desde el banco de pruebas.

---

## Paso 4 · Medir 🛑

Para cada **finalista × modo (libre / limitado) × equipo (PC / celular)**:

| Medida | Meta para aprobar |
|---|---|
| Grupo A aceptado | 85 % o más |
| Grupo B aceptado (por error) | 10 % o menos |
| Grupo C aceptado (por error) | 20 % o menos |
| Tiempo desde que termina de hablar hasta el resultado, en el celular | Menos de 2 segundos |
| Tamaño del modelo por idioma | 60 MB o menos |
| Funciona en modo avión | Sí |
| Peticiones a internet al reconocer | Ninguna |
| Funciona en GitHub Pages sin encabezados especiales | Sí |

Para ruso y chino: solo confirma que existe un modelo con licencia válida, su tamaño y que carga en el navegador.

---

## Paso 5 · Informe y decisión 🛑

Escribe `docs/piloto-voz-resultados.md` con:

1. La tabla de candidatos (Paso 1).
2. Los resultados medidos (Paso 4), con números.
3. Los SHA-256 de los modelos y el resultado de `npm audit`.
4. **Una recomendación**: motor, modo (libre o limitado) y por qué. Si ninguno cumple, dilo claramente y propone alternativas (por ejemplo, mantener el reconocimiento por internet como opción voluntaria).
5. Lo que haría falta para integrarlo en la app: peso de descarga por idioma, dónde guardar los modelos para que funcionen sin conexión y cómo encaja con `match.ts`.

**El informe no incluye grabaciones ni transcripciones textuales de la voz del usuario**, solo porcentajes y tiempos.

Al final:

- Commit del banco de pruebas (sin grabaciones ni modelos) y del informe.
- Pregunta al usuario si se borran las grabaciones de `tools/piloto-voz/grabaciones/`.
- Push solo con su aprobación.

## Terminado cuando

- [x] Hay una tabla comparativa con licencias de código y modelo verificadas.
- [x] El banco de pruebas funciona en PC y celular, sin internet al reconocer.
- [x] Hay resultados medidos en ambos modos y equipos. Solo de vosk-browser: el otro finalista, sherpa-onnx, se
  descartó en el Paso 2.
- [x] `docs/piloto-voz-resultados.md` tiene una recomendación clara.
- [x] Ni las grabaciones ni los modelos están en git.

---

## Estado (9 dic 2026)

**Terminado**

- **Paso 0** · Diagnóstico: el motor solo debe entregar texto (`string[]`); `matchSpoken()` sirve sin cambios.
- **Paso 1** · Candidatos: Vosklet descartado (exige `SharedArrayBuffer`; retirado de npm). `coi-serviceworker` queda
  solo como observación: choca con el service worker de la PWA.
- **Paso 2** · Banco de pruebas en `tools/piloto-voz/` con vosk-browser, que funciona en PC y celular sin peticiones
  a internet. sherpa-onnx descartado: sin modelo en alemán, sin licencia encontrada para el modelo de palabras clave
  (KWS) y sin runtime WASM de reconocimiento ya compilado.
- Prueba con la voz del usuario (frase de demostración):

  | Equipo | Carga del modelo | Latencia |
  |---|---|---|
  | PC | 0.6 s | 56 ms |
  | Celular | 0.6 s | 65 ms |

- **Paso 3** · Lista de 30 frases aprobada (`tools/piloto-voz/src/phrases.ts`).

**Decisiones para medir e informar**

- Regla de `[unk]`, solo en el banco (`match.ts` no se toca): en modo limitado, si lo entendido contiene `[unk]`, la
  respuesta no se acepta ni cuenta como error; se pide repetir y se marca qué parte no se entendió. Se mide como
  columna aparte junto a la decisión de la app.
- `en-a-02` (ETABS, SAP2000, STAAD.Pro) se reporta aparte como **vocabulario técnico** y no cuenta en el porcentaje
  del grupo A.
- El informe debe señalar si los nombres (Alex, Jonas) y «Mexiko» salen como `[unk]`, porque eso afecta a `{nombre}`
  en la app.
- En el Paso 4, medir aparte la primera carga del modelo (con descarga) y las siguientes (desde el navegador).

**Grabación (11 dic 2026):** las 30 frases están grabadas en la PC y en el celular. Al repetir una frase, el WAV nuevo
reemplaza al anterior: en el Paso 4 se miden los WAV que quedaron, procesándolos otra vez, y no las filas viejas del
micrófono en `resultados.jsonl`.

**Hallazgos para el informe (Paso 5)**

- En modo limitado, los errores finos de pronunciación se aceptan como correctos: `de-c-01` (la «g» de «Bauingenieur»
  dicha como la «j» del español), `en-c-01` («working» dicho como «walking») y `en-c-05` («very» dicho como «berry»).
  Vosk reconoce **palabras**, no evalúa **fonemas**: con la gramática limitada elige la frase más parecida de la lista,
  y la mala pronunciación cae en la palabra correcta.
- Ideas para la integración, sin implementar:
  1. **Palabras trampa:** agregar a la gramática limitada las formas mal pronunciadas típicas («walking», «berry»…),
     para que el motor tenga dónde caer cuando se pronuncia mal.
  2. **Más adelante:** evaluar la pronunciación por fonema.

- **Modo avión (celular): falló.** Al pulsar Grabar sale `AbortError: Failed to load worklet module script
  captura-worklet.js (Network error)`, también después de grabar una vez en línea. Es una limitación del banco: Vite
  sirve todo con `Cache-Control: no-cache`, así que el worklet y los scripts se piden al servidor cada vez. Si eso se
  debe además al certificado autofirmado, no se comprobó.
  **Requisito para la app:** la PWA debe precargar el modelo, el worklet y los scripts, y la prueba de modo avión se
  repite en la app real.
- **El modelo no depende de la caché del navegador:** vosk-browser lo guarda en IndexedDB (base `/vosk`) y, desde la
  segunda carga, no lo vuelve a pedir. Revisado el 11 dic 2026 en localhost, con certificado autofirmado y sin él: el
  servidor recibió una sola petición del modelo. Las cifras del celular (inglés 1.3 s y 1.2 s; alemán 1.5 s y 1.5 s) son
  probablemente las dos desde IndexedDB, porque antes no se borraron los datos del sitio: la primera carga con descarga
  en el celular no quedó medida. En la PC (perfil nuevo): 1.2 s con descarga y 0.55 s desde IndexedDB.
- **Dato extra:** en el celular también se procesaron las grabaciones de la PC en alemán (grabó PC, procesó celular).
  Se reporta aparte.
- **`en-a-01` del celular se regrabó el 11 dic a las 22:43**, después de medirse. Los resultados de esa frase son de
  la toma anterior (la misma en la PC y en el celular); el WAV actual es otro.

**Voces nativas (Common Voice)**

- Prueba extra, reportada aparte de las grabaciones del usuario: 50 clips validados por idioma en modo libre. En ruso y
  chino reemplaza la prueba de «solo carga».
- Conjuntos (CC0-1.0, de Mozilla Data Collective):

  | Idioma | Conjunto | Id en la API | Estado |
  |---|---|---|---|
  | Inglés | Scripted Speech 26.0 – Southern American English | `cmryvrc6i014vo90786kriix5` | Medido: **25 clips** (solo hay 25 hablantes que cumplen la regla) |
  | Chino | Scripted Speech 26.0 – Beijing Chinese | `cmruwsbag00c8md07lk1n7i1e` | Medido: 50 clips |
  | Alemán | — | — | **No disponible** |
  | Ruso | — | — | **No disponible**: se queda con la prueba de «solo carga» |

- El SHA-256 de las dos descargas coincide con el `checksum` de la API, así que ese campo es SHA-256 (la documentación
  no lo dice). Los dos segmentos no traen `validated.tsv`: se usaron `train`, `dev` y `test`, que solo tienen clips
  validados.
- **Alemán y ruso, no disponibles (11 dic 2026):** ni en el catálogo público ni con la llave de la API
  (`node scripts/mdc.mjs buscar de|ru`) aparece Common Voice. El catálogo conoce los códigos `de`, `de-DE`, `ru` y
  `ru-RU`, pero sin conjuntos de Common Voice. Los enlaces antiguos dan 404. Decisión del usuario: marcarlos
  «no disponible» en lugar de usar VoxForge (GPL-3.0) o voces de síntesis de una sola persona.

- **No disponible:** Common Voice Spontaneous Speech 3.0 German (404 y fuera del catálogo, 11 dic 2026). Va en el
  informe como «no disponible».
- Los clips elegidos van en `tools/piloto-voz/nativos/`, que git ignora. Los archivos descargados se quedan fuera del
  repositorio. La llave de la API vive en `tools/piloto-voz/.env.mdc` (ignorado) y solo la lee `scripts/mdc.mjs`.
- **Uso permitido:** los términos de los conjuntos prohíben volver a compartirlos, intentar identificar a los hablantes
  y **crear o publicar sistemas de clonación de voz con estos datos**. Estos clips **solo se usan para medir
  reconocimiento**, nunca para el futuro piloto de voces (Piper/Kokoro). Por eso el banco no los sirve a la red local
  (`npm run celular`).

**Paso 4 terminado (11 dic 2026).** Los números salen de `node tools/piloto-voz/scripts/resumen.mjs`.

**Notas para el informe (Paso 5)**

- **Aclarar de qué idioma es cada porcentaje.** En modo libre, grupo A con la decisión de la app: **11–22 % es solo
  inglés** (11 % con lo grabado en el celular, 22 % con lo grabado en la PC) y **21–29 % es inglés y alemán juntos**
  (21 % celular, 29 % PC). El alemán solo: 40 % en los dos. Que cada cifra diga su idioma y su equipo.
- **Una sección de lo que no se probó:**
  - la primera carga del modelo con descarga en el celular (las dos cargas medidas salieron, probablemente, de
    IndexedDB);
  - el modo avión en la app real (en el banco falla por el worklet);
  - voces nativas en alemán y ruso (no disponibles) y Spontaneous Speech en alemán (no disponible);
  - sherpa-onnx (descartado en el Paso 2) y Whisper (solo como referencia);
  - otros celulares, navegadores o iPhone: solo se probó un celular con Chrome;
  - evaluación de pronunciación por fonema y «palabras trampa» (ideas, sin implementar).
- **Cifras orientativas, no concluyentes:** cada combinación tiene pocas frases (A: 9 en inglés y 5 en alemán; B: 5 y
  3; C: 5 y 2) de una sola voz, la del usuario. Un intento cambia el porcentaje entre 10 y 50 puntos. Las voces nativas:
  25 clips en inglés (un solo acento) y 50 en chino.

**Paso 5 terminado (12 dic 2026):** informe en [`piloto-voz-resultados.md`](piloto-voz-resultados.md). Se recomienda
vosk-browser en modo limitado, con sus condiciones y requisitos para la integración.

- **Las grabaciones y los clips nativos se conservan** (decisión del usuario) como conjunto de prueba para el
  experimento de «palabras trampa». Siguen fuera de git, y los nativos solo sirven para medir reconocimiento.
- `npm audit`: 2 avisos moderados de `uuid` (a través de vosk-browser), sin arreglo. No afectan al uso actual.

**Siguiente:** el experimento de palabras trampa en el banco y el documento de integración. Las dos cosas quedan
pendientes de aprobación.
