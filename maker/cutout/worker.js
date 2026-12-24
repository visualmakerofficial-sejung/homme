/* ============================================================
   cutout/worker.js — 브라우저 안에서 도는 제품 누끼 AI
   · 모델: ISNet general-use (Apache-2.0), 가중치만 8비트로 줄임
     (model-1~3.json 의 data 를 base64 로 풀어 이어 붙이면 ONNX 모델 파일)
   · 엔진: onnxruntime-web 1.22.0 (MIT)
   · 사진은 서버로 나가지 않음
   ============================================================ */
import * as ort from './ort.wasm.bundle.min.js';
const N = 1024;
let base = '', sess = null;

async function fetchAll(files, onBytes) {
  const out = [];
  for (const f of files) {
    const r = await fetch(new URL(f, base));
    if (!r.ok) throw new Error(`누끼 모델 파일을 못 불러왔어요 (${f} · ${r.status})`);
    const rd = r.body.getReader();
    for (;;) { const { done, value } = await rd.read(); if (done) break; out.push(value); onBytes(value.length); }
  }
  const u = new Uint8Array(out.reduce((s, c) => s + c.length, 0));
  let o = 0; for (const c of out) { u.set(c, o); o += c.length; }
  return u;
}
const TOTAL = 72152776; // 엔진 + 모델 바이트 합 (진행률용)
function unbase64(t) {
  const out = [], step = 4 << 20;
  for (let i = 0; i < t.length; i += step) { const b = atob(t.slice(i, i + step)), u = new Uint8Array(b.length); for (let k = 0; k < b.length; k++) u[k] = b.charCodeAt(k); out.push(u); }
  return out;
}
async function load(id) {
  let got = 0, last = -1;
  const onBytes = n => { got += n; const p = Math.min(100, Math.floor(got / TOTAL * 100)); if (p !== last) { last = p; postMessage({ id, step: 'load', p }); } };
  const wasm = await fetchAll(['ort-simd.wasm'], onBytes);
  const parts = [];
  for (const f of ['model-1.json', 'model-2.json', 'model-3.json']) parts.push(...unbase64(JSON.parse(new TextDecoder().decode(await fetchAll([f], onBytes))).data));
  const model = new Uint8Array(parts.reduce((s, c) => s + c.length, 0));
  let o = 0; for (const c of parts) { model.set(c, o); o += c.length; }
  ort.env.wasm.wasmPaths = { mjs: String(new URL('ort-simd.js', base)) };
  ort.env.wasm.wasmBinary = wasm.buffer;
  ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
  return ort.InferenceSession.create(model, { executionProviders: ['wasm'] });
}

// 가장 큰 덩어리의 1%도 안 되는 티끌 제거
function dropSpecks(m) {
  const lab = new Int32Array(N * N), size = [0], st = [];
  for (let s = 0; s < N * N; s++) {
    if (lab[s] || m[s] < 0.5) continue;
    const L = size.length; let c = 0; st.push(s); lab[s] = L;
    while (st.length) {
      const i = st.pop(), x = i % N; c++;
      if (x > 0 && !lab[i - 1] && m[i - 1] >= 0.1) { lab[i - 1] = L; st.push(i - 1); }
      if (x < N - 1 && !lab[i + 1] && m[i + 1] >= 0.1) { lab[i + 1] = L; st.push(i + 1); }
      if (i >= N && !lab[i - N] && m[i - N] >= 0.1) { lab[i - N] = L; st.push(i - N); }
      if (i < N * N - N && !lab[i + N] && m[i + N] >= 0.1) { lab[i + N] = L; st.push(i + N); }
    }
    size.push(c);
  }
  const big = Math.max(...size);
  for (let i = 0; i < N * N; i++) if (!lab[i] || size[lab[i]] < big * 0.01) m[i] = 0;
  return big / (N * N);
}

// 반투명 가장자리에 묻은 배경색을 안쪽 제품색으로 바꿈
function cleanEdges(d, W, H) {
  const R = Math.max(2, Math.round(Math.max(W, H) / 400)), src = new Uint8ClampedArray(d);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, a = src[i + 3];
    if (a === 0 || a > 247) continue;
    let r = 0, g = 0, b = 0, n = 0;
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      const j = (Y * W + X) * 4; if (src[j + 3] <= 247) continue;
      const w = 1 / (1 + dx * dx + dy * dy); r += src[j] * w; g += src[j + 1] * w; b += src[j + 2] * w; n += w;
    }
    if (n) { d[i] = r / n; d[i + 1] = g / n; d[i + 2] = b / n; }
  }
}

async function run({ id, bitmap }) {
  if (!sess) sess = load(id).catch(e => { sess = null; throw e; });
  const s = await sess;
  postMessage({ id, step: 'cut' });
  const W = bitmap.width, H = bitmap.height;
  const small = new OffscreenCanvas(N, N), sx = small.getContext('2d', { willReadFrequently: true });
  sx.fillStyle = '#fff'; sx.fillRect(0, 0, N, N); sx.imageSmoothingQuality = 'high'; sx.drawImage(bitmap, 0, 0, N, N);
  const p = sx.getImageData(0, 0, N, N).data, t = new Float32Array(3 * N * N);
  for (let i = 0; i < N * N; i++) { t[i] = p[i * 4] / 255 - .5; t[N * N + i] = p[i * 4 + 1] / 255 - .5; t[2 * N * N + i] = p[i * 4 + 2] / 255 - .5; }
  const res = await s.run({ [s.inputNames[0]]: new ort.Tensor('float32', t, [1, 3, N, N]) });
  const m = Float32Array.from(res[s.outputNames[0]].data);
  let peak = 0; for (const v of m) if (v > peak) peak = v;
  if (peak < 0.5) throw new Error('사진에서 제품을 찾지 못했어요');
  for (let i = 0; i < m.length; i++) m[i] = Math.max(0, Math.min(1, (m[i] / peak - 0.08) / 0.84));
  const cover = dropSpecks(m);
  if (cover < 0.002) throw new Error('사진에서 제품을 찾지 못했어요');
  if (cover > 0.985) throw new Error('제품이 화면을 꽉 채워서 배경을 구분하지 못했어요');
  const md = new ImageData(N, N); for (let i = 0; i < N * N; i++) md.data[i * 4 + 3] = m[i] * 255;
  sx.putImageData(md, 0, 0);
  const cv = new OffscreenCanvas(W, H), c = cv.getContext('2d', { willReadFrequently: true });
  c.drawImage(bitmap, 0, 0); bitmap.close();
  c.globalCompositeOperation = 'destination-in'; c.imageSmoothingQuality = 'high'; c.drawImage(small, 0, 0, W, H);
  const img = c.getImageData(0, 0, W, H); cleanEdges(img.data, W, H); c.putImageData(img, 0, 0);
  postMessage({ id, step: 'done', blob: await cv.convertToBlob({ type: 'image/png' }) });
}
let chain = Promise.resolve();
onmessage = e => {
  base = e.data.base;
  chain = chain.then(() => run(e.data)).catch(err => postMessage({ id: e.data.id, step: 'error', message: err && err.message || String(err) }));
};
