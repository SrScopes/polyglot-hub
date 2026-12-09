# Polyglot Hub — Contexto del proyecto

## Qué es
App web para que hispanohablantes estudien inglés, alemán, ruso y chino mandarín.
Se usa en **PC y celular** (instalable como PWA). No hay cuentas: el progreso de cada persona vive en su navegador.

## Datos personales: nunca en el repositorio
- El repositorio es **público**. Nombres reales, escuelas, niveles, metas personales, correos y rutas con nombre de
  usuario van en `CLAUDE.local.md`, que git ignora.
- Las capturas de pantalla se guardan en `docs/capturas/`, que tampoco se publica.
- Los respaldos exportados (`polyglot-hub-respaldo-*.json`) no se agregan a git.
- Agregar archivos a git por nombre, no con `git add .`.

## Glosario (usar siempre estos nombres)
- **Nivel:** solo el del MCER (A1–C2). **Subnivel:** A1.1, A1.2. **Unidad:** un tema dentro de un subnivel.
- **Escena:** una conversación ramificada. **Modo:** forma de practicarla: Leer, Escuchar, Hablar y Escribir
  (`SCENE_MODES`, `src/lib/scenes/modes.ts`). Antes se llamaban «niveles 1 a 4».
- La dirección de un modo es `/scenes/<id>?modo=escribir`. Las viejas (`?level=4`) redirigen a la nueva.

## Plan por fases
| Fase | Principal | Secundario | Mantenimiento |
|---|---|---|---|
| 1 | Inglés | Alemán | — |
| 2 | Alemán | Ruso | Inglés |
| 3 | Ruso | Chino | Inglés, alemán |
| 4 | Chino | — | Inglés, alemán, ruso |

Una fase con fechas manda en esos días; los demás días manda la elegida a mano (`activePhaseId`). Solo `currentPhase()`
(`src/lib/plan.ts`) decide cuál está vigente. Se editan en Ajustes → Plan (`/settings/plan`).

## Tiempo diario (`src/lib/plan.ts`)
- La sesión usa `weekdayMinutes` del día de la semana: la **meta total** del día. 0 = descanso, con opción de estudiar 60 min.
- `splitMinutes()` reparte: hasta 60 min, 15 repaso · 35 principal · 10 secundario (sin tercer bloque, 15 · 45); lo que pase
  de 60, a Escuchar y Hablar y escribir en 2 : 1. Con 60 y 150 da los antiguos día mínimo y día completo.
- Días cortos: menos de 10 min, solo tarjetas; de 10 a 19, tarjetas 5 y el resto al principal. Ningún bloque dura menos de
  5 min: su tiempo pasa al principal (primero desaparece el secundario). Los minutos siempre suman el total.
- Entran los idiomas de la fase vigente que estén activos y ya hayan empezado (`todayRoles()`); si el principal no entra,
  sube el secundario. Ya no existe la elección entre día mínimo y completo (`dayType`).

## Metas de horas (referencia, editables)
Referencia del Foreign Service Institute (FSI) de EE. UU., horas de clase para nivel profesional:
- Alemán: 900 h · Ruso: 1100 h · Chino: 2200 h
- Inglés: meta editable (sin valor por defecto del FSI).
Mostrar siempre como "referencia", no como promesa.

## Regla fija: sin IA externa ni servicios de pago
- **No usar APIs de IA externas ni servicios de pago.** Todo el contenido es estático y viaja dentro de la app.
- La app debe funcionar **sin conexión**.
- Voz: solo la del navegador o del sistema. El reconocimiento de voz es **local** por defecto; el del navegador
  por internet queda detrás de un interruptor apagado, con aviso de que la voz sale del equipo.

## Stack técnico
- **React + Vite + TypeScript.**
- **PWA** con `vite-plugin-pwa` (instalable, funciona sin conexión).
- **Rutas:** `react-router` con `HashRouter` (compatible con GitHub Pages).
- **Estilos:** CSS simple con variables, modo claro/oscuro. Sin librerías de UI pesadas.
- **Datos:** `localStorage`, accedido SOLO a través de un módulo `src/lib/storage.ts` con esquema versionado.
  Ese módulo debe permitir más adelante cambiar a sincronización en la nube sin reescribir los componentes.
