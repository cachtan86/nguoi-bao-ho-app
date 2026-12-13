import * as I from './icons'
import { HONORIFICS, fmtPhone, habitOf, type Actions, type Derived, type State } from './useDemo'
import { DEMOS } from './scenarios'
import { aiConfigured } from './ai'
import { newCode, readRoom, roomUrl } from './room'
import { LAYERS } from './layers'
import { LEARN_DAYS, LEARN_MIN, type Clock } from './habits'

// Times on Mẹ's phone for trying the routine layers (dow 0 = Chủ nhật).
const CLOCKS: { label: string; at: Clock | null }[] = [
  { label: 'Giờ thật', at: null },
  { label: '6:40 thứ Tư (giờ đi chợ)', at: { dow: 3, h: 6, m: 40 } },
  { label: '8:30 thứ Ba (giờ mua thuốc)', at: { dow: 2, h: 8, m: 30 } },
  { label: '19:30 Chủ nhật (giờ gửi cháu)', at: { dow: 0, h: 19, m: 30 } },
  { label: '15:00 thứ Tư', at: { dow: 3, h: 15, m: 0 } },
  { label: '23:05 thứ Năm', at: { dow: 4, h: 23, m: 5 } },
]
const clockKey = (c: Clock | null) => (c ? `${c.dow}-${c.h}-${c.m}` : '')

function learnText(s: State): string {
  const H = habitOf(s)
  if (s.habitSrc === 'mau') return `Đang dùng ${H.list.length} thói quen của dữ liệu mẫu (các nút 1 chạm luôn dùng bộ này).`
  const L = H.learning
  if (!L.ready) return `Đang học: ${L.days}/${LEARN_DAYS} ngày, ${L.count}/${LEARN_MIN} lần chuyển. Chưa đủ thì chưa so giờ quen và tần suất.`
  return `Đã học ${H.list.length} thói quen từ ${L.count} lần chuyển trong ${L.days} ngày${H.loading ? ', AI đang gắn mục đích…' : H.by === 'ai' ? ' (AI gắn mục đích)' : ''}.`
}

export const DISCLAIMER = 'Bản thử để thảo luận sản phẩm. Tên, số tiền, số tài khoản là ví dụ.'

