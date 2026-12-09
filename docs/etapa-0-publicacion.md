# Etapa 0 · Publicar Polyglot Hub y proteger los datos personales

> Documento de trabajo para Claude Code. Léelo completo antes de planear.
> Trabaja en **modo plan** y **detente en cada punto de control (🛑)** hasta que el usuario apruebe.

## Objetivo

Publicar la app en GitHub Pages (`https://srscopes.github.io/polyglot-hub/`) con el repositorio **público**, sin que el código ni el historial expongan datos personales. La app debe seguir funcionando igual en local y en el celular.

## Fuera de alcance (no tocar en esta etapa)

- Perfil completo, bienvenida de 8 pantallas, planificador, exámenes, tienda, personajes, voces. Son etapas posteriores.
- Cambiar el esquema de almacenamiento más allá de lo mínimo que pida el paso 3.
- Cualquier servicio externo, API de IA o servicio de pago.

## Reglas de esta etapa

1. **Solo se publica la rama `main`.** Usa `git push -u origin main`. Nunca uses `--all`, `--mirror` ni `--tags`.
2. **Nada se borra ni se reescribe sin aprobación.** Antes de cualquier reescritura de historial, crea un respaldo local (ver paso 5).
3. **Antes de cada commit:** corre `npm test` y `npm run build`. Si algo falla, no hagas commit; explícame el error.
4. Identidad de git: la que ya está configurada (correo `noreply` de GitHub). No la cambies.
5. Responde en español y explica cada comando que me pidas ejecutar con el prefijo `!`.

---

## Antes de empezar (lo hace el usuario)

- [ ] Abrir la app local y **exportar el respaldo de progreso** (Ajustes → Exportar). Guardar el archivo **fuera** de `C:\dev\polyglot-hub`, por ejemplo en Documentos.
- [ ] Confirmar que en `docs/` están la especificación v2 y la escena `en-b2-01-site-meeting.json` reescrita.

**Paso 0 (Claude Code, solo lectura):** verifica esos dos archivos:
- `docs/especificacion-planificador.md` debe contener la sección "11" de perfil y el texto "Examen de práctica".
- La escena B2 debe tener a los personajes **Laura Chen** y **Mike Turner**.

Si alguno no coincide, detente y avísame.

---

## Paso 1 · Auditoría de datos personales (solo lectura) 🛑

Busca en **los archivos actuales** y en **todo el historial** (`git log -p --all`):

- El nombre real y los apellidos del usuario. Tómalos del `CLAUDE.md` actual y de los nombres fijos en las escenas.
- Las escuelas o instituciones donde estudia. También aparecen en el `CLAUDE.md` actual.
- Correos electrónicos que no sean el `noreply` de GitHub.
- Rutas con nombre de usuario de Windows (`C:\Users\...`).
- Archivos `.env`, claves, tokens o contraseñas.
- Respaldos de progreso exportados (archivos JSON de respaldo) dentro del repositorio.

**Entrega:** una tabla con *archivo · commit(s) · qué se encontró · propuesta (mover, reemplazar o eliminar)*.

**No cambies nada todavía.**

> Nota: el nombre de autor de los commits lo eligió el usuario a propósito y **se queda**. Solo repórtalo, sin proponer cambiarlo.
>
> Este documento también se publicará. Por eso no contiene datos personales; si encuentras alguno aquí, inclúyelo en la tabla.

---

## Paso 2 · Separar CLAUDE.md en público y privado 🛑

Claude Code carga `CLAUDE.local.md` junto con `CLAUDE.md`, y la documentación oficial indica agregarlo a `.gitignore`.

1. **`CLAUDE.md` (público):** el proyecto, el stack, la estructura, las convenciones, la regla de no usar IA ni servicios de pago, las reglas de escenas y unidades, y las reglas de trabajo en sesión.
2. **`CLAUDE.local.md` (privado):**
   - El nivel actual del usuario, su escuela y su contexto de estudio.
   - Sus metas y tiempos diarios.
   - Cualquier dato personal que salga en la auditoría.
3. Agregar a `.gitignore`:
   - `CLAUDE.local.md`
   - El patrón de nombre de los respaldos exportados. Revísalo en `src/lib/backup.ts`.
   - `.env*`, si no está.
4. Verifica con `git status` y `git check-ignore -v CLAUDE.local.md` que el archivo privado quedó ignorado.

**Entrega:** muéstrame cómo quedan ambos archivos antes de hacer commit.

---

## Paso 3 · Nombre editable con `{nombre}` 🛑

Hoy las escenas tienen el nombre del usuario escrito a mano. En la app pública, cada usuario usa su propio nombre.

1. En todas las escenas de `docs/escenas/` y en las que use la app, reemplaza el nombre fijo por el marcador **`{nombre}`**. Aplica en:
   - las frases de los personajes,
   - las opciones,
   - la respuesta correcta,
   - las alternativas aceptadas.
2. En **Ajustes**, agrega un campo **"Tu nombre"**:
   - Se guarda en el almacenamiento local.
   - Validación: letras (incluidas tildes y ñ), espacios y guiones; de 1 a 30 caracteres.
   - Si está vacío y el usuario abre una escena que usa `{nombre}`, pídelo **una sola vez** con un diálogo sencillo. Si lo omite, usa **"Alex"**.
3. El motor de escenas sustituye `{nombre}` **antes** de mostrar el texto y **antes** de comparar respuestas (`match.ts`). El nombre debe tolerar mayúsculas y tildes igual que el resto de la comparación.
4. **Migración:**
   - Si agregar el campo exige cambiar el esquema, haz el cambio mínimo, con migración automática y prueba.
   - Si ya existe un lugar en ajustes donde cabe, úsalo sin cambiar la versión.
   - Explica cuál opción tomaste.
