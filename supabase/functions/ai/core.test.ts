import { assertEquals, assertMatch } from 'jsr:@std/assert@1'
import { chooseQuestionSet, cleanText, envFrom, handle, keepEvidenced, levelAI1, levelAI2, type Env } from './core.ts'

const env: Env = { keys: ['KEY_MAIN', 'KEY_BACKUP'], models: ['test-model', 'test-fallback'] }

type Call = { url: string; key: string | null; body: any }

function fakeGemini(replies: Array<number | 'timeout' | 'garbage' | Record<string, unknown>>) {
  const calls: Call[] = []
  const f = (async (url: string, init: RequestInit) => {
    calls.push({ url, key: new Headers(init.headers).get('x-goog-api-key'), body: JSON.parse(init.body as string) })
    const r = replies.shift()
    if (r === 'timeout') throw new DOMException('timed out', 'TimeoutError')
    if (r === 'garbage') return Response.json({ candidates: [{ content: { parts: [{ text: 'not json' }] } }] })
    if (typeof r === 'number') return new Response('{"error":{}}', { status: r })
    return Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(r) }] } }] })
  }) as typeof fetch
  return { f, calls }
}

let ipN = 0
const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request('http://x/ai', { method: 'POST', body: JSON.stringify(body), headers: { 'x-forwarded-for': `10.0.0.${++ipN}`, ...headers } })

const GD = { momo_flag_vao: 'Vang', nguon: 'chuyen_tien', noi_dung: 'nop phi ho so vu an', so_tien: 45000000 }

Deno.test('level rules', () => {
  assertEquals(levelAI1([], null), 'Xanh')
  assertEquals(levelAI1(['doa_phap_ly'], null), 'Vang')
  assertEquals(levelAI1(['doa_phap_ly', 'doa_phap_ly'], null), 'Vang')
  assertEquals(levelAI1(['doa_phap_ly', 'bogus'], null), 'Vang')
  assertEquals(levelAI1(['ep_khan_cap', 'giu_bi_mat'], null), 'Do')
  assertEquals(levelAI1([], 'Vang'), 'Vang')
  assertEquals(levelAI1(['x'], 'Do'), 'Do')
  assertEquals(levelAI2(['Co', 'Khong', 'Co', 'Khong']), 'Do')
  assertEquals(levelAI2(['Khong', 'Khong', 'Khong', 'Co']), 'Do')
  assertEquals(levelAI2(['Khong', 'Khong', 'Co', 'Khong']), 'Vang')
  assertEquals(levelAI2(['Khong', 'KhongRo', 'Khong', 'Khong']), 'Xanh')
})

Deno.test('ep_khan_cap needs urgency words in the text (test-case texts from G1-03)', () => {
  const both = ['doa_phap_ly', 'ep_khan_cap']
  assertEquals(keepEvidenced(both, 'nop phi ho so vu an'), ['doa_phap_ly'])
  assertEquals(keepEvidenced(both, 'the bi khoa doc ma OTP de mo lai ngay'), both)
  assertEquals(keepEvidenced(both, 'chuyen gap vien phi cho chau dang cap cuu'), both)
  assertEquals(keepEvidenced(both, 'dong 2 trieu phi dong phuc truoc, so luong co han'), both)
  assertEquals(keepEvidenced(both, 'Chuyển gấp trong 10 phút'), both)
  assertEquals(keepEvidenced(['hua_loi_nhuan'], 'lai 15 phan tram thang'), ['hua_loi_nhuan'])
})

Deno.test('cleanText swaps hard words and keeps capitals', () => {
  assertEquals(cleanText('Mạo danh công an để chiếm đoạt tài sản của cô chú', 'Mẹ'), 'Giả làm công an để lấy mất tiền của Mẹ')
  assertEquals(cleanText('bị thao túng', 'Bố'), 'bị lừa')
  assertEquals(cleanText('Mế ơi, chiêu lừng đảo lấy tiền của Mế', 'Mẹ'), 'Mẹ ơi, chiêu lừa đảo lấy tiền của Mẹ')
  assertEquals(cleanText(42, 'Mẹ'), 42)
})

