import { useEffect, useRef, useState } from 'react'

type Status = 'idle' | 'recording' | 'done'

const ERRORS: Record<string, string> = {
  // Plain words: older users do not know the padlock in the address bar. There is always "Bỏ qua, ghi sau".
  NotAllowedError: 'Máy chưa cho ghi âm. Mẹ nhờ Lan bật giúp, hoặc bấm “Bỏ qua, ghi sau”.',
  NotFoundError: 'Máy này không có micro. Mẹ bấm “Bỏ qua, ghi sau” nhé.',
  SecurityError: 'Máy chưa cho ghi âm. Mẹ nhờ Lan bật giúp, hoặc bấm “Bỏ qua, ghi sau”.',
}

export function useRecorder() {
  const [status, setStatus] = useState<Status>('idle')
  const [url, setUrl] = useState<string | null>(null)
  const [seconds, setSeconds] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const rec = useRef<MediaRecorder | null>(null)
  const t0 = useRef(0)
  const tick = useRef<number | undefined>(undefined)

  useEffect(() => () => { clearInterval(tick.current); rec.current?.stream.getTracks().forEach((t) => t.stop()) }, [])
  useEffect(() => () => { if (url) URL.revokeObjectURL(url) }, [url])

  const start = async () => {
    setError(null)
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError('Trình duyệt này không ghi âm được. Mẹ bấm “Bỏ qua, ghi sau”, hoặc mở bằng Chrome.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mr = new MediaRecorder(stream)
      const chunks: Blob[] = []
      mr.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data) }
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop())
        clearInterval(tick.current)
        setSeconds(Math.max(1, Math.round((performance.now() - t0.current) / 1000)))
        setUrl(URL.createObjectURL(new Blob(chunks, { type: mr.mimeType || 'audio/webm' })))
        setStatus('done')
      }
      rec.current = mr
      t0.current = performance.now()
      setSeconds(0)
      tick.current = window.setInterval(() => setSeconds(Math.round((performance.now() - t0.current) / 1000)), 250)
      mr.start()
      setStatus('recording')
    } catch (e) {
      setError(ERRORS[(e as DOMException).name] ?? 'Không mở được micro. Mẹ thử lại, hoặc bấm “Bỏ qua, ghi sau”.')
    }
  }

  const stop = () => { if (rec.current?.state === 'recording') rec.current.stop() }
  const reset = () => { setUrl(null); setSeconds(0); setStatus('idle'); setError(null) }

  return { status, url, seconds, error, start, stop, reset }
}

export type Recorder = ReturnType<typeof useRecorder>
