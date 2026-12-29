/* ============================================================
   gif.js — 브라우저에서 GIF 만들기 (무료, 서버·AI 안 씀)
   · 휴대폰으로 찍은 영상 → GIF, 숫자가 올라가는 GIF, 사진 2~6장 넘기는 GIF
   · 와디즈에 올릴 수 있게 10MB 이하로 자동 조절
   ============================================================ */
const Giffy = (() => {
  const LIMIT = 9.6 * 1048576;
  // 색 256개 고르기: 여러 장면에서 뽑은 색을 넓은 쪽부터 반으로 나눔
  function palette(frames, max) {
    const H = new Map(); for (const f of frames) for (let i = 0; i < f.length; i += 4 * 7) { const k = f[i] >> 3 << 10 | f[i + 1] >> 3 << 5 | f[i + 2] >> 3; H.set(k, (H.get(k) || 0) + 1); }
    const P = [...H].map(([k, n]) => [k >> 10 << 3 | 4, (k >> 5 & 31) << 3 | 4, (k & 31) << 3 | 4, n]); let B = [P];
    const span = b => { const r = [0, 1, 2].map(c => { let lo = 255, hi = 0; for (const p of b) { if (p[c] < lo) lo = p[c]; if (p[c] > hi) hi = p[c]; } return hi - lo; }), c = r.indexOf(Math.max(...r)); return [r[c], c]; };
    let Q = B.map(b => ({ b, s: span(b), n: b.reduce((a, p) => a + p[3], 0) }));
    while (Q.length < max) { let k = -1, best = 0; Q.forEach((q, i) => { const v = q.s[0] * Math.sqrt(q.n); if (q.b.length > 1 && v > best) { best = v; k = i; } }); if (k < 0) break; const q = Q[k], c = q.s[1]; q.b.sort((x, y) => x[c] - y[c]); let a = 0, m = 0; while (m < q.b.length - 2 && a + q.b[m][3] < q.n / 2) a += q.b[m++][3]; const A = q.b.slice(0, m + 1), C = q.b.slice(m + 1); Q.splice(k, 1, ...[A, C].filter(b => b.length).map(b => ({ b, s: span(b), n: b.reduce((x, p) => x + p[3], 0) }))); }
    return Q.map(({ b, n }) => [0, 1, 2].map(c => Math.round(b.reduce((a, p) => a + p[c] * p[3], 0) / n)));
  }
  function lzw(px, out) {
    const min = 8, CLR = 256, EOI = 257; let size = 9, next = 258, D = new Int32Array(4096 * 256).fill(-1), buf = 0, bits = 0, blk = []; const flush = () => { if (blk.length) { out.push(Uint8Array.of(blk.length), Uint8Array.from(blk)); blk = []; } };
    const put = c => { buf |= c << bits; bits += size; while (bits >= 8) { blk.push(buf & 255); buf >>>= 8; bits -= 8; if (blk.length === 255) flush(); } };
    out.push(Uint8Array.of(min)); put(CLR); let cur = px[0];
    for (let i = 1; i < px.length; i++) { const k = px[i], j = cur << 8 | k, e = D[j]; if (e >= 0) { cur = e; continue; } put(cur); if (next < 4096) { D[j] = next++; if (next > (1 << size) && size < 12) size++; } else { put(CLR); D.fill(-1); next = 258; size = 9; } cur = k; }
    put(cur); put(EOI); if (bits > 0) blk.push(buf & 255); flush(); out.push(Uint8Array.of(0));
  }
  // frames: [{ data: RGBA, ms }]
  async function encode(frames, w, h, onStep) {
    // 넓게 칠한 바탕색은 1도 안 틀리게 그대로 씀. 위아래 이미지와 이어 붙일 때 띠가 보이지 않게
    const EX = new Map(), f0 = frames[0].data; let nE = 0; for (let i = 0; i < f0.length; i += 4 * 5) { const k = f0[i] << 16 | f0[i + 1] << 8 | f0[i + 2]; EX.set(k, (EX.get(k) || 0) + 1); nE++; } const exact = [...EX].filter(([, n]) => n > nE * .02).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k]) => k), at = new Map(exact.map((k, i) => [k, i]));
    const pal = [...exact.map(k => [k >> 16, k >> 8 & 255, k & 255]), ...palette(frames.filter((_, i) => i % Math.max(1, Math.floor(frames.length / 6)) === 0).map(f => f.data), 255 - exact.length)]; while (pal.length < 256) pal.push([0, 0, 0]);
    const LUT = new Int16Array(32768).fill(-1), near = (r, g, b) => { const k = r >> 3 << 10 | g >> 3 << 5 | b >> 3; if (LUT[k] >= 0) return LUT[k]; let m = 1e9, n = 0; for (let i = 0; i < 255; i++) { const p = pal[i], d = (p[0] - r) ** 2 * 3 + (p[1] - g) ** 2 * 4 + (p[2] - b) ** 2 * 2; if (d < m) { m = d; n = i; } } return LUT[k] = n; };
    const u16 = v => [v & 255, v >> 8], out = [Uint8Array.from([71, 73, 70, 56, 57, 97, ...u16(w), ...u16(h), 0xf7, 0, 0, ...pal.flat(), 33, 255, 11, ...[...'NETSCAPE2.0'].map(c => c.charCodeAt(0)), 3, 1, 0, 0, 0])]; let prev = null;
    const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    for (let n = 0; n < frames.length; n++) {
      const d = frames[n].data, th = frames[n].th || 14, px = new Uint8Array(w * h);   // 255 = 앞 장면 그대로(투명) → 용량이 크게 줄어듦
      for (let i = 0, p = 0; i < px.length; i++, p += 4) { if (prev && Math.abs(d[p] - prev[p]) + Math.abs(d[p + 1] - prev[p + 1]) + Math.abs(d[p + 2] - prev[p + 2]) < th) { px[i] = 255; continue; } const ek = at.size ? at.get(d[p] << 16 | d[p + 1] << 8 | d[p + 2]) : undefined; if (ek !== undefined) { px[i] = ek; if (prev) { prev[p] = d[p]; prev[p + 1] = d[p + 1]; prev[p + 2] = d[p + 2]; } continue; } const t = (BAY[(i / w | 0) % 4 * 4 + i % w % 4] - 7.5) * .9; px[i] = near(Math.max(0, Math.min(255, d[p] + t)), Math.max(0, Math.min(255, d[p + 1] + t)), Math.max(0, Math.min(255, d[p + 2] + t))); if (prev) { prev[p] = d[p]; prev[p + 1] = d[p + 1]; prev[p + 2] = d[p + 2]; } }
      if (!prev) prev = new Uint8ClampedArray(d);
      out.push(Uint8Array.from([33, 249, 4, 5, ...u16(Math.round(frames[n].ms / 10)), 255, 0, 44, 0, 0, 0, 0, ...u16(w), ...u16(h), 0])); lzw(px, out); if (onStep) onStep((n + 1) / frames.length); if (n % 2) await new Promise(r => setTimeout(r));
    }
    out.push(Uint8Array.of(59)); return new Blob(out, { type: 'image/gif' });
  }
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
  // 용량을 넘으면 크기와 장면 수를 줄여 다시
  async function fit(make, onStep, sizes = [[720, 12], [640, 10], [540, 10], [480, 8], [400, 8]]) { for (const [w, fps] of sizes) { const r = await make(w, fps), b = await encode(r.frames, r.w, r.h, onStep); if (b.size <= LIMIT) return { blob: b, w: r.w, h: r.h }; } throw new Error('10MB 아래로 줄이지 못했어요. 더 짧게 잘라 주세요'); }
  const wait = (v, ev, ms = 8000) => new Promise((ok, no) => { const t = setTimeout(() => no(new Error('영상을 읽지 못했어요')), ms); v.addEventListener(ev, () => { clearTimeout(t); ok(); }, { once: true }); v.addEventListener('error', () => { clearTimeout(t); no(new Error('이 브라우저가 열 수 없는 영상이에요. MP4(H.264)로 바꿔 주세요')); }, { once: true }); });
  async function open(file) { const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; const u = URL.createObjectURL(file), p = wait(v, 'loadeddata', 15000); v.src = u; v.load(); try { await p; } catch (e) { URL.revokeObjectURL(u); throw e; } v.close = () => { URL.revokeObjectURL(u); v.removeAttribute('src'); v.load(); }; return v; }
  const seek = async (v, t) => { t = Math.min(t, Math.max(0, v.duration - .05)); if (Math.abs(v.currentTime - t) < .002) return; const p = wait(v, 'seeked'); v.currentTime = t; await p; };
  // o: { start, sec, ratio(세로/가로, 0이면 원본), speed }
  const fromVideo = (v, o, onStep) => fit(async (w, fps) => { const r = o.ratio || v.videoHeight / v.videoWidth, h = Math.round(w * r), [, x] = canvas(w, h), k = Math.max(w / v.videoWidth, h / v.videoHeight), sw = w / k, sh = h / k, sp = o.speed || 1, n = Math.max(2, Math.round(Math.min(o.sec, v.duration - o.start) / sp * fps)), frames = []; for (let i = 0; i < n; i++) { await seek(v, o.start + i * sp / fps); x.drawImage(v, (v.videoWidth - sw) / 2, (v.videoHeight - sh) / 2, sw, sh, 0, 0, w, h); frames.push({ data: x.getImageData(0, 0, w, h).data, ms: 1000 / fps }); } return { frames, w, h }; }, onStep);
  // 사진을 부드럽게 넘김 (쓰기 전→후, 색상 바꿔 보기)
  const fromPhotos = (imgs, o, onStep) => fit(async w => { const h = Math.round(w * (o.ratio || 1)), [, x] = canvas(w, h), frames = [], put = (im, a) => { const k = Math.max(w / im.width, h / im.height), sw = w / k, sh = h / k; x.globalAlpha = a; x.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, 0, 0, w, h); x.globalAlpha = 1; }; imgs.forEach((im, i) => { put(im, 1); frames.push({ data: x.getImageData(0, 0, w, h).data, ms: o.hold || 900 }); const nx = imgs[(i + 1) % imgs.length]; for (let s = 1; s < 5; s++) { put(im, 1); put(nx, s / 5); frames.push({ data: x.getImageData(0, 0, w, h).data, ms: 60 }); } }); return { frames, w, h }; }, onStep);
  // 사진 한 장에서 천천히 다가가기·물러나기.  a, b: Layout.crop 이 주는 [x, y, w, h]
  const fromZoom = (im, cropAt, a, b, o, onStep) => fit(async (w, fps) => { const h = Math.round(w * (o.ratio || 1)), [, x] = canvas(w, h), frames = [], A = cropAt(w, h, a), B = cropAt(w, h, b), n = Math.round((o.sec || 2.2) * fps); x.imageSmoothingQuality = 'high'; for (let i = 0; i <= n; i++) { const t = i / n, e = t * t * (3 - 2 * t), r = A.map((v, k) => v + (B[k] - v) * e); x.drawImage(im, ...r, 0, 0, w, h); frames.push({ data: x.getImageData(0, 0, w, h).data, ms: i === n ? 1300 : i ? 1000 / fps : 500 }); } return { frames, w, h }; }, onStep);
  // 숫자가 올라가는 GIF.  text: "12,500회" → 앞뒤 글자는 그대로 두고 숫자만 올림
  const countUp = (text, sub, o, onStep) => fit(async w => {
    const m = String(text).match(/^(\D*)([\d,]+(?:\.\d+)?)(.*)$/); if (!m) throw new Error('숫자가 들어 있어야 해요'); const v = +m[2].replace(/,/g, ''), dec = (m[2].split('.')[1] || '').length, h = Math.round(w * .62), [, x] = canvas(w, h), F = "'Noto Sans KR', sans-serif", frames = []; let sz = w * .2; x.font = `900 ${sz}px ${F}`; while (x.measureText(text).width > w * .86 && sz > 20) { sz -= 2; x.font = `900 ${sz}px ${F}`; }
    const N = 18; for (let i = 0; i <= N; i++) { const e = 1 - Math.pow(1 - i / N, 3), n = i === N ? m[2] : (v * e).toLocaleString('ko-KR', { minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: /,/.test(m[2]) }); x.fillStyle = o.bg; x.fillRect(0, 0, w, h); x.textAlign = 'center'; x.fillStyle = o.accent; x.font = `900 ${sz}px ${F}`; x.fillText(m[1] + n + m[3], w / 2, h * (sub ? .54 : .6)); if (sub) { x.fillStyle = o.ink; let q = w * .042; x.font = `500 ${q}px ${F}`; while (x.measureText(sub).width > w * .88 && q > 12) { q--; x.font = `500 ${q}px ${F}`; } x.fillText(sub, w / 2, h * .74); } frames.push({ data: x.getImageData(0, 0, w, h).data, ms: i === N ? 2200 : 70 }); } return { frames, w, h };
  }, onStep);
  // 움직이는 글자. make(폭) → { cv, x, frame(k, t, D) }  W: 저장할 폭. 용량이 넘으면 장면 수부터 줄여서 옆 조각과 폭을 맞춤
  const fromText = (make, fx, onStep, W) => fit(async (w, fps) => { const m = make(w), F = TextFX.frames(fx, fps), D = TextFX.secs(fx), frames = []; for (const f of F) { m.frame(fx.k, f.t, D); frames.push({ data: m.x.getImageData(0, 0, m.cv.width, m.cv.height).data, ms: f.ms }); } return { frames, w: m.cv.width, h: m.cv.height }; }, onStep, [...(W ? [[W, 12], [W, 10], [W, 8]] : []), [860, 12], [720, 12], [640, 10], [540, 10], [480, 8], [400, 8]]);
  return { fromZoom, fromText, open, fromVideo, fromPhotos, countUp, encode };
})();