Deno.test('nhan_dien: level from code, unknown scenarios dropped, words cleaned, key in header', async () => {
  const g = fakeGemini([{ level: 'Do', scenarios: ['doa_phap_ly', 'ep_khan_cap', 'bogus'], reason: 'Mạo danh công an.' }])
  const res = await handle(post({ task: 'nhan_dien', giao_dich: GD }), env, g.f)
  assertEquals(res.status, 200)
  const out = await res.json()
  assertEquals(out.level, 'Vang')
  assertEquals(out.scenarios, ['doa_phap_ly'])
  assertEquals(out.reason, 'Giả làm công an.')
  assertEquals(g.calls[0].key, 'KEY_MAIN')
  assertEquals(g.calls[0].url.includes('KEY'), false)
  assertMatch(g.calls[0].url, /models\/test-model:generateContent$/)
  assertMatch(g.calls[0].body.system_instruction.parts[0].text, /^Bạn là bộ phân loại/)
  assertEquals(res.headers.get('access-control-allow-origin'), '*')
})

const OK = { scenarios: [], reason: 'ok' }
const route = (g: { calls: Call[] }) => g.calls.map((c) => `${c.url.match(/models\/(.+):/)![1]}/${c.key}`)

Deno.test('429 on main key: backup key, same model', async () => {
  const g = fakeGemini([429, OK])
  const res = await handle(post({ task: 'nhan_dien', giao_dich: { ...GD, momo_flag_vao: null } }), env, g.f)
  const out = await res.json()
  assertEquals([res.status, out.level, out.model], [200, 'Xanh', 'test-model'])
  assertEquals(route(g), ['test-model/KEY_MAIN', 'test-model/KEY_BACKUP'])
})

Deno.test('overloaded (503), slow, or garbled primary model: switch to fallback model', async () => {
  for (const first of [503, 'timeout', 'garbage'] as const) {
    const g = fakeGemini([first, OK])
    const res = await handle(post({ task: 'nhan_dien', giao_dich: GD }), env, g.f)
    const out = await res.json()
    assertEquals([res.status, out.model], [200, 'test-fallback'], String(first))
    assertEquals(route(g), ['test-model/KEY_MAIN', 'test-fallback/KEY_MAIN'], String(first))
  }
})

Deno.test('slow primary model: fallback starts after 2.5 s, first answer wins, slow call cancelled', async () => {
  let cancelled = false
  const f = ((url: string, init: RequestInit) => {
    if (url.includes('test-fallback')) return Promise.resolve(Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(OK) }] } }] }))
    return new Promise<Response>((_, reject) => init.signal!.addEventListener('abort', () => { cancelled = true; reject(new DOMException('aborted', 'AbortError')) }))
  }) as typeof fetch
  const t0 = performance.now()
  const res = await handle(post({ task: 'nhan_dien', giao_dich: GD }), env, f)
  const ms = performance.now() - t0
  assertEquals([res.status, (await res.json()).model, cancelled], [200, 'test-fallback', true])
  assertEquals(ms > 2400 && ms < 4000, true, `${ms} ms`)
})

Deno.test('everything out of quota gives a friendly 503; timeouts give 504', async () => {
  const g = fakeGemini([429, 429, 429, 429])
  const res = await handle(post({ task: 'nhan_dien', giao_dich: GD }), env, g.f)
  assertEquals(res.status, 503)
  assertMatch((await res.json()).error, /Trợ lý đang bận/)
  assertEquals(g.calls.length, 4)
  const t = await handle(post({ task: 'nhan_dien', giao_dich: GD }), env, fakeGemini(['timeout', 'timeout']).f)
  assertEquals(t.status, 504)
})

