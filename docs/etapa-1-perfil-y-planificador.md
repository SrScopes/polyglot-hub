# Etapa 1 · Perfil, bienvenida y planificador base

> Documento de trabajo para Claude Code. Léelo completo antes de planear.
> Trabaja en **modo plan** y **detente en cada punto de control (🛑)** hasta que el usuario apruebe.
> Referencia: `docs/especificacion-planificador.md` (v2), secciones 1, 2, 5, 10, 11 y Anexo B.

## Objetivo

Que la app conozca a cada persona (perfil, propósito, ruta, idiomas y tiempo) y arme su sesión diaria con esos datos, sin perder el progreso de quien ya la usa. Además, empezar a **guardar cada error en detalle** para que la Etapa 4 (refuerzo) tenga material desde el primer día.

## Fuera de alcance (etapas posteriores)

- Días atrasados, revisión de realismo y vista Gantt → Etapa 2.
- Exámenes de ubicación y seguimiento → Etapa 3. En esta etapa, el nivel declarado es **provisional**.
- Repaso de refuerzo de errores → Etapa 4. Aquí solo se **guardan** los errores.
- Personaje y asistente (pantalla 4 de la bienvenida) → Etapa 6. No se construye ni se deja un hueco visible.
- Variantes de otros países → Etapa 9. Por ahora solo México está activo.
- Reconocimiento de voz propio → piloto aparte.

## Reglas de esta etapa

1. Todo es **opcional** y se puede cambiar después en Ajustes. Nunca se bloquea el uso de la app por no responder.
2. **Nada se pierde:** quien ya tiene datos conserva su racha, sus horas, sus tarjetas, sus escenas y su nombre.
3. Interfaz **sin marcas de género** por defecto (sección 11.3).
4. Antes de cada commit, `npm test` y `npm run build`. Las pruebas en navegador usan **puppeteer-core con un perfil temporal**, nunca la extensión de Chrome ni el navegador del usuario.
5. Commits con archivos nombrados uno por uno. **Push solo al final de la etapa:** `git push origin main`, nunca `--tags`, `--all` ni `--mirror`.
6. Esta etapa es grande: se trabaja en **dos sesiones**.
   - **Sesión 1A:** pasos 0 a 3.
   - **Sesión 1B:** pasos 4 a 8.
   - Entre sesiones, el usuario hace `/clear`.

---

## Paso 0 · Diagnóstico (solo lectura) 🛑

Revisa y resume:

1. El esquema actual (v6): `settings`, `device`, entradas, escenas, tarjetas y cómo se guarda hoy un error de escena.
2. Cómo se arma hoy la sesión: `src/lib/plan.ts`, fases fijas, metas, bloques de 60 y 150 minutos.
3. Dónde aparece la palabra **"nivel"** para referirse a las 4 formas de practicar una escena: interfaz, rutas, parámetros como `?level=4`, código y pruebas.
4. Los campos de las escenas en `docs/escenas/` y cómo se usa hoy `unit`.
5. Los textos de la interfaz que hoy tienen marcas de género.

**Entrega:** un resumen breve y el plan de la Sesión 1A.

---

## Paso 1 · Glosario: "modos" en lugar de "niveles" 🛑

Según el glosario de la especificación:

| Antes | Ahora |
|---|---|
| Nivel 1 | Modo **Leer** |
| Nivel 2 | Modo **Escuchar** |
| Nivel 3 | Modo **Hablar** |
| Nivel 4 | Modo **Escribir** |

- Cambia la interfaz y los nombres en el código.
- Las direcciones nuevas usan `?modo=escribir`. Las viejas (`?level=4`) **siguen funcionando** y redirigen a la nueva.
- Los datos guardados que usen el número del nivel se interpretan igual. Si hace falta, la migración del Paso 3 los convierte.
- La palabra "nivel" queda reservada para el MCER (A1–C2).

---

## Paso 2 · Datos de las escenas: orden, unidad y ruta 🛑

Hoy `unit` hace dos trabajos: el orden en que la app propone escenas y la unidad del temario. Se separan:

| Campo | Qué es | Regla |
|---|---|---|
| `order` | Orden en que la app propone las escenas de un idioma | Único dentro de cada idioma |
| `unit` | Unidad del temario dentro de su nivel | De 1 a 12. Las unidades 1 a 6 son el subnivel .1 y las 7 a 12 el .2 |
| `route` | Ruta a la que pertenece | Un id del catálogo de rutas, o `null` para contenido general |

Varias escenas pueden compartir `unit` si pertenecen a rutas distintas.

**Valores para las escenas actuales:**

