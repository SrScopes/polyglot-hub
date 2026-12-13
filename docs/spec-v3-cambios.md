# Especificación v3 · Cambios a aplicar

> Documento de trabajo para Claude Code. Léelo completo antes de planear.
> Trabaja en **modo plan** y **detente en cada punto de control (🛑)** hasta que el usuario apruebe.

## Objetivo

Convertir `docs/especificacion-planificador.md` (v2) en la **v3**, integrando:

1. Las decisiones de `docs/pendientes-diseno.md`.
2. Lo aprendido en el piloto de voz (`docs/piloto-voz-resultados.md` y `docs/piloto-voz-trampas.md`).
3. El público de la app: **hispanohablantes de cualquier país**, no solo el usuario.
4. El método para producir escenas.

Este documento no cambia código. Solo documentos.

## Reglas

1. **No renumeres las secciones 0 a 18** ni los anexos A y B: otros documentos las citan. Lo nuevo va en secciones 19 y siguientes, o en subsecciones nuevas (por ejemplo, 12.6).
2. **No borres decisiones** sin decirlo. Si algo de la v2 cambia, reemplázalo y anótalo en la tabla de cambios del Paso 4.
3. **Nada de datos personales** en la especificación: ni nombre, ni escuela, ni ciudad del usuario. Lo personal sigue en `CLAUDE.local.md`.
4. Las cifras y licencias que vengan de otros documentos del repositorio se copian tal cual. Si encuentras una contradicción, **no la resuelvas tú**: lístala en el Paso 1.
5. Commits sin push hasta el Paso 5.

---

## Paso 1 · Lectura y contradicciones 🛑

Lee la especificación v2, `pendientes-diseno.md`, los dos informes del piloto, `etapa-1-perfil-y-planificador.md` y `CLAUDE.md`.

Entrega:

- La lista de cambios del Paso 2, sección por sección, con lo que vas a escribir.
- **Contradicciones** entre documentos. Ya se conocen estas; confírmalas y agrega las que encuentres:
  - 15.1 dice musculatura con deslizador de 0 a 100; lo decidido es **5 niveles**.
  - 14.2 y 18.5 incluyen **Voces** en la Tienda; lo decidido es que **las voces salen de la Tienda** (el asistente tiene 1 voz elegida de 4 al inicio).
  - 12.2 dice "1 escena de la pista profesional" por unidad; lo decidido es **1 escena de ruta cada 2 unidades** (B1–B2).
  - 14.1 habla de "monedas"; la moneda se llama **Verts**.
  - 11.4 prioriza las profesiones "con más personas ocupadas en México"; la app es para todos los países hispanohablantes.
  - 8.3 dice que la revisión nativa en ruso y chino es "ideal"; ahora es **obligatoria en todos los idiomas** antes de publicar.

---

## Paso 2 · Cambios por sección

### Encabezado y glosario

- **Versión 3:** "integra rutas, Verts, tienda, guarida, asistente, nivel C, reconocimiento de voz y método de escenas".
- Glosario: agrega **Ruta** (temática de escenas según propósito o profesión), **Verts** (moneda de la app), **Guarida** (cuarto del personaje) y **Modo limitado** (reconocimiento con solo las frases de la pregunta).

### 0. Principios

Agrega:

6. **Para hispanohablantes de cualquier país.** La interfaz parte de es-MX y tiene variantes (sección 13). Los ejemplos, las escenas y el reconocimiento de voz se diseñan pensando en acentos y costumbres de distintos países, no de uno solo.
7. **La voz no sale del dispositivo.** El reconocimiento funciona dentro de la app, sin internet. El reconocimiento del navegador por internet es opcional, viene apagado y tiene su aviso.
8. **Honestidad también en la voz.** El modo Hablar comprueba **qué opción dijiste**, no **cómo la pronunciaste**. La app no lo presenta como "pronunciación correcta".

### 5. Banco de errores

En 5.1, agrega: los errores de origen `habla` pueden ser fallas del reconocimiento; el repaso de refuerzo (Etapa 4) los trata aparte. Un resultado con `[unk]` cuenta como "No te oigo" y **no se guarda** (decisión de la Etapa 1, requisito 6 del informe del piloto).

### 8. Contenido