Deno.test('envFrom: default models, fallback can be turned off', () => {
  assertEquals(envFrom((k) => ({ GEMINI_API_KEY: 'a' } as Record<string, string>)[k]).models, ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'])
  assertEquals(envFrom((k) => ({ GEMINI_API_KEY: 'a', GEMINI_MODEL_FALLBACK: 'off' } as Record<string, string>)[k]).models, ['gemini-3.5-flash-lite'])
  assertEquals(envFrom((k) => ({ GEMINI_API_KEY: ' ', GEMINI_API_KEY_BACKUP: 'b' } as Record<string, string>)[k]).keys, ['b'])
})

Deno.test('hoi_lai: 4 answers, level from the answer array', async () => {
  const g = fakeGemini([{ cau_tra_loi: ['Khong', 'Khong', 'Khong', 'Co'], so_cau_co: 0, reason: 'Mẹ ơi, có người dặn Mẹ.' }])
  const res = await handle(post({ task: 'hoi_lai', giao_dich: GD, cau_tra_loi_tho: ['Không', 'Không', 'Không', 'Có, họ dặn bấm Không'] }), env, g.f)
  const out = await res.json()
  assertEquals(out.level, 'Do')
  assertEquals(out.so_cau_co, 1)
  assertEquals(g.calls[0].body.contents[0].parts[0].text.includes('Có ai dặn Mẹ phải trả lời thế nào ở đây không?'), true)
})

Deno.test('hoi_lai rejects wrong answer count and malformed model output', async () => {
  const bad = await handle(post({ task: 'hoi_lai', giao_dich: GD, cau_tra_loi_tho: ['Có', 'Không', 'Có'] }), env, fakeGemini([]).f)
  assertEquals(bad.status, 400)
  const g = fakeGemini([{ cau_tra_loi: ['Co', 'Khong'], reason: 'x' }])
  const res = await handle(post({ task: 'hoi_lai', giao_dich: GD, cau_tra_loi_tho: ['a', 'b', 'c', 'd'] }), env, g.f)
  assertEquals(res.status, 502)
})

Deno.test('hoi_lai with only the key question (chi_hoi): yes is Đỏ, no stays Vàng', async () => {
  const yes = fakeGemini([{ cau_tra_loi: ['Co'], reason: 'ok' }])
  const r1 = await handle(post({ task: 'hoi_lai', giao_dich: GD, chi_hoi: [2], cau_tra_loi_tho: ['Có, họ đang giữ máy'] }), env, yes.f)
  assertEquals((await r1.json()).level, 'Do')
  const sent = yes.calls[0].body.contents[0].parts[0].text
  assertEquals(sent.includes('Họ có đang giữ máy, chỉ Mẹ từng bước không?'), true)
  assertEquals(sent.includes('Có ai xưng là công an hay ngân hàng không?'), false)
  const no = fakeGemini([{ cau_tra_loi: ['Khong'], reason: 'ok' }])
  const r2 = await handle(post({ task: 'hoi_lai', giao_dich: GD, chi_hoi: [2], cau_tra_loi_tho: ['Không'] }), env, no.f)
  assertEquals((await r2.json()).level, 'Vang')
  for (const chi_hoi of [[], [4], [1, 1], ['a']]) {
    const bad = await handle(post({ task: 'hoi_lai', giao_dich: GD, chi_hoi, cau_tra_loi_tho: ['Không'] }), env, fakeGemini([]).f)
    assertEquals(bad.status, 400)
  }
})

Deno.test('tom_tat returns the 4 fields, cleaned', async () => {
  const g = fakeGemini([{ chuyen_gi: 'Mẹ định chuyển 45 triệu.', dau_hieu: 'Kẻ mạo danh công an.', nen_noi: 'Mẹ ơi, cúp máy đi.', tom_tat_2_cau: 'A. B.' }])
  const res = await handle(post({ task: 'tom_tat', giao_dich: GD, scenarios: ['doa_phap_ly', 'bad'], ket_qua_ai_2: { cau_tra_loi: ['Co', 'Khong', 'Co', 'Khong'] } }), env, g.f)
  const out = await res.json()
  assertEquals(res.status, 200)
  assertEquals(out.dau_hieu, 'Kẻ giả làm công an.')
  assertEquals(g.calls[0].body.contents[0].parts[0].text.includes('"bad"'), false)
})

Deno.test('HTTP edges: preflight, method, bad task, bad input, no keys, too large', async () => {
  assertEquals((await handle(new Request('http://x/ai', { method: 'OPTIONS' }), env)).status, 204)
  assertEquals((await handle(new Request('http://x/ai', { method: 'GET' }), env)).status, 405)
  assertEquals((await handle(post({ task: 'xoa_het' }), env)).status, 400)
  assertEquals((await handle(post({ task: 'nhan_dien', giao_dich: { ...GD, so_tien: 'nhieu' } }), env)).status, 400)
  assertEquals((await handle(post({ task: 'nhan_dien', giao_dich: { ...GD, nguon: 'hack' } }), env)).status, 400)
  assertEquals((await handle(post({ task: 'nhan_dien', giao_dich: GD }), { keys: [], models: ['m'] })).status, 500)
  assertEquals((await handle(post({ task: 'nhan_dien', giao_dich: GD }, { 'content-length': '5000000' }), env)).status, 413)
})

Deno.test('investment scams get the investment question set', async () => {
  assertEquals(chooseQuestionSet(['hua_loi_nhuan']), 'dau_tu')
  assertEquals(chooseQuestionSet(['hua_loi_nhuan', 'doa_phap_ly']), 'mac_dinh')
  assertEquals(chooseQuestionSet([]), 'mac_dinh')
  const g = fakeGemini([{ cau_tra_loi: ['Co', 'Khong', 'Khong', 'Khong'], so_cau_co: 1, reason: 'ok' }])
  const res = await handle(post({ task: 'hoi_lai', giao_dich: GD, bo_cau_hoi: 'dau_tu', cau_tra_loi_tho: ['a', 'b', 'c', 'd'] }), env, g.f)
  assertEquals((await res.json()).level, 'Vang')
  const sent = g.calls[0].body.contents[0].parts[0].text
  assertEquals(sent.includes('Có ai hứa Mẹ lãi cao'), true)
  assertEquals(sent.includes('công an hay ngân hàng'), false)
  assertEquals((await handle(post({ task: 'hoi_lai', giao_dich: GD, bo_cau_hoi: 'xyz', cau_tra_loi_tho: ['a', 'b', 'c', 'd'] }), env)).status, 400)
})

Deno.test('nhan_dien with a photo: image goes to Gemini, text read from it counts as evidence', async () => {
  const img = { mime_type: 'image/jpeg', data: 'QUJD' }
  const gdImg = { momo_flag_vao: null, nguon: 'tu_gui_anh', noi_dung: 'Ảnh Mẹ gửi', so_tien: null }
  const g = fakeGemini([{ scenarios: ['hua_loi_nhuan', 'ep_khan_cap'], reason: 'ok', chu_trong_anh: 'Lãi 30%/tháng, nộp gấp trong hôm nay' }])
  const res = await handle(post({ task: 'nhan_dien', giao_dich: gdImg, anh: img }), env, g.f)
  const out = await res.json()
  assertEquals([res.status, out.level, out.scenarios], [200, 'Do', ['hua_loi_nhuan', 'ep_khan_cap']])
  assertEquals(out.chu_trong_anh, 'Lãi 30%/tháng, nộp gấp trong hôm nay')
  assertEquals(g.calls[0].body.contents[0].parts[1], { inline_data: img })
  const bad = async (anh: unknown, gd: unknown = gdImg) => (await handle(post({ task: 'nhan_dien', giao_dich: gd, anh }), env, fakeGemini([]).f)).status
  assertEquals(await bad({ mime_type: 'image/gif', data: 'QUJD' }), 400)
  assertEquals(await bad({ mime_type: 'image/png', data: 'not base64!' }), 400)
  assertEquals(await bad(img, GD), 400)
})

Deno.test('rate limit per IP', async () => {
  const g = fakeGemini(Array.from({ length: 40 }, () => ({ scenarios: [], reason: 'ok' })))
  const statuses: number[] = []
  for (let i = 0; i < 31; i++) {
    const r = await handle(post({ task: 'nhan_dien', giao_dich: GD }, { 'x-forwarded-for': '9.9.9.9' }), env, g.f)
    statuses.push(r.status)
  }
  assertEquals(statuses.slice(0, 30).every((s) => s === 200), true)
  assertEquals(statuses[30], 429)
})

Deno.test('new scenarios (30/11): link_gia needs a real link; gia_nguoi_than counts toward the level', () => {
  assertEquals(keepEvidenced(['link_gia', 'ep_khan_cap'], 'Thanh toan ngay tai http://evn-thanhtoan.top'), ['link_gia', 'ep_khan_cap'])
  assertEquals(keepEvidenced(['link_gia'], 'Me thanh toan tien dien qua app'), [])
  assertEquals(keepEvidenced(['link_gia'], 'vao evn-thanhtoan.top de dong tien'), ['link_gia'])
  assertEquals(levelAI1(['gia_nguoi_than'], null), 'Vang')
  assertEquals(levelAI1(['gia_nguoi_than', 'giu_bi_mat'], null), 'Do')
  assertEquals(levelAI1(['link_gia', 'bogus'], null), 'Vang')
})

Deno.test('nhan_dien (13/12): muc_dich kept only when valid, thoi_quen passed to the model and length-checked', async () => {
  const g = fakeGemini([{ level: 'Xanh', scenarios: [], muc_dich: 'hieu_hy', reason: 'Mừng cưới cháu, đúng nếp quen.' }, { level: 'Xanh', scenarios: [], muc_dich: 'bogus', reason: 'Ổn.' }])
  const tq = 'Thói quen: đi chợ mỗi sáng. Lần này: 19:30 thứ Bảy.'
  const res = await handle(post({ task: 'nhan_dien', giao_dich: { ...GD, momo_flag_vao: null, noi_dung: 'mung cuoi chau Mai' }, thoi_quen: tq }), env, g.f)
  const data = await res.json()
  assertEquals(data.muc_dich, 'hieu_hy')
  assertEquals(data.level, 'Xanh')
  assertMatch(JSON.stringify(g.calls[0].body), /đi chợ mỗi sáng/)
  const res2 = await handle(post({ task: 'nhan_dien', giao_dich: { ...GD, momo_flag_vao: null } }), env, g.f)
  assertEquals((await res2.json()).muc_dich, null)
  const long = await handle(post({ task: 'nhan_dien', giao_dich: GD, thoi_quen: 'x'.repeat(601) }), env, fakeGemini([]).f)
  assertEquals(long.status, 400)
})

Deno.test('thoi_quen (13/12): one purpose per past transfer, bad labels become null, input checked', async () => {
  const rows = [
    { thu: 2, gio: '6:40', nguoi_nhan: 'TRAN THI HANH', so_tien: 150000, noi_dung: 'tiền rau' },
    { thu: 5, gio: '8:20', nguoi_nhan: 'NHA THUOC MINH CHAU', so_tien: 240000, noi_dung: 'tiền thuốc huyết áp' },
  ]
  const g = fakeGemini([{ muc_dich: ['cho', 'nonsense'], tom_tat: 'Mế hay đi chợ mỗi sáng và mua thuốc thứ Sáu.' }])
  const res = await handle(post({ task: 'thoi_quen', giao_dich_cu: rows, xung_ho: 'Mẹ' }), env, g.f)
  const data = await res.json()
  assertEquals(res.status, 200)
  assertEquals(data.muc_dich, ['cho', null])
  assertEquals(data.tom_tat, 'Mẹ hay đi chợ mỗi sáng và mua thuốc thứ Sáu.')
  const short = await handle(post({ task: 'thoi_quen', giao_dich_cu: rows }), env, fakeGemini([{ muc_dich: ['cho'], tom_tat: '' }]).f)
  assertEquals(short.status, 502)
  const badTime = await handle(post({ task: 'thoi_quen', giao_dich_cu: [{ ...rows[0], gio: '25:00' }] }), env, fakeGemini([]).f)
  assertEquals(badTime.status, 400)
  const tooMany = await handle(post({ task: 'thoi_quen', giao_dich_cu: Array(61).fill(rows[0]) }), env, fakeGemini([]).f)
  assertEquals(tooMany.status, 400)
})

Deno.test('nhan_dien cau_hoi_2: kept for transfers, cleaned, dropped when malformed', async () => {
  const q = { cau_hoi: 'Mế có nhớ là đã đóng tiền điện tháng trước rồi không', nghi_khi: 'Co' }
  const g = fakeGemini([{ level: 'Vang', scenarios: [], muc_dich: 'hoa_don', cau_hoi_2: q, reason: 'ok' }])
  const out = await (await handle(post({ task: 'nhan_dien', giao_dich: GD }), env, g.f)).json()
  assertEquals(out.cau_hoi_2, { cau_hoi: 'Mẹ có nhớ là đã đóng tiền điện tháng trước rồi không?', nghi_khi: 'Co' })
  const odd = fakeGemini([{ level: 'Vang', scenarios: [], cau_hoi_2: { cau_hoi: 'Mẹ đã gọi lại số cũ chưa?', nghi_khi: 'maybe' }, reason: 'ok' }])
  assertEquals((await (await handle(post({ task: 'nhan_dien', giao_dich: GD }), env, odd.f)).json()).cau_hoi_2.nghi_khi, 'Co')
  for (const bad of [null, 'text', { cau_hoi: 'x' }, { cau_hoi: 'a'.repeat(200) }]) {
    const b = fakeGemini([{ level: 'Vang', scenarios: [], cau_hoi_2: bad, reason: 'ok' }])
    assertEquals((await (await handle(post({ task: 'nhan_dien', giao_dich: GD }), env, b.f)).json()).cau_hoi_2, null)
  }
  const link = fakeGemini([{ level: 'Vang', scenarios: [], cau_hoi_2: q, reason: 'ok' }])
  const lo = await (await handle(post({ task: 'nhan_dien', giao_dich: { ...GD, nguon: 'tu_gui_link', momo_flag_vao: null } }), env, link.f)).json()
  assertEquals(lo.cau_hoi_2, null)
})

Deno.test('hoi_lai with the key question and cau_hoi_them: one suspicious answer is Đỏ', async () => {
  const them = { cau_hoi: 'Mẹ đã gọi lại số cũ của cháu để hỏi chưa?', nghi_khi: 'Khong' }
  const ask = (replies: string[], spoken: string[], extra: unknown = them) =>
    handle(post({ task: 'hoi_lai', giao_dich: GD, chi_hoi: [2], cau_hoi_them: extra, cau_tra_loi_tho: spoken }), env, fakeGemini([{ cau_tra_loi: replies, reason: 'ok' }]).f)
  const sus = await (await ask(['Khong', 'Khong'], ['Không', 'Chưa gọi'])).json()
  assertEquals([sus.level, sus.nghi], ['Do', [false, true]])
  const calm = await (await ask(['Khong', 'Co'], ['Không', 'Gọi rồi'])).json()
  assertEquals([calm.level, calm.nghi], ['Vang', [false, false]])
  assertEquals((await (await ask(['Co', 'Co'], ['Có', 'Gọi rồi'])).json()).level, 'Do')
  const g = fakeGemini([{ cau_tra_loi: ['Khong', 'Co'], reason: 'ok' }])
  await handle(post({ task: 'hoi_lai', giao_dich: GD, chi_hoi: [2], cau_hoi_them: them, cau_tra_loi_tho: ['Không', 'Rồi'] }), env, g.f)
  assertEquals(g.calls[0].body.contents[0].parts[0].text.includes(them.cau_hoi), true)
  assertEquals((await ask(['Khong'], ['Không'])).status, 400)
  for (const bad of [{ cau_hoi: 'Hỏi gì?', nghi_khi: 'x' }, { cau_hoi: 'a'.repeat(200), nghi_khi: 'Co' }, 'text']) {
    assertEquals((await ask(['Khong', 'Khong'], ['Không', 'Không'], bad)).status, 400)
  }
})
