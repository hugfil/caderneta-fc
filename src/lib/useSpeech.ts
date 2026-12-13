import { useCallback, useEffect, useRef, useState } from 'react'

// Tipos mínimos da Web Speech API (não fazem parte do lib.dom de todos os TypeScript).
interface RecognitionResult {
  isFinal: boolean
  0: { transcript: string }
}
interface RecognitionEvent {
  resultIndex: number
  results: ArrayLike<RecognitionResult>
}
interface Recognition {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((e: RecognitionEvent) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}
type RecognitionCtor = new () => Recognition

function getCtor(): RecognitionCtor | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as {
    SpeechRecognition?: RecognitionCtor
    webkitSpeechRecognition?: RecognitionCtor
  }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

/** O botão do microfone só aparece se o browser suportar ditado (Chrome, Edge, Safari). */
export const speechSupported = getCtor() !== null

/**
 * Ditado por voz em pt-PT (Web Speech API, grátis: o reconhecimento é feito pelo browser).
 * Chama onText com cada frase final reconhecida; continua a ouvir até se tocar outra vez.
 */
export function useSpeech(onText: (text: string) => void) {
  const [listening, setListening] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const rec = useRef<Recognition | null>(null)
  const want = useRef(false)
  const cb = useRef(onText)
  useEffect(() => {
    cb.current = onText
  }, [onText])

  const stop = useCallback(() => {
    want.current = false
    rec.current?.stop()
    setListening(false)
  }, [])

  const start = useCallback(() => {
    const Ctor = getCtor()
    if (!Ctor) return
    setError(null)
    const r = new Ctor()
    r.lang = 'pt-PT'
    r.continuous = true
    r.interimResults = false
    r.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i]
        if (res.isFinal) cb.current(res[0].transcript)
      }
    }
    r.onerror = (e) => {
      if (e.error === 'no-speech' || e.error === 'aborted') return
      want.current = false
      setError(
        e.error === 'not-allowed' || e.error === 'service-not-allowed'
          ? 'Sem acesso ao microfone. Autoriza-o nas definições do browser.'
          : e.error === 'network'
            ? 'O ditado precisa de rede.'
            : 'O ditado parou. Toca no microfone para tentar outra vez.',
      )
    }
    // Alguns browsers param ao fim de uns segundos de silêncio: recomeça enquanto estiver ligado.
    r.onend = () => {
      if (want.current) {
        try {
          r.start()
          return
        } catch {
          /* já a correr ou bloqueado */
        }
      }
      setListening(false)
    }
    rec.current = r
    want.current = true
    try {
      r.start()
      setListening(true)
    } catch {
      want.current = false
      setError('Não foi possível ligar o microfone.')
    }
  }, [])

  useEffect(() => () => stop(), [stop])

  return { listening, error, start, stop, toggle: listening ? stop : start }
}
