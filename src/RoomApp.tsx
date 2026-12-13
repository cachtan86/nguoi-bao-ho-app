import { useEffect, useMemo, useRef, useState } from 'react'
import qrcode from 'qrcode-generator'
import * as I from './icons'
import { useDemo, type State } from './useDemo'
import { useRecorder } from './useRecorder'
import { MePhone } from './MePhone'
import { LanPhone } from './LanPhone'
import { stopSpeaking } from './speak'
import { Room, realtimeConfigured, roomUrl, type Link, type Role } from './room'
import { Controls, DISCLAIMER } from './Controls'
import { enablePush, pushState, refreshPush, sendPush, type PushState } from './push'

// Last room and role on this device, so the app opened from the home screen goes straight back to it.
const LAST = 'nbh-last-room'
export function lastRoom(): { code: string; role: Role } | null {
  try { const v = JSON.parse(localStorage.getItem(LAST) ?? 'null'); return v && /^[a-z0-9]{4,16}$/.test(v.code) && (v.role === 'me' || v.role === 'lan') ? v : null } catch { return null }
}

const ROLE_NAME: Record<Role, string> = { me: 'Máy Mẹ', lan: 'Máy Lan' }
const other = (r: Role): Role => (r === 'me' ? 'lan' : 'me')

function Qr({ text }: { text: string }) {
  const src = useMemo(() => {
    const q = qrcode(0, 'M')
    q.addData(text)
    q.make()
    return q.createDataURL(6, 2)
  }, [text])
  return <img src={src} alt={`Mã QR mở ${text}`} width={200} height={200} style={{ imageRendering: 'pixelated', borderRadius: 12, background: '#fff' }} />
}

// Pick a role for this device, then hand the other role to a second phone or tab.
export function RoomPick({ code }: { code: string }) {
  return (
    <main className="room-pick">
      <img src="/mascot-banner.webp" alt="Chú chó vàng Người Bảo Hộ, bà, ông, cô con gái và con sói lừa đảo" className="mascot-banner" width={1200} height={675} />
      <h1 style={{ fontSize: 26, margin: 0 }}>Thử Người Bảo Hộ trên 2 máy</h1>
      <p className="mu" style={{ fontSize: 17 }}>Phòng <b style={{ color: 'var(--text)' }}>{code}</b>. Máy này cầm vai nào?</p>
      <a className="btn" href={roomUrl(code, 'me')} style={{ textDecoration: 'none' }}>Tôi là Mẹ (người được bảo vệ)</a>
      <a className="btn o" href={roomUrl(code, 'lan')} style={{ textDecoration: 'none' }}>Tôi là Lan (con, người bảo hộ)</a>
      <p className="mu" style={{ fontSize: 15 }}>Không cần đăng ký. Vai còn lại mở bằng mã QR hoặc tab mới ở bước sau.</p>
      <a href={location.pathname} style={{ fontSize: 15, color: 'var(--guardian)' }}>Hoặc xem cả 2 máy trên một màn hình</a>
    </main>
  )
}