| Escena | `order` | `level` | `unit` | `route` |
|---|---|---|---|---|
| `de-a1-01` | 1 | A1 | 1 | `null` |
| `en-b1-01` | 1 | B1 | 2 | `estudios` |
| `en-b1-02` | 2 | B1 | 2 | `ingenieria-construccion` |
| `en-b2-01` | 3 | B2 | 2 | `ingenieria-construccion` |
| `en-b2-02` | 4 | B2 | 2 | `estudios` |

- El progreso se guarda por `id`, así que no cambia.
- **Pruebas:** `order` único por idioma, `unit` entre 1 y 12, `route` válido o `null`, y que el validador rechace escenas a las que les falte `order`.
- Actualiza la sección de escenas de `CLAUDE.md` con estas reglas.

### Catálogo de rutas

| id | Nombre en la app |
|---|---|
| `ingenieria-construccion` | Ingeniería y construcción |
| `salud` | Salud |
| `negocios` | Negocios, administración y contabilidad |
| `derecho-gobierno` | Derecho y gobierno |
| `tecnologia` | Tecnología e informática |
| `educacion` | Educación |
| `ciencias` | Ciencias |
| `turismo-gastronomia` | Turismo y gastronomía |
| `arte-comunicacion` | Arte, diseño y comunicación |
| `sociales-humanidades` | Ciencias sociales y humanidades |
| `viajes` | Viajes y vida en otro país |
| `cultura` | Cultura y entretenimiento |
| `estudios` | Estudios y posgrado |
| `general` | General |

### De profesión o propósito a ruta

Las profesiones están en el **Anexo B** de la especificación (50, por área).

| Profesiones (número del Anexo B) | Ruta |
|---|---|
| 1–7 (administración, contaduría, finanzas, mercadotecnia, comercio, recursos humanos, logística), 12 (economía) | `negocios` |
| 8 (turismo y hotelería), 50 (gastronomía) | `turismo-gastronomia` |
| 9 (derecho), 13 (ciencias políticas), 15 (criminología) | `derecho-gobierno` |
| 10 (psicología), 14 (trabajo social), 44 (literatura, historia, filosofía), 45 (traducción) | `sociales-humanidades` |
| 11 (comunicación y periodismo), 41–43 (diseño y artes) | `arte-comunicacion` |
| 16–18 (educación) | `educacion` |
| 19–25 (salud) | `salud` |
| 26–37 (ingeniería, manufactura y construcción) | `ingenieria-construccion` |
| 38–40 (tecnologías de la información) | `tecnologia` |
| 46–49 (ciencias naturales y agro) | `ciencias` |

| Propósito no profesional | Ruta |
|---|---|
| Estudios | `estudios` |
| Viajes · Mudarme a otro país | `viajes` |
| Cultura y entretenimiento | `cultura` |
| Pasatiempo · Conocer gente · Otro | `general` |

Guarda el catálogo y el mapeo como **datos** (un archivo en `src/lib/`), no como lógica repartida en las pantallas.

---

## Paso 3 · Datos del usuario: versión 7 con migración 🛑

### Lo nuevo

**Perfil:**

- `name`: se mueve aquí el `userName` actual.
- `ageRange`: `<13`, `13-17`, `18-24`, `25-34`, `35-44`, `45-54`, `55+` o `prefiero-no-decir`.
- `identity`: `hombre`, `mujer`, `otro` o `prefiero-no-decir`. Con "otro" se guardan además `selfDescription` y `pronouns`, ambos en texto libre y opcionales.
- `address`: cómo quiere que le hable la app: `masculino`, `femenino`, `neutro` o `sin-marcas`. Por defecto, `sin-marcas`.
- `practiceForms`: qué formas gramaticales quiere practicar: `masculinas`, `femeninas` o `ambas`.
- `purposes[]`, `profession` (número del Anexo B o `null`), `routeMain` y `routeSecondary`.
- `country` (`MX`) y `variant` (`es-MX`).

**Idiomas, uno por cada idioma:**

- `status`: `activo`, `en-pausa` o `inactivo`.
- `studiedBefore`.
- `currentLevel`: de A1 a C2 (incluye C1 y C2), con `levelSource`: `declarado` o `examen`.
- `startDate`, `targetDate` (opcional) y `targetLevel` (opcional).

**Tiempo y plan:**

- `weekdayMinutes`: minutos de lunes a domingo.
- `phases[]`: cada fase con nombre, inicio, fin (opcional), idioma principal, secundario y de mantenimiento.

**Errores (`errorLog[]`)**, cada uno con:

