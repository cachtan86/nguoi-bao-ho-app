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
      <img src="/mascot-face.webp" alt="" className="mascot-face" width={72} height={72} />
      <h1 style={{ fontSize: 26, margin: 0 }}>Người Bảo Hộ · thử trên 2 máy</h1>
      <p className="mu" style={{ fontSize: 17 }}>Phòng <b style={{ color: 'var(--text)' }}>{code}</b>. Máy này cầm vai nào?</p>
      <a className="btn" href={roomUrl(code, 'me')} style={{ textDecoration: 'none' }}>Tôi là Mẹ (người được bảo vệ)</a>
      <a className="btn o" href={roomUrl(code, 'lan')} style={{ textDecoration: 'none' }}>Tôi là Lan (con, người bảo hộ)</a>
      <p className="mu" style={{ fontSize: 15 }}>Không cần đăng ký. Vai còn lại mở bằng mã QR hoặc tab mới ở bước sau.</p>
      <a href={location.pathname} style={{ fontSize: 15, color: 'var(--guardian)' }}>Hoặc xem cả 2 máy trên một màn hình</a>
    </main>
  )
}

const LINK_TEXT: Record<Link, string> = {
  connecting: 'Đang nối…', online: 'Đã nối mạng', local: 'Chỉ nối các tab trên trình duyệt này', offline: 'Chưa nối được',
}

export function RoomApp({ code, role }: { code: string; role: Role }) {
  const { s, d, a, room } = useDemo()
  const rec = useRecorder()
  const [link, setLink] = useState<Link>('connecting')
  const [peer, setPeer] = useState(false)
  const [invite, setInvite] = useState(false)
  const [sheet, setSheet] = useState(false)
  const [copied, setCopied] = useState(false)
  const roomRef = useRef<Room | null>(null)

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
      if (l === 'online' || l === 'local') r.send({ t: 'hello', role })
    })
    roomRef.current = r
    room.attach({ send: (patch) => r.send({ t: 'patch', patch }) })
    return () => { room.attach(null); r.close() }
  }, [code, role])

  // A one-tap demo plays on the phone itself, so get the sheet out of the way.
  useEffect(() => { if (s.demo) setSheet(false) }, [s.demo])
  useEffect(() => { document.title = `${ROLE_NAME[role]} · phòng ${code} · Người Bảo Hộ` }, [role, code])

  const reset = () => { stopSpeaking(); rec.reset(); a.reset() }
  const otherUrl = roomUrl(code, other(role))
  const aiLine = role === 'me' ? d.aiMe : d.aiCon
  const showAi = aiLine !== 'Bước này không dùng AI'
  const copy = async () => { try { await navigator.clipboard.writeText(otherUrl); setCopied(true) } catch { setCopied(false) } }

  return (
    <div className="room-wrap">
      <main className="m-page">
        <header className="m-top">
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ fontSize: 16, fontWeight: 700 }}>{ROLE_NAME[role]} <span style={{ color: 'var(--text-2)', fontWeight: 600 }}>· phòng {code}</span></p>
            <p style={{ fontSize: 12.5, color: 'var(--text-2)', display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: link === 'online' || link === 'local' ? 'var(--green)' : link === 'connecting' ? 'var(--yellow)' : 'var(--red)' }} />
              {LINK_TEXT[link]}{peer ? ` · ${ROLE_NAME[other(role)]} đã vào` : ` · chờ ${ROLE_NAME[other(role)]}`}
            </p>
          </div>
          <button className="m-menu" aria-expanded={invite} onClick={() => { setInvite(!invite); setSheet(false) }}>{invite ? 'Đóng' : `Mở ${ROLE_NAME[other(role)]}`}</button>
          <button className="m-menu" aria-expanded={sheet} onClick={() => { setSheet(!sheet); setInvite(false) }}>{sheet ? 'Đóng' : 'Bảng thử'}</button>
        </header>
        <p className="m-hint" aria-live="polite">{showAi ? <><span className="tag nb">AI</span> {aiLine}</> : d.hint}</p>
        {invite && (
          <div className="m-sheet" style={{ alignItems: 'center', textAlign: 'center' }}>
            <p className="t2">Mở {ROLE_NAME[other(role)]} trên điện thoại khác</p>
            <Qr text={otherUrl} />
            <p className="mu" style={{ fontSize: 14, wordBreak: 'break-all' }}>{otherUrl}</p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
              <button className="seg" onClick={() => void copy()}><I.Copy size={16} /> {copied ? 'Đã chép link' : 'Chép link'}</button>
              <a className="seg" href={otherUrl} target="_blank" rel="noopener" style={{ textDecoration: 'none' }}>Mở ở tab mới</a>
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
