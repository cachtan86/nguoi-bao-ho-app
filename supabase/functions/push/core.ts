// Web Push for Người Bảo Hộ: pure parts (input checks and the fixed notification texts), so they can be tested.
// Messages are fixed templates chosen by `kind`; callers cannot send free text to someone else's phone.

export type Role = 'me' | 'lan'
export type Kind = 'alert' | 'mild' | 'nudge' | 'invite' | 'call'
export type Sub = { endpoint: string; keys: { p256dh: string; auth: string } }

export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message) }
}

const HONORIFICS = ['mẹ', 'bố', 'bác', 'cô', 'chú', 'bà', 'ông', 'chị', 'anh']
// Only real push services, so the function never posts to an arbitrary address (no SSRF).
const PUSH_HOSTS = ['fcm.googleapis.com', 'android.googleapis.com', 'updates.push.services.mozilla.com', 'web.push.apple.com']
const PUSH_SUFFIXES = ['.push.apple.com', '.notify.windows.com', '.push.services.mozilla.com']

export function room(v: unknown): string {
  if (typeof v !== 'string' || !/^[a-z0-9]{4,16}$/.test(v)) throw new HttpError(400, 'Mã phòng không hợp lệ')
  return v
}
export function role(v: unknown): Role {
  if (v !== 'me' && v !== 'lan') throw new HttpError(400, 'Vai không hợp lệ')
  return v
}

export function sub(v: unknown): Sub {
  const s = v as Sub
  if (!s || typeof s !== 'object' || typeof s.endpoint !== 'string' || s.endpoint.length > 1000) throw new HttpError(400, 'Đăng ký thông báo không hợp lệ')
  let url: URL
  try { url = new URL(s.endpoint) } catch { throw new HttpError(400, 'Đăng ký thông báo không hợp lệ') }
  const host = url.hostname
  if (url.protocol !== 'https:' || !(PUSH_HOSTS.includes(host) || PUSH_SUFFIXES.some((x) => host.endsWith(x))))
    throw new HttpError(400, 'Dịch vụ thông báo không được hỗ trợ')
  const k = s.keys
  const b64 = /^[A-Za-z0-9_-]+=*$/
  if (!k || typeof k.p256dh !== 'string' || typeof k.auth !== 'string' || !b64.test(k.p256dh) || !b64.test(k.auth) || k.p256dh.length > 200 || k.auth.length > 100)
    throw new HttpError(400, 'Đăng ký thông báo không hợp lệ')
  return { endpoint: s.endpoint, keys: { p256dh: k.p256dh, auth: k.auth } }
}

// Which phone each kind may go to: alerts go to Lan, Lan's message goes to Mẹ, invites and calls either way
// (01/12 tối: invites go both ways, Mẹ can invite her child).
const TO: Record<Kind, Role[]> = { alert: ['lan'], mild: ['lan'], nudge: ['me'], invite: ['me', 'lan'], call: ['me', 'lan'] }

export function kind(v: unknown, to: Role): Kind {
  if (typeof v !== 'string' || !(v in TO)) throw new HttpError(400, 'Loại thông báo không hợp lệ')
  if (!TO[v as Kind].includes(to)) throw new HttpError(400, 'Thông báo này không gửi cho vai đó')
  return v as Kind
}

const cap = (w: string) => w[0].toUpperCase() + w.slice(1)

// Fixed texts. On Mẹ's phone the chosen form of address is used (CLAUDE.md: never hard-code "Mẹ" there).
export function message(k: Kind, to: Role, roomCode: string, xungHo: unknown) {
  const h = typeof xungHo === 'string' && HONORIFICS.includes(xungHo) ? xungHo : 'mẹ'
  const H = cap(h)
  const t: Record<Kind, { title: string; body: string }> = {
    alert: { title: 'Mẹ cần bạn ngay', body: 'Người Bảo Hộ thấy dấu hiệu lừa đảo. Bấm để xem và gọi Mẹ.' },
    mild: { title: 'Cần để ý: có điều lạ ở Mẹ', body: 'Mẹ đang chuyển tiền khác thường. Bấm để xem.' },
    nudge: { title: 'Lời nhắn từ Lan', body: `${H} cúp máy người lạ đi, Lan đang gọi.` },
    invite: to === 'me'
      ? { title: `Lan muốn bảo vệ ${H}`, body: 'Bấm để xem lời mời Người Bảo Hộ.' }
      : { title: `${H} mời bạn làm người bảo hộ`, body: 'Bấm để xem lời mời Người Bảo Hộ.' },
    call: to === 'me' ? { title: `Lan đang gọi ${H}`, body: 'Bấm để nghe.' } : { title: 'Mẹ đang gọi bạn', body: 'Bấm để nghe.' },
  }
  return {
    ...t[k],
    url: `/?phong=${roomCode}&vai=${to}`,
    tag: `nbh-${roomCode}-${k}`,
    // Urgent ones stay on screen until tapped and vibrate harder (Android).
    urgent: k === 'alert' || k === 'nudge' || k === 'call',
  }
}

// VAPID keys are stored in the usual web-push form (base64url: 65-byte public point, 32-byte private scalar);
// the Deno library wants JWK, so convert here.
const fromB64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4)), (c) => c.charCodeAt(0))
const toB64url = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
export function vapidJwk(publicKey: string, privateKey: string): { publicKey: JsonWebKey; privateKey: JsonWebKey } {
  const pub = fromB64url(publicKey)
  if (pub.length !== 65 || pub[0] !== 4 || fromB64url(privateKey).length !== 32) throw new Error('VAPID key sai định dạng')
  const x = toB64url(pub.slice(1, 33)), y = toB64url(pub.slice(33))
  return {
    publicKey: { kty: 'EC', crv: 'P-256', x, y, ext: true },
    privateKey: { kty: 'EC', crv: 'P-256', x, y, d: privateKey, ext: false },
  }
}
