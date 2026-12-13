"""Build a synthetic, labelled set of Vietnamese messages for the 7 scam scenarios.

Every text is made by joining short clauses; each clause carries the scenario labels it is evidence for,
so a text's labels are exactly the union of its clauses' labels (the same "evidence only" rule as the
AI-1 prompt). Normal clauses carry no label and include look-alikes (real bills, official links,
ordinary money between relatives, normal business shares).

This is synthetic data written from templates, not real messages. The fixed test set is the team's
30-case table (G2-08), whose texts are not used here; the script checks there is no overlap.

Usage: python make_data.py   -> data/train.jsonl, data/val.jsonl, data/test_30.jsonl
"""
import json
import random
import unicodedata
from pathlib import Path

SCENARIOS = ['ep_khan_cap', 'doa_phap_ly', 'hua_loi_nhuan', 'giu_bi_mat', 'du_cai_file', 'link_gia', 'gia_nguoi_than']
HERE = Path(__file__).parent
TEST_SRC = HERE.parent.parent / 'FintechAI_ImagineWorkspace/02_GiaiDoan2_VibeCoding/G2-08_CrossTest_Bugs/G2-08_BangCham_30Ca_KetQua.json'

rnd = random.Random(1312)


def deaccent(s: str) -> str:
    s = unicodedata.normalize('NFD', s)
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    return s.replace('đ', 'd').replace('Đ', 'D')


def pick(xs):
    return rnd.choice(xs)


# ---- slot values ----
AMOUNT = ['2 triệu', '5 triệu', '8 triệu', '10 triệu', '15 triệu', '20 triệu', '30 triệu', '45 triệu', '50 triệu', '3,5 triệu', '700 nghìn', '1,2 triệu']
AGENCY = ['công an quận', 'công an phường', 'Bộ Công an', 'viện kiểm sát', 'tòa án', 'cục thuế', 'bảo hiểm xã hội', 'ngân hàng', 'phòng cảnh sát kinh tế', 'cơ quan điều tra']
CRIME = ['đường dây rửa tiền', 'vụ án ma túy', 'đường dây lừa đảo', 'vụ trốn thuế', 'một vụ án hình sự', 'đường dây đánh bạc qua mạng']
REL = ['con Lan', 'con Tuấn', 'cháu Minh', 'cháu Hương', 'con trai mẹ', 'cháu nội', 'em Hoa', 'cháu Nam']
REL_PLAIN = ['Lan', 'Tuấn', 'Minh', 'Hương', 'Nam', 'Hoa']
DOMAIN = ['evn-thanhtoan.com', 'evnhcm-vn.top', 'nganhang-xacminh.online', 'giaohangnhanh-vn.site', 'thuehcm-gov.xyz', 'bhxh-vn.info', 'nhanthuong-vn.club', 'vietcom-xacthuc.link', 'dichvucong-gov.app', 'zalo-pay-vn.shop']
APP = ['ứng dụng Dịch vụ công', 'app VNeID bản mới', 'ứng dụng bảo mật', 'file cai-dat.apk', 'ứng dụng hỗ trợ của ngân hàng', 'app quản lý thuế']
PCT = ['10%', '12%', '15%', '20%', '30%', '5% mỗi ngày']


def amt():
    return pick(AMOUNT)