export function RoomApp({ code, role }: { code: string; role: Role }) {
  const { s, d, a, room } = useDemo(role)
  const rec = useRecorder()
  const [link, setLink] = useState<Link>('connecting')
  const [peer, setPeer] = useState(false)
  const [invite, setInvite] = useState(false)
  const [sheet, setSheet] = useState(false)
  const [copied, setCopied] = useState(false)
  const roomRef = useRef<Room | null>(null)
  const [push, setPush] = useState<PushState | 'busy' | 'error'>('off')
  const [pushHidden, setPushHidden] = useState(false)

  useEffect(() => {
    try { localStorage.setItem(LAST, JSON.stringify({ code, role })) } catch { /* private mode */ }
    void pushState().then(setPush)
    void refreshPush(code, role)
  }, [code, role])

  const turnOnPush = async () => {
    setPush('busy')
    try { setPush(await enablePush(code, role)) } catch { setPush('error') }
  }

  // Push the other phone when this phone causes the change (never for changes that came from the other phone).
  const prev = useRef(s)
  useEffect(() => {
    const p = prev.current
    prev.current = s
    if (p === s) return
    // Lan's phone vibrates when an urgent alert arrives while the app is open (Android).
    if (role === 'lan' && s.con === 'alert' && p.con !== 'alert') navigator.vibrate?.([500, 150, 500, 150, 800])
    if (room.isRemote(s)) return
    if (role === 'me') {
      if (s.con !== p.con && (s.con === 'alert' || s.con === 'mild')) sendPush(code, 'lan', s.con)
      else if (s.con === 'incoming' && p.con !== 'incoming') sendPush(code, 'lan', 'call')
      // Mẹ's phone asked to lower protection: Lan hears about it at once.
      if (s.pendingProt && !p.pendingProt) sendPush(code, 'lan', 'mild')
      // Mẹ invited her child (A2 → A3).
      if (s.con === 'invited' && p.con !== 'invited') sendPush(code, 'lan', 'invite', s.honorific)
    } else {
      if (s.me === 'invite' && p.me !== 'invite') sendPush(code, 'me', 'invite', s.honorific)
      if (s.lanMsg && !p.lanMsg) sendPush(code, 'me', 'nudge', s.honorific)
      if (s.me === 'incoming' && p.me !== 'incoming') sendPush(code, 'me', 'call', s.honorific)
    }
  }, [s])

  useEffect(() => {
    const r = new Room(code, (m) => {
      if (m.t === 'patch') { room.applyRemote(m.patch as Partial<State>); setPeer(true) }
      else if (m.t === 'full') { room.applyRemote(m.state as Partial<State>); setPeer(true) }
      else if (m.t === 'hello') {
        // The newcomer takes over where this room already is.
        setPeer(true)
        r.send({ t: 'full', state: room.snapshot() })
      }
    }, (l) => {
      setLink(l)
      if (l === 'online' || l === 'local') {
        r.send({ t: 'hello', role })
        // A number signed in before the room connected never went out: send this phone's own number now.
        const key = role === 'me' ? 'mePhone' : 'lanPhone'
        const own = room.snapshot()[key]
        if (own) r.send({ t: 'patch', patch: { [key]: own } })
      }
    })
    roomRef.current = r
    room.attach({ send: (patch) => r.send({ t: 'patch', patch }) })
    return () => { room.attach(null); r.close() }
  }, [code, role])

  // A one-tap demo plays on the phone itself, so get the sheet out of the way.
  useEffect(() => { if (s.demo) setSheet(false) }, [s.demo])
  useEffect(() => { document.title = `${ROLE_NAME[role]}, phòng ${code} | Người Bảo Hộ` }, [role, code])

  const reset = () => { stopSpeaking(); rec.reset(); a.reset() }
  const otherUrl = roomUrl(code, other(role))
  const aiLine = role === 'me' ? d.aiMe : d.aiCon
  const showAi = aiLine !== 'Bước này không dùng AI'
  const copy = async () => { try { await navigator.clipboard.writeText(otherUrl); setCopied(true) } catch { setCopied(false) } }
  // Real-life invite: Lan sends the link over Zalo / SMS with the phone's own share sheet.
  const share = () => void navigator.share?.({
    title: 'Người Bảo Hộ',
    text: role === 'lan' ? 'Lan mời Mẹ bật Người Bảo Hộ. Mẹ bấm vào link này nhé:' : 'Mở Máy Lan của Người Bảo Hộ:',
    url: otherUrl,
  }).catch(() => {})
  // The notification prompt only on calm screens, never on top of an alert or a call.
  const calm = !['alert', 'mild', 'calling', 'incoming', 'inCall', 'outcome'].includes(s.con) && !['verdict', 'hold', 'ai', 'yellow', 'incoming', 'inCall', 'callOut', 'scan', 'askBad'].includes(s.me)
  const pushText = {
    off: role === 'lan' ? 'Nhận cảnh báo cả khi đã tắt app.' : 'Nhận tin của Lan cả khi đã tắt app.',
    busy: 'Đang bật thông báo…',
    error: 'Chưa bật được. Thử lại nhé.',
    'need-install': 'iPhone: Chia sẻ → “Thêm vào MH chính” để nhận thông báo.',
    blocked: 'Thông báo đang bị chặn trong cài đặt trình duyệt.',
  } as Record<string, string>

  return (
    <div className="room-wrap">
      <main className="m-page">
        <header className="m-top room-top">
          <div className="room-id">
            <p className="room-role">{ROLE_NAME[role]}</p>
            <p className="room-meta">
              <span className="room-dot" style={{ background: link === 'online' || link === 'local' ? 'var(--green)' : link === 'connecting' ? 'var(--yellow)' : 'var(--red)' }} aria-hidden="true" />
              Phòng {code} {peer ? 'đã nối' : link === 'connecting' ? 'đang nối…' : link === 'offline' ? 'mất mạng' : `đang chờ ${other(role) === 'me' ? 'Mẹ' : 'Lan'}`}
            </p>
          </div>
          <button className="room-btn" aria-expanded={invite} aria-label={`Mở ${ROLE_NAME[other(role)]} bằng mã QR`} onClick={() => { setInvite(!invite); setSheet(false) }}>
            {invite ? <I.Close size={18} /> : <I.QrIc size={18} />}<span>{invite ? 'Đóng' : ROLE_NAME[other(role)]}</span></button>
          <button className="room-btn" aria-expanded={sheet} aria-label="Bảng thử" onClick={() => { setSheet(!sheet); setInvite(false) }}>
            {sheet ? <I.Close size={18} /> : <I.Sliders size={18} />}<span>{sheet ? 'Đóng' : 'Thử'}</span></button>
        </header>
        <p className="m-hint" aria-live="polite">{showAi ? <><span className="tag nb">AI</span> {aiLine}</> : d.hint}</p>
        {push !== 'on' && push !== 'unsupported' && !pushHidden && calm && (
          <div className="push-bar" role="status">
            <span className="push-ic" aria-hidden="true">🔔</span>
            <span style={{ flex: 1 }}>{pushText[push]}</span>
            {(push === 'off' || push === 'error') && <button className="push-on" onClick={() => void turnOnPush()}>Bật thông báo</button>}
            <button className="push-x" aria-label="Ẩn" onClick={() => setPushHidden(true)}>×</button>
          </div>
        )}
        {invite && (
          <div className="m-sheet" style={{ alignItems: 'center', textAlign: 'center' }}>
            <p className="t2">Mở {ROLE_NAME[other(role)]} trên điện thoại khác</p>
            <Qr text={otherUrl} />
            <p className="mu" style={{ fontSize: 14, wordBreak: 'break-all' }}>{otherUrl}</p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
              <button className="seg" onClick={() => void copy()}><I.Copy size={16} /> {copied ? 'Đã chép link' : 'Chép link'}</button>
              <a className="seg" href={otherUrl} target="_blank" rel="noopener" style={{ textDecoration: 'none' }}>Mở ở tab mới</a>
              {'share' in navigator && <button className="seg demo" onClick={share}>Gửi qua Zalo / tin nhắn</button>}
            </div>
            {!realtimeConfigured && <p style={{ fontSize: 13, color: 'var(--red-text)' }}>Bản này chưa có khóa Realtime nên chỉ nối được các tab trên cùng trình duyệt.</p>}
          </div>
        )}
        {sheet && (
          <div className="m-sheet">
            <Controls s={s} d={d} a={a} reset={() => { reset(); setSheet(false) }} />
            <p style={{ fontSize: 12, color: 'var(--text-2)' }}>{DISCLAIMER}</p>
          </div>
        )}
        <div className="phone m" aria-label={ROLE_NAME[role]}>
          {role === 'me' ? <MePhone s={s} d={d} a={a} rec={rec} /> : <LanPhone s={s} d={d} a={a} />}
        </div>
      </main>
    </div>
  )
}
