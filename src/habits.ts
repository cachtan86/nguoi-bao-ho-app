// Mẹ's money habits, learned from her last 30 days of transfers (team idea 13/12): older people pay at set
// times (market in the morning, medicine twice a week, pocket money for a grandchild on Sundays) and keep to
// them. A transfer that fits a habit passes quietly; one that does not becomes a sign for layers X, Y and Z.
// The windows are worked out here in code; the AI labels each transfer's purpose and writes the habit in plain words.

export type Purpose = 'cho' | 'hoa_don' | 'thuoc' | 'con_chau' | 'hieu_hy' | 'la' | 'chua_ro'
export const PURPOSES: Purpose[] = ['cho', 'hoa_don', 'thuoc', 'con_chau', 'hieu_hy', 'la', 'chua_ro']
export const PURPOSE_LABEL: Record<Purpose, string> = {
  cho: 'Đi chợ, mua đồ ăn', hoa_don: 'Tiền điện, nước, mạng', thuoc: 'Thuốc, khám bệnh', con_chau: 'Gửi con cháu',
  hieu_hy: 'Mừng cưới, biếu, đám giỗ', la: 'Phí, phạt, đầu tư, xác minh', chua_ro: 'Chưa rõ',
}

const plain = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase()

// Keyword purpose on the phone, used when the AI is not reachable. 'la' wins: "phí" or "phạt" is never a habit.
// Without accents "chợ" and "cho" are the same word, so the market needs "tiền chợ", "đi chợ" or a food word.
const WORDS: [Purpose, RegExp][] = [
  ['la', /\b(phi|phat|ho so|vu an|tam giu|xac minh|bao lanh|dau tu|gop von|lai suat|lai cao|hoa hong|vay|tra no|khoan no|ky quy|nap tien|nhan thuong|trung thuong|giai ngan)\b|\d+ ?(%|phan tram)/],
  ['hieu_hy', /\b(mung|cuoi|bieu|dam gio|dam hieu|sinh nhat|phung vieng|tan gia|thoi noi|day thang)\b/],
  ['thuoc', /\b(thuoc|kham benh|vien phi|nha thuoc|huyet ap|tieu duong|xet nghiem)\b/],
  ['hoa_don', /\b(tien dien|tien nuoc|dien nuoc|internet|tien mang|hoa don|truyen hinh|tien gas)\b/],
  ['con_chau', /\b(chau|tieu vat|hoc phi|cho con|gui con|an vat)\b/],
  ['cho', /\b(tien cho|di cho|cho sang|rau|thit|ca|gao|trung|hoa qua|trai cay|do an|tap hoa|mua do|banh|sua)\b/],
]
export function purposeOf(note: string): Purpose {
  const t = plain(note)
  for (const [p, re] of WORDS) if (re.test(t)) return p
  return 'chua_ro'
}

// ---- Mẹ's last 30 days (sample data; names and accounts are made up) ----
export type PastTx = { daysAgo: number; dow: number; h: number; m: number; name: string; acc: string; amount: number; note: string }
const RAU = { name: 'TRAN THI HANH', acc: '0912 345 678' }
const THUOC = { name: 'NHA THUOC MINH CHAU', acc: '0909 112 233' }
const HUONG = { name: 'NGUYEN THI HUONG', acc: '0868 554 321' }
const MAI = { name: 'LE THI MAI', acc: '0111 222 333' }

