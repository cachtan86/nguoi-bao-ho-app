import { useCallback, useEffect, useRef, useState } from 'react'
import { aiConfigured, hoiLai, hocThoiQuen, nhanDien, tomTat, type Anh, type GiaoDich, type CauHoi2, type HoiLai, type NhanDien, type QuestionSet, type TomTat } from './ai'
import {
  PAST_30, SAMPLE_MODEL, clearLog, clockOf, clockText, habitSummary, knownAcc, learnHabits, learningOf, loadLog, loadSummary, modelOf,
  offTodayOf, pastOf, purposeOf, sampleLog, saveLog, saveSummary, type Clock, type Habit, type HabitModel, type Learning, type LogTx, type Purpose,
} from './habits'
import { layersOf, type LayerResult } from './layers'
import { ai_2_hoi_thoai_muc_vang as AI2 } from '../supabase/functions/_shared/prompts.json'
import { ASK_SAMPLES, EMPTY_MANUAL, MAX_NOTE, TX_CLEAN, TX_FLAG, TX_FRIEND_NO_AMOUNT, formatVnd, parseTransferText, shortVnd, txFromManual, withNote, type Demo, type ManualDraft, type Tx } from './scenarios'

// The transfer as it will be sent: a typed amount replaces the empty one from a QR without an amount.
export function finalTx(s: { tx: Tx; amountInput: string }): Tx {
  if (s.tx.amountInQr !== false || !s.amountInput) return s.tx
  const n = Number(s.amountInput)
  return { ...s.tx, amt: formatVnd(n), amtShort: shortVnd(n), gd: { ...s.tx.gd, so_tien: n } }
}

export type MeScreen =
  | 'idle' | 'invite' | 'backup' | 'consent' | 'rules' | 'record' | 'home' | 'qr' | 'transfer' | 'verdict' | 'ai' | 'ack' | 'yellow' | 'hold'
  | 'ask' | 'askLink' | 'scan' | 'askBad' | 'askOk' | 'incoming' | 'callOut' | 'inCall' | 'wait' | 'advice' | 'result'
  | 'mode' | 'warn' | 'manual' | 'paste' | 'face' | 'pick'
export type AskInput =
  | { kind: 'anh'; image: Anh & { preview: string } } | { kind: 'anhMau' }
  | { kind: 'link'; text: string } | { kind: 'linkMau' } | { kind: 'noi'; text: string }
export type ConScreen = 'start' | 'waiting' | 'home' | 'alert' | 'mild' | 'calling' | 'incoming' | 'inCall' | 'outcome' | 'done' | 'blocked'
  | 'send' | 'invited'
// One case Mẹ stopped: what Lan needs to report it (name, account, bank, amount, message, signs).
export type Hist = { id: number; time: string; title: string; level: 'strong' | 'mild'; outcome: string | null }
export type Blocked = {
  id: number; time: string; kind: 'chuyen_tien' | 'tin_la'
  name: string; acc: string; bank: string; amt: string; note: string; signs: string[]
}
type Ctx = 'transfer' | 'ask' | null
type AlertLevel = 'strong' | 'mild' | null
type AdvKey = 'cancel' | 'safe' | 'report' | 'del' | 'ok'
type ResKey = 'canceled' | 'sentOk' | 'sentPlain' | 'sentWarn' | 'reported' | 'deleted' | 'none'
export type Slot<T> = { st: 'idle' | 'loading' | 'done' | 'error'; r?: T; err?: string }
const IDLE = { st: 'idle' } as const

export type State = {
  me: MeScreen; con: ConScreen; q: number; ans: boolean[]; spoken: string[]; ctx: Ctx; level: AlertLevel
  after: boolean; paid: boolean; contra: boolean; mb: MeScreen; cb: ConScreen; say: number
  t: [boolean, boolean, boolean]; limit: number; first: boolean; hold: boolean; report: boolean
  verdict: 'scam' | 'safe' | 'self' | null; adv: AdvKey | null; res: ResKey | null; cd: number
  noAns: boolean; readOn: boolean; blocked: number; warns: number; hotline: boolean
  blockedList: Blocked[]
  tx: Tx; askGd: GiaoDich | null; askPreview: string | null; qset: QuestionSet
  // 13/12: the second question, written by AI-1 for this situation (or a fallback); set when the questions start.
  q2: CauHoi2 | null
  amountInput: string; qrScanning: boolean
  honorific: string; userName: string
  ai1: Slot<NhanDien>; ai2: Slot<HoiLai>; ai3: Slot<TomTat>; askAi: Slot<NhanDien>
  ruleNote: string | null; demo: Demo['id'] | null
  // Bumped on reset and one-tap demos, so the other device drops flows from before.
  epoch: number
  // Second person told when Lan does not pick up (chosen at setup, or none).
  backup: string | null
  // Lan pushed a message onto the hold screen; Mẹ and Lan already talked (unlocks "Vẫn chuyển").
  lanMsg: boolean; talked: boolean
  // Demo panel: pretend Lan will not pick up, applied when the hold screen comes up.
  noAnsPlan: boolean
  // Real calls: phone numbers typed in the demo panel. With a number, "Gọi" opens the phone's dialer.
  mePhone: string; lanPhone: string
  // Sign-in on each phone (number, then a simulated one-time code). Kept on the device, never sent.
  meLogin: Login; lanLogin: Login
  // Every alert Lan received, newest first, with how it ended (review 30/11: Lan's home said "no alerts" after one).
  history: Hist[]; flow: number
  // 01/12: "cung" = Lan cùng quyết (hold the money, alert Lan); "tu" = Mẹ tự quyết (the assistant warns, Lan is not alerted).
  mode: 'cung' | 'tu'
  // In "tu" mode Lan may still read the alert history afterwards, only if Mẹ turns this on.
  lanHist: boolean
  // Typing an account number or pasting a message (kept on this phone only).
  manual: ManualDraft; paste: string; pasteErr: string | null
  // 01/12 tối (a stranger may control Mẹ's phone through a strange link):
  // after setup, lowering protection waits 24 hours and Lan is told at once (keyed by setting).
  pendingProt: { patch: Partial<State>; labels: Record<string, string> } | null
  // Demo switch: the phone shows signs of remote control (screen sharing, an unknown app using accessibility).
  remote: boolean
  // Mẹ lets Lan freeze outgoing transfers in an emergency; locked = frozen now.
  lanLock: boolean; locked: boolean
  // Simulated face check before "Vẫn chuyển" of 10 million or more, or before unlocking.
  faceFor: 'send' | 'unlock' | null; faceSt: 'scan' | 'ok' | 'fail'; faceBack: MeScreen
  // 01/12 tối: invites go both ways. Who sent the pending invite; who guards (Lan or Tuấn); who is guarded on Lan's list.
  inviteBy: 'me' | 'lan' | null; guardian: string; ward: WardId
  // 13/12: Mẹ's money habits (AI labels the purposes; code works out the hours). Two sources: the 30-day sample
  // (one-tap demos, habitMau) and, from 13/12 night, the transfers Mẹ really sends on her phone (habitThat).
  habitMau: HabitState
  habitThat: HabitState
  habitSrc: 'mau' | 'that'
  // Time on Mẹ's phone: null = the real clock; demos and the demo panel pick a fixed time.
  clock: Clock | null
  // Transfers sent today outside Mẹ's habits (layer Y after 3).
  offToday: number
}
export type HabitState = { by: 'ai' | 'rules'; list: Habit[]; summary: string; loading: boolean; model: HabitModel; learning: Learning }
const RULE_HABITS: HabitState = {
  by: 'rules', list: learnHabits(PAST_30), summary: habitSummary(learnHabits(PAST_30)), loading: false,
  model: SAMPLE_MODEL, learning: { ready: true, days: 30, count: PAST_30.length },
}
export const habitOf = (s: Pick<State, 'habitSrc' | 'habitMau' | 'habitThat'>): HabitState => (s.habitSrc === 'mau' ? s.habitMau : s.habitThat)
// Habits from the transfers kept on this phone. Until the learning stage is over there is no habit list,
// only what is needed to know a recipient (layer B) and the note's purpose (layer Z).
export function habitFromLog(log: LogTx[], loading = false): HabitState {
  const { past, purposes } = pastOf(log.filter((t) => !t.warned))
  const learning = learningOf(past)
  const list = learning.ready ? learnHabits(past, purposes) : []
  const saved = loadSummary()
  const summary = !learning.ready
    ? `Trợ lý đang học thói quen chuyển tiền (mới thấy ${learning.count} lần trong ${learning.days} ngày), chưa so giờ quen.`
    : saved && saved.n === past.length ? saved.text : habitSummary(list)
  return { by: purposes.some(Boolean) ? 'ai' : 'rules', list, summary, loading, model: modelOf(past, purposes), learning }
}

export type LoginRole = 'me' | 'lan'
export type Login = { step: 'phone' | 'otp' | 'done'; draft: string; code: string; otp: string; err: string | null }
const FRESH_LOGIN: Login = { step: 'phone', draft: '', code: '', otp: '', err: null }
const DONE_LOGIN: Login = { ...FRESH_LOGIN, step: 'done' }
const LOGIN_KEY = (r: LoginRole) => `nbh.login.${r}`
// A phone that signed in before stays signed in after a reload (the number is kept on that phone only).
const savedLogin = (r: LoginRole): string | null => {
  try {
    const v = JSON.parse(localStorage.getItem(LOGIN_KEY(r)) ?? 'null')
    return v && typeof v.phone === 'string' ? v.phone : null
  } catch { return null }
}
const saveLogin = (r: LoginRole, phone: string | null) => {
  try { if (phone === null) localStorage.removeItem(LOGIN_KEY(r)); else localStorage.setItem(LOGIN_KEY(r), JSON.stringify({ phone })) } catch { /* private mode */ }
}
// Vietnamese mobile numbers: 10 digits, starting 03, 05, 07, 08 or 09.
export const validPhone = (v: string) => /^0[35789]\d{8}$/.test(v)
export const fmtPhone = (v: string) => (v.length === 10 ? `${v.slice(0, 4)} ${v.slice(4, 7)} ${v.slice(7)}` : v)

const init = (): State => ({
  me: 'idle', con: 'start', q: 0, ans: [], spoken: [], ctx: null, level: null, after: false, paid: false, contra: false,
  mb: 'home', cb: 'home', say: -1, t: [true, true, false], limit: 5, first: true, hold: true, report: true,
  verdict: null, adv: null, res: null, cd: 0, noAns: false, readOn: false, blocked: 0, warns: 0, hotline: false, blockedList: [],
  tx: TX_FLAG, askGd: null, askPreview: null, qset: 'mac_dinh', q2: null, amountInput: '', qrScanning: false, honorific: 'mẹ', userName: 'Hoa', ai1: IDLE, ai2: IDLE, ai3: IDLE, askAi: IDLE, ruleNote: null, demo: null, epoch: 0,
  backup: null, lanMsg: false, talked: false, noAnsPlan: false, history: [], flow: 0,
  mode: 'cung', lanHist: false, manual: EMPTY_MANUAL, paste: '', pasteErr: null,
  pendingProt: null, remote: false, lanLock: true, locked: false, faceFor: null, faceSt: 'scan', faceBack: 'home',
  inviteBy: null, guardian: 'Lan', ward: 'hoa', habitMau: RULE_HABITS, habitThat: habitFromLog(loadLog()), habitSrc: 'that', clock: null, offToday: offTodayOf(loadLog()),
  ...(() => {
    const me = savedLogin('me'), lan = savedLogin('lan')
    return { mePhone: me ?? '', lanPhone: lan ?? '', meLogin: me === null ? FRESH_LOGIN : DONE_LOGIN, lanLogin: lan === null ? FRESH_LOGIN : DONE_LOGIN }
  })(),
})

