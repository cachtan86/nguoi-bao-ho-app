// G2-04 / G2-07: Máy Mẹ and Máy Lan on two devices, joined by a short room code.
// Supabase Realtime (broadcast) carries messages between devices; BroadcastChannel covers two tabs in the
// same browser, so the room still works there without a key. Only the public URL and publishable key are used.
import { RealtimeClient, type RealtimeChannel } from '@supabase/realtime-js'

export type Role = 'me' | 'lan'
export type RoomMsg =
  | { t: 'patch'; patch: Record<string, unknown> }
  | { t: 'hello'; role: Role }
  | { t: 'full'; state: Record<string, unknown> }
type Wire = RoomMsg & { from: string; seq: number }

const URL_BASE = import.meta.env.VITE_SUPABASE_URL as string | undefined
const KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined
export const realtimeConfigured = Boolean(URL_BASE && KEY)

export type Link = 'connecting' | 'online' | 'local' | 'offline'

export function readRoom(): { code: string; role: Role | null } | null {
  const q = new URLSearchParams(location.search)
  // Room codes: 12 random letters/digits since 30/11 (older 5-digit links still open).
  const code = (q.get('phong') ?? '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 16)
  if (!code) return null
  const v = q.get('vai')
  return { code, role: v === 'me' || v === 'lan' ? v : null }
}

const CODE_CHARS = 'abcdefghjkmnpqrstuvwxyz23456789'
export const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => CODE_CHARS[b % CODE_CHARS.length]).join('')
export const roomUrl = (code: string, role?: Role) =>
  `${location.origin}${location.pathname}?phong=${code}${role ? `&vai=${role}` : ''}`

export class Room {
  private id = Math.random().toString(36).slice(2, 10)
  private seq = 0
  private seen = new Map<string, number>()
  private bc: BroadcastChannel | null = null
  private ch: RealtimeChannel | null = null
  private client: RealtimeClient | null = null
  // A closed room (page left, or React's dev double-mount) ignores late Realtime callbacks and sends.
  private closed = false
  constructor(code: string, private onMsg: (m: RoomMsg) => void, private onLink: (l: Link) => void) {
    if ('BroadcastChannel' in window) {
      this.bc = new BroadcastChannel(`nbh-phong-${code}`)
      this.bc.onmessage = (e) => this.receive(e.data as Wire)
    }
    if (!realtimeConfigured) { this.onLink(this.bc ? 'local' : 'offline'); return }
    this.onLink('connecting')
    this.client = new RealtimeClient(`${URL_BASE!.replace(/^http/, 'ws')}/realtime/v1`, { params: { apikey: KEY!, eventsPerSecond: 20 } })
    this.ch = this.client.channel(`nbh-phong-${code}`, { config: { broadcast: { self: false, ack: false } } })
    this.ch.on('broadcast', { event: 'm' }, ({ payload }) => this.receive(payload as Wire))
    this.ch.subscribe((status) => {
      if (this.closed) return
      if (status === 'SUBSCRIBED') this.onLink('online')
      else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') this.onLink(this.bc ? 'local' : 'offline')
    })
  }

  send(m: RoomMsg) {
    if (this.closed) return
    const w: Wire = { ...m, from: this.id, seq: ++this.seq }
    this.bc?.postMessage(w)
    void this.ch?.send({ type: 'broadcast', event: 'm', payload: w })
  }

  // The same message can arrive over both paths; keep the first.
  private receive(w: Wire) {
    if (this.closed || !w || w.from === this.id) return
    if ((this.seen.get(w.from) ?? 0) >= w.seq) return
    this.seen.set(w.from, w.seq)
    const { from: _f, seq: _s, ...m } = w
    this.onMsg(m as RoomMsg)
  }

  close() {
    this.closed = true
    this.bc?.close()
    if (this.ch) void this.client?.removeChannel(this.ch)
    this.client?.disconnect()
  }
}