- `id` único y `at` (momento);
- `language` y `source`: `escena`, `escritura`, `habla`, `tarjeta` o `examen`;
- `sceneId`, `nodeId` y `mode` cuando aplique;
- `errorType`: `gramatica`, `trato`, `significado` o `natural`;
- `chosen` o `written`, según lo que hizo el usuario, y `expected`.

### Migración automática (v6 → v7)

- `userName` pasa a `profile.name`.
- Las fases fijas y metas actuales se convierten en `phases[]` y en la configuración por idioma: **el plan actual queda aplicado tal cual**.
- Los minutos diarios actuales se copian a los 7 días.
- Los errores de escena que ya existan, aunque sean solo conteos, se conservan. No se inventan detalles que no se guardaron.
- Al importar un respaldo v5 o v6, también se migra.
- En modo **Combinar**, `errorLog` se une por `id`, sin duplicados.

### Decisiones aprobadas en la Sesión 1A

- **Fases sin fechas:** las 4 fases actuales se guardan con inicio y fin vacíos, más `activePhaseId` (la que se elige a mano).
- **Minutos:** `weekdayMinutes` es la **meta total** de cada día. La migración copia 60 a los 7 días.
- **Errores dañados:** si un error guardado no es válido, se descarta solo ese, se cuenta y se avisa cuántos se descartaron. Nunca se rechaza el respaldo completo por un error raro.
- **Campos agregados:** `goalHours` por idioma (las metas de horas actuales), `purposeOther` (texto libre de "Otro"), `setup` (`pendiente`, `sugerida` o `lista`: distingue a una persona nueva de una migrada en el Paso 4) y `errorSummary` (ver Paso 7).

### Pruebas

- Migración desde v5 y v6 con datos de ejemplo: no se pierde nada.
- Exportar e importar en ambos modos.
- Los errores no se duplican al combinar.

**Entrega:** cómo queda el esquema y las pruebas. Luego, commit.

> **Fin de la Sesión 1A.** Haz push de lo hecho hasta aquí solo si el usuario lo aprueba. Después, `/clear`.

---

## Paso 4 · Bienvenida (configuración inicial) 🛑

Pantallas, todas con **Atrás**, **Omitir** y una barra de progreso:

| # | Pantalla | Detalles |
|---|---|---|
| 1 | **País** | México activo. Los demás países aparecen como "Próximamente", deshabilitados |
| — | Aviso | "Todo lo que respondas se guarda solo en este dispositivo. No se envía a ningún servidor." |
| 2 | **Perfil** | Nombre, edad por rango, identidad y forma de trato. La forma de trato se prellena según la identidad, con ejemplos de cada opción (tabla de la sección 11.3), y se pregunta qué formas gramaticales practicar |
| 3 | **¿Para qué quieres aprender?** | Selección múltiple. Si elige "Trabajo", lista de profesiones del Anexo B con buscador. Al final propone una **ruta principal** y, opcionalmente, una **secundaria**, y la persona puede cambiarlas |
| 4 | *(Personaje y asistente)* | **No se muestra** en esta etapa |
| 5 | **Idiomas** | De 1 a 4 |
| 6 | **¿Lo has estudiado antes?** | Por idioma. "No" → A1. "Sí" → elige un nivel aproximado de A1 a C2, marcado como **provisional hasta el examen de ubicación** |
| 7 | **Minutos por día** | De lunes a domingo, con atajos: "igual todos los días" y "fines de semana distinto" |
| 8 | **Plan por idioma** | Fecha de inicio, prioridad y fecha y nivel meta (opcionales) |
| Final | **Plan sugerido** | Ofrece aplicar la plantilla de la sección 4.3 adaptada a sus idiomas, o dejar el plan tal como lo configuró |

**Cuándo aparece:**

- **Persona nueva** (sin datos): al abrir la app por primera vez.
- **Persona con datos** (migrada): **no se fuerza**. El Panel muestra un aviso discreto "Completa tu perfil", con lo que ya existe prellenado.
- Desde Ajustes se puede repetir en cualquier momento.

**Edad:** con "menos de 13", un aviso amable recomienda usar la app con una persona adulta. No se bloquea nada.

---

## Paso 5 · Mensajes según la forma de trato 🛑

- Una función para los textos que necesitan género, con sus variantes (`masculino`, `femenino`, `neutro`, `sin-marcas`).
- Reglas de la sección 11.3: por defecto sin marcas. La identidad nunca se cuestiona ni se corrige.
- Aplica la función a los textos con género detectados en el Paso 0. Si no hay ninguno, deja la función lista con pruebas.
- **Detectados en el Paso 0:** "¿Seguro que quieres continuar?" (`src/lib/backup.ts`) y "como lo haría un profesional" (objetivo de `en-b2-01`). Además, `de-a1-01` no acepta "Ich bin Bauingenieurin" al hablar ni al escribir (propuesta: agregarlo en `accept`).
- **Pruebas:** cada variante produce su texto, y sin dato se usa `sin-marcas`.

