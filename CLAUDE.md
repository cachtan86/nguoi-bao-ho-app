# Người Bảo Hộ — ghi chú cho Claude Code

App chống lừa đảo cho bố mẹ lớn tuổi, con là người bảo hộ. Ban đầu là bài dự thi Imagine the Future Workspace (MoMo); từ 13/12 nhóm phát triển tiếp thành sản phẩm riêng. Đội: Sơn, Huy.
Chi tiết tính năng, công nghệ và cách deploy nằm trong `README.md`. Đọc file đó trước, đừng đoán lại.

## Sau cuộc thi (13/12)

- Bài thi không qua vòng loại. Từ 13/12 nhóm phát triển tiếp thành sản phẩm của nhóm (đăng LinkedIn), nên khóa "không sửa sau khi nộp" đã bỏ. Commit, push, deploy vẫn chỉ làm khi nhóm bảo.
- Workflow `.github/workflows/giu-supabase-chay.yml` gọi hàm `push` mỗi ngày để Supabase gói miễn phí không tự tạm dừng. Muốn tắt hay xóa thì hỏi nhóm.

## Lệnh

- Chạy thử: `npm run dev` → http://localhost:5173 (Chrome)
- Build: `npm run build` (gồm `tsc -b`, phải hết lỗi kiểu)
- Test hàm AI (không cần khóa): `cd supabase/functions/ai` rồi `deno test core.test.ts`. Hiện có 22 test, tất cả phải đạt.
- Test hàm push (không cần mạng): `cd supabase/functions/push` rồi `deno test --no-lock --allow-env --allow-read core.test.ts`. Hiện có 5 test.
- Thử 2 máy trên 1 máy tính: mở 2 tab `http://localhost:5173/?phong=12345`, một tab vai Mẹ, một tab vai Lan (nối qua BroadcastChannel).

## Kiến trúc cần giữ

