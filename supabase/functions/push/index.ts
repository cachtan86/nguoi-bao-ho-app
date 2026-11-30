// Edge Function `push` (POST /functions/v1/push):
//   { task: 'sub',   room, role, sub }              save this browser's push subscription for the room and role
//   { task: 'unsub', sub }                          forget it
//   { task: 'send',  room, to, kind, xung_ho? }     notify every device of `to` in the room with a fixed text
// Subscriptions live in table public.push_subs (RLS on, no policies): only this function, using the
// service role key Supabase injects, can read or write it. VAPID keys come from Supabase Secrets.
import * as webpush from 'jsr:@negrel/webpush@0.5.0'
import { HttpError, kind, message, role, room, sub, vapidJwk } from './core.ts'

const URL_BASE = Deno.env.get('SUPABASE_URL') ?? ''
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
const VAPID_PUBLIC = Deno.env.get('VAPID_PUBLIC_KEY') ?? ''
const VAPID_PRIVATE = Deno.env.get('VAPID_PRIVATE_KEY') ?? ''
const SUBJECT = Deno.env.get('VAPID_SUBJECT') ?? 'https://nguoi-bao-ho.vercel.app'
let vapid: CryptoKeyPair | null = null
const vapidKeys = async () => (vapid ??= await webpush.importVapidKeys(vapidJwk(VAPID_PUBLIC, VAPID_PRIVATE)))

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' }
const json = (status: number, body: unknown) => Response.json(body, { status, headers: CORS })

// 30 calls a minute per IP, same as the AI function.
const hits = new Map<string, number[]>()
function limited(ip: string) {
  const now = Date.now()
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60_000)
  recent.push(now)
  hits.set(ip, recent)
  return recent.length > 30
}

const db = (path: string, init: RequestInit = {}) =>
  fetch(`${URL_BASE}/rest/v1/${path}`, { ...init, headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}`, 'Content-Type': 'application/json', ...(init.headers ?? {}) } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS })
  if (req.method !== 'POST') return json(405, { error: 'Chỉ nhận POST' })
  if (limited(req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'x')) return json(429, { error: 'Gửi dồn dập quá, thử lại sau.' })
  if (!VAPID_PUBLIC || !VAPID_PRIVATE || !SERVICE) return json(500, { error: 'Chưa cấu hình thông báo.' })
  try {
    const body = await req.json().catch(() => { throw new HttpError(400, 'JSON không hợp lệ') }) as Record<string, unknown>
    if (body.task === 'sub') {
      const s = sub(body.sub)
      const r = await db('push_subs?on_conflict=endpoint', {
        method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify({ endpoint: s.endpoint, room: room(body.room), role: role(body.role), p256dh: s.keys.p256dh, auth: s.keys.auth, updated_at: new Date().toISOString() }),
      })
      if (!r.ok) throw new HttpError(502, 'Không lưu được đăng ký thông báo.')
      return json(200, { ok: true })
    }
    if (body.task === 'unsub') {
      const s = sub(body.sub)
      await db(`push_subs?endpoint=eq.${encodeURIComponent(s.endpoint)}`, { method: 'DELETE' })
      return json(200, { ok: true })
    }
    if (body.task === 'send') {
      const code = room(body.room), to = role(body.to), k = kind(body.kind, to)
      const r = await db(`push_subs?room=eq.${code}&role=eq.${to}&select=endpoint,p256dh,auth`)
      if (!r.ok) throw new HttpError(502, 'Không đọc được danh sách máy.')
      const rows = await r.json() as { endpoint: string; p256dh: string; auth: string }[]
      const payload = JSON.stringify(message(k, to, code, body.xung_ho))
      // A fresh application server (and so a fresh ECDH key) for each send.
      const server = await webpush.ApplicationServer.new({ contactInformation: SUBJECT, vapidKeys: await vapidKeys() })
      let sent = 0, removed = 0
      await Promise.all(rows.map(async (row) => {
        try {
          await server.subscribe({ endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } })
            .pushTextMessage(payload, { ttl: 600, urgency: webpush.Urgency.High, topic: k })
          sent++
        } catch (e) {
          // The browser turned notifications off or the subscription expired: forget it.
          const status = e instanceof webpush.PushMessageError ? e.response.status : 0
          if (status === 404 || status === 410) {
            await db(`push_subs?endpoint=eq.${encodeURIComponent(row.endpoint)}`, { method: 'DELETE' })
            removed++
          }
        }
      }))
      return json(200, { sent, removed, devices: rows.length })
    }
    throw new HttpError(400, 'task không hợp lệ')
  } catch (e) {
    if (e instanceof HttpError) return json(e.status, { error: e.message })
    return json(500, { error: 'Có lỗi, thử lại nhé.' })
  }
})
