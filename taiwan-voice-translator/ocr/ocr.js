/* 휴대폰 안에서 도는 번체 글자 인식 (PP-OCRv6 small + ONNX Runtime Web).
 * 사진은 밖으로 나가지 않습니다. 모델 출처와 라이선스는 README.md 참고.
 */
const BASE = new URL('./', import.meta.url).href;
const FILES = { det: 'det.onnx', rec: 'rec.onnx', keys: 'keys.txt' };
const TOTAL = 15800000; // 진행률 표시용 대략 크기

const DET_MIN = 736, DET_MAX = 1600;   // 글자 위치를 찾을 때의 사진 크기
const PIXEL_T = 0.3, BOX_T = 0.5, UNCLIP = 1.6;
const REC_H = 48, REC_MAX_W = 1600;
const MIN_SCORE = 0.5, SURE_SCORE = 0.85;

let ready = null;

async function download(name, onBytes) {
  const res = await fetch(BASE + name);
  if (!res.ok) throw new Error('download ' + name);
  if (!res.body) return new Uint8Array(await res.arrayBuffer());
  const reader = res.body.getReader(), parts = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value); size += value.length; onBytes(value.length);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}

/** 모델을 받아 준비합니다. onProgress(0~1) */
export function load(onProgress) {
  if (!ready) {
    ready = (async () => {
      let got = 0;
      const tick = (n) => { got += n; if (onProgress) onProgress(Math.min(0.99, got / TOTAL)); };
      const ort = await import('./ort.wasm.min.mjs');
      ort.env.wasm.wasmPaths = BASE;
      ort.env.wasm.numThreads = 1;
      ort.env.wasm.proxy = true; // 화면이 멈추지 않게 별도 스레드에서 계산
      const [det, rec, keys] = await Promise.all([FILES.det, FILES.rec, FILES.keys].map((f) => download(f, tick)));
      const opt = { executionProviders: ['wasm'], graphOptimizationLevel: 'all' };
      return {
        ort,
        det: await ort.InferenceSession.create(det, opt),
        rec: await ort.InferenceSession.create(rec, opt),
        keys: [''].concat(new TextDecoder().decode(keys).split('\n'), [' '])
      };
    })();
    ready.catch(() => { ready = null; });
  }
  return ready;
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  return [c, ctx];
}

// 모델은 파랑·초록·빨강 순서, -1~1 값을 받습니다.
function toTensor(ort, ctx, w, h) {
  const px = ctx.getImageData(0, 0, w, h).data, n = w * h, out = new Float32Array(n * 3);
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    out[i] = px[p + 2] / 127.5 - 1;
    out[n + i] = px[p + 1] / 127.5 - 1;
    out[2 * n + i] = px[p] / 127.5 - 1;
  }
  return new ort.Tensor('float32', out, [1, 3, h, w]);
}

