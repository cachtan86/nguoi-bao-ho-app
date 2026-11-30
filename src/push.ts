// Web Push (browser side): turn notifications on for this device's room and role, and ask the `push` Edge Function
// to notify the other phone. Only fixed message kinds are sent; texts live on the server.
import type { Role } from './room'

// VAPID public key (public by design; the private one is only in Supabase Secrets).
const VAPID_PUBLIC = 'BCSa26gnvWugEg0-FCREw1XSVYIuvpeXqqz_WPCMlejvS1n8f9a4z0Tqe8zBJ9h5sMgylcjkBL03NIbepvwMAoM'
const URL_BASE = import.meta.env.VITE_SUPABASE_URL as string | undefined
const KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

export type PushKind = 'alert' | 'mild' | 'nudge' | 'invite' | 'call'
// on: turned on · off: can be turned on · need-install: iPhone, must "Add to Home Screen" first · blocked: denied in settings
export type PushState = 'on' | 'off' | 'need-install' | 'blocked' | 'unsupported'

const isIos = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
export const isStandalone = () => matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true

function call(body: Record<string, unknown>) {
  if (!URL_BASE) return Promise.reject(new Error('Chưa nối máy chủ'))
  return fetch(`${URL_BASE}/functions/v1/push`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(KEY ? { apikey: KEY, Authorization: `Bearer ${KEY}` } : {}) },
    body: JSON.stringify(body),
    keepalive: true,
  })
}

const keyBytes = (b64: string) => {
  const s = atob(b64.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (b64.length % 4)) % 4))
  return Uint8Array.from(s, (c) => c.charCodeAt(0))
}

export async function pushState(): Promise<PushState> {
  if (!('serviceWorker' in navigator) || !('Notification' in window)) return isIos() && !isStandalone() ? 'need-install' : 'unsupported'
  if (!('PushManager' in window)) return isIos() && !isStandalone() ? 'need-install' : 'unsupported'
  if (Notification.permission === 'denied') return 'blocked'
  if (Notification.permission !== 'granted') return 'off'
  const reg = await navigator.serviceWorker.ready
  return (await reg.pushManager.getSubscription()) ? 'on' : 'off'
}

// Must run from a tap (browsers only ask for permission after a user gesture).
export async function enablePush(room: string, role: Role): Promise<PushState> {
  const st = await pushState()
  if (st === 'need-install' || st === 'unsupported' || st === 'blocked') return st
  if (Notification.permission !== 'granted' && (await Notification.requestPermission()) !== 'granted') return Notification.permission === 'denied' ? 'blocked' : 'off'
  const reg = await navigator.serviceWorker.ready
  const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(VAPID_PUBLIC) }))
  const r = await call({ task: 'sub', room, role, sub: sub.toJSON() })
  if (!r.ok) throw new Error('Không lưu được đăng ký thông báo')
  return 'on'
}

// Already on (e.g. reopened from the home screen): make sure the server knows this device's current room and role.
export async function refreshPush(room: string, role: Role) {
  if ((await pushState()) !== 'on') return
  const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription()
  if (sub) await call({ task: 'sub', room, role, sub: sub.toJSON() }).catch(() => {})
}

export function sendPush(room: string, to: Role, kind: PushKind, xungHo?: string) {
  void call({ task: 'send', room, to, kind, xung_ho: xungHo }).catch(() => {})
}
