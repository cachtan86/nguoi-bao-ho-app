import { useState } from 'react'
import * as I from './icons'
import { reportText, timeOfDay, type Actions, type Blocked, type Derived, type State } from './useDemo'
import { CallAction, CallBtn } from './MePhone'

const Avatar = ({ size, font, ring }: { size: number; font: number; ring?: boolean }) => (
  <div className="av" style={{ width: size, height: size, background: 'var(--brand-soft)', color: 'var(--brand)', fontSize: font, boxShadow: ring ? '0 0 0 16px rgba(255,255,255,.08)' : undefined }}>M</div>
)

const Header = () => (<div className="hdr"><p className="sm">MoMo Gia Đình · Chào buổi {timeOfDay()},</p><p className="lg">Lan</p></div>)

function Rows({ d }: { d: Derived }) {
  return (
    <div className="card" style={{ gap: 14 }}>
      {d.rows.map((r) => (
        <div key={r.k + r.v} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
          <span style={{ width: 10, height: 10, borderRadius: '50%', background: r.dot, marginTop: 7, flex: 'none' }} />
          <div><p className="mu" style={{ fontSize: 16 }}>{r.k}</p><p style={{ fontSize: 19, fontWeight: 600, lineHeight: 1.4, overflowWrap: 'anywhere' }}>{r.v}</p></div>
        </div>
      ))}
    </div>
  )
}

// Short alert first; the full rows only when Lan asks for them.
function Brief({ d, title, color }: { s: State; d: Derived; title: string; color: string }) {
  const [open, setOpen] = useState(false)
  return (<>
    <div className="card" style={{ gap: 8 }}>
      <p className="t2" style={{ color, fontSize: 22, fontWeight: 700 }}>{title}</p>
      <p style={{ fontSize: 20, lineHeight: 1.45, fontWeight: 600 }}>{d.alertLine}</p>
    </div>
    <div className="card row" style={{ gap: 12, background: 'var(--green-bg)', border: 0, alignItems: 'flex-start' }}>
      <img src="/chibi-dung.webp" alt="" className="chibi-mini" width={56} height={56} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <p className="mu" style={{ fontSize: 16, color: 'var(--green)', fontWeight: 700 }}>Lời khuyên từ trợ lý AI</p>
        <p style={{ fontSize: 19, fontWeight: 600, lineHeight: 1.4 }}>{d.lanAdvice}</p>
      </div>
    </div>
    <button className="btn o" aria-expanded={open} onClick={() => setOpen(!open)} style={{ minHeight: 52 }}>
      {open ? 'Ẩn chi tiết' : 'Xem chi tiết'}<span style={{ display: 'inline-flex', transform: open ? 'rotate(-90deg)' : 'rotate(90deg)' }}><I.Chevron size={20} /></span>
    </button>
    {open && <Rows d={d} />}
  </>)
}

