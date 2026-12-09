import { useCallback, useEffect, useRef, useState } from 'react'
import { useAppData } from '../hooks'
import type { LanguageId } from '../types'
import { getRecognitionStatus, installLocalRecognition, listen, ListenError } from './recognition'
import type { Listening, RecognitionStatus } from './recognition'
import { stopSpeaking } from './speak'

/** Estado del micrófono para un idioma, compartido por la prueba de Ajustes y el modo Hablar. */
export function useListening(language: LanguageId, onHeard: (heard: string[]) => void) {
  const { allowOnlineRecognition, silenceSeconds } = useAppData().device
  /** null mientras se averigua. */
  const [status, setStatus] = useState<RecognitionStatus | null>(null)
  const [isListening, setIsListening] = useState(false)
  /** Lo que se va entendiendo mientras se habla. */
  const [liveText, setLiveText] = useState('')
  const [isInstalling, setIsInstalling] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const listeningRef = useRef<Listening | null>(null)
  const onHeardRef = useRef(onHeard)
  useEffect(() => {
    onHeardRef.current = onHeard
  })

  useEffect(() => {
    let isCurrent = true
    setStatus(null)
    setError(null)
    void getRecognitionStatus(language, allowOnlineRecognition).then((next) => {
      if (isCurrent) setStatus(next)
    })
    return () => {
      isCurrent = false
      listeningRef.current?.cancel()
      listeningRef.current = null
      setIsListening(false)
    }
  }, [language, allowOnlineRecognition])

  const start = useCallback(async () => {
    if ((status !== 'local' && status !== 'online') || listeningRef.current) return
    // Si no se calla, el micrófono escucharía a la propia app.
    stopSpeaking()
    setError(null)
    setLiveText('')
    let listening: Listening | null = null
    try {
      listening = listen({ language, mode: status, silenceMs: silenceSeconds * 1_000, onProgress: setLiveText })
      listeningRef.current = listening
      setIsListening(true)
      const heard = await listening.heard
      if (listeningRef.current === listening) onHeardRef.current(heard)
    } catch (reason) {
      if (listeningRef.current === listening) {
        setError(reason instanceof ListenError ? reason.message : 'No se pudo usar el micrófono.')
      }
    } finally {
      if (listeningRef.current === listening) {
        listeningRef.current = null
        setIsListening(false)
      }
    }
  }, [language, status, silenceSeconds])

  const install = useCallback(async () => {
    setIsInstalling(true)
    setError(null)
    const isInstalled = await installLocalRecognition(language)
    setIsInstalling(false)
    if (isInstalled) setStatus(await getRecognitionStatus(language, allowOnlineRecognition))
    else setError('No se pudo descargar. Revisa tu conexión e inténtalo de nuevo.')
  }, [language, allowOnlineRecognition])

  const finish = useCallback(() => listeningRef.current?.finish(), [])

  return { status, isListening, liveText, isInstalling, error, start, finish, install }
}
