// AI core for Người Bảo Hộ (G2-02). Web-standard only, so it runs in Supabase Edge (Deno) and in tests.
// Prompts come from G1-03; level and word rules are applied here in code, never trusted from the model.
import prompts from '../_shared/prompts.json' with { type: 'json' }

export const LEVELS = ['Xanh', 'Vang', 'Do'] as const
export type Level = (typeof LEVELS)[number]
// link_gia and gia_nguoi_than added 30/11 (review: fake EVN payment link was tagged 'Dụ cài app'; fake child was missed).
export const SCENARIOS = ['ep_khan_cap', 'doa_phap_ly', 'hua_loi_nhuan', 'giu_bi_mat', 'du_cai_file', 'link_gia', 'gia_nguoi_than'] as const
const VALID = new Set<string>(SCENARIOS)
// 13/12: what a transfer is for. The app turns it into layer Z (purpose unlike Mẹ's usual ones); level stays in code.
export const PURPOSES = ['cho', 'hoa_don', 'thuoc', 'con_chau', 'hieu_hy', 'la', 'chua_ro'] as const
const PURPOSE_SET = new Set<string>(PURPOSES)
const purpose = (v: unknown) => (typeof v === 'string' && PURPOSE_SET.has(v) ? v : null)
const ANSWERS = new Set(['Co', 'Khong', 'KhongRo'])
export const QUESTION_SETS = prompts.ai_2_hoi_thoai_muc_vang.bo_cau_hoi
export const QUESTIONS: string[] = QUESTION_SETS.mac_dinh
const COMMITMENT = 'Ai bảo giữ bí mật mà chuyển tiền, đó là lừa đảo. Mẹ sẽ gọi Lan.'
const DEFAULT_MODEL = 'gemini-3.5-flash-lite'
// Checked 29/11: passes all 11 G1-03 cases. gemini-3.8-flash was overloaded (503, >30 s) the same day.
const DEFAULT_FALLBACK_MODEL = 'gemini-3.1-flash-lite'
// The primary model gets a short leash so the fallback model still answers within a demo-friendly time.
// Each model may take up to 9 s; the backup model starts after 2.5 s if the main one has not answered.
const MODEL_TIMEOUT_MS = 9000
const HEDGE_MS = 2500
const MAX_TEXT = 2000

export function levelAI1(scenarios: string[], floor?: string | null): Level {
  const n = new Set(scenarios.filter((s) => VALID.has(s))).size
  const lv: Level = n === 0 ? 'Xanh' : n === 1 ? 'Vang' : 'Do'
  return floor && LEVELS.indexOf(floor as Level) > LEVELS.indexOf(lv) ? (floor as Level) : lv
}

// 4 questions as in App v3: 2+ yes, or yes to question 4 (coached answers), is Đỏ.
export function levelAI2(answers: string[]): Level {
  const yes = answers.filter((a) => a === 'Co').length
  if (yes >= 2 || answers[3] === 'Co') return 'Do'
  return yes === 1 ? 'Vang' : 'Xanh'
}

// Only the key question was asked, and only because there already was one sign:
// a yes is Đỏ; a no is not proof of safety, so it stays Vàng (wait, or talk to Lan first).
export function levelKeyQuestion(answers: string[]): Level {
  return answers.includes('Co') ? 'Do' : 'Vang'
}