function BlockedList({ s, d, a }: { s: State; d: Derived; a: Actions }) {
  const [copied, setCopied] = useState<number | null>(null)
  const copy = async (b: Blocked) => {
    try { await navigator.clipboard.writeText(reportText(b, d.mom)); setCopied(b.id) } catch { setCopied(-1) }
  }
  return (<>
    <div className="hdr" style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <button className="back" aria-label="Quay lại" onClick={a.conHome}><I.Back size={24} /></button>
      <p className="t1" style={{ color: 'inherit' }}>Mẹ đã chặn</p>
    </div>
    <div className="scr">
      <p className="mu" style={{ fontSize: 17 }}>Thông tin người gửi mã QR hay tin nhắn lừa đảo. Cần thì chép lại để trình báo công an.</p>
      {s.blockedList.length === 0 && <div className="card ctr" style={{ padding: 24 }}><p className="mu">Chưa có vụ nào.</p></div>}
      {s.blockedList.map((b) => (
        <div key={b.id} className="card" style={{ gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="ic" style={{ width: 44, height: 44, borderRadius: 14, background: 'var(--red-bg, #FDE7E7)', color: 'var(--red)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}><I.Ban size={24} /></span>
            <div style={{ minWidth: 0 }}><p className="t2" style={{ overflowWrap: 'anywhere' }}>{b.name}</p><p className="mu" style={{ fontSize: 15 }}>{b.time}</p></div>
          </div>
          {b.acc && <Field k="Số tài khoản" v={b.acc} />}
          {b.bank && <Field k="Ngân hàng" v={b.bank} />}
          {b.amt && <Field k="Số tiền đòi chuyển" v={`${b.amt} · Mẹ đã hủy`} />}
          {b.note && <Field k={b.kind === 'tin_la' ? 'Nội dung tin' : 'Lời nhắn'} v={`“${b.note}”`} />}
          {b.signs.length > 0 && <Field k="Dấu hiệu" v={b.signs.join(', ')} />}
          <button className="btn o" onClick={() => void copy(b)} style={{ minHeight: 52 }}><I.Copy size={20} />{copied === b.id ? 'Đã chép thông tin' : 'Chép thông tin để trình báo'}</button>
          {copied === -1 && <p className="mu" style={{ fontSize: 15 }}>Máy không cho chép tự động, Lan giữ ngón tay lên chữ để chép nhé.</p>}
        </div>
      ))}
      <div className="sp" />
      <a className="btn r" href="tel:113" style={{ minHeight: 60, textDecoration: 'none' }}><I.Phone size={22} />Gọi 113 (Công an)</a>
    </div>
  </>)
}

const Field = ({ k, v }: { k: string; v: string }) => (
  <div><p className="mu" style={{ fontSize: 15 }}>{k}</p><p style={{ fontSize: 18, fontWeight: 600, lineHeight: 1.4, overflowWrap: 'anywhere' }}>{v}</p></div>
)

export function LanPhone({ s, d, a }: { s: State; d: Derived; a: Actions }) {
  switch (s.con) {
    case 'blocked':
      return <BlockedList s={s} d={d} a={a} />
    case 'start':
      return (<><Header />
        <div className="scr">
          <div className="card row"><Avatar size={52} font={20} /><div><p className="t2">Mẹ</p><p className="mu" style={{ fontSize: 17 }}>Ví của Mẹ</p></div></div>
          <div className="card ctr" style={{ padding: '12px 12px 20px', gap: 12 }}>
            <img src="/mascot-banner.webp" alt="Linh vật Người Bảo Hộ cầm khiên chắn lừa đảo" className="mascot-banner" style={{ borderRadius: 14 }} />
            <p className="t2" style={{ fontSize: 21 }}>Bảo vệ Mẹ khỏi lừa đảo</p>
            <p className="mu">Biết ngay khi Mẹ có dấu hiệu bị lừa chuyển tiền.</p>
            <button className="btn" onClick={a.invite} style={{ marginTop: 6 }}>Mời Mẹ</button>
          </div>
        </div></>)

    case 'waiting':
      return (<><Header />
        <div className="scr">
          <div className="card ctr" style={{ padding: '28px 20px', gap: 12 }}>
            <Avatar size={88} font={34} />
            <p className="t2" style={{ fontSize: 21 }}>Đã gửi lời mời</p>
            <p className="mu">Chờ Mẹ đồng ý trên máy Mẹ</p>
            <div style={{ display: 'flex', gap: 8, marginTop: 4 }} aria-hidden="true">
              <span style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--brand)' }} /><span style={{ width: 10, height: 10, borderRadius: '50%', background: '#E3B3CE' }} /><span style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--border)' }} />
            </div>
          </div>
        </div></>)

    case 'home':
      return (<><Header />
        <div className="scr">
          <div className="card ctr" style={{ padding: '28px 20px', gap: 12 }}>
            <div className="big" style={{ width: 96, height: 96, background: 'var(--green-bg)', color: 'var(--green)' }}><I.ShieldCheck size={44} /></div>
            <p className="t2" style={{ fontSize: 22 }}>Mẹ đang an toàn</p>
            <p className="mu">{d.histText}</p>
          </div>
          <div className="card row"><Avatar size={52} font={20} /><div style={{ flex: 1 }}><p className="t2">Mẹ</p><p className="mu" style={{ fontSize: 17 }}>Người Bảo Hộ · Bật</p></div>
            <span style={{ width: 12, height: 12, borderRadius: '50%', background: 'var(--green)' }} aria-label="Đang bật" /></div>
          {s.blockedList.length > 0 && (
            <button className="card row" onClick={a.toBlocked} style={{ textAlign: 'left', cursor: 'pointer', font: 'inherit', color: 'inherit' }}>
              <span style={{ width: 52, height: 52, borderRadius: 16, background: 'var(--red-bg, #FDE7E7)', color: 'var(--red)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}><I.Ban size={26} /></span>
              <div style={{ flex: 1 }}><p className="t2">Mẹ đã chặn {s.blockedList.length} vụ</p><p className="mu" style={{ fontSize: 17 }}>Xem tên, số tài khoản để trình báo</p></div>
              <I.Chevron size={22} />
            </button>
          )}
          <div className="sp" />
          <p className="mu" style={{ textAlign: 'center', fontSize: 17 }}>Bạn chỉ nhận tin khi Mẹ có dấu hiệu bị lừa.</p>
        </div></>)

    case 'alert':
      return (<>
        <div className="hdr" style={{ background: 'var(--red)' }} role="alert">
          <span style={{ alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(255,255,255,.22)', borderRadius: 999, padding: '4px 12px', fontSize: 15, fontWeight: 700 }}>Người Bảo Hộ · Cần gọi ngay</span>
          <p style={{ marginTop: 6, fontSize: 30, fontWeight: 700 }}>Mẹ cần bạn ngay</p>
        </div>
        <div className="scr">
          <Brief s={s} d={d} title="Cảnh báo" color="var(--red)" />
          {s.noAns && <p className="mu" style={{ fontSize: 17, textAlign: 'center' }}>{s.backup ? `Đã quá 3 phút · Người Bảo Hộ đã báo thêm ${s.backup}` : 'Đã quá 3 phút · Mẹ chưa chọn người thứ hai để báo'}</p>}
          <div className="sp" />
          <CallAction phone={s.mePhone} onSim={a.callMe} onReal={a.realCall} className="btn g" style={{ minHeight: 68, fontSize: 21 }}><I.Phone size={24} />Gọi Mẹ</CallAction>
          {/* If the scammer keeps Mẹ on the line, a call cannot get through: put the words on her hold screen instead. */}
          {s.me === 'hold' && (s.lanMsg
            ? <p className="mu" style={{ textAlign: 'center', fontSize: 17, color: 'var(--green)', fontWeight: 700 }} aria-live="polite">Đã hiện và đọc to trên máy Mẹ</p>
            : <button className="btn o" onClick={a.lanNudge} style={{ minHeight: 56 }}>Nhắn chữ lên màn hình Mẹ</button>)}
        </div>
      </>)

    case 'mild':
      return (<>
        <div className="hdr" style={{ background: 'var(--yellow-bg)', color: 'var(--text)' }} role="status">
          <span style={{ alignSelf: 'flex-start', background: 'var(--guardian)', color: '#fff', borderRadius: 999, padding: '4px 12px', fontSize: 15, fontWeight: 700 }}>Người Bảo Hộ · Cần để ý</span>
          <p style={{ marginTop: 6, fontSize: 30, fontWeight: 700, color: 'var(--yellow-text)' }}>Có điều lạ ở Mẹ</p>
        </div>
        <div className="scr">
          <Brief s={s} d={d} title="Cần để ý" color="var(--yellow-text)" />
          <div className="sp" />
          <CallAction phone={s.mePhone} onSim={a.callMe} onReal={a.realCall} className="btn g"><I.Phone size={22} />Gọi Mẹ</CallAction>
          <button className="btn o" onClick={a.seen}>Đã xem</button>
        </div>
      </>)

    case 'calling':
      return (<div className="dark">
        <Avatar size={120} font={48} ring />
        <p style={{ marginTop: 20, fontSize: 30, fontWeight: 700 }}>Mẹ</p><p style={{ fontSize: 19, color: '#E2D9E0' }}>Đang gọi…</p>
        <div className="sp" />
        <CallBtn label="Hủy cuộc gọi" bg="var(--red)" onClick={a.restoreCall}><I.Close size={30} /></CallBtn>
      </div>)

    case 'incoming':
      return (<div className="dark">
        <Avatar size={120} font={48} ring />
        <p style={{ marginTop: 20, fontSize: 30, fontWeight: 700 }}>Mẹ</p><p style={{ fontSize: 19, color: '#E2D9E0' }}>đang gọi bạn…</p>
        <div className="sp" />
        <div style={{ display: 'flex', gap: 72 }}>
          <CallBtn label="Từ chối" bg="var(--red)" onClick={a.restoreCall}><I.Close size={30} /></CallBtn>
          <CallBtn label="Nghe" bg="var(--green)" onClick={a.pickUp}><I.Phone size={30} /></CallBtn>
        </div>
      </div>)

    case 'inCall':
      return (<div className="dark">
        <Avatar size={120} font={48} />
        <p style={{ marginTop: 20, fontSize: 30, fontWeight: 700 }}>Mẹ</p><p style={{ fontSize: 19, color: '#9FE0BC' }}>{s.realCall ? 'Đang gọi qua điện thoại' : '00:42'}</p>
        {s.ctx && (
          <div style={{ marginTop: 28, background: 'rgba(255,255,255,.1)', borderRadius: 18, padding: '14px 16px', textAlign: 'left', width: '100%' }}>
            <p style={{ fontSize: 16, color: '#E2D9E0' }}>Nên nói</p><p style={{ marginTop: 4, fontSize: 19, fontWeight: 600 }}>{d.sayText}</p>
          </div>
        )}
        <div className="sp" />
        <CallBtn label={s.realCall ? 'Gọi xong' : 'Kết thúc'} bg="var(--red)" onClick={a.endCall}><I.Close size={30} /></CallBtn>
      </div>)

    case 'outcome':
      return (<div className="scr" style={{ paddingTop: 56 }}>
        <p className="t1">Thế nào rồi?</p>
        <p className="mu">Lan chỉ khuyên. Mẹ là người bấm quyết định.</p>
        <div className="sp" />
        <button className="btn r" onClick={a.scam} style={{ minHeight: 68 }}>{d.scamLabel}</button>
        <button className="btn o" onClick={a.safe} style={{ minHeight: 68 }}>{d.safeLabel}</button>
        <div className="card row" style={{ gap: 12, marginTop: 8 }}>
          <span style={{ flex: 1, fontSize: 19, fontWeight: 600 }}>Phản ánh cho MoMo</span>
          <button className={`sw${s.report ? ' on' : ''}`} aria-label="Phản ánh cho MoMo" aria-pressed={s.report} onClick={a.toggleReport}><span className="knob" /></button>
        </div>
      </div>)

    case 'done':
      return (<div className="scr ctr" style={{ paddingTop: 96 }}>
        <div className="big" style={{ background: 'var(--green-bg)', color: 'var(--green)' }}><I.Check size={48} /></div>
        <p className="t1">{d.doneTitle}</p><p className="mu">{d.doneText}</p>
        <div className="sp" />
        {s.blockedList.length > 0 && <button className="btn o" onClick={a.toBlocked}><I.Ban size={20} />Xem người Mẹ đã chặn</button>}
        <button className="btn" onClick={a.conDone}>Xong</button>
      </div>)
  }
}
