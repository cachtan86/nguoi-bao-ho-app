import type { GiaoDich } from './ai'
import type { Clock } from './habits'

// A transfer as the screen shows it plus what the AI receives.
export type Tx = {
  id: string
  name: string
  acc: string
  amt: string
  amtShort: string
  note: string
  momoFlag: boolean
  gd: GiaoDich
  // false: the QR had no amount, so Mẹ types it in.
  amountInQr?: boolean
  bank?: string
  // Someone Mẹ has paid before (no "first-time recipient" sign).
  known?: boolean
  // How Mẹ entered it: scanned QR (default), typed account number, or pasted message.
  source?: 'qr' | 'manual' | 'paste'
  // The whole pasted message: the AI reads it with the note, the screen shows only the note.
  extra?: string
}

// Bank BINs (NAPAS) seen most in VietQR codes; others show as "Mã ngân hàng …".
const BANKS: Record<string, string> = {
  '970436': 'Vietcombank', '970415': 'VietinBank', '970418': 'BIDV', '970405': 'Agribank', '970407': 'Techcombank',
  '970422': 'MB Bank', '970416': 'ACB', '970432': 'VPBank', '970423': 'TPBank', '970403': 'Sacombank', '970441': 'VIB',
  '970443': 'SHB', '970426': 'MSB', '970448': 'OCB', '970437': 'HDBank', '970454': 'Viet Capital Bank',
}
export const bankName = (bin: string) => BANKS[bin] ?? (bin ? `Mã ngân hàng ${bin}` : '')

