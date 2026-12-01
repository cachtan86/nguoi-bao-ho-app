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
| Chuyển tiền 2 bước: màn Chuyển tiền (người nhận, số tiền, lời nhắn, nhãn MoMo) → bấm Tiếp tục → màn Người Bảo Hộ báo kết quả AI-1. Từ 2 dấu hiệu trở lên (cờ cảnh báo của MoMo tính là 1): giữ tiền lại ngay, không hỏi | Gọi Mẹ, hoặc nhắn chữ to lên màn hình Mẹ đang giữ tiền (đọc to luôn) khi kẻ lừa đang giữ máy Mẹ |
| 1 dấu hiệu: phát lời dặn, Trợ lý hỏi 1 câu quan trọng nhất, trả lời bằng nút hoặc giọng nói (AI-2). Có → giữ tiền; Không → “Vẫn chuyển” chỉ mở sau 10 phút hoặc khi đã nói chuyện với Lan | Chọn kết quả (lừa đảo / an toàn), phản ánh cho MoMo |
| Giữ tiền lại: “Tiền đang được giữ lại, chưa mất. Sau 30 phút, tiền tự trả về ví.” | Danh sách người Mẹ đã chặn: tên, số tài khoản, ngân hàng, chép để trình báo, nút Gọi 113 |
| Hỏi Trợ lý: gửi ảnh chụp, dán link/tin nhắn, hoặc nói | Tóm tắt AI-3: chuyện gì, dấu hiệu, nên nói gì |

Thêm: **thông báo đẩy (Web Push)** ở chế độ 2 máy — bật thông báo một lần, rồi dù đã tắt app: máy Lan nhận “Mẹ cần bạn ngay” (nằm yên tới khi bấm, rung mạnh trên Android), máy Mẹ nhận lời nhắn, lời mời và cuộc gọi của Lan, máy Lan nhận lời mời của Mẹ; bấm thông báo là mở đúng màn hình. Cài được lên màn hình chính như app (iPhone: Chia sẻ → “Thêm vào MH chính”, cần iOS 16.4 trở lên để nhận thông báo). Lời mời gửi qua Zalo/tin nhắn bằng bảng chia sẻ của điện thoại. Gọi thật (số lấy từ lúc đăng nhập thì nút Gọi mở trình gọi của điện thoại; bỏ qua đăng nhập thì cuộc gọi chỉ mô phỏng), số tiền đọc bằng chữ dưới con số, chọn người nhận tin bằng ảnh khuôn mặt, chibi chạy ở màn chờ, 3 nút demo 1 chạm (Giả danh công an, Đầu tư lãi cao, Chuyển cho người quen), cách xưng hô chọn được (mẹ, bố, bác…) áp dụng cho mọi câu chữ trên máy người được bảo vệ, loa đọc to tiếng Việt, chữ to, nút gọi có chữ “Nghe” / “Từ chối”, màn hình chờ cho chức năng thường (không có ở phần khẩn cấp), bố cục riêng cho điện thoại.

### Cập nhật 30/11 theo file góp ý "Việc cần cải thiện trước khi nộp"

