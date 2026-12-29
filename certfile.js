/* ============================================================
   certfile.js — 인증·시험 카드에 붙이는 원본 파일 (서버 테스트·화면 공용, 무료, 외부로 보내지 않음)
   · 파일은 작업의 files 에 한 번만 두고, 카드(b.certs)에는 연결 번호(fid)만 적음. 버전·되돌리기 기록이 커지지 않게
   · 넣은 원본만 씀. 만들거나 고치지 않음. 5MB를 넘는 사진만 크기를 줄이고 "줄인 사본"이라고 표시함
   · 파일 속 글자는 읽지 않음. 종류·번호·기관은 사람이 적어야 검수를 통과함
   ============================================================ */
(function (root, make) { const m = make(); if (typeof module === 'object' && module.exports) module.exports = m; else root.CertFile = m; })(typeof self !== 'undefined' ? self : this, () => {
  const MB = 1048576, LIM = { one: 5 * MB, all: 12 * MB, raw: 30 * MB }, S = v => String(v == null ? '' : v).trim(), L = v => Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : [];
  const EXT = { 'application/pdf': 'pdf', 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif' }, ACCEPT = '.pdf,application/pdf,image/png,image/jpeg,image/webp,image/gif';
  const size = n => !n ? '0KB' : n >= MB ? (n / MB).toFixed(1).replace(/\.0$/, '') + 'MB' : Math.max(1, Math.round(n / 1024)) + 'KB', isPdf = f => f.type === 'application/pdf', kind = f => isPdf(f) ? 'PDF' : EXT[f.type].toUpperCase();
  // 이름이 아니라 파일 앞부분으로 종류를 가림
  function sniff(u) {
    const t = (a, b) => String.fromCharCode(...u.subarray(a, b)); if (t(0, 1024).includes('%PDF-')) return 'application/pdf'; if (u[0] === 0x89 && t(1, 4) === 'PNG') return 'image/png'; if (u[0] === 0xff && u[1] === 0xd8 && u[2] === 0xff) return 'image/jpeg'; if (t(0, 4) === 'RIFF' && t(8, 12) === 'WEBP') return 'image/webp'; if (/^GIF8[79]a$/.test(t(0, 6))) return 'image/gif'; return t(4, 8) === 'ftyp' && /hei[cxs]|hev|mif1|msf1/.test(t(8, 12)) ? 'heic' : '';
  }
  const bytesOf = url => { const i = url.indexOf(',') + 1, n = url.length - i; return Math.floor(n * 3 / 4) - (url.endsWith('==') ? 2 : url.endsWith('=') ? 1 : 0); };
  const nameOf = (n, type) => { const base = S(n).replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '').split(/[\\/]/).pop().replace(/\.[A-Za-z0-9]{1,5}$/, '').slice(0, 80).trim(); return (base || '인증서') + '.' + EXT[type]; };
  const ok64 = s => s.length > 3 && s.length % 4 === 0 && !/[^A-Za-z0-9+/]/.test(s.slice(0, -2)) && /^(?:[A-Za-z0-9+/][A-Za-z0-9+/=]|==)$/.test(s.slice(-2));
  // 작업 파일·공유 링크로 들어온 값: 모양이 맞는 것만 남김. 첨부 칸이 없는 옛 작업은 빈 목록
  function clean(v) {
    const seen = new Set(); let sum = 0; return L(v).slice(0, 60).map(f => {
      const m = typeof f.url === 'string' && /^data:([a-z]+\/[a-z]+);base64,/.exec(f.url); if (!m || !Object.hasOwn(EXT, m[1]) || !/^\w{1,40}$/.test(f.id) || seen.has(f.id) || !ok64(f.url.slice(m[0].length))) return null;
      const n = bytesOf(f.url); if (!n || n > LIM.one || sum + n > LIM.all) return null; seen.add(f.id); sum += n; const o = { id: f.id, name: nameOf(f.name, m[1]), type: m[1], size: n, url: f.url }; if (typeof f.th === 'string' && f.th.length < 400000 && f.th.startsWith('data:image/jpeg;base64,') && ok64(f.th.slice(23))) o.th = f.th; ['pages', 'was'].forEach(k => { const x = Math.round(+f[k]); if (x > 0 && x < 1e10) o[k] = x; }); return o;
    }).filter(Boolean);
  }
  const ids = b => new Set(L(b && b.certs).map(c => S(c.fid)).filter(Boolean)), used = (b, files) => { const I = ids(b); return L(files).filter(f => I.has(f.id)); }, total = (b, files) => used(b, files).reduce((n, f) => n + f.size, 0);
  // 파일이 있어도 비어 있으면 확인이 필요한 칸
  const lack = c => [['kind', '종류'], ['no', '번호'], ['org', '기관']].filter(([k]) => !S(c[k])).map(x => x[1]), block = c => !S(c.kind) || !S(c.org) || !S(c.no) && !S(c.res);
  // 지금 쓰는 첨부 [{ i, c, f, lack }]. 근거 단락을 뺀 작업이면 내보내지 않음
  const list = (b, files) => b && b.na && b.na.cert ? [] : L(b && b.certs).map((c, i) => ({ i, c, f: L(files).find(f => f.id === S(c.fid)), lack: lack(c) })).filter(x => x.f);
  const state = x => x.lack.length ? `자료 있음 · ${x.lack.join('·')} 확인 필요` : '자료 있음 · 적은 값과 원본이 같은지 확인하세요';
  function audit(b, files, add) {
    list(b, files).forEach(x => { if (x.lack.length) add(0, block(x.c) ? 'high' : 'mid', `인증서 파일은 있지만 ${x.lack.join('·')} 확인이 필요해요: ${x.f.name}`, '파일만으로는 통과하지 않아요. 원본에 적힌 그대로 1단계 근거·인증 칸에 적으세요'); });
    const ok = list(b, files).filter(x => !x.lack.length); if (ok.length) add(0, 'low', `인증서 파일 ${ok.length}개는 글자를 읽어 대조하지 않았어요`, '적은 종류·번호·기관이 원본과 같은지 눈으로 확인하세요');
  }
  const cell = t => S(t).replace(/\|/g, '/').replace(/\s*\n\s*/g, ' ');
  const md = (b, files) => { const A = list(b, files); return A.length ? ['', '## 첨부한 인증서 파일', '', '| 번호 | 인증·시험 | 파일 | 상태 |', '|---|---|---|---|', ...A.map((x, n) => `| ${n + 1} | ${cell(x.c.kind) || '종류 확인 필요'} | ${cell(x.f.name)} (${size(x.f.size)}${x.f.was ? ', 줄인 사본' : ''}) | ${state(x)} |`), ''].join('\n') : ''; };
  // 내보내기: 넣은 파일을 그대로 담음
  const DIR = '인증서_원본', safe = t => S(t).replace(/[\\/:*?"<>|\s]+/g, '_').replace(/^[_.]+|_+$/g, '');
  const pack = (b, files, toBytes) => { const A = list(b, files); return A.length ? [...A.map((x, n) => ({ name: `${DIR}/${String(n + 1).padStart(2, '0')}_${[safe(x.c.kind).slice(0, 30), safe(x.f.name.replace(/\.\w+$/, '')).slice(0, 60)].filter(Boolean).join('_')}.${EXT[x.f.type]}`, data: toBytes(x.f.url) })), { name: `${DIR}/인증서_목록.md`, data: new TextEncoder().encode(md(b, files).trim() + '\n\n심사나 확인 요청을 받았을 때 내는 자료예요. 상세페이지에 올리는 이미지가 아니에요.\n') }] : []; };

  /* ---------- 파일 읽기 (브라우저) ---------- */
  const b64 = u => { let t = ''; for (let i = 0; i < u.length; i += 32768) t += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(t); };
  const limitText = `PDF·JPG·PNG·WebP·GIF · 파일당 ${LIM.one / MB}MB, 전체 ${LIM.all / MB}MB까지`;
  // left: 더 넣을 수 있는 용량
  async function read(file, id, left, say = () => {}) {
    if (!file.size) throw new Error('빈 파일이에요'); if (file.size > LIM.raw) throw new Error(`파일이 ${size(file.size)}예요. 사진도 ${LIM.raw / MB}MB까지만 읽을 수 있어요`);
    let u = new Uint8Array(await file.arrayBuffer()), type = sniff(u), was = 0; if (type === 'heic') throw new Error('아이폰 HEIC 사진은 못 넣어요. JPG로 저장해서 넣어 주세요'); if (!type) throw new Error('PDF, JPG, PNG, WebP, GIF만 넣을 수 있어요'); const o = { id };
    if (type === 'application/pdf') {
      if (u.length > LIM.one) throw new Error(`PDF가 ${size(u.length)}예요. 파일당 ${LIM.one / MB}MB까지예요. 인증서가 있는 쪽만 남기거나 용량을 줄여서 넣어 주세요`);
      if (u.length <= left) { say('미리보기 만드는 중…'); try { const t = await FileText.pdfThumb(u.slice().buffer, 480); o.th = t.url; o.pages = t.pages; } catch (e) { /* 암호가 걸렸거나 그릴 수 없는 PDF: 표시만 함 */ } }
    } else {
      let url = `data:${type};base64,${b64(u)}`, img; try { img = await VM.loadImg(url); } catch (e) { throw new Error('열 수 없는 이미지예요. 파일이 깨졌는지 확인해 주세요'); }
      if (u.length > LIM.one) { say('큰 사진을 줄이는 중…'); was = u.length; for (const m of [3200, 2600, 2000, 1600]) { url = await VM.refJpeg(url, m); u = VM.dataURLBytes(url); if (u.length <= LIM.one) break; } type = 'image/jpeg'; if (u.length > LIM.one) throw new Error('사진을 줄여도 5MB를 넘어요. 더 작은 파일을 넣어 주세요'); }
      o.th = await VM.refJpeg(url, 480);
    }
    if (u.length > left) throw new Error(`첨부 전체 용량 ${LIM.all / MB}MB를 넘어요. 지금 ${size(Math.max(0, left))}까지 더 넣을 수 있어요`);
    Object.assign(o, { name: nameOf(file.name, type), type, size: u.length, url: `data:${type};base64,${b64(u)}` }); if (was) o.was = was; return o;
  }
  return { LIM, EXT, ACCEPT, DIR, limitText, size, isPdf, kind, sniff, clean, ids, used, total, lack, block, list, state, audit, md, pack, read };
});
