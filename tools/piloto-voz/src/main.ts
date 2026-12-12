import type { Model } from 'vosk-browser'
import type { LanguageId } from '../../../src/lib/types'
import { appDecision, ruleDecision } from './decision'
import type { Decision, RecognitionMode, RuleDecision } from './decision'
import { coverage, processTrapFolder, processTrapNatives, trapFinderFor } from './medir-trampas'
import { startCapture } from './microphone'
import { countErrors, decodeClip, nativeDecision } from './natives'
import type { NativeList } from './natives'
import { ALL_PHRASES, choiceOf, phraseOfFile } from './phrases'
import type { Group, TestPhrase } from './phrases'
import { CHUNK, grammarFor, loadVoskModel, MODELS, recognizeRecording, startSession, UNKNOWN } from './vosk'
import { encodeWav, readWav } from './wav'

const ENGINE = 'vosk-browser 0.0.8'
/** Silencio, después de hablar, con el que el micrófono deja de escuchar (como la app, que lo toma de Ajustes). */
const SILENCE_MS = 1500

const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!
const deviceSelect = $<HTMLSelectElement>('#device')
const languageSelect = $<HTMLSelectElement>('#language')
const phraseSelect = $<HTMLSelectElement>('#phrase')

/** Equipo que procesa: pc o celular. Se recuerda en este navegador. */
deviceSelect.value = localStorage.getItem('piloto-voz-equipo') ?? (/Android|iPhone/i.test(navigator.userAgent) ? 'celular' : 'pc')
deviceSelect.addEventListener('change', () => localStorage.setItem('piloto-voz-equipo', deviceSelect.value))

let loaded: { language: LanguageId; model: Model } | null = null

