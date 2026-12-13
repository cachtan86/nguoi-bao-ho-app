// Browser side of G2-02: calls the Supabase Edge Function `ai`. Only the public URL and publishable key live here.
export type Level = 'Xanh' | 'Vang' | 'Do'
export type GiaoDich = {
  momo_flag_vao: Level | null
  nguon: 'chuyen_tien' | 'tu_gui_anh' | 'tu_gui_link' | 'tu_ke_giong_noi'
  noi_dung: string
  so_tien: number | null
  nguoi_nhan?: string | null
}
export type MucDich = 'cho' | 'hoa_don' | 'thuoc' | 'con_chau' | 'hieu_hy' | 'la' | 'chua_ro'
// muc_dich: what the money is for, read from the note (13/12). Older deployed functions leave it out.
// 13/12: a yes/no question written for this situation; nghi_khi is the suspicious answer.
export type CauHoi2 = { cau_hoi: string; nghi_khi: 'Co' | 'Khong' }
export type NhanDien = { level: Level; scenarios: string[]; reason: string; chu_trong_anh?: string | null; muc_dich?: MucDich | null; cau_hoi_2?: CauHoi2 | null; ms: number }
// One past transfer as the AI reads it when learning Mẹ's habits.
export type GiaoDichCu = { thu: number; gio: string; nguoi_nhan: string; so_tien: number; noi_dung: string }
export type ThoiQuen = { muc_dich: (MucDich | null)[]; tom_tat: string; ms: number }
export type QuestionSet = 'mac_dinh' | 'dau_tu'
export type Anh = { mime_type: string; data: string }
export type HoiLai = { level: Level; cau_tra_loi: ('Co' | 'Khong' | 'KhongRo')[]; nghi?: boolean[]; so_cau_co: number; reason: string; ms: number }
export type TomTat = { chuyen_gi: string; dau_hieu: string; nen_noi: string; tom_tat_2_cau: string; ms: number }

const URL_BASE = import.meta.env.VITE_SUPABASE_URL as string | undefined
const KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

// The function runs without JWT checks, so the URL is enough; the key is sent when present.
export const aiConfigured = Boolean(URL_BASE)

export class AiError extends Error {}

async function call<T>(body: Record<string, unknown>, timeoutMs = 15000): Promise<T> {
  if (!aiConfigured) throw new AiError('Chưa nối Trợ lý AI.')
  let res: Response
  try {
    res = await fetch(`${URL_BASE}/functions/v1/ai`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(KEY ? { apikey: KEY, Authorization: `Bearer ${KEY}` } : {}) },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    })
  } catch {
    throw new AiError('Mạng chậm, bấm thử lại nhé.')
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new AiError(data.error ?? 'Có lỗi, thử lại nhé.')
  return data as T
}

// thoi_quen: Mẹ's learned habits and how this transfer compares, so the reason can speak to her routine.
export const nhanDien = (giao_dich: GiaoDich, anh?: Anh, xung_ho = 'Mẹ', thoi_quen?: string) =>
  call<NhanDien>({ task: 'nhan_dien', giao_dich, xung_ho, ...(anh ? { anh } : {}), ...(thoi_quen ? { thoi_quen } : {}) }, anh ? 40000 : 15000)
export const hocThoiQuen = (giao_dich_cu: GiaoDichCu[], xung_ho = 'Mẹ') =>
  call<ThoiQuen>({ task: 'thoi_quen', giao_dich_cu, xung_ho }, 25000)
export const hoiLai = (giao_dich: GiaoDich, cau_tra_loi_tho: string[], bo_cau_hoi: QuestionSet, chi_hoi: number[], xung_ho = 'Mẹ', cau_hoi_them?: CauHoi2 | null) =>
  call<HoiLai>({ task: 'hoi_lai', giao_dich, cau_tra_loi_tho, bo_cau_hoi, chi_hoi, xung_ho, ...(cau_hoi_them ? { cau_hoi_them } : {}) })
export const tomTat = (giao_dich: GiaoDich, scenarios: string[], ket_qua_ai_2: { cau_tra_loi: string[] } | null, level: 'Vang' | 'Do' = 'Do', xung_ho = 'Mẹ') =>
  call<TomTat>({ task: 'tom_tat', giao_dich, scenarios, ket_qua_ai_2, level, xung_ho })