- **7 kịch bản AI-1:** thêm *Link thanh toán giả* và *Giả người thân* (con/cháu đổi số, mượn tiền); *Dụ cài app* chỉ còn cài ứng dụng lạ và đòi OTP. Code chỉ giữ *Link thanh toán giả* khi nội dung có link thật.
- **Hai mức báo cho Lan:** "Cần gọi ngay" chỉ khi có giao dịch đang bị giữ hoặc đã chuyển; Mẹ chỉ nhận tin lạ thì "Cần để ý". Lời khuyên cho Lan theo đúng tình huống, kèm câu gợi ý của AI-3 (AI-3 biết mức thật, ở mức Vàng chỉ hỏi thăm).
- **Kẻ giả người thân:** máy Mẹ ghi "Gọi Lan bằng số cũ đã lưu, đừng gọi số trong tin"; máy Lan ghi "Có người đang giả làm bạn để nhắn Mẹ".
- **Không màn nào kẹt:** màn chờ Lan có "Không chờ nữa" (quá 2 phút tự về màn giữ tiền); màn Trợ lý có "Về trang chính"; màn hỏi lại có "Hủy chuyển"; màn Trợ lý đang xem có "Thôi, về trang chính".
- **Máy Lan có lịch sử cảnh báo** kèm kết quả cuối (ví dụ "Lan báo an toàn · Mẹ đã chuyển 4,9 triệu").
- **Bảng thử:** thêm nút 1 chạm "Trợ lý hỏi lại" (đi qua AI-2); nút kịch bản QR mở thẳng màn chuyển tiền; "Dùng ảnh mẫu" gửi ảnh thật (`public/samples/tin-nhan-mau.jpg`).
- **Bảo mật bản demo:** mã phòng 12 ký tự ngẫu nhiên. (Ngày 30/11 số điện thoại chỉ nằm trên máy đã nhập; từ 01/12 nhóm chốt gửi số đã đăng nhập qua phòng, xem mục Cập nhật 01/12.)
- **Bảng chấm 30 ca trên AI thật** (10 ca bình thường dễ báo nhầm + 20 ca lừa): bắt đúng 20/20, báo nhầm 0/10, đúng mức 27/30 (G2-08, `eval_30_ca.mjs`).

### Cập nhật 01/12

- **Hai cách bảo vệ, Mẹ chọn ngay khi nhận lời mời** (đổi lại được trong "Quy tắc Mẹ đặt", bấm thẻ "Đang bảo vệ Mẹ" ở màn chính):
  - *Lan cùng quyết*: như trước, có dấu hiệu thì giữ tiền lại và báo Lan "Cần gọi ngay".
  - *Mẹ tự quyết*: không báo Lan, không chờ Lan. Từ 2 dấu hiệu, máy Mẹ hiện cảnh báo mạnh, phát lời Mẹ tự dặn; "Hủy chuyển" là nút chính, "Vẫn chuyển" mở sau 30 giây dừng lại; Mẹ tự bấm "Gọi Lan" nếu muốn. 1 dấu hiệu vẫn hỏi 1 câu. Máy Lan chỉ ghi "Mẹ chọn tự quyết"; lịch sử cảnh báo chỉ hiện khi Mẹ bật "Cho Lan xem lịch sử".