const REPLACEMENTS: [string, string | null][] = [
  ['chiếm đoạt tài sản', 'lấy mất tiền'], ['chiếm đoạt', 'lấy mất'], ['tài sản', 'tiền'], ['mạo danh', 'giả làm'],
  ['phần mềm độc hại', 'ứng dụng lạ'], ['thao túng', 'lừa'], ['kịch bản', 'chiêu'], ['đối tượng', 'người lạ'],
  ['cô chú', null], ['bố/mẹ', null],
  // Typos seen in real replies to photos (29/11): "Mế" for "Mẹ", "lừng đảo" for "lừa đảo".
  ['mế', null], ['lừng đảo', 'lừa đảo'],
]
const REPLACE_RE = new RegExp(REPLACEMENTS.map(([w]) => w.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')).join('|'), 'giu')

export function cleanText(text: unknown, xungHo: string): unknown {
  if (typeof text !== 'string') return text
  return text.replace(REPLACE_RE, (m) => {
    const hit = REPLACEMENTS.find(([w]) => w === m.toLowerCase())
    const r = hit?.[1] ?? xungHo
    return m[0] !== m[0].toLowerCase() ? r[0].toUpperCase() + r.slice(1) : r
  })
}

// The model keeps adding ep_khan_cap without evidence, so code keeps it only if the text really urges speed.
const URGENCY = /\b(gap|ngay|lap tuc|phut|hom nay|co han|khan cap|het han|lien)\b/
export function deaccent(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase()
}
// link_gia only when the text really contains a link (http, www or a domain name).
const LINK = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|vn|net|org|top|xyz|info|site|online|link|cc|me|io|app|shop|club|vip)\b)/
export function keepEvidenced(scenarios: string[], text: string): string[] {
  const t = deaccent(text)
  return scenarios.filter((s) => (s !== 'ep_khan_cap' || URGENCY.test(t)) && (s !== 'link_gia' || LINK.test(t)))
}

export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message) }
}

export type Env = { keys: string[]; models: string[] }

type Fetch = typeof fetch
type Result = { out: Record<string, unknown>; ms: number; model: string }

// Order: each model with the main key, then the backup key on 429 (quota is per Google project).
// An overloaded or slow model (5xx, timeout, bad output) moves on to the next model: another key would not help.
export type Image = { mime_type: string; data: string }