// Today is day 0; dow is the weekday of that day (0 = Chủ nhật), counted back from a Saturday.
const dowOf = (daysAgo: number) => ((6 - daysAgo) % 7 + 7) % 7
function past(): PastTx[] {
  const out: PastTx[] = []
  const rauNotes = ['tiền rau', 'tiền chợ', 'rau cá', 'tiền rau', 'thịt cá', 'tiền chợ sáng']
  for (let d = 30; d >= 1; d--) {
    const dow = dowOf(d)
    // Market every morning except Sunday, 6:15 to 7:50, 80 to 260 thousand.
    if (dow !== 0 && d % 5 !== 3) out.push({ daysAgo: d, dow, h: 6 + (d % 2), m: (d * 13) % 50, ...RAU, amount: 80_000 + ((d * 37) % 19) * 10_000, note: rauNotes[d % rauNotes.length] })
    // Medicine on Tuesday and Friday mornings.
    if (dow === 2 || dow === 5) out.push({ daysAgo: d, dow, h: 8, m: 10 + (d % 4) * 15, ...THUOC, amount: 180_000 + (d % 3) * 60_000, note: 'tiền thuốc huyết áp' })
    // Pocket money for granddaughter Hương on Sunday evenings.
    if (dow === 0) out.push({ daysAgo: d, dow, h: 19, m: 15 + (d % 3) * 20, ...HUONG, amount: 500_000, note: 'cho cháu Hương tiêu vặt' })
  }
  // Now and then: a gift for niece Mai (known, but not often enough to be a habit).
  out.push({ daysAgo: 21, dow: dowOf(21), h: 18, m: 40, ...MAI, amount: 500_000, note: 'mừng sinh nhật cháu Mai' })
  out.push({ daysAgo: 9, dow: dowOf(9), h: 20, m: 5, ...MAI, amount: 1_000_000, note: 'biếu cô Mai' })
  return out
}
export const PAST_30: PastTx[] = past()

// ---- learning ----
export type Habit = {
  name: string; acc: string; purpose: Purpose
  days: number[]; from: number; to: number; maxAmount: number; count: number; notes: string[]
}
const SLACK_MIN = 20
const roundUp = (n: number, step: number) => Math.ceil(n / step) * step
const keyAcc = (acc: string) => acc.replace(/\D/g, '')

// Group by recipient and purpose; three or more times in 30 days makes a habit.
// purposes: AI labels per transfer (same order as history); missing ones use the keyword guess.
export function learnHabits(history: PastTx[] = PAST_30, purposes?: (Purpose | null | undefined)[]): Habit[] {
  const groups = new Map<string, { tx: PastTx; p: Purpose }[]>()
  history.forEach((tx, i) => {
    const p = purposes?.[i] ?? purposeOf(tx.note)
    const k = `${keyAcc(tx.acc)}|${p}`
    groups.set(k, [...(groups.get(k) ?? []), { tx, p }])
  })
  const habits: Habit[] = []
  for (const g of groups.values()) {
    if (g.length < 3) continue
    const mins = g.map(({ tx }) => tx.h * 60 + tx.m)
    const notes = [...new Set(g.map(({ tx }) => tx.note))]
    habits.push({
      name: g[0].tx.name, acc: g[0].tx.acc, purpose: g[0].p, count: g.length,
      days: [...new Set(g.map(({ tx }) => tx.dow))].sort(),
      from: Math.max(0, Math.min(...mins) - SLACK_MIN), to: Math.min(24 * 60 - 1, Math.max(...mins) + SLACK_MIN),
      maxAmount: roundUp(Math.max(...g.map(({ tx }) => tx.amount)) * 1.5, 50_000),
      notes: notes.sort((a, b) => g.filter(({ tx }) => tx.note === b).length - g.filter(({ tx }) => tx.note === a).length),
    })
  }
  return habits.sort((a, b) => a.from - b.from)
}

