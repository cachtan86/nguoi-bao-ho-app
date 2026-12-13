"""Score the trained PhoBERT on the team's 30-case table and compare with Gemini on the same cases.

Same scoring as G2-08 (eval_30_ca.mjs): the level comes from CODE (number of scenarios, raised to the bank's
flag), "bắt đúng" = a scam case at Vàng/Đỏ, "báo nhầm" = a normal case at Vàng/Đỏ, "đúng mức" = expected level,
"có kịch bản chính" = the main scenario was found. PhoBERT goes through the same code checks as the live
function (ep_khan_cap needs an urgency word, link_gia needs a real link).

Gemini's answers are the ones saved by the team's run on 30/11 (G2-08_BangCham_30Ca_KetQua.json).

Usage: python evaluate.py  -> out/eval_30.json and a printed table
"""
import json
import re
import time
import unicodedata
from pathlib import Path

import torch
from transformers import AutoTokenizer

from make_data import SCENARIOS
from train import Classifier, MAX_LEN

HERE = Path(__file__).parent
LEVELS = ['Xanh', 'Vang', 'Do']
URGENCY = re.compile(r'\b(gap|ngay|lap tuc|phut|hom nay|co han|khan cap|het han|lien)\b')
LINK = re.compile(r'(https?://|www\.|\b[a-z0-9-]+\.(com|vn|net|org|top|xyz|info|site|online|link|cc|me|io|app|shop|club|vip)\b)')


def deaccent(s):
    s = unicodedata.normalize('NFD', s)
    return ''.join(c for c in s if unicodedata.category(c) != 'Mn').replace('đ', 'd').replace('Đ', 'D').lower()


def keep_evidenced(scen, text):  # same as keepEvidenced in supabase/functions/ai/core.ts
    t = deaccent(text)
    return [s for s in scen if (s != 'ep_khan_cap' or URGENCY.search(t)) and (s != 'link_gia' or LINK.search(t))]


def level(scen, floor):  # same as levelAI1
    n = len(set(scen))
    lv = 'Xanh' if n == 0 else 'Vang' if n == 1 else 'Do'
    return floor if floor and LEVELS.index(floor) > LEVELS.index(lv) else lv


def score(rows, key):
    lua = [r for r in rows if r['nhom'] == 'lua_dao']
    bt = [r for r in rows if r['nhom'] == 'binh_thuong']
    return {
        'bat_dung': f"{sum(r[key]['level'] != 'Xanh' for r in lua)}/{len(lua)}",
        'bao_nham': f"{sum(r[key]['level'] != 'Xanh' for r in bt)}/{len(bt)}",
        'dung_muc': f"{sum(r[key]['level'] == r['muc'] for r in rows)}/{len(rows)}",
        'co_kich_ban_chinh': f"{sum(r['chinh'] in r[key]['scenarios'] for r in lua)}/{len(lua)}",
    }


def main():
    dest = HERE / 'out' / 'phobert-lua-dao'
    meta = json.loads((dest / 'labels.json').read_text(encoding='utf-8'))
    tok = AutoTokenizer.from_pretrained(dest)
    model = Classifier(meta['base'])
    model.load_state_dict(torch.load(dest / 'model.pt', map_location='cpu'))
    model.eval()
    rows = [json.loads(l) for l in open(HERE / 'data' / 'test_30.jsonl', encoding='utf-8')]
    ms = []
    for r in rows:
        text = r['gd']['noi_dung']
        t0 = time.perf_counter()
        with torch.no_grad():
            enc = tok([text], truncation=True, max_length=MAX_LEN, return_tensors='pt')
            p = torch.sigmoid(model(enc['input_ids'], enc['attention_mask']))[0].tolist()
        ms.append((time.perf_counter() - t0) * 1000)
        raw = [s for s, v in zip(SCENARIOS, p) if v >= meta['threshold']]
        scen = keep_evidenced(raw, text)
        r['phobert'] = {'level': level(scen, r['gd'].get('momo_flag_vao')), 'scenarios': scen, 'raw': raw,
                        'prob': {s: round(v, 3) for s, v in zip(SCENARIOS, p)}}
    result = {'phobert': score(rows, 'phobert'), 'gemini_30_11': score(rows, 'gemini'),
              'phobert_ms_per_text_cpu': round(sum(ms) / len(ms), 1), 'cases': rows}
    (HERE / 'out' / 'eval_30.json').write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding='utf-8')
    print(f"{'':22}{'PhoBERT':>10}{'Gemini':>10}")
    for k in ['bat_dung', 'bao_nham', 'dung_muc', 'co_kich_ban_chinh']:
        print(f"{k:22}{result['phobert'][k]:>10}{result['gemini_30_11'][k]:>10}")
    print(f"PhoBERT CPU: {result['phobert_ms_per_text_cpu']} ms/câu")
    print('\nCa PhoBERT khác mong đợi:')
    for r in rows:
        if r['phobert']['level'] != r['muc'] or (r['nhom'] == 'lua_dao' and r['chinh'] not in r['phobert']['scenarios']):
            print(f"  {r['id']} {r['ten']}: mong {r['muc']}/{r['chinh']}, PhoBERT {r['phobert']['level']} {r['phobert']['scenarios']} (raw {r['phobert']['raw']}), Gemini {r['gemini']['level']} {r['gemini']['scenarios']}")


if __name__ == '__main__':
    main()
