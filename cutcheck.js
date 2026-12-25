/* ============================================================
   cutcheck.js — 만든 뒤 브라우저에서 하는 무료 점검 (외부 API 안 씀)
   · compare: 컷끼리 얼마나 비슷한지 (색 분포 + 화면 배치 + 윤곽)
   · measure: 명암 폭·세트 색 통일·날아간 하이라이트 (화보 기준 범위와 비교)
   · motion : 영상 속에서 실제로 뭔가 움직이는지, 카메라(팬·줌)만 움직이는지
   ============================================================ */
const CutCheck = (() => {
  const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  function pixels(img, w, h) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true });
    x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, w, h); return x.getImageData(0, 0, w, h).data;
  }
  function hsv(r, g, b) { const M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m; let h = 0; if (d) h = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, M ? d / M : 0, M / 255]; }
  const lum = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;

  async function features(src) {
    const img = typeof src === 'string' ? await load(src) : src, W = 12, H = 15, d = pixels(img, W, H), n = W * H;
    const lay = new Float32Array(n * 3), L = new Float32Array(n);
    for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) lay[i * 3 + k] = d[i * 4 + k] / 255; L[i] = lum(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]) / 255; }
    const grad = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; grad.push(x < W - 1 ? L[i + 1] - L[i] : 0, y < H - 1 ? L[i + W] - L[i] : 0); }
    // 색 분포: 유채색 12색상×2명도 + 무채색 5단계
    const p = pixels(img, 60, 75), hist = new Float32Array(29); let t = 0;
    for (let i = 0; i < p.length; i += 4) { const [h, s, v] = hsv(p[i], p[i + 1], p[i + 2]); const b = s < 0.14 || v < 0.12 ? 24 + Math.min(4, Math.floor(v * 5)) : (Math.floor(((h + 15) % 360) / 30)) * 2 + (v > 0.6 ? 1 : 0); hist[b]++; t++; }
    for (let i = 0; i < 29; i++) hist[i] /= t;
    return { lay, grad, hist };
  }
  // 0(완전히 다름) ~ 1(같은 그림)
  function similarity(a, b) {
    let d = 0; for (let i = 0; i < a.lay.length; i++) d += Math.abs(a.lay[i] - b.lay[i]); const lay = Math.max(0, 1 - d / a.lay.length / 0.33);
    let h = 0; for (let i = 0; i < 29; i++) h += Math.min(a.hist[i], b.hist[i]);
    let ab = 0, aa = 0, bb = 0; for (let i = 0; i < a.grad.length; i++) { ab += a.grad[i] * b.grad[i]; aa += a.grad[i] ** 2; bb += b.grad[i] ** 2; } const g = Math.max(0, ab / (Math.sqrt(aa * bb) || 1));
    return { score: 0.4 * lay + 0.35 * h + 0.25 * g, lay, hist: h, edge: g };
  }
  const NEAR = 0.60;   // 이 이상이면 '비슷한 컷'. 2026-12 생성 컷 18장·화보 컷 16장으로 맞춤: 같은 색 세트만 반복한 컷들이 0.60~0.73, 화보끼리는 거의 0.62 아래

  async function measure(src) {
    const img = typeof src === 'string' ? await load(src) : src, d = pixels(img, 200, Math.round(200 * img.height / img.width)), n = d.length / 4;
    const L = new Float32Array(n), hue = new Float64Array(36); let sat = 0, hw = 0, hot = 0;
    for (let i = 0; i < n; i++) { const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2]; L[i] = lum(r, g, b); if (r > 252 && g > 252 && b > 252) hot++; const [h, s, v] = hsv(r, g, b), w = s * v; sat += w; if (s > 0.12) { hue[Math.floor(h / 10) % 36] += w; hw += w; } }
    const o = Float32Array.from(L).sort(), q = p => o[Math.floor(p * (n - 1))]; let best = 0;
    for (let i = 0; i < 36; i++) { let s = 0; for (let k = 0; k < 7; k++) s += hue[(i + k) % 36]; best = Math.max(best, s); }
    return { range: Math.round(q(0.98) - q(0.02)), hueFocus: hw ? best / hw : 1, colorful: sat / n, hot: hot / n };
  }

  /* 영상: 앞 프레임을 이동·확대해서 뒤 프레임에 맞춰 보고, 그래도 남는 차이 = 피사체·소재의 실제 움직임 */
  function gray(src, w, h) { const d = pixels(src, w, h), g = new Float32Array(w * h); for (let i = 0; i < g.length; i++) g[i] = lum(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]); return g; }
  function residual(a, b, w, h, s, tx, ty) {
    let e = 0, n = 0; const m = 5;
    for (let y = m; y < h - m; y++) for (let x = m; x < w - m; x++) {
      const u = (x - w / 2) * s + w / 2 + tx, v = (y - h / 2) * s + h / 2 + ty; if (u < 0 || v < 0 || u >= w - 1 || v >= h - 1) continue;
      const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, k = j * w + i;
      e += Math.abs((a[k] * (1 - fu) + a[k + 1] * fu) * (1 - fv) + (a[k + w] * (1 - fu) + a[k + w + 1] * fu) * fv - b[y * w + x]); n++;
    }
    return n ? e / n : 1e9;
  }
  function align(a, b, w, h) {
    let p = [1, 0, 0], best = residual(a, b, w, h, 1, 0, 0); const raw = best;
    for (const [ds, dt] of [[0.04, 3], [0.02, 1.5], [0.01, 0.75], [0.005, 0.35]]) for (let go = true, k = 0; go && k < 12; k++) {
      go = false; const c = p; for (const [i, d] of [[0, ds], [0, -ds], [1, dt], [1, -dt], [2, dt], [2, -dt]]) { const t = c.slice(); t[i] += d; const r = residual(a, b, w, h, ...t); if (r < best - 1e-4) { best = r; p = t; go = true; } }
    }
    return { raw, left: best, move: p };
  }
  function judge(frames, w, h) {
    let raw = 0, left = 0; const rows = [];
    for (let i = 1; i < frames.length; i++) { const r = align(frames[i - 1], frames[i], w, h); raw += r.raw; left += r.left; rows.push(r); }
    raw /= rows.length; left /= rows.length;
    const kind = raw < 1.2 ? 'still' : left < 1.6 || (left < 3 && left / raw < 0.3) ? 'camera' : 'alive';
    return { kind, raw, left, peak: Math.max(...rows.map(r => r.left)) };
  }
  async function motion(url, from, sec) {
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url;
    await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(new Error('영상을 읽지 못했어요')); });
    const N = 9, end = Math.min(v.duration - 0.05, from + sec), w = 80, h = Math.round(80 * v.videoHeight / v.videoWidth), fr = [];
    const sheet = document.createElement('canvas'), tw = 300, th = Math.round(tw * v.videoHeight / v.videoWidth); sheet.width = tw * 3; sheet.height = th * 3; const x = sheet.getContext('2d');
    for (let i = 0; i < N; i++) { await new Promise(ok => { v.onseeked = ok; v.currentTime = from + (end - from) * i / (N - 1) + 0.001; }); fr.push(gray(v, w, h)); x.drawImage(v, (i % 3) * tw, Math.floor(i / 3) * th, tw, th); }
    return { ...judge(fr, w, h), sheet: sheet.toDataURL('image/jpeg', 0.9), width: v.videoWidth, height: v.videoHeight, duration: v.duration };
  }
  return { features, similarity, measure, motion, judge, gray, NEAR };
})();
