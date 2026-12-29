/* ============================================================
   order.js — 연출 스튜디오(사진·영상) 공용: 컷 자리 → 생성 결과 → 원본 비교 → ZIP
   · 생성: 화면이 넘겨준 o.gen 으로만 함. 금액 확인창(StudioAPI.confirmCost)을 거친 컷만 실행하고, 실패하면 이유를 그 컷에 표시
   · 보조: 제작 요청 파일(사진·컷 목록·지시문)로 맡기고, 완성 파일을 넣으면 컷별로 자리를 찾아 줌
   · 결과는 원본 파일 그대로 이 브라우저에 보관해서 화질이 안 떨어짐
   ============================================================ */
const Order = (() => {
  const pad = n => String(n).padStart(2, '0'), IMG = /\.(png|jpe?g|webp|gif|avif)$/i, VID = /\.(mp4|webm|mov|m4v)$/i, BIG = 600 * 1048576;
  /* ---------- 순수 함수 (test/run.js 에서 확인) ---------- */
  // 파일 이름 → 컷. 앞 번호(01_, 컷 1, 1.png) 먼저, 없으면 컷 이름. 날짜(2026-…)나 큰 숫자는 번호로 보지 않음
  function match(name, cuts) {
    const base = String(name).split('/').pop().replace(/\.[^.]+$/, '').normalize('NFC').trim(), m = /^(?:컷|cut)?[\s_#-]*0*(\d{1,2})(?!\d)/i.exec(base), k = t => t.normalize('NFC').toLowerCase().replace(/[\s_\-·.,()]/g, '');
    if (m && !/^\d{1,2}[-.]\d{1,2}[-.]\d/.test(base)) { const c = cuts.find(x => x.n === +m[1]); if (c) return c.id; }
    const b = k(base), hit = cuts.filter(x => k(x.t).length > 1 && b.includes(k(x.t))).sort((a, z) => z.t.length - a.t.length); return hit.length && (hit.length === 1 || k(hit[0].t).length > k(hit[1].t).length) ? hit[0].id : '';
  }
  // 다시 요청했을 때 옛 컷 → 새 컷. 이름이 같은 것만 차례로 이음 (번호나 내부 표시는 다시 열면 바뀜)
  function carry(old, now) { const left = now.slice(), out = {}; old.forEach(c => { const i = left.findIndex(x => x.t === c.t); if (i >= 0) out[c.id] = left.splice(i, 1)[0].id; }); return out; }
  const kindOf = name => VID.test(name) ? 'video' : IMG.test(name) ? 'image' : '';
  const clean = s => String(s || '').replace(/[\\/:*?"<>|\s]+/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '').slice(0, 40), label = c => (c.n ? pad(c.n) + '_' : '') + clean(c.t);
  const HOW = { ai: '이미지 생성', shoot: '실제 촬영', ask: '확인 필요', video: '영상 생성', final: '완성본' };
  // 사람이 읽는 요청서. prompts: 컷별 지시문까지 넣을지
  function md(o, prompts) {
    const q = '```', film = o.kind === 'video', line = ([k, v]) => `- ${k}: ${v || '자료 필요'}`;
    return [`# ${o.product || '제품명 미정'} ${film ? '영상' : '이미지'} 제작 요청`, `- 요청한 날: ${o.made}`, `- 컷: ${o.cuts.filter(c => c.n).length}개`, `- 제품사진 폴더: ${o.photos.map(p => p.name).join(', ')}`, '',
      '## 만들 때 지킬 것', '- 제품 모양, 비율, 색, 로고와 글자를 원본 사진과 똑같이 유지해 주세요', '- 컷마다 적힌 사진을 함께 올리고 지시문을 붙여넣어 주세요', `- 완성 파일 이름 앞에 컷 번호를 붙여 주세요 (예: ${o.cuts[0] ? label(o.cuts[0]) : '01_첫_화면'}${film ? '.mp4' : '.png'}). 결과물 넣기에서 자리를 자동으로 찾아요`, '', '## 제품 정보', ...o.info.map(line), '',
      ...(o.notes && o.notes.length ? ['## 확인할 것', ...o.notes.map(t => `- ${t}`), ''] : []),
      ...o.cuts.filter(c => c.n).flatMap(c => [`## 컷 ${c.n}. ${c.t}`, `- 방법: ${HOW[c.how]}`, ...c.rows.filter(r => r[1]).map(line), ...(c.refs && c.refs.length ? [`- 함께 올릴 사진: ${c.refs.join(', ')}`] : []), '', ...(prompts ? c.prompts.flatMap(([t, p]) => [t, q, p, q, '']) : [])])].join('\n');
  }
  async function unzip(buf) {
    const v = new DataView(buf), u = new Uint8Array(buf), out = []; let e = buf.byteLength - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('ZIP 파일이 깨졌어요');
    for (let c = v.getUint16(e + 10, true), p = v.getUint32(e + 16, true); c--;) {
      const way = v.getUint16(p + 10, true), z = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), at = v.getUint32(p + 42, true), name = new TextDecoder().decode(u.subarray(p + 46, p + 46 + nl)), s = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true), raw = u.slice(s, s + z);
      p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true); if (name.endsWith('/') || /(^|\/)(__MACOSX|\.)/.test(name) || (way !== 0 && way !== 8)) continue;
      out.push({ name, get: async () => way ? new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()) : raw });
    } return out;
  }
  if (typeof document === 'undefined') return { match, carry, md, unzip, label };

  /* ---------- 보관 (이 브라우저) ---------- */
  const db = (mode, fn) => new Promise((ok, no) => { const r = indexedDB.open('vm-order', 1); r.onupgradeneeded = () => r.result.createObjectStore('o'); r.onerror = () => no(r.error); r.onsuccess = () => { const d = r.result, t = d.transaction('o', mode), q = fn(t.objectStore('o')); t.oncomplete = () => { d.close(); ok(q && q.result); }; t.onerror = t.onabort = () => { d.close(); no(t.error); }; }; });
  const { escapeHtml: esc, toast, safeName } = VM, TYPE = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', avif: 'image/avif', mp4: 'video/mp4', m4v: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime' };
  const extOf = n => (/\.([a-z0-9]+)$/i.exec(n) || [])[1] || '', blobOf = url => { const u = VM.dataURLBytes(url); return new Blob([u], { type: (/^data:([^;,]+)/.exec(url) || [])[1] || 'image/png' }); }, enc = t => new TextEncoder().encode(t), bytes = async b => new Uint8Array(await b.arrayBuffer());
  const urls = new WeakMap(), url = b => { if (!urls.has(b)) urls.set(b, URL.createObjectURL(b)); return urls.get(b); };
  function dialog(html, set, cls = '') { return new Promise(ok => { const d = document.createElement('dialog'); d.className = 'od-dlg ' + cls; d.innerHTML = html; let v = ''; const end = x => { v = x || ''; d.close(); }; d.onclose = () => { d.remove(); ok(v); }; document.body.appendChild(d); d.querySelectorAll('[data-v]').forEach(b => b.onclick = () => end(b.dataset.v)); if (set) set(d, end); d.showModal(); }); }
  const ask = (msg, yes) => dialog(`<p>${esc(msg)}</p><div class="od-row"><button type="button" class="od-b" data-v="">취소</button><button type="button" class="od-b main" data-v="y">${esc(yes)}</button></div>`);
  async function copy(text, done) {
    try { await navigator.clipboard.writeText(text); return toast(done); } catch (e) { /* 막힌 화면 */ }
    await dialog(`<h3>복사할 글</h3><p>자동 복사가 막혀 있어요. 아래 글을 길게 눌러 모두 선택하고 복사해 주세요.</p><textarea rows="10" readonly></textarea><div class="od-row"><button type="button" class="od-b" data-v="">닫기</button></div>`, d => { const t = d.querySelector('textarea'); t.value = text; setTimeout(() => { t.focus(); t.select(); }, 50); });
  }

  /* o: { box, kind, build(), inspect(url, cut) }  build → { product, info, notes, photos:[{name,url,main}], cuts, files } */
  function mount(o) {
    let R = null, warn = '', q = Promise.resolve(); const film = o.kind === 'video', W = film ? '영상' : '이미지', slot = id => (R.res[id] = R.res[id] || { list: [], pick: 0, ok: {}, note: '' }), picked = c => { const s = R.res[c.id]; return s && s.list[s.pick]; };
    const CHK = film ? [['shape', '모양'], ['logo', '로고·글자'], ['move', '움직임']] : [['shape', '모양'], ['logo', '로고·글자'], ['color', '색']], sure = c => { const s = R.res[c.id]; return !!(picked(c) && CHK.every(([k]) => s.ok[k])); };
    const save = () => { q = q.then(() => db('readwrite', s => s.put(R, o.kind))).then(() => { warn = ''; }).catch(() => { if (!warn) { warn = '용량이 부족해서 이 브라우저에 보관하지 못했어요. 창을 닫기 전에 ZIP으로 저장해 주세요'; draw(); } }); return q; };
    const main = () => R.photos.find(p => p.main) || R.photos[0], media = (b, a = '') => /^video\//.test(b.type) ? `<video src="${url(b)}" ${a || 'muted playsinline loop controls preload="metadata"'}></video>` : `<img src="${url(b)}" alt="">`;

    async function pack() {
      const files = [{ name: '제작요청서.md', data: enc(md(R, false)) }];
      for (const c of R.cuts) if (c.prompts && c.prompts.length) files.push({ name: `컷별지시문/${label(c)}.txt`, data: enc([...(c.refs && c.refs.length ? [`[함께 올릴 사진] ${c.refs.join(', ')}`, ''] : []), ...c.prompts.flatMap(([t, p]) => [`[${t}]`, p, ''])].join('\n')) });
      for (const p of R.photos) files.push({ name: '제품사진/' + p.name, data: await bytes(p.blob) });
      for (const f of R.files) files.push({ name: f.name, data: await bytes(f.blob) });
      files.push({ name: '요청.json', data: enc(JSON.stringify({ app: 'vm-order', ...R, res: {}, photos: R.photos.map(p => ({ name: p.name, main: p.main })), files: R.files.map(f => ({ name: f.name })) })) });
      await VM.downloadBlob(VM.makeZip(files), `${R.made}_${safeName(R.product || '제품')}_${W}제작요청.zip`);
    }
    // 새 요청: 같은 컷에 넣어 둔 결과물은 그대로, 없어진 컷의 결과물은 '자리를 못 찾은 파일'로 옮김
    async function prepare() {
      if (run) { toast('만드는 중이에요. 끝나면 다시 눌러 주세요'); return false; }
      let b; try { b = await o.build(); } catch (e) { toast(e.message || String(e)); return false; } if (!b) return false;
      const old = R, N = { kind: o.kind, made: VM.today(), product: b.product, info: b.info, notes: b.notes || [], cuts: b.cuts, photos: b.photos.map(p => ({ name: p.name, main: !!p.main, blob: blobOf(p.url) })), files: (b.files || []).map(f => ({ name: f.name, blob: f.blob || new Blob([f.text], { type: 'text/plain' }) })), res: {}, extra: old ? old.extra.slice() : [] };
      if (old) { const m = carry(old.cuts, N.cuts); for (const [id, s] of Object.entries(old.res)) { if (m[id]) N.res[m[id]] = s; else N.extra.push(...s.list); } } R = N; errs = {}; save(); draw(); return true;
    }
    async function start() {
      if (!await prepare()) return;
      const gap = R.notes.filter(t => / 비어 있음$/.test(t)).map(t => t.slice(0, -6)), c = k => R.cuts.filter(x => x.how === k).length, n = R.cuts.filter(x => x.n).length;
      const v = await dialog(`<h3>${W} 제작 요청이 준비됐어요</h3><p>파일을 저장해 담당자에게 보내면 ${W}${film ? '을' : '를'} 만들어 드려요. 여기서는 비용이 들지 않아요.</p><ul><li>제품 사진 ${R.photos.filter(p => !/_배경제거\.png$|^스타일참고_/.test(p.name)).length}장</li><li>컷 목록과 컷별 지시문 ${n}컷${!film && c('shoot') + c('ask') ? ` (${W} 생성 ${c('ai')} · 실제 촬영 ${c('shoot')} · 확인 필요 ${c('ask')})` : ''}</li></ul>${gap.length ? `<p class="od-warn">아직 비어 있는 칸: ${esc(gap.join(', '))}. 채우고 다시 누르면 더 정확해요.</p>` : ''}<div class="od-col"><button type="button" class="od-b main" data-zip>요청 파일 저장 (ZIP)</button><button type="button" class="od-b" data-copy>글만 복사 (사진 제외)</button><button type="button" class="od-b" data-v="go">결과물 넣는 자리로</button></div>`, d => { d.querySelector('[data-zip]').onclick = async e => { e.target.disabled = true; await pack(); e.target.disabled = false; e.target.textContent = '다시 저장'; }; d.querySelector('[data-copy]').onclick = () => { const t = md(R, true); d.close(); copy(t, '복사했어요. 사진은 따로 보내 주세요'); }; });
      if (v === 'go') o.box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    /* ---------- 생성 ---------- busy: { 컷: { t: 문구, at: 시작 } } · errs: { 컷: { t, raw } } */
    let run = 0, busy = {}, errs = {}, clock = 0, prog = null; const G = o.gen, U = Pricing.usd, can = c => !!(G && c.how === 'ai' && c.gen), cost = L => { const p = L.length ? Pricing.quote(L.map(c => G.item(c, R))) : null; return p ? p.total : 0; };
    const sec = t => Math.round((Date.now() - t) / 1000), leave = e => { e.preventDefault(); e.returnValue = ''; };
    function tick(on) { if (on && !clock) { clock = setInterval(() => o.box.querySelectorAll('[data-at]').forEach(x => { x.textContent = sec(+x.dataset.at) + '초'; }), 1000); addEventListener('beforeunload', leave); } if (!on && clock) { clearInterval(clock); clock = 0; removeEventListener('beforeunload', leave); } }
    function setBusy(id, t) { if (t) busy[id] = { t, at: (busy[id] && busy[id].t === t && busy[id].at) || Date.now() }; else delete busy[id]; if (t) delete errs[id]; tick(Object.keys(busy).length > 0); draw(); }
    function fail(id, w) { delete busy[id]; errs[id] = typeof w === 'string' ? { t: w, raw: '' } : w; tick(Object.keys(busy).length > 0); draw(); }
    async function put(id, data, ext, made) {   // 만든 결과를 컷 자리에. 자리가 없으면 아무 일도 안 함
      const c = R && R.cuts.find(x => x.id === id); if (!c) return; const blob = typeof data === 'string' ? blobOf(data) : data, it = { name: `${label(c)}.${ext}`, blob, ...await probe(blob), tips: [], made: made || {} };
      await place(it, c); delete busy[id]; delete errs[id]; tick(Object.keys(busy).length > 0); save(); draw();
    }
    // 지금 만들 수 없을 때: 이유를 보여주고 요청 파일로 안내
    async function blocked(st) {
      const site = st.code === 'NO_SERVER'; const v = await dialog(`<h3>지금은 만들 수 없어요</h3><p>${esc(st.reason)}</p><div class="od-col">${site ? `<a class="od-b main" href="${HandMade.SITE}${film ? 'video.html' : 'nukki.html'}" target="_blank" rel="noopener">스튜디오 사이트 열기</a>` : ''}<button type="button" class="od-b ${site ? '' : 'main'}" data-v="req">제작 요청 파일로 맡기기</button><button type="button" class="od-b" data-v="">닫기</button></div>`); if (v === 'req') start();
    }
    // ids 가 없으면 화면에서 고른 컷 전부 (이미 있는 컷은 빼고, 전부 있으면 새로)
    async function generate(ids) {
      if (run) return toast('만드는 중이에요'); const st = G.status(); if (!st.ok) return blocked(st); if (!ids && !await prepare()) return;
      const all = R.cuts.filter(can), empty = all.filter(c => !picked(c)), L = ids ? all.filter(c => ids.includes(c.id)) : empty.length ? empty : all; if (!L.length) return toast('AI로 만들 수 있는 컷이 없어요. 실제 촬영이 필요한 컷만 골라져 있어요');
      const skip = R.cuts.filter(c => c.n && !can(c)).length, note = ids ? '' : [empty.length && empty.length < all.length ? `이미 결과가 있는 ${all.length - empty.length}컷은 빼고 만들어요.` : '', !empty.length ? '모든 컷을 새로 만들어요. 지금 있는 결과는 그대로 남아요.' : '', skip ? `실제 촬영이나 확인이 필요한 ${skip}컷은 만들지 않아요.` : ''].filter(Boolean).join(' ');
      run = 1; try { if (!await StudioAPI.confirmCost(L.map(c => G.item(c, R)), { title: L.length === 1 ? `'${L[0].t}' 이미지를 만들까요?` : `이미지 ${L.length}장을 만들까요?`, note })) { run = 0; return toast('만들지 않았어요. 비용은 없어요'); } } catch (e) { run = 0; return toast(HandMade.why(e).t); }
      const q2 = L.slice(); let done = 0, bad = 0, end = null; prog = { n: L.length, done: 0, at: Date.now() }; L.forEach(c => { busy[c.id] = { t: '차례를 기다리는 중', at: Date.now() }; delete errs[c.id]; }); tick(true); draw(); if (!ids) o.box.scrollIntoView({ block: 'start' });
      const work = async () => { while (q2.length) { const c = q2.shift(); if (end) { fail(c.id, { t: end.t, raw: '' }); bad++; continue; } setBusy(c.id, '만드는 중'); try { const x = await G.make(c, R, (R.res[c.id] || {}).note || ''); await put(c.id, x.data, x.ext, x.made); done++; } catch (e) { const w = HandMade.why(e); if (w.end) end = w; bad++; fail(c.id, w); } prog.done = done + bad; draw(); } };
      try { await Promise.all([work(), work()]); } finally { run = 0; prog = null; busy = {}; tick(false); StudioAPI.dropApprovals(); draw(); } toast(bad ? `${done}장 완성, ${bad}장은 못 만들었어요. 컷에서 이유를 확인하세요` : `${done}장을 만들었어요. 원본과 비교해 주세요`); StudioAPI.init();
    }
    async function openPack(L) {
      if (run) throw new Error('이미지를 만드는 중이에요. 끝나면 다시 넣어 주세요');
      const j = L.find(f => /(^|\/)요청\.json$/.test(f.name.normalize('NFC'))); let d; try { d = JSON.parse(new TextDecoder().decode(await j.get())); } catch (e) { throw new Error('요청 파일을 읽지 못했어요'); }
      if (d.app !== 'vm-order' || !Array.isArray(d.cuts) || !Array.isArray(d.photos)) throw new Error('이 화면에서 만든 요청 파일이 아니에요'); if (d.kind !== o.kind) throw new Error(`${d.kind === 'video' ? '영상' : '사진'} 화면의 요청 파일이에요. 그 화면에서 넣어 주세요`);
      if (R && (R.extra.length || R.cuts.some(picked)) && !await ask('지금 넣어 둔 결과물을 치우고 이 요청 파일을 열까요? 필요하면 먼저 ZIP으로 저장해 주세요', '요청 파일 열기')) return;
      const s = x => String(x == null ? '' : x).slice(0, 60000), pairs = a => (Array.isArray(a) ? a : []).filter(Array.isArray).map(r => [s(r[0]), s(r[1])]), get = async n => { const f = L.find(x => x.name.normalize('NFC').endsWith(String(n).normalize('NFC'))); return f && new Blob([await f.get()], { type: TYPE[extOf(f.name).toLowerCase()] || 'text/plain' }); };
      const N = { kind: o.kind, made: s(d.made), product: s(d.product), info: pairs(d.info), notes: (d.notes || []).map(s), cuts: d.cuts.slice(0, 80).map((c, i) => ({ id: s(c.id) || 'c' + i, n: +c.n || 0, t: s(c.t), how: HOW[c.how] ? c.how : 'ask', ratio: s(c.ratio), rows: pairs(c.rows), refs: (c.refs || []).map(s), prompts: pairs(c.prompts) })), photos: [], files: [], res: {}, extra: [] };
      for (const p of d.photos.slice(0, 20)) { const b = await get('제품사진/' + p.name); if (b) N.photos.push({ name: s(p.name), main: !!p.main, blob: b }); } for (const f of (d.files || []).slice(0, 30)) { const b = await get(f.name); if (b) N.files.push({ name: s(f.name), blob: b }); }
      R = N; errs = {}; save(); draw(); toast('요청 파일을 열었어요. 완성 파일을 넣어 주세요');
    }
    // 파일 하나 확인: 정말 열리는지, 크기
    function probe(b) { return new Promise((ok, no) => { const vid = /^video\//.test(b.type), x = document.createElement(vid ? 'video' : 'img'), t = setTimeout(() => no(new Error('여는 데 너무 오래 걸려요')), 30000); const done = () => { clearTimeout(t); const w = vid ? x.videoWidth : x.naturalWidth, h = vid ? x.videoHeight : x.naturalHeight; w ? ok({ w, h, sec: vid && isFinite(x.duration) ? +x.duration.toFixed(1) : 0 }) : no(new Error('열 수 없는 파일이에요')); }; x.onerror = () => { clearTimeout(t); no(new Error('열 수 없는 파일이에요. PNG, JPG, WEBP나 MP4로 바꿔 주세요')); }; if (vid) { x.preload = 'metadata'; x.muted = true; x.onloadedmetadata = done; } else x.onload = done; x.src = url(b); }); }
    async function add(files, to) {
      const L = [], bad = []; let packed = null; say('파일 확인 중…');
      for (const f of files) { if (/\.zip$/i.test(f.name)) { try { const z = await unzip(await f.arrayBuffer()); if (z.some(x => /(^|\/)요청\.json$/.test(x.name.normalize('NFC')))) { packed = z; continue; } for (const x of z.filter(x => kindOf(x.name))) L.push({ name: x.name.split('/').pop(), blob: new Blob([await x.get()], { type: TYPE[extOf(x.name).toLowerCase()] }) }); } catch (e) { bad.push(`${f.name}: ${e.message}`); } } else L.push({ name: f.name || '붙여넣은 이미지.png', blob: f }); }
      if (packed) { try { await openPack(packed); } catch (e) { bad.push(e.message); } }
      if (L.length && !R) { say(''); return toast(`먼저 '${W} 생성'을 누르거나 요청 파일(ZIP)을 넣어 컷 자리를 만들어 주세요`); }
      let put = 0, loose = 0;
      for (const { name, blob } of L) {
        const k = kindOf(name) || (/^(image|video)\//.exec(blob.type) || [])[1]; if (!k || /heic|heif/i.test(name + blob.type)) { bad.push(`${name}: 이미지나 영상 파일이 아니거나 이 브라우저가 못 여는 형식이에요`); continue; } if (k === 'video' && !film) { bad.push(`${name}: 영상은 영상 화면에서 넣어 주세요`); continue; } if (blob.size > BIG) { bad.push(`${name}: 600MB보다 커요`); continue; }
        const b = blob.type ? blob : new Blob([blob], { type: TYPE[extOf(name).toLowerCase()] || k + '/' + (k === 'video' ? 'mp4' : 'png') }); let i; say(`${name} 여는 중…`); try { i = await probe(b); } catch (e) { bad.push(`${name}: ${e.message}`); continue; }
        const it = { name, blob: b, ...i, tips: [] }, id = to || match(name, R.cuts), c = R.cuts.find(x => x.id === id); if (c) { put++; await place(it, c); } else { loose++; R.extra.push(it); }
      }
      say(''); if (R) { save(); draw(); } bads = bad; if (bad.length) draw(); else if (L.length) toast([put && `${put}개를 컷 자리에 넣었어요`, loose && `${loose}개는 어느 컷인지 골라 주세요`].filter(Boolean).join('. ')); if (!R) draw();
    }
    let bads = [];
    async function place(it, c) {
      const s = slot(c.id), T = []; s.list.push(it); s.pick = s.list.length - 1; s.ok = {};
      const m = /^(\d+):(\d+)$/.exec(c.ratio || ''); if (m && Math.abs(it.w / it.h - m[1] / m[2]) > .03 * m[1] / m[2]) T.push(`요청한 비율은 ${c.ratio}인데 ${it.w}×${it.h}px이에요`); if (!film && Math.max(it.w, it.h) < 1200) T.push('작은 이미지예요. 상세페이지에 크게 쓰면 흐려 보여요');
      try { T.push(...(await o.inspect(url(it.blob), c, it) || [])); } catch (e) { /* 검사는 참고용 */ } it.tips = T;
    }
    const say = t => { const e = o.box.querySelector('[data-say]'); if (e) { e.textContent = t; e.hidden = !t; } };
    // 나란히 비교. 확대하면 두 사진이 같은 자리로 움직임
    function compare(c) {
      const it = picked(c); if (!it) return; let ph = main();
      dialog(`<header><h3>${c.n ? c.n + '. ' : ''}${esc(c.t)}</h3><button type="button" class="od-b" data-zoom>확대해서 보기</button><button type="button" class="od-b" data-v="">닫기</button></header>${R.photos.length > 1 ? `<div class="od-th">${R.photos.map((p, i) => `<button type="button" data-p="${i}" aria-label="원본 ${i + 1}"><img src="${url(p.blob)}" alt=""></button>`).join('')}</div>` : ''}<div class="od-cmp"><figure><figcaption>원본 사진</figcaption><div class="od-pan" data-l></div></figure><figure><figcaption>완성 ${W} · ${it.w}×${it.h}px</figcaption><div class="od-pan" data-r>${media(it.blob, 'controls playsinline loop autoplay muted')}</div></figure></div><div class="od-chk">${CHK.map(([k, t]) => `<label><input type="checkbox" data-ok="${k}" ${R.res[c.id].ok[k] ? 'checked' : ''}> ${t}${/[가-힣]$/.test(t) && (t.charCodeAt(t.length - 1) - 44032) % 28 ? '이' : '가'} ${k === 'move' ? '자연스러워요' : '같아요'}</label>`).join('')}</div>`, d => {
        const l = d.querySelector('[data-l]'), r = d.querySelector('[data-r]'), show = () => { l.innerHTML = ph ? `<img src="${url(ph.blob)}" alt="">` : '<p>원본 사진이 없어요</p>'; d.querySelectorAll('[data-p]').forEach(b => b.setAttribute('aria-pressed', R.photos[b.dataset.p] === ph)); }; show();
        d.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { ph = R.photos[b.dataset.p]; show(); }); d.querySelector('[data-zoom]').onclick = e => { const z = d.classList.toggle('zoom'); e.target.textContent = z ? '전체 보기' : '확대해서 보기'; if (z) [l, r].forEach(p => { p.scrollLeft = (p.scrollWidth - p.clientWidth) / 2; p.scrollTop = (p.scrollHeight - p.clientHeight) / 2; }); };
        let on = null; [[l, r], [r, l]].forEach(([a, b]) => { ['pointerenter', 'touchstart', 'wheel'].forEach(t => a.addEventListener(t, () => { on = a; }, { passive: true })); a.addEventListener('scroll', () => { if (on !== a) return; b.scrollLeft = a.scrollLeft / Math.max(1, a.scrollWidth - a.clientWidth) * (b.scrollWidth - b.clientWidth); b.scrollTop = a.scrollTop / Math.max(1, a.scrollHeight - a.clientHeight) * (b.scrollHeight - b.clientHeight); }); });
        d.querySelectorAll('[data-ok]').forEach(x => x.onchange = () => { R.res[c.id].ok[x.dataset.ok] = x.checked; save(); draw(); });
      }, 'od-view');
    }
    async function zip(only) {
      const L = R.cuts.filter(c => picked(c) && (!only || sure(c))); if (!L.length) return toast(only ? '확인을 마친 컷이 없어요' : `넣은 ${W}가 없어요`.replace('영상가', '영상이')); const files = [];
      for (const c of L) { const it = picked(c); files.push({ name: `${label(c)}.${extOf(it.name).toLowerCase() || (/\/(\w+)/.exec(it.blob.type) || [])[1] || 'png'}`, data: await bytes(it.blob) }); }
      files.push({ name: '검수표.md', data: enc([`# ${R.product || '제품'} ${W} 검수표`, `- 저장한 날: ${VM.today()}`, '', ...R.cuts.map(c => { const it = picked(c), s = R.res[c.id]; return `- ${c.n ? c.n + '. ' : ''}${c.t}: ${it ? `${sure(c) ? '확인 완료' : '확인 전'} · ${it.w}×${it.h}px${s.note ? ` · 수정 요청: ${s.note}` : ''}${it.tips.length ? ` · ${it.tips.join(' / ')}` : ''}` : '아직 없음'}`; })].join('\n')) });
      await VM.downloadBlob(VM.makeZip(files), `${VM.today()}_${safeName(R.product || '제품')}_완성${W}.zip`);
    }
    function draw() {
      const done = R ? R.cuts.filter(picked).length : 0, ok = R ? R.cuts.filter(sure).length : 0, y = scrollY, act0 = document.activeElement, keep = o.box.contains(act0) && act0.dataset.note != null ? { id: act0.closest('.od-c').dataset.id, a: act0.selectionStart, b: act0.selectionEnd } : null;
      if (R) o.box.querySelectorAll('[data-note]').forEach(n => { const s = R.res[n.closest('.od-c').dataset.id]; if (s) s.note = n.value.trim() ? n.value : ''; });   // 생성이 끝나 다시 그릴 때 적던 글을 잃지 않게
      const asks = () => R ? R.cuts.filter(c => picked(c) && R.res[c.id].note) : [];
      o.box.innerHTML = `<div class="step-head"><div class="step-t">컷별 결과 <span class="nk-cnt">${R ? `${done}/${R.cuts.length} 도착 · 확인 완료 ${ok}` : ''}</span></div><div class="step-hint">결과는 이 브라우저 안에만 보관돼요. 끝나면 ZIP으로 저장하세요</div></div>
        ${prog ? `<div class="od-prog" role="status"><b>${prog.n}장 중 ${prog.done}장 끝났어요</b> · <span data-at="${prog.at}">${sec(prog.at)}초</span> 지남. 이 창을 닫지 마세요<progress max="${prog.n}" value="${prog.done}"></progress></div>` : ''}
        <p class="od-say" data-say role="status" hidden></p>${warn ? `<p class="od-warn">${esc(warn)}</p>` : ''}${bads.length ? `<div class="od-warn" role="alert"><b>${bads.length}개는 넣지 못했어요</b><br>${bads.map(esc).join('<br>')}</div>` : ''}
        ${R && R.extra.length ? `<div class="od-extra"><b>어느 컷인지 골라 주세요 (${R.extra.length}개)</b>${R.extra.map((it, i) => `<div>${media(it.blob, 'muted playsinline preload="metadata"')}<span>${esc(it.name)}</span><select data-to="${i}" aria-label="${esc(it.name)} 컷 고르기"><option value="">컷 고르기</option>${R.cuts.map(c => `<option value="${esc(c.id)}">${c.n ? c.n + '. ' : ''}${esc(c.t)}</option>`).join('')}</select><button type="button" class="od-x" data-xx="${i}" aria-label="빼기">×</button></div>`).join('')}</div>` : ''}
        ${R ? `<div class="od-bar"><button type="button" class="od-b main" data-a="zip" ${done ? '' : 'disabled'}>완성 ${W} ZIP 저장 (${done}개)</button><button type="button" class="od-b" data-a="zipok" ${ok ? '' : 'disabled'}>확인한 것만 저장 (${ok}개)</button><button type="button" class="od-b" data-a="notes" ${asks().length ? '' : 'hidden'}>수정 요청 ${asks().length}개 복사</button><button type="button" class="od-b" data-a="pack">요청 파일 다시 저장</button></div>
        <div class="od-grid">${R.cuts.map(c => { const it = picked(c), s = R.res[c.id] || { list: [], ok: {}, note: '' }, p = main(); const w = busy[c.id], er = errs[c.id], one = can(c) ? `약 ${U(cost([c]))}` : ''; return `<article class="od-c ${it ? (sure(c) ? 'ok' : 'got') : ''}" data-id="${esc(c.id)}"><header><b>${c.n ? c.n + '. ' : ''}${esc(c.t)}</b><i class="k ${c.how}">${HOW[c.how]}</i></header>
          ${w ? `<div class="od-busy"><div class="nk-spin"></div><b>${esc(w.t)}</b><span data-at="${w.at}">${sec(w.at)}초</span></div>` : ''}${er ? `<div class="od-fail" role="alert"><b>만들지 못했어요</b><br>${esc(er.t)}${er.raw && er.raw !== er.t ? `<br><small>${esc(er.raw)}</small>` : ''}</div>` : ''}
          ${it ? `<div class="od-pair"><figure>${p ? `<img src="${url(p.blob)}" alt="">` : ''}<figcaption>원본</figcaption></figure><figure>${media(it.blob)}<figcaption>완성 · ${it.w}×${it.h}${it.sec ? ` · ${it.sec}초` : ''}${it.made && it.made.usd != null ? `<br>여기서 만듦 · 약 ${U(it.made.usd)}` : ''}</figcaption></figure></div>${s.list.length > 1 ? `<div class="od-vs">${s.list.map((x, i) => `<button type="button" data-ver="${i}" aria-pressed="${i === s.pick}">${i + 1}안</button>`).join('')}</div>` : ''}<button type="button" class="od-b main" data-a="cmp">원본과 크게 비교</button>${it.tips.map(t => `<p class="od-tip">${esc(t)}</p>`).join('')}<div class="od-chk">${CHK.map(([k, t]) => `<label><input type="checkbox" data-ok="${k}" ${s.ok[k] ? 'checked' : ''}> ${t}</label>`).join('')}</div><textarea rows="2" data-note placeholder="${can(c) ? '고칠 점을 적고 다시 만들기를 누르면 반영해요' : '고칠 점이 있으면 적어 주세요'}" aria-label="${esc(c.t)} 고칠 점">${esc(s.note)}</textarea>` : w ? '' : `<button type="button" class="od-empty" data-a="put" style="aspect-ratio:${/^\d+:\d+$/.test(c.ratio || '') ? c.ratio.replace(':', '/') : '4/5'}"><span>+</span>완성 ${W} 넣기</button>`}
          <div class="od-row">${can(c) && !w ? `<button type="button" class="od-b ${it ? '' : 'main'}" data-a="gen" ${run ? 'disabled' : ''}>${it || er ? '다시 만들기' : '이 컷 만들기'} · ${one}</button>` : ''}${it ? `<button type="button" class="od-b" data-a="dl">저장</button><button type="button" class="od-b" data-a="put">다시 받은 파일 넣기</button><button type="button" class="od-b" data-a="del">빼기</button>` : ''}${c.prompts && c.prompts.length ? '<button type="button" class="od-b" data-a="copy">지시문 복사</button>' : ''}</div></article>`; }).join('')}</div>` : ''}
        <div class="od-drop ${R ? 'sub' : ''}" data-drop><b>${R ? `다른 곳에서 만든 ${W}${film ? '을' : '를'} 넣기` : '아직 컷 자리가 없어요'}</b><span>${R ? `여러 개를 한꺼번에 넣어도 돼요. 파일 이름 앞 번호(01_, 02_)로 컷을 찾아요. ZIP도 돼요` : `'${W} 생성'을 누르면 컷마다 자리가 생겨요. 받은 요청 파일(ZIP)이 있으면 여기에 넣어도 열려요`}</span><button type="button" class="od-b main" data-pick>${R ? `완성 ${W} 고르기` : '요청 파일 열기'}</button><input type="file" accept="${film ? 'video/*,image/*' : 'image/*'},.zip" multiple hidden></div>`;
      const box = o.box, dz = box.querySelector('[data-drop]'), fi = box.querySelector('input[type=file]'); let to = '';
      box.querySelector('[data-pick]').onclick = () => { to = ''; fi.click(); }; fi.onchange = () => { const L = [...fi.files], t = to; fi.value = ''; add(L, t); };
      const drop = (el, id) => { ['dragenter', 'dragover'].forEach(k => el.addEventListener(k, e => { e.preventDefault(); e.stopPropagation(); el.classList.add('over'); })); el.addEventListener('dragleave', () => el.classList.remove('over')); el.addEventListener('drop', e => { e.preventDefault(); e.stopPropagation(); el.classList.remove('over'); add([...e.dataTransfer.files], id); }); }; drop(dz, '');
      box.querySelectorAll('[data-to]').forEach(s => s.onchange = async () => { const c = R.cuts.find(x => x.id === s.value); if (!c) return; const [it] = R.extra.splice(+s.dataset.to, 1); await place(it, c); save(); draw(); });
      box.querySelectorAll('[data-xx]').forEach(b => b.onclick = async () => { const it = R.extra[+b.dataset.xx]; if (await ask(`${it.name} 파일을 여기서 뺄까요?`, '빼기')) { R.extra.splice(R.extra.indexOf(it), 1); save(); draw(); } });
      const act = { zip: () => zip(false), zipok: () => zip(true), pack, notes: () => copy([`${R.product || '제품'} ${W} 수정 요청`, '', ...asks().map(c => `${c.n ? c.n + '. ' : ''}${c.t}: ${R.res[c.id].note}`)].join('\n'), '수정 요청을 복사했어요') }; box.querySelectorAll('.od-bar [data-a]').forEach(b => b.onclick = async () => { b.disabled = true; try { await act[b.dataset.a](); } catch (e) { toast('저장하지 못했어요: ' + (e.message || e)); } b.disabled = false; });
      // 고칠 점을 적자마자 이어 누른 버튼이 안 먹지 않게, 메모는 저장만 하고 화면을 다시 그리지 않음
      box.querySelectorAll('.od-c').forEach(d => { const c = R.cuts.find(x => x.id === d.dataset.id), s = slot(c.id), it = picked(c); drop(d, c.id);
        d.querySelectorAll('[data-a]').forEach(b => b.onclick = async () => { const a = b.dataset.a; if (a === 'put') { to = c.id; fi.click(); } if (a === 'gen') { s.note = (d.querySelector('[data-note]') || { value: s.note }).value.trim(); generate([c.id]); } if (a === 'cmp') compare(c); if (a === 'dl') VM.downloadBlob(it.blob, `${label(c)}.${extOf(it.name).toLowerCase() || 'png'}`); if (a === 'copy') copy(c.prompts.map(([t, p]) => (c.prompts.length > 1 ? `[${t}]\n` : '') + p).join('\n\n'), c.refs && c.refs.length ? `복사했어요. 함께 올릴 사진: ${c.refs.join(', ')}` : '지시문을 복사했어요'); if (a === 'del' && await ask(`${c.t} 컷에서 이 파일을 뺄까요? 되돌릴 수 없어요`, '빼기')) { s.list.splice(s.pick, 1); s.pick = Math.max(0, s.list.length - 1); s.ok = {}; save(); draw(); } });
        d.querySelectorAll('[data-ver]').forEach(b => b.onclick = () => { s.pick = +b.dataset.ver; s.ok = {}; save(); draw(); }); d.querySelectorAll('[data-ok]').forEach(x => x.onchange = () => { s.ok[x.dataset.ok] = x.checked; save(); draw(); }); const n = d.querySelector('[data-note]'); if (n) n.onchange = () => { s.note = n.value.trim(); save(); const k = asks().length, x = box.querySelector('[data-a=notes]'); x.hidden = !k; x.textContent = `수정 요청 ${k}개 복사`; }; });
      if (keep) { const n = [...box.querySelectorAll('.od-c')].find(x => x.dataset.id === keep.id)?.querySelector('[data-note]'); if (n) { n.focus({ preventScroll: true }); n.setSelectionRange(keep.a, keep.b); } }
      scrollTo(0, y);
    }
    draw(); const ready = db('readonly', s => s.get(o.kind)).then(r => { if (r && r.cuts && !R) { R = r; draw(); } }).catch(() => {});
    return { start: () => ready.then(start), generate: ids => ready.then(() => generate(ids)), prepare: () => ready.then(prepare), blocked, setBusy, fail, put, add, ready, get data() { return R; } };
  }
  return { mount, match, carry, md, unzip, label };
})();
if (typeof module !== 'undefined') module.exports = Order;
