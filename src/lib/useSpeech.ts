import { useCallback, useEffect, useRef, useState } from 'react'

// Tipos mínimos da Web Speech API (não fazem parte do lib.dom de todos os TypeScript).
interface RecognitionResult extends ArrayLike<{ transcript: string }> {
  isFinal: boolean
}
interface RecognitionEvent {
  resultIndex: number
  results: ArrayLike<RecognitionResult>
}
interface Recognition {
  lang: string
  continuous: boolean
  interimResults: boolean
  maxAlternatives: number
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
 * No Chrome do Android a escuta contínua devolve a mesma frase várias vezes, em pedaços
 * ("1", "1" e só depois "112"): lá ouve-se uma frase de cada vez e recomeça sozinho.
 */
const oneShot = typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent)

/** As leituras de um resultado (até 5), sem vazias nem repetidas. */
export function alternatives(res: ArrayLike<{ transcript: string }>): string[] {
  const out: string[] = []
  for (let i = 0; i < res.length; i++) {
    const t = res[i]?.transcript?.trim()
    if (t && !out.includes(t)) out.push(t)
  }
  return out
}

/**
 * Ditado por voz em pt-PT (Web Speech API, grátis: o reconhecimento é feito pelo browser).
 * Chama onText uma vez por frase, com as leituras possíveis (a mais provável primeiro);
 * continua a ouvir até se tocar outra vez.
 */
export function useSpeech(onText: (alternatives: string[]) => void) {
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
    r.continuous = !oneShot
    r.interimResults = false
    r.maxAlternatives = 5
    // Cada resultado final entra uma só vez, mesmo que o browser volte a mandar os anteriores
    // (resultIndex errado). No modo de uma frase fica só o último, entregue no fim.
    let done = 0
    let last: string[] | null = null
    r.onresult = (e) => {
      for (let i = Math.max(e.resultIndex, done); i < e.results.length; i++) {
        const res = e.results[i]
        if (!res.isFinal) continue
        done = i + 1
        const alts = alternatives(res)
        if (!alts.length) continue
        if (oneShot) last = alts
        else cb.current(alts)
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
      if (last) cb.current(last)
      last = null
      done = 0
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