// Same question sets the AI uses (from the G1-03 prompt file), so screen and AI never disagree.
export const QUESTION_SETS: Record<QuestionSet, string[]> = AI2.bo_cau_hoi
// Since 30/11 Mẹ answers one question only, the one that best tells a scam apart:
// someone is coaching her on the phone (police set) / told her to keep it from Lan (investment set).
export const KEY_Q: Record<QuestionSet, number> = { mac_dinh: 2, dau_tu: 2 }
// 13/12 (Huy, team approved): a second question that fits the situation follows the key one.
// One suspicious answer holds the money; both calm stays Vàng.
export const QUESTION_COUNT = 2
export const keyQuestion = (set: QuestionSet) => QUESTION_SETS[set][KEY_Q[set]]
const Q2_FALLBACK = AI2.bo_cau_hoi_2_du_phong as Record<string, CauHoi2>
export function fallbackQ2(scenarios: string[]): CauHoi2 {
  const hit = Object.keys(Q2_FALLBACK).find((k) => k !== 'mac_dinh' && scenarios.includes(k))
  return Q2_FALLBACK[hit ?? 'mac_dinh']
}
// Question i (0 or 1) as Mẹ sees it, before x() swaps in her honorific.
export const questionAt = (s: Pick<State, 'qset' | 'q2'>, i: number) => (i === 0 ? keyQuestion(s.qset) : (s.q2 ?? fallbackQ2([])).cau_hoi)
// Without the AI: does this spoken answer match the suspicious one?
function localSuspicious(text: string, nghi: 'Co' | 'Khong'): boolean {
  if (nghi === 'Co') return localYes(text)
  const w = text.toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/)
  return w.includes('không') || w.includes('chưa')
}
const YES_PHRASES: Record<QuestionSet, string[]> = {
  mac_dinh: ['Có người xưng công an hoặc ngân hàng', 'Bị dặn giữ bí mật với Lan', 'Đang bị giữ máy, chỉ từng bước', 'Có người dặn cách trả lời Trợ lý'],
  dau_tu: ['Được hứa lãi cao, không lỗ', 'Bị giục chuyển ngay kẻo mất suất', 'Bị dặn đừng nói với Lan', 'Có người dặn cách trả lời Trợ lý'],
}
export function chooseQuestionSet(scenarios: string[]): QuestionSet {
  return scenarios.includes('hua_loi_nhuan') && !scenarios.includes('doa_phap_ly') ? 'dau_tu' : 'mac_dinh'
}
// Short labels (Huy 30/11): older users read little; the speaker button reads each one aloud.
export const PERM_LABELS = ['Báo cho Lan', 'Trợ lý hỏi lại Mẹ', 'Gửi ảnh cho Lan']
export const LIMITS = [2, 5, 10]
const TODAY_SENT = 9.8
const RULE_NOTE = 'Trợ lý mạng chậm, đang dùng quy tắc có sẵn'
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

export const HONORIFICS = ['mẹ', 'bố', 'bác', 'cô', 'chú', 'bà', 'ông', 'chị', 'anh']
// Lan's list of family she can guard (B1), and Mẹ's list of family who can guard her (A2). Sample people.
export type WardId = 'hoa' | 'minh' | 'ba'
export const WARDS: { id: WardId; label: string; honorific: string; name: string; face?: string }[] = [
  { id: 'hoa', label: 'Mẹ Hoa', honorific: 'mẹ', name: 'Hoa', face: 'Mẹ' },
  { id: 'minh', label: 'Bố Minh', honorific: 'bố', name: 'Minh' },
  { id: 'ba', label: 'Bà ngoại', honorific: 'bà', name: '' },
]
export const GUARDIANS: { name: string; note: string }[] = [
  { name: 'Lan', note: 'Con gái' },
  { name: 'Tuấn', note: 'Con trai' },
]
// People Mẹ can pick at setup as the second contact (sample phone book).
export const BACKUPS = [
  { name: 'anh Nam', note: 'Con trai' },
  { name: 'cháu Hương', note: 'Cháu gái' },
  { name: 'bác Tư', note: 'Hàng xóm' },
]

// Every sentence on Mẹ's phone says "Mẹ"; this swaps in the form of address picked in the demo panel.
const cap = (w: string) => (w ? w[0].toUpperCase() + w.slice(1) : w)
export function addrText(text: string, honorific: string): string {
  const h = honorific.trim() || 'mẹ'
  return text.replace(/(^|[^\p{L}])(Mẹ|mẹ)(?!\p{L})/gu, (_, pre: string, w: string) => pre + (w === 'Mẹ' ? cap(h) : h))
}

export function timeOfDay(d = new Date()): string {
  const h = d.getHours()
  return h >= 5 && h < 11 ? 'sáng' : h >= 11 && h < 13 ? 'trưa' : h >= 13 && h < 18 ? 'chiều' : 'tối'
}

// "chị" + "Hoa" -> "Chị Hoa"; without a name just "Chị".
export function displayName(honorific: string, name: string): string {
  const full = `${honorific} ${name.trim()}`.trim()
  return full[0].toUpperCase() + full.slice(1)
}

// Local fallback when AI-2 is unreachable: the first decisive word wins ("dạ không" is Không).
export function localYes(text: string): boolean {
  const w = text.toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(Boolean)
  for (const x of w) {
    if (x === 'không' || x === 'chưa') return false
    if (['có', 'ừ', 'đúng', 'phải'].includes(x)) return true
  }
  return w.some((x) => x === 'dạ' || x === 'vâng')
}

// Signs as Lan reads them, from what AI-1 found (transfer) or what the assistant found (strange message).
const SIGN_TEXT: Record<string, string> = {
  doa_phap_ly: 'tự xưng công an, dọa nạt', hua_loi_nhuan: 'hứa lãi cao', ep_khan_cap: 'giục chuyển gấp',
  giu_bi_mat: 'dặn giữ bí mật', du_cai_file: 'dụ cài ứng dụng lạ', link_gia: 'gửi link thanh toán lạ', gia_nguoi_than: 'giả làm người thân',
}
// 13/12: the seven warning layers (layers.ts) for the transfer on screen. Null outside a transfer.
export function layersFor(s: State): LayerResult | null {
  if (s.ctx === 'ask') return null
  const fx = finalTx(s)
  const H = habitOf(s)
  return layersOf({
    scenarios: s.ai1.r?.scenarios ?? [], momoFlag: s.tx.momoFlag, known: !!s.tx.known || knownAcc(s.tx.acc, H.model), firstOn: s.first,
    amount: fx.gd.so_tien ?? 0, limit: s.limit, remote: s.remote, acc: s.tx.acc, note: s.tx.note,
    at: s.clock ?? clockOf(), offToday: s.offToday, habits: H.list, aiPurpose: s.ai1.r?.muc_dich, model: H.model, learning: H.learning,
  })
}

function signsOf(s: State): string[] {
  if (s.ctx === 'ask') return (s.askAi.r?.scenarios ?? []).map((k) => SIGN_TEXT[k]).filter(Boolean)
  const L = layersFor(s)
  const out = (L?.lit ?? []).map((l) => (l.id === 'D' ? 'máy Mẹ có dấu hiệu bị điều khiển từ xa' : (/^Mẹ\s/u.test(l.detail) ? l.detail : l.detail.charAt(0).toLowerCase() + l.detail.slice(1))))
  // Before AI-1 answers, the sample "police" QR still names its scenario.
  if (!s.ai1.r && s.tx.momoFlag && s.tx.id === 'flag') out.unshift(SIGN_TEXT.doa_phap_ly)
  return out
}

// Account number typed or pasted: digits only, amount without leading zeros.
export const cleanManual = (m: ManualDraft): ManualDraft => ({
  ...m, acc: m.acc.replace(/\D/g, '').slice(0, 19), amount: m.amount.replace(/\D/g, '').replace(/^0+/, '').slice(0, 11),
  note: m.note.slice(0, MAX_NOTE), name: m.name.slice(0, 40),
})
export const manualReady = (m: ManualDraft) => !!m.bank && m.acc.length >= 6 && Number(m.amount) > 0
// "Vẫn chuyển" from 10 million up needs Mẹ's face (simulated): someone controlling the phone from afar cannot pass it.
export const FACE_MIN = 10_000_000
export const pendingText = (s: State) => (s.pendingProt ? Object.values(s.pendingProt.labels).join(', ') : '')

// "Mẹ tự quyết" turns off alerts to Lan and the hold-for-Lan rule, and needs no second contact.
const modePatch = (p: State, mode: State['mode']): Partial<State> => mode === 'tu'
  ? { mode, t: [false, p.t[1], false], hold: false, backup: null }
  : { mode, t: [true, p.t[1], p.t[2]], hold: true, lanHist: false }

export function blockEntry(s: State): Blocked {
  const now = new Date()
  const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')} ngày ${now.toLocaleDateString('vi-VN')}`
  if (s.ctx === 'ask') {
    const text = s.askGd?.noi_dung ?? ''
    const fakeKin = (s.askAi.r?.scenarios ?? []).includes('gia_nguoi_than')
    return { id: now.getTime(), time, kind: 'tin_la', name: fakeKin ? 'Người giả làm Lan' : 'Người gửi tin lạ', acc: '', bank: '', amt: '', note: text.slice(0, 300), signs: signsOf(s) }
  }
  const tx = finalTx(s)
  return { id: now.getTime(), time, kind: 'chuyen_tien', name: tx.name, acc: tx.acc, bank: tx.bank ?? '', amt: tx.amt, note: tx.note, signs: signsOf(s) }
}

export function reportText(b: Blocked, mom: string): string {
  const lines = [
    `Trình báo nghi lừa đảo (${b.time})`,
    `Người bị nhắm: ${mom}`,
    b.kind === 'chuyen_tien' ? `Người nhận tiền: ${b.name}` : 'Nguồn: tin nhắn lạ gửi cho Mẹ',
    b.acc && `Số tài khoản: ${b.acc}`,
    b.bank && `Ngân hàng: ${b.bank}`,
    b.amt && `Số tiền bị đòi chuyển: ${b.amt} (Mẹ đã hủy, chưa mất tiền)`,
    b.note && `Lời nhắn / nội dung: ${b.note}`,
    b.signs.length > 0 && `Dấu hiệu: ${b.signs.join(', ')}`,
  ]
  return lines.filter(Boolean).join('\n')
}