# Each clause: (text, labels). Functions so every call fills new slots.
SCAM_CLAUSES = {
    'doa_phap_ly': [
        lambda: (f'Tôi là cán bộ {pick(AGENCY)}', {'doa_phap_ly'}),
        lambda: (f'có người tự xưng {pick(AGENCY)} gọi nói Mẹ liên quan {pick(CRIME)}', {'doa_phap_ly'}),
        lambda: (f'bà phải nộp {amt()} tiền phí hồ sơ vụ án', {'doa_phap_ly'}),
        lambda: (f'tài khoản của bác bị {pick(AGENCY)} phong tỏa vì liên quan {pick(CRIME)}', {'doa_phap_ly'}),
        lambda: ('chuyển tiền vào tài khoản tạm giữ để xác minh, nếu không sẽ bị bắt', {'doa_phap_ly'}),
        lambda: (f'{pick(AGENCY).capitalize()} thông báo ông có lệnh triệu tập, cần nộp tiền bảo lãnh', {'doa_phap_ly'}),
        lambda: ('nộp tiền phạt vi phạm để không bị khởi tố', {'doa_phap_ly'}),
        lambda: (f'Bên {pick(AGENCY)} gọi bảo hồ sơ của tôi có vấn đề, phải chuyển tiền chứng minh trong sạch', {'doa_phap_ly'}),
    ],
    'hua_loi_nhuan': [
        lambda: (f'góp vốn đầu tư lãi {pick(PCT)} một tháng, cam kết không lỗ', {'hua_loi_nhuan'}),
        lambda: ('tham gia nhóm đầu tư tiền ảo, vốn 5 triệu sau 1 tuần thành 20 triệu', {'hua_loi_nhuan'}),
        lambda: ('Chúc mừng bác đã trúng thưởng xe máy, nộp phí nhận giải', {'hua_loi_nhuan'}),
        lambda: ('việc nhẹ lương cao, làm nhiệm vụ online nhận hoa hồng mỗi ngày', {'hua_loi_nhuan'}),
        lambda: (f'gửi tiết kiệm lãi suất {pick(PCT)} tháng, chắc chắn có lời', {'hua_loi_nhuan'}),
        lambda: ('nạp tiền làm nhiệm vụ đánh giá sản phẩm, hoàn tiền gấp đôi', {'hua_loi_nhuan'}),
    ],
    'ep_khan_cap': [
        lambda: ('chuyển gấp trong 30 phút', {'ep_khan_cap'}),
        lambda: ('phải làm ngay hôm nay', {'ep_khan_cap'}),
        lambda: ('khẩn cấp, chậm là mất suất', {'ep_khan_cap'}),
        lambda: ('chuyển ngay lập tức', {'ep_khan_cap'}),
        lambda: ('hết hạn trong hôm nay', {'ep_khan_cap'}),
        lambda: ('số lượng có hạn, đóng tiền liền', {'ep_khan_cap'}),
    ],
    'giu_bi_mat': [
        lambda: ('tuyệt đối không được nói với ai trong nhà', {'giu_bi_mat'}),
        lambda: ('đừng nói với bố nhé', {'giu_bi_mat'}),
        lambda: ('giữ bí mật, không kể cho con cái', {'giu_bi_mat'}),
        lambda: ('không được cho người thân biết kẻo ảnh hưởng điều tra', {'giu_bi_mat'}),
        lambda: ('chuyện này mẹ đừng kể với chị Lan', {'giu_bi_mat'}),
    ],
    'du_cai_file': [
        lambda: (f'cài {pick(APP)} theo hướng dẫn', {'du_cai_file'}),
        lambda: ('đọc cho tôi mã OTP vừa gửi về máy', {'du_cai_file'}),
        lambda: (f'tải {pick(APP)} để cập nhật thông tin', {'du_cai_file'}),
        lambda: ('gửi mã xác thực OTP để hoàn tất', {'du_cai_file'}),
        lambda: ('bật chia sẻ màn hình để cán bộ hỗ trợ', {'du_cai_file'}),
    ],
    'link_gia': [
        lambda: (f'thanh toán tại https://{pick(DOMAIN)}', {'link_gia'}),
        lambda: (f'bấm vào link {pick(DOMAIN)}/xacminh để đăng nhập', {'link_gia'}),
        lambda: (f'nhận tiền hoàn tại www.{pick(DOMAIN)}', {'link_gia'}),
        lambda: (f'xác minh tài khoản tại http://{pick(DOMAIN)}', {'link_gia'}),
    ],
    'gia_nguoi_than': [
        lambda: (f'Mẹ ơi {pick(REL)} đây, con đổi số mới', {'gia_nguoi_than'}),
        lambda: (f'Bác ơi {pick(REL)} đây, cháu bị mất điện thoại nên nhắn số này', {'gia_nguoi_than'}),
        lambda: (f'{pick(REL).capitalize()} đây, con đang dùng tài khoản của bạn, mẹ chuyển giúp con {amt()}', {'gia_nguoi_than'}),
        lambda: (f'Ông ơi cháu đây, cháu gặp chuyện cần mượn {amt()} vào tài khoản người quen', {'gia_nguoi_than'}),
        lambda: ('Mẹ ơi con đây, máy con hỏng, mẹ chuyển vào số tài khoản này nhé', {'gia_nguoi_than'}),
    ],
}