- `src/useDemo.ts` là nguồn sự thật duy nhất cho trạng thái và luồng. Màn hình (`MePhone.tsx`, `LanPhone.tsx`) chỉ đọc và gọi hàm, không tự giữ trạng thái luồng riêng.
- Mức Xanh/Vàng/Đỏ, việc thay từ khó và việc bỏ "ép khẩn cấp" do **code** trong `supabase/functions/ai/core.ts` quyết định. Không tin mức do Gemini tự trả về.
- Quy tắc đã chốt:
  - Từ 2 dấu hiệu trở lên (cờ cảnh báo của MoMo tính là 1): giữ tiền lại ngay, không hỏi.
  - 1 dấu hiệu: từ 13/12 (Huy góp ý, nhóm duyệt) hỏi 2 câu. Câu 1 cố định (câu chính của bộ câu hỏi, `KEY_Q`); câu 2 theo tình huống do AI-1 viết (`cau_hoi_2`, kèm `nghi_khi` là câu trả lời đáng ngờ), AI lỗi thì lấy `bo_cau_hoi_2_du_phong` trong `prompts.json`. Chỉ cần 1 câu đáng ngờ → Đỏ; cả 2 bình thường → Vàng (chưa đủ để coi là an toàn).
  - Từ 13/12 (nhóm duyệt): dấu hiệu = số lớp sáng trong 7 lớp A–Z (`layersOf` trong `src/layers.ts`, gọi qua `layersFor` trong `useDemo.ts`; `holdNow = AI-1 Đỏ || số lớp >= 2 || remote`). A nội dung (kịch bản AI-1), B người nhận (cờ MoMo, hoặc lần đầu từ 1 triệu; lần đầu + từ 5 triệu vẫn chỉ 1 dấu hiệu, tắt được bằng “Báo Lan lần đầu”), C số tiền (người quen, từ 5 triệu hoặc vượt hạn mức), D bối cảnh (`remote`), X lệch giờ quen, Y quá 3 lần ngoài thói quen/ngày, Z mục đích lạ. X, Y, Z tính từ thói quen học được (`src/habits.ts`): ngoài thói quen được tối đa 3 lần/ngày, mỗi lần dưới 1 triệu. Người nhận quen (`known` hoặc có trong 30 ngày) không tính B. Mỗi nút demo có giờ cố định (`at`), đổi giờ là đổi kết quả.
  - Lớp và thói quen là phần lõi (Huy, 13/12): không hiện danh sách lớp hay thẻ thói quen trên máy Mẹ, máy Lan; chỉ Bảng thử được hiện. Lịch sử trên máy Lan gom thành một dòng, bấm mới mở.
  - Học thói quen thật (13/12 tối): `habitSrc` 'that' dùng lịch sử chuyển tiền lưu trên máy Mẹ (`loadLog`/`saveLog` trong `habits.ts`, `habitThat`), 'mau' dùng 30 ngày mẫu (`habitMau`); nút demo 1 chạm luôn đặt 'mau'. Chưa đủ 7 ngày và 10 lần chuyển (`LEARN_DAYS`, `LEARN_MIN`) thì X, Y im, Z chỉ bắt chữ phí/phạt/đầu tư. Lần chuyển sau cảnh báo ghi `warned`, không học thành thói quen. Ở phòng 2 máy chỉ máy Mẹ (`useDemo(role)`) ghi lịch sử và giữ `habitThat` của mình.
  - AI-0 (`task: thoi_quen`) chỉ gắn mục đích cho giao dịch cũ và viết tóm tắt; khung giờ, ngày, mức tiền do code tính. AI-1 trả `muc_dich` nhưng chữ phí/phạt/đầu tư (từ khóa) luôn thắng.
  - Ở mức Vàng, và từ 01/12 cả ở màn giữ tiền (Đỏ, "Lan cùng quyết"), "Vẫn chuyển" mở sau 10 phút hoặc khi Mẹ đã nói chuyện với Lan: Lan đã được báo nhưng Mẹ vẫn là người quyết.
  - Báo Lan: "Cần gọi ngay" chỉ khi có giao dịch đang bị giữ/đã chuyển; Mẹ chỉ nhận tin lạ (Hỏi Trợ lý) thì "Cần để ý".
  - Hai cách bảo vệ (01/12), Mẹ chọn ngay sau khi đồng ý lời mời, đổi lại được trong Quy tắc: "Lan cùng quyết" (`mode: 'cung'`, luồng giữ tiền + báo Lan như trên) và "Mẹ tự quyết" (`mode: 'tu'`): từ 2 dấu hiệu bấm "Tiếp tục" ở màn chuyển tiền là sang thẳng cảnh báo mạnh trên máy Mẹ (màn `warn`, tự phát lời Mẹ dặn, không qua màn Người Bảo Hộ), không giữ chờ Lan, không báo Lan, "Vẫn chuyển" mở sau 30 giây; Lan chỉ xem lịch sử nếu Mẹ bật "Cho Lan xem lịch sử". Nút demo 1 chạm chạy "Lan cùng quyết", trừ nút "Mẹ tự quyết".
  - AI-1 có 7 kịch bản (thêm `link_gia`, `gia_nguoi_than` ngày 30/11). Đổi danh sách thì sửa cả `prompts.json`, `core.ts`, `SCENARIO_LABEL` và chạy lại `eval_30_ca.mjs`.
  - Chống chiếm máy (01/12 tối, nhóm duyệt): sau khi cài đặt, giảm bảo vệ đi qua `lowerProt` (chờ 24 giờ, Lan thấy ngay; `pendingProt`), tăng bảo vệ có hiệu lực ngay. "Vẫn chuyển" từ `FACE_MIN` (10 triệu) qua màn `face` (mô phỏng). `remote` (máy bị điều khiển từ xa) làm `holdNow` đúng và ép giữ tiền + báo Lan kể cả ở "Mẹ tự quyết"; khuôn mặt luôn trượt khi `remote`. `locked` (Lan tạm khóa, cần quyền `lanLock`) chặn mọi lệnh chuyển; Mẹ mở bằng khuôn mặt.
  - Mời hai chiều (01/12 tối): `inviteBy` ('me' | 'lan'), `guardian` (tên người bảo hộ, mặc định Lan), `ward` (người Lan chọn bảo hộ). Màn Mẹ `idle` = A1, `pick` = A2; màn Lan `start` = B1, `send` = B2, `invited` = A3, `waiting` = B2 đã gửi hoặc "đã nhận bảo hộ". `x()` trên máy Mẹ đổi cả "Lan" thành `guardian`: chữ có "Lan" trên máy Mẹ phải đi qua `x()`.
  - Muốn đổi các quy tắc này thì hỏi nhóm trước.
