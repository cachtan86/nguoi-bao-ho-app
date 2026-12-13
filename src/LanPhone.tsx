import { useState } from 'react'
import * as I from './icons'
import { WARDS, displayName, fmtPhone, pendingText, reportText, timeOfDay, type Actions, type Blocked, type Derived, type State } from './useDemo'
import { ContactsRow, NotifyCard, PickRow, PointAt, SendButton } from './Invite'

// Lan's emergency freeze of Mẹ's outgoing transfers (only if Mẹ allowed it at setup).
function LockControl({ s, a }: { s: State; a: Actions }) {
  if (!s.lanLock) return null
  return s.locked
    ? (<div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
        <span style={{ fontSize: 17, fontWeight: 700, color: 'var(--red-text)' }}>Đã tạm khóa chuyển tiền</span>
        <button className="seg" onClick={a.lanUnlock}>Mở khóa</button></div>)
    : <button className="btn rr" onClick={a.lanLockOn} style={{ minHeight: 56 }}><I.Lock size={20} />Tạm khóa chuyển tiền</button>
}
import { Login } from './Login'
import { CallAction, CallBtn } from './MePhone'
import { Face } from './Faces'
import { ChibiFill, ChibiHero } from './Splash'

// Mẹ's photo everywhere on Lan's phone (AI-made portrait, see Faces.tsx).
const Avatar = ({ size, ring }: { size: number; font?: number; ring?: boolean }) => <Face who="Mẹ" size={size} ring={ring} />

// Same pink header as Mẹ's home: the guardian chibi flies in and hovers in the empty corner.
// It greets the guardian by name (Lan, or Tuấn when Mẹ invited him).
const Header = ({ name = 'Lan' }: { name?: string }) => (<div className="hdr hdr-fly"><span className="hdr-tag">Người Bảo Hộ</span><p className="sm">Chào buổi {timeOfDay()},</p><p className="lg">{name}</p>
  <img src="/chibi-bay.webp" alt="" aria-hidden="true" className="chibi-fly" width={112} height={116} /></div>)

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