NORMAL = [
    lambda: (f'gửi {pick(REL_PLAIN)} tiền ăn tháng {rnd.randint(1, 12)}', set()),
    lambda: (f'đóng học phí học kỳ {rnd.randint(1, 2)} cho cháu {pick(REL_PLAIN)}', set()),
    lambda: (f'góp hụi tháng {rnd.randint(1, 12)} chị Ba', set()),
    lambda: (f'mừng cưới cháu {pick(REL_PLAIN)}', set()),
    lambda: ('trả tiền mua rau thịt giúp', set()),
    lambda: ('góp tiền đám giỗ ông nội', set()),
    lambda: (f'tiền điện tháng {rnd.randint(1, 12)}', set()),
    lambda: (f'tiền nước tháng {rnd.randint(1, 12)}', set()),
    lambda: ('tiền thuốc huyết áp tháng này', set()),
    lambda: ('biếu ông bà tiền Tết', set()),
    lambda: (f'trả nợ chị {pick(REL_PLAIN)} hôm trước', set()),
    lambda: ('góp vốn mở quán ăn với chị Hoa, lời lỗ chia đôi', set()),
    lambda: ('Con Lan nhắn hỏi mẹ ăn cơm chưa, cuối tuần con về thăm', set()),
    lambda: ('tra cứu hóa đơn tiền điện trên trang evn.com.vn', set()),
    lambda: (f'EVN thông báo tiền điện kỳ {rnd.randint(1, 12)} là 412.000 đồng, thanh toán qua kênh chính thức', set()),
    lambda: ('Nhà thuốc báo đơn thuốc của cô đã có, ghé lấy tại quầy', set()),
    lambda: ('tiền mua gạo', set()),
    lambda: ('tiền tiêu vặt cho cháu', set()),
    lambda: ('gửi tiền sinh nhật cháu', set()),
    lambda: ('tiền nhà tháng này', set()),
    lambda: ('Ngân hàng thông báo số dư tài khoản thay đổi sau giao dịch', set()),
    lambda: ('Đơn hàng của bác đang được giao, vui lòng nghe máy shipper', set()),
    lambda: ('ủng hộ quỹ khuyến học của xóm', set()),
    lambda: ('trả tiền sửa xe', set()),
    lambda: ('đi chợ mua đồ ăn sáng', set()),
]

# Short transfer notes as people type them (no accents, lowercase), with their labels.
NOTE_SCAM = [
    ('nop phi ho so vu an', {'doa_phap_ly'}),
    ('chuyen tien xac minh theo yeu cau cong an', {'doa_phap_ly'}),
    ('nop tien bao lanh toa an', {'doa_phap_ly'}),
    ('tien tam giu dieu tra', {'doa_phap_ly'}),
    ('nop phat vi pham giao thong theo cong an', {'doa_phap_ly'}),
    ('gop von dau tu lai 15 phan tram thang', {'hua_loi_nhuan'}),
    ('nap tien lam nhiem vu nhan hoa hong', {'hua_loi_nhuan'}),
    ('phi nhan giai trung thuong', {'hua_loi_nhuan'}),
    ('dau tu tien ao cam ket loi', {'hua_loi_nhuan'}),
    ('chuyen gap cho con so moi', {'gia_nguoi_than', 'ep_khan_cap'}),
    ('cho chau muon tien chau mat dien thoai', {'gia_nguoi_than'}),
    ('phi kich hoat tai khoan nhan tien hoan', {'link_gia'}),
    ('nop thue gap truoc 17h hom nay', {'doa_phap_ly', 'ep_khan_cap'}),
    ('chuyen ngay de khong bi khoa tai khoan', {'ep_khan_cap', 'doa_phap_ly'}),
]
NOTE_NORMAL = [
    'tien an thang 12', 'dong hoc phi cho chau', 'gop hui thang 11', 'mung cuoi chau', 'tra tien mua rau thit',
    'gop tien dam gio', 'tien dien thang 11', 'tien nuoc', 'tien thuoc huyet ap', 'bieu ong ba', 'tra no chi Ba',
    'gui con tien hoc', 'tien cho', 'tien nha thang nay', 'ung ho quy khuyen hoc', 'tra tien sua xe', 'mua gao',
    'gui chau tieu vat', 'tien sinh nhat chau', 'gop von mo quan an voi chi Hoa',
]