async function callGemini(system: string, payload: unknown, env: Env, fetchImpl: Fetch, image?: Image): Promise<Result> {
  if (!env.keys.length || !env.models.length) throw new HttpError(500, 'Chưa cấu hình khóa AI.')
  const parts: unknown[] = [{ text: JSON.stringify(payload) }]
  if (image) parts.push({ inline_data: image })
  const body = JSON.stringify({
    system_instruction: { parts: [{ text: system }] },
    contents: [{ role: 'user', parts }],
    generationConfig: { responseMimeType: 'application/json', temperature: 0 },
  })
  const t0 = performance.now()
  // Reading a photo takes longer than reading a line of text.
  const slow = image ? 2 : 1
  const stop = new AbortController()

  // One model, main key first, backup key on 429. Resolves with a result or rejects with the HTTP status to report.
  const lane = async (model: string): Promise<Result> => {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`
    const timeout = MODEL_TIMEOUT_MS * slow
    let status = 503
    for (const [i, key] of env.keys.entries()) {
      const who = `${model} · khóa ${i === 0 ? 'chính' : 'dự phòng'}`
      const t1 = performance.now()
      let res: Response
      try {
        res = await fetchImpl(url, {
          method: 'POST', body, signal: AbortSignal.any([stop.signal, AbortSignal.timeout(timeout)]),
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        })
      } catch (e) {
        if (stop.signal.aborted) throw new LaneError(0)
        const timedOut = (e as Error).name === 'TimeoutError'
        console.warn(`Gemini ${who}: ${timedOut ? `quá ${timeout / 1000} giây` : 'lỗi mạng'} sau ${Math.round(performance.now() - t1)} ms`)
        throw new LaneError(504)
      }
      if (res.status === 429) {
        await res.body?.cancel()
        console.warn(`Gemini ${who}: HTTP 429`)
        status = 503
        continue
      }
      if (res.status >= 500) {
        await res.body?.cancel()
        console.warn(`Gemini ${who}: HTTP ${res.status}`)
        throw new LaneError(503)
      }
      if (!res.ok) {
        await res.body?.cancel()
        console.warn(`Gemini ${who}: HTTP ${res.status}`)
        throw new LaneError(502, true)
      }
      try {
        const data = await res.json()
        const out = JSON.parse(data.candidates[0].content.parts[0].text)
        if (out && typeof out === 'object' && !Array.isArray(out)) return { out, ms: Math.round(performance.now() - t0), model }
      } catch { /* treated like an unreliable model below */ }
      console.warn(`Gemini ${who}: trả lời không đúng dạng`)
      throw new LaneError(502)
    }
    throw new LaneError(status)
  }

  // Hedged calls: the next model starts as soon as the one before fails, or after a short wait if it is slow.
  // The first good answer wins and the others are cancelled, so one slow reply no longer costs the whole turn.
  return await new Promise<Result>((resolve, reject) => {
    const timers: ReturnType<typeof setTimeout>[] = []
    const failed: LaneError[] = []
    let started = 0
    let done = false
    const finish = () => { done = true; timers.forEach(clearTimeout); stop.abort() }
    const start = (m: number) => {
      if (done || m !== started || m >= env.models.length) return
      started++
      if (started < env.models.length) timers.push(setTimeout(() => start(started), HEDGE_MS * slow))
      lane(env.models[m]).then((r) => {
        if (done) return
        finish()
        resolve(r)
      }, (e: LaneError) => {
        if (done) return
        if (e.fatal) { finish(); reject(new HttpError(502, 'Trợ lý gặp lỗi, thử lại nhé.')); return }
        failed.push(e)
        if (started < env.models.length) start(started)
        else if (failed.length === env.models.length) {
          finish()
          const timedOut = failed.some((f) => f.status === 504)
          reject(new HttpError(timedOut ? 504 : 503, timedOut ? 'Mạng chậm, bấm thử lại nhé.' : 'Trợ lý đang bận, thử lại sau ít phút nhé.'))
        }
      })
    }
    start(0)
  })
}

class LaneError extends Error {
  constructor(public status: number, public fatal = false) { super(`lane ${status}`) }
}

// ---- request validation (the only untrusted boundary) ----
function str(v: unknown, field: string, max = MAX_TEXT): string {
  if (typeof v !== 'string' || !v.trim()) throw new HttpError(400, `Thiếu ${field}`)
  if (v.length > max) throw new HttpError(400, `${field} quá dài`)
  return v
}
function optLevel(v: unknown): Level | null {
  if (v == null) return null
  if (!LEVELS.includes(v as Level)) throw new HttpError(400, 'momo_flag_vao không hợp lệ')
  return v as Level
}
type GiaoDich = { momo_flag_vao: Level | null; nguon: string; noi_dung: string; so_tien: number | null; nguoi_nhan: string | null }
function giaoDich(v: unknown): GiaoDich {
  if (!v || typeof v !== 'object') throw new HttpError(400, 'Thiếu giao_dich')
  const g = v as Record<string, unknown>
  const nguon = str(g.nguon, 'nguon', 40)
  if (!['chuyen_tien', 'tu_gui_anh', 'tu_gui_link', 'tu_ke_giong_noi'].includes(nguon)) throw new HttpError(400, 'nguon không hợp lệ')
  if (g.so_tien != null && (typeof g.so_tien !== 'number' || !Number.isFinite(g.so_tien) || g.so_tien < 0)) throw new HttpError(400, 'so_tien không hợp lệ')
  return {
    momo_flag_vao: optLevel(g.momo_flag_vao), nguon, noi_dung: str(g.noi_dung, 'noi_dung'),
    so_tien: (g.so_tien as number | null) ?? null, nguoi_nhan: g.nguoi_nhan == null ? null : str(g.nguoi_nhan, 'nguoi_nhan', 120),
  }
}

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_IMAGE_B64 = 2_800_000
function image(v: unknown): Image | undefined {
  if (v == null) return undefined
  const a = v as Record<string, unknown>
  if (!IMAGE_TYPES.includes(a.mime_type as string)) throw new HttpError(400, 'Ảnh phải là JPG, PNG hoặc WebP')
  if (typeof a.data !== 'string' || !/^[A-Za-z0-9+/]+=*$/.test(a.data)) throw new HttpError(400, 'Ảnh không đọc được')
  if (a.data.length > MAX_IMAGE_B64) throw new HttpError(413, 'Ảnh quá lớn')
  return { mime_type: a.mime_type as string, data: a.data }
}

// The second, situation-specific question (13/12). `nghi_khi` says which answer is the suspicious one.
export type CauHoi2 = { cau_hoi: string; nghi_khi: 'Co' | 'Khong' }
const MAX_Q2 = 160
// From the model: anything malformed is dropped (the app then uses its fallback question).
function modelQ2(v: unknown, xungHo: string): CauHoi2 | null {
  if (!v || typeof v !== 'object') return null
  const o = v as Record<string, unknown>
  if (typeof o.cau_hoi !== 'string') return null
  let q = cleanText(o.cau_hoi.trim(), xungHo) as string
  if (q.length < 6 || q.length > MAX_Q2) return null
  if (!q.endsWith('?')) q += '?'
  return { cau_hoi: q, nghi_khi: o.nghi_khi === 'Khong' ? 'Khong' : 'Co' }
}
// From the app: a bad value is the caller's mistake, so it is refused.
function bodyQ2(v: unknown): CauHoi2 | null {
  if (v == null) return null
  if (typeof v !== 'object') throw new HttpError(400, 'cau_hoi_them không hợp lệ')
  const o = v as Record<string, unknown>
  if (o.nghi_khi !== 'Co' && o.nghi_khi !== 'Khong') throw new HttpError(400, 'nghi_khi không hợp lệ')
  return { cau_hoi: str(o.cau_hoi, 'cau_hoi_them', MAX_Q2), nghi_khi: o.nghi_khi }
}

// ---- the three tasks ----
export async function nhanDien(body: Record<string, unknown>, env: Env, f: Fetch) {
  const gd = giaoDich(body.giao_dich)
  const xungHo = str(body.xung_ho ?? 'Mẹ', 'xung_ho', 20)
  const img = image(body.anh)
  if (img && gd.nguon !== 'tu_gui_anh') throw new HttpError(400, 'Ảnh chỉ dùng với nguon tu_gui_anh')
  // Optional: Mẹ's learned habits and whether this transfer fits (written by the app's code).
  const thoiQuen = body.thoi_quen == null ? null : str(body.thoi_quen, 'thoi_quen', 600)
  const base = { ...gd, xung_ho: xungHo, ...(thoiQuen ? { thoi_quen: thoiQuen } : {}) }
  const payload = img
    ? { ...base, yeu_cau_them: 'Có ảnh đính kèm: đọc chữ trong ảnh và xét nội dung đó. Trả thêm trường chu_trong_anh: chép lại phần chữ chính đọc được trong ảnh, tối đa 500 ký tự.' }
    : base
  const { out, ms, model } = await callGemini(prompts.ai_1_nhan_dien_kich_ban.system_prompt, payload, env, f, img)
  const found = Array.isArray(out.scenarios) ? [...new Set(out.scenarios.filter((s): s is string => VALID.has(s as string)))] : []
  const chuTrongAnh = img && typeof out.chu_trong_anh === 'string' ? out.chu_trong_anh.slice(0, 500) : null
  const scenarios = keepEvidenced(found, `${gd.noi_dung} ${chuTrongAnh ?? ''}`)
  const mucDich = gd.nguon === 'chuyen_tien' ? purpose(out.muc_dich) : null
  const cauHoi2 = gd.nguon === 'chuyen_tien' ? modelQ2(out.cau_hoi_2, xungHo) : null
  return { level: levelAI1(scenarios, gd.momo_flag_vao), scenarios, muc_dich: mucDich, cau_hoi_2: cauHoi2, reason: cleanText(out.reason, xungHo), chu_trong_anh: chuTrongAnh, ms, model }
}

// AI-0 (13/12): labels each past transfer's purpose and sums up Mẹ's habits in plain words.
// The hours, days and amounts of each habit are worked out by the app's code from these labels.
const MAX_PAST = 60
export async function thoiQuen(body: Record<string, unknown>, env: Env, f: Fetch) {
  const xungHo = str(body.xung_ho ?? 'Mẹ', 'xung_ho', 20)
  const raw = body.giao_dich_cu
  if (!Array.isArray(raw) || !raw.length || raw.length > MAX_PAST) throw new HttpError(400, `giao_dich_cu cần 1 đến ${MAX_PAST} giao dịch`)
  const rows = raw.map((v, i) => {
    const g = (v ?? {}) as Record<string, unknown>
    if (!Number.isInteger(g.thu) || (g.thu as number) < 0 || (g.thu as number) > 6) throw new HttpError(400, `thu của giao dịch ${i + 1} không hợp lệ`)
    if (typeof g.gio !== 'string' || !/^([01]?\d|2[0-3]):[0-5]\d$/.test(g.gio)) throw new HttpError(400, `gio của giao dịch ${i + 1} không hợp lệ`)
    if (typeof g.so_tien !== 'number' || !Number.isFinite(g.so_tien) || g.so_tien < 0) throw new HttpError(400, `so_tien của giao dịch ${i + 1} không hợp lệ`)
    return { thu: g.thu, gio: g.gio, nguoi_nhan: str(g.nguoi_nhan, 'nguoi_nhan', 120), so_tien: g.so_tien, noi_dung: str(g.noi_dung, 'noi_dung', 140) }
  })
  const { out, ms, model } = await callGemini(prompts.ai_0_hoc_thoi_quen.system_prompt, { giao_dich_cu: rows, xung_ho: xungHo }, env, f)
  if (!Array.isArray(out.muc_dich) || out.muc_dich.length !== rows.length) throw new HttpError(502, 'Trợ lý trả lời không đúng dạng, thử lại nhé.')
  const tomTat = typeof out.tom_tat === 'string' ? cleanText(out.tom_tat.slice(0, 400), xungHo) : ''
  return { muc_dich: out.muc_dich.map(purpose), tom_tat: tomTat, ms, model }
}

export type QuestionSet = keyof typeof QUESTION_SETS
// Investment scams get their own questions; police/bank wording would be off-topic there.
export function chooseQuestionSet(scenarios: string[]): QuestionSet {
  return scenarios.includes('hua_loi_nhuan') && !scenarios.includes('doa_phap_ly') ? 'dau_tu' : 'mac_dinh'
}

export async function hoiLai(body: Record<string, unknown>, env: Env, f: Fetch) {
  const gd = giaoDich(body.giao_dich)
  const xungHo = str(body.xung_ho ?? 'Mẹ', 'xung_ho', 20)
  const set = body.bo_cau_hoi ?? 'mac_dinh'
  if (!(set as string in QUESTION_SETS)) throw new HttpError(400, 'bo_cau_hoi không hợp lệ')
  const all = QUESTION_SETS[set as QuestionSet]
  // chi_hoi: which questions were asked (indexes). The app asks only the key one since 30/11.
  const pick = body.chi_hoi ?? all.map((_, i) => i)
  if (!Array.isArray(pick) || !pick.length || new Set(pick).size !== pick.length || !pick.every((i) => Number.isInteger(i) && i >= 0 && i < all.length))
    throw new HttpError(400, 'chi_hoi không hợp lệ')
  const fixed = (pick as number[]).map((i) => all[i])
  // Since 13/12 the app also asks one question written for this situation, after the fixed one.
  const extra = bodyQ2(body.cau_hoi_them)
  const questions = extra ? [...fixed, extra.cau_hoi] : fixed
  const raw = body.cau_tra_loi_tho
  if (!Array.isArray(raw) || raw.length !== questions.length) throw new HttpError(400, `Cần đủ ${questions.length} câu trả lời`)
  const spoken = raw.map((a, i) => str(a, `câu trả lời ${i + 1}`, 300))
  const payload = {
    cau_cam_ket_ghi_am: COMMITMENT, giao_dich: gd, xung_ho: xungHo,
    lich_su_hoi_dap: questions.map((q, i) => ({ cau_hoi: q, cau_tra_loi_tho: spoken[i] })),
    yeu_cau: `Đã hỏi ${questions.length} câu (không hỏi thêm). Trả về kết quả cuối cùng, cau_tra_loi đúng ${questions.length} phần tử theo thứ tự lich_su_hoi_dap.`,
  }
  const { out, ms, model } = await callGemini(prompts.ai_2_hoi_thoai_muc_vang.system_prompt, payload, env, f)
  const answers = out.cau_tra_loi
  if (!Array.isArray(answers) || answers.length !== questions.length || !answers.every((a) => ANSWERS.has(a as string)))
    throw new HttpError(502, 'Trợ lý trả lời không đúng dạng, thử lại nhé.')
  const a = answers as string[]
  // Fixed questions: Có is the suspicious answer. The extra question says its own (nghi_khi).
  const nghi = a.map((x, i) => (extra && i === fixed.length ? x === extra.nghi_khi : x === 'Co'))
  const baseLevel = fixed.length === all.length ? levelAI2(a.slice(0, fixed.length)) : levelKeyQuestion(a.slice(0, fixed.length))
  // One suspicious answer is enough to hold the money (team rule 13/12).
  const level = extra && nghi[fixed.length] ? 'Do' : baseLevel
  return { level, cau_tra_loi: answers, nghi, so_cau_co: answers.filter((a) => a === 'Co').length, reason: cleanText(out.reason, xungHo), ms, model }
}

export async function tomTat(body: Record<string, unknown>, env: Env, f: Fetch) {
  const gd = giaoDich(body.giao_dich)
  const xungHo = str(body.xung_ho ?? 'Mẹ', 'xung_ho', 20)
  const scenarios = Array.isArray(body.scenarios) ? body.scenarios.filter((s): s is string => VALID.has(s as string)) : []
  const k2 = body.ket_qua_ai_2
  const ketQuaAi2 = k2 && typeof k2 === 'object' && Array.isArray((k2 as Record<string, unknown>).cau_tra_loi)
    ? { cau_tra_loi: ((k2 as Record<string, unknown>).cau_tra_loi as unknown[]).filter((a) => ANSWERS.has(a as string)).slice(0, QUESTIONS.length) }
    : null
  // Mức thật: 'Vang' khi Mẹ chỉ nhận tin lạ (AI-3 hỏi thăm, không kết luận lừa đảo); mặc định 'Do'.
  const level = body.level === 'Vang' ? 'Vang' : 'Do'
  const payload = { level, scenarios, so_tien: gd.so_tien, nguoi_nhan: gd.nguoi_nhan, ket_qua_ai_2: ketQuaAi2, nguon: gd.nguon, noi_dung: gd.noi_dung, xung_ho: xungHo }
  const { out, ms, model } = await callGemini(prompts.ai_3_tom_tat_nguoi_bao_ho.system_prompt, payload, env, f)
  const fields = ['chuyen_gi', 'dau_hieu', 'nen_noi', 'tom_tat_2_cau'] as const
  if (!fields.every((k) => typeof out[k] === 'string' && (out[k] as string).trim())) throw new HttpError(502, 'Trợ lý trả lời không đúng dạng, thử lại nhé.')
  return { ...Object.fromEntries(fields.map((k) => [k, cleanText(out[k], xungHo)])), ms, model }
}

// ---- HTTP ----
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (status: number, data: unknown) =>
  new Response(JSON.stringify(data), { status, headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8' } })

const TASKS = { nhan_dien: nhanDien, hoi_lai: hoiLai, tom_tat: tomTat, thoi_quen: thoiQuen }

// Best effort only: counts live per Edge isolate, not across the whole deployment.
const hits = new Map<string, number[]>()
const RATE_PER_MIN = 30
function rateLimited(ip: string, now: number): boolean {
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60_000)
  recent.push(now)
  hits.set(ip, recent)
  return recent.length > RATE_PER_MIN
}

export function envFrom(get: (k: string) => string | undefined): Env {
  const keys = [get('GEMINI_API_KEY'), get('GEMINI_API_KEY_BACKUP')].filter((k): k is string => !!k && !!k.trim())
  const primary = get('GEMINI_MODEL') || DEFAULT_MODEL
  const fallback = get('GEMINI_MODEL_FALLBACK') ?? DEFAULT_FALLBACK_MODEL
  return { keys, models: [...new Set([primary, fallback].filter((m) => m && m !== 'off'))] }
}

export async function handle(req: Request, env: Env, fetchImpl: Fetch = fetch): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS })
  if (req.method !== 'POST') return json(405, { error: 'Chỉ nhận POST' })
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown'
  if (rateLimited(ip, Date.now())) return json(429, { error: 'Bấm hơi nhanh, chờ một phút rồi thử lại nhé.' })
  if (Number(req.headers.get('content-length') ?? 0) > MAX_IMAGE_B64 + 20_000) return json(413, { error: 'Yêu cầu quá lớn' })
  try {
    let body: Record<string, unknown>
    try { body = await req.json() } catch { throw new HttpError(400, 'Không đọc được JSON') }
    const task = TASKS[body?.task as keyof typeof TASKS]
    if (!task) throw new HttpError(400, 'task phải là nhan_dien, hoi_lai, tom_tat hoặc thoi_quen')
    if (!env.keys.length) throw new HttpError(500, 'Chưa cấu hình khóa AI.')
    return json(200, await task(body, env, fetchImpl))
  } catch (e) {
    if (e instanceof HttpError) return json(e.status, { error: e.message })
    console.error(e)
    return json(500, { error: 'Có lỗi, thử lại nhé.' })
  }
}
