// Run: cd supabase/functions/push && deno test --allow-env --allow-read core.test.ts   (no network, no keys)
import { assertEquals, assertThrows } from 'jsr:@std/assert@1'
import * as webpush from 'jsr:@negrel/webpush@0.5.0'
import { HttpError, kind, message, room, role, sub, vapidJwk } from './core.ts'

const b64url = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

async function fakeSub(endpoint = 'https://fcm.googleapis.com/fcm/send/abc123') {
  const kp = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])
  const raw = new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey))
  return { endpoint, keys: { p256dh: b64url(raw), auth: b64url(crypto.getRandomValues(new Uint8Array(16))) } }
}

Deno.test('room and role checks', () => {
  assertEquals(room('12345'), '12345')
  assertEquals(room('k7m2p9x4qtw3'), 'k7m2p9x4qtw3')
  for (const bad of ['12', 'ABCDE', 'a'.repeat(17), 12345, '12345;drop', 'abc-def']) assertThrows(() => room(bad), HttpError)
  assertEquals(role('lan'), 'lan')
  assertThrows(() => role('admin'), HttpError)
})

Deno.test('subscription: only real push services over https', async () => {
  const ok = await fakeSub()
  assertEquals(sub(ok).endpoint, ok.endpoint)
  for (const ep of ['https://web.push.apple.com/QO', 'https://updates.push.services.mozilla.com/wpush/v2/x', 'https://wns2-par02p.notify.windows.com/w/?token=x'])
    assertEquals(sub({ ...ok, endpoint: ep }).endpoint, ep)
  for (const ep of ['http://fcm.googleapis.com/x', 'https://evil.example.com/x', 'https://fcm.googleapis.com.evil.com/x', 'https://169.254.169.254/latest'])
    assertThrows(() => sub({ ...ok, endpoint: ep }), HttpError)
  assertThrows(() => sub({ endpoint: ok.endpoint, keys: { p256dh: 'not base64!', auth: 'x' } }), HttpError)
  assertThrows(() => sub(null), HttpError)
})

Deno.test('kind goes only to the right phone', () => {
  assertEquals(kind('alert', 'lan'), 'alert')
  assertEquals(kind('nudge', 'me'), 'nudge')
  assertEquals(kind('call', 'me'), 'call')
  assertThrows(() => kind('alert', 'me'), HttpError)
  assertEquals(kind('invite', 'lan'), 'invite')
  assertThrows(() => kind('nudge', 'lan'), HttpError)
  assertThrows(() => kind('free text', 'lan'), HttpError)
})

Deno.test('fixed texts; Mẹ\'s phone uses the chosen form of address', () => {
  const a = message('alert', 'lan', '12345', 'bác')
  assertEquals(a.title, 'Mẹ cần bạn ngay')
  assertEquals(a.url, '/?phong=12345&vai=lan')
  assertEquals(a.urgent, true)
  assertEquals(message('nudge', 'me', '12345', 'bác').body, 'Bác cúp máy người lạ đi, Lan đang gọi.')
  assertEquals(message('invite', 'me', '12345', '<script>').title, 'Lan muốn bảo vệ Mẹ')
  assertEquals(message('invite', 'lan', '12345', 'bố').title, 'Bố mời bạn làm người bảo hộ')
  assertEquals(message('invite', 'lan', '12345', 'bố').url, '/?phong=12345&vai=lan')
  assertEquals(message('mild', 'lan', '12345', null).urgent, false)
})

Deno.test('stored VAPID keys (web-push form) convert to JWK, sign and encrypt a push (fetch stubbed)', async () => {
  // Make a key pair in the web-push storage form: base64url raw public point + raw private scalar.
  const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])
  const pubRaw = new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey))
  const d = (await crypto.subtle.exportKey('jwk', kp.privateKey)).d!
  const keys = await webpush.importVapidKeys(vapidJwk(b64url(pubRaw), d))
  const server = await webpush.ApplicationServer.new({ contactInformation: 'https://nguoi-bao-ho.vercel.app', vapidKeys: keys })
  const s = await fakeSub()
  const realFetch = globalThis.fetch
  let seen: { url: string; headers: Record<string, string>; size: number } | null = null
  globalThis.fetch = ((url: string, init: RequestInit) => {
    seen = { url, headers: init.headers as Record<string, string>, size: (init.body as Uint8Array).byteLength }
    return Promise.resolve(new Response(null, { status: 201 }))
  }) as typeof fetch
  try {
    await server.subscribe(s).pushTextMessage(JSON.stringify(message('alert', 'lan', '12345', 'mẹ')), { ttl: 600, urgency: webpush.Urgency.High, topic: 'alert' })
  } finally { globalThis.fetch = realFetch }
  assertEquals(seen!.url, s.endpoint)
  assertEquals(seen!.headers['Content-Encoding'], 'aes128gcm')
  assertEquals(seen!.headers['Urgency'], 'high')
  assertEquals(seen!.headers.Authorization.startsWith('vapid t='), true)
  assertEquals(seen!.headers.Authorization.endsWith(`k=${b64url(pubRaw)}`), true)
  assertEquals(seen!.size > 100, true)
  assertThrows(() => vapidJwk('abc', d))
})
