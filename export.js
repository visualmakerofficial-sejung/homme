/* ============================================================
   export.js — 페이지 전체를 PSD · PDF · 긴 이미지로 (전부 브라우저 안에서, 무료)
   · PSD: 단락마다 그룹 하나. 그룹 안에 바탕 · 도형 · 사진 · 강조 모양 · 글자를 따로. 글자는 고칠 수 있는 텍스트 레이어
   · PDF: A4 세로. 단락 중간에서 페이지를 나누지 않고, A4보다 긴 단락은 한 페이지에 들어가게 줄임
   · PNG: 단락을 차례로 이어 써서 큰 캔버스가 필요 없음 (휴대폰 캔버스 크기 제한을 피함)
   ============================================================ */
(function (root, make) { const m = make(); if (typeof module === 'object' && module.exports) module.exports = m; else root.Export = m; })(typeof self !== 'undefined' ? self : this, () => {
  const MAXPSD = 30000, MAXJPG = 65535;   // .psd 한 변의 한계 · JPG 한 변의 한계

  /* ---------- 글꼴 이름 (포토샵이 찾는 이름) ---------- */
  const WN = { 100: 'Thin', 200: 'ExtraLight', 300: 'Light', 400: 'Regular', 500: 'Medium', 600: 'SemiBold', 700: 'Bold', 800: 'ExtraBold', 900: 'Black' };
  const ODD = { 'Nanum Gothic': { 400: 'NanumGothic', 700: 'NanumGothicBold', 800: 'NanumGothicExtraBold' }, 'Nanum Myeongjo': { 400: 'NanumMyeongjo', 700: 'NanumMyeongjoBold', 800: 'NanumMyeongjoExtraBold' }, 'Nanum Pen Script': { 400: 'NanumPen-Regular' }, 'Nanum Brush Script': { 400: 'NanumBrush' } };
  const famOf = f => (/'([^']+)'/.exec(f || '') || [, 'Noto Sans KR'])[1], psName = (f, w) => { const n = famOf(f), o = ODD[n]; return o ? o[w] || o[400] : `${n.replace(/\s/g, '')}-${WN[w] || 'Regular'}`; };
  const rgb = c => { const m = /^#([0-9a-f]{6})$/i.exec(c || ''), q = /rgba?\(([^)]+)\)/.exec(c || ''); if (m) return { r: parseInt(m[1].slice(0, 2), 16), g: parseInt(m[1].slice(2, 4), 16), b: parseInt(m[1].slice(4), 16), a: 1 }; if (q) { const v = q[1].split(',').map(Number); return { r: v[0], g: v[1], b: v[2], a: v[3] === undefined ? 1 : v[3] }; } return { r: 0, g: 0, b: 0, a: 1 }; };

  /* ---------- PSD ---------- */
  // 높이가 30,000px 를 넘으면 단락 경계에서 파일을 나눔. 돌려주는 값: [[단락 번호…], …]
  function split(hs, max = MAXPSD) { const out = []; let n = max + 1; hs.forEach((h, i) => { if (n + h > max) { out.push([]); n = 0; } out[out.length - 1].push(i); n += h; }); return out; }
  // 단락 하나 → 그룹. o: { L, C, k, y(문서 안 세로 자리), name, draw(Layout.draw), tone(TextFX.tone) }
  function group(o) {
    const { L, C, k, y } = o, W = Math.round(L.w * k), H = Math.round(L.h * k), kids = [], cv = document.createElement('canvas');
    const shot = (only, part, b) => { o.draw(L, C, k, { canvas: cv, only, part, clear: true }); const x0 = Math.max(0, Math.floor(b.x * k)), y0 = Math.max(0, Math.floor(b.y * k)), x1 = Math.min(W, Math.ceil((b.x + b.w) * k)), y1 = Math.min(H, Math.ceil((b.y + b.h) * k)); return x1 <= x0 || y1 <= y0 ? null : { left: x0, top: y + y0, imageData: cv.getContext('2d').getImageData(x0, y0, x1 - x0, y1 - y0) }; };
    const add = (name, s, more) => { if (s) kids.push({ name, ...s, ...more }); }, all = { x: 0, y: 0, w: L.w, h: L.h }; let shapes = [];
    const flush = () => { if (shapes.length) { const S = shapes; add('도형', shot(e => S.includes(e), '', all)); shapes = []; } };
    { const c = rgb(L.bg), d = new Uint8ClampedArray(W * H * 4), p = new Uint32Array(d.buffer), q = new Uint8Array([c.r, c.g, c.b, 255]); p.fill(new Uint32Array(q.buffer)[0]); kids.push({ name: '바탕', left: 0, top: y, imageData: { width: W, height: H, data: d } }); }
    L.els.forEach(e => {
      if (e.k === 'r' || e.k === 'p' || e.k === 'g') return shapes.push(e); flush(); if (e.k === 'i') return add(e.n === 2 ? '사진 2' : '사진', shot(q => q === e, '', { x: e.x - 2, y: e.y - 2, w: e.w + 4, h: e.h + 4 }));
      const txt = e.lines.map(l => l.map(r => r.t).join('')); if (!txt.join('').trim()) return; const pad = e.size * .7, box = { x: e.x - pad, y: e.y - pad, w: e.w + pad * 2, h: e.h + pad * 2 };
      if (e.hs && e.hs !== 'color') add('강조 모양', shot(q => q === e, 'deco', box));
      const colOf = r => rgb(e.hs ? o.tone(e, r) : r.hl ? e.hl : e.color), F = { name: psName(e.font, e.weight) }, runs = []; e.lines.forEach((l, i) => { l.forEach(r => { if (r.t) runs.push({ length: r.t.length, c: colOf(r) }); }); if (i < e.lines.length - 1) { if (runs.length) runs[runs.length - 1].length++; else runs.push({ length: 1, c: rgb(e.color) }); } });
      const size = e.size * k, st = c => ({ font: F, fontSize: size, autoLeading: false, leading: e.size * e.lh * k, fillColor: { r: c.r, g: c.g, b: c.b }, autoKerning: true }), mid = e.align === 'center';
      const s = shot(q => q === e, 'text', box); if (s) add(txt.join(' ').trim().slice(0, 40), s, { text: { text: txt.join('\n'), transform: [1, 0, 0, 1, (mid ? e.x + e.w / 2 : e.x) * k, y + (e.y + e.size * (e.lh / 2 + .36)) * k], antiAlias: 'smooth', shapeType: 'point', style: st(runs[0].c), styleRuns: runs.map(r => ({ length: r.length, style: st(r.c) })), paragraphStyle: { justification: mid ? 'center' : 'left' } } });
    }); flush(); return { g: { name: o.name, opened: false, children: kids }, h: H, w: W };
  }
  // groups: [{ g, h, full: ImageData }] → .psd 바이트
  function psd(groups, lib) {
    const w = groups[0].w, h = groups.reduce((a, x) => a + x.h, 0), data = new Uint8ClampedArray(w * h * 4); let y = 0; groups.forEach(x => { data.set(x.full.data, y * w * 4); y += x.h; });
    return lib.writePsdUint8Array({ width: w, height: h, colorMode: 3, channels: 3, bitsPerChannel: 8, children: groups.map(x => x.g).reverse(), imageData: { width: w, height: h, data }, imageResources: { resolutionInfo: { horizontalResolution: 72, horizontalResolutionUnit: 'PPI', widthUnit: 'Inches', verticalResolution: 72, verticalResolutionUnit: 'PPI', heightUnit: 'Inches' } } }, { trimImageData: true, generateThumbnail: false });
  }

  /* ---------- PDF ---------- */
  const A4 = [595.28, 841.89], M = 22;
  // 단락 크기 [{ w, h }] → 페이지마다 놓을 자리. 단락은 절대 나누지 않음
  function pages(L) { const pw = A4[0] - M * 2, ph = A4[1] - M * 2, out = []; let left = 0; L.forEach((x, i) => { let w = pw, h = pw * x.h / x.w; if (h > ph) { w *= ph / h; h = ph; } if (!out.length || h > left + .01) { out.push([]); left = ph; } out[out.length - 1].push({ i, w, h, x: (A4[0] - w) / 2, y: M + left - h }); left -= h; }); return out; }
  function pdf(imgs, title) {   // imgs: [{ w, h, jpg: Uint8Array }]
    const E = new TextEncoder(), parts = [], pos = []; let n = 0; const put = b => { const u = typeof b === 'string' ? E.encode(b) : b; parts.push(u); n += u.length; }, obj = (id, head, body) => { pos[id] = n; put(`${id} 0 obj\n${head}`); if (body) { put('\nstream\n'); put(body); put('\nendstream'); } put('\nendobj\n'); };
    put('%PDF-1.4\n'); put(new Uint8Array([37, 226, 227, 207, 211, 10])); const P = pages(imgs), at = i => 4 + i, pg = j => 4 + imgs.length + j * 2, hex = t => 'FEFF' + Array.from({ length: t.length }, (_, i) => t.charCodeAt(i).toString(16).padStart(4, '0')).join('').toUpperCase(), f = v => v.toFixed(2);
    obj(1, '<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /DisplayDocTitle true >> >>'); obj(2, `<< /Type /Pages /Count ${P.length} /Kids [${P.map((_, j) => pg(j) + ' 0 R').join(' ')}] >>`); obj(3, `<< /Title <${hex(title)}> /Producer (VISUAL MAKER) >>`);
    imgs.forEach((x, i) => obj(at(i), `<< /Type /XObject /Subtype /Image /Width ${x.w} /Height ${x.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${x.jpg.length} >>`, x.jpg));
    P.forEach((L, j) => { const c = E.encode(L.map(q => `q ${f(q.w)} 0 0 ${f(q.h)} ${f(q.x)} ${f(q.y)} cm /I${q.i} Do Q`).join('\n')); obj(pg(j), `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4[0]} ${A4[1]}] /Resources << /XObject << ${L.map(q => `/I${q.i} ${at(q.i)} 0 R`).join(' ')} >> >> /Contents ${pg(j) + 1} 0 R >>`); obj(pg(j) + 1, `<< /Length ${c.length} >>`, c); });
    const x0 = n, N = pos.length; put(`xref\n0 ${N}\n0000000000 65535 f \n${pos.slice(1).map(v => String(v).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${N} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${x0}\n%%EOF\n`); return new Blob(parts, { type: 'application/pdf' });
  }

  /* ---------- PNG 이어 쓰기 ---------- */
  let TB = null; const crc = (a, c = 0xffffffff) => { if (!TB) { TB = new Uint32Array(256); for (let i = 0; i < 256; i++) { let v = i; for (let j = 0; j < 8; j++) v = v & 1 ? 0xedb88320 ^ v >>> 1 : v >>> 1; TB[i] = v; } } for (let i = 0; i < a.length; i++) c = TB[(c ^ a[i]) & 255] ^ c >>> 8; return c; };
  function chunk(type, d) { const o = new Uint8Array(d.length + 12), v = new DataView(o.buffer); v.setUint32(0, d.length); for (let i = 0; i < 4; i++) o[4 + i] = type.charCodeAt(i); o.set(d, 8); v.setUint32(d.length + 8, (crc(o.subarray(4, d.length + 8)) ^ 0xffffffff) >>> 0); return o; }
  // RGBA 줄들 → 필터를 먹인 RGB 줄. prev: 바로 윗줄 (단락이 바뀌어도 이어짐)
  function rows(d, w, h, prev) {
    const n = w * 3, out = new Uint8Array(h * (n + 1)), cur = new Uint8Array(n), T = [new Uint8Array(n), new Uint8Array(n), new Uint8Array(n)]; let up = prev || new Uint8Array(n);
    for (let y = 0; y < h; y++) {
      for (let x = 0, p = y * w * 4, q = 0; x < w; x++, p += 4) { cur[q++] = d[p]; cur[q++] = d[p + 1]; cur[q++] = d[p + 2]; } let s0 = 0, s1 = 0, s2 = 0;
      for (let i = 0; i < n; i++) { const v = cur[i], a = i > 2 ? cur[i - 3] : 0, b = up[i], c = i > 2 ? up[i - 3] : 0, e = a + b - c, pa = Math.abs(e - a), pb = Math.abs(e - b), pc = Math.abs(e - c), r = pa <= pb && pa <= pc ? a : pb <= pc ? b : c, f0 = v - a & 255, f1 = v - b & 255, f2 = v - r & 255; T[0][i] = f0; T[1][i] = f1; T[2][i] = f2; s0 += f0 < 128 ? f0 : 256 - f0; s1 += f1 < 128 ? f1 : 256 - f1; s2 += f2 < 128 ? f2 : 256 - f2; }
      const m = s1 <= s0 && s1 <= s2 ? 1 : s0 <= s2 ? 0 : 2, o = y * (n + 1); out[o] = [1, 2, 4][m]; out.set(T[m], o + 1); up = cur.slice();
    } return { out, last: up };
  }
  // next(i): i번째 단락의 ImageData
  async function png(w, h, count, next) {
    if (typeof CompressionStream === 'undefined') throw new Error('이 브라우저가 오래돼서 긴 PNG를 만들 수 없어요. 크롬을 최신으로 바꾸거나 JPG로 저장하세요'); const cs = new CompressionStream('deflate'), wr = cs.writable.getWriter(), rd = cs.readable.getReader(), out = [], drain = (async () => { for (;;) { const { done, value } = await rd.read(); if (done) return; out.push(chunk('IDAT', value)); } })(); drain.catch(() => {});
    let prev = null, got = 0; for (let i = 0; i < count; i++) { const g = await next(i); got += g.height; const r = rows(g.data, w, g.height, prev); prev = r.last; await wr.write(r.out); } if (got !== h) throw new Error('단락 높이가 맞지 않아요'); await wr.close(); await drain;
    const H = new Uint8Array(13), v = new DataView(H.buffer); v.setUint32(0, w); v.setUint32(4, h); H[8] = 8; H[9] = 2; return new Blob([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', H), ...out, chunk('IEND', new Uint8Array(0))], { type: 'image/png' });
  }
  return { MAXPSD, MAXJPG, psName, rgb, split, group, psd, pages, pdf, png };
});