- **Chuyển tiền linh hoạt như khi bị gọi điện lừa**: ngoài quét mã QR, Mẹ **nhập số tài khoản** (chọn ngân hàng, gõ số tài khoản, số tiền, lời nhắn; app hiện tên chủ tài khoản từ danh sách tài khoản mẫu) hoặc **dán tin nhắn** Zalo/SMS có số tài khoản: app tự tách số tài khoản, ngân hàng, số tiền ("45 triệu", "45.000.000đ", "500k"), tên chủ tài khoản và nội dung bằng code trên máy (không đổi prompt AI), rồi để Mẹ xem lại. AI-1 vẫn đọc cả đoạn tin đã dán.
- **Dấu hiệu mới (nhóm duyệt 01/12)**: người nhận lần đầu + số tiền từ 5 triệu trở lên (hoặc vượt hạn mức Mẹ đặt) tính là 1 dấu hiệu. Nhờ vậy, kẻ lừa dặn ghi lời nhắn "sạch" thì Trợ lý vẫn hỏi Mẹ 1 câu.
- **Gọn câu chữ (theo góp ý chiều 01/12)**: bỏ các câu giải thích ở luồng “Mẹ tự quyết” (máy Mẹ không nhắc chuyện Lan, máy Lan chỉ ghi “Mẹ tự quyết / Bạn không nhận cảnh báo”); bỏ dòng riêng “người nhận lần đầu, số tiền lớn”, thẻ Trợ lý ghi “Cần hỏi lại” khi chỉ có dấu hiệu này. Ở “Lan cùng quyết”, màn giữ tiền có thêm “Vẫn chuyển” (mở sau 10 phút hoặc khi Mẹ đã nói chuyện với Lan): Lan đã được báo nhưng Mẹ vẫn tự quyết.
- **Mời hai chiều (01/12 tối, theo đặc tả của nhóm)**: Mẹ mời con (A1 "Chưa có người bảo hộ" → A2 chọn Lan/Tuấn → máy người được chọn A3 "Mẹ Hoa muốn bạn làm người bảo hộ") hoặc con mời Mẹ (B1 "Bạn muốn bảo hộ ai?" chọn Mẹ Hoa/Bố Minh/Bà ngoại → B2 "Mời Mẹ"). Gửi xong, chibi chạy ngang nút và nút thành "Đã gửi, đang chờ …". Thanh hồng chào đúng tên người bảo hộ; chữ "Lan" trên máy Mẹ đổi theo người được mời, cách xưng hô đổi theo người được chọn. Khung chung: thanh hồng bo 24px, chibi bay 104px, thẻ trắng viền #F6DBE9, nút chính có bóng hồng, thẻ trượt lên khi vào màn, hiệu ứng nhấn. Ở chế độ 2 máy, lời mời gửi thông báo đẩy theo cả hai chiều: con mời thì máy Mẹ nhận “Lan muốn bảo vệ Mẹ”, Mẹ mời thì máy con nhận “Mẹ mời bạn làm người bảo hộ” (hàm `push`, loại `invite` cho cả 2 vai).
- **Chống kẻ lừa chiếm quyền máy Mẹ qua link lạ (01/12 tối)**: (1) sau khi cài đặt, giảm bảo vệ (chuyển sang Mẹ tự quyết, tắt giữ lại chờ Lan, nâng/bỏ hạn mức, tắt quyền tạm khóa) chờ 24 giờ và Lan được báo ngay ("Bỏ qua 24 giờ" trong Bảng thử để demo); (2) "Vẫn chuyển" từ 10 triệu phải qua khuôn mặt (mô phỏng, không mở camera); (3) dấu hiệu máy bị điều khiển từ xa (công tắc mô phỏng trong Bảng thử) đủ để giữ tiền và báo Lan kể cả khi Mẹ tự quyết, và khuôn mặt không qua được; (4) quyền "Cho Lan tạm khóa ví": Lan tạm khóa chuyển tiền từ màn cảnh báo, Mẹ mở lại bằng khuôn mặt. Nút demo mới: "Bị chiếm máy qua link lạ" (7 nút).
- **2 nút demo mới**: "Mẹ tự quyết" và "Bị gọi điện, tự nhập STK" (app tự gõ từng số như Mẹ đang làm theo lời kẻ lừa). Tổng cộng 6 nút demo 1 chạm.
- **Đăng nhập bằng số điện thoại** trên cả 2 máy: nhập số (10 số, đầu 03/05/07/08/09) rồi nhập mã xác thực 6 số. Bản demo **không gửi SMS**: mã hiện trên màn trong ô "Tin nhắn mô phỏng", có nút "Điền mã giúp tôi". Có nút "Bỏ qua, dùng thử không cần số" (khi đó cuộc gọi chỉ mô phỏng). Nút demo 1 chạm tự bỏ qua đăng nhập.
- **Số đã đăng nhập được gửi qua phòng sang máy kia** (nhóm chốt 01/12, thay quy tắc 30/11): máy Mẹ thấy "Lời mời từ số …" và nút Gọi Lan gọi đúng số Lan; máy Lan thấy số của Mẹ và nút Gọi Mẹ gọi đúng số Mẹ. Số của máy nào lưu trong bộ nhớ trình duyệt của máy đó (`localStorage`, khóa `nbh.login.me` / `nbh.login.lan`) để tải lại trang không phải đăng nhập lại; "Bảng thử" có nút Đăng xuất. Bất kỳ ai có link phòng (mã 12 ký tự) đều thấy được 2 số này, nên chỉ dùng phòng cho nhóm thử.
- Bản thật cần: gửi OTP qua SMS thật từ máy chủ, đăng nhập bằng tài khoản MoMo thay cho mã phòng, không để số điện thoại đi qua kênh mà người ngoài đọc được.
- **Mẹ tự nhập lời nhắn** ở màn Chuyển tiền (sẵn lời trong mã QR, sửa được, tối đa 140 ký tự). Mẹ ngừng gõ khoảng 0,7 giây thì Trợ lý (AI-1) đọc lại lời nhắn mới; trong lúc đó nút Chuyển tạm khóa.
- Màn chính máy Mẹ và các màn đầu của máy Lan có chibi bay trên phần đầu hồng; ô Người Bảo Hộ dùng khiên cắt từ chibi.
- Chibi lấp chỗ trống ở các màn còn rộng (Báo thêm cho, Mẹ cho phép, Quy tắc Mẹ đặt, Hỏi Trợ lý, Dán link, Đã ghi nhận, Lan khuyên Mẹ, máy Lan chờ Mẹ đồng ý, Kết quả cuộc gọi). Chibi tự ẩn khi khoảng trống dưới 110px (máy nhỏ, đang mở bàn phím) nên không đẩy nút xuống.
- Máy Lan: "MoMo Gia Đình" thành nhãn nhỏ, "Chào buổi sáng" xuống dòng riêng. Bỏ dấu chấm giữa "·" ở mọi câu chữ, viết lại bằng dấu phẩy hoặc câu liền.