export function Controls({ s, d, a, reset, showReset = true }: { s: State; d: Derived; a: Actions; reset: () => void; showReset?: boolean }) {
  const inRoom = readRoom() !== null
  return (<>
    <div className="controls">
      <div className="grp" role="group" aria-label="Bấm thử 1 chạm">
        <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-2)' }}>Bấm thử 1 chạm:</span>
        {DEMOS.map((demo) => (
          <button key={demo.id} className={`seg demo${s.demo === demo.id ? ' on' : ''}`} onClick={() => a.runDemo(demo)} disabled={!!s.demo}>
            {s.demo === demo.id ? 'Đang chạy…' : demo.label}</button>
        ))}
      </div>
      {!aiConfigured && <span style={{ fontSize: 13, color: 'var(--red-text)' }}>Chưa nối Trợ lý AI (thiếu VITE_SUPABASE_URL)</span>}
    </div>
    <div className="controls">
      {/* 13/12: the seven warning layers for the transfer on Mẹ's phone; each lit layer is one sign. */}
      <div className="grp" role="group" aria-label="7 lớp cảnh báo">
        <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-2)' }}>7 lớp cảnh báo:</span>
        {LAYERS.map((l) => {
          const on = d.lit.find((x) => x.id === l.id)
          return <span key={l.id} className={`layer-pill${on ? ' on' : ''}`} title={on ? on.detail : l.what}>{l.id} · {l.name}</span>
        })}
      </div>
      <span style={{ fontSize: 12.5, color: 'var(--text-2)' }}>
        {s.ctx === 'transfer' || s.me === 'transfer' || s.me === 'verdict'
          ? `${d.lit.length} lớp sáng: ${d.lit.length === 0 ? 'cho chuyển' : d.lit.length === 1 ? 'hỏi Mẹ 2 câu' : 'giữ tiền lại'}. ${d.habitCheck?.line ?? ''}`
          : '0 lớp: cho chuyển. 1 lớp: hỏi Mẹ 2 câu. Từ 2 lớp: giữ tiền lại.'}
      </span>
      <div className="grp" role="group" aria-label="Giờ trên máy Mẹ">
        <label htmlFor="clock" style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-2)' }}>Giờ trên máy Mẹ:</label>
        <select id="clock" className="seg" value={clockKey(s.clock)} disabled={!!s.demo}
          onChange={(e) => a.setClock(CLOCKS.find((c) => clockKey(c.at) === e.target.value)?.at ?? null)}>
          {CLOCKS.map((c) => <option key={c.label} value={clockKey(c.at)}>{c.label}</option>)}
          {s.clock && !CLOCKS.some((c) => clockKey(c.at) === clockKey(s.clock)) && <option value={clockKey(s.clock)}>{d.clockText}</option>}
        </select>
        <button className={`seg dash${s.offToday >= 3 ? ' on' : ''}`} aria-pressed={s.offToday >= 3} disabled={!!s.demo} onClick={() => a.setOffToday(s.offToday >= 3 ? 0 : 3)}>
          {s.offToday >= 3 ? '✓ ' : ''}Mô phỏng: hôm nay đã chuyển 3 lần ngoài thói quen</button>
        <span style={{ fontSize: 12.5, color: 'var(--text-2)' }}>Hôm nay: {s.offToday} lần ngoài thói quen</span>
      </div>
      {/* 13/12 night: habits learned from the transfers Mẹ really sends on her phone, or the 30-day sample (demos). */}
      <div className="grp" role="group" aria-label="Thói quen dùng để so">
        <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-2)' }}>Thói quen:</span>
        <button className={`seg${s.habitSrc === 'that' ? ' on' : ''}`} aria-pressed={s.habitSrc === 'that'} disabled={!!s.demo} onClick={() => a.setHabitSrc('that')}>Học từ máy Mẹ</button>
        <button className={`seg${s.habitSrc === 'mau' ? ' on' : ''}`} aria-pressed={s.habitSrc === 'mau'} disabled={!!s.demo} onClick={() => a.setHabitSrc('mau')}>Dữ liệu mẫu 30 ngày</button>
        <span style={{ fontSize: 12.5, color: 'var(--text-2)' }}>{learnText(s)}</span>
        {a.canLearn && <>
          <button className="seg dash" disabled={!!s.demo} onClick={a.seedHabitLog}>Nạp 30 ngày mẫu vào máy này</button>
          <button className="seg dash" disabled={!!s.demo || s.habitThat.learning.count === 0} onClick={a.clearHabitLog}>Xóa lịch sử học</button>
        </>}
      </div>
    </div>
    <div className="controls">
      <div className="grp" role="group" aria-label="Kịch bản">
        <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-2)' }}>Mã QR người lạ:</span>
        <button className={`seg${s.tx.id === 'flag' ? ' on' : ''}`} aria-pressed={s.tx.id === 'flag'} onClick={() => a.setScenario('flag')} disabled={!!s.demo}>Ngân hàng cảnh báo người nhận</button>
        <button className={`seg${s.tx.id === 'clean' ? ' on' : ''}`} aria-pressed={s.tx.id === 'clean'} onClick={() => a.setScenario('clean')} disabled={!!s.demo}>Tài khoản sạch, chia nhỏ</button>
      </div>
      <div className="grp" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 2 }}>
        <button className={`seg dash${s.noAnsPlan ? ' on' : ''}`} aria-pressed={s.noAnsPlan} onClick={a.noAnswer} disabled={d.noAnsBusy}>
          {s.noAnsPlan ? '✓ ' : ''}Mô phỏng: Lan không nghe máy</button>
        <button className={`seg dash${s.remote ? ' on' : ''}`} aria-pressed={s.remote} onClick={a.flipRemote} disabled={!!s.demo}>
          {s.remote ? '✓ ' : ''}Mô phỏng: máy Mẹ bị điều khiển từ xa</button>
        {s.pendingProt && <button className="seg" onClick={a.applyPending}>Bỏ qua 24 giờ</button>}
        <span style={{ fontSize: 12.5, color: 'var(--text-2)' }}>Bật trước cũng được. Có tác dụng khi máy Mẹ đang giữ tiền lại.</span>
      </div>
    </div>
    <div className="controls">
      <div className="grp" role="group" aria-label="Người dùng máy Mẹ">
        <label htmlFor="honorific" style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-2)' }}>Lời chào máy Mẹ:</label>
        <select id="honorific" className="seg" value={s.honorific} onChange={(e) => a.setProfile(e.target.value, s.userName)}>
          {HONORIFICS.map((h) => <option key={h} value={h}>{h}</option>)}
        </select>
        <input aria-label="Tên" className="seg" style={{ width: 120 }} value={s.userName} placeholder="Tên" onChange={(e) => a.setProfile(s.honorific, e.target.value)} />
      </div>
    </div>
    <div className="controls">
      <div className="grp" role="group" aria-label="Số đã đăng nhập">
        <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-2)' }}>Đã đăng nhập:</span>
        <span className="seg" aria-label="Số máy Mẹ">Mẹ: {s.mePhone ? fmtPhone(s.mePhone) : s.meLogin.step === 'done' ? 'không có số' : 'chưa'}</span>
        {s.meLogin.step === 'done' && <button className="seg" onClick={() => a.logout('me')}>Đăng xuất máy Mẹ</button>}
        <span className="seg" aria-label="Số máy Lan">Lan: {s.lanPhone ? fmtPhone(s.lanPhone) : s.lanLogin.step === 'done' ? 'không có số' : 'chưa'}</span>
        {s.lanLogin.step === 'done' && <button className="seg" onClick={() => a.logout('lan')}>Đăng xuất máy Lan</button>}
      </div>
      <span style={{ fontSize: 12.5, color: 'var(--text-2)' }}>Số lấy từ lúc đăng nhập. Có số thì nút “Gọi” mở trình gọi của điện thoại; không có số thì cuộc gọi chỉ mô phỏng trên màn hình.</span>
    </div>
    <div className="controls">
      {showReset && <button className="reset" onClick={reset}><I.Reset size={18} />Làm lại</button>}
      {inRoom
        ? <a className="seg" href={location.pathname} style={{ textDecoration: 'none' }}>Xem cả 2 máy trên một màn hình</a>
        : <a className="seg demo" href={roomUrl(newCode())} style={{ textDecoration: 'none' }}><I.Phone size={16} /> Thử trên 2 máy thật</a>}
    </div>
  </>)
}
