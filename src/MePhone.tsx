import { useCallback, useEffect, useRef, useState } from 'react'
import * as I from './icons'
import { BACKUPS, GUARDIANS, LIMITS, PERM_LABELS, displayName, fmtPhone, manualReady, timeOfDay, advice, result, type Actions, type Derived, type State } from './useDemo'
import { ContactsRow, PickRow, SendButton } from './Invite'
import { Login } from './Login'
import type { Recorder } from './useRecorder'
import { speak, stopSpeaking } from './speak'
import { BANK_LIST, MAX_NOTE, NEW_NAME, PASTE_SAMPLE, SCENARIO_LABEL, fmtAcc, lookupAccount, shortVnd, vndWords } from './scenarios'
import { Face } from './Faces'
import { ChibiFill, ChibiHero, ChibiRun } from './Splash'
import { canListen, useSpeech } from './useSpeech'
import { prepareImage } from './image'
import { QrScanner } from './QrScanner'
import { txFromQr } from './scenarios'
import { useSplash } from './Splash'
import { SMALL_MAX, SMALL_PER_DAY, clockOf, habitLine, noteSuggestions } from './habits'

export const COMMITMENT = '“Ai bảo giữ bí mật mà chuyển tiền, đó là lừa đảo. Mẹ sẽ gọi Lan.”'
// What Lan pushes onto the hold screen when the scammer keeps Mẹ on the line and a call cannot get through.
export const LAN_NUDGE = 'Mẹ cúp máy người lạ đi, Lan đang gọi.'
// A real call blocks other apps; the 30 minutes are explained by what happens at the end, not as a deadline.
const HOLD_TITLE = 'Tiền của Mẹ đang được giữ lại, chưa mất.'
const HOLD_END = 'Sau 30 phút, tiền tự trả về ví Mẹ.'

const Avatar = ({ ch, size, font, bg = 'var(--guardian-soft)', color = 'var(--guardian)', ring }: { ch: string; size: number; font: number; bg?: string; color?: string; ring?: boolean }) => (
  <div className="av" style={{ width: size, height: size, background: bg, color, fontSize: font, boxShadow: ring ? '0 0 0 16px rgba(255,255,255,.08)' : undefined }}>{ch}</div>
)

// Round call button with its word underneath (icons alone are hard to read for older users).
export const CallBtn = ({ label, bg, onClick, children }: { label: string; bg: string; onClick: () => void; children: React.ReactNode }) => (
  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
    <button className="rnd" aria-label={label} onClick={onClick} style={{ background: bg }}>{children}</button>
    <span style={{ fontSize: 18, fontWeight: 600 }} aria-hidden="true">{label}</span>
  </div>
)

// "Gọi": with a phone number from the demo panel it opens the phone's own dialer (a real call). The app keeps its
// screen as it is (no fake call screen); once the page comes back after the call, onReal moves the flow on.
// Cancelling the dialer's prompt never hides the page, so nothing changes then.
const CALL_WINDOW_MS = 10 * 60 * 1000
function watchRealCall(onDone: () => void) {
  let left = false
  const onVis = () => {
    if (document.visibilityState === 'hidden') { left = true; return }
    if (left) { stop(); onDone() }
  }
  const stop = () => { document.removeEventListener('visibilitychange', onVis); clearTimeout(t) }
  const t = window.setTimeout(stop, CALL_WINDOW_MS)
  document.addEventListener('visibilitychange', onVis)
}

export function CallAction({ phone, onSim, onReal, className, style, children }: { phone: string; onSim: () => void; onReal: () => void; className: string; style?: React.CSSProperties; children: React.ReactNode }) {
  if (phone) return <a className={className} href={`tel:${phone}`} onClick={() => watchRealCall(onReal)} style={{ textDecoration: 'none', ...style }}>{children}</a>
  return <button className={className} onClick={onSim} style={style}>{children}</button>
}

const BackBar = ({ title, onBack }: { title: string; onBack: () => void }) => (
  <div className="bar"><button className="back" aria-label="Quay lại" onClick={onBack}><I.Back size={22} /></button><p className="t2">{title}</p></div>
)

