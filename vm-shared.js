/* ============================================================
   vm-shared.js — 누끼 연출 · 제품 영상 화면이 같이 쓰는 도구
   ============================================================ */
const VM = (() => {
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const safeName = s => (s || '').replace(/[\\/:*?"<>|\s]+/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '').slice(0, 40);
  function loadImg(src) { return new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; }); }
  function fileToDataURL(f) { return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(f); }); }
  function toast(msg) {
    let t = document.getElementById('vmToast');
    if (!t) { t = document.createElement('div'); t.id = 'vmToast'; t.style.cssText = 'pointer-events:none;position:fixed;left:50%;bottom:28px;transform:translateX(-50%);background:#221c19;color:#fff;font-size:13px;padding:10px 16px;border-radius:10px;z-index:999;opacity:0;transition:.2s;max-width:90vw'; document.body.appendChild(t); }
    t.textContent = msg; t.style.opacity = '1'; clearTimeout(t._h); t._h = setTimeout(() => { t.style.opacity = '0'; }, 2600);
  }
  function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

  async function shrink(dataURL, max) {
    const img = await loadImg(dataURL);
    const sc = Math.min(1, max / Math.max(img.width, img.height));
    if (sc === 1) return dataURL;
    const cv = document.createElement('canvas'); cv.width = Math.round(img.width * sc); cv.height = Math.round(img.height * sc);
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
    return cv.toDataURL('image/png');
  }
  // 참조로 보낼 사진: 여러 장을 보내도 가볍게 JPEG로 (투명한 곳은 흰색)
  async function refJpeg(dataURL, max = 1536) {
    const img = await loadImg(dataURL), sc = Math.min(1, max / Math.max(img.width, img.height)), cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(img.width * sc)); cv.height = Math.max(1, Math.round(img.height * sc));
    const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(img, 0, 0, cv.width, cv.height);
    return cv.toDataURL('image/jpeg', 0.92);
  }
  // 투명 여백 자르기 + 투명 배경 판정
  async function prepCutout(dataURL) {
    const img = await loadImg(dataURL);
    const MAX = 3000;
    const sc = Math.min(1, MAX / Math.max(img.width, img.height));
    const W = Math.round(img.width * sc), H = Math.round(img.height * sc);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d'); ctx.drawImage(img, 0, 0, W, H);
    const d = ctx.getImageData(0, 0, W, H).data;
    let minX = W, minY = H, maxX = -1, maxY = -1, clear = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const a = d[(y * W + x) * 4 + 3];
      if (a < 250) clear++;
      if (a > 12) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
    }
    const transparent = clear / (W * H) > 0.02;
    let src = dataURL, w = img.width, h = img.height;
    if (transparent && maxX > minX && maxY > minY) {
      const pad = Math.round(Math.max(maxX - minX, maxY - minY) * 0.02);
      const x0 = Math.max(0, minX - pad), y0 = Math.max(0, minY - pad);
      const x1 = Math.min(W, maxX + pad + 1), y1 = Math.min(H, maxY + pad + 1);
      const c2 = document.createElement('canvas'); c2.width = x1 - x0; c2.height = y1 - y0;
      c2.getContext('2d').drawImage(cv, x0, y0, c2.width, c2.height, 0, 0, c2.width, c2.height);
      src = c2.toDataURL('image/png'); w = c2.width; h = c2.height;
    }
    return { src, w, h, transparent, ref: await shrink(src, 2048) };
  }
  // 흰 배경 간이 제거 (가장자리에서 연결된 밝은 픽셀)
  async function removeWhiteBg(dataURL) {
    const img = await loadImg(dataURL);
    const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
    const ctx = cv.getContext('2d'); ctx.drawImage(img, 0, 0);
    const id = ctx.getImageData(0, 0, cv.width, cv.height), d = id.data, W = cv.width, H = cv.height;
    const seen = new Uint8Array(W * H), st = [];
    const bright = i => d[i * 4] > 232 && d[i * 4 + 1] > 232 && d[i * 4 + 2] > 232;
    for (let x = 0; x < W; x++) { st.push(x, (H - 1) * W + x); }
    for (let y = 0; y < H; y++) { st.push(y * W, y * W + W - 1); }
    while (st.length) {
      const i = st.pop(); if (seen[i] || !bright(i)) continue; seen[i] = 1; d[i * 4 + 3] = 0;
      const x = i % W, y = (i / W) | 0;
      if (x > 0) st.push(i - 1); if (x < W - 1) st.push(i + 1); if (y > 0) st.push(i - W); if (y < H - 1) st.push(i + W);
    }
    ctx.putImageData(id, 0, 0);
    return cv.toDataURL('image/png');
  }
  /* ---------- 제품 누끼 AI (cutout/worker.js · 브라우저 안에서 실행) ---------- */
  let cutW = null, cutSeq = 0; const cutJobs = new Map();
  function cutFail(msg) { cutJobs.forEach(j => j.no(new Error(msg))); cutJobs.clear(); if (cutW) cutW.terminate(); cutW = null; }
  function cutWorker() {
    if (cutW) return cutW;
    cutW = new Worker(new URL('cutout/worker.js', document.baseURI), { type: 'module' });
    cutW.onerror = e => cutFail('누끼 AI를 시작하지 못했어요' + (e.message ? ` (${e.message})` : ''));
    cutW.onmessage = async ({ data: m }) => {
      const j = cutJobs.get(m.id); if (!j) return;
      if (m.step === 'done') { cutJobs.delete(m.id); fileToDataURL(m.blob).then(j.ok, j.no); }
      else if (m.step === 'error') { cutJobs.delete(m.id); j.no(new Error(m.message)); }
      else if (j.onStep) j.onStep(m);
    };
    return cutW;
  }
  // 사진(dataURL) → 제품만 남긴 투명 PNG(dataURL)
  async function cutout(dataURL, onStep) {
    const img = await loadImg(dataURL), sc = Math.min(1, 3000 / Math.max(img.width, img.height));
    const cv = document.createElement('canvas'); cv.width = Math.round(img.width * sc); cv.height = Math.round(img.height * sc);
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
    const bitmap = await createImageBitmap(cv), id = ++cutSeq;
    return new Promise((ok, no) => {
      cutJobs.set(id, { ok, no, onStep });
      try { cutWorker().postMessage({ id, bitmap, base: String(new URL('cutout/', document.baseURI)) }, [bitmap]); }
      catch (e) { cutJobs.delete(id); no(e); }
    });
  }
  // 대표색 2개
  async function pickColors(dataURL) {
    const img = await loadImg(dataURL);
    const cv = document.createElement('canvas'); const s = 64; cv.width = s; cv.height = s;
    const ctx = cv.getContext('2d'); ctx.drawImage(img, 0, 0, s, s);
    const d = ctx.getImageData(0, 0, s, s).data, bins = {};
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 200) continue;
      const k = `${d[i] >> 5},${d[i + 1] >> 5},${d[i + 2] >> 5}`;
      (bins[k] = bins[k] || { n: 0, r: 0, g: 0, b: 0 }); bins[k].n++; bins[k].r += d[i]; bins[k].g += d[i + 1]; bins[k].b += d[i + 2];
    }
    const top = Object.values(bins).sort((a, b) => b.n - a.n).map(b => [b.r / b.n, b.g / b.n, b.b / b.n]);
    const hex = c => '#' + c.map(x => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('');
    const c1 = top[0] || [232, 85, 58];
    const c2 = top.find(c => Math.abs(c[0] - c1[0]) + Math.abs(c[1] - c1[1]) + Math.abs(c[2] - c1[2]) > 90) || c1.map(x => x + (255 - x) * 0.7);
    return [hex(c1), hex(c2)];
  }
  function shade(hex, k) {
    const n = parseInt(String(hex).slice(1), 16); const r = n >> 16, g = (n >> 8) & 255, bl = n & 255;
    const m = x => Math.round(x + (255 - x) * k);
    return `rgb(${m(r)},${m(g)},${m(bl)})`;
  }
  // 배경 위에 누끼 합성 (접지 그림자 포함). anchor: {cx, by|cy, h}, top: 탑뷰
  async function composite(plateURL, cutoutURL, anchor, top) {
    const plate = await loadImg(plateURL);
    const prod = await loadImg(cutoutURL);
    const W = plate.width, H = plate.height;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    ctx.drawImage(plate, 0, 0, W, H);
    const a = anchor || { cx: 0.5, by: 0.78, h: 0.5 };
    let ph = H * a.h, pw = ph * prod.width / prod.height;
    const maxW = W * (top ? 0.62 : 0.6);
    if (pw > maxW) { pw = maxW; ph = pw * prod.height / prod.width; }
    const x = W * a.cx - pw / 2;
    const y = top ? H * (a.cy || 0.5) - ph / 2 : H * a.by - ph;
    if (top) {
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.28)'; ctx.shadowBlur = W * 0.03; ctx.shadowOffsetX = W * 0.006; ctx.shadowOffsetY = W * 0.01;
      ctx.drawImage(prod, x, y, pw, ph); ctx.restore();
    } else {
      const gy = y + ph;
      const g = ctx.createRadialGradient(W * a.cx, gy, 1, W * a.cx, gy, pw * 0.6);
      g.addColorStop(0, 'rgba(0,0,0,0.42)'); g.addColorStop(0.45, 'rgba(0,0,0,0.16)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.save(); ctx.translate(W * a.cx, gy); ctx.scale(1, 0.12); ctx.translate(-W * a.cx, -gy);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(W * a.cx + pw * 0.06, gy, pw * 0.6, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.22)'; ctx.shadowBlur = W * 0.025; ctx.shadowOffsetX = W * 0.012; ctx.shadowOffsetY = W * 0.004;
      ctx.drawImage(prod, x, y, pw, ph); ctx.restore();
    }
    return cv.toDataURL('image/png');
  }

  /* ---------- ZIP (무압축) ---------- */
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u8) { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function dataURLBytes(d) { const b = atob(d.split(',')[1]); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function makeZip(files) {
    const enc = new TextEncoder(); const parts = []; const central = []; let off = 0;
    files.forEach(f => {
      const name = enc.encode(f.name), data = f.data, crc = crc32(data);
      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true);
      lh.setUint32(14, crc, true); lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true); lh.setUint16(26, name.length, true);
      parts.push(new Uint8Array(lh.buffer), name, data);
      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true);
      ch.setUint32(16, crc, true); ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true); ch.setUint16(28, name.length, true); ch.setUint32(42, off, true);
      central.push(new Uint8Array(ch.buffer), name);
      off += 30 + name.length + data.length;
    });
    const csize = central.reduce((s, p) => s + p.length, 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, csize, true); end.setUint32(16, off, true);
    return new Blob([...parts, ...central, new Uint8Array(end.buffer)], { type: 'application/zip' });
  }
  // 저장: claude.ai 안에서는 브라우저 다운로드가 막혀 있어 전용 저장 기능을 씀
  async function downloadBlob(blob, name) {
    if (window.claude && claude.use) {
      const dl = await claude.use('downloads');
      if (!dl) { toast('이 화면에서는 파일을 저장할 수 없어요'); return; }
      try { await dl.save({ filename: name, data: blob }); }
      catch (e) { if (e.code !== 'declined') toast('저장하지 못했어요: ' + (e.message || e.code)); }
      return;
    }
    const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(u), 5000);
  }
  function download(href, name) { return downloadBlob(new Blob([dataURLBytes(href)], { type: (/^data:([^;,]+)/.exec(href) || [])[1] || 'image/png' }), name); }

  return { today, safeName, loadImg, fileToDataURL, toast, escapeHtml, shrink, refJpeg, prepCutout, removeWhiteBg, cutout, pickColors, shade, composite, crc32, dataURLBytes, makeZip, download, downloadBlob };
})();