## Công nghệ

| Phần | Dùng gì |
|---|---|
| Giao diện | Vite 8, React 19, TypeScript 7, CSS tự viết |
| AI | Google Gemini qua REST: `gemini-3.5-flash-lite` (chính), `gemini-3.1-flash-lite` (dự phòng) |
| Máy chủ AI | Supabase Edge Function `ai` (Deno), khóa Gemini nằm ở Supabase Secrets |
| Nối 2 máy | Supabase Realtime (broadcast theo mã phòng), thư viện `@supabase/realtime-js`; 2 tab cùng trình duyệt dùng thêm BroadcastChannel |
| Giọng nói | Web Speech API (nhận giọng và đọc to, `vi-VN`), MediaRecorder (ghi lời dặn) |
| Mã QR | BarcodeDetector (quét bằng camera), đọc chuẩn VietQR/EMVCo; `qrcode-generator` (tạo QR mời máy thứ hai) |
| Thông báo khi tắt app | Web Push (service worker `public/sw.js`, khóa VAPID), Supabase Edge Function `push` + bảng `push_subs`; cài lên màn hình chính bằng `public/manifest.webmanifest` |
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
| jsr:@std/assert (Deno) | 1.x | MIT | Test hàm AI và hàm push |
| jsr:@negrel/webpush (Deno) | 0.5.0 | MIT | Mã hóa và ký thông báo đẩy (RFC 8291, VAPID) trong hàm `push` |

**Dịch vụ và API có sẵn:** Google Gemini API (`gemini-3.5-flash-lite`, `gemini-3.1-flash-lite`, gói miễn phí), Supabase (Edge Functions, Realtime, gói miễn phí), Vercel (hosting, gói Hobby), Web Speech API, MediaRecorder và BarcodeDetector có sẵn trong trình duyệt, chuẩn mã QR VietQR/EMVCo (đọc theo đặc tả công khai).

**Tài sản do nhóm tự làm trong cuộc thi:** toàn bộ mã nguồn trong `src/` và `supabase/`, 3 system prompt và 11 ca test (`prompts.json`, G1-03), thiết kế giao diện App v3, dữ liệu mẫu (tên, số tài khoản, số tiền đều là ví dụ).

**Hình ảnh:** linh vật Người Bảo Hộ (`public/mascot-*.webp`, `public/chibi-*.webp`, `favicon.png`, cái khiên `public/shield.webp` cắt từ ảnh chibi) do nhóm tạo bằng công cụ AI tạo ảnh, rồi tách nền, cắt và nén lại cho app. Ảnh chân dung Mẹ, Lan và người nhận tin (`public/faces/*.webp`) là ảnh minh họa nhóm tạo bằng công cụ AI tạo ảnh, không phải người có thật; đã bỏ các ảnh có logo. Font Momo Trust là font mã nguồn mở (OFL-1.1) cài qua npm. Không dùng logo, linh vật hay hình minh họa gốc của MoMo.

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
  ai/core.test.ts  18 test (không cần khóa)                          ai/smoke.ts   thử với Gemini thật
  _shared/prompts.json   3 system prompt + 11 ca test (chép từ G1-03)
  push/core.ts     kiểm tra đầu vào, mẫu câu thông báo cố định        push/index.ts  lưu đăng ký, gửi thông báo
  push/core.test.ts  5 test (không cần mạng, không cần khóa)
