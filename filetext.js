/* ============================================================
   filetext.js — 첨부한 파일에서 글자만 꺼냄 (브라우저 안에서만. 어디로도 보내지 않음, 무료)
   txt · md · csv · docx · pdf. 나머지는 어떻게 바꿔 넣으면 되는지 알려줌
   ============================================================ */
(() => {
  const td = (b, e) => new TextDecoder(e, { fatal: true }).decode(b), text = buf => { const b = new Uint8Array(buf); if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b); if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder('utf-16be').decode(b); try { return td(b, 'utf-8').replace(/^\ufeff/, ''); } catch (e) { return new TextDecoder('euc-kr').decode(b); } };
  async function unzip(buf, name) {
    const v = new DataView(buf), n = buf.byteLength; let e = n - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('파일이 깨졌거나 워드 파일이 아니에요'); let p = v.getUint32(e + 16, true);
    for (let c = v.getUint16(e + 10, true); c--;) { const m = v.getUint16(p + 10, true), z = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), f = new TextDecoder().decode(new Uint8Array(buf, p + 46, nl)), o = v.getUint32(p + 42, true); if (f === name) { const s = o + 30 + v.getUint16(o + 26, true) + v.getUint16(o + 28, true), d = new Uint8Array(buf, s, z); if (!m) return new TextDecoder().decode(d); if (typeof DecompressionStream === 'undefined') throw new Error('이 브라우저에서는 워드 파일을 못 열어요. 글자를 복사해서 붙여넣어 주세요'); return new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text(); } p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true); } return '';
  }
  const js = u => new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('PDF 도구를 내려받지 못했어요. 인터넷 연결을 확인하거나 글자를 붙여넣어 주세요')); }; document.head.appendChild(s); });
  let lib = null; const pdfLib = () => lib || (lib = (async () => { for (const f of ['pdf.min.js', 'pdf.worker.min.js', 'pdf-cmaps.js']) await js(f + '?v=3.11.174'); if (!window.pdfjsLib) throw new Error('PDF 도구를 열지 못했어요'); return window.pdfjsLib; })().catch(e => { lib = null; throw e; }));
  class Maps { constructor() {} async fetch({ name }) { const t = window.PDF_CMAPS[name]; if (!t) throw new Error('이 PDF의 글자표가 없어요: ' + name); return { cMapData: Uint8Array.from(atob(t), c => c.charCodeAt(0)), compressionType: 1 }; } }
  // 같은 높이의 글자를 한 줄로. 사이가 많이 벌어지면 표의 칸으로 보고, 오른쪽 끝까지 찬 줄은 다음 줄과 이음
  function lines(items) {
    const L = []; items.filter(i => i.str && i.str.trim() || i.str === ' ').forEach(i => { const x = i.transform[4], y = i.transform[5], s = Math.hypot(i.transform[2], i.transform[3]) || i.height || 10; if (i.str === ' ' && !i.width) return; let l = L.find(q => Math.abs(q.y - y) < s * .45); if (!l) L.push(l = { y, s, c: [] }); l.c.push({ x, e: x + i.width, t: i.str }); }); L.sort((a, b) => b.y - a.y);
    return L.map(l => { l.c.sort((a, b) => a.x - b.x); let t = '', e = null; l.c.forEach(c => { if (e != null && c.x - e > l.s * 2.4 && c.t.trim()) t = t.trimEnd() + '\t'; else if (e != null && c.x - e > l.s * .18 && !/\s$/.test(t) && !(c.x - e < l.s * .3 && /[가-힣]$/.test(t) !== /^[가-힣]/.test(c.t))) t += ' '; t += c.t; e = c.e; }); const real = l.c.filter(c => c.t.trim()); return { t, y: l.y, s: l.s, x: real.length ? real[0].x : 0, e: real.length ? real[real.length - 1].e : 0 }; }).filter(l => l.t.trim());
  }
  async function pdf(buf, say) {
    const P = await pdfLib(); let d; try { d = await P.getDocument({ data: new Uint8Array(buf), isEvalSupported: false, disableFontFace: true, useSystemFonts: true, CMapReaderFactory: Maps, cMapUrl: 'x', cMapPacked: true }).promise; } catch (e) { throw new Error(/password/i.test(e.name + e.message) ? '비밀번호가 걸린 PDF예요. 비밀번호를 푼 파일을 넣어 주세요' : 'PDF를 열지 못했어요. 글자를 복사해서 붙여넣어 주세요'); }
    const out = [], n = Math.min(d.numPages, 60); let hasPic = 0; for (let i = 1; i <= n; i++) { if (say) say(`PDF 읽는 중 ${i}/${n}`); const pg = await d.getPage(i), L = lines((await pg.getTextContent()).items), R = Math.max(...L.map(l => l.e), 0); if (!L.length) hasPic++; let cur = null; L.forEach(l => { const q = cur, join = q && !q.t.includes('\t') && !l.t.includes('\t') && Math.abs(q.s - l.s) < .6 && q.e > R - q.s * 3.2 && Math.abs(q.x - l.x) < l.s * 2 && q.y - l.y < l.s * 2.1 && !/^\s*(?:\[질문|▶|예\)|[-•·]|\d+[.)])/.test(l.t); if (join) { q.t = q.t + l.t; q.e = l.e; q.y = l.y; } else { cur = { ...l }; out.push(cur); } }); out.push({ t: '' }); }
    const t = out.map(l => l.t.trimEnd()).join('\n'), k = t.replace(/\s/g, '').length; if (k < 20) throw new Error('이 PDF는 글자가 아니라 그림(스캔)이라 읽을 수 없어요. 워드 원본을 받거나 내용을 붙여넣어 주세요'); return { text: t, note: [d.numPages > n && `${d.numPages}쪽 중 앞 ${n}쪽만 읽었어요`, hasPic && `그림으로 된 ${hasPic}쪽은 못 읽었어요`].filter(Boolean).join('. ') };
  }
  // 첨부한 PDF 의 첫 쪽만 작은 그림으로. { url, pages }
  async function pdfThumb(buf, w = 480) {
    const P = await pdfLib(), d = await P.getDocument({ data: new Uint8Array(buf), isEvalSupported: false, disableFontFace: false, useSystemFonts: true, CMapReaderFactory: Maps, cMapUrl: 'x', cMapPacked: true }).promise;
    try { const pg = await d.getPage(1), b = pg.getViewport({ scale: 1 }), v = pg.getViewport({ scale: Math.min(w / b.width, w * 1.5 / b.height) }), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(v.width)); c.height = Math.max(1, Math.round(v.height)); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
      const task = pg.render({ canvasContext: x, viewport: v }); let t = 0; try { await Promise.race([task.promise, new Promise((ok, no) => { t = setTimeout(() => { task.cancel(); no(new Error('오래 걸려요')); }, 15000); })]); } finally { clearTimeout(t); } return { url: c.toDataURL('image/jpeg', .85), pages: d.numPages };
    } finally { d.destroy(); }
  }
  const HOW = { hwp: '한글 파일은 한글에서 "PDF로 저장"하거나 워드(.docx)로 저장해서 넣어 주세요', hwpx: '한글 파일은 한글에서 "PDF로 저장"하거나 워드(.docx)로 저장해서 넣어 주세요', doc: '예전 워드 파일이에요. 워드에서 .docx로 다시 저장해서 넣어 주세요', xlsx: '엑셀은 "다른 이름으로 저장"에서 CSV로 저장하거나, 칸을 복사해서 아래에 붙여넣어 주세요', xls: '엑셀은 CSV로 저장하거나, 칸을 복사해서 아래에 붙여넣어 주세요', pptx: '파워포인트는 PDF로 저장해서 넣어 주세요', ppt: '파워포인트는 PDF로 저장해서 넣어 주세요', png: '사진 속 글자는 읽지 못해요. 글자를 붙여넣어 주세요', jpg: '사진 속 글자는 읽지 못해요. 글자를 붙여넣어 주세요', jpeg: '사진 속 글자는 읽지 못해요. 글자를 붙여넣어 주세요', heic: '사진 속 글자는 읽지 못해요. 글자를 붙여넣어 주세요' };
  // 돌려주는 값: { text, note }
  async function read(f, say) {
    const x = (/\.([a-z0-9]+)$/i.exec(f.name || '') || [])[1], k = String(x || '').toLowerCase(); if (HOW[k]) throw new Error(HOW[k]); if (!['txt', 'md', 'csv', 'tsv', 'docx', 'pdf'].includes(k)) throw new Error('이 형식은 읽지 못해요. txt, md, csv, docx, pdf 중 하나로 넣거나 글자를 붙여넣어 주세요'); if (f.size > 30e6) throw new Error('파일이 30MB를 넘어요. 글자를 복사해서 붙여넣어 주세요'); if (!f.size) throw new Error('빈 파일이에요');
    const buf = await f.arrayBuffer(); if (k === 'docx') { const u = new Uint8Array(buf); if (u[0] === 0xd0) throw new Error('비밀번호가 걸렸거나 예전 형식인 워드 파일이에요. 새로 저장해서 넣어 주세요'); const d = await unzip(buf, 'word/document.xml'); if (!d) throw new Error('워드 파일에서 글을 찾지 못했어요'); const t = Interview.docxText(d); if (!t.trim()) throw new Error('워드 파일에 글자가 없어요. 사진만 들어 있다면 내용을 붙여넣어 주세요'); return { text: t, note: '' }; }
    if (k === 'pdf') return pdf(buf, say); const t = text(buf); if (!t.trim()) throw new Error('빈 파일이에요'); return { text: ['csv', 'tsv'].includes(k) ? Interview.csv(t) : t, note: '' };
  }
  window.FileText = { read, pdfThumb, OK: '.txt,.md,.csv,.tsv,.docx,.pdf' };
})();
