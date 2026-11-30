# Người Bảo Hộ · tính năng chống lừa đảo trong MoMo (concept)

Bài dự thi **Imagine the Future Workspace** (27/11 – 02/12/2026). Đội: Huy, Sơn, Quốc.

Bố mẹ lớn tuổi được bảo vệ, con là người bảo hộ. Khi bố mẹ sắp chuyển tiền theo kịch bản lừa đảo (giả danh công an, hứa lãi cao, dụ cài app…), app giữ tiền lại, phát lời dặn do chính bố mẹ ghi âm, Trợ lý AI hỏi lại 1 câu bằng giọng nói, và báo cho con kèm tóm tắt. Bố mẹ vẫn là người bấm quyết định.

- **Link chạy thật:** https://nguoi-bao-ho.vercel.app (mở là dùng, không cần đăng ký)
- **Mã nguồn:** https://github.com/cachtan86/nguoi-bao-ho-app (công khai)
- **Thử trên 2 máy:** trên trang chính bấm “Thử trên 2 máy thật”, hoặc mở `https://nguoi-bao-ho.vercel.app/?phong=12345`, chọn vai Mẹ hoặc Lan, rồi mở vai còn lại bằng mã QR.

> Concept để thảo luận sản phẩm, không dùng logo hay nhận diện thương hiệu của MoMo. Tên, số tiền, số tài khoản là ví dụ.

## Tính năng

| Máy Mẹ (người được bảo vệ) | Máy Lan (con, người bảo hộ) |
|---|---|
| Đồng ý lời mời, chọn người thứ hai khi Lan không nghe máy (hoặc bỏ qua), chọn quyền, tự ghi âm lời dặn (hoặc “Bỏ qua, ghi sau”, khi đó dùng giọng máy) | Mời Mẹ bật Người Bảo Hộ |
| Quét mã QR (camera hoặc mã mẫu), QR có sẵn số tiền hoặc tự nhập | Nhận cảnh báo ngắn “Cần gọi ngay” / “Cần để ý” + câu nên nói, “Xem chi tiết” để xem đủ |
| AI-1 đọc lời nhắn. Từ 2 dấu hiệu trở lên (cờ cảnh báo của MoMo tính là 1): giữ tiền lại ngay, không hỏi | Gọi Mẹ, hoặc nhắn chữ to lên màn hình Mẹ đang giữ tiền (đọc to luôn) khi kẻ lừa đang giữ máy Mẹ |
| 1 dấu hiệu: phát lời dặn, Trợ lý hỏi 1 câu quan trọng nhất, trả lời bằng nút hoặc giọng nói (AI-2). Có → giữ tiền; Không → “Vẫn chuyển” chỉ mở sau 10 phút hoặc khi đã nói chuyện với Lan | Chọn kết quả (lừa đảo / an toàn), phản ánh cho MoMo |
| Giữ tiền lại: “Tiền đang được giữ lại, chưa mất. Sau 30 phút, tiền tự trả về ví.” | Danh sách người Mẹ đã chặn: tên, số tài khoản, ngân hàng, chép để trình báo, nút Gọi 113 |
| Hỏi Trợ lý: gửi ảnh chụp, dán link/tin nhắn, hoặc nói | Tóm tắt AI-3: chuyện gì, dấu hiệu, nên nói gì |

Thêm: gọi thật (điền số điện thoại trong “Bảng thử” thì nút Gọi mở trình gọi của điện thoại; để trống thì cuộc gọi chỉ mô phỏng), số tiền đọc bằng chữ dưới con số, chọn người nhận tin bằng ảnh khuôn mặt, chibi chạy ở màn chờ, 3 nút demo 1 chạm (Giả danh công an, Đầu tư lãi cao, Chuyển cho người quen), cách xưng hô chọn được (mẹ, bố, bác…) áp dụng cho mọi câu chữ trên máy người được bảo vệ, loa đọc to tiếng Việt, chữ to, nút gọi có chữ “Nghe” / “Từ chối”, màn hình chờ cho chức năng thường (không có ở phần khẩn cấp), bố cục riêng cho điện thoại.

## Công nghệ

