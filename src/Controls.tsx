import * as I from './icons'
import { HONORIFICS, fmtPhone, type Actions, type Derived, type State } from './useDemo'
import { DEMOS } from './scenarios'
import { aiConfigured } from './ai'
import { newCode, readRoom, roomUrl } from './room'

export const DISCLAIMER = 'Concept để thảo luận sản phẩm, không dùng logo hay nhận diện thương hiệu của MoMo. Tên, số tiền, số tài khoản là ví dụ.'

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
      <div className="grp" role="group" aria-label="Kịch bản">
        <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-2)' }}>Mã QR người lạ:</span>
        <button className={`seg${s.tx.id === 'flag' ? ' on' : ''}`} aria-pressed={s.tx.id === 'flag'} onClick={() => a.setScenario('flag')} disabled={!!s.demo}>MoMo cảnh báo người nhận</button>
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