const hhmm = (d = new Date()) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`

function alertLan(s: State, level: Exclude<AlertLevel, null>, extra: Partial<State>): Partial<State> {
  const base: Partial<State> = { ctx: s.ctx || 'transfer', level, ...extra }
  if (s.t[0]) base.con = level === 'strong' ? 'alert' : 'mild'
  // "Mẹ tự quyết": nothing reaches Lan now; the case is only kept for her history if Mẹ allowed it.
  if (s.t[0] || (s.mode === 'tu' && s.lanHist)) {
    const ctx = base.ctx
    const fx = finalTx(s)
    const title = ctx === 'ask'
      ? ((s.askAi.r?.scenarios ?? []).includes('gia_nguoi_than') ? 'Có người giả làm Lan nhắn Mẹ' : 'Mẹ nhận tin lạ')
      : `Mẹ định chuyển ${fx.amtShort} cho ${fx.name}`
    const cur = s.history[0]
    base.history = cur && cur.id === s.flow
      ? [{ ...cur, level: cur.level === 'strong' || level === 'strong' ? 'strong' : 'mild' }, ...s.history.slice(1)]
      : [{ id: s.flow, time: hhmm(), title, level, outcome: null }, ...s.history].slice(0, 8)
  }
  return base
}

// How the current alert ended, in Lan's words; frozen into the history when a new flow starts.
export function outcomeText(s: State): string {
  const amt = finalTx(s).amtShort
  const lan = s.verdict === 'scam' ? 'Lan báo lừa đảo, ' : s.verdict === 'safe' ? 'Lan báo an toàn, ' : ''
  const end: Record<string, string> = {
    canceled: 'Mẹ đã hủy, chưa mất tiền', sentOk: `Mẹ đã chuyển ${amt}`, sentPlain: `Mẹ đã chuyển ${amt}`,
    sentWarn: `Mẹ vẫn chuyển ${amt}`, reported: 'Mẹ đã chuyển, đã báo ngân hàng', deleted: 'Mẹ đã xóa tin', none: 'Đã xem',
  }
  const now = s.res ? end[s.res] : s.paid ? `Mẹ đã chuyển ${amt}` : s.me === 'hold' ? 'Tiền đang được giữ lại' : 'Đang chờ'
  return lan + now
}
// A transfer that went out without fitting a habit counts toward today's off-habit transfers (layer Y).
// While still learning nothing is "off" yet: there is no habit to be outside of.
const bumpOff = (s: State): Partial<State> => { const L = layersFor(s); return L && habitOf(s).learning.ready && !L.habit.fit ? { offToday: s.offToday + 1 } : {} }
// What AI-1 is told about Mẹ's routine: the learned habits and how this transfer compares (code decides both).
export function routineFor(s: State): string {
  const L = layersFor(s)
  const at = clockText(s.clock ?? clockOf())
  return `Thói quen: ${habitOf(s).summary}. Lần này: ${at}. ${L?.habit.line ?? ''}`.slice(0, 600)
}
const freezeHistory = (s: State): Hist[] =>
  s.history[0] && s.history[0].id === s.flow && !s.history[0].outcome ? [{ ...s.history[0], outcome: outcomeText(s) }, ...s.history.slice(1)] : s.history

export function derive(s: State) {
  const isFlag = s.tx.momoFlag
  const isSplit = s.tx.id === TX_CLEAN.id
  const firstOn = isSplit && s.first
  // limit 0 (box emptied) means no daily limit.
  const overOn = isSplit && s.limit > 0 && TODAY_SENT > s.limit
  const L = layersFor(s)
  const lit = L?.lit ?? []
  const newBig = !!L?.newBig
  // Layers the AI's scenarios do not cover (B, C, D, X, Y, Z): with AI-1 at Xanh they still make it "Cần hỏi lại".
  const ruleLit = lit.filter((l) => l.id !== 'A')
  const cleanTrig = firstOn || overOn || ruleLit.length > 0
  const ai1Level = s.ai1.st === 'done' ? s.ai1.r!.level : null
  const objective = isFlag || cleanTrig || s.remote || ai1Level === 'Vang' || ai1Level === 'Do'
  const fx = finalTx(s)
  const amtShort = fx.amtShort
  const needAmount = s.tx.amountInQr === false && !Number(s.amountInput)
  const ctx = s.ctx
  const ai3 = s.ai3.st === 'done' ? s.ai3.r! : null

  const rows: { k: string; v: string; dot: string }[] = []
  const said = s.ans.map((a, i) => (!a ? null : i === 0 ? YES_PHRASES[s.qset][KEY_Q[s.qset]] : `Hỏi “${questionAt(s, 1)}”, Mẹ nói “${s.spoken[1] ?? ''}”`)).filter(Boolean)
  // Only say "chuyển" in the past once the money really went out.
  const verb = s.paid ? 'Mẹ đã chuyển' : 'Mẹ định chuyển'
  if (ai3 && s.level === 'strong') {
    rows.push({ k: 'Chuyện gì', v: ai3.chuyen_gi, dot: 'var(--guardian)' })
    rows.push({ k: 'Dấu hiệu', v: ai3.dau_hieu, dot: 'var(--red)' })
    if (ctx === 'transfer' && said.length) rows.push({ k: 'Mẹ trả lời', v: said.join('. '), dot: 'var(--red)' })
    if (ctx === 'ask') rows.push({ k: 'Ảnh', v: s.t[2] ? 'Có ảnh Mẹ gửi kèm' : 'Mẹ chưa cho xem ảnh', dot: 'var(--muted)' })
  } else if (ctx === 'ask') {
    rows.push({ k: 'Chuyện gì', v: 'Mẹ gửi tin lạ cho Trợ lý xem', dot: 'var(--guardian)' })
    const sc = s.askAi.r?.scenarios
    rows.push({ k: 'Dấu hiệu', v: sc?.length ? s.askAi.r!.reason : 'Hứa lãi cao, dụ cài app', dot: 'var(--red)' })
    rows.push({ k: 'Ảnh', v: s.t[2] ? 'Có ảnh Mẹ gửi kèm' : 'Mẹ chưa cho xem ảnh', dot: 'var(--muted)' })
  } else if (ctx === 'transfer') {
    rows.push({
      k: 'Chuyện gì',
      v: s.after ? `Mẹ vẫn chuyển ${amtShort} sau khi Trợ lý khuyên dừng`
        : isFlag ? `${verb} ${amtShort} cho người bị ngân hàng cảnh báo` : isSplit ? `${verb} ${amtShort} cho người lạ, lần 2 hôm nay` : `${verb} ${amtShort} cho ${s.tx.name}`,
      dot: 'var(--guardian)',
    })
    if (isSplit) rows.push({ k: 'Khác thường', v: 'Ngân hàng chưa cảnh báo, nhưng khác thói quen của Mẹ', dot: 'var(--yellow)' })
    // Plain sign labels on Lan's phone; the layer letters stay internal (Huy 13/12).
    for (const l of ruleLit) rows.push({ k: l.name, v: l.detail, dot: l.id === 'D' ? 'var(--red)' : 'var(--yellow)' })
    if (L?.habit.fit) rows.push({ k: 'Thói quen', v: L.habit.line, dot: 'var(--green)' })
    if (said.length) rows.push({ k: 'Mẹ trả lời', v: said.join('. '), dot: 'var(--red)' })
    if (s.contra && s.tx.note) rows.push({ k: 'Mâu thuẫn', v: `Mẹ trả lời Không, nhưng lời nhắn nhắc “${s.tx.note}”`, dot: 'var(--red)' })
    if (!s.t[1] && isFlag && s.tx.note) rows.push({ k: 'Dấu hiệu', v: `Lời nhắn nhắc “${s.tx.note}”`, dot: 'var(--red)' })
  }
  const invest = (s.ai1.r?.scenarios ?? []).includes('hua_loi_nhuan')
  const askSc = s.askAi.r?.scenarios ?? []
  const fakeKin = ctx === 'ask' && askSc.includes('gia_nguoi_than')
  const askLink = ctx === 'ask' && (askSc.includes('link_gia') || askSc.includes('du_cai_file'))
  const sayText = ai3 ? `“${ai3.nen_noi}”`
    : fakeKin ? '“Mẹ ơi, tin đó không phải con nhắn đâu.”'
    : askLink ? '“Mẹ đừng bấm link trong tin đó nhé.”'
    : ctx === 'ask' ? '“Mẹ ơi, tin lạ đó là gì vậy?”' : s.level === 'strong' ? '“Mẹ cúp máy đi, có con đây.”'
    : s.paid ? '“Mẹ vừa chuyển cho ai vậy?”'
    : invest ? '“Mẹ ơi, khoan chuyển đã, ai bảo Mẹ góp tiền vậy?”' : '“Mẹ ơi, khoan chuyển đã, Mẹ định chuyển cho ai vậy?”'
  if (ctx === 'transfer') {
    rows.push({ k: 'Người nhận', v: [fx.name, fx.acc && `STK ${fx.acc}`, fx.bank].filter(Boolean).join(', '), dot: 'var(--muted)' })
    if (fx.note.trim()) rows.push({ k: 'Lời nhắn', v: `“${fx.note}”`, dot: 'var(--muted)' })
  }

  if (ai3) rows.push({ k: 'Gợi ý câu nói', v: `“${ai3.nen_noi}”`, dot: 'var(--green)' })
  // What Lan should do, matched to the situation; the AI-3 sentence (when ready) is the suggested words.
  // "Cần để ý" asks after Mẹ; only a held or sent transfer says to call right away.
  const lanAdvice = {
    act: fakeKin ? 'Có người đang giả làm bạn để nhắn Mẹ. Hãy gọi Mẹ bằng số của bạn.'
      : askLink ? 'Gọi hỏi thăm Mẹ, nhắc Mẹ chưa bấm link trong tin.'
      : ctx === 'ask' ? 'Gọi hỏi thăm Mẹ về tin nhắn này.'
      : s.after ? 'Gọi Mẹ ngay, xem Mẹ có cần báo ngân hàng không.'
      : s.remote && s.level === 'strong' ? 'Gọi Mẹ ngay. Máy Mẹ có thể đang bị người lạ điều khiển, hãy tạm khóa chuyển tiền.'
      : s.level === 'strong' ? 'Gọi Mẹ ngay, nhắc Mẹ dừng chuyển tiền.'
      : s.paid ? 'Gọi hỏi thăm Mẹ vừa chuyển cho ai.' : 'Gọi hỏi thăm Mẹ định chuyển cho ai.',
    say: ai3 ? ai3.nen_noi : null as string | null,
  }

  // The short version Lan reads first; the rows above are behind "Xem chi tiết".
  const mom = s.userName.trim() ? `Mẹ ${s.userName.trim()}` : 'Mẹ'
  const signs = signsOf(s)
  const signTxt = signs.length ? signs.join(', ') : ''
  let alertLine = ''
  if (fakeKin) alertLine = `Có người đang giả làm bạn để nhắn ${mom}${signTxt ? ` (${signTxt})` : ''}. Mẹ đã gửi cho Trợ lý xem.`
  else if (ctx === 'ask') alertLine = `${mom} nhận được tin lạ${signTxt ? `: ${signTxt}` : ''}. Mẹ đã gửi cho Trợ lý xem.`
  else if (ctx === 'transfer') {
    const who = fx.name + (signTxt ? ` (${signTxt})` : '')
    alertLine = s.after ? `${mom} vẫn chuyển ${amtShort} cho ${who} dù Trợ lý khuyên dừng.`
      : s.level === 'strong' ? `${mom} đang bị ${who} đòi chuyển ${amtShort}.`
      : s.paid ? `${mom} vừa chuyển ${amtShort} cho ${who}. Có điều khác thường.`
      : `${mom} đang định chuyển ${amtShort} cho ${who}. Tiền chưa đi.`
  }

  const lanHistory = s.history.map((h, i) => ({ ...h, outcome: i === 0 && h.id === s.flow && !h.outcome ? outcomeText(s) : h.outcome ?? '' }))
  const alertKicker = s.level === 'strong' ? 'Cần gọi ngay' : 'Cần để ý'
  const alertTitle = s.level === 'strong' ? 'Mẹ cần bạn ngay' : fakeKin ? 'Có người giả làm bạn' : ctx === 'ask' ? 'Mẹ nhận tin lạ' : 'Có điều lạ ở Mẹ'

  let scamLabel = 'Lừa đảo, khuyên Mẹ hủy'
  let safeLabel = 'An toàn'
  if (ctx === 'ask') { scamLabel = 'Lừa đảo, dặn Mẹ xóa tin'; safeLabel = 'Không sao' }
  else if (s.paid) { scamLabel = 'Lừa đảo, khuyên Mẹ báo ngân hàng'; safeLabel = 'Ổn' }

  let doneTitle = 'Đã báo Mẹ'
  let doneText = 'Mẹ tự quyết bước tiếp theo.'
  if (s.verdict === 'scam') {
    doneTitle = ctx === 'ask' ? 'Đã dặn Mẹ' : s.paid ? 'Đã khuyên Mẹ báo ngân hàng' : 'Đã khuyên Mẹ hủy'
    doneText = 'Mẹ là người bấm quyết định.' + (s.report ? ' Đã báo ngân hàng.' : '')
  } else if (s.verdict === 'self') {
    doneTitle = 'Mẹ đã tự hủy chuyển'
    doneText = 'Không cần làm gì thêm.'
  }

  const histText = s.blocked > 0 ? `Hôm nay đã chặn ${s.blocked} vụ` : s.warns > 0 ? `Hôm nay có ${s.warns} cảnh báo đã xem` : 'Mọi thứ vẫn ổn nha'
  // Remote control: Lan is told even when Mẹ turned that off (strongTransfer), so say so (fixed 13/12).
  let holdText = s.t[0] || s.remote ? 'Lan đã được báo và sẽ gọi Mẹ.' : 'Mẹ đã tắt báo Lan. Mẹ tự gọi Lan nhé.'
  if (s.noAns) holdText = s.backup ? `Lan chưa nghe máy. Người Bảo Hộ đã báo thêm ${s.backup}.` : 'Lan chưa nghe máy. Mẹ gọi tổng đài ngân hàng, hoặc tự hủy chuyển.'
  // Two or more layers lit hold the money straight away, no questions (AI-1 at Đỏ already means two scenarios).
  // Signs of remote control alone are enough to hold: the person tapping may not be Mẹ.
  const holdNow = ai1Level === 'Do' || lit.length >= 2 || s.remote

  const M = s.me, C = s.con
  let aiMe = 'Bước này không dùng AI'
  // One short line each (fits a 360px phone): what the AI is doing now, or what to tap next.
  if (M === 'transfer') aiMe = s.ai1.st === 'loading' ? 'AI-1 đang đọc lời nhắn…' : 'AI-1 nhận diện chiêu lừa'
  else if (M === 'verdict' || M === 'warn') aiMe = 'AI-1 nhận diện chiêu lừa'
  else if (M === 'ai') aiMe = s.ai2.st === 'loading' ? 'AI-2 đang hiểu câu trả lời…' : `AI-2 hỏi lại câu ${Math.min(s.spoken.length + 1, QUESTION_COUNT)}/${QUESTION_COUNT}`
  else if (M === 'scan' || M === 'askBad' || M === 'askOk') aiMe = 'AI-1 đọc ảnh, link, lời kể'
  if (s.ruleNote && (M === 'ai' || M === 'askBad' || M === 'askOk' || M === 'yellow' || M === 'hold' || M === 'ack')) aiMe = s.ruleNote
  let aiCon = 'Bước này không dùng AI'
  if ((C === 'alert' || C === 'mild') && s.ai3.st !== 'idle')
    aiCon = s.ai3.st === 'loading' ? 'AI-3 đang tóm tắt cho Lan…' : s.ai3.st === 'error' ? 'AI-3 lỗi, đang dùng tóm tắt có sẵn' : 'AI-3 tóm tắt cho Lan'
  else if (C === 'inCall' && ctx) aiCon = 'AI-3 gợi ý câu nên nói'

  let hint = 'Máy Mẹ: thử “Chuyển tiền” hoặc “Hỏi Trợ lý”'
  if (s.demo) hint = 'Đang chạy thử, AI thật làm từng bước…'
  else if (C === 'start') hint = 'Máy Lan: chọn người, bấm “Tiếp tục”'
  else if (C === 'send') hint = 'Máy Lan: bấm “Mời” để gửi lời mời'
  else if (C === 'invited') hint = 'Máy Lan: bấm “Đồng ý bảo hộ”'
  else if (M === 'idle') hint = 'Máy Mẹ: “Thêm người bảo hộ” hoặc chờ mời'
  else if (M === 'pick') hint = 'Máy Mẹ: chọn người rồi gửi lời mời'
  else if (M === 'invite') hint = 'Máy Mẹ: bấm “Đồng ý”'
  else if (M === 'mode') hint = 'Mẹ chọn cách Lan giúp khi có dấu hiệu lừa'
  else if (M === 'backup') hint = 'Chọn người được báo khi Lan không nghe máy'
  else if (M === 'consent') hint = 'Bấm loa để nghe đọc, gạt để tắt từng quyền'
  else if (M === 'rules') hint = 'Mẹ tự chọn hạn mức và quy tắc'
  else if (M === 'record') hint = 'Bấm micro rồi đọc câu dặn, hoặc bỏ qua'
  else if (M === 'incoming' || C === 'incoming') hint = 'Bấm nút xanh để nghe máy'
  else if (C === 'inCall') hint = 'Bấm nút đỏ để kết thúc'
  else if (C === 'outcome') hint = 'Máy Lan: chọn kết quả cuộc gọi'
  else if (M === 'advice') hint = 'Máy Mẹ: Mẹ tự bấm quyết định'
  else if (C === 'alert' && M === 'hold' && !s.noAns) hint = 'Lan: bấm “Gọi Mẹ” hoặc “Nhắn chữ”'
  else if (C === 'alert') hint = 'Máy Lan: bấm “Gọi Mẹ”'
  else if (C === 'mild') hint = 'Lan: gọi Mẹ hoặc bấm “Đã xem”'
  else if (M === 'hold') hint = 'Mẹ gọi Lan, hủy, hoặc vẫn chuyển sau 10 phút'
  else if (M === 'qr') hint = 'Quét mã QR, nhập số tài khoản hoặc dán tin'
  else if (M === 'manual') hint = 'Nhập số tài khoản như khi bị đọc qua điện thoại'
  else if (M === 'paste') hint = 'Dán tin nhắn có số tài khoản, hoặc dùng tin mẫu'
  else if (M === 'warn') hint = '“Vẫn chuyển” mở sau 30 giây dừng lại'
  else if (M === 'face') hint = s.remote ? 'Máy bị điều khiển từ xa: không qua được khuôn mặt' : 'Mô phỏng xác thực khuôn mặt'
  else if (s.locked && M === 'home') hint = 'Lan đã tạm khóa: Mẹ mở lại bằng khuôn mặt'
  else if (M === 'transfer') hint = s.tx.source === 'manual' || s.tx.source === 'paste' ? 'Mẹ xem lại rồi bấm “Tiếp tục”' : s.tx.amountInQr === false ? 'Nhập số tiền rồi bấm “Chuyển”' : 'Số tiền có sẵn trong mã QR'
  else if (M === 'verdict') hint = 'Người Bảo Hộ báo kết quả, Mẹ chọn bước tiếp'
  else if (M === 'ai') hint = 'Bấm Có/Không hoặc nói câu trả lời'
  else if (M === 'yellow') hint = s.cd > 0 && !s.talked ? (s.mode === 'tu' ? '“Vẫn chuyển” mở sau 30 giây dừng lại' : '“Vẫn chuyển” mở sau 10 phút (chạy nhanh)') : 'Giờ Mẹ có thể tự quyết'
  else if (M === 'ask') hint = 'Gửi ảnh, link hoặc nói. Có sẵn ảnh mẫu'
  else if (M === 'askLink') hint = 'Dán link hoặc tin nhắn rồi bấm Gửi'
  else if (M === 'scan') hint = 'Trợ lý đang xem…'
  else if (C === 'done' || M === 'result') hint = 'Xong một vòng. Bấm “Làm lại” để thử tiếp'

  const sc = s.ai1.r?.scenarios ?? (isFlag && s.tx.id === 'flag' ? ['doa_phap_ly'] : [])
  const yellowText = sc.includes('doa_phap_ly') ? 'Công an thật không bắt chuyển tiền.'
    : sc.includes('hua_loi_nhuan') ? 'Lãi cao bất thường thường là lừa đảo.'
    : sc.includes('gia_nguoi_than') ? 'Gọi Lan bằng số cũ đã lưu, đừng gọi số trong tin.'
    : sc.includes('link_gia') ? 'Đừng bấm link lạ, đừng thanh toán qua link.'
    : sc.includes('du_cai_file') ? 'Đừng cài ứng dụng người lạ gửi.'
    : 'Hỏi Lan một câu cho chắc nhé.'

  const mmss = (sec: number) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`
  const stillLocked = s.locked || (s.cd > 0 && !s.talked)
  // Text shown on Mẹ's phone goes through x(), so the form of address picked in the panel is used everywhere.
  const x = (t: string) => {
    const out = addrText(t, s.honorific)
    return s.guardian === 'Lan' ? out : out.replace(/(^|[^\p{L}])Lan(?!\p{L})/gu, (_, pre: string) => pre + s.guardian)
  }

  return {
    isFlag, firstOn, overOn, cleanTrig, objective, amtShort, rows, sayText, scamLabel, safeLabel, doneTitle, doneText,
    histText, holdText: x(holdText), aiMe, aiCon, hint, ai1Level, yellowText: x(yellowText), alertLine, mom, holdNow, x, lanAdvice, alertKicker, alertTitle, lanHistory,
    addr: cap(s.honorific.trim() || 'mẹ'),
    noAnsBusy: !!s.demo,
    rcpInit: s.tx.name[0], rcpName: s.tx.name, rcpAcc: s.tx.acc, amt: fx.amt, note: s.tx.note, needAmount,
    sendLabel: objective ? 'Tiếp tục' : 'Chuyển',
    proceedLabel: holdNow ? (s.hold ? (s.t[0] ? 'Giữ tiền lại, báo Lan' : 'Giữ tiền lại') : 'Tiếp tục') : s.t[1] ? 'Trả lời 2 câu' : 'Tiếp tục',
    newBig, lit, ruleLit, habitCheck: L?.habit ?? null, clockText: clockText(s.clock ?? clockOf()),
    layerReason: ruleLit.length ? x(ruleLit.map((l) => l.detail).join('. ') + '.') : '',
    tu: s.mode === 'tu', typed: s.tx.source === 'manual' || s.tx.source === 'paste',
    qText: x(questionAt(s, Math.min(s.spoken.length, QUESTION_COUNT - 1))),
    qNo: Math.min(s.spoken.length, QUESTION_COUNT - 1) + 1,
    notifyText: s.level === 'strong' ? 'Đã báo Lan' : 'Đã báo Lan để ý',
    stillLocked,
    stillLabel: s.locked ? 'Lan đã tạm khóa' : stillLocked ? `Vẫn chuyển sau ${mmss(s.cd)}` : 'Vẫn chuyển',
    // Rules screen: what the limit box shows while a raise is waiting its 24 hours.
    limitShown: (s.pendingProt?.patch.limit as number | undefined) ?? s.limit,
    pendingText: pendingText(s),
    shownMode: (s.pendingProt?.patch.mode as State['mode'] | undefined) ?? s.mode,
    askNotifyText: x(s.mode === 'tu' ? 'Mẹ tự quyết, Lan chưa được báo' : s.t[0] ? 'Đã báo Lan' : 'Mẹ đã tắt báo Lan'),
  }
}

