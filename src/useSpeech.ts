import { useRef, useState } from 'react'

type Rec = {
  lang: string; interimResults: boolean; maxAlternatives: number
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
  start(): void; abort(): void
}
type RecCtor = new () => Rec

const Ctor: RecCtor | undefined =
  typeof window !== 'undefined' ? ((window as unknown as Record<string, RecCtor>).SpeechRecognition ?? (window as unknown as Record<string, RecCtor>).webkitSpeechRecognition) : undefined

export const canListen = Boolean(Ctor)

const ERRORS: Record<string, string> = {
  'not-allowed': 'Máy chưa cho dùng micro. Cho phép micro rồi thử lại.',
  'no-speech': 'Chưa nghe thấy gì. Bấm và nói lại nhé.',
  network: 'Nhận giọng nói cần mạng. Thử lại nhé.',
}

// One Vietnamese utterance per call; onText gets the final transcript.
export function useSpeech() {
  const [listening, setListening] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const rec = useRef<Rec | null>(null)

  const listen = (onText: (text: string) => void) => {
    if (!Ctor) { setError('Trình duyệt này không nhận giọng nói. Hãy bấm Có hoặc Không.'); return }
    rec.current?.abort()
    const r = new Ctor()
    r.lang = 'vi-VN'
    r.interimResults = false
    r.maxAlternatives = 1
    let got = ''
    r.onresult = (e) => { got = Array.from(e.results).map((x) => x[0].transcript).join(' ').trim() }
    r.onerror = (e) => setError(ERRORS[e.error] ?? 'Không nghe được, thử lại nhé.')
    r.onend = () => { setListening(false); rec.current = null; if (got) onText(got) }
    setError(null)
    setListening(true)
    rec.current = r
    r.start()
  }

  const cancel = () => { rec.current?.abort(); setListening(false) }

  return { listening, error, listen, cancel, clearError: () => setError(null) }
}