// What the checks need from the history, without the history itself (this is what goes to Lan's phone):
// the times of day Mẹ has sent money at, and for each recipient the purposes and the notes she used.
export type HabitModel = { hours: number[]; accs: Record<string, { p: Purpose[]; notes: string[] }> }
export function modelOf(history: PastTx[], purposes?: (Purpose | null | undefined)[]): HabitModel {
  const hours = [...new Set(history.map((t) => t.h * 60 + t.m))].sort((a, b) => a - b)
  const accs: HabitModel['accs'] = {}
  history.forEach((t, i) => {
    const k = keyAcc(t.acc)
    if (!k) return
    const a = (accs[k] ??= { p: [], notes: [] })
    const p = purposes?.[i] ?? purposeOf(t.note)
    if (!a.p.includes(p)) a.p.push(p)
    if (t.note && !a.notes.includes(t.note) && a.notes.length < 4) a.notes.push(t.note)
  })
  return { hours, accs }
}
export const SAMPLE_MODEL: HabitModel = modelOf(PAST_30)

// Recipients Mẹ has paid before (habit or not): for note suggestions and "known" checks.
export const knownAcc = (acc: string, model: HabitModel = SAMPLE_MODEL) => !!keyAcc(acc) && !!model.accs[keyAcc(acc)]

// ---- learning from Mẹ's own transfers (13/12 night) ----
// Every transfer that really goes out on Mẹ's phone is kept on that phone (localStorage), 60 days at most.
// Habits come from the last 30 days. Until there are 7 different days and 10 transfers the routine layers
// X and Y stay quiet ("đang học"): judging hours from three transfers would only cry wolf.
// off: did not fit a habit (counts toward layer Y today). warned: went out after a warning (Mẹ pressed "Vẫn chuyển"
// or the AI saw a scam pattern): kept for the daily count but never learned, so a scam cannot turn into a habit.
export type LogTx = { id: number; ts: number; name: string; acc: string; amount: number; note: string; off: boolean; warned?: boolean; p?: Purpose }
export const LEARN_DAYS = 7
export const LEARN_MIN = 10
const LOG_KEY = 'nbh.me.giaodich.v1'
const SUM_KEY = 'nbh.me.thoiquen.v1'
const KEEP_DAYS = 60
const KEEP_MAX = 400
const DAY = 86_400_000
const dayStart = (t: number) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime() }
const daysBetween = (ts: number, now: number) => Math.round((dayStart(now) - dayStart(ts)) / DAY)

const validTx = (v: unknown): v is LogTx => {
  const t = v as LogTx
  return !!t && typeof t.id === 'number' && typeof t.ts === 'number' && typeof t.name === 'string' && typeof t.acc === 'string'
    && typeof t.amount === 'number' && t.amount > 0 && typeof t.note === 'string' && typeof t.off === 'boolean'
    && (t.warned === undefined || typeof t.warned === 'boolean') && (t.p === undefined || PURPOSES.includes(t.p))
}
export function loadLog(now = Date.now()): LogTx[] {
  try {
    const v = JSON.parse(localStorage.getItem(LOG_KEY) ?? '[]')
    return Array.isArray(v) ? v.filter(validTx).filter((t) => daysBetween(t.ts, now) <= KEEP_DAYS && t.ts <= now + DAY).sort((a, b) => a.ts - b.ts) : []
  } catch { return [] }
}
export function saveLog(log: LogTx[]) {
  try { localStorage.setItem(LOG_KEY, JSON.stringify(log.slice(-KEEP_MAX))) } catch { /* private mode or full */ }
}
export function clearLog() {
  try { localStorage.removeItem(LOG_KEY); localStorage.removeItem(SUM_KEY) } catch { /* private mode */ }
}
// The AI's plain-words summary, kept with the number of transfers it was written for.
export function loadSummary(): { text: string; n: number } | null {
  try { const v = JSON.parse(localStorage.getItem(SUM_KEY) ?? 'null'); return v && typeof v.text === 'string' && typeof v.n === 'number' ? v : null } catch { return null }
}
export function saveSummary(text: string, n: number) {
  try { localStorage.setItem(SUM_KEY, JSON.stringify({ text: text.slice(0, 600), n })) } catch { /* private mode */ }
}