function hull(pts) {
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => {
    const h = [];
    for (const p of list) {
      while (h.length > 1 && cross(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop();
      h.push(p);
    }
    h.pop();
    return h;
  };
  return half(pts).concat(half(pts.slice().reverse()));
}

// 글자 덩어리를 감싸는 가장 작은 기울어진 사각형. angle은 가로변 방향(-45°~45°)
export function minRect(points) {
  const h = hull(points);
  let best = null;
  for (let i = 0; i < h.length; i++) {
    const a = h[i], b = h[(i + 1) % h.length];
    let t = Math.atan2(b[1] - a[1], b[0] - a[0]);
    t -= Math.round(t / (Math.PI / 2)) * (Math.PI / 2);
    const c = Math.cos(t), s = Math.sin(t);
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const [x, y] of h) {
      const u = x * c + y * s, v = y * c - x * s;
      if (u < x0) x0 = u; if (u > x1) x1 = u;
      if (v < y0) y0 = v; if (v > y1) y1 = v;
    }
    const area = (x1 - x0) * (y1 - y0);
    if (!best || area < best.area - 1e-6) {
      const u = (x0 + x1) / 2, v = (y0 + y1) / 2;
      best = { area, cx: u * c - v * s, cy: u * s + v * c, w: x1 - x0, h: y1 - y0, angle: t };
    }
  }
  return best;
}

export function findBoxes(prob, W, H) {
  const seen = new Uint8Array(W * H), stack = new Int32Array(W * H), boxes = [];
  for (let start = 0; start < prob.length; start++) {
    if (seen[start] || prob[start] <= PIXEL_T) continue;
    let top = 0, sum = 0, count = 0;
    const rows = new Map();
    stack[top++] = start; seen[start] = 1;
    while (top) {
      const i = stack[--top], x = i % W, y = (i - x) / W;
      sum += prob[i]; count++;
      const r = rows.get(y);
      if (!r) rows.set(y, [x, x]);
      else { if (x < r[0]) r[0] = x; if (x > r[1]) r[1] = x; }
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          const j = ny * W + nx;
          if (!seen[j] && prob[j] > PIXEL_T) { seen[j] = 1; stack[top++] = j; }
        }
      }
    }
    if (count < 12 || sum / count < BOX_T) continue;
    const pts = [];
    rows.forEach((r, y) => { pts.push([r[0], y], [r[1] + 1, y], [r[0], y + 1], [r[1] + 1, y + 1]); });
    const b = minRect(pts);
    if (Math.min(b.w, b.h) < 3) continue;
    const grow = (b.w * b.h * UNCLIP) / (2 * (b.w + b.h));
    b.w += grow * 2; b.h += grow * 2;
    boxes.push(b);
  }
  return boxes;
}

async function detect(m, src) {
  // 글자에 바짝 맞춰 자른 사진은 테두리 글자를 놓치기 쉬워 둘레에 여백을 둡니다.
  const pad = Math.round(Math.max(16, Math.min(src.width, src.height) * 0.12));
  const pw = src.width + pad * 2, ph = Math.max(src.height + pad * 2, Math.round(src.width / 5));
  const ox = pad, oy = Math.round((ph - src.height) / 2);
  let r = Math.min(pw, ph) < DET_MIN ? DET_MIN / Math.min(pw, ph) : 1;
  r = Math.min(r, DET_MAX / Math.max(pw, ph));
  const W = Math.max(32, Math.round(pw * r / 32) * 32), H = Math.max(32, Math.round(ph * r / 32) * 32);
  const [, one] = makeCanvas(1, 1);
  one.drawImage(src, 0, 0, 1, 1);
  const bg = one.getImageData(0, 0, 1, 1).data;
  const [, ctx] = makeCanvas(W, H);
  ctx.fillStyle = 'rgb(' + bg[0] + ',' + bg[1] + ',' + bg[2] + ')';
  ctx.fillRect(0, 0, W, H);
  const sx = W / pw, sy = H / ph;
  // 크게 줄일 때 획이 깨지지 않게 절반씩 줄입니다.
  let img = src;
  while (img.width * 0.5 > src.width * sx) {
    const [half, hctx] = makeCanvas(Math.round(img.width / 2), Math.round(img.height / 2));
    hctx.drawImage(img, 0, 0, half.width, half.height);
    img = half;
  }
  ctx.drawImage(img, ox * sx, oy * sy, src.width * sx, src.height * sy);
  const out = await m.det.run({ [m.det.inputNames[0]]: toTensor(m.ort, ctx, W, H) });
  return findBoxes(out[m.det.outputNames[0]].data, W, H)
    .map((b) => ({ cx: b.cx / sx - ox, cy: b.cy / sy - oy, w: b.w / sx, h: b.h / sy, angle: b.angle }));
}

function decode(m, data, steps, classes) {
  let text = '', sum = 0, n = 0, prev = 0;
  for (let t = 0; t < steps; t++) {
    let k = 0, best = -Infinity;
    for (let c = 0, p = t * classes; c < classes; c++, p++) if (data[p] > best) { best = data[p]; k = c; }
    if (k && k !== prev) { text += m.keys[k]; sum += best; n++; }
    prev = k;
  }
  return { text: text.trim(), score: n ? sum / n : 0 };
}

