let audio: AudioContext | null = null

/** Los navegadores solo permiten sonido si se prepara durante un toque o clic. */
export function prepareAlert() {
  try {
    audio ??= new AudioContext()
    void audio.resume()
  } catch {
    audio = null
  }
}

export function playFinishedAlert() {
  navigator.vibrate?.([200, 100, 200])
  if (!audio) return
  for (const [index, frequency] of [660, 880].entries()) {
    const start = audio.currentTime + index * 0.25
    const oscillator = audio.createOscillator()
    const gain = audio.createGain()
    oscillator.frequency.value = frequency
    gain.gain.setValueAtTime(0.2, start)
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.4)
    oscillator.connect(gain).connect(audio.destination)
    oscillator.start(start)
    oscillator.stop(start + 0.4)
  }
}
