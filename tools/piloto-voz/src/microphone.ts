export interface Capture {
  sampleRate: number
  /** Deja de escuchar y devuelve todo lo grabado. */
  stop(): Float32Array
}

export interface CaptureOptions {
  onChunk: (samples: Float32Array) => void
  /** Se llama una vez, cuando después de hablar hay `silenceMs` de silencio. */
  onSilence: () => void
  silenceMs: number
}

/** Volumen (RMS) a partir del cual se considera que hay voz. */
const VOICE_LEVEL = 0.015

export async function startCapture({ onChunk, onSilence, silenceMs }: CaptureOptions): Promise<Capture> {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
  })
  const context = new AudioContext()
  await context.audioWorklet.addModule(new URL('/captura-worklet.js', location.href))
  const source = context.createMediaStreamSource(stream)
  const node = new AudioWorkletNode(context, 'captura')
  source.connect(node)

  const chunks: Float32Array[] = []
  let hasSpoken = false
  let lastVoiceAt = 0
  let hasWarned = false
  node.port.onmessage = ({ data }: MessageEvent<Float32Array>) => {
    chunks.push(data)
    onChunk(data)
    const level = Math.sqrt(data.reduce((sum, value) => sum + value * value, 0) / data.length)
    const now = performance.now()
    if (level >= VOICE_LEVEL) {
      hasSpoken = true
      lastVoiceAt = now
    } else if (hasSpoken && !hasWarned && now - lastVoiceAt >= silenceMs) {
      hasWarned = true
      onSilence()
    }
  }

  return {
    sampleRate: context.sampleRate,
    stop: () => {
      node.port.onmessage = null
      source.disconnect()
      stream.getTracks().forEach((track) => track.stop())
      void context.close()
      const all = new Float32Array(chunks.reduce((total, chunk) => total + chunk.length, 0))
      let offset = 0
      for (const chunk of chunks) {
        all.set(chunk, offset)
        offset += chunk.length
      }
      return all
    },
  }
}
