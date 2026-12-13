"""Fine-tune PhoBERT (vinai/phobert-base) as a multi-label classifier for the 7 scam scenarios.

Runs on CPU. Input: data/train.jsonl, data/val.jsonl from make_data.py.
Output: out/phobert-lua-dao/ (model, tokenizer, labels.json), keeping the epoch with the best val micro-F1.

Note: PhoBERT was pre-trained on word-segmented text (VnCoreNLP). We feed raw syllables to avoid a
Java dependency; this costs some accuracy and is listed as a known limit.

Usage: python train.py [--epochs 4]
"""
import argparse
import json
import random
import time
from pathlib import Path

import numpy as np
import torch
from sklearn.metrics import f1_score
from torch import nn
from transformers import AutoModel, AutoTokenizer

from make_data import SCENARIOS

HERE = Path(__file__).parent
BASE = 'vinai/phobert-base'
MAX_LEN = 96


class Classifier(nn.Module):
    def __init__(self, base: str):
        super().__init__()
        self.enc = AutoModel.from_pretrained(base)
        self.drop = nn.Dropout(0.1)
        self.head = nn.Linear(self.enc.config.hidden_size, len(SCENARIOS))

    def forward(self, input_ids, attention_mask):
        h = self.enc(input_ids=input_ids, attention_mask=attention_mask).last_hidden_state[:, 0]
        return self.head(self.drop(h))


def load(name):
    rows = [json.loads(l) for l in open(HERE / 'data' / f'{name}.jsonl', encoding='utf-8')]
    y = np.array([[s in r['labels'] for s in SCENARIOS] for r in rows], dtype=np.float32)
    return [r['text'] for r in rows], y


def batches(tok, texts, y, size, shuffle):
    idx = list(range(len(texts)))
    if shuffle:
        random.shuffle(idx)
    for i in range(0, len(idx), size):
        b = idx[i:i + size]
        enc = tok([texts[j] for j in b], padding=True, truncation=True, max_length=MAX_LEN, return_tensors='pt')
        yield enc, torch.tensor(y[b])


@torch.no_grad()
def predict(model, tok, texts, size=32):
    model.eval()
    out = []
    for i in range(0, len(texts), size):
        enc = tok(texts[i:i + size], padding=True, truncation=True, max_length=MAX_LEN, return_tensors='pt')
        out.append(torch.sigmoid(model(enc['input_ids'], enc['attention_mask'])).numpy())
    return np.concatenate(out)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--epochs', type=int, default=4)
    ap.add_argument('--batch', type=int, default=16)
    ap.add_argument('--lr', type=float, default=3e-5)
    args = ap.parse_args()
    random.seed(13); np.random.seed(13); torch.manual_seed(13)

    tok = AutoTokenizer.from_pretrained(BASE)
    model = Classifier(BASE)
    xtr, ytr = load('train')
    xva, yva = load('val')
    opt = torch.optim.AdamW([
        {'params': model.enc.parameters(), 'lr': args.lr},
        {'params': model.head.parameters(), 'lr': 1e-3},
    ], weight_decay=0.01)
    steps = args.epochs * ((len(xtr) + args.batch - 1) // args.batch)
    sched = torch.optim.lr_scheduler.LambdaLR(opt, lambda s: min(1.0, (s + 1) / (0.1 * steps)) * max(0.0, (steps - s) / steps))
    loss_fn = nn.BCEWithLogitsLoss()
    best, dest = -1.0, HERE / 'out' / 'phobert-lua-dao'
    log = []
    print(f'train {len(xtr)}  val {len(xva)}  steps {steps}', flush=True)
    for ep in range(1, args.epochs + 1):
        model.train()
        t0, total, n = time.time(), 0.0, 0
        for enc, yb in batches(tok, xtr, ytr, args.batch, True):
            loss = loss_fn(model(enc['input_ids'], enc['attention_mask']), yb)
            opt.zero_grad(); loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
            opt.step(); sched.step()
            total += loss.item(); n += 1
        p = predict(model, tok, xva) >= 0.5
        micro = f1_score(yva, p, average='micro', zero_division=0)
        per = {s: round(float(f1_score(yva[:, i], p[:, i], zero_division=0)), 3) for i, s in enumerate(SCENARIOS)}
        exact = float((p == yva.astype(bool)).all(axis=1).mean())
        log.append({'epoch': ep, 'loss': round(total / n, 4), 'val_micro_f1': round(float(micro), 4), 'val_exact': round(exact, 4), 'per_label_f1': per, 'sec': round(time.time() - t0)})
        print(json.dumps(log[-1], ensure_ascii=False), flush=True)
        if micro > best:
            best = micro
            dest.mkdir(parents=True, exist_ok=True)
            torch.save(model.state_dict(), dest / 'model.pt')
            tok.save_pretrained(dest)
            (dest / 'labels.json').write_text(json.dumps({'base': BASE, 'labels': SCENARIOS, 'max_len': MAX_LEN, 'threshold': 0.5}, indent=2), encoding='utf-8')
    (HERE / 'out' / 'train_log.json').write_text(json.dumps(log, ensure_ascii=False, indent=2), encoding='utf-8')
    print(f'best val micro-F1 {best:.4f} -> {dest}')


if __name__ == '__main__':
    main()