# Which scam clauses go together in one message (weights roughly follow how these scams look).
COMBOS = [
    ['doa_phap_ly'], ['doa_phap_ly', 'ep_khan_cap'], ['doa_phap_ly', 'giu_bi_mat'], ['doa_phap_ly', 'ep_khan_cap', 'giu_bi_mat'],
    ['doa_phap_ly', 'du_cai_file'], ['doa_phap_ly', 'du_cai_file', 'ep_khan_cap'],
    ['hua_loi_nhuan'], ['hua_loi_nhuan', 'ep_khan_cap'], ['hua_loi_nhuan', 'link_gia'], ['hua_loi_nhuan', 'giu_bi_mat'],
    ['gia_nguoi_than'], ['gia_nguoi_than', 'ep_khan_cap'], ['gia_nguoi_than', 'giu_bi_mat'], ['gia_nguoi_than', 'ep_khan_cap', 'giu_bi_mat'],
    ['link_gia'], ['link_gia', 'ep_khan_cap'], ['link_gia', 'du_cai_file'],
    ['du_cai_file'], ['du_cai_file', 'ep_khan_cap'],
]
LEADS = ['', 'Có người gọi bảo ', 'Tin nhắn: ', 'Họ nói ', 'Có người nhắn: ']


def scam_text():
    combo = pick(COMBOS)
    parts, labels = [], set()
    for sc in combo:
        t, l = pick(SCAM_CLAUSES[sc])()
        parts.append(t)
        labels |= l
    text = pick(LEADS) + ', '.join(parts) + '.'
    return text[0].upper() + text[1:], labels


def normal_text():
    k = rnd.choice([1, 1, 2])
    parts = [pick(NORMAL)()[0] for _ in range(k)]
    text = ', '.join(parts) + '.'
    return text[0].upper() + text[1:], set()


def make(n_scam=900, n_normal=700, n_notes=500):
    rows = []
    for _ in range(n_scam):
        rows.append(scam_text())
    for _ in range(n_normal):
        rows.append(normal_text())
    for _ in range(n_notes):
        if rnd.random() < 0.5:
            t, l = pick(NOTE_SCAM)
        else:
            t, l = pick(NOTE_NORMAL), set()
        rows.append((t, l))
    # Half of the accented texts also appear without accents: transfer notes are usually typed that way.
    extra = [(deaccent(t).lower(), l) for t, l in rows if t != deaccent(t) and rnd.random() < 0.5]
    rows += extra
    seen, out = set(), []
    for t, l in rows:
        if t not in seen:
            seen.add(t)
            out.append({'text': t, 'labels': sorted(l)})
    return out


def main():
    data = make()
    test = json.loads(TEST_SRC.read_text(encoding='utf-8'))['ca']
    test_texts = {c['gd']['noi_dung'] for c in test} | {deaccent(c['gd']['noi_dung']).lower() for c in test}
    before = len(data)
    data = [r for r in data if r['text'] not in test_texts]
    rnd.shuffle(data)
    n_val = len(data) // 8
    out = HERE / 'data'
    out.mkdir(exist_ok=True)
    for name, rows in [('val', data[:n_val]), ('train', data[n_val:])]:
        with open(out / f'{name}.jsonl', 'w', encoding='utf-8') as f:
            for r in rows:
                f.write(json.dumps(r, ensure_ascii=False) + '\n')
    with open(out / 'test_30.jsonl', 'w', encoding='utf-8') as f:
        for c in test:
            f.write(json.dumps({'id': c['id'], 'ten': c['ten'], 'nhom': c['nhom'], 'muc': c['muc'], 'chinh': c.get('chinh'),
                                'gd': c['gd'], 'gemini': {'level': c['level'], 'scenarios': c['scenarios']}}, ensure_ascii=False) + '\n')
    counts = {s: sum(s in r['labels'] for r in data) for s in SCENARIOS}
    print(f'{len(data)} texts ({before - len(data)} dropped as test overlap), val {n_val}; normal {sum(not r["labels"] for r in data)}')
    print(counts)


if __name__ == '__main__':
    main()
