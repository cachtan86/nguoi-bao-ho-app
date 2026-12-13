import { useEffect, useRef, useState, type ReactNode } from 'react'
import * as I from './icons'

export const SPLASH_MS = 1300

type Splash = { title: string; sub: string; icon: ReactNode }

// The team's chibi holding its shield, in place of abstract icons on protect / safe screens (Sơn 30/11).
type Pose = 'dung' | 'bay' | 'chay' | 'nam' | 'ong'
// The lying-down dog is wide (280×240), so it gets a wider, shorter box to show at the same visual size.
export const ChibiHero = ({ pose = 'dung', size = 150 }: { pose?: Pose; size?: number }) => {
  const w = pose === 'nam' ? Math.round(size * 1.3) : size
  const h = pose === 'nam' ? Math.round(size * 1.1) : size
  return <img src={`/chibi-${pose}.webp`} alt="" className="chibi-hero" width={w} height={h} style={{ width: w, height: h }} />
}

// Fills an empty stretch of a screen with the chibi. It takes the spacer's place and hides itself
// when the gap is too small (small phone, open keyboard), so it never pushes buttons off screen.
export const ChibiFill = ({ pose = 'dung' }: { pose?: Pose }) => (
  <div className="sp chibi-fill" aria-hidden="true"><img src={`/chibi-${pose}.webp`} alt="" /></div>
)

// The team's own chibi mascot running back and forth along the bottom of a waiting screen.
export const ChibiRun = () => (
  <div className="chibi-run" aria-hidden="true"><img src="/chibi-chay.webp" alt="" width={118} height={97} /></div>
)

// A short loading screen before a regular feature opens. Urgent screens (alerts, calls) never use it.
export function useSplash() {
  const [splash, setSplash] = useState<Splash | null>(null)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  const open = (cfg: Splash, go: () => void) => {
    clearTimeout(timer.current)
    setSplash(cfg)
    timer.current = window.setTimeout(() => { setSplash(null); go() }, SPLASH_MS)
  }
  const cancel = () => { clearTimeout(timer.current); setSplash(null) }

  const view = splash && (
    <div className="splash" role="status" aria-live="polite" aria-label={`Đang mở ${splash.title}`}>
      <div className="splash-bar">
        <button className="back round" aria-label="Quay lại" onClick={cancel}><I.Back size={22} /></button>
        <p className="t2">{splash.title}</p>
        <span className="sp" />
        <button className="back round" aria-label="Về trang chính" onClick={cancel}><I.Home size={22} /></button>
      </div>
      <div className="splash-mid">
        <div className="splash-icon">{splash.icon}</div>
        <p className="splash-title">{splash.title}</p>
        <p className="splash-sub">{splash.sub}</p>
        <div className="splash-track"><span style={{ animationDuration: `${SPLASH_MS}ms` }} /></div>
      </div>
      <ChibiRun />
      <svg className="splash-wave" viewBox="0 0 400 120" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 30 C 90 0, 160 60, 260 30 S 400 10, 400 10 V120 H0 Z" fill="#FFE08A" />
        <path d="M0 50 C 100 20, 200 80, 300 45 S 400 40, 400 40 V120 H0 Z" fill="#FFE7A3" />
      </svg>
    </div>
  )

  return { open, cancel, view }
}
