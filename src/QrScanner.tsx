import { useEffect, useRef, useState } from 'react'

type Detector = { detect(src: HTMLVideoElement): Promise<{ rawValue: string }[]> }
type DetectorCtor = new (o: { formats: string[] }) => Detector
const BD = (window as unknown as { BarcodeDetector?: DetectorCtor }).BarcodeDetector
export const canScanQr = Boolean(BD) && Boolean(navigator.mediaDevices?.getUserMedia)

// Live camera QR reading where the browser can decode (Chrome on Android); otherwise the sample QRs are used.
export function QrScanner({ onText, demoScanning }: { onText: (text: string) => void; demoScanning: boolean }) {
  const video = useRef<HTMLVideoElement | null>(null)
  const [on, setOn] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    if (!on || !BD) return
    let stop = false
    let stream: MediaStream | null = null
    const det = new BD({ formats: ['qr_code'] })
    ;(async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        if (stop) return
        video.current!.srcObject = stream
        await video.current!.play()
        while (!stop) {
          const codes = await det.detect(video.current!).catch(() => [])
          if (codes[0]?.rawValue) { stop = true; onText(codes[0].rawValue); break }
          await new Promise((r) => setTimeout(r, 300))
        }
      } catch {
        setErr('Máy chưa cho dùng camera. Cho phép camera rồi thử lại, hoặc dùng mã mẫu bên dưới.')
        setOn(false)
      }
    })()
    return () => { stop = true; stream?.getTracks().forEach((t) => t.stop()) }
  }, [on, onText])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }}>
      <div className="qr-box" aria-label={on ? 'Đang quét bằng camera' : 'Khung quét mã QR'}>
        {on ? <video ref={video} muted playsInline style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          : <SampleQr />}
        <span className="qr-corner tl" /><span className="qr-corner tr" /><span className="qr-corner bl" /><span className="qr-corner br" />
        {(on || demoScanning) && <span className="qr-line" />}
      </div>
      {demoScanning ? <p className="mu" aria-live="polite">Đang quét mã…</p>
        : canScanQr ? <button className="btn o" style={{ minHeight: 52, fontSize: 17 }} onClick={() => { setErr(null); setOn(!on) }}>{on ? 'Tắt camera' : 'Bật camera để quét'}</button>
        : <p className="mu" style={{ fontSize: 14, textAlign: 'center' }}>Trình duyệt này chưa quét mã trực tiếp được. Dùng mã mẫu bên dưới nhé.</p>}
      {err && <p className="err">{err}</p>}
    </div>
  )
}

// Decorative QR-looking pattern for the sample (not a real code).
function SampleQr() {
  const cells: [number, number][] = []
  for (let y = 0; y < 21; y++) for (let x = 0; x < 21; x++) {
    const finder = (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13)
    if (!finder && ((x * 7 + y * 13 + x * y) % 5 < 2)) cells.push([x, y])
  }
  const finder = (x: number, y: number) => (
    <g key={`${x}-${y}`}><rect x={x} y={y} width={7} height={7} fill="#1F1A24" /><rect x={x + 1} y={y + 1} width={5} height={5} fill="#fff" /><rect x={x + 2} y={y + 2} width={3} height={3} fill="#1F1A24" /></g>
  )
  return (
    <svg viewBox="-2 -2 25 25" width="100%" height="100%" aria-hidden="true" style={{ background: '#fff' }}>
      {cells.map(([x, y]) => <rect key={`${x}.${y}`} x={x} y={y} width={1} height={1} fill="#1F1A24" />)}
      {finder(0, 0)}{finder(14, 0)}{finder(0, 14)}
    </svg>
  )
}