- **Respaldo:** exportar e importar todo el progreso como un archivo JSON.
- **Despliegue:** GitHub Pages con `.github/workflows/deploy.yml`: cada push a `main` prueba, compila y publica.
  `base` es `/polyglot-hub/` al compilar y en la vista previa, y `/` en desarrollo.
- **Pronunciación:** Web Speech API del navegador (`src/lib/speech/`).
- **Repaso espaciado:** algoritmo FSRS-6 con `ts-fsrs` (licencia MIT). Solo `src/lib/cards/scheduler.ts` conoce la librería.

## Estructura de carpetas
```
src/
  components/   → piezas reutilizables (Timer, ProgressBar, Card, etc.)
  modules/      → un módulo por función (dashboard, session, settings, technical-reader, ...)
  lib/          → storage, utilidades de fechas, tipos, speech (voz), scenes (motor de escenas), cards (tarjetas SRS)
docs/escenas/   → una conversación por archivo JSON; se incluyen todas al compilar
```

## Escenas (`docs/escenas/*.json`)
- Agregar un archivo basta para que aparezca en la app. `npm test` revisa que todos estén bien formados.
- `order`: en qué orden propone la app las escenas de un idioma. Entero, obligatorio y **sin repetirse dentro del idioma**.
- `level`: nivel del MCER (A1–C2). `unit`: unidad del temario **dentro de ese nivel**, de 1 a 12 (1 a 6 son el subnivel .1
  y 7 a 12 el .2). Varias escenas pueden compartir unidad si son de rutas distintas. Se muestran como «Unidad 2 · B2».
- `route`: un id del catálogo de `src/lib/studyRoutes.ts`, o `null` para contenido general (no `"general"`). Siempre se
  escribe. Ese archivo también dice qué ruta le toca a cada profesión y propósito.
- En `vocabulary` y `keyPoints`, la clave del texto es el código del idioma de la escena (`"de"`, `"ru"`…).
- Cada palabra de `vocabulary` puede llevar además `pinyin`, `gender` (`der`, `die`, `das`) y `note`, todos opcionales.
  En alemán, los sustantivos se escriben con su artículo («der Bauingenieur») y entonces `gender` no hace falta.
- Cada `choice` lleva 4 opciones y una sola `"correcto"`; `"error"` exige `errorType`
  (`gramatica`, `trato`, `significado`, `natural`); `"correcto"` y `"rama"` exigen `next`.
- `accept` (opcional, en una opción): otras frases válidas al hablar o escribir. También valen con el saludo
  inicial de la opción: si `text` es «Guten Morgen! Ich heiße {nombre}.», sirve «Guten Morgen! Ich bin {nombre}.»
- **Nunca se escribe un nombre fijo para el usuario: se usa `{nombre}`**, solo dentro de `nodes`. `personalizeScene()` lo
  sustituye al abrir la escena, antes de mostrar, decir o comparar. Sale de Ajustes; si se omite, es «Alex».
  Al comparar, las tildes no cuentan: «Jose» vale por «José».
- **Chino:** si algún día se aceptan respuestas en pinyin, **no quitar las marcas de tono al comparar**: mā, má, mǎ y mà son
  palabras distintas. Hoy `foldAccents()` (`src/lib/scenes/accents.ts`) las quitaría, porque el pinyin usa letras latinas.
- En inglés no hace falta poner en `accept` las contracciones: «I'm» y «I am» valen igual. Si al escribir falta el
  apóstrofo («Im»), se acepta con aviso, como la ß en alemán (`src/lib/scenes/english.ts`).

## Actividades de la sesión (`src/lib/activities.ts`)
- Cada bloque abre una actividad concreta. `suggestActivity()` es la única que decide cuál; Panel y Sesión solo la muestran.
  - **Idioma principal, secundario o mantenimiento:** el primer modo sin terminar, en el orden de `rankScenes()`
    (`src/lib/scenes/ranking.ts`): su nivel, luego los de arriba y al final los de abajo; dentro, ruta principal,
    secundaria, general y otras; luego `order`.
  - **Escuchar:** el modo Escuchar (primero, de escenas pasadas en modo Leer) o input externo con nombre opcional (`material`).
  - **Hablar y escribir:** los modos Hablar y Escribir de escenas ya pasadas en modo Leer.
  - **Con todo terminado** se repite, según `pickReplay()`: más errores en el último intento; si empatan, lo que lleva más
    tiempo sin practicarse; si siguen empatadas, la de menor `order`.
