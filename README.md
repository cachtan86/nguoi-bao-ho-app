# Người Bảo Hộ · app chống lừa đảo cho bố mẹ lớn tuổi

Đội: Sơn, Huy. Bắt đầu là bài dự thi **Imagine the Future Workspace** (27/11 – 02/12/2026); từ 13/12 nhóm phát triển tiếp thành sản phẩm riêng.

Bố mẹ lớn tuổi được bảo vệ, con là người bảo hộ. Khi bố mẹ sắp chuyển tiền theo kịch bản lừa đảo (giả danh công an, hứa lãi cao, dụ cài app…), app giữ tiền lại, phát lời dặn do chính bố mẹ ghi âm, Trợ lý AI hỏi lại 1 câu bằng giọng nói, và báo cho con kèm tóm tắt. Bố mẹ vẫn là người bấm quyết định.

- **Link chạy thật:** https://nguoi-bao-ho.vercel.app (mở là dùng, không cần đăng ký)
- **Mã nguồn:** https://github.com/cachtan86/nguoi-bao-ho-app (công khai)
- **Thử trên 2 máy:** trên trang chính bấm “Thử trên 2 máy thật”, hoặc mở `https://nguoi-bao-ho.vercel.app/?phong=12345`, chọn vai Mẹ hoặc Lan, rồi mở vai còn lại bằng mã QR.

> Bản thử để thảo luận sản phẩm. Tên, số tiền, số tài khoản là ví dụ.

## Tính năng

| Máy Mẹ (người được bảo vệ) | Máy Lan (con, người bảo hộ) |
|---|---|
| Đồng ý lời mời, chọn người thứ hai khi Lan không nghe máy (hoặc bỏ qua), chọn quyền, tự ghi âm lời dặn (hoặc “Bỏ qua, ghi sau”, khi đó dùng giọng máy) | Mời Mẹ bật Người Bảo Hộ |
| Quét mã QR (camera hoặc mã mẫu), QR có sẵn số tiền hoặc tự nhập | Nhận cảnh báo ngắn “Cần gọi ngay” / “Cần để ý” + câu nên nói, “Xem chi tiết” để xem đủ |
| Chuyển tiền 2 bước: màn Chuyển tiền (người nhận, số tiền, lời nhắn, nhãn MoMo) → bấm Tiếp tục → màn Người Bảo Hộ báo kết quả AI-1. Từ 2 dấu hiệu trở lên (cờ cảnh báo của MoMo tính là 1): giữ tiền lại ngay, không hỏi | Gọi Mẹ, hoặc nhắn chữ to lên màn hình Mẹ đang giữ tiền (đọc to luôn) khi kẻ lừa đang giữ máy Mẹ |
| 1 dấu hiệu: phát lời dặn, Trợ lý hỏi 2 câu: câu chính cố định và 1 câu theo đúng tình huống (từ 13/12), trả lời bằng nút hoặc giọng nói (AI-2). 1 câu đáng ngờ → giữ tiền; cả 2 bình thường → “Vẫn chuyển” chỉ mở sau 10 phút hoặc khi đã nói chuyện với Lan | Chọn kết quả (lừa đảo / an toàn), phản ánh cho MoMo |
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

### Cập nhật 13/12 (sau cuộc thi, nhóm phát triển tiếp)

- **AI nhận diện theo 7 lớp cảnh báo** (`src/layers.ts`). Mỗi lớp sáng là 1 dấu hiệu; quy tắc giữ nguyên: 0 lớp thì cho chuyển, 1 lớp thì hỏi Mẹ 1 câu, từ 2 lớp thì giữ tiền lại (máy bị điều khiển từ xa thì giữ ngay).
  | Lớp | Tên | Sáng khi |
  |---|---|---|
  | A | Nội dung | AI-1 thấy chiêu lừa trong lời nhắn (7 kịch bản cũ). 2 kịch bản trở lên vẫn là Đỏ như trước |
  | B | Người nhận | Tài khoản đã bị cảnh báo rủi ro, hoặc lần đầu chuyển cho người này từ 1 triệu trở lên (lần đầu + từ 5 triệu vẫn tính 1 dấu hiệu, như quy tắc 01/12) |
  | C | Số tiền | Chuyển cho người quen nhưng từ 5 triệu trở lên hoặc vượt hạn mức Mẹ đặt |
  | D | Bối cảnh | Máy có dấu hiệu bị điều khiển từ xa |
  | X | Lệch giờ quen | Chuyển từ 1 triệu vào giờ Mẹ chưa từng chuyển tiền (so với 30 ngày qua, lệch quá 30 phút) |
  | Y | Tần suất | Đã có 3 lần chuyển ngoài thói quen trong ngày |
  | Z | Mục đích | Lời nhắn nói về phí, phạt, hồ sơ, đầu tư (luôn tính), hoặc mục đích khác hẳn mọi lần chuyển cho người này |