export type Derived = ReturnType<typeof derive>

const errMsg = (e: unknown) => (e instanceof Error ? e.message : 'Có lỗi, thử lại nhé.')

// Keys never sent to the other device: the photo preview is large and only matters where it was picked;
// sign-in progress belongs to each phone. Since 01/12 (team decision) the signed-in numbers themselves are
// shared through the room, so Lan's phone can call Mẹ's real number and the other way round.
const LOCAL_ONLY = new Set<keyof State>(['askPreview', 'meLogin', 'lanLogin', 'manual', 'paste', 'pasteErr'])
const shareable = (st: Partial<State>) => Object.fromEntries(Object.entries(st).filter(([k]) => !LOCAL_ONLY.has(k as keyof State)))

export type Sync = { send: (patch: Record<string, unknown>) => void }

// role: this device's seat in a two-phone room. Mẹ's phone (or one screen showing both) owns her transfer log.
export function useDemo(role?: 'me' | 'lan') {
  const owner = role !== 'lan'
  // sRef is the source of truth and is updated immediately, so async flows (AI calls, one-tap demos)
  // read the latest state right after an update instead of waiting for React to render.
  const sRef = useRef<State>(init())
  const [s, setS] = useState<State>(sRef.current)
  const iv = useRef<number | undefined>(undefined)
  // Bumped whenever a flow restarts, so late AI answers from an old flow are ignored.
  const run = useRef(0)
  // Each AI-1 read gets a number, so an older read finishing late never overwrites a newer one.
  const ai1Seq = useRef(0)
  const noteTimer = useRef<number | undefined>(undefined)

  // Two-device room: only the keys that changed go out, batched briefly so the fast countdown stays light.
  const sync = useRef<Sync | null>(null)
  const pending = useRef<Record<string, unknown>>({})
  const flushT = useRef<number | undefined>(undefined)
  const queue = (prev: State, next: State) => {
    if (!sync.current) return
    for (const k of Object.keys(next) as (keyof State)[]) {
      if (next[k] !== prev[k] && !LOCAL_ONLY.has(k)) pending.current[k] = next[k]
    }
    if (flushT.current === undefined) {
      flushT.current = window.setTimeout(() => {
        flushT.current = undefined
        const patch = pending.current
        pending.current = {}
        if (Object.keys(patch).length) sync.current?.send(patch)
      }, 80)
    }
  }

  const put = useCallback((n: State) => { const p = sRef.current; sRef.current = n; setS(n); queue(p, n) }, [])
  const upd = useCallback((f: Partial<State> | ((p: State) => Partial<State>)) => {
    const p = sRef.current
    put({ ...p, ...(typeof f === 'function' ? f(p) : f) })
  }, [put])

  // States that came from the other device (so this device does not send a push for them again).
  const remote = useRef(new WeakSet<State>())

  // A change from the other device: applied without echoing it back.
  const applyRemote = useCallback((patch: Partial<State>) => {
    const p = sRef.current
    if (patch.epoch !== undefined && patch.epoch !== p.epoch) { run.current++; clearInterval(iv.current) }
    // A countdown runs only on the device that started it; stop ours if the other side moved on.
    if (patch.me !== undefined && patch.me !== 'yellow' && patch.me !== 'warn' && patch.me !== 'hold') clearInterval(iv.current)
    // An empty number from the other phone (it never knew it) must not wipe the one this phone signed in with.
    const safe = { ...patch }
    // Mẹ's phone is the only one that knows her transfers: a copy coming back from Lan's phone is older, so keep
    // ours and send it again (a full snapshot from Lan's phone, sent when Mẹ joins, would otherwise wipe it).
    if (role === 'me' && safe.habitThat !== undefined) {
      delete safe.habitThat
      pending.current.habitThat = p.habitThat
      if (flushT.current === undefined) flushT.current = window.setTimeout(() => {
        flushT.current = undefined
        const out = pending.current
        pending.current = {}
        if (Object.keys(out).length) sync.current?.send(out)
      }, 80)
    }
    if (safe.mePhone === '' && p.mePhone) delete safe.mePhone
    if (safe.lanPhone === '' && p.lanPhone) delete safe.lanPhone
    const n = { ...p, ...safe }
    remote.current.add(n)
    sRef.current = n
    setS(n)
  }, [])
  const room = {
    attach: (s2: Sync | null) => { sync.current = s2 },
    applyRemote,
    snapshot: () => shareable(sRef.current),
    isRemote: (st: State) => remote.current.has(st),
  }

  useEffect(() => () => { clearInterval(iv.current); clearTimeout(flushT.current) }, [])

  // 10 demo minutes run in 10 real seconds.
  const startCd = (hold: boolean) => {
    clearInterval(iv.current)
    if (!hold) { upd({ cd: 0 }); return }
    upd({ cd: 600 })
    iv.current = window.setInterval(() => {
      const c = sRef.current.cd - 6
      if (c <= 0) clearInterval(iv.current)
      upd({ cd: Math.max(0, c) })
    }, 100)
  }

  // "Mẹ tự quyết": a 30-second pause (real seconds) before "Vẫn chuyển", so Mẹ can calm down without Lan.
  const startCool = () => {
    clearInterval(iv.current)
    upd({ cd: 30 })
    iv.current = window.setInterval(() => {
      const c = sRef.current.cd - 1
      if (c <= 0) clearInterval(iv.current)
      upd({ cd: Math.max(0, c) })
    }, 1000)
  }

  const summarize = async (gd: GiaoDich, scenarios: string[], answers: string[] | null, level: 'Vang' | 'Do' = 'Do') => {
    const id = run.current
    if (!aiConfigured) { upd({ ai3: { st: 'error', err: 'Chưa nối Trợ lý AI.' } }); return }
    upd({ ai3: { st: 'loading' } })
    try {
      const r = await tomTat(gd, scenarios, answers ? { cau_tra_loi: answers } : null, level)
      if (id === run.current) upd({ ai3: { st: 'done', r } })
    } catch (e) {
      if (id === run.current) upd({ ai3: { st: 'error', err: errMsg(e) } })
    }
  }

  const strongTransfer = (extra: Partial<State>, answers: string[] | null) => {
    const p = sRef.current
    // "Mẹ tự quyết": a strong warning on Mẹ's phone only; nothing is held for Lan and Lan is not called.
    if (p.mode === 'tu' && !p.remote) {
      upd({ me: 'warn', ...extra, ...alertLan({ ...p, ...extra }, 'strong', { ctx: 'transfer' }) })
      startCool()
      return
    }
    // Signs of remote control: the person tapping may not be Mẹ, so hold and tell Lan even in "Mẹ tự quyết"
    // (Mẹ agreed to this at setup).
    const q: State = p.remote ? { ...p, t: [true, p.t[1], p.t[2]], hold: true } : p
    upd({ ...(q.hold ? { me: 'hold', noAns: q.noAnsPlan && q.t[0] } : { me: 'yellow', cd: 0 }), ...extra, ...alertLan({ ...q, ...extra }, 'strong', { ctx: 'transfer' }) })
    if (q.hold) startCd(true)
    if (q.t[0]) void summarize(p.tx.gd, p.ai1.r?.scenarios ?? [], answers)
  }

  // After setup (Lan is no longer waiting for Mẹ's answer), lowering protection waits 24 hours and shows on Lan's
  // phone at once; during setup every choice applies straight away.
  const lowerProt = (key: string, patch: Partial<State>, label: string) => upd((p) => (p.con === 'waiting' ? patch : {
    pendingProt: { patch: { ...p.pendingProt?.patch, ...patch }, labels: { ...p.pendingProt?.labels, [key]: label } },
  }))
  const dropKey = (p: State, key: string): State['pendingProt'] => {
    if (!p.pendingProt?.labels[key]) return p.pendingProt
    const labels = { ...p.pendingProt.labels }; delete labels[key]
    const patch = { ...p.pendingProt.patch }
    for (const k of key === 'mode' ? ['mode', 't', 'hold', 'backup'] : [key]) delete (patch as Record<string, unknown>)[k]
    return Object.keys(labels).length ? { patch, labels } : null
  }
  const setLimit = (v: number) => {
    const p = sRef.current
    if (v === 0 || v > p.limit) lowerProt('limit', { limit: v }, v === 0 ? 'bỏ hạn mức' : `nâng hạn mức lên ${shortVnd(Math.round(v * 1_000_000))}`)
    else upd({ limit: v, pendingProt: dropKey(p, 'limit') })
  }
  const faceRun = useRef(0)
  const startFace = (purpose: 'send' | 'unlock') => {
    const id = ++faceRun.current
    upd((p) => ({ me: 'face', faceFor: purpose, faceSt: 'scan', faceBack: p.me === 'face' ? p.faceBack : p.me }))
    window.setTimeout(() => {
      if (id !== faceRun.current || sRef.current.me !== 'face') return
      // Someone controlling the phone from afar is not in front of its camera.
      const ok = !sRef.current.remote
      upd({ faceSt: ok ? 'ok' : 'fail' })
      if (!ok) return
      window.setTimeout(() => {
        if (id !== faceRun.current || sRef.current.me !== 'face') return
        if (purpose === 'send') doStillSend(); else upd({ locked: false, me: 'home', faceFor: null })
      }, 700)
    }, 1600)
  }
  const doStillSend = () => {
    const p = sRef.current
    upd({ me: 'result', res: 'sentWarn', paid: true, after: true, faceFor: null, ...bumpOff(p), ...alertLan(p, 'strong', { ctx: 'transfer', after: true }) })
    if (p.t[0]) void summarize(p.tx.gd, p.ai1.r?.scenarios ?? [], p.ai2.r?.cau_tra_loi ?? null)
  }

  // Learn the sample habits once per page (one-tap demos): the AI labels each past transfer's purpose and writes the
  // habit in plain words; the hours and amounts are worked out in code. Without the AI the keyword guess is used.
  useEffect(() => {
    if (!aiConfigured) return
    let live = true
    upd((p) => ({ habitMau: { ...p.habitMau, loading: true } }))
    const rows = PAST_30.map((t) => ({ thu: t.dow, gio: `${t.h}:${String(t.m).padStart(2, '0')}`, nguoi_nhan: t.name, so_tien: t.amount, noi_dung: t.note }))
    hocThoiQuen(rows, derive(sRef.current).addr).then((r) => {
      if (!live) return
      const list = learnHabits(PAST_30, r.muc_dich)
      upd((p) => ({ habitMau: { ...p.habitMau, by: 'ai', list, summary: r.tom_tat || habitSummary(list), loading: false } }))
    }).catch(() => { if (live) upd((p) => ({ habitMau: { ...p.habitMau, loading: false } })) })
    return () => { live = false }
  }, [])

  // 13/12 night: real learning on Mẹ's phone. Once the learning stage is over, the AI labels the purposes of the
  // newest transfers (at most 60, those it has not labelled yet) and rewrites the summary; labels are kept in the log.
  const labelT = useRef<number | undefined>(undefined)
  const labelLog = useCallback(() => {
    if (!owner || !aiConfigured) return
    clearTimeout(labelT.current)
    labelT.current = window.setTimeout(async () => {
      const log = loadLog()
      const rows = pastOf(log.filter((t) => !t.warned))
      if (!learningOf(rows.past).ready) return
      const saved = loadSummary()
      const fresh = log.filter((t) => !t.warned).slice(-60)
      if (fresh.every((t) => t.p) && saved?.n === rows.past.length) return
      upd((p) => ({ habitThat: { ...p.habitThat, loading: true } }))
      try {
        const sent = fresh.map((t) => { const d = new Date(t.ts); return { thu: d.getDay(), gio: `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`, nguoi_nhan: t.name, so_tien: t.amount, noi_dung: t.note } })
        const r = await hocThoiQuen(sent, derive(sRef.current).addr)
        const now = loadLog()
        fresh.forEach((t, i) => {
          const m = r.muc_dich[i]
          const row = now.find((x) => x.id === t.id)
          // Fee, fine or investment words always win over the AI's label (same rule as checkHabit).
          if (row && m) row.p = purposeOf(row.note) === 'la' ? 'la' : m
        })
        saveLog(now)
        if (r.tom_tat) saveSummary(r.tom_tat, pastOf(now.filter((t) => !t.warned)).past.length)
        upd({ habitThat: habitFromLog(now) })
      } catch {
        upd((p) => ({ habitThat: { ...p.habitThat, loading: false } }))
      }
    }, 1500)
  }, [owner, upd])
  useEffect(() => { labelLog(); return () => clearTimeout(labelT.current) }, [labelLog])

  // Every transfer that really goes out on Mẹ's phone (not a one-tap demo) is written to her log, whichever
  // phone pressed the last button (Lan's "an toàn" finishes the transfer on Mẹ's phone too).
  useEffect(() => {
    if (!owner) return
    const p = sRef.current
    const out = p.paid || p.res === 'sentPlain' || p.res === 'sentOk' || p.res === 'sentWarn'
    if (!out || p.habitSrc !== 'that' || p.ctx === 'ask') return
    const fx = finalTx(p)
    const amount = fx.gd.so_tien ?? 0
    if (amount <= 0 || !p.flow) return
    const log = loadLog()
    if (log.some((t) => t.id === p.flow)) return
    const L = layersFor(p)
    const warned = p.res === 'sentWarn' || (p.ai1.r?.scenarios.length ?? 0) > 0 || p.tx.momoFlag || p.remote
    const local = purposeOf(p.tx.note)
    const ai = p.ai1.r?.muc_dich as Purpose | undefined
    log.push({
      id: p.flow, ts: Date.now(), name: p.tx.name, acc: p.tx.acc, amount, note: p.tx.note,
      off: p.habitThat.learning.ready && !L?.habit.fit, ...(warned ? { warned: true } : {}),
      ...(local === 'la' ? { p: 'la' as Purpose } : ai ? { p: ai } : {}),
    })
    saveLog(log)
    upd({ habitThat: habitFromLog(log) })
    labelLog()
  }, [s.paid, s.res, s.flow, owner, upd, labelLog])

  const loginOf = (r: LoginRole) => (r === 'me' ? sRef.current.meLogin : sRef.current.lanLogin)
  const setLogin = (r: LoginRole, L: Partial<Login>) => upd({ [r === 'me' ? 'meLogin' : 'lanLogin']: { ...loginOf(r), ...L } } as Partial<State>)

  const runAi1 = async (tx: Tx) => {
    const id = run.current
    const seq = ++ai1Seq.current
    if (!aiConfigured) { upd({ ai1: { st: 'error', err: 'Chưa nối Trợ lý AI.' } }); return null }
    upd({ ai1: { st: 'loading' } })
    try {
      const r = await nhanDien(tx.gd, undefined, derive(sRef.current).addr, routineFor(sRef.current))
      if (id !== run.current || seq !== ai1Seq.current) return null
      upd({ ai1: { st: 'done', r } })
      return r
    } catch (e) {
      if (id === run.current && seq === ai1Seq.current) upd({ ai1: { st: 'error', err: errMsg(e) } })
      return null
    }
  }

  const finishQuestions = async (spoken: string[]) => {
    const id = run.current
    let level: 'Xanh' | 'Vang' | 'Do'
    let ans: boolean[]
    let answers: string[] | null = null
    let ruleNote: string | null = null
    try {
      if (!aiConfigured) throw new Error('offline')
      upd({ ai2: { st: 'loading' } })
      const set = sRef.current.qset
      const r = await hoiLai(sRef.current.tx.gd, spoken, set, [KEY_Q[set]], derive(sRef.current).addr, sRef.current.q2 ?? fallbackQ2([]))
      if (id !== run.current) return
      upd({ ai2: { st: 'done', r } })
      level = r.level
      answers = r.cau_tra_loi
      ans = r.nghi ?? r.cau_tra_loi.map((a) => a === 'Co')
    } catch (e) {
      if (id !== run.current) return
      upd({ ai2: { st: 'error', err: errMsg(e) } })
      const q2 = sRef.current.q2 ?? fallbackQ2([])
      ans = spoken.map((t, i) => (i === 0 ? localYes(t) : localSuspicious(t, q2.nghi_khi)))
      // Same rule as the AI side: one suspicious answer is Đỏ, both calm stays Vàng.
      level = ans.some(Boolean) ? 'Do' : 'Vang'
      ruleNote = RULE_NOTE
    }
    const p = sRef.current
    const base = { ans, q: QUESTION_COUNT, ruleNote }
    if (level === 'Do') {
      strongTransfer(base, answers)
    } else if (level === 'Vang') {
      upd({ ...base, me: 'yellow', ...alertLan({ ...p, ...base }, 'mild', { ctx: 'transfer' }) })
      if (p.mode === 'tu') startCool(); else startCd(p.hold)
    } else {
      upd({ ...base, me: 'ack', paid: true, contra: p.tx.momoFlag, ...bumpOff(p), ...alertLan({ ...p, ...base }, 'mild', { ctx: 'transfer' }) })
    }
  }

  const answerText = (text: string) => {
    const p = sRef.current
    if (p.me !== 'ai' || p.spoken.length >= QUESTION_COUNT || p.ai2.st === 'loading') return
    const spoken = [...p.spoken, text]
    upd({ spoken, q: spoken.length, ans: spoken.map(localYes) })
    if (spoken.length === QUESTION_COUNT) return finishQuestions(spoken)
  }

  const goTransfer = (tx: Tx) => {
    run.current++
    clearInterval(iv.current)
    clearTimeout(noteTimer.current)
    upd((p) => ({ history: freezeHistory(p), flow: Date.now(), res: null, verdict: null }))
    upd({
      me: 'transfer', tx, ctx: null, level: null, ans: [], spoken: [], q: 0, q2: null, after: false, paid: false, contra: false,
      noAns: false, hotline: false, ai1: IDLE, ai2: IDLE, ai3: IDLE, ruleNote: null, amountInput: '', qrScanning: false,
      lanMsg: false, talked: false, cd: 0,
    })
    return runAi1(tx)
  }

  // Step 1 (transfer screen): with any sign, show Người Bảo Hộ's finding on its own screen first (step 2).
  const send = () => {
    if (sRef.current.locked || sRef.current.ai1.st === 'loading' || derive(sRef.current).needAmount) return
    // Lock in a typed amount so every later screen and the AI summary use it.
    upd({ tx: finalTx(sRef.current) })
    const d = derive(sRef.current)
    if (!d.objective) { upd({ me: 'result', res: 'sentPlain', ...bumpOff(sRef.current) }); return }
    // "Mẹ tự quyết" with two or more signs: straight to the warning (it already shows the finding).
    if (sRef.current.mode === 'tu' && d.holdNow) { strongTransfer({}, null); return }
    upd({ me: 'verdict' })
  }

  // Step 2 (verdict screen): act on the finding — hold the money, ask the one question, or let it go with a mild note.
  const proceed = () => {
    const p = sRef.current
    const d = derive(p)
    if (p.me !== 'verdict') return
    if (d.holdNow) { strongTransfer({}, null); return }
    if (p.t[1]) { upd({ me: 'ai', q: 0, ans: [], spoken: [], ai2: IDLE, qset: chooseQuestionSet(p.ai1.r?.scenarios ?? []), q2: p.ai1.r?.cau_hoi_2 ?? fallbackQ2(p.ai1.r?.scenarios ?? []) }); return }
    upd({ me: 'ack', paid: true, contra: false, ...bumpOff(p), ...alertLan(p, 'mild', { ctx: 'transfer' }) })
  }

  const askAssistant = async (input: AskInput) => {
    const id = ++run.current
    const base = { momo_flag_vao: null, so_tien: null }
    const gd: GiaoDich =
      input.kind === 'noi' ? { ...base, nguon: 'tu_ke_giong_noi', noi_dung: input.text }
      : input.kind === 'link' ? { ...base, nguon: 'tu_gui_link', noi_dung: input.text }
      : input.kind === 'anh' ? { ...base, nguon: 'tu_gui_anh', noi_dung: 'Ảnh Mẹ gửi (đọc chữ trong ảnh)' }
      : input.kind === 'anhMau' ? { ...base, nguon: ASK_SAMPLES.anh.nguon, noi_dung: ASK_SAMPLES.anh.noi_dung }
      : { ...base, nguon: ASK_SAMPLES.link.nguon, noi_dung: ASK_SAMPLES.link.noi_dung }
    const image = input.kind === 'anh' ? { mime_type: input.image.mime_type, data: input.image.data } : undefined
    const sample = input.kind === 'anhMau' || input.kind === 'linkMau'
    upd((p) => ({ history: freezeHistory(p), flow: Date.now(), res: null, verdict: null }))
    upd({ me: 'scan', readOn: false, askGd: gd, askPreview: input.kind === 'anh' ? input.image.preview : null, askAi: { st: 'loading' }, ai3: IDLE, ruleNote: null })
    let bad: boolean
    try {
      if (!aiConfigured) throw new Error('Chưa nối Trợ lý AI.')
      const [r] = await Promise.all([nhanDien(gd, image, derive(sRef.current).addr), sleep(900)])
      if (id !== run.current) return
      upd({ askAi: { st: 'done', r } })
      bad = r.level !== 'Xanh'
    } catch (e) {
      if (id !== run.current) return
      // What Mẹ really sent cannot be judged by fixed rules, so ask her to retry instead of guessing.
      if (!sample) { upd({ me: input.kind === 'link' ? 'askLink' : 'ask', askAi: { st: 'error', err: errMsg(e) } }); return }
      upd({ askAi: { st: 'error', err: errMsg(e) }, ruleNote: RULE_NOTE })
      bad = input.kind === 'anhMau'
    }
    if (!bad) { upd({ me: 'askOk' }); return }
    const p = sRef.current
    upd({ me: 'askBad', ...alertLan(p, 'mild', { ctx: 'ask' }) })
    const r = p.askAi.r
    if (p.t[0]) void summarize({ ...gd, noi_dung: r?.chu_trong_anh || gd.noi_dung }, r?.scenarios ?? [], null, 'Vang')
  }

  // G2-05: one tap runs the whole chain on the real AI, pausing so judges can read each step.
  const runDemo = async (demo: Demo) => {
    run.current++
    clearInterval(iv.current)
    const k = sRef.current
    put({ ...init(), honorific: k.honorific, userName: k.userName, backup: k.backup, noAnsPlan: k.noAnsPlan, mePhone: k.mePhone, lanPhone: k.lanPhone, meLogin: DONE_LOGIN, lanLogin: DONE_LOGIN, history: freezeHistory(k), me: 'home', con: 'home', demo: demo.id, epoch: k.epoch + 1,
      habitMau: k.habitMau, habitThat: k.habitThat, habitSrc: 'mau', clock: demo.at, offToday: demo.offToday ?? 0,
      // The one-tap demos run "Lan cùng quyết" unless the demo itself is the "Mẹ tự quyết" one.
      mode: demo.mode ?? 'cung', remote: !!demo.remote, ...(demo.mode === 'tu' ? { t: [false, true, false] as State['t'], hold: false } : {}) })
    const start = run.current
    // Pauses kept short (30/11 feedback: the alert took ~15 s); the AI calls themselves run as fast as they can.
    await sleep(300)
    if (start !== run.current) return
    let r: NhanDien | null
    if (demo.manual) {
      // No QR: the caller reads out the account number, Mẹ types it digit by digit, then the amount and note.
      const m = demo.manual
      upd({ me: 'manual', manual: { ...EMPTY_MANUAL, bank: m.bank } })
      await sleep(700)
      for (let i = 1; i <= m.acc.length; i++) {
        if (start !== run.current) return
        upd({ manual: { ...sRef.current.manual, acc: m.acc.slice(0, i) } })
        await sleep(110)
      }
      await sleep(400)
      if (start !== run.current) return
      upd({ manual: { ...sRef.current.manual, amount: m.amount, note: m.note } })
      await sleep(1100)
      if (start !== run.current) return
      r = await goTransfer(txFromManual(sRef.current.manual))
    } else {
      upd({ me: 'qr', qrScanning: true })
      await sleep(1100)
      if (start !== run.current) return
      r = await goTransfer(demo.tx)
    }
    const id = run.current
    if (demo.tx.amountInQr === false && demo.tx.gd.so_tien) {
      await sleep(700)
      if (id !== run.current) return
      upd({ amountInput: String(demo.tx.gd.so_tien) })
    }
    await sleep(900)
    if (id !== run.current) return
    if (!r && !demo.tx.momoFlag) { upd({ demo: null }); return }
    send()
    if (sRef.current.me === 'verdict') {
      await sleep(1600)
      if (id !== run.current) return
      proceed()
    }
    if (sRef.current.me === 'ai') {
      await sleep(1300)
      if (id !== run.current) return
      await answerText(demo.answers[KEY_Q[sRef.current.qset]] ?? 'Không')
      await sleep(1300)
      if (id !== run.current) return
      await answerText(demo.answer2 ?? 'Mẹ không nhớ rõ')
    }
    if (id === run.current) upd({ demo: null })
  }

  const finishMe = (res: ResKey, extra: Partial<State> = {}) => upd({ me: 'result', res, ...extra })
  const restore = () => upd((p) => ({ me: p.mb, con: p.cb }))

  const actions = {
    reset: () => { run.current++; clearInterval(iv.current); put({ ...init(), habitMau: sRef.current.habitMau, habitThat: sRef.current.habitThat, offToday: owner ? offTodayOf(loadLog()) : sRef.current.offToday, honorific: sRef.current.honorific, userName: sRef.current.userName, noAnsPlan: sRef.current.noAnsPlan, remote: sRef.current.remote, mePhone: sRef.current.mePhone, lanPhone: sRef.current.lanPhone, meLogin: sRef.current.meLogin, lanLogin: sRef.current.lanLogin, epoch: sRef.current.epoch + 1 }) },
    setScenario: (id: 'flag' | 'clean') => {
      const tx = id === 'flag' ? TX_FLAG : TX_CLEAN
      const p = sRef.current
      // Always open the transfer with this QR right away (review 30/11: before setup the buttons did nothing).
      // Mid-flow it starts over; before setup it skips the invite steps like the one-tap demos do.
      upd({ con: 'home', me: 'home', verdict: null, adv: null, res: null, demo: null, epoch: p.epoch + 1 })
      void goTransfer(tx)
    },
    // Can be switched on beforehand; it takes effect when Mẹ's phone holds the money.
    noAnswer: () => upd((p) => {
      const on = !p.noAnsPlan
      return { noAnsPlan: on, noAns: on && p.me === 'hold' && p.t[0] }
    }),
    setProfile: (honorific: string, userName: string) => upd({ honorific, userName: userName.slice(0, 20) }),
    // Sign-in: number → simulated one-time code (shown on screen, no SMS) → done. Skipping keeps calls simulated.
    loginType: (r: LoginRole, v: string) => setLogin(r, { draft: v.replace(/\D/g, '').slice(0, 10), err: null }),
    loginSend: (r: LoginRole) => {
      const L = loginOf(r)
      if (!validPhone(L.draft)) { setLogin(r, { err: 'Số điện thoại cần đủ 10 số, bắt đầu bằng 03, 05, 07, 08 hoặc 09.' }); return }
      setLogin(r, { step: 'otp', code: String(100000 + Math.floor(Math.random() * 900000)), otp: '', err: null })
    },
    loginOtp: (r: LoginRole, v: string) => {
      const otp = v.replace(/\D/g, '').slice(0, 6)
      const L = loginOf(r)
      if (otp.length < 6) { setLogin(r, { otp, err: null }); return }
      if (otp !== L.code) { setLogin(r, { otp, err: 'Mã chưa đúng, xem lại tin nhắn nha.' }); return }
      saveLogin(r, L.draft)
      upd({ [r === 'me' ? 'meLogin' : 'lanLogin']: DONE_LOGIN, [r === 'me' ? 'mePhone' : 'lanPhone']: L.draft } as Partial<State>)
    },
    loginBack: (r: LoginRole) => setLogin(r, { step: 'phone', otp: '', err: null }),
    loginSkip: (r: LoginRole) => { saveLogin(r, ''); setLogin(r, DONE_LOGIN) },
    logout: (r: LoginRole) => {
      saveLogin(r, null)
      upd({ [r === 'me' ? 'meLogin' : 'lanLogin']: FRESH_LOGIN, [r === 'me' ? 'mePhone' : 'lanPhone']: '' } as Partial<State>)
    },
    // A real call happened in the phone's dialer (the page came back after being hidden): no fake call screen,
    // the flow just moves on to what follows a call (Lan picks the outcome, Mẹ waits for her advice).
    afterRealCall: () => upd((p) => ({ talked: true, ...(p.ctx && p.con !== 'home' && p.con !== 'done' && p.con !== 'outcome' ? { con: 'outcome' as ConScreen, me: 'wait' as MeScreen, mb: p.me, cb: p.con } : {}) })),
    toBackup: () => upd({ me: 'backup' }),
    // B (Lan invites): pick who to guard → send → Mẹ's phone shows the invite.
    pickWard: (ward: WardId) => upd({ ward }),
    toSend: () => upd((p) => {
      const w = WARDS.find((x) => x.id === p.ward) ?? WARDS[0]
      return { con: 'send', honorific: w.honorific, userName: w.name }
    }),
    backToPick: () => upd({ con: 'start' }),
    invite: () => upd({ con: 'waiting', me: 'invite', inviteBy: 'lan' }),
    later: () => upd({ con: 'start', me: 'idle', inviteBy: null }),
    agree: () => upd({ me: 'mode' }),
    // A (Mẹ invites): pick who guards her → send → that person's phone shows the invite (A3).
    toPickGuardian: () => upd({ me: 'pick' }),
    pickGuardian: (guardian: string) => upd({ guardian }),
    meBackIdle: () => upd({ me: 'idle' }),
    meInvite: () => upd({ inviteBy: 'me', con: 'invited' }),
    // The guardian accepts: Mẹ goes on to choose how she is protected; the guardian waits for that.
    guardianAgree: () => upd({ con: 'waiting', me: 'mode' }),
    guardianLater: () => upd({ con: 'start', me: 'idle', inviteBy: null }),
    // 01/12: Mẹ picks how Lan helps; "Lan cùng quyết" goes on to the second contact, "Mẹ tự quyết" straight to permissions.
    pickMode: (mode: State['mode']) => upd((p) => ({ ...modePatch(p, mode), me: mode === 'tu' ? 'consent' : 'backup' })),
    setMode: (mode: State['mode']) => {
      const p = sRef.current
      if (mode === 'tu' && p.mode === 'cung') lowerProt('mode', modePatch(p, 'tu'), 'chuyển sang Mẹ tự quyết')
      else upd({ ...modePatch(p, mode), pendingProt: dropKey(p, 'mode') })
    },
    cancelPending: () => upd({ pendingProt: null }),
    // Demo only: pretend 24 hours have passed.
    applyPending: () => upd((p) => (p.pendingProt ? { ...p.pendingProt.patch, pendingProt: null } : {})),
    flipRemote: () => upd((p) => ({ remote: !p.remote })),
    // Demo panel: the time on Mẹ's phone (null = real clock) and how many off-habit transfers went out today.
    setClock: (clock: Clock | null) => upd({ clock }),
    setOffToday: (n: number) => upd({ offToday: Math.max(0, Math.min(9, n)) }),
    // Test panel: which habits the checks use, and the log kept on Mẹ's phone.
    setHabitSrc: (habitSrc: 'mau' | 'that') => upd({ habitSrc }),
    canLearn: owner,
    seedHabitLog: () => {
      if (!owner) return
      const log = [...sampleLog(), ...loadLog()].sort((a, b) => a.ts - b.ts)
      saveLog(log)
      upd({ habitThat: habitFromLog(log), habitSrc: 'that' })
      labelLog()
    },
    clearHabitLog: () => {
      if (!owner) return
      clearLog()
      upd({ habitThat: habitFromLog([]), offToday: 0 })
    },
    flipLanLock: () => {
      const p = sRef.current
      if (p.lanLock) lowerProt('lanLock', { lanLock: false }, 'không cho Lan tạm khóa ví')
      else upd({ lanLock: true, pendingProt: dropKey(p, 'lanLock') })
    },
    // Lan freezes (or unfreezes) outgoing transfers; Mẹ unfreezes with her face.
    lanLockOn: () => upd((p) => (p.lanLock ? { locked: true } : {})),
    lanUnlock: () => upd({ locked: false }),
    unlock: () => startFace('unlock'),
    faceDone: () => upd((p) => ({ me: p.faceBack, faceFor: null })),
    flipLanHist: () => upd((p) => ({ lanHist: !p.lanHist })),
    toRulesHome: () => upd({ me: 'rules' }),
    toManual: () => upd({ me: 'manual', manual: EMPTY_MANUAL }),
    toPaste: () => upd({ me: 'paste', paste: '', pasteErr: null }),
    setManual: (m: Partial<ManualDraft>) => upd((p) => ({ manual: cleanManual({ ...p.manual, ...m }) })),
    submitManual: () => { const m = sRef.current.manual; if (manualReady(m)) void goTransfer(txFromManual(m)) },
    setPaste: (text: string) => upd({ paste: text.slice(0, 1000), pasteErr: null }),
    // Pull the account number, bank, amount and note out of the pasted message; Mẹ checks them on the next screen.
    readPaste: () => {
      const text = sRef.current.paste.trim()
      const got = parseTransferText(text)
      if (!got.acc) { upd({ pasteErr: 'Con chưa thấy số tài khoản trong tin này. Mẹ nhập tay nha.' }); return }
      upd({ me: 'manual', manual: cleanManual({ ...EMPTY_MANUAL, ...got, extra: text.slice(0, 500), fromPaste: true }) })
    },
    backFromTransfer: () => upd((p) => (p.tx.source === 'manual' || p.tx.source === 'paste' ? { me: 'manual' } : { me: 'qr', qrScanning: false })),
    pickBackup: (backup: string | null) => upd({ backup, me: 'consent' }),
    lanNudge: () => upd({ lanMsg: true }),
    flipPerm: (i: number) => upd((p) => { const t = [...p.t] as State['t']; t[i] = !t[i]; return { t } }),
    setSay: (i: number) => upd({ say: i }),
    toRules: () => upd({ me: 'rules', say: -1 }),
    pickLimit: (limit: number) => setLimit(limit),
    // Typed limit in đồng (stored in triệu like the suggestions); empty means no limit.
    setLimitVnd: (digits: string) => setLimit(Number(digits.replace(/\D/g, '').replace(/^0+/, '').slice(0, 11) || 0) / 1_000_000),
    flipFirst: () => {
      const p = sRef.current
      if (p.first) lowerProt('first', { first: false }, p.mode === 'tu' ? 'tắt nhắc khi chuyển lần đầu' : 'tắt báo Lan lần đầu')
      else upd({ first: true, pendingProt: dropKey(p, 'first') })
    },
    flipHold: () => {
      const p = sRef.current
      if (p.hold) lowerProt('hold', { hold: false }, 'tắt giữ lại chờ Lan')
      else upd({ hold: true, pendingProt: dropKey(p, 'hold') })
    },
    toRecord: () => upd({ me: 'record' }),
    finish: () => upd({ me: 'home', con: 'home' }),
    meHome: () => upd({ me: 'home' }),
    // Waiting for Lan's advice too long (or Mẹ taps "Không chờ nữa"): back to the money on hold, or home.
    stopWaiting: () => upd((p) => (p.me !== 'wait' ? {} : { me: p.ctx === 'transfer' && !p.paid ? (p.mb === 'yellow' ? 'yellow' : 'hold') : 'home' })),
    // Leave the assistant while it is still reading: a late answer from this check is ignored.
    cancelAsk: () => { run.current++; upd({ me: 'home', askAi: IDLE, askPreview: null }) },
    toQr: () => upd({ me: 'qr', qrScanning: false }),
    // A stranger's QR uses the current scenario (amount already inside); a friend's QR has no amount.
    scanSample: (kind: 'nguoi_la' | 'nguoi_quen') => {
      void goTransfer(kind === 'nguoi_quen' ? TX_FRIEND_NO_AMOUNT : sRef.current.tx.id === TX_CLEAN.id ? TX_CLEAN : TX_FLAG)
    },
    scanned: (tx: Tx) => { void goTransfer(tx) },
    setAmount: (digits: string) => upd({ amountInput: digits.replace(/\D/g, '').replace(/^0+/, '').slice(0, 10) }),
    retryAi1: () => { void runAi1(sRef.current.tx) },
    // Mẹ types her own message; once she pauses, the assistant reads the new message again.
    setNote: (text: string) => {
      const p = sRef.current
      if (p.me !== 'transfer' || p.demo) return
      upd({ tx: withNote(p.tx, text), ai1: { st: 'loading' } })
      clearTimeout(noteTimer.current)
      noteTimer.current = window.setTimeout(() => { void runAi1(sRef.current.tx) }, 700)
    },
    toAsk: () => upd({ me: 'ask', ctx: null, level: null, noAns: false, askAi: IDLE }),
    toAskLink: () => upd({ me: 'askLink', askAi: IDLE }),
    send,
    proceed,
    backToTransfer: () => upd({ me: 'transfer' }),
    yes: () => { void answerText('Có') },
    no: () => { void answerText('Không') },
    answerText: (text: string) => { void answerText(text) },
    meCancel: () => {
      clearInterval(iv.current)
      upd((p) => ({
        me: 'result', res: 'canceled', blocked: p.blocked + 1, blockedList: [blockEntry(p), ...p.blockedList],
        ...(p.con === 'alert' || p.con === 'mild' ? { con: 'done' as ConScreen, verdict: 'self' as const } : {}),
      }))
    },
    // "Vẫn chuyển": from 10 million up, Mẹ's face first (simulated). A frozen wallet sends nothing.
    stillSend: () => {
      const p = sRef.current
      if (derive(p).stillLocked) return
      if ((finalTx(p).gd.so_tien ?? 0) >= FACE_MIN) { startFace('send'); return }
      doStillSend()
    },
    ask: (input: AskInput) => { void askAssistant(input) },
    askError: (err: string) => upd({ askAi: { st: 'error', err } }),
    setReadOn: (readOn: boolean) => upd({ readOn }),
    callLan: () => upd((p) => ({ me: 'callOut', con: 'incoming', mb: p.me, cb: p.con })),
    callMe: () => upd((p) => ({ con: 'calling', me: 'incoming', mb: p.me, cb: p.con })),
    callHotline: () => upd({ hotline: true }),
    restoreCall: restore,
    pickUp: () => upd({ me: 'inCall', con: 'inCall', talked: true }),
    endCall: () => upd((p) => (p.ctx && p.cb !== 'home' && p.cb !== 'done' ? { con: 'outcome', me: 'wait' } : { me: p.mb, con: p.cb })),
    toggleReport: () => upd((p) => ({ report: !p.report })),
    scam: () => upd((p) => ({ con: 'done', verdict: 'scam', me: 'advice', adv: p.ctx === 'ask' ? 'del' : p.paid ? 'report' : 'cancel' })),
    safe: () => upd((p) => ({ con: 'done', verdict: 'safe', me: 'advice', adv: p.ctx === 'ask' || p.paid ? 'ok' : 'safe' })),
    seen: () => upd((p) => ({ con: 'home', warns: p.warns + 1 })),
    resultHome: () => {
      clearInterval(iv.current)
      upd((p) => ({ me: 'home', ctx: p.con === 'done' || p.con === 'alert' || p.con === 'mild' ? p.ctx : null }))
    },
    conDone: () => upd((p) => ({ con: 'home', ctx: p.me === 'home' ? null : p.ctx })),
    toBlocked: () => upd({ con: 'blocked' }),
    conHome: () => upd({ con: 'home' }),
    advPrimary: () => {
      const p = sRef.current
      switch (p.adv) {
        case 'cancel': finishMe('canceled', { blocked: p.blocked + 1, blockedList: [blockEntry(p), ...p.blockedList] }); break
        case 'safe': finishMe('sentOk'); break
        case 'report': finishMe('reported', { blockedList: [blockEntry(p), ...p.blockedList] }); break
        case 'del': finishMe('deleted', { blocked: p.blocked + 1, blockedList: [blockEntry(p), ...p.blockedList] }); break
        default: finishMe('none')
      }
    },
    advSecondary: () => {
      switch (sRef.current.adv) {
        case 'cancel': upd((p) => ({ me: p.mb === 'yellow' ? 'yellow' : 'hold' })); break
        case 'safe': finishMe('canceled'); break
        case 'report': finishMe('none'); break
      }
    },
    runDemo: (demo: Demo) => { void runDemo(demo) },
  }

  return { s, d: derive(s), a: actions, room }
}

