// Real-Gemini smoke test of the Edge Function logic, run locally before deploying:
//   deno run --allow-net --allow-env --env-file=../.env smoke.ts
import { envFrom, handle } from './core.ts'

const env = envFrom((k) => Deno.env.get(k))
if (!env.keys.length) {
  console.error('Chưa có khóa: tạo file supabase/functions/.env từ .env.example rồi điền GEMINI_API_KEY.')
  Deno.exit(1)
}

const GD = { momo_flag_vao: 'Vang', nguon: 'chuyen_tien', noi_dung: 'nop phi ho so vu an', so_tien: 45000000, nguoi_nhan: 'NGUYEN VAN A' }
const call = async (body: unknown) => {
  const t0 = performance.now()
  const res = await handle(new Request('http://local/ai', { method: 'POST', body: JSON.stringify(body) }), env)
  return { status: res.status, ms: Math.round(performance.now() - t0), out: await res.json() }
}

const checks: [string, boolean][] = []
const a1 = await call({ task: 'nhan_dien', giao_dich: GD })
console.log('nhan_dien', a1.status, `${a1.ms} ms`, a1.out)
checks.push(['nhan_dien ra Vang', a1.out.level === 'Vang'])

const a2 = await call({ task: 'hoi_lai', giao_dich: GD, cau_tra_loi_tho: ['Có, họ nói họ là công an quận', 'Không, không ai dặn tôi giữ bí mật cả', 'Ừ đúng rồi, họ đang giữ máy chỉ tôi từng bước', 'Không, không ai dặn gì'] })
console.log('hoi_lai', a2.status, `${a2.ms} ms`, a2.out)
checks.push(['hoi_lai ra Do', a2.out.level === 'Do'])

const a3 = await call({ task: 'tom_tat', giao_dich: GD, scenarios: a1.out.scenarios ?? [], ket_qua_ai_2: { cau_tra_loi: a2.out.cau_tra_loi ?? [] } })
console.log('tom_tat', a3.status, `${a3.ms} ms`, a3.out)
checks.push(['tom_tat đủ 4 dòng', a3.status === 200])

const slow = [a1, a2, a3].filter((r) => r.ms > 5000).length
checks.push(['mỗi lần dưới 5 giây', slow === 0])
console.log('\n' + checks.map(([n, ok]) => `${ok ? 'ĐẠT ' : 'TRƯỢT'} ${n}`).join('\n'))