- **8.2 Formatos:** las escenas llevan `order`, `unit` y `route` (Etapa 1). Agrega como pendiente: separar en `accept` las paráfrasis de las variantes de género, y en escenas nuevas incluir las dos formas cuando el idioma lo pida. Marcar en cada escena los **términos técnicos y nombres propios** que el reconocimiento no conoce (ETABS, SAP2000…): el modo Hablar no debe depender de ellos.
- **8.3 Revisión:** todo se revisa tres veces, y **ningún idioma se publica sin revisión de un hablante nativo**.
- **8.4 Método para crear escenas (nuevo):**
  1. **Investigar la situación real** antes de escribir: qué pasa, quién habla, qué se pregunta, qué sale mal.
  2. **Fuentes de inspiración**, por preferencia: documentos oficiales y especializados (por ejemplo, materiales de seguridad de organismos públicos), corpus de frases con licencia abierta escritas por nativos (por ejemplo, Tatoeba; verificar su licencia y su obligación de atribución antes de usarlo), y foros, reportajes y entrevistas **solo como inspiración**. No usar Wikipedia como fuente.
  3. **Escenas originales.** No se copian diálogos ni textos de ninguna fuente con derechos de autor. Si se toma una frase de un corpus abierto, se respeta su licencia y se registra.
  4. **YouTube:** sus condiciones prohíben descargar y el acceso automatizado. Solo lo ve una persona, como inspiración.
  5. **Registro de fuentes:** cada tanda de escenas anota sus fuentes de inspiración en un archivo junto a las escenas.
  6. **Revisión:** tres revisiones propias y revisión nativa antes de publicar (8.3).
  7. **Orden de producción:** primero las rutas `ingenieria-construccion` y `estudios` en inglés (ya planeadas, Anexo C); después las rutas de uso general (`viajes`, `general`, `negocios`, `salud`); después los demás idiomas.

### 9. Decisiones pendientes

Agrega:

5. Lugar de la **integración de voz** en el orden de construcción (sección 10).
6. Precios exactos de la Tienda más allá de las referencias de la sección 14.
7. **Palabras trampa:** en pausa (`piloto-voz-trampas.md`, sección 6). Si se retoman: dato opcional de región en el perfil (cambio de esquema y migración) y qué cuenta como "error repetido".

### 10. Orden de construcción

- Marca las etapas 0 y 1 como **terminadas**.
- Agrega una fila **Voz sin internet**: integración de vosk-browser en modo limitado, con su propio documento. Lugar por decidir (pendiente 5); propuesta: después de la Etapa 2.
- Agrega en "En paralelo": producción de escenas por tandas (8.4) y contenido de nivel C (12.6).
- Nota técnica: el archivo principal pasa de 500 kB; dividir el código (*code splitting*) al llegar la voz y el arte.

### 11.4 ¿Para qué quieres aprender?

Reemplaza "pista profesional por nivel: glosario de unos 100 términos, 3 escenas y frases técnicas" por el modelo de **rutas**:

- 14 rutas: 10 áreas profesionales más `viajes`, `cultura`, `estudios` y `general`. El catálogo y el mapeo de profesiones viven en `src/lib/studyRoutes.ts` (Etapa 1).
- 1 ruta principal y 1 secundaria, que la persona puede cambiar.
- **A1:** igual para todos. **A2:** solo vocabulario, una unidad "Mi trabajo / mis estudios" con unas 40 palabras por ruta. **B1–B2:** 1 escena de ruta cada 2 unidades. **C1–C2:** ver 12.6.
- Los exámenes son iguales para todos.
- Prioridad de creación: la de 8.4, punto 7. Quita la referencia a México.

### 12. Niveles y unidades

- **12.2:** fila 7 → "2 escenas con sus 4 modos y, en B1–B2, 1 escena de ruta cada 2 unidades". Fila 4 → agrega "una sola palabra o expresión por entrada de vocabulario".
- **12.6 Nivel C (nuevo):** C1 y C2, 14 unidades por nivel. Video y pódcast mezclados. Cada unidad tiene **antes / durante (preguntas por minuto) / después**. Las partes abiertas se autoevalúan; el reconocimiento de voz queda para las escenas. Un script mensual revisa que los enlaces sigan vivos, y cada unidad tiene material de respaldo. En la ruta `estudios`: *abstracts* propios en B1–B2 y reales de acceso abierto en C1.

### 13. Localización

Agrega **13.6 Acentos y reconocimiento de voz:** antes de publicar la voz, validar el reconocimiento con hablantes de varias regiones (México, Río de la Plata, Caribe, Andes, España y otras), no con una sola voz. Así lo pide el requisito 10 del informe del piloto.

### 14. Tienda y recompensas