- **Trợ lý học thói quen của Mẹ** (`src/habits.ts`): người lớn tuổi chuyển tiền theo lịch quen (đi chợ buổi sáng, mua thuốc thứ Ba và thứ Sáu, gửi cháu tối Chủ nhật). AI-0 mới (`task: thoi_quen`) đọc 30 ngày giao dịch mẫu, gắn mục đích cho từng giao dịch và viết lại thói quen bằng lời thường; **code** tính ngày, khung giờ và mức tiền của từng thói quen (3 lần trở lên trong 30 ngày). Chưa nối được AI thì dùng từ khóa. Thói quen chỉ dùng bên trong, không hiện trên máy Mẹ.
- **Học thói quen thật trên máy Mẹ** (13/12 tối): trước đây thói quen chỉ tính từ 30 ngày giao dịch mẫu. Giờ mỗi lần tiền thật sự đi trên máy Mẹ (không tính nút demo 1 chạm) được ghi vào lịch sử ngay trên máy đó (`localStorage`, giữ 60 ngày, tối đa 400 lần), và thói quen học lại từ 30 ngày gần nhất.
  - **Giai đoạn đang học:** chưa đủ 7 ngày khác nhau và 10 lần chuyển thì lớp X và Y chưa lên tiếng (đoán giờ quen từ vài lần chuyển chỉ báo nhầm). Lớp Z vẫn bắt chữ phí, phạt, đầu tư; lớp B vẫn biết người nhận nào Mẹ đã chuyển trước đây.
  - **Đủ dữ liệu:** code tính khung giờ, ngày, mức tiền như cũ; AI-0 gắn mục đích cho tối đa 60 lần chuyển mới nhất chưa có nhãn và viết lại tóm tắt; nhãn lưu luôn trong lịch sử nên không gọi AI lại cho lần cũ.
  - **Lừa không thành thói quen:** lần chuyển đi sau cảnh báo ("Vẫn chuyển"), có kịch bản lừa, người nhận bị cảnh báo hoặc máy bị điều khiển từ xa vẫn được đếm cho lớp Y trong ngày, nhưng không bao giờ được học thành thói quen.
  - Số lần ngoài thói quen trong ngày (lớp Y) tính lại từ lịch sử, nên tải lại trang không mất.
  - Ở chế độ 2 máy, chỉ máy Mẹ giữ lịch sử. Máy Lan nhận bản tóm gọn (thói quen, các giờ Mẹ hay chuyển, người nhận quen) để hai máy ra cùng kết quả; bản cũ từ máy Lan gửi về không ghi đè được bản của máy Mẹ.
  - Bảng thử: chọn "Học từ máy Mẹ" hoặc "Dữ liệu mẫu 30 ngày", xem đang học tới đâu, "Nạp 30 ngày mẫu vào máy này" (chép bộ mẫu vào lịch sử thật với ngày thật để xem việc học chạy) và "Xóa lịch sử học". 8 nút demo 1 chạm luôn dùng dữ liệu mẫu nên kết quả không đổi.