---

## Paso 6 · Planificador base 🛑

- **La sesión de hoy** usa los minutos del día de la semana, en lugar del 60/150 fijo. Esos minutos son la **meta total** del día, y la sesión se arma por prioridad:
  1. tarjetas, idioma principal e idioma secundario;
  2. si sobra tiempo, *input* y *output*, en la misma proporción que hoy.
- **Desaparece la elección entre día mínimo y día completo.** El campo `dayType` de la sesión abierta deja de hacer falta: decidir cómo se retira sin perder una sesión en curso.
- **Fase vigente:** si las fases tienen fechas, mandan las fechas; si no, la elegida a mano (`activePhaseId`). Solo lo decide `currentPhase()`, en `src/lib/plan.ts`.
- **Qué idiomas entran:**
  - los de la fase vigente, según su papel (principal, secundario o mantenimiento);
  - un idioma con `startDate` futura o `en-pausa` no entra.
- **El Panel muestra:** "Hoy: N min · Principal: … · Secundario: …".
- **Qué escenas se proponen:** dentro del nivel de la persona, primero las de su **ruta principal**, luego las de la **secundaria** y luego las **generales**, siempre en `order`.
- **Ajustes → Plan:** editar los minutos por día, las fases y la configuración por idioma.
- **Pruebas:** reparto de minutos, idiomas que entran según fase, fechas y pausa, y orden de escenas por ruta.

---

## Paso 7 · Guardar errores en detalle desde hoy 🛑

Se guarda en `errorLog`:

| Fuente | Qué se guarda |
|---|---|
| Escena, modos Leer y Escuchar | La opción elegida, su `errorType` y la opción correcta |
| Escena, modo Escribir | Lo que escribió y la forma correcta |
| Escena, modo Hablar | Lo que el reconocimiento entendió y la forma correcta, solo si no coincidió |
| Tarjetas | Las respuestas escritas incorrectas, y las tarjetas calificadas "Otra vez" 3 o más veces |

- **Tope de almacenamiento:** `errorLog` conserva en detalle los **últimos 2,000 errores**. Los más viejos se resumen en `errorSummary`, como conteos por idioma y tipo (incluido "sin tipo"), para no acercarse al límite del navegador (unos 5 MB).
  - *Por resolver, con su prueba:* un error ya resumido pierde su `id`. Al combinar un respaldo viejo no debe volver a entrar ni contarse dos veces. `errorSummary.until` guarda hasta qué momento se resumió.
- **No se guarda** el error "No te oigo": no es un error del usuario.
- **Vista previa** en Ajustes, "Mis errores": conteo por tipo y por idioma, y los últimos 20. El repaso de refuerzo llega en la Etapa 4.
- Los errores viajan en el respaldo.

---

## Paso 8 · Verificación final y publicación 🛑

1. `npm test` y `npm run build`.
2. **Puppeteer con perfil temporal**, en 375 y 1280 px:
   - **Persona nueva:** bienvenida completa, eligiendo "Trabajo → Ingeniería civil" y "Estudios"; las rutas propuestas deben ser `ingenieria-construccion` y `estudios`.
   - **Persona migrada:** datos v6 de ejemplo → no se pierde nada, aparece el aviso "Completa tu perfil" y la sesión respeta el plan anterior.
   - **Sesión de hoy** con minutos distintos por día.
   - **Errores:** fallar en una escena y en una tarjeta, y verlos en "Mis errores".
   - **Respaldo:** exportar e importar, incluido uno viejo (v6).
   - Sin errores en consola y sin desbordes.
3. Capturas en `docs/capturas/` (no se publican).
4. Commit por paso, con archivos nombrados. Al final, con aprobación del usuario: `git push origin main` y revisar que GitHub Actions termine en verde.
5. Actualiza `CLAUDE.md`: glosario de modos, campos de escena y esquema v7.

## Terminado cuando

- [ ] Toda la interfaz dice "modo" (Leer, Escuchar, Hablar, Escribir), y las direcciones viejas siguen funcionando.
- [ ] Las escenas tienen `order`, `unit` y `route` validados.
- [ ] Los datos están en v7, con migración probada desde v5 y v6, y los respaldos funcionan.
- [ ] La bienvenida funciona en celular y PC, y quien ya tenía datos no pierde nada.
- [ ] La sesión usa los minutos del día y propone escenas por ruta.
- [ ] Los errores se guardan en detalle y se ven en "Mis errores".
- [ ] La app publicada se actualizó y funciona.
