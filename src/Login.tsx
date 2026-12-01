import * as I from './icons'
import { ChibiFill, ChibiHero } from './Splash'
import { fmtPhone, validPhone, type Actions, type Login as LoginState, type LoginRole } from './useDemo'

// Sign-in on each phone: the number first, then a one-time code. The demo sends no SMS: the code shows
// on screen as a simulated message, with a button to fill it in.
export function Login({ role, L, a, x }: { role: LoginRole; L: LoginState; a: Actions; x: (t: string) => string }) {
  const me = role === 'me'
  if (L.step === 'otp') {
    return (<>
      <div className="bar"><button className="back" aria-label="Quay lại" onClick={() => a.loginBack(role)}><I.Back size={22} /></button><p className="t2">Nhập mã xác thực</p></div>
      <div className="scr">
        <p className="mu">Mã gồm 6 số, gửi tới <b style={{ color: 'var(--text)' }}>{fmtPhone(L.draft)}</b></p>
        <div className="sms-sim" role="note" aria-label="Tin nhắn mô phỏng">
          <span className="sms-tag">Tin nhắn mô phỏng</span>
          <p>Mã xác thực Người Bảo Hộ của bạn là <b>{L.code}</b>. Không đưa mã này cho ai.</p>
          <button className="seg" onClick={() => a.loginOtp(role, L.code)}>Điền mã giúp tôi</button>
        </div>
        <label htmlFor={`otp-${role}`} className="mu" style={{ fontSize: 17 }}>Mã xác thực</label>
        <input id={`otp-${role}`} className="otp-input" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="••••••"
          value={L.otp} onChange={(e) => a.loginOtp(role, e.target.value)} />
        {L.err && <p className="err">{x(L.err)}</p>}
        <ChibiFill pose="bay" />
        <p style={{ fontSize: 15, color: 'var(--text-2)', textAlign: 'center' }}>Bản demo không gửi SMS thật.</p>
      </div>
    </>)
  }
  return (
    <div className="scr">
      <div className="login-hero"><ChibiHero size={120} /></div>
      <p className="t1">{me ? x('Chào Mẹ!') : 'Chào bạn!'}</p>
      <p className="mu">{me ? x('Mẹ nhập số điện thoại nha') : 'Nhập số điện thoại để bắt đầu'}</p>
      <div className="card">
        <label htmlFor={`phone-${role}`} className="mu" style={{ fontSize: 17 }}>Số điện thoại</label>
        <input id={`phone-${role}`} className="amount-input" type="tel" inputMode="tel" autoComplete="tel-national" placeholder="09xx xxx xxx"
          value={fmtPhone(L.draft)} onChange={(e) => a.loginType(role, e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') a.loginSend(role) }} />
        {L.err && <p className="err">{L.err}</p>}
      </div>
      <p style={{ fontSize: 15, lineHeight: 1.45, color: 'var(--text-2)' }}>{me ? x('Số này để Lan gọi cho Mẹ khi có dấu hiệu lừa.') : 'Số này để Mẹ gọi cho bạn khi cần.'}</p>
      <div className="sp" />
      <button className="btn" disabled={!validPhone(L.draft)} onClick={() => a.loginSend(role)}>Tiếp tục</button>
      <button className="btn t" onClick={() => a.loginSkip(role)}>Bỏ qua, dùng thử không cần số</button>
    </div>
  )
}