| Phần | Dùng gì |
|---|---|
| Giao diện | Vite 8, React 19, TypeScript 7, CSS tự viết |
| AI | Google Gemini qua REST: `gemini-3.5-flash-lite` (chính), `gemini-3.1-flash-lite` (dự phòng) |
| Máy chủ AI | Supabase Edge Function `ai` (Deno), khóa Gemini nằm ở Supabase Secrets |
| Nối 2 máy | Supabase Realtime (broadcast theo mã phòng), thư viện `@supabase/realtime-js`; 2 tab cùng trình duyệt dùng thêm BroadcastChannel |
| Giọng nói | Web Speech API (nhận giọng và đọc to, `vi-VN`), MediaRecorder (ghi lời dặn) |
| Mã QR | BarcodeDetector (quét bằng camera), đọc chuẩn VietQR/EMVCo; `qrcode-generator` (tạo QR mời máy thứ hai) |
| Hosting | Vercel (gói Hobby) |
| Công cụ vibe coding | Claude Code (viết code, test, deploy); Google AI Studio (thử prompt) |

## Tài sản có sẵn, thư viện mã nguồn mở, công cụ AI đã dùng

**Thư viện mã nguồn mở** (cài qua npm, không sửa mã của thư viện):

| Thư viện | Phiên bản | Giấy phép | Dùng để |
|---|---|---|---|
| react, react-dom | 19.3.1 | MIT | Giao diện |
| @supabase/realtime-js | 2.119.2 | MIT | Nối Máy Mẹ và Máy Lan |
| qrcode-generator | 2.0.4 | MIT | Tạo mã QR mời máy thứ hai |
| @fontsource/momo-trust-sans, momo-trust-display, momo-signature | 5.3.0 | OFL-1.1 (font mở) | Font chữ phong cách MoMo (nội dung, tiêu đề, chữ ký) |
| vite, @vitejs/plugin-react | 8.4.0, 6.3.0 | MIT | Chạy thử và build |
| typescript | 7.0.2 | Apache-2.0 | Kiểm tra kiểu |
| @types/react, @types/react-dom | 19.3.x | MIT | Kiểu cho React |
| jsr:@std/assert (Deno) | 1.x | MIT | Test hàm AI |

**Dịch vụ và API có sẵn:** Google Gemini API (`gemini-3.5-flash-lite`, `gemini-3.1-flash-lite`, gói miễn phí), Supabase (Edge Functions, Realtime, gói miễn phí), Vercel (hosting, gói Hobby), Web Speech API, MediaRecorder và BarcodeDetector có sẵn trong trình duyệt, chuẩn mã QR VietQR/EMVCo (đọc theo đặc tả công khai).

**Tài sản do nhóm tự làm trong cuộc thi:** toàn bộ mã nguồn trong `src/` và `supabase/`, 3 system prompt và 11 ca test (`prompts.json`, G1-03), thiết kế giao diện App v3, dữ liệu mẫu (tên, số tài khoản, số tiền đều là ví dụ).

**Hình ảnh:** linh vật Người Bảo Hộ (`public/mascot-*.webp`, `public/chibi-*.webp`, `favicon.png`) do nhóm tạo bằng công cụ AI tạo ảnh, rồi tách nền, cắt và nén lại cho app. Ảnh chân dung Mẹ, Lan và người nhận tin (`public/faces/*.webp`) là ảnh minh họa nhóm tạo bằng công cụ AI tạo ảnh, không phải người có thật; đã bỏ các ảnh có logo. Font Momo Trust là font mã nguồn mở (OFL-1.1) cài qua npm. Không dùng logo, linh vật hay hình minh họa gốc của MoMo.

**Công cụ AI đã dùng khi làm sản phẩm:**
- Claude Code (Anthropic): viết code, test, deploy, soạn tài liệu.
- Claude (claude.ai): dựng thiết kế giao diện App v3.
- Google AI Studio: thử và chỉnh system prompt.
- Google Gemini: là AI chạy bên trong sản phẩm (nhận diện kịch bản, hỏi lại, tóm tắt).
- Công cụ AI tạo ảnh: tạo linh vật Người Bảo Hộ.

## Chạy trên máy

Cần Node.js 20 trở lên.

```
npm install
npm run dev
```

Mở http://localhost:5173 bằng Chrome.

- **Không có file môi trường:** giao diện vẫn chạy đủ các màn, AI dùng quy tắc có sẵn, 2 tab cùng trình duyệt vẫn nối với nhau.
- **Nối AI và Realtime:** chép `.env.example` thành `.env.local`, điền URL và khóa **publishable** của project Supabase (2 giá trị này công khai, được phép nằm trong trình duyệt).

Build bản chạy thật: `npm run build` (ra thư mục `dist/`).

## Cấu trúc thư mục