// The log as the learner sees it: the last 30 days, in the same shape as the sample.
export function pastOf(log: LogTx[], now = Date.now()): { past: PastTx[]; purposes: (Purpose | undefined)[] } {
  const rows = log.filter((t) => daysBetween(t.ts, now) <= 30)
  return {
    past: rows.map((t) => { const d = new Date(t.ts); return { daysAgo: daysBetween(t.ts, now), dow: d.getDay(), h: d.getHours(), m: d.getMinutes(), name: t.name, acc: t.acc, amount: t.amount, note: t.note } }),
    purposes: rows.map((t) => t.p),
  }
}
export type Learning = { ready: boolean; days: number; count: number }
export function learningOf(past: PastTx[]): Learning {
  const days = new Set(past.map((t) => t.daysAgo)).size
  return { ready: days >= LEARN_DAYS && past.length >= LEARN_MIN, days, count: past.length }
}
// Transfers sent today that did not fit a habit (layer Y), so a reload does not reset the count.
export const offTodayOf = (log: LogTx[], now = Date.now()) => log.filter((t) => t.off && daysBetween(t.ts, now) === 0).length

// Test panel only: copy the 30-day sample into this phone's log with real dates, to watch the learning work.
export function sampleLog(now = Date.now()): LogTx[] {
  return PAST_30.map((t, i) => {
    const d = new Date(dayStart(now) - t.daysAgo * DAY)
    d.setHours(t.h, t.m, 0, 0)
    return { id: d.getTime() + i, ts: d.getTime(), name: t.name, acc: t.acc, amount: t.amount, note: t.note, off: false }
  })
}

// ---- words ----
const DOW = ['Chủ nhật', 'thứ Hai', 'thứ Ba', 'thứ Tư', 'thứ Năm', 'thứ Sáu', 'thứ Bảy']
export const hm = (min: number) => `${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')}`
export function daysText(days: number[]): string {
  if (days.length >= 6) return days.includes(0) ? 'mỗi ngày' : 'thứ Hai đến thứ Bảy'
  return days.map((d) => DOW[d]).join(', ')
}
const money = (n: number) => (n >= 1_000_000 ? `${(n / 1_000_000).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} triệu` : `${Math.round(n / 1000)} nghìn`)
export function habitLine(h: Habit): string {
  return `${PURPOSE_LABEL[h.purpose]}: ${h.name}, ${daysText(h.days)}, ${hm(h.from)}–${hm(h.to)}, dưới ${money(h.maxAmount)}`
}
// The plain-words summary used when the AI's own summary is not available.
export function habitSummary(habits: Habit[]): string {
  if (!habits.length) return 'Trợ lý chưa thấy thói quen chuyển tiền nào lặp lại.'
  return 'Mẹ thường ' + habits.map((h) => `${PURPOSE_LABEL[h.purpose].toLowerCase()} (${h.name}) ${daysText(h.days)}, khoảng ${hm(h.from)}–${hm(h.to)}`).join('; ') + '.'
}

// ---- checking one transfer ----
export type Clock = { dow: number; h: number; m: number }
export const clockOf = (d = new Date()): Clock => ({ dow: d.getDay(), h: d.getHours(), m: d.getMinutes() })
export const clockText = (c: Clock) => `${hm(c.h * 60 + c.m)} ${DOW[c.dow]}`

// Outside her habits Mẹ may still buy small things: up to 3 transfers a day, each under 1 million
// (so at most about 3 million could be lost that way). Past that, the routine layers speak up.
export const SMALL_MAX = 1_000_000
export const SMALL_PER_DAY = 3

export type HabitCheck = {
  fit: Habit | null
  purpose: Purpose
  small: boolean
  x: string | null; y: string | null; z: string | null
  line: string
}

// Hours Mẹ has ever sent money at (any recipient, ±30 minutes): outside them is "lệch giờ quen".
const NEAR_MIN = 30
const inUsualHours = (min: number, hours: number[]) => hours.some((h) => Math.abs(h - min) <= NEAR_MIN)

