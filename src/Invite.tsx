import * as I from './icons'
import { Face } from './Faces'

// Pieces shared by both invite directions (01/12 tối): Mẹ invites a child (A1–A3), a child invites Mẹ (B1–B2).

// Send button: once sent, the chibi runs across it and the label says who we are waiting for.
export const SendButton = ({ sent, label, sentLabel, onClick }: { sent: boolean; label: string; sentLabel: string; onClick: () => void }) => (
  <div className="send-wrap">
    <button className={`btn${sent ? ' sent' : ''}`} onClick={onClick} disabled={sent}>{sent ? sentLabel : label}</button>
    {sent && <img src="/chibi-chay.webp" alt="" aria-hidden="true" className="send-run" width={72} height={59} />}
  </div>
)

// "… được báo khi" with the three cases, in the guarded person's own form of address ({Mẹ}).
export const NotifyCard = ({ title, h }: { title: string; h: string }) => {
  const H = h[0].toUpperCase() + h.slice(1)
  const rows = [
    { icon: <I.Send size={18} />, text: `${H} sắp chuyển cho người lạ, hoặc số tiền lớn` },
    { icon: <I.Phone size={18} />, text: `Có người giục, dọa, hoặc bảo ${h} giữ bí mật` },
    { icon: <I.LinkIc size={18} />, text: `${H} nhận tin lạ, link lạ, file lạ` },
  ]
  return (
    <div className="card rise d1" style={{ gap: 12 }}>
      <p className="t2" style={{ fontSize: 19, fontWeight: 700 }}>{title}</p>
      {rows.map((r) => (
        <div key={r.text} className="notify-row"><span className="notify-ic" aria-hidden="true">{r.icon}</span><span>{r.text}</span></div>
      ))}
    </div>
  )
}

// The chibi (flipped) points at the person being invited, whose photo sits in a dashed pink ring.
export const PointAt = ({ who }: { who: string }) => (
  <div className="point-row">
    <img src="/chibi-bay.webp" alt="" aria-hidden="true" className="chibi-point" width={120} height={125} style={{ width: 120, margin: 0, flex: 'none', scale: '-1 1' }} />
    <span className="face-ring"><Face who={who} size={84} /></span>
  </div>
)

// One row of a single-choice list (avatar, name, line under it, radio).
export const PickRow = ({ who, name, sub, on, onClick, disabled }: { who: string; name: string; sub: string; on: boolean; onClick: () => void; disabled?: boolean }) => (
  <button role="radio" aria-checked={on} className={`pick-row${on ? ' on' : ''}`} onClick={onClick} disabled={disabled}>
    <Face who={who} size={56} />
    <span className="pick-txt"><b>{name}</b><br /><span>{sub}</span></span>
    <span className="radio" aria-hidden="true" />
  </button>
)

// Last row of each list: picking from the phone book (not part of the demo).
export const ContactsRow = ({ name }: { name: string }) => (
  <div className="pick-row dashed" aria-disabled="true">
    <span className="add-dot big" aria-hidden="true"><I.Plus size={22} /></span>
    <span className="pick-txt"><b>{name}</b><br /><span>Chọn từ danh bạ</span></span>
  </div>
)
