/* ============================================================
   photoin.js — 연출 스튜디오(A) 사진 넣기: 읽기 → 자동 축소 → 배경 지우기, 실패 이유와 다음 할 일
   · 전부 브라우저 안에서 처리. 사진을 서버로 보내지 않음, 무료
   · 실패는 { stage, code, title, fix } 로 알려서 화면이 어느 단계인지 말할 수 있게 함
   · 휴대폰에서 배경을 지우다 브라우저가 멈추면, 다시 열었을 때 넣던 사진을 되살림
   ============================================================ */
const PhotoIn = (() => {
  // 휴대폰이거나 메모리가 적은 기기: 사진과 누끼 AI 를 작게 돌리고, 끝나면 AI 를 바로 내림
  const LOW = /[?&]lite=1/.test(location.search) || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform || '') || (navigator.deviceMemory || 8) <= 4;
  const SIDE = LOW ? 2048 : 3000, MAX_FILE = 80 * 1048576, MAX_PX = LOW ? 60e6 : 150e6, KEEP = 4 * 1048576;
  const STAGE = { open: '사진 올리기', cut: '배경 지우기' }, mb = n => (n / 1048576).toFixed(n < 10485760 ? 1 : 0) + 'MB', plainName = 'JPG나 PNG';
  const MSG = {
    EMPTY: ['빈 파일이에요', '사진이 다 내려받아졌는지 확인하고 다시 골라 주세요'],
    BIG: [`파일이 ${mb(MAX_FILE)}를 넘어요`, '사진 앱에서 크기를 줄이거나 JPG로 저장해서 넣어 주세요'],
    PIXELS: ['사진 크기가 이 기기에서 열 수 있는 것보다 커요', '긴 변을 6000px 아래로 줄이거나 PC에서 넣어 주세요'],
    TYPE: ['사진 파일이 아니에요', `${plainName}, WEBP 사진을 골라 주세요`],
    HEIC: ['이 브라우저는 아이폰 사진 형식(HEIC)을 못 열어요', '아이폰 사파리로 넣거나, 사진을 JPG로 바꿔서 넣어 주세요. 카카오톡으로 보냈다가 저장해도 JPG가 돼요'],
    BROKEN: ['사진이 깨졌거나 덜 받아졌어요', '원본을 다시 내려받거나 화면을 캡처해서 넣어 주세요'],
    READ: ['기기에서 사진을 읽지 못했어요', '구글 드라이브나 아이클라우드에 있는 사진이면 기기에 먼저 저장한 뒤 골라 주세요'],
    SLOW: ['사진을 여는 데 너무 오래 걸려서 멈췄어요', '다시 시도해 보고, 또 멈추면 다른 앱을 닫거나 더 작은 사진으로 넣어 주세요'],
    MEMORY: ['기기 메모리가 부족해요', '다른 탭과 앱을 닫고 다시 시도하거나, "간단히 지우기"를 써 주세요'],
    OFFLINE: ['인터넷이 끊겨 있어요', '연결을 확인하고 다시 시도해 주세요. 올린 사진은 그대로 있어요'],
    NET: ['누끼 AI(약 72MB)를 받다가 연결이 끊겼어요', '와이파이에서 다시 시도해 주세요. 받은 파일은 다시 안 받아도 될 때가 많아요'],
    STALL: ['누끼 AI를 받는 게 멈춰 있어서 중단했어요', '인터넷이 느린 것 같아요. 와이파이로 바꾸고 다시 시도해 주세요'],
    SERVER: ['서버가 누끼 AI 파일을 주지 못했어요', '서버가 쉬다 켜지는 중일 수 있어요. 1분 뒤에 다시 시도해 주세요'],
    MISSING: ['누끼 AI 파일이 서버에 없어요', '"간단히 지우기"나 "배경째 쓰기"로 이어가고, 관리자에게 알려 주세요'],
    TIME: ['배경 지우기가 너무 오래 걸려서 멈췄어요', '다른 앱을 닫고 다시 시도하거나 "간단히 지우기"를 써 주세요'],
    OLD: ['이 브라우저에서는 누끼 AI가 안 돌아가요', '크롬이나 사파리를 최신으로 올리거나 "간단히 지우기"를 써 주세요'],
    NOTHING: ['사진에서 제품을 찾지 못했어요', '제품이 크게 나온 사진으로 바꾸거나 "배경째 쓰기"로 이어가세요'],
    FULL: ['제품이 화면을 꽉 채워서 배경을 못 나눴어요', '제품 둘레에 여백이 있는 사진으로 바꾸거나 "배경째 쓰기"로 이어가세요'],
    PLAIN: ['배경이 한 가지 색이 아니라 간단히 지울 수 없어요', '"다시 시도"로 누끼 AI를 쓰거나 흰 배경 사진으로 바꿔 주세요'],
    STOPPED: ['지난번에 배경을 지우다가 브라우저가 멈췄어요', '기기 메모리가 부족했을 수 있어요. 넣은 사진은 되살렸어요. "간단히 지우기"나 "배경째 쓰기"가 안전해요'],
    CRASH: ['누끼 AI가 도중에 멈췄어요', '다시 시도해 주세요. 또 멈추면 "간단히 지우기"를 써 주세요'],
  };
  function err(stage, code, detail) { const c = MSG[code] ? code : 'CRASH', e = new Error(MSG[c][0]); return Object.assign(e, { stage, where: STAGE[stage], code: c, title: MSG[c][0], fix: MSG[c][1], detail: detail ? String(detail).slice(0, 160) : '' }); }
  const asErr = (e, stage, code) => e && e.stage ? e : err(stage, code, e && e.message || e), nap = ms => new Promise(r => setTimeout(r, ms)), paint = () => new Promise(r => setTimeout(r, 30));
  const within = (p, ms, e) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(e), ms); })]).finally(() => clearTimeout(t)); };

  /* ---------- 파일 앞부분만 보고 진짜 형식과 크기를 확인 ---------- */
  async function sniff(f) {
    let u; try { u = new Uint8Array(await within(f.slice(0, 524288).arrayBuffer(), 30000, err('open', 'READ'))); } catch (e) { throw asErr(e, 'open', 'READ'); }
    const v = new DataView(u.buffer), s = (i, n) => String.fromCharCode(...u.subarray(i, i + n)), n = u.length; if (n < 12) return { type: '' };
    if (u[0] === 0x89 && s(1, 3) === 'PNG') return { type: 'png', w: n > 24 ? v.getUint32(16) : 0, h: n > 24 ? v.getUint32(20) : 0 };
    if (u[0] === 0xff && u[1] === 0xd8) { for (let i = 2; i + 9 < n;) { if (u[i] !== 0xff) { i++; continue; } const m = u[i + 1]; if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return { type: 'jpeg', h: v.getUint16(i + 5), w: v.getUint16(i + 7) }; if (m === 0xff || m >= 0xd0 && m <= 0xd9) { i += m === 0xff ? 1 : 2; continue; } i += 2 + v.getUint16(i + 2); } return { type: 'jpeg' }; }
    if (s(0, 4) === 'RIFF' && s(8, 4) === 'WEBP') { const k = s(12, 4); return { type: 'webp', ...(k === 'VP8X' ? { w: 1 + (u[24] | u[25] << 8 | u[26] << 16), h: 1 + (u[27] | u[28] << 8 | u[29] << 16) } : k === 'VP8 ' ? { w: v.getUint16(26, true) & 0x3fff, h: v.getUint16(28, true) & 0x3fff } : {}) }; }
    if (s(0, 3) === 'GIF') return { type: 'gif', w: v.getUint16(6, true), h: v.getUint16(8, true) }; if (s(0, 2) === 'BM') return { type: 'bmp' };
    if (s(4, 4) === 'ftyp') return { type: /avif|avis/.test(s(8, 24)) ? 'avif' : /heic|heix|hevc|hevx|mif1|msf1|heim|heis/.test(s(8, 24)) ? 'heic' : '' }; return { type: '' };
  }
  // 덜 받아진 파일은 브라우저가 빈 그림으로 열어 버려서, 파일 끝 표시를 직접 확인
  async function ended(f, type) { if (type !== 'png' && type !== 'jpeg') return true; try { const u = new Uint8Array(await f.slice(Math.max(0, f.size - 65536)).arrayBuffer()); const m = type === 'png' ? [0x49, 0x45, 0x4e, 0x44] : [0xff, 0xd9]; for (let i = u.length - m.length; i >= 0; i--) if (m.every((x, k) => u[i + k] === x)) return true; return false; } catch (e) { return true; } }
  const read = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(err('open', 'READ', r.error)); r.readAsDataURL(b); });
  async function decode(f, type) {
    const u = URL.createObjectURL(f); try { const i = new Image(); await within(new Promise((ok, no) => { i.onload = ok; i.onerror = () => no(err('open', type === 'heic' ? 'HEIC' : 'BROKEN')); i.src = u; }), 45000, err('open', 'SLOW')); if (!i.naturalWidth) throw err('open', 'BROKEN'); return { i, free: () => { i.src = ''; URL.revokeObjectURL(u); } }; } catch (e) { URL.revokeObjectURL(u); throw e; }
  }
  const toBlob = (c, t, q) => new Promise(r => { try { c.toBlob(r, t, q); } catch (e) { r(null); } });
  function hasAlpha(img) { const k = Math.min(1, 1024 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k)); const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, c.width, c.height); const d = x.getImageData(0, 0, c.width, c.height).data; let r = false; for (let i = 3; i < d.length; i += 4) if (d[i] < 250) { r = true; break; } c.width = c.height = 0; return r; }
  // 파일 → { url, w, h, w0, h0, alpha, small }. 비율은 그대로, 투명한 사진은 PNG 로, 나머지는 JPG 로
  async function open(f, say = () => {}) {
    if (!f || !f.size) throw err('open', 'EMPTY'); if (f.size > MAX_FILE) throw err('open', 'BIG', mb(f.size)); say('사진 확인 중…'); const t = await sniff(f); if (!t.type) throw err('open', 'TYPE', f.type || f.name); if (t.w * t.h > MAX_PX) throw err('open', 'PIXELS', `${t.w}×${t.h}`); const whole = await ended(f, t.type); if (whole === false && t.type === 'png') throw err('open', 'BROKEN');
    say('사진 여는 중…'); await paint(); let d; try { d = await decode(f, t.type); } catch (e) { if (e.code !== 'BROKEN') throw e; await nap(400); d = await decode(f, t.type); }   // 메모리가 잠깐 모자라 실패할 때가 있어 한 번 더
    try {
      const w0 = d.i.naturalWidth, h0 = d.i.naturalHeight, long = Math.max(w0, h0); if (w0 * h0 > MAX_PX) throw err('open', 'PIXELS', `${w0}×${h0}`); let alpha = false; if (t.type !== 'jpeg') try { alpha = hasAlpha(d.i); } catch (e) { alpha = true; }
      if (long <= SIDE && f.size <= KEEP && ['png', 'jpeg', 'webp'].includes(t.type)) return { url: await within(read(f), 45000, err('open', 'READ')), w: w0, h: h0, w0, h0, alpha, small: false, cutoff: !whole, type: t.type };
      say(long > SIDE ? '큰 사진이라 줄이는 중…' : '가볍게 바꾸는 중…'); await paint();
      for (const side of [SIDE, 2048, 1600, 1200].filter((x, i, a) => x <= SIDE && a.indexOf(x) === i)) {   // 메모리가 모자라면 한 단계씩 더 작게
        const k = Math.min(1, side / long), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w0 * k)); c.height = Math.max(1, Math.round(h0 * k)); const w = c.width, h = c.height; let b = null;
        try { const x = c.getContext('2d'); if (x) { x.imageSmoothingQuality = 'high'; x.drawImage(d.i, 0, 0, w, h); b = await toBlob(c, alpha ? 'image/png' : 'image/jpeg', .94); } } catch (e) { /* 더 작게 */ } c.width = c.height = 0;
        if (b && b.size > 100) return { url: await read(b), w, h, w0, h0, alpha, small: k < 1, cutoff: !whole, type: alpha ? 'png' : 'jpeg' };
      } throw err('open', 'MEMORY');
    } finally { d.free(); }
  }

  /* ---------- 누끼 AI ---------- 받는 중 45초 동안 진행이 없거나, 지우는 데 4분을 넘기면 멈추고 알려줌 */
  const WAIT = { load: 45000, start: 120000, cut: 240000 }; let W = null, seq = 0, idle = 0, chain = Promise.resolve(); const stop = () => { clearTimeout(idle); if (W) W.terminate(); W = null; };
  function cutout(url, onStep) { const p = chain.then(() => cutOne(url, onStep)); chain = p.catch(() => {}); return p; }
  async function cutOne(url, onStep = () => {}) {
    clearTimeout(idle); if (navigator.onLine === false && !W) throw err('cut', 'OFFLINE'); if (typeof WebAssembly === 'undefined' || typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap === 'undefined') throw err('cut', 'OLD');
    let bm; try { const g = await VM.loadImg(url), k = Math.min(1, SIDE / Math.max(g.width, g.height)); bm = await createImageBitmap(g, k < 1 ? { resizeWidth: Math.round(g.width * k), resizeHeight: Math.round(g.height * k), resizeQuality: 'high' } : {}); } catch (e) { throw err('cut', 'MEMORY', e && e.message); }
    const id = ++seq; let timer; try {
      return await new Promise((ok, no) => {
        const dead = c => { stop(); no(err('cut', c)); }, arm = (ms, c) => { clearTimeout(timer); timer = setTimeout(() => dead(navigator.onLine === false ? 'OFFLINE' : c), ms); };
        try { if (!W) W = new Worker(new URL('cutout/worker.js?v=2', document.baseURI), { type: 'module' }); } catch (e) { return no(err('cut', 'OLD', e.message)); }
        W.onerror = e => { const net = navigator.onLine === false; stop(); no(err('cut', net ? 'OFFLINE' : /memory/i.test(e.message || '') ? 'MEMORY' : e.message ? 'CRASH' : 'NET', e.message)); }; W.onmessageerror = () => dead('MEMORY');
        W.onmessage = ({ data: m }) => { if (m.id !== id) return; if (m.step === 'done') { clearTimeout(timer); read(m.blob).then(ok, () => no(err('cut', 'MEMORY'))); } else if (m.step === 'error') { clearTimeout(timer); if (!['NOTHING', 'FULL'].includes(m.code)) stop(); no(err('cut', navigator.onLine === false && m.code === 'NET' ? 'OFFLINE' : m.code || 'CRASH', m.message)); } else { arm(WAIT[m.step] || WAIT.load, m.step === 'load' ? 'STALL' : 'TIME'); onStep(m); } };
        arm(WAIT.load, 'STALL'); W.postMessage({ id, bitmap: bm, base: String(new URL('cutout/', document.baseURI)), n: LOW ? 640 : 1024 }, [bm]);
      });
    } finally { clearTimeout(timer); clearTimeout(idle); if (W) idle = setTimeout(stop, LOW ? 1500 : 120000); }
  }
  // 간단히 지우기: AI 없이, 가장자리와 이어진 한 가지 색 배경만 투명하게
  async function simple(url) {
    const g = await VM.loadImg(url).catch(() => { throw err('cut', 'BROKEN'); }), k = Math.min(1, (LOW ? 1600 : 2400) / Math.max(g.width, g.height)), w = Math.max(1, Math.round(g.width * k)), h = Math.max(1, Math.round(g.height * k)), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); if (!x) throw err('cut', 'MEMORY'); x.drawImage(g, 0, 0, w, h);
    const im = x.getImageData(0, 0, w, h), d = im.data, E = []; for (let i = 0; i < w; i++) E.push(i, (h - 1) * w + i); for (let j = 0; j < h; j++) E.push(j * w, j * w + w - 1); const med = o => { const a = E.map(p => d[p * 4 + o]).sort((p, q) => p - q); return a[a.length >> 1]; }, B = [med(0), med(1), med(2)], far = p => Math.max(Math.abs(d[p * 4] - B[0]), Math.abs(d[p * 4 + 1] - B[1]), Math.abs(d[p * 4 + 2] - B[2])), T = 26;
    if (E.filter(p => far(p) <= T).length < E.length * .8) throw err('cut', 'PLAIN'); const seen = new Uint8Array(w * h), st = new Int32Array(w * h); let n = 0, cut = 0; const put = p => { if (!seen[p] && far(p) <= T) { seen[p] = 1; st[n++] = p; } }; E.forEach(put);
    while (n) { const p = st[--n], a = p % w; cut++; if (a) put(p - 1); if (a < w - 1) put(p + 1); if (p >= w) put(p - w); if (p < w * h - w) put(p + w); } if (cut > w * h * .995) throw err('cut', 'NOTHING');
    for (let p = 0; p < w * h; p++) if (seen[p]) d[p * 4 + 3] = 0; else { const a = p % w, e = (a && seen[p - 1] ? 1 : 0) + (a < w - 1 && seen[p + 1] ? 1 : 0) + (p >= w && seen[p - w] ? 1 : 0) + (p < w * h - w && seen[p + w] ? 1 : 0); if (e) d[p * 4 + 3] = Math.min(255, Math.max(70, far(p) * 4)); }
    x.putImageData(im, 0, 0); const b = await toBlob(c, 'image/png'); c.width = c.height = 0; if (!b) throw err('cut', 'MEMORY'); return read(b);
  }

  /* ---------- 멈춤 대비 ---------- 배경을 지우는 동안만 사진을 이 브라우저에 적어 두고, 끝나면 지움 */
  const db = (mode, fn) => new Promise((ok, no) => { const r = indexedDB.open('vm-nukki', 1); r.onupgradeneeded = () => r.result.createObjectStore('p'); r.onerror = () => no(r.error); r.onsuccess = () => { const d = r.result, t = d.transaction('p', mode), q = fn(t.objectStore('p')); t.oncomplete = () => { d.close(); ok(q && q.result); }; t.onerror = t.onabort = () => { d.close(); no(t.error); }; }; });
  const guard = async list => { try { await db('readwrite', s => s.put({ t: Date.now(), list }, 'run')); } catch (e) { /* 저장소를 못 쓰는 화면 */ } }, clear = async () => { try { await db('readwrite', s => s.delete('run')); } catch (e) { /* 없어도 됨 */ } };
  async function recover() { try { const v = await db('readonly', s => s.get('run')); if (!v) return null; await clear(); return Date.now() - v.t < 6 * 3600e3 && Array.isArray(v.list) && v.list.length ? v.list : null; } catch (e) { return null; } }
  return { open, cutout, simple, sniff, err, asErr, guard, clear, recover, LOW, SIDE, WAIT, MSG };
})();