5. **Pruebas nuevas (vitest):**
   - Sustitución en texto y en respuestas.
   - Comparación correcta con "José" (tilde) y con "Ana Sofía" (espacio).
   - Valor por defecto "Alex".
   - La escena alemana: "Ich heiße {nombre}." acepta "Ich heiße José." y "Ich bin José."

---

## Paso 4 · Aviso de varios dispositivos (Ajustes → Exportar/Importar) 🛑

Junto a los botones de exportar e importar, agrega este texto tal cual:

> **Opción extra: usar la app en varios dispositivos**
> Tu progreso se guarda solo en este dispositivo. Para continuar en otro (por ejemplo, del PC al celular), exporta un archivo aquí e impórtalo allá. Tendrás que hacerlo cada vez que cambies de dispositivo.
> En celular y en PC la app se ve y se usa distinto, porque cada pantalla tiene su propia forma de mostrar las cosas. Tu nombre, tus ajustes y tu avance son los mismos.

Además:

1. Muestra **"Última exportación: hace N días"**, o "Nunca has exportado". Guarda la fecha al exportar.
2. **Aviso de archivo viejo:** al importar, compara la fecha de la última actividad del archivo con la de este dispositivo. Si el archivo es más antiguo, muestra:
   > "Este archivo es más antiguo que tu progreso actual (archivo: [fecha] · este dispositivo: [fecha]). ¿Seguro que quieres continuar?"

   Usa fechas en formato México (`es-MX`).
3. Pruebas de las dos funciones.

**Entrega:** captura en PC y en vista móvil. Después, commit.

---

## Paso 5 · Configurar GitHub Pages (sin publicar todavía) 🛑

1. **`vite.config.ts`:** `base` debe ser `'/polyglot-hub/'` solo al compilar, y `'/'` en desarrollo. Por ejemplo, con `defineConfig(({ command }) => ...)`.
2. **PWA:** verifica que en `dist/` el manifiesto y el service worker queden bajo `/polyglot-hub/` (`scope` y `start_url`). La app usa `HashRouter`, así que no hace falta página 404 especial.
3. **Flujo de trabajo `.github/workflows/deploy.yml`:**
   - Tómalo del **ejemplo oficial de Vite** para GitHub Pages: consulta `https://vite.dev/guide/static-deploy` y usa sus versiones de acciones, fijadas por SHA como en el ejemplo.
   - Agrega un paso `npm test` (vitest en modo `run`) **antes** de `npm run build`, para que nada roto se publique.
   - Usa la misma versión mayor de Node que la PC (`node -v`).
4. **Verificación local:**
   - `npm run build` y luego `npm run preview`.
   - Abre `http://localhost:4173/polyglot-hub/` con la prueba de puppeteer: carga el inicio, navega a una escena y a las tarjetas, y confirma que no hay errores en consola y que el manifiesto carga.
5. Commit.

---

## Paso 6 · Historial limpio 🛑 (decisión del usuario)

Con base en la auditoría del paso 1, presenta las opciones y **espera mi decisión**:

- **Opción A · Historial nuevo (recomendada si los hallazgos son pocos).**
  1. Crear la etiqueta local `respaldo-antes-de-publicar`. **Nunca se sube.**
  2. Crear una rama huérfana con el estado actual, ya limpio, en un solo commit: `Primera versión pública`.
  3. Reemplazar `main` con esa rama.
- **Opción B · Reescribir el historial** con `git filter-repo`. Conserva los commits, pero requiere instalar la herramienta. Verifica su fuente oficial antes de instalarla.

Después de limpiar, **repite la búsqueda del paso 1 sobre lo que se va a publicar.** El resultado debe estar vacío, salvo el nombre de autor.

Muestra también `git ls-files`, es decir, la lista exacta de archivos que se publicarán.

---

## Paso 7 · Publicar 🛑

**Lo hace el usuario en github.com:**

1. Crear el repositorio **público** `polyglot-hub`, **vacío**: sin README, sin licencia y sin `.gitignore`.
2. Ir a **Settings → Pages → Source** y elegir **GitHub Actions**.

**Lo hace Claude Code:**

1. `git remote add origin https://github.com/SrScopes/polyglot-hub.git`
2. `git push -u origin main`. Git Credential Manager abrirá el navegador para iniciar sesión.
3. Revisa en la pestaña **Actions** que el flujo termine en verde. Si falla, lee el registro y explícame el error antes de corregir.

---

## Después de publicar (lo hace el usuario)

1. Abrir `https://srscopes.github.io/polyglot-hub/` en la PC → Ajustes → **Importar** el respaldo (opción **Reemplazar**, porque ahí empieza vacía).
   - El progreso de `localhost` no pasa solo, porque cada dirección guarda sus datos aparte.
2. En el celular, abrir la misma dirección en Chrome → menú → **Agregar a la pantalla principal**.
3. Si quieres el mismo progreso en el celular: exportar en la PC e importar en el celular.

---

## Terminado cuando

- [ ] La auditoría no encuentra datos personales en lo publicado.
- [ ] `CLAUDE.local.md` existe y **no** aparece en `git ls-files`.
- [ ] Las escenas usan `{nombre}` y las pruebas nuevas pasan.
- [ ] El aviso de varios dispositivos, la fecha de última exportación y el aviso de archivo viejo funcionan.
- [ ] `npm test` y `npm run build` pasan, local y en GitHub Actions.
- [ ] La app abre en `https://srscopes.github.io/polyglot-hub/` en PC y celular, y el respaldo importado se ve completo.
- [ ] `CLAUDE.md` público quedó actualizado con lo que cambió en esta etapa.