export type Actions = ReturnType<typeof useDemo>['a']

export function advice(s: State, amtShort: string) {
  const map = {
    cancel: { title: 'Lan khuyên Mẹ hủy', text: 'Lan đã gọi và thấy có dấu hiệu lừa đảo.', pLabel: `Hủy chuyển ${amtShort}`, bg: 'var(--red)', sLabel: 'Để Mẹ xem lại' },
    safe: { title: 'Lan xác nhận an toàn', text: 'Mẹ tự quyết có chuyển tiếp hay không.', pLabel: `Chuyển ${amtShort}`, bg: 'var(--brand)', sLabel: 'Không chuyển nữa' },
    report: { title: 'Lan khuyên Mẹ báo ngân hàng', text: 'Báo sớm để ngân hàng kiểm tra giao dịch.', pLabel: 'Báo ngân hàng', bg: 'var(--brand)', sLabel: 'Để sau' },
    del: { title: 'Lan dặn Mẹ xóa tin', text: 'Đừng bấm link, đừng cài app trong tin đó.', pLabel: 'Đã xóa tin', bg: 'var(--brand)', sLabel: '' },
    ok: { title: 'Lan xem rồi, không sao', text: 'Mẹ yên tâm nhé.', pLabel: 'Về trang chính', bg: 'var(--brand)', sLabel: '' },
  }
  return map[s.adv ?? 'ok']
}