- **Trợ lý hỏi 2 câu** (Huy góp ý 13/12): trước đây vụ nào cũng chỉ hỏi "Họ có đang giữ máy, chỉ Mẹ từng bước không?". Giờ hỏi thêm 1 câu bám tình huống, ví dụ vụ nhắc nợ tiền điện: "Mẹ có nhớ là Mẹ đã đóng tiền điện tháng trước rồi không?". 1 câu đáng ngờ là giữ tiền.
- **Lớp và thói quen là phần lõi, không hiện cho người dùng** (Huy góp ý 13/12): máy Mẹ chỉ thấy một câu lý do của Trợ lý (và dòng vượt hạn mức nếu có), không thấy danh sách lớp hay thẻ thói quen. Máy Lan gom lịch sử thành một dòng "Hôm nay có N cảnh báo", bấm vào mới mở từng vụ. Bảng thử bên ngoài 2 máy vẫn hiện 7 lớp để nhóm kiểm tra.
- **Hạn mức ngoài thói quen**: ngoài lịch quen, Mẹ vẫn chuyển thoải mái tối đa 3 lần mỗi ngày, mỗi lần dưới 1 triệu, nên nếu bị lừa theo cách này thì mất nhiều nhất khoảng 3 triệu. Quá mức đó thì lớp X, Y, Z lên tiếng.
- **AI-1 nhận thêm `thoi_quen` và trả thêm `muc_dich`**: Trợ lý viết lý do sát nếp sinh hoạt của Mẹ ("giờ này Mẹ chưa từng chuyển tiền"), nhưng không được tự gắn kịch bản hay đổi mức vì lệch thói quen. Chữ "phí, phạt, đầu tư" trong lời nhắn luôn thắng nhãn AI.
- **Lời nhắn gợi ý**: dưới ô Lời nhắn (màn Chuyển tiền và Nhập số tài khoản) có vài câu bấm là điền: câu Mẹ hay ghi cho người này trước, rồi câu thường dùng theo giờ.
- **Nút demo mới "Lệch giờ quen"** (8 nút): 23:05 tối thứ Năm, người lạ, 3 triệu, lời nhắn "tien hang", MoMo không cảnh báo, AI-1 không thấy chữ lừa, vẫn giữ tiền nhờ lớp B và X. Mỗi nút demo chạy ở một giờ cố định; "Bảng thử" có ô "Giờ trên máy Mẹ" và công tắc "đã chuyển 3 lần ngoài thói quen" để thử lớp X, Y.
- **Nhận diện mới "Vàng Giữ Nhà"**: màu vàng #F5B700 (chữ trên nền vàng #231C14), nền kem #FFFBF2, chữ #231C14 / #5E5448, đỏ #C62828, xanh an toàn #1F7A4D, cam nhắc nhở #A14A06; font **Be Vietnam Pro**. Linh vật mới là chú chó vàng mặc áo khoác có huy hiệu khiên (chibi, mặt linh vật, icon app, favicon đều thay mới).
- **Bỏ tên MoMo khỏi app**: nhãn "MoMo Gia Đình" thành "Người Bảo Hộ"; cờ cảnh báo người nhận, tổng đài và nút phản ánh ghi chung là "ngân hàng"; prompt AI-1 không còn nói là tính năng trong MoMo. Tên trường `momo_flag_vao` giữ nguyên để không vỡ API.
- **Thêm 3 hình**: chó nằm (`chibi-nam.webp`) ở màn "Mẹ an toàn rồi" và thẻ "Mẹ đang an toàn" của Lan; ông cầm điện thoại (`chibi-ong.webp`) ở màn Hỏi Trợ lý; ảnh cả nhà và con sói lừa đảo (`mascot-banner.webp`) ở trang chọn vai khi thử 2 máy.
- Sửa: máy bị điều khiển từ xa thì màn giữ tiền ghi "Lan đã được báo" (trước đó ghi "Mẹ đã tắt báo Lan" dù Lan vẫn được báo).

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
| @fontsource/be-vietnam-pro | 5.3.1 | OFL-1.1 (font mở) | Font chữ của bộ nhận diện mới (13/12), thay Momo Trust |
| vite, @vitejs/plugin-react | 8.4.0, 6.3.0 | MIT | Chạy thử và build |
| typescript | 7.0.2 | Apache-2.0 | Kiểm tra kiểu |
| @types/react, @types/react-dom | 19.3.x | MIT | Kiểu cho React |
| jsr:@std/assert (Deno) | 1.x | MIT | Test hàm AI và hàm push |
| jsr:@negrel/webpush (Deno) | 0.5.0 | MIT | Mã hóa và ký thông báo đẩy (RFC 8291, VAPID) trong hàm `push` |