async function read(m, src, box) {
  const vertical = box.h > box.w * 1.5;
  const long = vertical ? box.h : box.w, short = vertical ? box.w : box.h;
  const k = REC_H / short, W = Math.min(REC_MAX_W, Math.max(16, Math.ceil(long * k)));
  const [, ctx] = makeCanvas(W, REC_H);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, W, REC_H);
  ctx.translate(W / 2, REC_H / 2);
  ctx.scale(W / long, k);
  ctx.rotate((vertical ? -Math.PI / 2 : 0) - box.angle);
  ctx.translate(-box.cx, -box.cy);
  ctx.drawImage(src, 0, 0);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const out = (await m.rec.run({ [m.rec.inputNames[0]]: toTensor(m.ort, ctx, W, REC_H) }))[m.rec.outputNames[0]];
  return Object.assign(decode(m, out.data, out.dims[1], out.dims[2]), { box, vertical });
}

// 위아래로 늘어선 금액이 세로글씨 한 덩어리로 잡힌 경우, 그 부분만 크게 보고 다시 나눕니다.
async function splitStack(m, src, box) {
  const side = box.w * 0.5, w = Math.round(box.w + side * 2), h = Math.round(box.h + side);
  const x = Math.round(box.cx - w / 2), y = Math.round(box.cy - h / 2);
  const [, ctx] = makeCanvas(w, h);
  ctx.drawImage(src, -x, -y);
  const rows = inkRows(ctx.getImageData(0, 0, w, h).data, w, h, Math.round(side * 0.6));
  const out = [];
  for (const [top, bottom] of rows) {
    const rh = (bottom - top) * 1.35;
    out.push(await read(m, src, { cx: box.cx, cy: y + (top + bottom) / 2, w: Math.max(box.w, rh), h: rh, angle: 0 }));
  }
  return out;
}

// 바탕과 다른 색이 있는 가로줄 구간을 찾습니다.
export function inkRows(px, w, h, edge) {
  const lum = (x, y) => { const p = (y * w + x) * 4; return px[p] * 0.3 + px[p + 1] * 0.59 + px[p + 2] * 0.11; };
  const range = [];
  for (let y = 0; y < h; y++) {
    let lo = 255, hi = 0;
    for (let x = edge; x < w - edge; x++) { const v = lum(x, y); if (v < lo) lo = v; if (v > hi) hi = v; }
    range.push(hi - lo);
  }
  const sorted = range.slice().sort((a, b) => a - b);
  const cut = (sorted[Math.floor(h * 0.1)] + sorted[Math.floor(h * 0.9)]) / 2;
  const rows = [];
  let start = -1;
  for (let y = 0; y <= h; y++) {
    const ink = y < h && range[y] > cut;
    if (ink && start < 0) start = y;
    if (!ink && start >= 0) { if (y - start > w * 0.12) rows.push([start, y]); start = -1; }
  }
  return rows;
}

const HAN = /[\u3400-\u9fff]/;
const PRICE_ONLY = /^(?:NT\s*)?(?:特大|大|中|小|L|M|S)?\s*[$＄]?\s*\d{1,3}(?:[,，]?\d{3})?\s*(?:元|圓|\/-)?(?:\s*[/／~～-]\s*[$＄]?\s*\d{2,4}\s*元?)*$/i;
const SIZES = /\s*((?:(?:特大|大|中|小|L|M|S)\s*[$＄]?\d{2,4}\s*元?\s*[/／、,，]?\s*){1,4})$/;
const TAIL = /^(.*[\u3400-\u9fff)）])\s*(?:NT)?[$＄.…·:：\s]*(\d{2,4})\s*元?$/i;

// "滷肉飯 小35 大50", "牛肉麵180"처럼 이름 뒤에 붙은 금액을 떼어 냅니다.
export function splitPrice(text) {
  let m = SIZES.exec(text);
  if (m && HAN.test(text.slice(0, m.index))) {
    return { zh: text.slice(0, m.index).trim(), price: m[1].match(/(?:特大|大|中|小|L|M|S)\s*[$＄]?\d+/g).map((s) => s.replace(/[$＄\s]/g, '').replace(/(\D+)/, '$1 ')).join(' / ') };
  }
  m = TAIL.exec(text);
  return m ? { zh: m[1].trim(), price: m[2] } : { zh: text, price: '' };
}

