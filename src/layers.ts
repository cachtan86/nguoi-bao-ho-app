// The seven warning layers (13/12, team approved). Each layer that lights up is one sign:
// 0 signs → let it go; 1 sign → ask Mẹ one question; 2 or more → hold the money (the rule locked in on 30/11).
// Everything here is plain code; the AI only supplies the scenarios (A) and the purpose of the note (Z).
import { SMALL_MAX, checkHabit, type Clock, type Habit, type HabitCheck, type HabitModel, type Learning, type Purpose } from './habits'

export type LayerId = 'A' | 'B' | 'C' | 'D' | 'X' | 'Y' | 'Z'
export const LAYERS: { id: LayerId; name: string; what: string }[] = [
  { id: 'A', name: 'Nội dung', what: 'Lời nhắn có chiêu lừa quen thuộc (Trợ lý AI đọc)' },
  { id: 'B', name: 'Người nhận', what: 'Người nhận lạ, hoặc đã bị cảnh báo rủi ro' },
  { id: 'C', name: 'Số tiền', what: 'Số tiền lớn bất thường, hoặc vượt hạn mức Mẹ đặt' },
  { id: 'D', name: 'Bối cảnh', what: 'Máy có dấu hiệu bị điều khiển từ xa' },
  { id: 'X', name: 'Lệch giờ quen', what: 'Chuyển vào giờ Mẹ chưa từng chuyển' },
  { id: 'Y', name: 'Tần suất', what: 'Quá 3 lần ngoài thói quen trong một ngày' },
  { id: 'Z', name: 'Mục đích', what: 'Lời nhắn không giống việc Mẹ hay chuyển tiền' },
]

// 5 million or more counts as large (team decision 01/12).
export const BIG_AMOUNT = 5_000_000

export type LayerInput = {
  scenarios: string[]
  momoFlag: boolean
  // Paid before: marked in the sample data or found in Mẹ's 30-day history.
  known: boolean
  firstOn: boolean
  amount: number
  limit: number
  remote: boolean
  acc: string
  note: string
  at: Clock
  offToday: number
  habits: Habit[]
  aiPurpose?: Purpose | null
  // Where the habits came from: the 30-day sample (demos) or Mẹ's own transfers on this phone.
  model?: HabitModel
  learning?: Learning
}
export type Lit = { id: LayerId; name: string; detail: string }
export type LayerResult = { lit: Lit[]; count: number; habit: HabitCheck; newBig: boolean }

const SCENARIO_WORDS: Record<string, string> = {
  doa_phap_ly: 'tự xưng công an, dọa nạt', hua_loi_nhuan: 'hứa lãi cao', ep_khan_cap: 'giục chuyển gấp',
  giu_bi_mat: 'dặn giữ bí mật', du_cai_file: 'dụ cài ứng dụng lạ', link_gia: 'gửi link thanh toán lạ', gia_nguoi_than: 'giả làm người thân',
}
const money = (n: number) => (n >= 1_000_000 ? `${(n / 1_000_000).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} triệu` : `${Math.round(n / 1000)} nghìn`)

export function layersOf(i: LayerInput): LayerResult {
  const lit: Lit[] = []
  const add = (id: LayerId, detail: string) => lit.push({ id, name: LAYERS.find((l) => l.id === id)!.name, detail })
  const sc = [...new Set(i.scenarios)].filter((k) => SCENARIO_WORDS[k])
  if (sc.length) add('A', sc.map((k) => SCENARIO_WORDS[k]).join(', '))
  // A first-time recipient counts once Mẹ sends more than the small everyday amount; a large first transfer is still
  // one sign (01/12 rule), so C below only speaks for people Mẹ has paid before.
  const first = i.firstOn && !i.known && i.amount >= SMALL_MAX
  const newBig = first && (i.amount >= BIG_AMOUNT || (i.limit > 0 && i.amount > i.limit * 1_000_000))
  if (i.momoFlag) add('B', 'Tài khoản đã bị cảnh báo rủi ro')
  else if (first) add('B', newBig ? `Lần đầu chuyển cho người này, số tiền lớn (${money(i.amount)})` : 'Lần đầu chuyển cho người này')
  if (i.known && (i.amount >= BIG_AMOUNT || (i.limit > 0 && i.amount > i.limit * 1_000_000)))
    add('C', i.limit > 0 && i.amount > i.limit * 1_000_000 ? `${money(i.amount)}, vượt hạn mức Mẹ đặt ${money(i.limit * 1_000_000)}` : `${money(i.amount)}, lớn hơn hẳn mọi lần trước`)
  if (i.remote) add('D', 'Máy có dấu hiệu bị điều khiển từ xa')
  // No amount yet (a QR without one): the routine layers wait until Mẹ types it.
  const habit: HabitCheck = i.amount > 0 ? checkHabit(i.habits, { acc: i.acc, amount: i.amount, note: i.note }, i.at, i.offToday, i.aiPurpose, i.model, i.learning)
    : { fit: null, purpose: 'chua_ro', small: false, x: null, y: null, z: null, line: '' }
  if (habit.x) add('X', habit.x)
  if (habit.y) add('Y', habit.y)
  if (habit.z) add('Z', habit.z)
  return { lit, count: lit.length, habit, newBig }
}