**Dịch vụ và API có sẵn:** Google Gemini API (`gemini-3.5-flash-lite`, `gemini-3.1-flash-lite`, gói miễn phí), Supabase (Edge Functions, Realtime, gói miễn phí), Vercel (hosting, gói Hobby), Web Speech API, MediaRecorder và BarcodeDetector có sẵn trong trình duyệt, chuẩn mã QR VietQR/EMVCo (đọc theo đặc tả công khai).

**Tài sản do nhóm tự làm trong cuộc thi:** toàn bộ mã nguồn trong `src/` và `supabase/`, 3 system prompt và 11 ca test (`prompts.json`, G1-03), thiết kế giao diện App v3, dữ liệu mẫu (tên, số tài khoản, số tiền đều là ví dụ).

**Hình ảnh:** linh vật Người Bảo Hộ (`public/mascot-*.webp`, `public/chibi-*.webp`, `favicon.png`, icon app trong `public/icons/`) do nhóm tạo bằng công cụ AI tạo ảnh, rồi tách nền, cắt và nén lại cho app. Bộ chó vàng thay bộ cũ ngày 13/12. Ảnh chân dung Mẹ, Lan và người nhận tin (`public/faces/*.webp`) là ảnh minh họa nhóm tạo bằng công cụ AI tạo ảnh, không phải người có thật; đã bỏ các ảnh có logo. Font Be Vietnam Pro là font mã nguồn mở (OFL-1.1) cài qua npm. Không dùng logo, linh vật hay hình minh họa gốc của MoMo.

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
  layers.ts        7 lớp cảnh báo A–Z       habits.ts      học thói quen (mẫu 30 ngày + lịch sử thật trên máy Mẹ), lời nhắn gợi ý
  Splash.tsx, QrScanner.tsx, useSpeech.ts, useRecorder.ts, speak.ts, image.ts, icons.tsx, styles.css
supabase/functions/
  ai/core.ts       logic hàm AI (tính mức, làm sạch từ, gọi Gemini)   ai/index.ts   điểm vào
  ai/core.test.ts  22 test (không cần khóa)                          ai/smoke.ts   thử với Gemini thật
  _shared/prompts.json   4 system prompt (thêm AI-0 học thói quen 13/12) + ca test (chép từ G1-03)
  push/core.ts     kiểm tra đầu vào, mẫu câu thông báo cố định        push/index.ts  lưu đăng ký, gửi thông báo
  push/core.test.ts  5 test (không cần mạng, không cần khóa)