// 같은 줄의 이름과 금액을 묶어 읽는 순서대로 늘어놓습니다.
export function layout(words) {
  const flat = words.filter((w) => !w.vertical), tall = words.filter((w) => w.vertical);
  const angles = flat.filter((w) => w.box.w > w.box.h * 2).map((w) => w.box.angle).sort((a, b) => a - b);
  const t = angles.length ? angles[angles.length >> 1] : 0, c = Math.cos(t), s = Math.sin(t);
  const items = flat.map((w) => {
    const u = w.box.cx * c + w.box.cy * s, v = w.box.cy * c - w.box.cx * s;
    // 기울기가 자리마다 조금씩 달라서, 옆 글자까지의 높이는 그 글자 자신의 기울기로 잽니다.
    return { text: w.text, score: w.score, l: u - w.box.w / 2, r: u + w.box.w / 2, y: v, h: w.box.h, tilt: Math.tan(w.box.angle - t), wide: w.box.w > w.box.h * 2 };
  });
  const offset = (a, b) => {
    const am = (a.l + a.r) / 2, bm = (b.l + b.r) / 2;
    const tilt = a.wide ? a.tilt : b.wide ? b.tilt : 0;
    return Math.abs(b.y - a.y - tilt * (bm - am));
  };
  const names = [], prices = [];
  for (const it of items.sort((a, b) => a.l - b.l)) {
    if (PRICE_ONLY.test(it.text)) { prices.push(it); continue; }
    const prev = names.find((n) => it.l >= n.r - it.h * 0.5 && it.l - n.r < it.h * 0.7 && offset(n, it) < it.h * 0.4 && Math.abs(n.h - it.h) < it.h * 0.35);
    if (prev) { prev.text += ' ' + it.text; prev.r = it.r; prev.score = Math.min(prev.score, it.score); }
    else names.push(it);
  }
  const lines = names.map((n) => Object.assign(n, splitPrice(n.text)));
  for (const p of prices) {
    let best = null;
    for (const n of lines) {
      if (n.l > p.l || !HAN.test(n.zh) || offset(n, p) > Math.max(n.h, p.h) * 0.65) continue;
      if (!best || n.r > best.r) best = n;
    }
    if (best) { best.price = best.price ? best.price + ' / ' + p.text : p.text; best.score = Math.min(best.score, p.score); }
    else lines.push(Object.assign(p, { zh: p.text, price: '' }));
  }
  const med = lines.map((n) => n.h).sort((a, b) => a - b)[lines.length >> 1] || 1;
  lines.sort((a, b) => a.y - b.y);
  // 거의 같은 높이면 한 줄로 보고 왼쪽부터
  let row = 0, last = -Infinity;
  for (const n of lines) { if (n.y - last > med * 0.6) row++; n.row = row; last = n.y; }
  lines.sort((a, b) => a.row - b.row || a.l - b.l);
  const cols = tall.sort((a, b) => b.box.cx - a.box.cx || a.box.cy - b.box.cy).map((w) => Object.assign({ score: w.score }, splitPrice(w.text)));
  return cols.concat(lines).filter((n) => n.zh).map((n) => ({ zh: n.zh, price: n.price, sure: n.score >= SURE_SCORE }));
}

/** 사진(canvas)에서 글자를 읽어 [{ zh, price, sure }]로 돌려줍니다. */
export async function recognize(canvas, onProgress) {
  const m = await load();
  const boxes = await detect(m, canvas), words = [], stacks = [];
  for (let i = 0; i < boxes.length; i++) {
    const w = await read(m, canvas, boxes[i]);
    if (w.vertical && !/[\u3400-\u9fff]{2}/.test(w.text)) stacks.push(boxes[i]);
    else if (w.text && w.score >= MIN_SCORE) words.push(w);
    if (onProgress) onProgress((i + 1) / boxes.length);
  }
  for (const box of stacks) {
    for (const p of await splitStack(m, canvas, box)) {
      const known = words.some((w) => Math.abs(w.box.cy - p.box.cy) < p.box.h * 0.5 && Math.abs(w.box.cx - p.box.cx) < (w.box.w + p.box.w) * 0.4);
      if (p.text && p.score >= MIN_SCORE && !known) words.push(p);
    }
  }
  return layout(words);
}