export function checkHabit(habits: Habit[], tx: { acc: string; amount: number; note: string }, at: Clock, offToday: number, aiPurpose?: Purpose | null,
  model: HabitModel = SAMPLE_MODEL, learning: Learning = { ready: true, days: 30, count: PAST_30.length }): HabitCheck {
  // Fee, fine or investment words always win over the AI's label: such a note is never an everyday purpose.
  const local = purposeOf(tx.note)
  const purpose = local === 'la' ? 'la' : aiPurpose ?? local
  const min = at.h * 60 + at.m
  const mine = habits.filter((h) => keyAcc(h.acc) === keyAcc(tx.acc))
  const fit = mine.find((h) => (purpose === 'chua_ro' || h.purpose === purpose) && h.days.includes(at.dow)
    && min >= h.from && min <= h.to && tx.amount <= h.maxAmount) ?? null
  const z0 = purpose === 'la' ? 'Lời nhắn nói về phí, phạt hoặc đầu tư, không phải việc Mẹ hay chuyển' : null
  // Still learning: only the note itself can speak (fee, fine, investment); hours and counts wait.
  if (!learning.ready) return { fit: null, purpose, small: false, x: null, y: null, z: z0, line: z0 ?? `Trợ lý đang học thói quen (${learning.days}/${LEARN_DAYS} ngày, ${learning.count} lần chuyển), chưa so giờ và tần suất` }
  if (fit && !z0) return { fit, purpose, small: false, x: null, y: null, z: null, line: `Đúng thói quen: ${PURPOSE_LABEL[fit.purpose].toLowerCase()}, ${daysText(fit.days)} ${hm(fit.from)}–${hm(fit.to)}` }
  const small = tx.amount > 0 && tx.amount < SMALL_MAX && offToday < SMALL_PER_DAY
  if (small) return { fit: null, purpose, small, x: null, y: null, z: z0, line: z0 ?? `Ngoài thói quen nhưng số tiền nhỏ (lần ${offToday + 1}/${SMALL_PER_DAY} hôm nay)` }
  const y = offToday >= SMALL_PER_DAY ? `Hôm nay Mẹ đã chuyển ${offToday} lần ngoài thói quen` : null
  const x = !inUsualHours(min, model.hours) ? `Mẹ chưa từng chuyển tiền vào khoảng ${hm(min)}` : null
  const before = new Set(model.accs[keyAcc(tx.acc)]?.p ?? [])
  const z = z0 ?? (before.size && purpose !== 'chua_ro' && !before.has(purpose)
    ? `Mẹ hay chuyển cho người này để ${PURPOSE_LABEL[[...before][0]].toLowerCase()}, lần này là “${PURPOSE_LABEL[purpose].toLowerCase()}”` : null)
  const line = [x, y, z].filter(Boolean).join('. ') || `Không theo lịch cố định, nhưng đúng khung giờ Mẹ hay chuyển (${hm(min)})`
  return { fit: null, purpose, small, x, y, z, line }
}

// ---- suggested notes under "Lời nhắn" ----
// What Mẹ usually writes to this person first, then common everyday notes for this time of day.
export function noteSuggestions(habits: Habit[], acc: string, at: Clock, model: HabitModel = SAMPLE_MODEL): string[] {
  const k = keyAcc(acc)
  const own = [...habits.filter((h) => keyAcc(h.acc) === k).flatMap((h) => h.notes), ...(model.accs[k]?.notes ?? [])]
  const h = at.h
  const byTime = h < 10 ? ['tiền chợ sáng', 'tiền rau', 'tiền thuốc'] : h < 17 ? ['tiền điện tháng này', 'tiền nước', 'mua đồ tạp hóa'] : ['cho cháu tiêu vặt', 'mừng cưới', 'biếu ông bà']
  return [...new Set([...own, ...byTime])].slice(0, 4)
}