supabase/migrations/   bảng push_subs (RLS bật, chỉ hàm push đọc/ghi)
public/sw.js, public/manifest.webmanifest, public/icons/   thông báo đẩy, cài lên màn hình chính
src/push.ts      bật thông báo, gửi thông báo cho máy kia
```

## Edge Function `ai`

Một địa chỉ, 4 việc (`POST /functions/v1/ai`):

| task | gửi lên | trả về |
|---|---|---|
| `thoi_quen` (AI-0, 13/12) | `giao_dich_cu` (1–60 giao dịch: `thu`, `gio`, `nguoi_nhan`, `so_tien`, `noi_dung`) | `muc_dich` (mỗi giao dịch một nhãn, sai thì `null`), `tom_tat` |
| `nhan_dien` (AI-1) | `giao_dich`, tùy chọn `anh` (ảnh base64), tùy chọn `thoi_quen` (tối đa 600 ký tự) | `level`, `scenarios`, `muc_dich`, `reason`, `chu_trong_anh` |
| `hoi_lai` (AI-2) | `giao_dich`, `bo_cau_hoi`, `chi_hoi` (câu nào đã hỏi; app gửi `[2]`), `cau_tra_loi_tho` (đúng số câu đã hỏi) | `level`, `cau_tra_loi`, `so_cau_co`, `reason` |
| `tom_tat` (AI-3) | `giao_dich`, `scenarios`, `ket_qua_ai_2` | `chuyen_gi`, `dau_hieu`, `nen_noi`, `tom_tat_2_cau` |

- Mức Xanh/Vàng/Đỏ, việc thay từ khó, và việc bỏ “ép khẩn cấp” khi lời nhắn không có chữ giục giã đều do **code** làm, không tin AI tự trả. Hỏi 2 câu (từ 13/12): chỉ cần 1 câu trả lời đáng ngờ là Đỏ, cả 2 bình thường là Vàng (chưa đủ để coi là an toàn). Câu 2 do AI-1 viết kèm `nghi_khi` (trả lời nào là đáng ngờ); AI lỗi thì dùng câu dự phòng theo kịch bản trong `prompts.json`.
- Gọi Gemini: model chính với khóa chính; hết lượt (429) thì khóa dự phòng (project khác). Model chính lỗi hoặc chưa trả lời sau 2,5 giây thì gọi song song model dự phòng, bên nào trả lời trước thì dùng. Mỗi model tối đa 9 giây (ảnh: gấp đôi). Trường `model` cho biết model nào đã trả lời.
- Chặn dồn dập 30 lần/phút mỗi IP, giới hạn kích thước ảnh. Gemini dùng gói miễn phí (không phát sinh tiền); hết lượt thì app dùng quy tắc có sẵn.

Test (không cần khóa): `cd supabase/functions/ai` rồi `deno test core.test.ts`

Thử với Gemini thật: chép `supabase/functions/.env.example` thành `supabase/functions/.env`, điền khóa, rồi trong `supabase/functions/ai` chạy `deno run --allow-net --allow-env --env-file=../.env smoke.ts`

## Thử nghiệm PhoBERT (13/12, chỉ chạy trên máy, chưa gắn vào app)

Câu hỏi của Huy: AI-1 hiện nhận diện lời nhắn bằng cách nào, có “train” không? Hiện tại là **zero-shot**: Gemini đọc định nghĩa 7 kịch bản trong prompt, code kiểm lại bằng chứng (`keepEvidenced`) và tính mức. Không có bước huấn luyện nào. Thư mục `ml/` thử hướng ngược lại: fine-tune một mô hình tiếng Việt nhỏ chạy được không cần Gemini.

- **Mô hình:** `vinai/phobert-base` (135 triệu tham số, giấy phép MIT; trên Hugging Face phải đăng nhập và đồng ý điều khoản của VinAI mới tải được), thêm một lớp phân loại 7 nhãn (một lời nhắn có thể có nhiều nhãn).
- **Dữ liệu:** `ml/make_data.py` sinh **1.735 câu tổng hợp** từ mẫu câu nhóm tự viết (1.235 câu lừa, 500 câu bình thường dễ nhầm như tiền điện, góp hụi, góp vốn quán ăn), một nửa có thêm bản không dấu vì lời nhắn chuyển khoản hay gõ không dấu. Đây **không phải dữ liệu thật**. Câu của bộ 30 ca không nằm trong dữ liệu train.
- **Train:** CPU i7 (không có GPU), 4 vòng, khoảng 28 phút. Chưa tách từ bằng VnCoreNLP (cần Java) nên PhoBERT chưa chạy đúng kiểu nó được huấn luyện.
- **Chấm:** cùng bộ 30 ca (G2-08) và cùng cách tính mức bằng code như hàm thật. Kết quả của Gemini lấy từ lần chạy ngày 30/11.

| | PhoBERT (fine-tune) | Gemini (zero-shot) |
|---|---|---|
| Bắt đúng ca lừa | 19/20 | 20/20 |
| Báo nhầm ca bình thường | 0/10 | 0/10 |
| Đúng mức | 24/30 | 27/30 |
| Tìm ra kịch bản chính | 16/20 | 19/20 |
| Thời gian mỗi câu | ~0,1 giây (CPU máy tính) | 1–3 giây (gọi mạng) |

Trên tập kiểm tra sinh cùng kiểu với dữ liệu train, PhoBERT đạt F1 0,99, nhưng trên 30 ca do người viết thì kém Gemini. Các ca hụt cho thấy mô hình học thuộc cách nói trong mẫu hơn là hiểu ý: “trúng thưởng xe SH, chuyển tiền thuế để nhận giải” (bỏ sót hẳn), “phối hợp điều tra, không được nói với ai” (không dấu, bỏ sót), file `.apk` và đường link `toaan-tracuu.online` (không nhận ra vì mẫu không có kiểu này). Không chỉnh dữ liệu theo các ca này, vì như vậy là học thuộc đề thi.

**Kết luận:** chưa đủ để thay Gemini. Muốn dùng được cần lời nhắn lừa đảo thật (đã bỏ thông tin cá nhân) và tách từ đúng cách. Hướng hợp lý hơn là dùng PhoBERT làm lớp lọc nhanh, chạy được khi mất mạng, còn Gemini vẫn là lớp chính.

Chạy lại (Python 3.12, tạo venv trong `ml/.venv`, đã bỏ qua trong git):

```powershell
cd ml
python -m venv .venv
.venv\Scripts\pip install torch transformers scikit-learn
.venv\Scripts\hf auth login
.venv\Scripts\python make_data.py
.venv\Scripts\python train.py --epochs 4
.venv\Scripts\python evaluate.py
```

Mô hình đã train (`ml/out/phobert-lua-dao/`, khoảng 520 MB) không đưa lên git. Nhật ký train và bảng chấm nằm ở `ml/out/train_log.json`, `ml/out/eval_30.json`. Thư mục `ml` không được deploy lên Vercel (`.vercelignore`).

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
- Con không xem được số dư hay lịch sử của bố mẹ; chỉ nhận tin khi có dấu hiệu lừa. Ảnh chỉ gửi cho AI khi bố mẹ chọn. Chi tiết về dữ liệu cá nhân ở mục dưới.

## Dữ liệu cá nhân

Bản dự thi là bản demo, chạy trên **dữ liệu mẫu**: tên người nhận, số tài khoản, số tiền, tin nhắn lừa và ảnh mẫu (`public/samples`) đều do nhóm tự soạn hoặc tạo bằng AI, không lấy của ai. Ngoài dữ liệu mẫu, app chỉ xử lý 3 loại dữ liệu do chính người dùng nhập vào:

| Dữ liệu | Lấy từ đâu | Đi đâu, dùng để làm gì | Lưu ở đâu, bao lâu | Người dùng đồng ý thế nào |
|---|---|---|---|---|
| **Số điện thoại** (từ 01/12) | Người dùng tự nhập ở màn đăng nhập. Có nút "Bỏ qua, dùng thử không cần số" | Chỉ để 2 máy gọi được cho nhau: số đã đăng nhập được gửi qua phòng (Supabase Realtime, kênh phát tin, không ghi vào cơ sở dữ liệu) sang máy kia và hiện ở lời mời ("Lời mời từ số …") | Trên máy người dùng (`localStorage`) tới khi đăng xuất hoặc xóa dữ liệu trình duyệt. Máy chủ không lưu | Màn đăng nhập ghi mục đích ("Số này để Lan gọi cho Mẹ khi có dấu hiệu lừa"). Người được mời thấy số người mời và bấm "Đồng ý" hoặc "Để sau". Mã OTP là mô phỏng, không gửi SMS, không gửi đi máy khác |
| **Ảnh chụp, link, tin nhắn** bố mẹ tự gửi cho Trợ lý | Bố mẹ tự chọn ảnh hoặc dán chữ ở màn Hỏi Trợ lý | Gửi tới hàm `ai` (Supabase Edge Function) rồi tới Google Gemini API để đọc dấu hiệu lừa. Con chỉ nhận mức "Cần để ý", không nhận ảnh | Hàm `ai` không lưu nội dung; log chỉ ghi lỗi kết nối Gemini. Google xử lý theo điều khoản Gemini API | Chỉ gửi khi bố mẹ bấm gửi. Màn này nhắc "đừng gửi mật khẩu, mã OTP" |
| **Lịch sử chuyển tiền của bố mẹ** (từ 13/12 tối) | Các lần tiền thật sự đi trên máy bố mẹ (bản demo: giao dịch người thử tự làm, không tính nút demo) | Học thói quen để bắt giờ lạ, tần suất lạ. Khi đủ dữ liệu, tối đa 60 lần gần nhất (thứ, giờ, tên người nhận, số tiền, lời nhắn) được gửi tới hàm `ai` và Gemini để gắn mục đích. Ở chế độ 2 máy, máy con nhận bản tóm gọn: thói quen, các giờ hay chuyển, số tài khoản người nhận quen và vài lời nhắn | Chỉ trên máy bố mẹ (`localStorage`), tự bỏ lần cũ hơn 60 ngày. Máy chủ không lưu. Xóa bằng "Xóa lịch sử học" hoặc xóa dữ liệu trình duyệt | Bản demo chưa có màn đồng ý riêng cho việc này; bản thật cần thêm (xem đoạn cuối mục này) |
| **Thông tin giao dịch** đang chuyển (tên người nhận, số tài khoản, số tiền, nội dung) | Màn chuyển tiền (bản demo: dữ liệu mẫu hoặc người thử tự nhập) | Gửi tới hàm `ai` và Gemini để nhận diện kịch bản lừa; khi giữ tiền thì báo con tên, số tiền, số tài khoản người nhận để con gọi và trình báo | Không lưu ở máy chủ. Lịch sử cảnh báo nằm trên máy bố mẹ; máy con chỉ thấy khi bố mẹ cho phép | Khi đồng ý lời mời, bố mẹ chọn "Lan cùng quyết" (con được báo) hoặc "Mẹ tự quyết" (con không được báo); từng quyền bật tắt ở màn "Mẹ cho phép" |

Giọng bố mẹ ghi để dặn chính mình chỉ phát lại trên máy đó, không gửi lên máy chủ. Thông báo đẩy chỉ chứa mẫu câu cố định, không có tên, số tiền hay số tài khoản (xem mục Edge Function `push`).

**Lưu ý về Gemini gói miễn phí.** App gọi Gemini API bằng gói miễn phí. Theo điều khoản của Google cho gói này, nội dung gửi lên (ảnh, chữ) có thể được Google dùng để cải thiện sản phẩm và có thể được người của Google xem. Vì vậy: chỉ thử app bằng dữ liệu mẫu hoặc dữ liệu không nhạy cảm; không gửi ảnh có số tài khoản, mật khẩu, mã OTP thật. Màn Hỏi Trợ lý trong bản demo hiện chỉ nhắc không gửi mật khẩu và mã OTP, **chưa ghi** việc Google có thể dùng dữ liệu; điều này được nêu ở README này.

**Cơ sở pháp lý.** App xử lý dữ liệu cá nhân dựa trên **sự đồng ý của chính người dùng** (chủ thể dữ liệu), theo Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15: người dùng tự nhập, biết mục đích trước khi nhập, có thể bỏ qua (dùng thử không cần số) và có thể rút lại (đăng xuất, xóa dữ liệu trình duyệt, đổi quyền ở màn "Mẹ cho phép"). Mỗi loại dữ liệu chỉ dùng đúng mục đích ở bảng trên, không bán, không dùng cho quảng cáo, không chia sẻ cho bên nào ngoài Supabase (chuyển tin giữa 2 máy, chạy hàm AI), Google Gemini (đọc dấu hiệu lừa) và dịch vụ đẩy của trình duyệt (Google, Apple, Mozilla, Microsoft).

**Khi làm thành tính năng thật trong MoMo**, phần dữ liệu cần làm lại: màn đồng ý riêng ghi rõ từng loại dữ liệu và bên nhận; dùng Gemini qua gói trả phí hoặc Vertex AI (Google không dùng dữ liệu để huấn luyện); số điện thoại lấy từ tài khoản MoMo đã xác thực thay cho mã phòng; có trang để người dùng xem, xóa dữ liệu và rút lại đồng ý.