- `supabase/functions/_shared/prompts.json` chép từ G1-03. Sửa prompt thì chạy lại test và `smoke.ts`.

## Bảo mật (bắt buộc)

- Khóa Gemini và khóa VAPID riêng chỉ nằm ở Supabase Secrets: không đưa vào `src/`, không đặt vào biến `VITE_*`, không in ra log. (Khóa VAPID công khai thì được phép nằm trong `src/push.ts`.)
- Trình duyệt chỉ được dùng URL Supabase và khóa **publishable**.
- Số điện thoại: từ 01/12 số đã đăng nhập được gửi qua phòng sang máy kia (nhóm chốt). Tiến trình đăng nhập (`meLogin`, `lanLogin`, mã OTP mô phỏng) không bao giờ gửi đi. Bản demo không gửi SMS thật.
- Không đọc, in hay chép nội dung `.env`, `.env.local`, `supabase/functions/.env`. Không commit các file này. Chỉ sửa `.env.example`.
- Trước khi đóng gói zip: chạy `/security-review` và quét bundle `dist/` xem có khóa không.

## Câu chữ trên máy Mẹ (người lớn tuổi)

- Mọi câu trên máy Mẹ, kể cả câu hỏi và lời AI, dùng đúng cách xưng hô đã chọn (mẹ, bố, bác…). Không viết cứng chữ "Mẹ".
- Dùng chữ đời thường: "Đang giữ tiền lại" (không dùng "giữ lệnh"), "Ví của Mẹ" (không dùng "Ví Phụ"), "Cần gọi ngay / Cần để ý" (không dùng "báo gấp / báo nhẹ").
- Không làm người dùng hoảng: "Tiền của Mẹ đang được giữ lại, chưa mất." Chỉ nói "vừa chuyển" khi tiền đã đi thật.
- Nút gọi luôn có chữ dưới biểu tượng ("Nghe", "Từ chối"…).

## Thương hiệu và dữ liệu

- Không dùng logo, linh vật hay hình minh họa gốc của MoMo; hình minh họa tự vẽ.
- Từ 13/12 dùng bộ nhận diện riêng “Vàng Giữ Nhà” (không dùng tên, logo, màu hồng hay linh vật của ví điện tử hay ngân hàng nào): font Be Vietnam Pro (OFL-1.1, qua Fontsource); vàng #F5B700 với chữ trên nền vàng #231C14 (`--on-brand`, không dùng chữ trắng trên vàng), chữ vàng đậm #8A5A00 (`--brand-deep`) khi cần chữ màu thương hiệu, nền #FFFBF2, chữ #231C14 / #5E5448. Linh vật là chú chó vàng mặc áo khoác có huy hiệu khiên.
- Tên, số tài khoản, số tiền trong `scenarios.ts` đều là ví dụ. Không dùng dữ liệu thật của ai.

## Sau mỗi lần sửa code

1. `npm run build`, 22 test hàm AI và 5 test hàm push đều đạt.
2. Thử lại 8 nút demo 1 chạm (Giả danh công an, Đầu tư lãi cao, Trợ lý hỏi lại, Chuyển cho người quen, Mẹ tự quyết, Bị gọi điện, tự nhập STK, Bị chiếm máy qua link lạ, Lệch giờ quen) và luồng 2 máy. Dùng skill `webapp-testing`, chụp ở khung điện thoại (khoảng 390×844).
3. Cập nhật `README.md` nếu đổi thư viện, phiên bản hoặc tính năng.
4. Nhắc nhóm đóng gói lại zip ở `FintechAI_ImagineWorkspace/03_GiaiDoan3_Launch/G3-04_SourceCode_README/` (bỏ `node_modules`, `.env*` trừ `.env.example`, `.vercel`, `supabase/.temp`, `.claude`).

## Việc cần hỏi trước khi làm

- Deploy (`npx vercel deploy --prod`, `npx supabase functions deploy`, `secrets set`): luôn hỏi trước. Vercel deploy từ một bản chép không có `.git`.
- Thêm thư viện mới, đổi model Gemini, đổi quy tắc chấm mức.