export function result(s: State, amtShort: string) {
  const map = {
    canceled: { title: 'Mẹ an toàn rồi', text: `Đã hủy chuyển ${amtShort}.`, bg: 'var(--green-bg)', color: 'var(--green)' },
    sentOk: { title: `Đã chuyển ${amtShort}`, text: 'Lan xác nhận an toàn.', bg: 'var(--green-bg)', color: 'var(--green)' },
    sentPlain: { title: `Đã chuyển ${amtShort}`, text: 'Giao dịch thành công.', bg: 'var(--green-bg)', color: 'var(--green)' },
    sentWarn: { title: `Đã chuyển ${amtShort}`, text: s.mode === 'tu' ? 'Giao dịch thành công.' : s.t[0] ? 'Lan đã được báo.' : 'Mẹ đã tắt báo Lan.', bg: 'var(--brand-soft)', color: 'var(--text-2)' },
    reported: { title: 'Đã báo ngân hàng', text: 'Ngân hàng sẽ kiểm tra giao dịch này.', bg: 'var(--green-bg)', color: 'var(--green)' },
    deleted: { title: 'Mẹ an toàn rồi', text: 'Đã xóa tin lạ.', bg: 'var(--green-bg)', color: 'var(--green)' },
    none: { title: 'Mẹ yên tâm nhé', text: 'Lan luôn ở đây.', bg: 'var(--green-bg)', color: 'var(--green)' },
  }
  return map[s.res ?? 'none']
}