const escape = (text: string) => text.replace(/[&<>"]/g, (letter) => `&#${letter.charCodeAt(0)};`)
const showHeard = (text: string) =>
  text ? escape(text).replaceAll(UNKNOWN, `<span class="unk">${UNKNOWN}</span>`) : '<em>(nada)</em>'

/** ¿Hizo lo que debía? A debe aceptarse; B, C y X no. */
function isExpected(group: Group, decision: Decision): boolean {
  const accepted = decision === 'correcto' || decision === 'rama'
  return group === 'A' ? decision === 'correcto' : !accepted
}

interface Attempt {
  fecha: string
  equipo: string
  motor: string
  modelo: string
  idioma: LanguageId
  fuente: 'microfono' | 'archivo'
  carpeta: string | null
  archivo: string
  frase: string
  grupo: Group
  /** Vocabulario técnico: se reporta aparte, fuera del porcentaje de su grupo. */
  tecnica: boolean
  modo: RecognitionMode
  entendio: string
  decisionApp: Decision
  decisionRegla: Decision
  noEntendido: string[]
  latenciaMs: number
  /** false si el motor no respondió tras el último pedazo de audio: esa latencia no vale. */
  respondio: boolean
  audioMs: number
}

async function evaluate(
  phrase: TestPhrase,
  mode: RecognitionMode,
  heard: string,
  extra: Pick<Attempt, 'fuente' | 'carpeta' | 'archivo' | 'latenciaMs' | 'respondio' | 'audioMs'>,
): Promise<Attempt & { rule: RuleDecision }> {
  const choice = choiceOf(phrase)
  const rule = ruleDecision(choice, heard, phrase.language, mode)
  const attempt: Attempt = {
    fecha: new Date().toISOString(),
    equipo: deviceSelect.value,
    motor: ENGINE,
    modelo: MODELS[phrase.language],
    idioma: phrase.language,
    frase: phrase.id,
    grupo: phrase.group,
    tecnica: phrase.technical ?? false,
    modo: mode,
    entendio: heard,
    decisionApp: appDecision(choice, heard, phrase.language),
    decisionRegla: rule.decision,
    noEntendido: rule.notUnderstood,
    ...extra,
    latenciaMs: Math.round(extra.latenciaMs),
    audioMs: Math.round(extra.audioMs),
  }
  await fetch('/api/resultados', { method: 'POST', body: JSON.stringify(attempt) })
  return { ...attempt, rule }
}

const mark = (group: Group, decision: Decision) =>
  `<span class="${isExpected(group, decision) ? 'ok' : 'bad'}">${decision}</span>`

function resultRow(attempt: Attempt) {
  return `<tr><td>${attempt.frase}</td><td>${attempt.grupo}</td><td>${attempt.modo}</td>
    <td>${showHeard(attempt.entendio)}</td><td>${mark(attempt.grupo, attempt.decisionApp)}</td>
    <td>${mark(attempt.grupo, attempt.decisionRegla)}${attempt.noEntendido.length ? `<br>no se entendió: ${escape(attempt.noEntendido.join(', '))}` : ''}</td>
    <td>${attempt.latenciaMs}</td></tr>`
}
const tableHead = '<tr><th>Frase</th><th>Grupo</th><th>Modo</th><th>Entendió</th><th>App</th><th>Con regla [unk]</th><th>Latencia ms</th></tr>'

// ——— 1 · Modelo ———

async function loadModel(language: LanguageId) {
  const status = $('#model-status')
  loaded?.model.terminate()
  loaded = null
  status.textContent = 'Cargando…'
  const notes: { modelo: string; tarBytes: number; tarSha256: string }[] = await (await fetch('/api/modelos')).json()
  const note = notes.find((item) => item.modelo === MODELS[language])
  const { model, loadMs } = await loadVoskModel(language)
  loaded = { language, model }
  status.innerHTML = `${MODELS[language]} · <strong>${((note?.tarBytes ?? 0) / 1024 / 1024).toFixed(1)} MB</strong> ·
    cargó en <strong>${(loadMs / 1000).toFixed(1)} s</strong><br><small>SHA-256 ${note?.tarSha256 ?? '?'}</small>`
  const phrases = ALL_PHRASES.filter((phrase) => phrase.language === language)
  phraseSelect.innerHTML = phrases
    .map((phrase) => `<option value="${phrase.id}">${phrase.group} · ${phrase.id}${phrase.technical ? ' (vocabulario técnico)' : ''}</option>`)
    .join('')
  $('#mic-section').hidden = phrases.length === 0
  $('#file-section').hidden = phrases.length === 0
  showPhrase()
  return { loadMs, model }
}

$('#load').addEventListener('click', () => {
  loadModel(languageSelect.value as LanguageId).catch((error: unknown) => {
    $('#model-status').textContent = `No cargó: ${String(error)}`
  })
})

// ——— 2 · Micrófono ———

const currentPhrase = () => ALL_PHRASES.find((phrase) => phrase.id === phraseSelect.value)

function showPhrase() {
  const phrase = currentPhrase()
  $('#phrase-card').innerHTML = phrase
    ? `<p lang="${phrase.language}"><strong>Di:</strong> ${escape(phrase.say)}</p>${phrase.howTo ? `<p><strong>Cómo equivocarte:</strong> ${escape(phrase.howTo)}</p>` : ''}`
    : ''
  $('#live').setAttribute('lang', phrase?.language ?? 'en')
}
phraseSelect.addEventListener('change', showPhrase)

let stopRecording: (() => void) | null = null

$('#record').addEventListener('click', async () => {
  const phrase = currentPhrase()
  if (!phrase || !loaded || stopRecording) return
  const mode = $<HTMLSelectElement>('#mic-mode').value as RecognitionMode
  const live = $('#live')
  const output = $('#mic-result')
  output.innerHTML = ''
  live.textContent = 'Escuchando…'
  let session: ReturnType<typeof startSession> | null = null
  try {
    let stop!: () => void
    const finished = new Promise<void>((resolve) => (stop = resolve))
    const capture = await startCapture({ onChunk: (samples) => session?.feed(samples), onSilence: stop, silenceMs: SILENCE_MS })
    session = startSession(loaded.model, capture.sampleRate, mode === 'limitado' ? grammarFor(choiceOf(phrase)) : undefined)
    session.onPartial((text) => (live.textContent = text))
    stopRecording = stop
    $<HTMLButtonElement>('#stop').disabled = false
    $<HTMLButtonElement>('#record').disabled = true
    await finished

    const samples = capture.stop()
    const heard = await session.finish()
    const audioMs = (samples.length / capture.sampleRate) * 1000
    await fetch(`/api/grabaciones/${deviceSelect.value}/${phrase.id}`, {
      method: 'PUT',
      body: encodeWav({ samples, sampleRate: capture.sampleRate }),
    })
    const attempt = await evaluate(phrase, mode, heard.text, {
      fuente: 'microfono',
      carpeta: null,
      archivo: `${deviceSelect.value}/${phrase.id}.wav`,
      latenciaMs: heard.latencyMs,
      respondio: heard.answered,
      audioMs,
    })
    live.textContent = ''
    output.innerHTML = `<div class="table"><table>${tableHead}${resultRow(attempt)}</table></div>
      <p class="note">Grabación guardada en grabaciones/${deviceSelect.value}/${phrase.id}.wav</p>`
  } catch (error) {
    live.textContent = `No se pudo usar el micrófono: ${String(error)}`
  } finally {
    stopRecording = null
    $<HTMLButtonElement>('#stop').disabled = true
    $<HTMLButtonElement>('#record').disabled = false
  }
})
$('#stop').addEventListener('click', () => stopRecording?.())

// ——— 3 · Archivos ———

async function processFolder(folder: string) {
  if (!loaded) throw new Error('Primero carga un modelo.')
  const { language, model } = loaded
  const status = $('#file-status')
  const files: string[] = await (await fetch(`/api/audios/${folder}`)).json()
  const pending = files.flatMap((file) => {
    const phrase = phraseOfFile(file)
    return phrase?.language === language ? [{ file, phrase }] : []
  })
  const rows: Attempt[] = []
  const output = $('#file-result')
  output.innerHTML = ''
  for (const [index, { file, phrase }] of pending.entries()) {
    const path = folder === 'muestras' ? `/muestras/${file}` : `/grabaciones/${folder}/${file}`
    const audio = readWav(await (await fetch(path)).arrayBuffer())
    for (const mode of ['libre', 'limitado'] as const) {
      status.textContent = `${index + 1} de ${pending.length} · ${file} · ${mode}`
      const grammar = mode === 'limitado' ? grammarFor(choiceOf(phrase)) : undefined
      const heard = await recognizeRecording(model, audio.samples, audio.sampleRate, grammar)
      rows.push(
        await evaluate(phrase, mode, heard.text, {
          fuente: 'archivo',
          carpeta: folder,
          archivo: file,
          latenciaMs: heard.latencyMs,
          respondio: heard.answered,
          audioMs: (audio.samples.length / audio.sampleRate) * 1000,
        }),
      )
      output.innerHTML = `<div class="table"><table>${tableHead}${rows.map(resultRow).join('')}</table></div>`
    }
  }
  status.textContent = pending.length ? `Listo: ${rows.length} intentos guardados en grabaciones/resultados.jsonl.` : 'No hay audios de este idioma en esa carpeta.'
  return rows
}

$('#process').addEventListener('click', () => {
  processFolder($<HTMLSelectElement>('#folder').value).catch((error: unknown) => {
    $('#file-status').textContent = `Error: ${String(error)}`
  })
})

// ——— 4 · Voces nativas (solo en la PC: scripts/probar.mjs nativos <conjunto>) ———

interface NativeAttempt {
  fecha: string
  equipo: string
  motor: string
  modelo: string
  conjunto: string
  tipo: NativeList['tipo']
  idioma: LanguageId
  archivo: string
  /** Siempre libre: el motor escucha cualquier cosa. */
  modo: 'libre'
  unidad: 'palabra' | 'caracter'
  errores: number
  total: number
  decisionApp: Decision
  entendio: string
  latenciaMs: number
  respondio: boolean
  audioMs: number
}

async function processNatives(set: string): Promise<{ loadMs: number; rows: NativeAttempt[] }> {
  const list: NativeList = await (await fetch(`/nativos/${encodeURIComponent(set)}/lista.json`)).json()
  const { loadMs } = await loadModel(list.idioma)
  if (!loaded) throw new Error('No cargó el modelo.')
  const { model } = loaded
  const status = $('#file-status')
  const rows: NativeAttempt[] = []
  for (const [index, clip] of list.clips.entries()) {
    status.textContent = `${index + 1} de ${list.clips.length} · ${clip.archivo}`
    const audio = await decodeClip(await (await fetch(`/nativos/${encodeURIComponent(set)}/${encodeURIComponent(clip.archivo)}`)).arrayBuffer())
    const heard = await recognizeRecording(model, audio.samples, audio.sampleRate)
    const attempt: NativeAttempt = {
      fecha: new Date().toISOString(),
      equipo: deviceSelect.value,
      motor: ENGINE,
      modelo: MODELS[list.idioma],
      conjunto: list.conjunto,
      tipo: list.tipo,
      idioma: list.idioma,
      archivo: clip.archivo,
      modo: 'libre',
      unidad: list.idioma === 'zh' ? 'caracter' : 'palabra',
      ...countErrors(clip.frase, heard.text, list.idioma),
      decisionApp: nativeDecision(clip.frase, heard.text, list.idioma),
      entendio: heard.text,
      latenciaMs: Math.round(heard.latencyMs),
      respondio: heard.answered,
      audioMs: Math.round((audio.samples.length / audio.sampleRate) * 1000),
    }
    await fetch('/api/nativos/resultados', { method: 'POST', body: JSON.stringify(attempt) })
    rows.push(attempt)
  }
  status.textContent = `Listo: ${rows.length} clips nativos en nativos/resultados.jsonl.`
  return { loadMs, rows }
}

// ——— Prueba automática (scripts/probar.mjs): ?auto=muestras ———

const page = window as typeof window & { __result?: Promise<unknown> }
const params = new URLSearchParams(location.search)
const auto = params.get('auto')
if (auto) {
  page.__result = (async () => {
    // false en GitHub Pages: sin encabezados COOP/COEP no hay SharedArrayBuffer, y el motor debe funcionar igual.
    const isolated = window.crossOriginIsolated
    if (auto === 'nativos') {
      const { loadMs, rows } = await processNatives(params.get('conjunto') ?? '')
      return { loadMs: Math.round(loadMs), chunk: CHUNK, crossOriginIsolated: isolated, natives: rows }
    }
    // Palabras trampa (docs/piloto-voz-trampas.md): resultados aparte de los del Paso 4.
    const status = (text: string) => ($('#file-status').textContent = text)
    if (auto === 'cobertura') {
      const language = (params.get('idioma') ?? 'en') as LanguageId
      return { coverage: coverage(language, await trapFinderFor(language)) }
    }
    if (auto === 'trampas') {
      const language = (params.get('idioma') ?? 'en') as LanguageId
      const { loadMs, model } = await loadModel(language)
      const trapRows = await processTrapFolder(model, language, params.get('carpeta') ?? 'pc', deviceSelect.value, status)
      return { loadMs: Math.round(loadMs), trapRows }
    }
    if (auto === 'trampas-nativos') {
      const list: NativeList = await (await fetch(`/nativos/${encodeURIComponent(params.get('conjunto') ?? '')}/lista.json`)).json()
      const { loadMs, model } = await loadModel(list.idioma)
      const trapRows = await processTrapNatives(model, list, deviceSelect.value, status)
      return { loadMs: Math.round(loadMs), trapRows }
    }
    const { loadMs } = await loadModel((params.get('idioma') ?? 'en') as LanguageId)
    const rows = auto === 'carga' ? [] : await processFolder(auto)
    return { loadMs: Math.round(loadMs), chunk: CHUNK, crossOriginIsolated: isolated, rows }
  })().catch((error: unknown) => ({ error: String(error) }))
}