- El bloque corre mientras la escena está abierta y se pausa al cerrarla (`useBlockActivity`). Un bloque se completa con
  varias actividades y genera un solo registro.
- Un bloque sin contenido lo dice y ofrece registrar el tiempo a mano; «Empezar lo siguiente», en el Panel, se lo salta.

## Tarjetas de repaso (`src/lib/cards/`)
- Al terminar una escena en modo Leer, su vocabulario se vuelve tarjetas. Dos son la misma si coinciden idioma y texto,
  sin contar mayúsculas ni puntuación. Las borradas dejan una marca para no regresar solas.
- Cada tarjeta tiene un solo calendario; las preguntas se alternan: reconocer → escuchar → escribir.
- El historial de repasos es la fuente de verdad: el estado de FSRS se puede recalcular con `replay()`, y así se combinan
  los repasos de dos equipos. Se guarda en listas cortas porque el navegador da unos 5 MB.
- Los límites diarios son el total entre todos los idiomas y se deducen del historial, sin contadores guardados.

## Errores guardados (`errorRecords.ts` y `errorLog.ts`)
- Se guardan en cuanto ocurren, aunque se salga de la escena a medias. Se ven en Ajustes → Mis errores (`/settings/errors`).
- **Escena:** en Leer y Escuchar (o tocando en Hablar), la opción de error elegida. Al escribir, lo escrito: con el tipo de la
  opción de error si coincide con una, sin tipo si no coincide con ninguna (también «Muy cerca»). Al hablar, lo que entendió
  el reconocimiento si no fue la correcta. «No te oigo» y «Ver respuesta» no son errores.
- **Tarjeta**, como máximo uno por repaso: la respuesta escrita incorrecta (artículo equivocado = gramática; un error de dedo
  no cuenta) y, desde la 3.ª en la historia de la tarjeta, cada «Otra vez».
- Se guardan en detalle los últimos 2,000 (`ERROR_LOG_LIMIT`); los más viejos pasan a `errorSummary` como conteos por idioma
  y tipo (o `sin-tipo`), y `until` dice hasta qué momento.
- Al combinar respaldos (`mergeErrorHistory`), cada conteo del resumen toma el mayor de los dos y `until` el más reciente;
  los errores anteriores a `until` se descartan. Nunca se cuenta dos veces; con historias distintas, puede contar de menos.

## Datos guardados (versión 7)
- `settings` (tema, límites de tarjetas) · `profile` (nombre, trato, propósitos, profesión, rutas) · `plan` (configuración por
  idioma, `weekdayMinutes` de lunes a domingo, fases) · `entries` · `sceneRuns` · `cards` · `errorLog` y `errorSummary` · `device`.
- Los tipos están en `types.ts`, los valores iniciales en `defaults.ts`, la lectura en `schema.ts`, `profile.ts` y `errorLog.ts`, y
  las conversiones desde versiones anteriores en `migrations.ts`.
- Todo dato nuevo que se guarde necesita subir `SCHEMA_VERSION`, un paso en `migrate()` y una prueba con los datos viejos
  **escritos literalmente**. Cada paso debe dar siempre el mismo resultado: sin ids al azar ni la fecha de hoy.
- `weekdayMinutes` es la meta total de cada día. Lo no respondido en el perfil y el plan es `null`: no se inventa.
- **Los errores se leen con tolerancia:** uno dañado se descarta, se cuenta y se avisa (`warnings`), pero nunca impide abrir la
  app ni importar un respaldo. Lo demás se valida de forma estricta.
- Al **combinar** un respaldo se une el progreso (los errores, por `id` y con su resumen) y quedan el perfil, el plan y los
  ajustes de este equipo.

## Convenciones
- **Interfaz en español**; nombres de código (variables, funciones, archivos) en inglés.
- **Mobile-first**: todo debe verse y usarse bien en pantalla de celular.
- Componentes pequeños y reutilizables; nada duplicado entre módulos.
- No agregar dependencias sin explicar por qué hacen falta.
- Antes de cambios grandes, presentar un plan y esperar aprobación.
- Al terminar cada tarea, explicar **en español y paso a paso** cómo probarla en la PC y en el celular.
- Explicar los comandos nuevos en una línea.
