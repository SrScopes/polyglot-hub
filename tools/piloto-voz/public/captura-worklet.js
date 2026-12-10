// Junta el audio del micrófono en pedazos de 4096 muestras y los manda al hilo principal.
class Capture extends AudioWorkletProcessor {
  constructor() {
    super()
    this.buffer = new Float32Array(4096)
    this.filled = 0
  }

  process(inputs) {
    const channel = inputs[0]?.[0]
    if (!channel) return true
    let offset = 0
    while (offset < channel.length) {
      const count = Math.min(channel.length - offset, this.buffer.length - this.filled)
      this.buffer.set(channel.subarray(offset, offset + count), this.filled)
      this.filled += count
      offset += count
      if (this.filled === this.buffer.length) {
        this.port.postMessage(this.buffer)
        this.buffer = new Float32Array(4096)
        this.filled = 0
      }
    }
    return true
  }
}

registerProcessor('captura', Capture)