const Switch = ({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) => (
  <button className={`sw${on ? ' on' : ''}`} aria-label={label} aria-pressed={on} onClick={onClick}><span className="knob" /></button>
)

const LEVEL_STYLE = {
  Xanh: { label: 'Chưa thấy dấu hiệu lừa', bg: 'var(--green-bg)', color: 'var(--green)', border: 'var(--green)' },
  Vang: { label: 'Cần hỏi lại', bg: 'var(--yellow-bg)', color: 'var(--yellow-text)', border: 'var(--yellow)' },
  Do: { label: 'Nguy cơ lừa đảo cao', bg: 'var(--red-bg)', color: 'var(--red-text)', border: 'var(--red)' },
} as const

function Ai1Card({ s, d, onRetry }: { s: State; d: Derived; onRetry: () => void }) {
  const box = { borderRadius: 18, padding: '12px 14px', display: 'flex', flexDirection: 'column' as const, gap: 6 }
  if (s.ai1.st === 'loading') return (
    <div style={{ ...box, background: 'var(--guardian-soft)' }} aria-live="polite"><span className="tag nb" style={{ alignSelf: 'flex-start' }}>Người Bảo Hộ</span>
      <span style={{ fontSize: 18, fontWeight: 600, color: 'var(--guardian)' }}>Trợ lý đang đọc lời nhắn…</span></div>
  )
  if (s.ai1.st === 'error') return (
    <div style={{ ...box, background: '#fff', border: '1px dashed #D9CDB8' }} aria-live="polite">
      <span style={{ fontSize: 17, color: 'var(--text-2)' }}>{s.ai1.err} Giao dịch vẫn theo cảnh báo của ngân hàng.</span>
      <button className="seg" style={{ alignSelf: 'flex-start' }} onClick={onRetry}>Thử lại</button></div>
  )
  if (s.ai1.st !== 'done') return null
  const r = s.ai1.r!
  const ruleOnly = r.level === 'Xanh' && d.cleanTrig
  const st = d.holdNow ? LEVEL_STYLE.Do : ruleOnly ? LEVEL_STYLE.Vang : LEVEL_STYLE[r.level]
  const reason = ruleOnly ? d.layerReason || d.x('Giao dịch này khác thói quen của Mẹ.') : r.reason
  return (
    <div style={{ ...box, background: st.bg, border: `1.5px solid ${st.border}` }} aria-live="polite">
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <span className="tag nb">Người Bảo Hộ</span><span style={{ fontSize: 19, fontWeight: 700, color: st.color }}>{st.label}</span></div>
      {r.scenarios.length > 0 && <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{r.scenarios.map((k) => <span key={k} className="pill" style={{ color: st.color }}>{SCENARIO_LABEL[k] ?? k}</span>)}</div>}
      <span style={{ fontSize: 17, lineHeight: 1.45, color: 'var(--text)' }}>{reason}</span>
    </div>
  )
}

// The message box grows with what Mẹ types, so a long message stays readable (no sideways scrolling).
const fitNote = (el: HTMLTextAreaElement | null) => {
  if (!el) return
  el.style.height = 'auto'
  el.style.height = `${el.scrollHeight}px`
}

// 13/12: the guard dog at Mẹ's door (brand "Vàng Giữ Nhà") in place of the old shield artwork.
const ShieldImg = ({ size }: { size: number }) => (
  <img src="/chibi-dung.webp" alt="" width={Math.round(size * 0.62)} height={size} style={{ height: size, width: 'auto', flex: 'none' }} />
)

const GuardianNote = ({ text }: { text: string }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span className="tag nb">Người Bảo Hộ</span><span style={{ fontSize: 18, fontWeight: 600, color: 'var(--guardian)' }}>{text}</span></div>
)

const cap = (w: string) => w[0].toUpperCase() + w.slice(1)

// 13/12: suggested notes under "Lời nhắn": what Mẹ usually writes to this person, then everyday notes for the hour.
function NoteChips({ s, acc, note, onPick }: { s: State; acc: string; note: string; onPick: (t: string) => void }) {
  if (s.demo) return null
  const list = noteSuggestions(s.habit.list, acc, s.clock ?? clockOf()).filter((t) => t !== note.trim())
  if (!list.length) return null
  return (
    <div className="note-chips" role="group" aria-label="Lời nhắn gợi ý">
      {list.map((t) => <button key={t} type="button" className="note-chip" onClick={() => onPick(t)}>{t}</button>)}
    </div>
  )
}

// The warning layers that lit up for this transfer (A, the scam scenarios, shows on the assistant's card instead).
function LayerList({ d }: { d: Derived }) {
  return (<>
    {d.ruleLit.map((l) => (
      <div key={l.id} className="layer-row">
        <span className={`layer-id${l.id === 'D' ? ' red' : ''}`} aria-hidden="true">{l.id}</span>
        <span><b>{l.name}:</b> {d.x(l.detail)}</span>
      </div>
    ))}
  </>)
}

export function MePhone({ s, d, a, rec }: { s: State; d: Derived; a: Actions; rec: Recorder }) {
  const x = d.x
  const [playing, setPlaying] = useState(false)
  const audio = useRef<HTMLAudioElement | null>(null)
  const speech = useSpeech()
  const fileInput = useRef<HTMLInputElement | null>(null)
  const scannedRef = useRef(a.scanned)
  scannedRef.current = a.scanned
  const onQrText = useCallback((text: string) => scannedRef.current(txFromQr(text)), [])
  const [linkText, setLinkText] = useState('')
  const splash = useSplash()
  // Anything that moves Mẹ off the home screen (a demo, an alert, a call) drops a pending splash.
  useEffect(() => { if (s.me !== 'home') splash.cancel() }, [s.me])
  // The warning ("Mẹ tự quyết") plays Mẹ's own reminder as soon as it opens, and stops when she leaves it.
  useEffect(() => {
    if (s.me !== 'warn') return
    playReminder()
    return () => { audio.current?.pause(); stopSpeaking(); setPlaying(false) }
  }, [s.me])
  // Never stuck on "Lan đang xem lại…": after 2 minutes go back to the money on hold.
  useEffect(() => {
    if (s.me !== 'wait') return
    const t = window.setTimeout(a.stopWaiting, 120_000)
    return () => clearTimeout(t)
  }, [s.me])

  // Lan's message on the hold screen is also read aloud, in case Mẹ is looking away while on the phone.
  useEffect(() => { if (s.me === 'hold' && s.lanMsg) speak(x(LAN_NUDGE)) }, [s.me, s.lanMsg])

  const onPickImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      a.ask({ kind: 'anh', image: await prepareImage(file) })
    } catch (err) {
      a.askError(err instanceof Error ? err.message : 'Không mở được ảnh này.')
    }
  }

  useEffect(() => {
    // The warning screen keeps (and stops) its own reminder.
    if (s.me !== 'ai' && s.me !== 'warn') { audio.current?.pause(); stopSpeaking(); setPlaying(false) }
    speech.cancel()
    speech.clearError()
  }, [s.me])

  // Without a recording (skipped, or no microphone), the same sentence is read by the built-in voice.
  const togglePlay = () => {
    if (playing) { audio.current?.pause(); stopSpeaking(); setPlaying(false); return }
    playReminder()
  }
  function playReminder() {
    setPlaying(true)
    if (rec.url) {
      const el = new Audio(rec.url)
      audio.current = el
      el.onended = () => setPlaying(false)
      el.play().catch(() => setPlaying(false))
    } else {
      speak(x(COMMITMENT), () => setPlaying(false))
    }
  }

  // "Dùng ảnh mẫu" sends a real screenshot (public/samples) through the same photo path as Mẹ's own pictures,
  // so the AI really reads the image (review 30/11: the sample used to send text only).
  const askSamplePhoto = async () => {
    try {
      const blob = await (await fetch('/samples/tin-nhan-mau.jpg')).blob()
      a.ask({ kind: 'anh', image: await prepareImage(new File([blob], 'tin-nhan-mau.jpg', { type: blob.type || 'image/jpeg' })) })
    } catch {
      a.ask({ kind: 'anhMau' })
    }
  }

  const sayPerm = (i: number, label: string) => {
    if (s.say === i) { stopSpeaking(); a.setSay(-1); return }
    a.setSay(i)
    speak(x(label), () => a.setSay(-1))
  }
  // "Mẹ tự quyết" keeps only the assistant's question, plus whether Lan may read the history afterwards.
  const permRows = [
    ...(d.tu
      ? [{ i: 1, label: PERM_LABELS[1], on: s.t[1], flip: () => a.flipPerm(1) }, { i: 3, label: 'Cho Lan xem lịch sử', on: s.lanHist, flip: a.flipLanHist }]
      : PERM_LABELS.map((label, i) => ({ i, label, on: s.t[i], flip: () => a.flipPerm(i) }))),
    { i: 4, label: 'Cho Lan tạm khóa ví', on: s.lanLock, flip: a.flipLanLock },
  ]

  // Without an AI answer (offline fallback) the screen keeps the v3 wording.
  const askScenarios = s.askAi.r?.scenarios.length ? s.askAi.r.scenarios : ['hua_loi_nhuan', 'du_cai_file']
  const askPills = askScenarios.map((k) => SCENARIO_LABEL[k] ?? k)

  const readAloud = () => {
    if (s.readOn) { stopSpeaking(); a.setReadOn(false); return }
    a.setReadOn(true)
    const adv = askScenarios.includes('gia_nguoi_than') ? 'Mẹ đừng chuyển tiền. Mẹ gọi Lan bằng số cũ đã lưu, đừng gọi số trong tin.'
      : askScenarios.includes('link_gia') ? 'Mẹ đừng bấm link, đừng thanh toán.'
      : askScenarios.includes('du_cai_file') ? 'Mẹ đừng bấm, đừng cài.' : 'Mẹ đừng chuyển tiền.'
    speak(x(`Có dấu hiệu lừa đảo. ${s.askAi.r?.reason ?? askPills.join(', ')} ${adv}`), () => a.setReadOn(false))
  }

  const homeHeader = (
    // Every pink greeting header (first screen and home) has the flying chibi, like Lan's.
    <div className="hdr hdr-fly"><p className="sm">Chào buổi {timeOfDay()},</p><p className="lg">{displayName(s.honorific, s.userName)}</p>
      <img src="/chibi-bay.webp" alt="" aria-hidden="true" className="chibi-fly" width={112} height={116} />
      {s.me === 'home' && (
        <span style={{ alignSelf: 'flex-start', marginTop: 8, display: 'inline-flex', alignItems: 'center', gap: 8, background: 'var(--green)', color: '#fff', borderRadius: 999, padding: '7px 14px', fontSize: 18, fontWeight: 700 }}>
          <I.ShieldCheck size={18} sw={2.2} />{d.tu ? x('Trợ lý nhắc Mẹ') : x('Có Lan bảo vệ')}</span>
      )}
    </div>
  )

  // Mẹ signs in with her own number first; an invite from Lan waits until she has.
  if (s.meLogin.step !== 'done') return <Login role="me" L={s.meLogin} a={a} x={x} />

  switch (s.me) {
    case 'idle':
      // A1: no guardian yet. Mẹ invites someone, or waits for an invite (which then replaces this screen).
      return (<>{homeHeader}
        <div className="scr">
          <div className="card rise" style={{ gap: 12 }}>
            <span className="shield-chip"><I.ShieldCheck size={16} />Lá chắn chống lừa đảo</span>
            <div className="a1-talk">
              <img src="/chibi-dung.webp" alt="" className="chibi-hero" width={104} height={104} style={{ width: 104, height: 104 }} />
              <p className="bubble">{x('Mẹ mời người nhà, hoặc chờ người nhà mời Mẹ cũng được nha!')}</p>
            </div>
            <p className="t2" style={{ fontSize: 22, fontWeight: 800 }}>Chưa có người bảo hộ</p>
            <p className="mu" style={{ fontSize: 17 }}>{x('Người bảo hộ sẽ được báo khi có người giục Mẹ chuyển tiền.')}</p>
            <button className="add-row" onClick={a.toPickGuardian}>
              <span className="add-dots" aria-hidden="true"><span className="add-dot"><I.Plus size={16} /></span><span className="add-dot"><I.Plus size={16} /></span></span>
              <span className="add-txt"><b>Thêm người bảo hộ</b><br /><span>Chạm để chọn con cháu</span></span>
              <span className="chev" aria-hidden="true"><I.Chevron size={22} /></span>
            </button>
          </div>
          <ChibiFill pose="bay" />
        </div></>)

    case 'pick': {
      // A2: Mẹ picks who guards her and sends the invite.
      const sent = s.inviteBy === 'me' && s.con === 'invited'
      return (<>{homeHeader}
        <div className="scr">
          {!sent && <button className="link-back" onClick={a.meBackIdle}><I.Back size={18} />Quay lại</button>}
          <div className="card rise" style={{ gap: 6 }}>
            <p className="t2" style={{ fontSize: 22, fontWeight: 800 }}>{x('Mẹ muốn ai bảo hộ Mẹ?')}</p>
            <p className="mu" style={{ fontSize: 17 }}>{x('Người này sẽ được báo khi Mẹ có dấu hiệu bị lừa.')}</p>
          </div>
          <div className="pick-list rise d1" role="radiogroup" aria-label="Người bảo hộ">
            {GUARDIANS.map((g) => <PickRow key={g.name} who={g.name} name={g.name} sub={g.note} on={s.guardian === g.name} onClick={() => a.pickGuardian(g.name)} disabled={sent} />)}
            <ContactsRow name="Người khác" />
          </div>
          <div className="sp" />
          <SendButton sent={sent} label={`Gửi lời mời cho ${s.guardian}`} sentLabel={`Đã gửi, đang chờ ${s.guardian}`} onClick={a.meInvite} />
        </div></>)
    }

    case 'invite':
      return (<div className="scr ctr" style={{ paddingTop: 32 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, width: '100%' }}>
          <img src="/chibi-bay.webp" alt="Linh vật Người Bảo Hộ chỉ tay vào lời mời" className="chibi-point" style={{ width: 150, margin: 0, flex: 'none', scale: '-1 1' }} />
          <Face who={s.guardian} size={84} />
        </div>
        <p className="t1" style={{ fontSize: 34 }}>{x('Lan muốn bảo vệ Mẹ')}</p>
        <p className="mu">{x('Có người lừa Mẹ chuyển tiền, Lan sẽ biết ngay.')}</p>
        {s.lanPhone && <p className="mu" style={{ fontSize: 16 }}>Lời mời từ số {fmtPhone(s.lanPhone)}</p>}
        <div className="sp" />
        <button className="btn" onClick={a.agree}>Đồng ý</button>
        <button className="btn t" onClick={a.later}>Để sau</button>
      </div>)

    case 'mode':
      return (<div className="scr" style={{ paddingTop: 40 }}>
        <p className="t1" style={{ fontSize: 28 }}>{x('Lan giúp Mẹ thế nào?')}</p>
        <p className="mu">Khi có dấu hiệu lừa đảo</p>
        <button className="mode-card" onClick={() => a.pickMode('cung')}>
          <span className="mode-ic" style={{ background: 'var(--green-bg)', color: 'var(--green)' }}><I.Phone size={28} /></span>
          <span className="mode-txt"><span className="mode-t">{x('Lan cùng quyết')}</span><br /><span className="mode-s">{x('Giữ tiền, báo Lan ngay')}</span></span>
          <span className="chev"><I.Chevron size={22} /></span></button>
        <button className="mode-card" onClick={() => a.pickMode('tu')}>
          <span className="mode-ic" style={{ background: 'var(--guardian-soft)', color: 'var(--guardian)' }}><I.ShieldCheck size={28} /></span>
          <span className="mode-txt"><span className="mode-t">{x('Mẹ tự quyết')}</span><br /><span className="mode-s">{x('Không báo Lan')}</span></span>
          <span className="chev"><I.Chevron size={22} /></span></button>
        <ChibiFill pose="dung" />
      </div>)

    case 'backup':
      return (<div className="scr" style={{ paddingTop: 40 }}>
        <p className="t1" style={{ fontSize: 34 }}>Báo thêm cho</p>
        <div className="list">
          {BACKUPS.map((b) => (
            <button key={b.name} className="row" onClick={() => a.pickBackup(b.name)}>
              <Face who={b.name} size={64} />
              <span>{cap(b.name)}<br /><span className="tile-sub">{b.note}</span></span>
              <span className="chev"><I.Chevron size={22} /></span></button>
          ))}
        </div>
        <ChibiFill pose="dung" />
        <button className="btn t" onClick={() => a.pickBackup(null)}>{x('Bỏ qua, chỉ báo Lan')}</button>
      </div>)

    case 'consent':
      return (<div className="scr" style={{ paddingTop: 40 }}>
        <p className="t1">{x('Mẹ cho phép')}</p>
        {d.tu ? (
          <div className="card row"><ShieldImg size={48} /><div><p className="t2">{x('Mẹ tự quyết')}</p><p className="mu" style={{ fontSize: 17 }}>{x('Lan không nhận cảnh báo')}</p></div></div>
        ) : (
        <div className="card" style={{ gap: 10 }}>
          <p className="t2">Ai nhận</p>
          <div style={{ display: 'flex', gap: 18, alignItems: 'flex-start' }}>
            {[s.guardian, ...(s.backup ? [s.backup] : [])].map((who) => (
              <div key={who} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                <Face who={who} size={72} /><span style={{ fontSize: 17, fontWeight: 600 }}>{cap(who)}</span></div>
            ))}
            {!s.backup && (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                <button className="add-circle" style={{ width: 72, height: 72 }} aria-label="Thêm người nhận" onClick={a.toBackup}><I.Plus size={30} /></button>
                <span style={{ fontSize: 17, fontWeight: 600, color: 'var(--brand-deep)' }}>Thêm</span></div>
            )}
          </div>
        </div>
        )}
        {permRows.map(({ i, label, on, flip }) => (
          <div key={label} className="card row" style={{ gap: 12, padding: 14 }}>
            <button aria-label={`Đọc to: ${x(label)}`} onClick={() => sayPerm(i, label)}
              style={{ width: 40, height: 40, flex: 'none', borderRadius: 13, border: 0, background: s.say === i ? 'var(--guardian)' : 'var(--guardian-soft)', color: s.say === i ? '#fff' : 'var(--guardian)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <I.Speaker size={20} /></button>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
              <span style={{ fontSize: 19, fontWeight: 600, lineHeight: 1.35 }}>{x(label)}</span>
              {s.say === i && <span style={{ fontSize: 15, fontWeight: 600, color: 'var(--guardian)' }}>Đang đọc…</span>}
            </div>
            <Switch on={on} label={x(label)} onClick={flip} />
          </div>
        ))}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '4px 4px 0' }}><I.Lock size={22} /><span style={{ fontSize: 18, fontWeight: 700 }}>{x('Lan không xem được ví của Mẹ')}</span></div>
        <ChibiFill pose="bay" />
        <button className="btn" onClick={() => { stopSpeaking(); a.toRules() }}>Tiếp tục</button>
      </div>)

    case 'rules':
      return (<div className="scr" style={{ paddingTop: 40 }}>
        <p className="t1">{x('Quy tắc Mẹ đặt')}</p>
        <div className="seg2" role="group" aria-label="Cách bảo vệ">
          <button aria-pressed={!d.tu} onClick={() => a.setMode('cung')}>{x('Lan cùng quyết')}</button>
          <button aria-pressed={d.tu} onClick={() => a.setMode('tu')}>{x('Mẹ tự quyết')}</button>
        </div>
        {d.pendingText && (
          <div className="pending-note" role="status">
            <span><b>Chờ 24 giờ:</b> {x(d.pendingText)}</span>
            <button className="seg" onClick={a.cancelPending}>Hủy</button>
          </div>
        )}
        <div className="card">
          <label htmlFor="limit" className="t2" style={{ fontSize: 19 }}>Hạn mức mỗi ngày</label>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, borderBottom: '2px solid var(--brand)' }}>
            <input id="limit" className="amount-input" style={{ borderBottom: 0, minWidth: 0, fontSize: 28 }} inputMode="numeric" autoComplete="off" placeholder="0"
              value={d.limitShown > 0 ? Math.round(d.limitShown * 1_000_000).toLocaleString('vi-VN') : ''} onChange={(e) => a.setLimitVnd(e.target.value)} />
            <span style={{ fontSize: 28, fontWeight: 700 }} aria-hidden="true">đ</span>
          </div>
          <span className="amount-words" aria-live="polite">{d.limitShown > 0 ? vndWords(Math.round(d.limitShown * 1_000_000)) : 'Không giới hạn'}</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="mu" style={{ fontSize: 16, flex: 'none' }}>Gợi ý</span>
            {LIMITS.map((v) => {
              const on = d.limitShown === v
              return <button key={v} aria-pressed={on} onClick={() => a.pickLimit(v)} style={{ flex: 1, minHeight: 44, borderRadius: 999, fontSize: 17, fontWeight: 700, whiteSpace: 'nowrap', background: on ? 'var(--brand-soft)' : '#fff', color: on ? 'var(--brand-deep)' : 'var(--text)', border: `1.5px solid ${on ? 'var(--brand)' : '#D9CDB8'}` }}>{v} triệu</button>
            })}
          </div>
        </div>
        <div className="card row" style={{ gap: 12, padding: '14px 16px' }}><span style={{ flex: 1, fontSize: 19, fontWeight: 600, whiteSpace: 'nowrap' }}>{d.tu ? 'Nhắc khi chuyển lần đầu' : x('Báo Lan lần đầu')}</span><Switch on={s.first} label={d.tu ? 'Nhắc khi chuyển cho người lần đầu' : 'Báo Lan khi chuyển cho người lần đầu'} onClick={a.flipFirst} /></div>
        {!d.tu && <div className="card row" style={{ gap: 12, padding: '14px 16px' }}><span style={{ flex: 1, fontSize: 19, fontWeight: 600, whiteSpace: 'nowrap' }}>{x('Giữ lại chờ Lan')}</span><Switch on={s.hold} label="Giữ tiền lại chờ Lan khi có dấu hiệu lừa đảo" onClick={a.flipHold} /></div>}
        <div className="card habit-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span className="t2" style={{ fontSize: 19 }}>{x('Trợ lý đã học thói quen của Mẹ')}</span>
            <span className="tag nb">{s.habit.loading ? 'Đang học…' : s.habit.by === 'ai' ? 'AI học từ 30 ngày' : 'Theo từ khóa'}</span>
          </div>
          <p style={{ fontSize: 18, lineHeight: 1.45 }}>{x(s.habit.by === 'ai' ? s.habit.summary : `Trợ lý thấy ${s.habit.list.length} lịch chuyển tiền lặp lại trong 30 ngày qua của Mẹ.`)}</p>
          <ul className="habit-list">
            {s.habit.list.map((h) => <li key={h.acc + h.purpose}>{habitLine(h)}</li>)}
          </ul>
          <p className="mu" style={{ fontSize: 16 }}>{x(`Ngoài các lịch trên, Mẹ vẫn chuyển thoải mái tối đa ${SMALL_PER_DAY} lần mỗi ngày, mỗi lần dưới ${shortVnd(SMALL_MAX)}. Quá mức đó, Trợ lý sẽ hỏi lại.`)}</p>
        </div>
        <ChibiFill pose="dung" />
        {/* During setup this leads on to the recording; opened later from the home screen it just closes. */}
        {s.con === 'waiting'
          ? <button className="btn" onClick={a.toRecord}>Tiếp tục</button>
          : <button className="btn" onClick={a.meHome}>Xong</button>}
      </div>)

    case 'record':
      return (<div className="scr ctr" style={{ paddingTop: 40 }}>
        <p className="t1">{x('Ghi lời Mẹ dặn')}</p>
        <p className="mu">{x('Mẹ bấm micro rồi đọc câu này nha')}</p>
        <div className="card" style={{ background: 'var(--guardian-soft)', border: 0 }}><p style={{ fontSize: 20, lineHeight: 1.5 }}>{x(COMMITMENT)}</p></div>
        <div className="sp" />
        {rec.status !== 'done' ? (<>
          <button aria-label={rec.status === 'recording' ? 'Dừng ghi' : 'Ghi âm'} onClick={rec.status === 'recording' ? rec.stop : rec.start}
            className={`big${rec.status === 'recording' ? ' recording' : ''}`}
            style={{ width: 120, height: 120, border: 0, background: 'var(--brand)', color: 'var(--on-brand)', boxShadow: '0 0 0 14px var(--brand-soft)' }}>
            {rec.status === 'recording' ? <I.Stop size={44} /> : <I.Mic size={44} />}</button>
          <p className="mu">{rec.status === 'recording' ? `Đang ghi 0:${String(rec.seconds).padStart(2, '0')}, bấm để dừng` : 'Bấm để ghi'}</p>
          {rec.error && <p className="err">{x(rec.error)}</p>}
        </>) : (<>
          <div className="big" style={{ width: 120, height: 120, background: 'var(--green-bg)', color: 'var(--green)' }}><I.Check size={48} /></div>
          <p className="t2">Đã ghi xong 0:{String(rec.seconds).padStart(2, '0')}</p>
          {rec.url && <audio controls src={rec.url} style={{ width: '100%' }} aria-label={x('Nghe lại lời Mẹ dặn')} />}
        </>)}
        <div className="sp" />
        {rec.status === 'done' ? (<>
          <button className="btn" onClick={a.finish}>Xong</button>
          <button className="btn t" onClick={rec.reset}>Ghi lại</button>
        </>) : rec.status === 'idle' && (<>
          <button className="btn t" onClick={a.finish}>Bỏ qua, ghi sau</button>
        </>)}
      </div>)

    case 'home':
      if (splash.view) return splash.view
      return (<>{homeHeader}
        <div className="scr home">
          {s.locked && (
            <div className="card row lock-card" role="alert">
              <span className="lock-ic"><I.Lock size={24} /></span>
              <p className="t2" style={{ flex: 1, minWidth: 0, fontSize: 18 }}>{x('Lan đã tạm khóa chuyển tiền')}</p>
              <button className="seg" onClick={a.unlock}>Mở khóa</button>
            </div>
          )}
          <div className="sp" />
          <button className="tile big-tile" disabled={s.locked} onClick={() => splash.open({ title: 'Chuyển tiền', sub: x('Mẹ nhớ xem kỹ người nhận nha'), icon: <span className="ic" style={{ width: 84, height: 84, borderRadius: 24, background: 'var(--brand)', color: 'var(--on-brand)' }}><I.Send size={44} /></span> }, a.toQr)}>
            <span className="ic" style={{ background: 'var(--brand)', color: 'var(--on-brand)' }}><I.Send size={32} /></span>
            <span>Chuyển tiền<br /><span className="tile-sub">{s.locked ? 'Đang tạm khóa' : 'Quét mã QR để chuyển'}</span></span></button>
          <button className="tile big-tile" onClick={() => splash.open({ title: 'Hỏi Trợ lý', sub: x('Tin lạ, link lạ, Mẹ gửi con xem nha'), icon: <img src="/mascot-face.webp" alt="" width={84} height={84} className="mascot-face" style={{ width: 84, height: 84 }} /> }, a.toAsk)}><img src="/mascot-face.webp" alt="" className="mascot-face" width={64} height={64} />
            <span>Hỏi Trợ lý<br /><span className="tile-sub">Tin lạ? Gửi con xem nha</span></span></button>
          <CallAction phone={s.lanPhone} onSim={a.callLan} onReal={a.afterRealCall} className="tile big-tile" style={{ color: 'var(--text)' }}><span className="ic" style={{ background: 'var(--green-bg)', color: 'var(--green)' }}><I.Phone size={32} /></span>
            <span>{x('Gọi Lan')}<br /><span className="tile-sub">{s.lanPhone ? `Số ${fmtPhone(s.lanPhone)}` : 'Gọi ngay cho con'}</span></span></CallAction>
          <div className="sp" />
          <button className="card row" onClick={a.toRulesHome} style={{ background: 'var(--guardian-soft)', border: 0, textAlign: 'left', font: 'inherit', color: 'inherit', cursor: 'pointer' }}>
            <ShieldImg size={52} />
            <div style={{ flex: 1, minWidth: 0 }}><p className="t2" style={{ color: 'var(--guardian)' }}>{x('Đang bảo vệ Mẹ')}</p><p className="mu">{d.histText}</p></div>
            <span className="chev" style={{ color: 'var(--guardian)' }}><I.Chevron size={22} /></span>
          </button>
        </div></>)

    case 'qr':
      return (<>
        <BackBar title="Quét mã QR" onBack={a.meHome} />
        <div className="scr">
          <p className="mu" style={{ textAlign: 'center' }}>Đưa mã QR vào giữa khung</p>
          <QrScanner onText={onQrText} demoScanning={s.qrScanning} />
          <p style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-2)' }}>Không có mã QR?</p>
          <button className="tile" style={{ minHeight: 68, fontSize: 19 }} disabled={!!s.demo} onClick={a.toManual}>
            <span className="ic" style={{ width: 46, height: 46, background: 'var(--brand-bg)', color: 'var(--brand-deep)' }}><I.Send size={22} /></span>
            <span>Nhập số tài khoản<br /><span style={{ fontSize: 16, fontWeight: 500, color: 'var(--text-2)' }}>Ngân hàng, số tài khoản, số tiền</span></span></button>
          <button className="tile" style={{ minHeight: 68, fontSize: 19 }} disabled={!!s.demo} onClick={a.toPaste}>
            <span className="ic" style={{ width: 46, height: 46, background: 'var(--guardian-soft)', color: 'var(--guardian)' }}><I.Copy size={22} /></span>
            <span>Dán tin nhắn<br /><span style={{ fontSize: 16, fontWeight: 500, color: 'var(--text-2)' }}>Tin Zalo, SMS có số tài khoản</span></span></button>
          <div className="sp" />
          <p style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-2)' }}>Bản thử: chọn một mã mẫu</p>
          <button className="tile" style={{ minHeight: 72, fontSize: 19 }} disabled={!!s.demo} onClick={() => a.scanSample('nguoi_la')}>
            <span className="ic" style={{ width: 46, height: 46, background: 'var(--yellow-bg)', color: 'var(--yellow-text)' }}><I.Exclaim size={22} /></span>
            <span>Mã người lạ gửi<br /><span style={{ fontSize: 16, fontWeight: 500, color: 'var(--text-2)' }}>Có sẵn số tiền trong mã</span></span></button>
          <button className="tile" style={{ minHeight: 72, fontSize: 19 }} disabled={!!s.demo} onClick={() => a.scanSample('nguoi_quen')}>
            <span className="ic" style={{ width: 46, height: 46, background: 'var(--green-bg)', color: 'var(--green)' }}><I.Check size={22} /></span>
            <span>Mã của cháu Mai<br /><span style={{ fontSize: 16, fontWeight: 500, color: 'var(--text-2)' }}>{x('Mẹ tự nhập số tiền')}</span></span></button>
        </div>
      </>)

    case 'transfer': {
      // Step 1: the transfer itself. The bank's risk label sits under the message; Người Bảo Hộ speaks on the next step.
      const momo = d.isFlag ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, background: 'var(--yellow-bg)', border: '1.5px solid var(--yellow)', borderRadius: 18, padding: '14px 16px' }}>
          <span className="tag mm" style={{ alignSelf: 'flex-start' }}>Ngân hàng</span>
          <span style={{ fontSize: 18, fontWeight: 700, color: 'var(--yellow-text)' }}>Tài khoản có dấu hiệu rủi ro</span>
        </div>
      ) : (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#fff', border: '1px solid var(--border)', borderRadius: 14, padding: '10px 14px' }}>
          <span className="tag mm">Ngân hàng</span><span style={{ fontSize: 17, color: 'var(--text-2)' }}>Chưa thấy rủi ro ở người nhận</span></div>
      )
      return (<>
        <BackBar title="Chuyển tiền" onBack={a.backFromTransfer} />
        <div className="scr">
          <div className="card row"><Avatar ch={d.rcpInit} size={52} font={20} bg="#F3ECDD" color="var(--text)" /><div><p className="t2" style={{ fontSize: 19 }}>{d.rcpName}</p><p className="mu" style={{ fontSize: 17 }}>{d.typed && s.tx.bank ? `${d.rcpAcc}, ${s.tx.bank}` : d.rcpAcc}</p></div></div>
          {s.tx.amountInQr === false ? (
            <div className="card">
              <label htmlFor="amount" className="mu" style={{ fontSize: 17 }}>{x('Mẹ nhập số tiền')}</label>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, borderBottom: '2px solid var(--brand)' }}>
                <input id="amount" className="amount-input" style={{ borderBottom: 0, minWidth: 0 }} inputMode="numeric" autoComplete="off" placeholder="0" disabled={!!s.demo}
                  value={s.amountInput ? Number(s.amountInput).toLocaleString('vi-VN') : ''} onChange={(e) => a.setAmount(e.target.value)} />
                <span style={{ fontSize: 30, fontWeight: 700 }} aria-hidden="true">đ</span>
              </div>
              {Number(s.amountInput) > 0 && <span className="amount-words" aria-live="polite">{vndWords(Number(s.amountInput))}</span>}
            </div>
          ) : (
            <div className="card">
              <p className="mu" style={{ fontSize: 17 }}>Số tiền</p><p style={{ fontSize: 32, fontWeight: 700 }}>{d.amt}</p>
              {s.tx.gd.so_tien ? <span className="amount-words">{vndWords(s.tx.gd.so_tien)}</span> : null}
              {d.typed
                ? <span style={{ alignSelf: 'flex-start', fontSize: 16, fontWeight: 600, color: 'var(--text-2)', background: '#F3ECDD', borderRadius: 999, padding: '4px 10px' }}>{x('Mẹ tự nhập')}</span>
                : <span style={{ alignSelf: 'flex-start', fontSize: 16, fontWeight: 600, color: 'var(--yellow-text)', background: 'var(--yellow-bg)', borderRadius: 999, padding: '4px 10px' }}>Số tiền có sẵn trong mã QR</span>}
            </div>
          )}
          <div className="card">
            <label htmlFor="note" className="mu" style={{ fontSize: 17 }}>Lời nhắn</label>
            <textarea id="note" className="note-input" rows={1} maxLength={MAX_NOTE} autoComplete="off" enterKeyHint="done" disabled={!!s.demo}
              ref={fitNote} placeholder={x('Mẹ ghi lời nhắn ở đây')} value={d.note}
              onChange={(e) => { a.setNote(e.target.value.replace(/\s*\n\s*/g, ' ')); fitNote(e.target) }}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur() } }} />
            <NoteChips s={s} acc={s.tx.acc} note={d.note} onPick={a.setNote} />
          </div>
          {s.remote && <div className="remote-warn" role="alert"><span className="tag nb">Người Bảo Hộ</span><span>Máy đang bị điều khiển từ xa</span></div>}
          {momo}
          {/* The assistant could not be reached: say so here, so Mẹ can retry before going on. */}
          {s.ai1.st === 'error' && <Ai1Card s={s} d={d} onRetry={a.retryAi1} />}
          <div className="sp" />
          <div className="actions">
            <button className={`btn${d.objective ? ' o' : ''}`} onClick={a.send} disabled={s.ai1.st === 'loading' || !!s.demo || d.needAmount}>
              {s.ai1.st === 'loading' ? 'Chờ chút, tiền vẫn an toàn' : d.needAmount ? 'Nhập số tiền để tiếp tục' : d.sendLabel}</button>
          </div>
        </div>
      </>)
    }

    case 'verdict':
      // Step 2: what Người Bảo Hộ found, then Mẹ chooses (hold the money / answer one question / cancel).
      return (<>
        <BackBar title="Người Bảo Hộ" onBack={a.backToTransfer} />
        <div className="scr">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <ChibiHero size={92} />
            <div style={{ minWidth: 0 }}>
              <p className="mu" style={{ fontSize: 16 }}>{x('Mẹ định chuyển')}</p>
              <p className="t2" style={{ fontSize: 22, fontWeight: 700 }}>{d.amtShort}</p>
              <p style={{ fontSize: 17, fontWeight: 600, overflowWrap: 'anywhere' }}>cho {d.rcpName}</p>
            </div>
          </div>
          {(d.ruleLit.length > 0 || d.overOn) && (
            <div className="layer-box">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span className="tag nb">Người Bảo Hộ</span>
                <span style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-2)' }}>{d.lit.length} lớp cảnh báo · {d.clockText}</span>
              </div>
              <LayerList d={d} />
              {d.overOn && <span style={{ fontSize: 18, fontWeight: 600 }}>{x(`Hôm nay đã chuyển 9,8 triệu, vượt mức Mẹ đặt ${shortVnd(Math.round(s.limit * 1_000_000))}`)}</span>}
            </div>
          )}
          <Ai1Card s={s} d={d} onRetry={a.retryAi1} />
          <div className="sp" />
          <div className="actions">
            <button className="btn" onClick={a.proceed} disabled={!!s.demo}>{d.proceedLabel}</button>
            <button className="btn t" onClick={a.meCancel} disabled={!!s.demo}>Hủy chuyển</button>
          </div>
        </div>
      </>)

    case 'ai':
      return (<>
        <div className="bar"><img src="/mascot-face.webp" alt="" className="mascot-face" width={48} height={48} /><p className="t2">Trợ lý</p></div>
        <div className="scr">
          <div className="card" style={{ background: 'var(--guardian-soft)', border: 0, borderRadius: '22px 22px 22px 6px' }}><p style={{ fontSize: 24, fontWeight: 700 }}>{x('Mẹ ơi, chờ chút nhé. Tiền vẫn an toàn.')}</p></div>
          <button onClick={togglePlay} aria-pressed={playing}
            style={{ alignSelf: 'flex-start', minHeight: 48, borderRadius: 999, border: 0, padding: '0 18px 0 8px', background: playing ? 'var(--guardian)' : 'var(--guardian-soft)', color: playing ? '#fff' : 'var(--guardian)', display: 'flex', alignItems: 'center', gap: 10, fontSize: 18, fontWeight: 600 }}>
            <span style={{ width: 34, height: 34, borderRadius: '50%', background: '#fff', color: 'var(--guardian)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><I.Play size={14} /></span>
            {playing ? x('Đang phát lời Mẹ dặn') : x('Lời Mẹ dặn')}</button>
          {s.ai2.st === 'loading' ? (
            <div className="card" style={{ padding: '22px 20px', background: 'var(--guardian-soft)', border: 0 }} aria-live="polite">
              <p style={{ fontSize: 21, fontWeight: 700, color: 'var(--guardian)' }}>{x('Con đang nghe Mẹ trả lời…')}</p></div>
          ) : (<>
            <div className="card" style={{ padding: '22px 20px' }}><p style={{ fontSize: 23, fontWeight: 700, lineHeight: 1.35 }}>{d.qText}</p></div>
            <div style={{ display: 'flex', gap: 12 }}>
              <button className="yn" onClick={a.yes} disabled={!!s.demo || speech.listening}>Có</button>
              <button className="yn" onClick={a.no} disabled={!!s.demo || speech.listening}>Không</button>
            </div>
            {canListen && (
              <button className="btn o" style={{ minHeight: 52, fontSize: 19 }} disabled={!!s.demo}
                onClick={() => (speech.listening ? speech.cancel() : speech.listen(a.answerText))}>
                <I.Mic size={20} />{speech.listening ? x('Con đang nghe, Mẹ nói nha') : 'Hoặc nói câu trả lời'}</button>
            )}
            {speech.error && <p className="err">{speech.error}</p>}
          </>)}
          {s.spoken.length > 0 && (
            <p style={{ fontSize: 16, color: 'var(--text-2)' }} aria-live="polite">{x('Mẹ trả lời:')} <b style={{ color: 'var(--text)' }}>{s.spoken[0]}</b></p>
          )}
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', background: 'var(--red-bg)', borderRadius: 16, padding: '12px 14px', color: 'var(--red-text)' }}>
            <span style={{ flex: 'none', marginTop: 1 }}><I.Alert size={22} /></span>
            <span style={{ fontSize: 18, fontWeight: 600, lineHeight: 1.4 }}>{x('Nếu có người đang chỉ Mẹ bấm gì, Mẹ dừng lại và gọi Lan.')}</span></div>
          <div className="sp" />
          <div className="actions">
            <CallAction phone={s.lanPhone} onSim={a.callLan} onReal={a.afterRealCall} className="btn g"><I.Phone size={22} />{x('Gọi Lan')}</CallAction>
            <button className="btn t" onClick={a.meCancel} disabled={!!s.demo}>Hủy chuyển</button>
          </div>
        </div>
      </>)

    case 'ack':
      return (<div className="scr ctr" style={{ paddingTop: 96 }}>
        <div className="big" style={{ background: '#F3ECDD', color: 'var(--text-2)' }}><I.Check size={46} /></div>
        <p className="t1">Đã ghi nhận</p><p className="mu">Giao dịch đi tiếp.</p>
        {s.t[0] && <div style={{ marginTop: 8 }}><GuardianNote text={d.notifyText} /></div>}
        <ChibiFill pose="bay" /><button className="btn" onClick={a.resultHome}>Về trang chính</button>
      </div>)

    case 'yellow':
      return (<div className="scr ctr" style={{ paddingTop: 72 }}>
        <ChibiHero />
        <p className="t1">{d.tu ? x('Mẹ xem kỹ trước khi chuyển') : 'Nên hỏi Lan trước'}</p><p className="mu">{d.yellowText}</p>
        {s.t[0] && <GuardianNote text={d.notifyText} />}
        <div className="sp" />
        <CallAction phone={s.lanPhone} onSim={a.callLan} onReal={a.afterRealCall} className="btn g"><I.Phone size={22} />{x('Gọi Lan')}</CallAction>
        <button className="btn o" onClick={a.meCancel}>Hủy chuyển</button>
        <button className="btn t" onClick={a.stillSend} disabled={d.stillLocked}>{d.stillLabel}</button>
        {d.stillLocked && !d.tu && <p className="mu" style={{ fontSize: 16 }}>{x('Mở ngay khi Mẹ đã nói chuyện với Lan.')}</p>}
      </div>)

    case 'face':
      return (<>
        <BackBar title="Xác thực khuôn mặt" onBack={a.faceDone} />
        <div className="scr ctr" style={{ paddingTop: 32 }}>
          <div className={`face-frame ${s.faceSt}`} aria-hidden="true">
            {s.faceSt === 'ok' ? <I.Check size={64} /> : s.faceSt === 'fail' ? <I.Close size={64} /> : <I.Camera size={56} />}
          </div>
          <p className="t1" style={{ fontSize: 28 }} aria-live="polite">{x(s.faceSt === 'scan' ? 'Mẹ nhìn vào camera' : s.faceSt === 'ok' ? 'Đúng là Mẹ' : 'Không thấy khuôn mặt Mẹ')}</p>
          {s.faceSt === 'fail' && <p className="mu">{s.faceFor === 'unlock' ? 'Chuyển tiền vẫn đang khóa.' : x('Tiền của Mẹ vẫn được giữ lại.')}</p>}
          <span className="tag nb">Mô phỏng</span>
          <div className="sp" />
          {s.faceSt === 'fail' && <button className="btn" onClick={a.faceDone}>Quay lại</button>}
        </div>
      </>)

    case 'warn':
      // "Mẹ tự quyết" with two or more signs: a strong warning on Mẹ's phone only. Lan is not alerted or asked;
      // "Vẫn chuyển" opens after a 30-second pause instead.
      return (<div className="scr" style={{ paddingTop: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <ChibiHero size={92} />
          <div style={{ minWidth: 0 }}>
            <p className="mu" style={{ fontSize: 16 }}>{x('Mẹ định chuyển')}</p>
            <p className="t2" style={{ fontSize: 22, fontWeight: 700 }}>{d.amtShort}</p>
            <p style={{ fontSize: 17, fontWeight: 600, overflowWrap: 'anywhere' }}>cho {d.rcpName}</p>
          </div>
        </div>
        <Ai1Card s={s} d={d} onRetry={a.retryAi1} />
        <button onClick={togglePlay} aria-pressed={playing}
          style={{ alignSelf: 'flex-start', minHeight: 48, borderRadius: 999, border: 0, padding: '0 18px 0 8px', background: playing ? 'var(--guardian)' : 'var(--guardian-soft)', color: playing ? '#fff' : 'var(--guardian)', display: 'flex', alignItems: 'center', gap: 10, fontSize: 18, fontWeight: 600 }}>
          <span style={{ width: 34, height: 34, borderRadius: '50%', background: '#fff', color: 'var(--guardian)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><I.Play size={14} /></span>
          {playing ? x('Đang phát lời Mẹ dặn') : x('Lời Mẹ dặn')}</button>
        <div className="sp" />
        <div className="actions">
          <button className="btn r" onClick={a.meCancel}>Hủy chuyển</button>
          <CallAction phone={s.lanPhone} onSim={a.callLan} onReal={a.afterRealCall} className="btn o"><I.Phone size={22} />{x('Gọi Lan')}</CallAction>
          <button className="btn t" onClick={a.stillSend} disabled={d.stillLocked}>{d.stillLabel}</button>
        </div>
      </div>)

    case 'manual': {
      // Typing an account number the way a caller reads it out (or checking what was read from a pasted message).
      const m = s.manual
      const hit = m.acc.length >= 6 ? lookupAccount(m.acc) : null
      const shownName = hit?.name ?? (m.name || NEW_NAME)
      const ready = manualReady(m)
      return (<>
        <BackBar title="Nhập số tài khoản" onBack={a.toQr} />
        <div className="scr">
          {m.fromPaste && <GuardianNote text="Đã điền từ tin nhắn" />}
          <div className="card" style={{ gap: 10 }}>
            <label htmlFor="bank" className="mu" style={{ fontSize: 17 }}>Ngân hàng</label>
            <select id="bank" className="field-select" value={m.bank} disabled={!!s.demo} onChange={(e) => a.setManual({ bank: e.target.value })}>
              <option value="">Chọn ngân hàng</option>
              {BANK_LIST.map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
            <label htmlFor="acc" className="mu" style={{ fontSize: 17, marginTop: 4 }}>Số tài khoản</label>
            <input id="acc" className="amount-input acc-input" inputMode="numeric" autoComplete="off" placeholder="Nhập số" disabled={!!s.demo}
              value={fmtAcc(m.acc)} onChange={(e) => a.setManual({ acc: e.target.value })} />
            {m.acc.length >= 6 && (
              <div className="rcp-row" aria-live="polite">
                <Avatar ch={shownName[0]} size={44} font={18} bg="#F3ECDD" color="var(--text)" />
                <div style={{ minWidth: 0 }}>
                  <p className="t2" style={{ fontSize: 18 }}>{shownName}</p>
                  {hit?.flag ? <span className="rcp-tag warn"><span className="tag mm">Ngân hàng</span>Tài khoản rủi ro</span>
                    : hit?.known ? <span className="rcp-tag ok">{x('Người quen của Mẹ')}</span>
                    : <span className="rcp-tag">{hit || m.name ? 'Người nhận lần đầu' : 'Chưa tra được tên'}</span>}
                </div>
              </div>
            )}
          </div>
          <div className="card">
            <label htmlFor="manual-amount" className="mu" style={{ fontSize: 17 }}>Số tiền</label>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, borderBottom: '2px solid var(--brand)' }}>
              <input id="manual-amount" className="amount-input" style={{ borderBottom: 0, minWidth: 0 }} inputMode="numeric" autoComplete="off" placeholder="0" disabled={!!s.demo}
                value={m.amount ? Number(m.amount).toLocaleString('vi-VN') : ''} onChange={(e) => a.setManual({ amount: e.target.value })} />
              <span style={{ fontSize: 30, fontWeight: 700 }} aria-hidden="true">đ</span>
            </div>
            {Number(m.amount) > 0 && <span className="amount-words" aria-live="polite">{vndWords(Number(m.amount))}</span>}
          </div>
          <div className="card">
            <label htmlFor="manual-note" className="mu" style={{ fontSize: 17 }}>Lời nhắn</label>
            <textarea id="manual-note" className="note-input" rows={1} maxLength={MAX_NOTE} autoComplete="off" enterKeyHint="done" disabled={!!s.demo}
              ref={fitNote} placeholder={x('Mẹ ghi lời nhắn ở đây')} value={m.note}
              onChange={(e) => { a.setManual({ note: e.target.value.replace(/\s*\n\s*/g, ' ') }); fitNote(e.target) }}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur() } }} />
            <NoteChips s={s} acc={m.acc} note={m.note} onPick={(note) => a.setManual({ note })} />
          </div>
          <div className="sp" />
          <div className="actions">
            <button className="btn" onClick={a.submitManual} disabled={!ready || !!s.demo}>{ready ? 'Tiếp tục' : 'Nhập đủ thông tin để tiếp tục'}</button>
          </div>
        </div>
      </>)
    }

    case 'paste':
      return (<>
        <BackBar title="Dán tin nhắn" onBack={a.toQr} />
        <div className="scr">
          <label htmlFor="paste" className="t2">{x('Mẹ dán tin nhắn có số tài khoản vào đây')}</label>
          <textarea id="paste" value={s.paste} onChange={(e) => a.setPaste(e.target.value)} rows={6} maxLength={1000} disabled={!!s.demo}
            placeholder="Ví dụ: Chuyển 45.000.000đ vào STK 0123456789, nội dung …"
            style={{ width: '100%', fontSize: 19, lineHeight: 1.45, padding: 14, borderRadius: 16, border: '1.5px solid #D9CDB8', font: 'inherit', resize: 'vertical' }} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 15, color: 'var(--text-2)' }}>Bản thử:</span>
            <button className="seg" onClick={() => a.setPaste(PASTE_SAMPLE)} disabled={!!s.demo}>Dùng tin mẫu</button>
          </div>
          <p style={{ fontSize: 15, lineHeight: 1.45, color: 'var(--text-2)' }}>{x('Mẹ đừng dán mã OTP.')}</p>
          {s.pasteErr && <p className="err">{x(s.pasteErr)}</p>}
          <ChibiFill pose="dung" />
          {s.pasteErr && <button className="btn t" onClick={a.toManual}>Nhập tay</button>}
          <button className="btn" disabled={!s.paste.trim() || !!s.demo} onClick={a.readPaste}>Đọc thông tin</button>
        </div>
      </>)

    case 'hold':
      return (<div className="scr ctr" style={{ paddingTop: s.lanMsg ? 20 : 40 }}>
        {s.lanMsg && (
          <div role="alert" className="card" style={{ background: 'var(--red)', color: '#fff', border: 0, gap: 6, width: '100%' }}>
            <p style={{ fontSize: 15, fontWeight: 700, opacity: 0.9 }}>{x('Lời nhắn từ Lan')}</p>
            <p style={{ fontSize: 25, fontWeight: 700, lineHeight: 1.35 }}>{x(LAN_NUDGE)}</p>
          </div>
        )}
        <ChibiHero size={s.lanMsg ? 96 : 170} />
        <GuardianNote text="Đang giữ tiền lại" />
        <p className="t1" style={{ fontSize: 26 }}>{x(HOLD_TITLE)}</p>
        <p className="mu">{d.holdText} {x(HOLD_END)}</p>
        {s.noAns && <button className="btn o" onClick={a.callHotline} style={{ minHeight: 52, fontSize: 19 }}>{s.hotline ? 'Đang nối tổng đài ngân hàng…' : 'Gọi tổng đài ngân hàng'}</button>}
        <div className="sp" />
        <CallAction phone={s.lanPhone} onSim={a.callLan} onReal={a.afterRealCall} className="btn g"><I.Phone size={22} />{x('Gọi Lan')}</CallAction>
        <button className="btn rr" onClick={a.meCancel}>Hủy chuyển</button>
        <button className="btn t" onClick={a.stillSend} disabled={d.stillLocked}>{d.stillLabel}</button>
      </div>)

    case 'ask':
      return (<>
        <BackBar title="Hỏi Trợ lý" onBack={a.meHome} />
        <div className="scr">
          <p className="t1">Gửi con xem nha</p>
          <input ref={fileInput} type="file" accept="image/*" hidden onChange={onPickImage} />
          <button className="tile" onClick={() => fileInput.current?.click()}><span className="ic" style={{ background: 'var(--guardian-soft)', color: 'var(--guardian)' }}><I.Camera size={26} /></span>
            <span>Ảnh chụp<br /><span style={{ fontSize: 16, fontWeight: 500, color: 'var(--text-2)' }}>Chọn ảnh chụp tin nhắn lạ</span></span></button>
          <button className="tile" onClick={a.toAskLink}><span className="ic" style={{ background: 'var(--brand-bg)', color: 'var(--brand-deep)' }}><I.LinkIc size={26} /></span>
            <span>Đường link<br /><span style={{ fontSize: 16, fontWeight: 500, color: 'var(--text-2)' }}>Dán link hoặc tin nhắn lạ</span></span></button>
          <button className="tile" disabled={!canListen}
            onClick={() => (speech.listening ? speech.cancel() : speech.listen((t) => a.ask({ kind: 'noi', text: t })))}>
            <span className="ic" style={{ background: speech.listening ? 'var(--red-bg)' : 'var(--yellow-bg)', color: speech.listening ? 'var(--red)' : 'var(--yellow-text)' }}><I.Mic size={26} /></span>
            <span>{speech.listening ? x('Con đang nghe, Mẹ kể nha') : 'Kể cho con nghe'}<br /><span style={{ fontSize: 16, fontWeight: 500, color: 'var(--text-2)' }}>{canListen ? x('Kể tin lạ Mẹ vừa nhận') : 'Trình duyệt này không nghe được giọng nói'}</span></span></button>
          {(speech.error || s.askAi.st === 'error') && <p className="err">{speech.error ?? x(`${s.askAi.err} Mẹ thử lại nhé.`)}</p>}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 15, color: 'var(--text-2)' }}>Bản thử:</span>
            <button className="seg" onClick={() => void askSamplePhoto()}>Dùng ảnh mẫu</button>
            <button className="seg" onClick={() => a.ask({ kind: 'linkMau' })}>Dùng link mẫu</button>
          </div>
          <p style={{ fontSize: 15, lineHeight: 1.45, color: 'var(--text-2)' }}>{x('Con sẽ đọc ảnh, chữ Mẹ gửi. Mẹ đừng gửi mật khẩu, mã OTP nha.')}</p>
          <ChibiFill pose="ong" />
        </div>
      </>)

    case 'askLink':
      return (<>
        <BackBar title="Dán link hoặc tin nhắn" onBack={a.toAsk} />
        <div className="scr">
          <label htmlFor="ask-link" className="t2">{x('Mẹ dán đường link hoặc tin nhắn lạ vào đây')}</label>
          <textarea id="ask-link" value={linkText} onChange={(e) => setLinkText(e.target.value)} rows={6} maxLength={2000}
            placeholder="Ví dụ: https://… hoặc nội dung tin nhắn"
            style={{ width: '100%', fontSize: 19, lineHeight: 1.45, padding: 14, borderRadius: 16, border: '1.5px solid #D9CDB8', font: 'inherit', resize: 'vertical' }} />
          {s.askAi.st === 'error' && <p className="err">{x(`${s.askAi.err} Mẹ thử lại nhé.`)}</p>}
          <ChibiFill pose="dung" />
          <button className="btn" disabled={!linkText.trim()} onClick={() => a.ask({ kind: 'link', text: linkText.trim() })}>Gửi cho Trợ lý</button>
        </div>
      </>)

    case 'scan':
      return (<div className="scr ctr" style={{ paddingTop: s.askPreview ? 48 : 110, position: 'relative' }} aria-live="polite">
        {s.askPreview
          ? <img src={s.askPreview} alt={x('Ảnh Mẹ gửi')} style={{ maxWidth: '80%', maxHeight: 360, borderRadius: 16, border: '1px solid var(--border)' }} />
          : <img src="/mascot-face.webp" alt="" className="mascot-face" width={120} height={120} style={{ boxShadow: '0 0 0 14px var(--brand-soft)' }} />}
        <p className="t2" style={{ marginTop: 12 }}>{s.askPreview ? 'Con đang đọc ảnh…' : x('Con đang xem giúp Mẹ…')}</p>
        <p className="mu">{x('Mẹ chờ chút nhé')}</p>
        <div className="sp" />
        <button className="btn t" onClick={a.cancelAsk} style={{ position: 'relative', zIndex: 3 }}>Thôi, về trang chính</button>
        <ChibiRun />
      </div>)

    case 'askBad':
      return (<>
        <BackBar title="Trợ lý" onBack={a.meHome} />
        <div className="scr">
          <div style={{ background: 'var(--red-bg)', border: '1.5px solid var(--red)', borderRadius: 22, padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <span style={{ fontSize: 19, fontWeight: 700, color: 'var(--red-text)' }}>Có dấu hiệu lừa đảo</span>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{askPills.map((p) => <span key={p} className="pill">{p}</span>)}</div>
          </div>
          <p className="t1" style={{ fontSize: 30 }}>{askScenarios.includes('gia_nguoi_than') ? <>Đừng chuyển tiền.</>
            : askScenarios.includes('link_gia') ? <>Đừng bấm link.<br />Đừng thanh toán.</>
            : askScenarios.includes('du_cai_file') ? <>Đừng bấm.<br />Đừng cài.</> : <>Đừng chuyển tiền.</>}</p>
          {askScenarios.includes('gia_nguoi_than') && (
            <div className="card" style={{ background: 'var(--yellow-bg)', border: 0, gap: 4 }}>
              <p style={{ fontSize: 19, fontWeight: 700, color: 'var(--yellow-text)' }}>{x('Gọi Lan bằng số cũ đã lưu')}</p>
              <p className="mu" style={{ fontSize: 17 }}>Đừng gọi số trong tin nhắn.</p>
            </div>
          )}
          {s.askAi.r && <p className="mu">{s.askAi.r.reason}</p>}
          <button className="btn o" onClick={readAloud} aria-pressed={s.readOn} style={{ background: s.readOn ? 'var(--guardian-soft)' : '#fff', color: s.readOn ? 'var(--guardian)' : 'var(--text)' }}><I.Speaker size={22} />{s.readOn ? 'Đang đọc…' : 'Đọc to'}</button>
          <div className="sp" />
          <div className="actions">
            {!d.tu && <div style={{ display: 'flex', justifyContent: 'center' }}><GuardianNote text={d.askNotifyText} /></div>}
            <CallAction phone={s.lanPhone} onSim={a.callLan} onReal={a.afterRealCall} className="btn g"><I.Phone size={22} />{x('Gọi Lan')}</CallAction>
            <button className="btn t" onClick={a.meHome}>Về trang chính</button>
          </div>
        </div>
      </>)

    case 'askOk':
      return (<div className="scr ctr" style={{ paddingTop: 96 }}>
        <ChibiHero pose="bay" />
        <p className="t1">Chưa thấy dấu hiệu lừa đảo</p><p className="mu">{s.askAi.r?.reason ?? 'Vẫn đừng cài app lạ nhé.'}</p>
        <div className="sp" /><button className="btn" onClick={a.meHome}>Về trang chính</button>
      </div>)

    case 'incoming':
      return (<div className="dark">
        <Face who={s.guardian} size={120} ring />
        <p style={{ marginTop: 20, fontSize: 30, fontWeight: 700 }}>{x('Lan')}</p><p style={{ fontSize: 19, color: '#E8DFCF' }}>{x('đang gọi Mẹ…')}</p>
        <div className="sp" />
        <div style={{ display: 'flex', gap: 72 }}>
          <CallBtn label="Từ chối" bg="var(--red)" onClick={a.restoreCall}><I.Close size={30} /></CallBtn>
          <CallBtn label="Nghe" bg="var(--green)" onClick={a.pickUp}><I.Phone size={30} /></CallBtn>
        </div>
      </div>)

    case 'callOut':
      return (<div className="dark">
        <Face who={s.guardian} size={120} ring />
        <p style={{ marginTop: 20, fontSize: 30, fontWeight: 700 }}>{x('Lan')}</p><p style={{ fontSize: 19, color: '#E8DFCF' }}>Đang gọi…</p>
        <div className="sp" />
        <CallBtn label="Hủy cuộc gọi" bg="var(--red)" onClick={a.restoreCall}><I.Close size={30} /></CallBtn>
      </div>)

    case 'inCall':
      return (<div className="dark">
        <Face who={s.guardian} size={120} />
        <p style={{ marginTop: 20, fontSize: 30, fontWeight: 700 }}>{x('Lan')}</p><p style={{ fontSize: 19, color: '#9FE0BC' }}>00:42</p>
        <div className="sp" />
        <CallBtn label="Kết thúc" bg="var(--red)" onClick={a.endCall}><I.Close size={30} /></CallBtn>
      </div>)

    case 'wait':
      return (<div className="scr ctr" style={{ paddingTop: 120, position: 'relative' }}>
        <Face who={s.guardian} size={96} /><p className="t2" style={{ marginTop: 12 }}>{x('Lan đang xem lại…')}</p>
        <p className="mu">{x('Mẹ chờ Lan chút nha')}</p>
        <div className="sp" />
        <button className="btn t" onClick={a.stopWaiting} style={{ position: 'relative', zIndex: 3 }}>Không chờ nữa</button>
        <ChibiRun />
      </div>)

    case 'advice': {
      const adv = advice(s, d.amtShort)
      return (<div className="scr ctr" style={{ paddingTop: 72 }}>
        <Face who={s.guardian} size={104} />
        <p className="t1">{x(adv.title)}</p><p className="mu">{x(adv.text)}</p>
        <ChibiFill pose="bay" />
        <button className="btn" onClick={a.advPrimary} style={{ background: adv.bg, color: adv.bg === 'var(--brand)' ? 'var(--on-brand)' : '#fff' }}>{adv.pLabel}</button>
        {adv.sLabel && <button className="btn t" onClick={a.advSecondary}>{x(adv.sLabel)}</button>}
      </div>)
    }

    case 'result': {
      const res = result(s, d.amtShort)
      return (<div className="scr ctr" style={{ paddingTop: 96 }}>
        {s.res === 'sentWarn'
          ? <div className="big" style={{ background: res.bg, color: res.color }}><I.Check size={48} /></div>
          : <ChibiHero pose={s.res === 'canceled' || s.res === 'deleted' || !s.res || s.res === 'none' ? 'nam' : 'bay'} />}
        <p className="t1">{x(res.title)}</p><p className="mu">{x(res.text)}</p>
        <div className="sp" /><button className="btn" onClick={a.resultHome}>Về trang chính</button>
      </div>)
    }
  }
}
