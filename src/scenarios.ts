import type { GiaoDich } from './ai'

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
  id: 'friend', name: 'LE THI MAI', acc: '0111 222 333', amt: '', amtShort: '', note: 'mừng cưới cháu Mai', momoFlag: false, amountInQr: false,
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
  return { ...tx, note, gd: { ...tx.gd, noi_dung: deaccent(note.trim() || 'chuyen tien') } }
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
export type Demo = { id: 'cong_an' | 'dau_tu' | 'hoi_lai' | 'nguoi_quen'; label: string; tx: Tx; answers: string[] }

export const DEMOS: Demo[] = [
  {
    id: 'cong_an', label: 'Giả danh công an', tx: TX_FLAG,
    answers: ['Có, họ nói họ là công an quận', 'Không, không ai dặn tôi giữ bí mật cả', 'Ừ đúng rồi, họ đang giữ máy chỉ tôi từng bước', 'Không, không ai dặn gì'],
  },
  {
    id: 'dau_tu', label: 'Đầu tư lãi cao',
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
    id: 'hoi_lai', label: 'Trợ lý hỏi lại', tx: TX_CLEAN,
    answers: ['Không', 'Không', 'Có, họ đang giữ máy chỉ tôi bấm từng bước', 'Không'],
  },
  {
    id: 'nguoi_quen', label: 'Chuyển cho người quen',
    tx: {
      id: 'nguoi_quen', name: 'LE THI MAI', acc: '0111 222 333', amt: '2.000.000 đ', amtShort: '2 triệu', note: 'mừng cưới cháu Mai', momoFlag: false, amountInQr: false,
      gd: { momo_flag_vao: 'Xanh', nguon: 'chuyen_tien', noi_dung: 'mung cuoi chau Mai', so_tien: 2000000, nguoi_nhan: 'LE THI MAI' },
    },
    answers: [],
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
