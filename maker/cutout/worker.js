/* ============================================================
   cutout/worker.js — 브라우저 안에서 도는 제품 누끼 AI
   · 모델: ISNet general-use (Apache-2.0), 가중치만 8비트로 줄임
     (model-1~3.json 의 data 를 base64 로 풀어 이어 붙이면 ONNX 모델 파일)
   · 엔진: onnxruntime-web 1.22.0 (MIT)
   · 사진은 서버로 나가지 않음
   ============================================================ */
import * as ort from './ort.wasm.bundle.min.js';
let N = 1024, base = '', sess = null, sessN = 0;   // N: 모델 입력 크기. 휴대폰은 640 (메모리가 절반 아래, 제품 전체 사진은 결과가 거의 같음)

// code: 화면이 이유와 다음 할 일을 고르는 데 씀 (photoin.js)
const bad = (code, msg) => Object.assign(new Error(msg), { code }), nap = ms => new Promise(r => setTimeout(r, ms));
const TOTAL = 72152776, MODEL = [20400090, 20400090, 20142342], WASM = 11210254; // 엔진 + 모델 바이트 (진행률·메모리 크기용)
// 파일 하나를 받아 조각마다 sink 로 넘김. 끊기거나 서버가 잠깐 답을 못 하면 세 번까지 다시 받음
async function stream(f, sink, progress) {
  for (let k = 0; ; k++) {
    let n = 0;
    try {
      const r = await fetch(new URL(f, base), k ? { cache: 'reload' } : {}).catch(() => { throw bad('NET', '누끼 AI 파일을 받지 못했어요'); });
      if (!r.ok) throw bad(r.status === 404 ? 'MISSING' : 'SERVER', `누끼 AI 파일을 받지 못했어요 (응답 ${r.status})`);
      const put = sink(), rd = r.body.getReader();
      for (;;) { const { done, value } = await rd.read().catch(() => { throw bad('NET', '누끼 AI 파일을 받다가 연결이 끊겼어요'); }); if (done) break; n += value.length; put(value); progress(n); }
      put(null); return;
    } catch (e) { progress(0); if (e.code === 'MISSING' || k >= 2) throw e; await nap(1000 * (k + 1)); }
  }
}
// {"format": "...", "data": "base64"} 를 글자로 만들지 않고 바로 바이트로. 메모리를 모델 크기만큼만 씀
const B64 = new Uint8Array(256).fill(255); 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'.split('').forEach((c, i) => { B64[c.charCodeAt(0)] = i; });
function decoder(out, from, done) {
  let head = '', on = false, end = false, o = from, acc = 0, bits = 0;
  return u => {
    if (!u) { if (!on || !end) throw bad('NET', '누끼 AI 파일이 덜 받아졌어요'); done(o); return; } let i = 0;
    if (!on) { for (; i < u.length && !on; i++) { head += String.fromCharCode(u[i]); if (/"data"\s*:\s*"$/.test(head)) on = true; if (head.length > 400) throw bad('SERVER', '누끼 AI 파일이 이상해요'); } }
    if (!end) for (; i < u.length; i++) { const c = u[i]; if (c === 34) { end = true; break; } const v = B64[c]; if (v === 255) continue; acc = (acc << 6 | v) & 0xffffff; bits += 6; if (bits >= 8) { bits -= 8; out[o++] = acc >> bits & 255; } }
  };
}
async function load(id) {
  const part = [0, 0, 0, 0]; let last = -1; const prog = k => n => { part[k] = n; const p = Math.min(100, Math.floor((part[0] + part[1] + part[2] + part[3]) / TOTAL * 100)); if (p !== last) { last = p; postMessage({ id, step: 'load', p }); } };
  let wasm = null; await stream('ort-simd.wasm', () => { const b = new Uint8Array(WASM + 65536); let o = 0; return v => { if (!v) { wasm = b.slice(0, o); return; } if (o + v.length > b.length) throw bad('SERVER', '누끼 AI 파일이 이상해요'); b.set(v, o); o += v.length; }; }, prog(0));
  let model = new Uint8Array(Math.ceil((MODEL[0] + MODEL[1] + MODEL[2]) * .75) + 8), at = 0;
  for (let k = 0; k < 3; k++) { let to = at; await stream(`model-${k + 1}.json`, () => decoder(model, at, o => { to = o; }), prog(k + 1)); at = to; }
  resize(model); postMessage({ id, step: 'start' });
  ort.env.wasm.wasmPaths = { mjs: String(new URL('ort-simd.js', base)) };
  ort.env.wasm.wasmBinary = wasm.buffer; wasm = null;
  ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
  try { return await ort.InferenceSession.create(model.subarray(0, at), { executionProviders: ['wasm'], ...OPT }); }
  catch (e) { throw bad(/simd|compile|unsupported/i.test(e && e.message) ? 'OLD' : 'MEMORY', '누끼 AI를 켜지 못했어요'); } finally { model = null; }
}
// 모델 안에 1024 로 적힌 크기들의 자리. 다른 크기로 돌릴 때 이 값만 바꿈
const DIM = [45706448,45706453,45706490,45706495], SIZES = [[45704160,1024],[45704168,1024],[45704031,1024],[45704039,1024],[45705477,1024],[45705485,1024],[45703970,1024],[45703978,1024],[45705213,1024],[45705221,1024],[45704417,1024],[45704425,1024],[45705799,64],[45705807,64],[45704288,128],[45704296,128],[45705672,256],[45705680,256],[45705017,512],[45705025,512],[45706193,32],[45706201,32],[45704551,32],[45704559,32],[45704754,64],[45704762,64],[45704957,128],[45704965,128],[45705152,256],[45705160,256],[45705348,512],[45705356,512],[45704356,32],[45704364,32],[45704890,64],[45704898,64],[45705416,128],[45705424,128],[45704099,256],[45704107,256],[45703909,512],[45703917,512],[45705544,32],[45705552,32],[45705739,64],[45705747,64],[45705934,128],[45705942,128],[45706135,256],[45706143,256],[45706261,32],[45706269,32],[45705612,64],[45705620,64],[45704619,128],[45704627,128],[45705867,256],[45705875,256],[45706328,32],[45706336,32],[45706001,64],[45706009,64],[45706068,128],[45706076,128],[45704228,32],[45704236,32],[45704687,64],[45704695,64],[45705281,128],[45705289,128],[45706395,32],[45706403,32],[45704484,64],[45704492,64],[45705085,32],[45705093,32],[45704822,64],[45704830,64]];
function resize(m) { if (N === 1024) return; DIM.forEach(p => { m[p] = N >> 7; }); const v = new DataView(m.buffer); SIZES.forEach(([p, n]) => v.setBigInt64(p, BigInt(n * N / 1024), true)); }
// 메모리를 미리 크게 잡지 않게
const OPT = { enableCpuMemArena: false, enableMemPattern: false, graphOptimizationLevel: 'all' };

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

async function run({ id, bitmap, n }) {
  n = n === 640 ? 640 : 1024; if (sess && sessN !== n) { const old = await sess; sess = null; await old.release(); } N = sessN = n;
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
  if (peak < 0.5) throw bad('NOTHING', '사진에서 제품을 찾지 못했어요');
  for (let i = 0; i < m.length; i++) m[i] = Math.max(0, Math.min(1, (m[i] / peak - 0.08) / 0.84));
  const cover = dropSpecks(m);
  if (cover < 0.002) throw bad('NOTHING', '사진에서 제품을 찾지 못했어요');
  if (cover > 0.985) throw bad('FULL', '제품이 화면을 꽉 채워서 배경을 구분하지 못했어요');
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
  chain = chain.then(() => run(e.data)).catch(err => postMessage({ id: e.data.id, step: 'error', message: err && err.message || String(err), code: err && err.code || (/memory|alloc|RangeError|bad_alloc/i.test(String(err && err.name) + String(err && err.message || err)) || typeof err === 'number' ? 'MEMORY' : 'CRASH') }));
};