// Today's alerts as one line; Lan taps it to see each one (Huy 13/12).
function HistoryCard({ items }: { items: Derived['lanHistory'] }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="card" style={{ gap: 0, padding: 0 }}>
      <button className="hist-head" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="hist-dot" style={{ background: items.some((h) => h.level === 'strong') ? 'var(--red)' : 'var(--yellow)' }} aria-hidden="true" />
        <span style={{ flex: 1, textAlign: 'left' }}>Hôm nay có {items.length} cảnh báo</span>
        <span style={{ display: 'inline-flex', transform: open ? 'rotate(-90deg)' : 'rotate(90deg)' }}><I.Chevron size={20} /></span>
      </button>
      {open && (
        <div style={{ padding: '0 16px 10px' }}>
          {items.map((h) => (
            <div key={h.id} className="hist-row">
              <span className="hist-dot" style={{ background: h.level === 'strong' ? 'var(--red)' : 'var(--yellow)' }} aria-hidden="true" />
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                  <p style={{ fontSize: 17, fontWeight: 600, lineHeight: 1.35, flex: 1, minWidth: 0 }}>{h.title}</p>
                  <span className="mu" style={{ fontSize: 14, flex: 'none' }}>{h.time}</span>
                </div>
                {h.outcome && <p className="mu" style={{ fontSize: 15 }}>{h.outcome}</p>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// Short alert first; the full rows only when Lan asks for them.
function Brief({ d }: { s: State; d: Derived }) {
  const [open, setOpen] = useState(false)
  return (<>
    <div className="card" style={{ gap: 8 }}>
      <p style={{ fontSize: 20, lineHeight: 1.45, fontWeight: 600 }}>{d.alertLine}</p>
    </div>
    <div className="card row" style={{ gap: 12, background: 'var(--green-bg)', border: 0, alignItems: 'flex-start' }}>
      <img src="/chibi-dung.webp" alt="" className="chibi-mini" width={56} height={56} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <p className="mu" style={{ fontSize: 16, color: 'var(--green)', fontWeight: 700 }}>Lời khuyên từ trợ lý AI</p>
        <p style={{ fontSize: 19, fontWeight: 600, lineHeight: 1.4 }}>{d.lanAdvice.act}</p>
        {d.lanAdvice.say && <p style={{ fontSize: 17, lineHeight: 1.45, color: 'var(--text)' }}>Có thể nói: “{d.lanAdvice.say}”</p>}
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
      <p className="mu" style={{ fontSize: 17 }}>Thông tin kẻ lừa, chép lại để trình báo công an.</p>
      {s.blockedList.length === 0 && <div className="card ctr" style={{ padding: 24 }}><p className="mu">Chưa có vụ nào.</p></div>}
      {s.blockedList.map((b) => (
        <div key={b.id} className="card" style={{ gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="ic" style={{ width: 44, height: 44, borderRadius: 14, background: 'var(--red-bg, #FDECEC)', color: 'var(--red)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}><I.Ban size={24} /></span>
            <div style={{ minWidth: 0 }}><p className="t2" style={{ overflowWrap: 'anywhere' }}>{b.name}</p><p className="mu" style={{ fontSize: 15 }}>{b.time}</p></div>
          </div>
          {b.acc && <Field k="Số tài khoản" v={b.acc} />}
          {b.bank && <Field k="Ngân hàng" v={b.bank} />}
          {b.amt && <Field k="Số tiền đòi chuyển" v={`${b.amt} (Mẹ đã hủy)`} />}
          {b.note && <Field k={b.kind === 'tin_la' ? 'Nội dung tin' : 'Lời nhắn'} v={`“${b.note}”`} />}
          {b.signs.length > 0 && <Field k="Dấu hiệu" v={b.signs.join(', ')} />}
          <button className="btn o" onClick={() => void copy(b)} style={{ minHeight: 52 }}><I.Copy size={20} />{copied === b.id ? 'Đã chép' : 'Chép để trình báo'}</button>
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
  if (s.lanLogin.step !== 'done') return <Login role="lan" L={s.lanLogin} a={a} x={(t) => t} />
  switch (s.con) {
    case 'blocked':
      return <BlockedList s={s} d={d} a={a} />
    case 'start':
      // B1: who does Lan want to guard? (An invite from Mẹ replaces this screen with A3.)
      return (<><Header name={s.guardian} />
        <div className="scr">
          <div className="card rise" style={{ gap: 6 }}>
            <p className="t2" style={{ fontSize: 22, fontWeight: 800 }}>Bạn muốn bảo hộ ai?</p>
            <p className="mu" style={{ fontSize: 17 }}>Chọn một người trong gia đình. Có thể thêm người khác sau.</p>
          </div>
          <div className="pick-list rise d1" role="radiogroup" aria-label="Người được bảo hộ">
            {WARDS.map((w) => <PickRow key={w.id} who={w.face ?? (w.name || w.label)} name={w.label} sub="Chưa liên kết" on={s.ward === w.id} onClick={() => a.pickWard(w.id)} />)}
            <ContactsRow name="Thêm người khác" />
          </div>
          <div className="sp" />
          <button className="btn" onClick={a.toSend}>Tiếp tục</button>
        </div></>)

    case 'send':
    case 'waiting': {
      const w = WARDS.find((x) => x.id === s.ward) ?? WARDS[0]
      const h = s.honorific.trim() || 'mẹ'
      const H = h[0].toUpperCase() + h.slice(1)
      if (s.con === 'waiting' && s.inviteBy === 'me') {
        // Lan accepted Mẹ's invite; Mẹ is now choosing how she is protected.
        return (<><Header name={s.guardian} />
          <div className="scr">
            <div className="card ctr rise" style={{ padding: '24px 20px', gap: 10 }}>
              <PointAt who={h === 'mẹ' ? 'Mẹ' : displayName(s.honorific, s.userName)} />
              <p className="t2" style={{ fontSize: 21, fontWeight: 800 }}>Bạn đã nhận bảo hộ {H}</p>
              <p className="mu" style={{ fontSize: 17 }}>Chờ {h} cài đặt xong</p>
            </div>
            <ChibiFill pose="chay" />
          </div></>)
      }
      // B2: send the invite; once sent, the button says who we are waiting for.
      const sent = s.con === 'waiting'
      return (<><Header name={s.guardian} />
        <div className="scr">
          {!sent && <button className="link-back" onClick={a.backToPick}><I.Back size={18} />Đổi người</button>}
          <div className="card ctr rise" style={{ padding: '18px 18px 20px', gap: 10 }}>
            <PointAt who={w.face ?? (w.name || w.label)} />
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
              <p className="t2" style={{ fontSize: 21, fontWeight: 800 }}>{w.label}</p><span className="chip-pending">Chưa liên kết</span>
            </div>
          </div>
          <NotifyCard title="Người bảo hộ được báo khi" h={h} />
          <div className="sp" />
          <SendButton sent={sent} label={`Mời ${H}`} sentLabel={`Đã gửi, đang chờ ${H}`} onClick={a.invite} />
          {!sent && <p style={{ fontSize: 15, color: 'var(--text-2)', textAlign: 'center' }}>Lời mời sẽ hiện trên máy của {H}.</p>}
        </div></>)
    }

    case 'invited': {
      // A3: Mẹ invited this person to be her guardian.
      const h = s.honorific.trim() || 'mẹ'
      const H = h[0].toUpperCase() + h.slice(1)
      return (<><Header name={s.guardian} />
        <div className="scr">
          <div className="card ctr rise" style={{ padding: '18px 18px 20px', gap: 10 }}>
            <PointAt who={h === 'mẹ' ? 'Mẹ' : displayName(s.honorific, s.userName)} />
            <p className="t2" style={{ fontSize: 22, fontWeight: 800 }}>{displayName(s.honorific, s.userName)} muốn bạn làm người bảo hộ</p>
          </div>
          <NotifyCard title="Bạn sẽ được báo khi" h={h} />
          <div className="sp" />
          <button className="btn" onClick={a.guardianAgree}>Đồng ý bảo hộ {H}</button>
          <button className="btn t" onClick={a.guardianLater}>Để sau</button>
        </div></>)
    }

    case 'home': {
      // 01/12 "Mẹ tự quyết": Lan gets no live alerts; she sees the history only if Mẹ allowed it.
      const tu = s.mode === 'tu'
      const showHist = !tu || s.lanHist
      return (<><Header name={s.guardian} />
        <div className="scr">
          {s.pendingProt && (
            <div className="card pend-card" role="alert">
              <p className="t2" style={{ fontSize: 19 }}>Mẹ vừa đổi cài đặt</p>
              <p className="mu" style={{ fontSize: 17 }}>{pendingText(s)[0].toUpperCase() + pendingText(s).slice(1)}, có hiệu lực sau 24 giờ</p>
              <CallAction phone={s.mePhone} onSim={a.callMe} onReal={a.afterRealCall} className="btn g" style={{ minHeight: 52, fontSize: 18 }}><I.Phone size={20} />Gọi Mẹ</CallAction>
              <LockControl s={s} a={a} />
            </div>
          )}
          {!s.pendingProt && s.locked && <LockControl s={s} a={a} />}
          {tu && (
            <div className="card ctr" style={{ padding: showHist ? '18px 18px' : '28px 20px', gap: 10 }}>
              {!showHist && <ChibiHero size={120} />}
              <p className="t2" style={{ fontSize: 21 }}>Mẹ tự quyết</p>
              <p className="mu">Bạn không nhận cảnh báo</p>
            </div>
          )}
          {!showHist ? null : d.lanHistory.length === 0 ? (
            <div className="card ctr" style={{ padding: '28px 20px', gap: 12 }}>
              <ChibiHero pose="nam" size={130} />
              <p className="t2" style={{ fontSize: 22 }}>Mẹ đang an toàn</p>
              <p className="mu">Chưa có cảnh báo nào</p>
            </div>
          ) : (
            <HistoryCard items={d.lanHistory} />
          )}
          <div className="card row"><Avatar size={52} font={20} /><div style={{ flex: 1 }}><p className="t2">Mẹ</p><p className="mu" style={{ fontSize: 17 }}>{(s.mePhone ? `${fmtPhone(s.mePhone)}, ` : '') + (tu ? 'Mẹ tự quyết' : 'Người Bảo Hộ đang bật')}</p></div>
            <span style={{ width: 12, height: 12, borderRadius: '50%', background: 'var(--green)' }} aria-label="Đang bật" /></div>
          {showHist && s.blockedList.length > 0 && (
            <button className="card row" onClick={a.toBlocked} style={{ textAlign: 'left', cursor: 'pointer', font: 'inherit', color: 'inherit' }}>
              <span style={{ width: 52, height: 52, borderRadius: 16, background: 'var(--red-bg, #FDECEC)', color: 'var(--red)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}><I.Ban size={26} /></span>
              <div style={{ flex: 1 }}><p className="t2">Mẹ đã chặn {s.blockedList.length} vụ</p><p className="mu" style={{ fontSize: 17 }}>Xem tên, số tài khoản để trình báo</p></div>
              <I.Chevron size={22} />
            </button>
          )}
          <div className="sp" />
          <p className="mu" style={{ textAlign: 'center', fontSize: 17 }}>{tu ? '' : 'Bạn chỉ nhận tin khi Mẹ có dấu hiệu bị lừa.'}</p>
        </div></>)
    }

    case 'alert':
      return (<>
        <div className="hdr alert-hdr" style={{ background: 'var(--red)', color: '#fff' }} role="alert">
          <p className="alert-kicker"><I.Alert size={18} />Cần gọi ngay</p>
          <p className="alert-title">Mẹ cần bạn ngay</p>
        </div>
        <div className="scr">
          <Brief s={s} d={d} />
          {s.noAns && <p className="mu" style={{ fontSize: 17, textAlign: 'center' }}>{s.backup ? `Đã quá 3 phút, Người Bảo Hộ đã báo thêm ${s.backup}` : 'Đã quá 3 phút mà Mẹ chưa chọn người thứ hai để báo'}</p>}
          <div className="sp" />
          <CallAction phone={s.mePhone} onSim={a.callMe} onReal={a.afterRealCall} className="btn g" style={{ minHeight: 68, fontSize: 21 }}><I.Phone size={24} />Gọi Mẹ</CallAction>
          {/* If the scammer keeps Mẹ on the line, a call cannot get through: put the words on her hold screen instead. */}
          {s.me === 'hold' && (s.lanMsg
            ? <p className="mu" style={{ textAlign: 'center', fontSize: 17, color: 'var(--green)', fontWeight: 700 }} aria-live="polite">Đã hiện và đọc to trên máy Mẹ</p>
            : <button className="btn o" onClick={a.lanNudge} style={{ minHeight: 56 }}>Nhắn chữ lên màn hình Mẹ</button>)}
          {s.ctx === 'transfer' && !s.paid && <LockControl s={s} a={a} />}
        </div>
      </>)

    case 'mild':
      return (<>
        <div className="hdr alert-hdr" style={{ background: 'var(--yellow-bg)', color: 'var(--yellow-text)' }} role="status">
          <p className="alert-kicker"><I.Exclaim size={18} />{d.alertKicker}</p>
          <p className="alert-title">{d.alertTitle}</p>
        </div>
        <div className="scr">
          <Brief s={s} d={d} />
          <div className="sp" />
          <CallAction phone={s.mePhone} onSim={a.callMe} onReal={a.afterRealCall} className="btn g"><I.Phone size={22} />Gọi Mẹ</CallAction>
          <button className="btn o" onClick={a.seen}>Đã xem</button>
        </div>
      </>)

    case 'calling':
      return (<div className="dark">
        <Avatar size={120} font={48} ring />
        <p style={{ marginTop: 20, fontSize: 30, fontWeight: 700 }}>Mẹ</p><p style={{ fontSize: 19, color: '#E8DFCF' }}>Đang gọi…</p>
        <div className="sp" />
        <CallBtn label="Hủy cuộc gọi" bg="var(--red)" onClick={a.restoreCall}><I.Close size={30} /></CallBtn>
      </div>)

    case 'incoming':
      return (<div className="dark">
        <Avatar size={120} font={48} ring />
        <p style={{ marginTop: 20, fontSize: 30, fontWeight: 700 }}>Mẹ</p><p style={{ fontSize: 19, color: '#E8DFCF' }}>đang gọi bạn…</p>
        <div className="sp" />
        <div style={{ display: 'flex', gap: 72 }}>
          <CallBtn label="Từ chối" bg="var(--red)" onClick={a.restoreCall}><I.Close size={30} /></CallBtn>
          <CallBtn label="Nghe" bg="var(--green)" onClick={a.pickUp}><I.Phone size={30} /></CallBtn>
        </div>
      </div>)

    case 'inCall':
      return (<div className="dark">
        <Avatar size={120} font={48} />
        <p style={{ marginTop: 20, fontSize: 30, fontWeight: 700 }}>Mẹ</p><p style={{ fontSize: 19, color: '#9FE0BC' }}>00:42</p>
        {s.ctx && (
          <div style={{ marginTop: 28, background: 'rgba(255,255,255,.1)', borderRadius: 18, padding: '14px 16px', textAlign: 'left', width: '100%' }}>
            <p style={{ fontSize: 16, color: '#E8DFCF' }}>Nên nói</p><p style={{ marginTop: 4, fontSize: 19, fontWeight: 600 }}>{d.sayText}</p>
          </div>
        )}
        <div className="sp" />
        <CallBtn label="Kết thúc" bg="var(--red)" onClick={a.endCall}><I.Close size={30} /></CallBtn>
      </div>)

    case 'outcome':
      return (<div className="scr" style={{ paddingTop: 56 }}>
        <p className="t1">Kết quả cuộc gọi</p>
        <p className="mu">Lan khuyên, Mẹ là người quyết định.</p>
        <ChibiFill pose="dung" />
        <button className="btn r" onClick={a.scam} style={{ minHeight: 68 }}>{d.scamLabel}</button>
        <button className="btn o" onClick={a.safe} style={{ minHeight: 68 }}>{d.safeLabel}</button>
        <div className="card row" style={{ gap: 12, marginTop: 8 }}>
          <span style={{ flex: 1, fontSize: 19, fontWeight: 600 }}>Báo ngân hàng</span>
          <button className={`sw${s.report ? ' on' : ''}`} aria-label="Báo ngân hàng" aria-pressed={s.report} onClick={a.toggleReport}><span className="knob" /></button>
        </div>
      </div>)

    case 'done':
      return (<div className="scr ctr" style={{ paddingTop: 96 }}>
        <ChibiHero pose="bay" />
        <p className="t1">{d.doneTitle}</p><p className="mu">{d.doneText}</p>
        <div className="sp" />
        {s.blockedList.length > 0 && <button className="btn o" onClick={a.toBlocked}><I.Ban size={20} />Xem người Mẹ đã chặn</button>}
        <button className="btn" onClick={a.conDone}>Xong</button>
      </div>)
  }
}
