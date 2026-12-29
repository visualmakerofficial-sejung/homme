/* ============================================================
   share.js — 공유 링크: 내보낼 내용만 추리고, 브라우저에서 암호화·해독 (서버 테스트·화면 공용)
   · 서버에는 암호문만 감. 푸는 열쇠는 링크의 # 뒤에만 있어서 서버로 보내지 않음
   · 주소(id)는 암호문의 지문. 같은 내용만 같은 주소에 다시 올릴 수 있어서 원본을 바꿔치기할 수 없음
   파일 모양: "VMS1" + 압축 여부 1바이트 + iv 12바이트 + 암호문
   ============================================================ */
(function (root, make) { const m = make(); if (typeof module === 'object' && module.exports) module.exports = m; else root.Share = m; })(typeof self !== 'undefined' ? self : this, () => {
  const hex = u => [...u].map(x => x.toString(16).padStart(2, '0')).join(''), un = s => Uint8Array.from(s.match(/../g), x => parseInt(x, 16)), C = () => globalThis.crypto, MAX = 20 * 1048576;
  const idOf = async buf => hex(new Uint8Array(await C().subtle.digest('SHA-256', buf)).subarray(0, 16));
  const pipe = async (data, t) => new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(t)).arrayBuffer());
  // 원가·수수료·마진, 고객 연락처, 붙여넣은 원문, 메모, 승인자, 사용 금액은 뺌. "리필 9000/2000" 처럼 정가 뒤에 붙인 원가도 뺌
  const cost = t => String(t || '').replace(/(\d[\d,]*)\s*\/\s*\d[\d,]*/g, '$1');
  const rw = r => { const o = { ...(r || {}), list: (r && Array.isArray(r.list) ? r.list : []).map(x => { const c = { ...x }; delete c.uc; return c; }) }; ['cost', 'fee', 'ship', 'keep', 'lowered'].forEach(k => delete o[k]); ['opts', 'adds'].forEach(k => { if (o[k]) o[k] = cost(o[k]); }); return o; };
  const info = b => { const o = { ...(b || {}) }; delete o.memo; return o; };
  const KEEP = ['v', 'step', 'mode', 'len', 'kind', 'pool', 'theme', 'themeSet', 'moodWhy', 'accent', 'colorSet', 'tint', 'wview', 'round', 'arc', 'cat', 'hk', 'look', 'bf', 'picv', 'mkv'];
  function clean(S) {
    const s = JSON.parse(JSON.stringify(S)), o = {}; KEEP.forEach(k => { if (s[k] !== undefined) o[k] = s[k]; }); o.b = info(s.b); o.rw = rw(s.rw); o.plans = s.plans || {}; const ids = new Set((Array.isArray(o.b.certs) ? o.b.certs : []).map(c => c && c.fid).filter(Boolean)), files = (Array.isArray(s.files) ? s.files : []).filter(f => f && ids.has(f.id)); if (files.length) o.files = files;   // 지금 카드에 붙어 있는 인증서만. 지운 파일은 안 나감
    Object.values(o.plans).forEach(p => { if (p && Array.isArray(p.vers)) p.vers = p.vers.map(v => ({ ...v, b: info(v.b), rw: rw(v.rw) })); }); o.iv = { from: (s.iv || {}).from || {} }; return o;
  }
  async function pack(obj) {
    let d = new TextEncoder().encode(JSON.stringify(obj)), z = 0; if (typeof CompressionStream !== 'undefined') { d = await pipe(d, new CompressionStream('gzip')); z = 1; }
    const raw = C().getRandomValues(new Uint8Array(16)), iv = C().getRandomValues(new Uint8Array(12)), k = await C().subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt']), ct = new Uint8Array(await C().subtle.encrypt({ name: 'AES-GCM', iv }, k, d)), buf = new Uint8Array(17 + ct.length); buf.set([86, 77, 83, 49, z]); buf.set(iv, 5); buf.set(ct, 17);
    if (buf.length > MAX) throw new Error('작업이 20MB를 넘어서 링크로 못 만들어요. 안 쓰는 사진이나 인증서 첨부를 빼거나 작업 파일로 보내 주세요'); return { buf, key: hex(raw), id: await idOf(buf) };
  }
  async function open(buf, key, id) {
    buf = new Uint8Array(buf); if (String.fromCharCode(...buf.subarray(0, 4)) !== 'VMS1' || id && await idOf(buf) !== id) throw new Error('공유본이 깨졌어요'); let d;
    try { const k = await C().subtle.importKey('raw', un(key), 'AES-GCM', false, ['decrypt']); d = new Uint8Array(await C().subtle.decrypt({ name: 'AES-GCM', iv: buf.subarray(5, 17) }, k, buf.subarray(17))); } catch (e) { throw new Error('링크 뒷부분이 잘렸거나 달라요. 링크 전체를 다시 복사해 주세요'); }
    if (buf[4]) { if (typeof DecompressionStream === 'undefined') throw new Error('이 브라우저가 오래돼서 공유 링크를 못 열어요. 최신 크롬이나 사파리로 열어 주세요'); d = await pipe(d, new DecompressionStream('gzip')); } return JSON.parse(new TextDecoder().decode(d));
  }
  const hash = (id, key) => `#share=${id}-${key}`, parse = h => { const m = /[#&]share=([0-9a-f]{32})-([0-9a-f]{32})(?![0-9a-f])/i.exec(h || ''); return m ? { id: m[1].toLowerCase(), key: m[2].toLowerCase() } : null; };
  return { clean, pack, open, idOf, hash, parse, MAX, DAYS: 30 };
});