supabase/migrations/   bảng push_subs (RLS bật, chỉ hàm push đọc/ghi)
public/sw.js, public/manifest.webmanifest, public/icons/   thông báo đẩy, cài lên màn hình chính
src/push.ts      bật thông báo, gửi thông báo cho máy kia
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
- Chặn dồn dập 30 lần/phút mỗi IP, giới hạn kích thước ảnh. Gemini dùng gói miễn phí (không phát sinh tiền); hết lượt thì app dùng quy tắc có sẵn.

Test (không cần khóa): `cd supabase/functions/ai` rồi `deno test core.test.ts`

Thử với Gemini thật: chép `supabase/functions/.env.example` thành `supabase/functions/.env`, điền khóa, rồi trong `supabase/functions/ai` chạy `deno run --allow-net --allow-env --env-file=../.env smoke.ts`

## Edge Function `push`

Một địa chỉ (`POST /functions/v1/push`): `sub` (lưu đăng ký của máy này theo mã phòng và vai), `unsub`, `send` (gửi cho mọi máy của vai kia trong phòng).

- Chỉ gửi **mẫu câu cố định** theo loại (`alert`, `mild` cho Lan; `nudge`, `invite` cho Mẹ; `call` cho cả hai), không nhận chữ tự do, nên không ai dùng hàm để nhắn bậy vào máy người khác. Máy Mẹ dùng đúng cách xưng hô đã chọn.
- Chỉ gửi tới dịch vụ đẩy thật (Google, Apple, Mozilla, Microsoft) qua https. Đăng ký hết hạn (404/410) thì tự xóa.
- Bảng `push_subs` bật RLS, không có policy: trình duyệt không đọc/ghi được, chỉ hàm `push` (khóa service role do Supabase cấp) dùng được. Chặn dồn dập 30 lần/phút mỗi IP.

Test (không cần mạng): `cd supabase/functions/push` rồi `deno test --no-lock --allow-env --allow-read core.test.ts`

## Đưa lên mạng

Supabase (làm 1 lần cho mỗi project):

```
npx supabase login
npx supabase link --project-ref <mã project>
npx supabase secrets set --env-file supabase/functions/.env
npx supabase functions deploy ai --no-verify-jwt
npx supabase db query --remote -f supabase/migrations/20261130090000_push_subs.sql
npx web-push generate-vapid-keys          # đặt VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT vào Secrets
npx supabase functions deploy push --no-verify-jwt
```

Khóa VAPID công khai nằm trong `src/push.ts` (được phép công khai); khóa riêng chỉ ở Supabase Secrets.

`--no-verify-jwt`: khóa `sb_publishable_` không phải JWT; hàm tự chặn dồn dập theo IP.

Vercel:

```
npx vercel deploy --prod --build-env VITE_SUPABASE_URL=https://<mã project>.supabase.co --build-env VITE_SUPABASE_PUBLISHABLE_KEY=<khóa publishable>
```

## Bảo mật

- Khóa Gemini và khóa VAPID riêng chỉ nằm ở Supabase Secrets, không có trong mã nguồn web, không có trong file nén này.
- Thông báo đẩy (bản demo): mã phòng (12 chữ và số ngẫu nhiên từ 30/11) là thứ duy nhất nối 2 máy. Ai biết mã phòng có thể đăng ký nhận hoặc gửi các **mẫu câu cố định** cho phòng đó; thông báo không chứa tên, số tiền hay số tài khoản. Bản thật gắn với tài khoản MoMo đã đăng nhập.
- `.env`, `.env.local`, `supabase/functions/.env` nằm trong `.gitignore` và `.vercelignore`; chỉ có các file `.env.example` (không chứa giá trị thật).
- Con không xem được số dư hay lịch sử của bố mẹ; chỉ nhận tin khi có dấu hiệu lừa. Ảnh chỉ gửi cho AI khi bố mẹ chọn. Dữ liệu gửi Gemini gói miễn phí có thể được Google dùng để cải thiện dịch vụ, app có ghi chú điều này.