- **14.1:** la moneda son los **Verts**. 5 a 10 por bloque según el acierto, +10 por cumplir el día; repetir solo paga la mejora; los exámenes pagan 30 fijos. Referencias de precio: atuendo 40, peinado 25. Cada 10 unidades, 1 atuendo exclusivo. Los Verts se guardan como **libro de movimientos**, para no duplicarlos al importar un respaldo.
- **Ritmo:** 439 piezas (unos 14,730 Verts). Se liberan unas 7 a 8 piezas por cada 7 días de estudio, hasta llegar al 90 % el día 365.
- **Gratis siempre:** tonos de piel realistas, tipos de cuerpo y musculatura (5 niveles). Estilo anime solo en peinados, y originales.
- **14.2 Secciones:** Fondos · Tipografías · Atuendos y accesorios · Guarida. **Sin voces.**

### 15. Personajes

- **15.1:** musculatura en **5 niveles** (reemplaza el deslizador).
- **15.2 Asistente:** la persona elige **humano o criatura** (dragoncito, búho, zorro espíritu, gólem, robot, gota de tinta). Esqueleto *chibi* compartido. Ropa completa (torso y piernas). Personalidad según los estados de 16.3. **1 voz elegida de 4 al inicio** (grave, media, aguda, rasposa); cambia de tono con el estado.

### 18. Voces y audio

- **18.3:** agrega como candidatas con licencia CC0 encontradas en el piloto: Thorsten (alemán), Dmitri y Denis (ruso). Verificar cada ficha antes de usarlas.
- **18.5:** quita las voces de la Tienda. Cada personaje tiene una voz fija por idioma.
- **18.6:** agrega: los clips de Common Voice **nunca** se usan para voces sintéticas (sus términos lo prohíben).
- **18.8 Reconocimiento de voz (nuevo):** resumen del informe del piloto, con enlace a su sección 8 para el detalle:
  - Motor: vosk-browser 0.0.8, versión fijada, aislado detrás de `src/lib/speech/`. Riesgo de mantenimiento anotado.
  - **Modo limitado:** la gramática lleva solo las frases de la pregunta y `[unk]`. Sin palabras trampa.
  - Un modelo por idioma, bajo pedido (39 a 44 MB), servido desde la propia GitHub Pages. Los modelos no van en git: el workflow los descarga, verifica su SHA-256 e incluye su licencia.
  - La app guarda el worklet y los scripts para usarse sin conexión; la prueba de modo avión se repite en la app instalada.
  - Pendiente de medir en la app: primera descarga en el celular, modo avión, modo limitado en ruso y chino, más dispositivos y más regiones (13.6).

### 19. Guarida (nueva)

Cuarto sencillo al inicio. Se decora en una cuadrícula: arrastrar en PC, tocar en celular. 79 piezas en 9 tipos: paredes, tapices, pisos, ventanas, mesas con PC, asientos y puf, camas, repisas y decoración. Las piezas se ganan con Verts (sección 14).

### 20. Respaldo: exportar e importar (nueva)

- Aviso de que es una **opción extra** (los datos viven en el dispositivo).
- Mostrar la fecha de la **última exportación**.
- Aviso si se importa un **archivo viejo**.
- Los Verts se importan como libro de movimientos, sin duplicar.

### Anexo C · Escenas de ruta en inglés (nuevo)

Copia tal cual las tablas B1 y B2 de `pendientes-diseno.md` (ingeniería y estudios), marcando las ya escritas: `en-b1-02` y `en-b2-02`.

---

## Paso 3 · Escribir 🛑

Aplica los cambios con la herramienta de edición, **nunca con PowerShell**, para no dañar los acentos. Después:

- Busca texto dañado (`Ã`, `Â`, `â€`, `�`) en los archivos editados.
- Muéstrame el diff por sección.

## Paso 4 · Cerrar pendientes 🛑

- Al final de la especificación, agrega una tabla **"Cambios de la v2 a la v3"**: sección, qué cambió y de dónde salió.
- `pendientes-diseno.md`: deja una nota arriba ("Integrado en la especificación v3, fecha") y conserva solo lo que no se haya integrado, si queda algo. La historia queda en git.
- Si `CLAUDE.md` cita secciones o la versión de la especificación, actualízalo.

## Paso 5 · Commit y push 🛑

- Commit con los documentos cambiados.
- Antes del push, muestra `git log origin/main..main --oneline --stat`. Solo documentos.
- Con aprobación: `git push origin main`, sin `--tags`.

## Terminado cuando

- [ ] La especificación dice "Versión 3" y tiene la tabla de cambios.
- [ ] Las contradicciones del Paso 1 quedaron resueltas o anotadas como pendientes.
- [ ] `pendientes-diseno.md` apunta a la v3.
- [ ] Ningún archivo tiene texto dañado ni datos personales.