```
src/
  App.tsx          trang xem cả 2 máy (máy tính) / tab Mẹ-Lan (điện thoại); ?phong= mở chế độ 2 máy
  RoomApp.tsx      chế độ 2 máy: chọn vai, QR mời máy kia
  room.ts          kênh Supabase Realtime + BroadcastChannel
  useDemo.ts       trạng thái và toàn bộ luồng (nguồn sự thật duy nhất, đồng bộ sang máy kia theo phần thay đổi)
  MePhone.tsx      các màn máy Mẹ          LanPhone.tsx   các màn máy Lan
  ai.ts            gọi Edge Function        scenarios.ts   dữ liệu mẫu, đọc QR
  Splash.tsx, QrScanner.tsx, useSpeech.ts, useRecorder.ts, speak.ts, image.ts, icons.tsx, styles.css
supabase/functions/
  ai/core.ts       logic hàm AI (tính mức, làm sạch từ, gọi Gemini)   ai/index.ts   điểm vào
  ai/core.test.ts  17 test (không cần khóa)                          ai/smoke.ts   thử với Gemini thật
  _shared/prompts.json   3 system prompt + 11 ca test (chép từ G1-03)
```

## Edge Function `ai`

Một địa chỉ, 3 việc (`POST /functions/v1/ai`):

| task | gửi lên | trả về |
|---|---|---|
| `nhan_dien` (AI-1) | `giao_dich`, tùy chọn `anh` (ảnh base64) | `level`, `scenarios`, `reason`, `chu_trong_anh` |
| `hoi_lai` (AI-2) | `giao_dich`, `bo_cau_hoi`, `chi_hoi` (câu nào đã hỏi; app gửi `[2]`), `cau_tra_loi_tho` (đúng số câu đã hỏi) | `level`, `cau_tra_loi`, `so_cau_co`, `reason` |
| `tom_tat` (AI-3) | `giao_dich`, `scenarios`, `ket_qua_ai_2` | `chuyen_gi`, `dau_hieu`, `nen_noi`, `tom_tat_2_cau` |

- Mức Xanh/Vàng/Đỏ, việc thay từ khó, và việc bỏ “ép khẩn cấp” khi lời nhắn không có chữ giục giã đều do **code** làm, không tin AI tự trả. Chỉ hỏi 1 câu thì: Có → Đỏ, Không → Vàng (chưa đủ để coi là an toàn).
- Gọi Gemini: model chính với khóa chính; hết lượt (429) thì khóa dự phòng (project khác). Model chính lỗi hoặc chưa trả lời sau 2,5 giây thì gọi song song model dự phòng, bên nào trả lời trước thì dùng. Mỗi model tối đa 9 giây (ảnh: gấp đôi). Trường `model` cho biết model nào đã trả lời.
- Chặn dồn dập 30 lần/phút mỗi IP, giới hạn kích thước ảnh.

Test (không cần khóa): `cd supabase/functions/ai` rồi `deno test core.test.ts`

Thử với Gemini thật: chép `supabase/functions/.env.example` thành `supabase/functions/.env`, điền khóa, rồi trong `supabase/functions/ai` chạy `deno run --allow-net --allow-env --env-file=../.env smoke.ts`

## Đưa lên mạng

Supabase (làm 1 lần cho mỗi project):

```
npx supabase login
npx supabase link --project-ref <mã project>
npx supabase secrets set --env-file supabase/functions/.env
npx supabase functions deploy ai --no-verify-jwt
```

`--no-verify-jwt`: khóa `sb_publishable_` không phải JWT; hàm tự chặn dồn dập theo IP.

Vercel:

```
npx vercel deploy --prod --build-env VITE_SUPABASE_URL=https://<mã project>.supabase.co --build-env VITE_SUPABASE_PUBLISHABLE_KEY=<khóa publishable>
```

## Bảo mật

- Khóa Gemini chỉ nằm ở Supabase Secrets, không có trong mã nguồn web, không có trong file nén này.
- `.env`, `.env.local`, `supabase/functions/.env` nằm trong `.gitignore` và `.vercelignore`; chỉ có các file `.env.example` (không chứa giá trị thật).
- Con không xem được số dư hay lịch sử của bố mẹ; chỉ nhận tin khi có dấu hiệu lừa. Ảnh chỉ gửi cho AI khi bố mẹ chọn. Dữ liệu gửi Gemini gói miễn phí có thể được Google dùng để cải thiện dịch vụ, app có ghi chú điều này.