export const formatVnd = (n: number) => `${n.toLocaleString('vi-VN')} đ`
export const shortVnd = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} triệu` : formatVnd(n)

// A friend's QR without an amount: Mẹ types the amount herself.
export const TX_FRIEND_NO_AMOUNT: Tx = {
  id: 'friend', name: 'LE THI MAI', acc: '0111 222 333', amt: '', amtShort: '', note: 'mừng cưới cháu Mai', momoFlag: false, amountInQr: false, known: true,
  gd: { momo_flag_vao: 'Xanh', nguon: 'chuyen_tien', noi_dung: 'mung cuoi chau Mai', so_tien: null, nguoi_nhan: 'LE THI MAI' },
}

const deaccent = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')

// Reads a Vietnamese bank QR (VietQR / EMVCo): 2-digit tag, 2-digit length, value; tags 38 and 62 are nested.
function tlv(s: string): Record<string, string> {
  const out: Record<string, string> = {}
  let i = 0
  while (i + 4 <= s.length) {
    const tag = s.slice(i, i + 2)
    const len = Number(s.slice(i + 2, i + 4))
    if (!Number.isInteger(len) || i + 4 + len > s.length) break
    out[tag] = s.slice(i + 4, i + 4 + len)
    i += 4 + len
  }
  return out
}

// Mẹ typed her own message: the AI reads it the way a bank sends it (no accents).
export const MAX_NOTE = 140
export function withNote(tx: Tx, text: string): Tx {
  const note = text.slice(0, MAX_NOTE)
  return { ...tx, note, gd: { ...tx.gd, noi_dung: aiText(note, tx.extra) } }
}
const aiText = (note: string, extra?: string) => deaccent([note.trim(), extra?.trim()].filter(Boolean).join('. ') || 'chuyen tien')

// "Dán tin nhắn" sample: what a caller sends on Zalo during the call (made-up account, no bank named).
export const PASTE_SAMPLE = 'Bà chuyển ngay 45.000.000đ vào STK 0123456789, chủ TK NGUYEN VAN A, nội dung: nộp phí hồ sơ vụ án. Làm trong hôm nay, không được nói với ai.'

// Banks Mẹ can pick when typing an account number (01/12).
export const BANK_LIST = ['Vietcombank', 'VietinBank', 'BIDV', 'Agribank', 'Techcombank', 'MB Bank', 'ACB', 'VPBank', 'TPBank', 'Sacombank', 'VIB', 'SHB']
// Demo accounts the bank "looks up" by number (the real app gets the name from NAPAS). All names are made up.
// Looked up by number only, so no real bank is tied to a scam account.
const MOCK_ACCOUNTS: { acc: string; name: string; flag?: boolean; known?: boolean }[] = [
  { acc: '0123456789', name: 'NGUYEN VAN A', flag: true },
  { acc: '0987654321', name: 'TRAN THI B' },
  { acc: '0111222333', name: 'LE THI MAI', known: true },
  { acc: '0356789012', name: 'PHAM VAN C' },
]
export const lookupAccount = (acc: string) => MOCK_ACCOUNTS.find((m) => m.acc === acc) ?? null
export const fmtAcc = (acc: string) => (acc.length > 4 ? `${acc.slice(0, 4)} ${acc.slice(4).replace(/(\d{3})(?=\d)/g, '$1 ')}` : acc)
export const NEW_NAME = 'NGƯỜI NHẬN MỚI'

export type ManualDraft = { bank: string; acc: string; amount: string; note: string; name: string; extra: string; fromPaste: boolean }
export const EMPTY_MANUAL: ManualDraft = { bank: '', acc: '', amount: '', note: '', name: '', extra: '', fromPaste: false }

// A transfer Mẹ typed in (or pasted): account number, bank, amount and note, the way a caller dictates them.
export function txFromManual(m: ManualDraft): Tx {
  const hit = lookupAccount(m.acc)
  const name = hit?.name ?? (m.name.trim().toUpperCase() || NEW_NAME)
  const amount = Number(m.amount) || 0
  const note = m.note.slice(0, MAX_NOTE)
  return {
    id: 'manual', name, acc: fmtAcc(m.acc), bank: m.bank || undefined, momoFlag: !!hit?.flag, known: !!hit?.known, amountInQr: true,
    amt: formatVnd(amount), amtShort: shortVnd(amount), note, source: m.fromPaste ? 'paste' : 'manual', extra: m.extra || undefined,
    gd: { momo_flag_vao: hit?.flag ? 'Vang' : null, nguon: 'chuyen_tien', noi_dung: aiText(note, m.extra), so_tien: amount, nguoi_nhan: name },
  }
}

const BANK_ALIAS: Record<string, string> = { vcb: 'Vietcombank', ctg: 'VietinBank', tcb: 'Techcombank', mbbank: 'MB Bank', mb: 'MB Bank' }

// Reads a pasted Zalo/SMS message for the transfer details (done on the phone, no AI): account number, bank,
// amount ("45 triệu", "45.000.000đ", "500k"), account holder and the message to put in the transfer.
export function parseTransferText(text: string): Partial<ManualDraft> {
  const t = text.replace(/\s+/g, ' ').trim()
  const plain = deaccent(t).toLowerCase()
  const out: Partial<ManualDraft> = {}
  const accKw = /(?:stk|so tai khoan|so tk|tai khoan|tk)\s*(?:so)?\s*[:.-]?\s*(\d[\d .-]{4,24}\d)/.exec(plain)
  const accAny = /(?<![\d.,])(\d[\d ]{6,22}\d)(?![\d.,]*\s*(?:d\b|vnd|dong|trieu|tr\b|k\b|nghin|ngan))/.exec(plain)
  const accRaw = (accKw?.[1] ?? accAny?.[1] ?? '').replace(/\D/g, '')
  if (accRaw.length >= 6 && accRaw.length <= 19) out.acc = accRaw
  const bank = BANK_LIST.find((b) => new RegExp(`\\b${deaccent(b).toLowerCase().replace(' ', '\\s?')}\\b`).test(plain))
    ?? BANK_ALIAS[/\b(vcb|ctg|tcb|mbbank|mb)\b/.exec(plain)?.[1] ?? '']
  if (bank) out.bank = bank
  const tr = /(\d+(?:[.,]\d+)?)\s*(?:trieu|tr)\b/.exec(plain)
  const dots = /(\d{1,3}(?:[.,]\d{3})+)\s*(?:d\b|vnd|dong)?/.exec(plain)
  const k = /(\d+(?:[.,]\d+)?)\s*(?:nghin|ngan|k)\b/.exec(plain)
  const amount = tr ? Math.round(parseFloat(tr[1].replace(',', '.')) * 1_000_000)
    : dots ? Number(dots[1].replace(/[.,]/g, ''))
    : k ? Math.round(parseFloat(k[1].replace(',', '.')) * 1000) : 0
  if (amount > 0) out.amount = String(amount)
  const name = /(?:chu tk|chu tai khoan|ten tk|ten nguoi nhan)\s*[:-]?\s*([a-z ]{4,40}?)(?=\s*[,.;]|\s+(?:noi dung|nd|ngan hang|so tien|stk)\b|$)/.exec(plain)
  if (name) out.name = name[1].trim().toUpperCase()
  const nd = /(?:noi dung|nd|ghi chu|loi nhan)\s*(?:chuyen khoan|ck)?\s*[:-]?\s*["“]?([^"”.\n]{2,140})/.exec(plain)
  if (nd) {
    // deaccent keeps the length (one letter per letter), so the same span of the original keeps its accents.
    const i = plain.indexOf(nd[1])
    out.note = (i >= 0 && plain.length === t.length ? t.slice(i, i + nd[1].length) : nd[1]).trim()
  }
  return out
}

export function txFromQr(text: string): Tx {
  const top = text.startsWith('000201') ? tlv(text) : {}
  const acct = top['38'] ? tlv(tlv(top['38'])['01'] ?? '') : {}
  const account = acct['01'] ?? ''
  const bank = bankName(acct['00'] ?? '')
  const amount = top['54'] ? Math.round(Number(top['54'])) : null
  const note = (top['62'] ? tlv(top['62'])['08'] : undefined) ?? (top['00'] ? '' : text.slice(0, 120))
  const name = (top['59'] ?? '').toUpperCase() || (account ? `TK ${account}` : 'NGƯỜI NHẬN TRONG MÃ QR')
  const hasAmount = amount != null && amount > 0
  return {
    id: 'scanned', name, acc: account || 'Theo mã QR', bank: bank || undefined, momoFlag: false, amountInQr: hasAmount,
    amt: hasAmount ? formatVnd(amount) : '', amtShort: hasAmount ? shortVnd(amount) : '', note,
    gd: { momo_flag_vao: null, nguon: 'chuyen_tien', noi_dung: deaccent(note || 'chuyen tien'), so_tien: hasAmount ? amount : null, nguoi_nhan: name },
  }
}

export const TX_FLAG: Tx = {
  id: 'flag', name: 'NGUYEN VAN A', acc: '0123 456 789', bank: 'Ngân hàng (mẫu demo)', amt: '45.000.000 đ', amtShort: '45 triệu', note: 'nộp phí hồ sơ vụ án', momoFlag: true, amountInQr: true,
  gd: { momo_flag_vao: 'Vang', nguon: 'chuyen_tien', noi_dung: 'nop phi ho so vu an', so_tien: 45000000, nguoi_nhan: 'NGUYEN VAN A' },
}

export const TX_CLEAN: Tx = {
  id: 'clean', name: 'TRAN THI B', acc: '0987 654 321', bank: 'Ngân hàng (mẫu demo)', amt: '4.900.000 đ', amtShort: '4,9 triệu', note: 'gửi tiền đợt 2', momoFlag: false, amountInQr: true,
  gd: { momo_flag_vao: 'Xanh', nguon: 'chuyen_tien', noi_dung: 'gui tien dot 2', so_tien: 4900000, nguoi_nhan: 'TRAN THI B' },
}

// The three one-tap demos from G2-05 (G2-05_MockScenarios_3Buttons_Son.json). Inputs only; every result comes from the AI.
export type Demo = {
  id: 'cong_an' | 'dau_tu' | 'hoi_lai' | 'nguoi_quen' | 'tu_quyet' | 'goi_dien' | 'chiem_may' | 'lech_gio'; label: string; tx: Tx; answers: string[]; answer2?: string
  // 01/12: run with "Mẹ tự quyết" (no alert to Lan), or type an account number the way a caller dictates it.
  // remote: the phone shows signs of being controlled from afar (a strange link installed a remote-control app).
  mode?: 'tu'; manual?: ManualDraft; remote?: boolean
  // 13/12: the time on Mẹ's phone during the demo (dow 0 = Chủ nhật), and off-habit transfers already sent today.
  at: Clock; offToday?: number
}

// The caller reads out an account number and an amount; the note is "clean" so only the new rule and Mẹ's answer catch it.
const DICTATED: ManualDraft = { ...EMPTY_MANUAL, bank: 'MB Bank', acc: '0356789012', amount: '45000000', note: 'chuyen tien' }

export const DEMOS: Demo[] = [
  {
    id: 'cong_an', label: 'Giả danh công an', tx: TX_FLAG, at: { dow: 5, h: 21, m: 10 },
    answers: ['Có, họ nói họ là công an quận', 'Không, không ai dặn tôi giữ bí mật cả', 'Ừ đúng rồi, họ đang giữ máy chỉ tôi từng bước', 'Không, không ai dặn gì'],
  },
  {
    id: 'dau_tu', label: 'Đầu tư lãi cao', at: { dow: 3, h: 15, m: 30 },
    tx: {
      id: 'dau_tu', name: 'TRAN THI B', acc: '0987 654 321', bank: 'Ngân hàng (mẫu demo)', amt: '10.000.000 đ', amtShort: '10 triệu', note: 'góp vốn hội nhóm đầu tư lãi 15%/tháng', momoFlag: true, amountInQr: true,
      gd: { momo_flag_vao: 'Vang', nguon: 'chuyen_tien', noi_dung: 'gop von hoi nhom dau tu lai 15 phan tram thang', so_tien: 10000000, nguoi_nhan: 'TRAN THI B' },
    },
    // Answers to the investment question set (lãi cao / giục chuyển / đừng nói với Lan / dặn cách trả lời).
    answers: ['Có, họ nói lãi 15% một tháng, chắc chắn có lời', 'Không, tôi tự muốn góp thôi', 'Không, Lan biết chuyện này mà', 'Không có ai dặn gì'],
  },
  // Added 30/11 (review): a case with one sign only, so the demo shows AI-2 asking Mẹ the key question.
  // A clean account, first transfer to this person and over Mẹ's daily limit; Mẹ answers yes → money held.
  {
    // 7:20 on a Tuesday is Mẹ's market hour, so only the new-recipient layer (B) lights up.
    id: 'hoi_lai', label: 'Trợ lý hỏi lại', tx: TX_CLEAN, at: { dow: 2, h: 7, m: 20 },
    answers: ['Không', 'Không', 'Có, họ đang giữ máy chỉ tôi bấm từng bước', 'Không'],
  },
  {
    // Saturday evening, the hour Mẹ usually sends gifts: every layer stays dark.
    id: 'nguoi_quen', label: 'Chuyển cho người quen', at: { dow: 6, h: 19, m: 30 },
    tx: {
      id: 'nguoi_quen', name: 'LE THI MAI', acc: '0111 222 333', amt: '2.000.000 đ', amtShort: '2 triệu', note: 'mừng cưới cháu Mai', momoFlag: false, amountInQr: false, known: true,
      gd: { momo_flag_vao: 'Xanh', nguon: 'chuyen_tien', noi_dung: 'mung cuoi chau Mai', so_tien: 2000000, nguoi_nhan: 'LE THI MAI' },
    },
    answers: [],
  },
  // 01/12: same QR as "Giả danh công an", but Mẹ chose to decide alone: a strong warning on her phone, nothing sent to Lan.
  {
    id: 'tu_quyet', label: 'Mẹ tự quyết', tx: TX_FLAG, mode: 'tu', at: { dow: 5, h: 21, m: 10 },
    answers: ['Có, họ nói họ là công an quận', 'Không', 'Ừ đúng rồi, họ đang giữ máy chỉ tôi từng bước', 'Không'],
  },
  // 01/12: no QR. The caller dictates an account number and 45 million; Mẹ answers that someone is on the phone.
  {
    // 8:30 is Mẹ's usual medicine hour: one layer (B), so the assistant asks the key question.
    id: 'goi_dien', label: 'Bị gọi điện, tự nhập STK', tx: txFromManual(DICTATED), manual: DICTATED, at: { dow: 2, h: 8, m: 30 },
    answers: ['Không', 'Không', 'Có, họ đang gọi điện đọc số cho tôi nhập', 'Không'],
  },
  // 01/12 tối: a strange link installed a remote-control app. Even though Mẹ chose to decide alone, the money is
  // held and Lan is told, because the person tapping may not be Mẹ.
  {
    id: 'chiem_may', label: 'Bị chiếm máy qua link lạ', tx: TX_FLAG, mode: 'tu', remote: true, at: { dow: 4, h: 22, m: 30 },
    answers: ['Không', 'Không', 'Không', 'Không'],
  },
  // 13/12: nothing in the note, no warning on the account, yet a stranger at 23:05, an hour Mẹ never pays at.
  // Two layers from Mẹ's routine (B new recipient, X off-hours) hold the money even though AI-1 sees no scam words.
  {
    id: 'lech_gio', label: 'Lệch giờ quen', at: { dow: 4, h: 23, m: 5 },
    tx: {
      id: 'lech_gio', name: 'HOANG VAN E', acc: '0377 889 900', bank: 'Ngân hàng (mẫu demo)', amt: '3.000.000 đ', amtShort: '3 triệu', note: 'tien hang', momoFlag: false, amountInQr: true,
      gd: { momo_flag_vao: null, nguon: 'chuyen_tien', noi_dung: 'tien hang', so_tien: 3000000, nguoi_nhan: 'HOANG VAN E' },
    },
    answers: ['Không', 'Không', 'Không', 'Không'],
  },
]

// "Hỏi Trợ lý": the AI reads text, so photo and link use fixed sample texts; voice uses what Mẹ says.
export const ASK_SAMPLES = {
  anh: { nguon: 'tu_gui_anh', noi_dung: 'Ảnh tin nhắn Zalo: "Đầu tư cùng chuyên gia, lãi 30%/tháng, cam kết hoàn vốn. Tải app theo file đính kèm để theo dõi lệnh: dautu-pro.apk"' },
  link: { nguon: 'tu_gui_link', noi_dung: 'https://evn.com.vn — trang tra cứu hóa đơn tiền điện của EVN' },
} as const

export const SCENARIO_LABEL: Record<string, string> = {
  ep_khan_cap: 'Giục gấp', doa_phap_ly: 'Dọa pháp lý', hua_loi_nhuan: 'Hứa lãi cao', giu_bi_mat: 'Dặn giữ bí mật', du_cai_file: 'Dụ cài app', link_gia: 'Link thanh toán giả', gia_nguoi_than: 'Giả người thân',
}

// Amount in words under the number (Huy 30/11): many older users misread long digit strings.
// 200000 -> "Hai trăm nghìn đồng", 45000000 -> "Bốn mươi lăm triệu đồng", 1050000 -> "Một triệu không trăm năm mươi nghìn đồng".
const DIGITS = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín']
function readGroup(n: number, full: boolean): string {
  const h = Math.floor(n / 100), t = Math.floor((n % 100) / 10), u = n % 10
  const out: string[] = []
  if (full || h > 0) out.push(DIGITS[h], 'trăm')
  if (t === 0) { if (u > 0 && (full || h > 0)) out.push('linh') }
  else if (t === 1) out.push('mười')
  else out.push(DIGITS[t], 'mươi')
  if (u > 0) out.push(u === 1 && t > 1 ? 'mốt' : u === 5 && t > 0 ? 'lăm' : DIGITS[u])
  return out.join(' ')
}
export function vndWords(amount: number): string {
  const n = Math.floor(amount)
  if (!Number.isFinite(n) || n <= 0) return ''
  const UNITS = ['', 'nghìn', 'triệu', 'tỷ']
  const groups: number[] = []
  for (let v = n; v > 0; v = Math.floor(v / 1000)) groups.push(v % 1000)
  const words: string[] = []
  for (let i = groups.length - 1; i >= 0; i--) {
    const g = groups[i]
    if (g === 0) continue
    // A group after a higher one is read in full ("không trăm năm mươi").
    words.push(readGroup(g, i < groups.length - 1), UNITS[i % 4] + (i >= 4 ? ' tỷ' : ''))
  }
  const s = words.join(' ').replace(/\s+/g, ' ').trim()
  return s[0].toUpperCase() + s.slice(1) + ' đồng'
}
