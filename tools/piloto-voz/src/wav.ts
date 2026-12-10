export interface Audio {
  samples: Float32Array
  sampleRate: number
}

/** WAV PCM de 16 bits, un canal. */
export function encodeWav({ samples, sampleRate }: Audio): ArrayBuffer {
  const buffer = new ArrayBuffer(44 + samples.length * 2)
  const view = new DataView(buffer)
  const write = (offset: number, text: string) => [...text].forEach((letter, index) => view.setUint8(offset + index, letter.charCodeAt(0)))
  write(0, 'RIFF')
  view.setUint32(4, 36 + samples.length * 2, true)
  write(8, 'WAVE')
  write(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  write(36, 'data')
  view.setUint32(40, samples.length * 2, true)
  samples.forEach((value, index) => view.setInt16(44 + index * 2, Math.max(-1, Math.min(1, value)) * 0x7fff, true))
  return buffer
}

/** Lee un WAV PCM de 16 bits. Si tiene dos canales, usa el primero. Las muestras quedan entre -1 y 1. */
export function readWav(buffer: ArrayBuffer): Audio {
  const view = new DataView(buffer)
  const tag = (offset: number) => String.fromCharCode(...new Uint8Array(buffer, offset, 4))
  if (tag(0) !== 'RIFF' || tag(8) !== 'WAVE') throw new Error('No es un archivo WAV.')
  let offset = 12
  let channels = 1
  let sampleRate = 16000
  let bits = 16
  while (offset + 8 <= view.byteLength) {
    const id = tag(offset)
    const size = view.getUint32(offset + 4, true)
    const body = offset + 8
    if (id === 'fmt ') {
      if (view.getUint16(body, true) !== 1) throw new Error('El WAV no es PCM.')
      channels = view.getUint16(body + 2, true)
      sampleRate = view.getUint32(body + 4, true)
      bits = view.getUint16(body + 14, true)
    } else if (id === 'data') {
      if (bits !== 16) throw new Error('El WAV no es de 16 bits.')
      const count = Math.floor(size / 2 / channels)
      const samples = new Float32Array(count)
      for (let index = 0; index < count; index += 1) {
        samples[index] = view.getInt16(body + index * 2 * channels, true) / 0x8000
      }
      return { samples, sampleRate }
    }
    offset = body + size + (size % 2)
  }
  throw new Error('El WAV no tiene audio.')
}
