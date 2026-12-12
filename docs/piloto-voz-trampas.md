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

*(Se completa con la medición.)*

## 4. Resultados

*(Pendiente.)*

- Las falsas alarmas se miden con todos los contrastes.
- La detección solo se puede medir con los contrastes que aparecen en las grabaciones del grupo C. Los demás quedan como
  **«sin datos de detección»**.
- Los clips nativos de inglés son del sur de EE. UU., donde algunas vocales suenan casi igual. Una falsa alarma en un
  contraste de vocales puede venir del acento y no del motor.

## 5. Requisitos antes de usarlo en la app

1. **Validar con hablantes de varias regiones antes de publicar la voz**, no solo con la voz del usuario: México, Río de
   la Plata, Caribe, Andes, España y otras. También va en la sección 8 del informe del Paso 5.
2. **Región en el perfil.** Para activar solo los contrastes de cada persona, `profile` necesita un dato **opcional** de
   región (`null` si no se responde). Es un cambio de esquema: sube `SCHEMA_VERSION` y lleva un paso en `migrate()` con
   su prueba de datos viejos escritos tal cual.
3. Activar contrastes por **errores repetidos**, además de por región, necesita una regla que defina «repetido». Queda
   por decidir.
