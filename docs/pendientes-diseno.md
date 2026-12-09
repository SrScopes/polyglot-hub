# Pendientes de diseño

Notas del chat de diseño. Lo que está aquí se decidió pero aún no está en la especificación (v3 pendiente).

## Decisiones ya tomadas hoy (8 dic 2026)
- Verts: 5–10 por bloque según acierto (+10 por cumplir el día); repetir solo paga la mejora; exámenes pagan 30 fijos.
- Tienda: 439 piezas, ~14,730 Verts; libera ~7–8 piezas por cada 7 días de estudio hasta el 90% en el día 365; cada 10 unidades = 1 atuendo exclusivo.
- Gratis siempre: tonos de piel realistas, tipos de cuerpo y musculatura (5 niveles).
- Anime: solo peinados (originales).
- Asistente: el usuario elige humano o criatura (dragoncito, búho, zorro espíritu, gólem, robot, gota de tinta); esqueleto *chibi* compartido; ropa completa (torso y piernas); personalidad por estados; 1 voz elegida de 4 al inicio (grave, media, aguda, rasposa), cambia con el estado; sale "voces" de la tienda.
- Guarida: cuarto sencillo al inicio; cuadrícula (arrastrar en PC, tocar en celular); 79 piezas en 9 tipos (paredes, tapices, pisos, ventanas, mesas con PC, asientos/puf, camas, repisas, decoración).
- Exportar/importar: aviso de "opción extra" + última exportación + aviso de archivo viejo; Verts como libro de movimientos para no duplicar.
- Rutas: A1 universal; A2 solo vocabulario; B1–B2 escena de ruta cada 2 unidades; 1 ruta principal + 1 secundaria; 14 rutas (10 áreas + viajes, cultura, estudios y posgrado, general); exámenes iguales para todos.
- Nivel C: incluido. C1 y C2, 14 unidades por nivel, video y pódcast mezclados; unidad = antes / durante (preguntas por minuto) / después; partes abiertas con autoevaluación; script mensual que revisa enlaces + material de respaldo.

## Escenas de ruta en inglés (aprobadas, historia continua)
Ya escritas: Ingeniería B1-U2 (en-b1-02) y Estudios B2-U2 (en-b2-02).

### B1
| U | Gramática | Ingeniería | Estudios |
|---|---|---|---|
| 2 | Presente perfecto | Primer día: el residente te pregunta qué has hecho | Entrevista de admisión (ya existe) |
| 4 | Pasado continuo | Reporte de incidente sin heridos | Le explicas a tu asesor qué investigabas cuando cambió tu tema |
| 6 | Condicional 1 | Negocias con un proveedor | Pides una prórroga |
| 8 | Condicional 2 | Junta de diseño | Seminario |
| 10 | Pasiva básica | Visita del inspector | Describes tu metodología |
| 12 | Relativas | Explicas planos a un cliente | Presentas un artículo |

### B2
| U | Gramática | Ingeniería | Estudios |
|---|---|---|---|
| 2 | Condicional 3 y mixtos | Junta de obra con Laura Chen (ya existe) | Preguntas del comité de tesis |
| 4 | Pasiva avanzada | Informe de grietas | Resumes un *abstract* |
| 6 | Estilo indirecto | Le reportas a tu jefe lo que dijo el cliente | Resumes lo que dijo el revisor |
| 8 | Causativo | Mandar probar la losa | Certificar documentos |
| 10 | *Hedging* | Presentas riesgos sin prometer de más | Discutes resultados en un congreso |
| 12 | *Phrasal verbs* | Llamada informal con el capataz | *Networking* en un congreso |

- A2: unidad "Mi trabajo / mis estudios", ~40 palabras por ruta.
- Estudios: más lectura; *abstracts* propios en B1–B2, reales de acceso abierto en C1.

## Pendiente de actualizar en la especificación (v3)
- La sección 12.2 dice "1 escena de pista por unidad"; lo decidido es 1 cada 2 unidades.
- Agregar Verts, tienda, guarida, asistente, voces, rutas y nivel C.

## Decisión 8 dic 2026 (noche): reconocimiento de voz
- Opción A elegida: motor de reconocimiento propio dentro de la app (Vosk vía WebAssembly u otro equivalente), sin internet, en PC y celular.
- Modelos de unos 50 MB por idioma, descargados una vez y solo de los idiomas activos.
- Vocabulario limitado a las opciones de la escena, calibrado para no "perdonar" errores de pronunciación.
- Antes de integrar: piloto comparando candidatos (vosk-browser, Vosklet, sherpa-onnx WASM), con licencia, mantenimiento, peso, velocidad y precisión.
- "Permitir reconocimiento por internet" queda como respaldo opcional.
- B (app nativa con Capacitor/Tauri) queda como etapa futura; revisar la verificación de desarrolladores de Android antes de decidir.
- Las escenas usan "unit" como orden dentro del idioma; en v3 separar orden, unidad del temario y ruta.
- Regla de contenido: una sola palabra o expresión por entrada de vocabulario.

## Pendiente de contenido (Etapa 1, Paso 5)
- Variantes por forma gramatical dentro de las escenas: mostrar "Bauingenieurin" como respuesta principal a quien practica formas femeninas, con su traducción ("Soy ingeniera civil.").
- Hoy "accept" mezcla paráfrasis y variantes de género; al implementar formas gramaticales, separarlas.
- Escenas nuevas: incluir las dos formas en "accept" cuando el idioma lo pida.

## Estado al 8 dic 2026, 23:35
- Etapa 0 (publicación) y Etapa 1 (perfil, bienvenida, rutas, planificador por minutos, Mis errores) terminadas y publicadas.
- Siguiente: piloto de voz (reconocimiento sin internet) y especificación v3.
- Nota para la Etapa 4: los errores de origen "habla" pueden ser fallas del reconocimiento; tratarlos aparte en el refuerzo.
- Nota técnica: el archivo principal pasa de 500 kB; dividir el código (code splitting) al llegar voz y arte.
