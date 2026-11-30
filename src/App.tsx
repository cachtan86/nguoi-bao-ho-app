import { useEffect, useRef, useState } from 'react'
import * as I from './icons'
import { useDemo, type Actions, type ConScreen, type Derived, type MeScreen, type State } from './useDemo'
import { useRecorder } from './useRecorder'
import { MePhone } from './MePhone'
import { LanPhone } from './LanPhone'
import { stopSpeaking } from './speak'
import { Controls, DISCLAIMER } from './Controls'
import { readRoom, roomUrl } from './room'
import { RoomApp, RoomPick, lastRoom } from './RoomApp'

function usePhoneLayout() {
  const q = '(max-width: 600px)'
  const [phone, setPhone] = useState(() => window.matchMedia(q).matches)
  useEffect(() => {
    const m = window.matchMedia(q)
    const on = () => setPhone(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  return phone
}

// On a phone, what on the other device deserves a heads-up.
// Short enough for one line on a 360px phone.
const ME_NEWS: Partial<Record<MeScreen, string>> = { invite: 'Lan gửi lời mời', incoming: 'Lan đang gọi', advice: 'Lan đã gọi xong' }
const LAN_NEWS: Partial<Record<ConScreen, string>> = { alert: 'Mẹ cần bạn ngay', mild: 'Có điều lạ ở Mẹ', incoming: 'Mẹ đang gọi', outcome: 'Chọn kết quả cuộc gọi' }

function PhoneLayout({ s, d, a, rec, reset }: { s: State; d: Derived; a: Actions; rec: ReturnType<typeof useRecorder>; reset: () => void }) {
  const [tab, setTab] = useState<'me' | 'lan'>('lan')
  const [sheet, setSheet] = useState(false)
  const [toast, setToast] = useState<{ to: 'me' | 'lan'; text: string } | null>(null)
  const prev = useRef({ me: s.me, con: s.con, demo: s.demo })

  useEffect(() => {
    const p = prev.current
    prev.current = { me: s.me, con: s.con, demo: s.demo }
    if (s.demo && !p.demo) { setTab('me'); setSheet(false); setToast(null); return }
    // A one-tap demo ends by showing Lan's alert, as the judges expect to see the whole loop.
    // The alert and the end of the demo can land in the same render, so check the demo flag from either side.
    const inDemo = !!(s.demo || p.demo)
    if (inDemo && s.con !== p.con && (s.con === 'alert' || s.con === 'mild')) { setTimeout(() => setTab('lan'), 1200); return }
    if (inDemo) return
    if (s.me !== p.me && tab === 'lan' && ME_NEWS[s.me]) setToast({ to: 'me', text: `Máy Mẹ: ${ME_NEWS[s.me]}` })
    else if (s.con !== p.con && tab === 'me' && LAN_NEWS[s.con]) setToast({ to: 'lan', text: `Máy Lan: ${LAN_NEWS[s.con]}` })
  }, [s.me, s.con, s.demo, tab])

  useEffect(() => { if (toast && toast.to === tab) setToast(null) }, [tab, toast])

  const aiLine = tab === 'me' ? d.aiMe : d.aiCon
  const showAi = aiLine !== 'Bước này không dùng AI'

  return (
    <main className="m-page">
      <header className="m-top">
        <div className="m-tabs" role="tablist" aria-label="Chọn máy">
          {(['me', 'lan'] as const).map((t) => (
            <button key={t} role="tab" aria-selected={tab === t} className={`m-tab${tab === t ? ' on' : ''}`} onClick={() => setTab(t)}>
              {t === 'me' ? 'Máy Mẹ' : 'Máy Lan'}{toast?.to === t && <span className="m-dot" aria-label="có tin mới" />}</button>
          ))}
        </div>
        <button className="m-menu" aria-expanded={sheet} onClick={() => setSheet(!sheet)}>{sheet ? 'Đóng' : 'Bảng thử'}</button>
      </header>
      <p className="m-hint" aria-live="polite">{showAi ? <><span className="tag nb">AI</span> {aiLine}</> : d.hint}</p>
      {sheet && (
        <div className="m-sheet">
          <div className="hint"><span className="bulb"><I.Bulb size={16} /></span><span>{d.hint}</span></div>
          <Controls s={s} d={d} a={a} reset={() => { reset(); setSheet(false); setTab('lan') }} />
          <p style={{ fontSize: 12, color: 'var(--text-2)' }}>{DISCLAIMER}</p>
        </div>
      )}
      <div className="phone m" aria-label={tab === 'me' ? 'Máy Mẹ' : 'Máy Lan'}>
        {tab === 'me' ? <MePhone s={s} d={d} a={a} rec={rec} /> : <LanPhone s={s} d={d} a={a} />}
      </div>
      {toast && (
        <button className="m-toast" onClick={() => setTab(toast.to)}>{toast.text}<span>Xem</span></button>
      )}
    </main>
  )
}

// ?phong=12345 → pick a role; ?phong=12345&vai=me|lan → one phone per device, kept in step over Realtime.
export default function App() {
  const r = readRoom()
  // Opened from the home-screen icon: go back to this device's last room and role.
  if (!r && new URLSearchParams(location.search).has('pwa')) {
    const last = lastRoom()
    if (last) { location.replace(roomUrl(last.code, last.role)); return null }
  }
  if (r && r.role) return <RoomApp code={r.code} role={r.role} />
  if (r) return <RoomPick code={r.code} />
  return <OneScreen />
}

function OneScreen() {
  const { s, d, a } = useDemo()
  const rec = useRecorder()
  const phone = usePhoneLayout()

  const reset = () => { stopSpeaking(); rec.reset(); a.reset() }

  if (phone) return <PhoneLayout s={s} d={d} a={a} rec={rec} reset={reset} />

  return (
    <main className="page">
      <div className="topline">
        <div className="brandrow">
          <img src="/mascot-face.webp" alt="" className="mascot-face" width={44} height={44} />
          <div><h1 style={{ margin: 0, fontSize: 22, fontWeight: 700 }}>Người Bảo Hộ</h1><p style={{ fontSize: 13, color: 'var(--text-2)' }}>Concept trên MoMo · bấm thử trên cả hai máy</p></div>
        </div>
        <button className="reset" onClick={reset}><I.Reset size={18} />Làm lại</button>
      </div>

      <div className="hint" aria-live="polite"><span className="bulb"><I.Bulb size={16} /></span><span>{d.hint}</span></div>

      <Controls s={s} d={d} a={a} reset={reset} showReset={false} />

      <div className="phones">
        <section className="col" aria-label="Máy Mẹ">
          <p className="who">Máy Mẹ · Ví của Mẹ</p>
          <div className="phone"><MePhone s={s} d={d} a={a} rec={rec} /></div>
          <div className="ailine"><span className="tag nb">AI</span>{d.aiMe}</div>
        </section>
        <section className="col" aria-label="Máy Lan">
          <p className="who">Máy Lan · người bảo hộ</p>
          <div className="phone"><LanPhone s={s} d={d} a={a} /></div>
          <div className="ailine"><span className="tag nb">AI</span>{d.aiCon}</div>
        </section>
      </div>

      <p style={{ fontSize: 12.5, color: 'var(--text-2)' }}>{DISCLAIMER}</p>
    </main>
  )
}
