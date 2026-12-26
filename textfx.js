/* ============================================================
   textfx.js — 글자 글꼴 · 움직임 · 디자인 시안 (화면 전용, 무료)
   · 세정 대표님이 만든 "텍스트 → 영상 스튜디오"(studio/)의 글꼴 목록과 움직임 16종을 상세페이지 제목에 맞게 옮김
   · stamp(쾅 찍기), pulse(강조 낱말 두근)는 새로 추가
   ============================================================ */
const TextFX = (() => {
  // z: 같은 크기로 보이게 맞추는 배율 · w: 쓸 수 있는 굵기
  const FONTS = {
    noto: { ko: '노토 산스', g: '고딕', f: "'Noto Sans KR'", w: [500, 700, 900], z: 1 },
    nanum: { ko: '나눔고딕', g: '고딕', f: "'Nanum Gothic'", w: [700, 800], z: 1.02 },
    black: { ko: '블랙한산스', g: '굵은 제목', f: "'Black Han Sans'", w: [400], z: 1.08 },
    dohyeon: { ko: '도현', g: '굵은 제목', f: "'Do Hyeon'", w: [400], z: 1.1 },
    gugi: { ko: '구기', g: '굵은 제목', f: "'Gugi'", w: [400], z: .98 },
    jua: { ko: '주아', g: '둥근', f: "'Jua'", w: [400], z: 1.08 },
    yeonsung: { ko: '연성', g: '둥근', f: "'Yeon Sung'", w: [400], z: 1.12 },
    dodum: { ko: '고운돋움', g: '둥근', f: "'Gowun Dodum'", w: [400], z: 1.02 },
    dongle: { ko: '동글', g: '둥근', f: "'Dongle'", w: [700, 400], z: 1.55 },
    serif: { ko: '노토 명조', g: '명조', f: "'Noto Serif KR'", w: [600, 400], z: 1 },
    myeongjo: { ko: '나눔명조', g: '명조', f: "'Nanum Myeongjo'", w: [800, 700, 400], z: 1.04 },
    batang: { ko: '고운바탕', g: '명조', f: "'Gowun Batang'", w: [700, 400], z: 1.04 },
    song: { ko: '송명', g: '명조', f: "'Song Myung'", w: [400], z: 1.06 },
    gaegu: { ko: '개구쟁이', g: '손글씨', f: "'Gaegu'", w: [700, 400], z: 1.22 },
    pen: { ko: '나눔 펜', g: '손글씨', f: "'Nanum Pen Script'", w: [400], z: 1.42 },
    brush: { ko: '나눔 붓', g: '손글씨', f: "'Nanum Brush Script'", w: [400], z: 1.45 },
    gamja: { ko: '감자꽃', g: '손글씨', f: "'Gamja Flower'", w: [400], z: 1.2 },
    melody: { ko: '하이멜로디', g: '손글씨', f: "'Hi Melody'", w: [400], z: 1.28 },
    cute: { ko: '큐트', g: '손글씨', f: "'Cute Font'", w: [400], z: 1.55 },
    kirang: { ko: '기랑해랑', g: '손글씨', f: "'Kirang Haerang'", w: [400], z: 1.2 },
    dokdo: { ko: '독도', g: '손글씨', f: "'Dokdo'", w: [400], z: 1.3 },
  };
  // 강조한 말(**별표**)을 꾸미는 모양
  const MARKS = { color: '색만', mark: '형광펜', under: '밑줄', box: '색 상자' };
  // g: 묶음 · loop: 계속 움직임 · d: 기본 길이(초)
  const ANIMS = {
    typing: { ko: '타이핑', g: '차례로 나오기', d: 2.4 }, fadeUp: { ko: '떠오르기', g: '차례로 나오기', d: 1.8 }, slideInLeft: { ko: '왼쪽에서 밀려오기', g: '차례로 나오기', d: 1.8 }, pop: { ko: '한 글자씩 팝', g: '차례로 나오기', d: 1.8 }, bounce: { ko: '통통 떨어지기', g: '차례로 나오기', d: 2.2 }, zoom: { ko: '커지며 등장', g: '차례로 나오기', d: 1.2 }, stamp: { ko: '쾅 찍기', g: '차례로 나오기', d: 1.2 },
    emphasize: { ko: '한 줄씩, 강조말 색', g: '강조하기', d: 2 }, highlight: { ko: '형광펜 긋기', g: '강조하기', d: 2 }, highlightWipe: { ko: '색 상자가 덮기', g: '강조하기', d: 2.4 }, underlineLines: { ko: '밑줄 긋기', g: '강조하기', d: 2.2 }, boxExpand: { ko: '상자 펼치기', g: '강조하기', d: 2 }, countUp: { ko: '숫자 올라가기', g: '강조하기', d: 1.8 }, pulse: { ko: '강조말 두근두근', g: '강조하기', d: 2, loop: true },
    wave: { ko: '물결', g: '계속 움직이기', d: 2, loop: true }, swing: { ko: '흔들흔들', g: '계속 움직이기', d: 2, loop: true }, bounceLoop: { ko: '통통 튀기', g: '계속 움직이기', d: 2, loop: true }, slideAcross: { ko: '옆으로 흐르기', g: '계속 움직이기', d: 4, loop: true },
  };
  const cl = v => v < 0 ? 0 : v > 1 ? 1 : v, cubic = x => 1 - Math.pow(1 - x, 3), back = x => { const c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); }, expo = x => x >= 1 ? 1 : 1 - Math.pow(2, -10 * x);
  const bounceE = x => { const n = 7.5625, d = 2.75; if (x < 1 / d) return n * x * x; if (x < 2 / d) { x -= 1.5 / d; return n * x * x + .75; } if (x < 2.5 / d) { x -= 2.25 / d; return n * x * x + .9375; } x -= 2.625 / d; return n * x * x + .984375; };
  const fam = k => (FONTS[k] || FONTS.noto).f + ', ' + ((FONTS[k] || {}).g === '명조' ? 'serif' : 'sans-serif');
  const weight = (k, want) => { const w = (FONTS[k] || FONTS.noto).w; return w.includes(want) ? want : w[0]; };

  /* ---------- 글꼴 받기 ---------- */
  const asked = new Map();
  function need(keys) {
    return Promise.all([...new Set(keys)].filter(k => FONTS[k] && k !== 'noto' && k !== 'serif').map(k => {
      if (asked.has(k)) return asked.get(k); const F = FONTS[k], l = document.createElement('link'); l.rel = 'stylesheet';
      l.href = `https://fonts.googleapis.com/css2?family=${F.f.replace(/'/g, '').replace(/ /g, '+')}${F.w.length > 1 || F.w[0] !== 400 ? ':wght@' + [...F.w].sort((a, b) => a - b).join(';') : ''}&display=swap`;
      const p = new Promise(ok => { const t = setTimeout(ok, 8000); l.onload = l.onerror = () => { clearTimeout(t); ok(); }; }); asked.set(k, p); document.head.appendChild(l); return p;
    }));
  }

  /* ---------- 글자 자리 ---------- */
  // e: layout.js 의 글자 요소. 한 글자씩 자리와 강조 여부를 구함
  function chars(x, e) {
    x.font = `${e.weight} ${e.size}px ${e.font}`; let gi = 0;
    const lines = e.lines.map((l, i) => { const lw = l.reduce((s, r) => s + x.measureText(r.t).width, 0); let px = e.x + (e.align === 'center' ? (e.w - lw) / 2 : 0); const x0 = px, y = e.y + i * e.size * e.lh + e.size * (e.lh / 2 + .36), C = []; for (const r of l) { let pre = ''; for (const ch of r.t) { const a = x.measureText(pre).width; pre += ch; const w = x.measureText(pre).width - a; C.push({ ch, x: px + a, w, y, hl: r.hl, gi: gi++ }); } px += x.measureText(r.t).width; } return { i, x0, w: lw, y, C, mid: y - e.size * .36 }; });
    return { lines, n: Math.max(1, gi), any: lines.some(l => l.C.some(c => c.hl)) };
  }
  const plate = (x, a, y, w, h, r) => { if (w <= 0 || h <= 0) return; x.beginPath(); x.roundRect(a, y, w, h, Math.min(r, w / 2, h / 2)); x.fill(); };
  // 강조말이 줄마다 차지하는 자리
  const spans = l => { const o = []; l.C.forEach(c => { const p = o[o.length - 1]; if (!c.hl) { if (p && p.end === c.gi && c.ch.trim()) p.near = 1; return; } if (p && p.end === c.gi) { p.b = c.x + c.w; p.end++; } else o.push({ a: c.x, b: c.x + c.w, end: c.gi + 1 }); }); return o; };
  const onText = c => { const m = /^#(..)(..)(..)$/.exec(c || ''); return m && (parseInt(m[1], 16) * .299 + parseInt(m[2], 16) * .587 + parseInt(m[3], 16) * .114) > 150 ? '#15171a' : '#ffffff'; };
  function deco(x, e, s, l, p) { // 강조 모양 하나를 p(0~1)만큼 그림
    const z = e.size, w = (s.b - s.a) * p; if (e.hs === 'mark') { x.save(); x.globalAlpha *= .38; x.fillStyle = e.hl; plate(x, s.a - z * .05, l.mid - z * .06, w + z * .1 * p, z * .52, z * .05); x.restore(); } else if (e.hs === 'under') { x.fillStyle = e.hl; plate(x, s.a, l.y + z * .11, w, Math.max(4, z * .09), z); } else if (e.hs === 'box') { x.fillStyle = e.hl; plate(x, s.a - z * .1, l.mid - z * .58, w + z * (s.near ? .11 : .2) * p, z * 1.16, z * .1); }
  }
  const tone = (e, c) => !c.hl ? e.color : e.hs === 'box' ? onText(e.hl) : e.hs === 'mark' || e.hs === 'under' ? e.color : e.hl;
  // 멈춘 상태의 강조 모양 (layout.js 가 씀)
  function still(x, e) { if (!e.hs || e.hs === 'color') return; chars(x, e).lines.forEach(l => spans(l).forEach(s => deco(x, e, s, l, 1))); }

  /* ---------- 한 장면 ----------  t: 초, D: 길이 */
  function draw(x, e, k, t, D) {
    const A = ANIMS[k]; if (!A) return; const L = chars(x, e), z = e.size, F = `${e.weight} ${z}px ${e.font}`, all = !L.any; x.save(); x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    const put = (c, o = {}) => { const a = o.alpha == null ? 1 : cl(o.alpha); if (!a || o.s === 0) return; x.save(); x.globalAlpha *= a; x.translate(c.x + c.w / 2 + (o.dx || 0), c.y + (o.dy || 0)); if (o.rot || o.s != null) { x.translate(0, -z * .36); if (o.rot) x.rotate(o.rot); if (o.s != null) x.scale(o.s, o.s); x.translate(0, z * .36); } x.font = F; x.fillStyle = o.color || tone(e, c); x.fillText(o.ch || c.ch, 0, 0); x.restore(); };
    const each = f => L.lines.forEach(l => l.C.forEach(c => put(c, f(c, l)))), marks = p => { if (p > 0) L.lines.forEach(l => spans(l).forEach(s => deco(x, e, s, l, p))); };
    const seq = (c, dur) => { const st = L.n > 1 ? Math.max(0, (D * .86 - dur) / (L.n - 1)) : 0; return cl((t - c.gi * st) / dur); }, row = (l, share, dur) => cl((t - l.i * D * share / L.lines.length) / (D * dur)), late = cl((t - D * .78) / (D * .2)), T = t * Math.PI * 2 / D;
    if (k === 'typing') { const per = D * .92 / L.n, n = Math.floor(t / per + 1e-6); marks(late); each(c => ({ alpha: c.gi < n ? 1 : 0 })); const c = L.lines.flatMap(l => l.C).find(q => q.gi === n); if (c && Math.floor(t * 5) % 2 === 0) { x.fillStyle = e.color; x.fillRect(c.x + 2, c.y - z * .82, Math.max(3, z * .05), z * .95); } }
    else if (k === 'fadeUp') { marks(late); each(c => { const p = seq(c, D * .4); return { alpha: p, dy: (1 - cubic(p)) * z * .5 }; }); }
    else if (k === 'slideInLeft') { marks(late); each(c => { const p = seq(c, D * .34); return { alpha: p * 2, dx: -(1 - cubic(p)) * Math.min(z * 3, Math.max(0, e.x - z * .1)) }; }); }
    else if (k === 'pop') { marks(late); each(c => { const p = seq(c, D * .35); return { alpha: p * 2, s: Math.max(0, back(p)) }; }); }
    else if (k === 'bounce') { marks(late); each(c => { const p = seq(c, D * .42); return { alpha: p > 0 ? 1 : 0, dy: -(1 - bounceE(p)) * z * .4 }; }); }
    else if (k === 'zoom' || k === 'stamp') { const p = cl(t / (D * (k === 'zoom' ? .75 : .32))), x0 = Math.min(...L.lines.map(l => l.x0)), x1 = Math.max(...L.lines.map(l => l.x0 + l.w)), W = e.fullW || e.x * 2 + e.w, cx = (x0 + x1) / 2,
      // 커진 글자가 화면 밖으로 잘리거나 위아래 문장을 덮지 않는 만큼만 키움
      top = Math.max(1, Math.min(1.18, (Math.min(cx, W - cx) - z * .16) * 2 / Math.max(1, x1 - x0))), s = k === 'zoom' ? Math.max(.01, Math.min(top, back(p))) : top - (top - 1) * p * p, cy = e.y + L.lines.length * z * e.lh / 2, sh = k === 'stamp' && p >= 1 ? Math.max(0, 1 - (t - D * .32) / (D * .3)) * Math.sin(t * 70) * z * .07 : 0; x.save(); x.translate(cx + sh, cy); x.scale(s, s); x.translate(-cx, -cy); x.globalAlpha = cl(p * 1.6); marks(1); each(() => ({})); x.restore(); }
    else if (k === 'emphasize') { L.lines.forEach(l => { const p = row(l, .5, .34); l.C.forEach(c => put(c, { alpha: p, dy: (1 - cubic(p)) * z * .5, ...(c.hl && late < .5 ? { color: e.color } : {}) })); }); marks(late); if (e.hs === 'box' && late > 0) each(c => ({ alpha: c.hl ? 1 : 0 })); }
    else if (k === 'highlight') { const p = cubic(cl((t - D * .4) / (D * .5))), q = { ...e, hs: 'mark' }; L.lines.forEach(l => { const ss = all ? [{ a: l.x0, b: l.x0 + l.w }] : spans(l); ss.forEach(s => deco(x, q, s, l, p)); }); each((c, l) => ({ alpha: row(l, .25, .25), color: e.color })); }
    else if (k === 'highlightWipe') { const p = cl((t - D * .42) / (D * .46)), q = { ...e, hs: 'box' }; L.lines.forEach(l => { const ss = all ? [{ a: l.x0, b: l.x0 + l.w }] : spans(l), a = row(l, .25, .25), dy = (1 - cubic(a)) * z * .4; if (p > 0) ss.forEach(s => deco(x, q, s, l, p)); l.C.forEach(c => { const s = ss.find(v => c.x >= v.a - 1 && c.x < v.b), on = s && p > 0 && s.a + (s.b - s.a) * p >= c.x + c.w / 2; put(c, { alpha: a, dy, color: on ? onText(e.hl) : e.color }); }); }); }
    else if (k === 'underlineLines') { const q = { ...e, hs: 'under' }; L.lines.forEach(l => { const a = row(l, .45, .28), p = cubic(cl((t - l.i * D * .45 / L.lines.length - D * .2) / (D * .3))), ss = all ? [{ a: l.x0, b: l.x0 + l.w }] : spans(l); if (p > 0) ss.forEach(s => deco(x, q, s, l, p)); l.C.forEach(c => put(c, { alpha: a, dy: (1 - cubic(a)) * z * .35, color: e.color })); }); }
    else if (k === 'boxExpand') { L.lines.forEach(l => { const p = row(l, .4, .3); if (p <= 0 || !l.C.length) return; const b = Math.max(0, back(p)), w = (l.w + z * .5) * b, h = z * 1.22 * cl(b * 1.3), cx = l.x0 + l.w / 2; x.fillStyle = e.hl; plate(x, cx - w / 2, l.mid - h / 2, w, h, z * .14); const a = cl((t - l.i * D * .4 / L.lines.length - D * .16) / (D * .18)); l.C.forEach(c => put(c, { alpha: a, color: onText(e.hl) })); }); }
    else if (k === 'countUp') { marks(1); const txt = L.lines.map(l => l.C.map(c => c.ch).join('')).join(''), m = /\d[\d,]*\.?\d*/.exec(txt); if (!m) { each(() => ({})); x.restore(); return; } const a = Array.from(txt.slice(0, m.index)).length, b = a + m[0].length, v = +m[0].replace(/,/g, ''), dec = (m[0].split('.')[1] || '').length, now = (v * expo(cl(t / (D * .94)))).toLocaleString('ko-KR', { minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: /,/.test(m[0]) }); each(c => ({ alpha: c.gi >= a && c.gi < b ? 0 : 1 })); const N = L.lines.flatMap(l => l.C).filter(c => c.gi >= a && c.gi < b), f = N[0], r = N.filter(c => c.y === f.y).pop(); x.font = F; x.fillStyle = tone(e, f); x.fillText(now, (f.x + r.x + r.w) / 2, f.y); }
    else if (k === 'pulse') { const s = 1 + .09 * Math.max(0, Math.sin(T * 2)), G = L.lines.map(l => { const q = l.C.filter(c => c.hl || all); return q.length ? [(q[0].x + q[q.length - 1].x + q[q.length - 1].w) / 2, l.mid] : null; }); L.lines.forEach((l, i) => { l.C.forEach(c => { if (!(c.hl || all)) put(c); }); if (!G[i]) return; const [cx, cy] = G[i]; x.save(); x.translate(cx, cy); x.scale(s, s); x.translate(-cx, -cy); spans(l).forEach(v => deco(x, e, v, l, 1)); l.C.forEach(c => { if (c.hl || all) put(c); }); x.restore(); }); }
    else if (k === 'wave') { marks(1); each(c => ({ dy: Math.sin(T * 2 - c.gi * .6) * z * .16 })); }
    else if (k === 'swing') { marks(1); each(c => ({ rot: Math.sin(T * 2 - c.gi * .4) * .15 })); }
    else if (k === 'bounceLoop') { marks(1); each(c => ({ dy: -Math.abs(Math.sin(T * 1.5 - c.gi * .5)) * z * .28 })); }
    else if (k === 'slideAcross') { const W = e.fullW || e.x * 2 + e.w; L.lines.forEach(l => { const g = l.w + W, dx = ((t / D) * g + W - l.x0 + l.w) % g - (l.x0 + l.w); x.save(); x.translate(dx + 0, 0); spans(l).forEach(s => deco(x, e, s, l, 1)); l.C.forEach(c => put(c)); x.restore(); }); }
    x.restore();
  }
  const secs = fx => Math.max(.8, Math.min(6, +fx.d || (ANIMS[fx.k] || { d: 2 }).d));
  // 움직임의 어느 때인지: 첫 장면은 다 보이는 상태(GIF 첫 장면이 비지 않게) → 움직임 → 멈춤
  const HOLD = [.7, 1.3];
  function at(fx, sec) { const D = secs(fx); if (ANIMS[fx.k].loop) return sec % D; const c = sec % (D + HOLD[0] + HOLD[1]); return c < HOLD[0] ? D : Math.min(D, c - HOLD[0]); }
  // GIF 로 만들 장면 목록 [{ t, ms }]
  function frames(fx, fps = 12) { const D = secs(fx), n = Math.max(2, Math.round(D * fps)), o = []; if (ANIMS[fx.k].loop) { for (let i = 0; i < n; i++) o.push({ t: i / n * D, ms: 1000 / fps }); return o; } o.push({ t: D, ms: HOLD[0] * 1000 }); for (let i = 0; i < n; i++) o.push({ t: i / n * D, ms: 1000 / fps }); o.push({ t: D, ms: HOLD[1] * 1000 }); return o; }

  /* ---------- 디자인 시안 ----------  글꼴 + 색 + 배치 + 움직임을 한 벌로 */
  // lay: 섹션 종류별 배치 · fx: 처음 나오는 그 종류의 섹션에만 움직임을 줌
  const LOOKS = {
    shout: { ko: '크게 외치기', d: '굵은 제목, 색 상자, 쾅 찍히는 첫 화면', theme: 'impact', f: 'black', hs: 'box', lay: { hero: 'cover', points: 'cards', twist: 'statement', empathy: 'statement' }, fx: { hero: 'stamp', empathy: 'typing', demo: 'highlightWipe', twist: 'highlightWipe', record: 'pop' } },
    proof: { ko: '숫자로 증명', d: '검정과 회색 교차, 큰 숫자가 올라감', theme: 'duo', f: 'dohyeon', hs: 'color', lay: { hero: 'cover', points: 'grid', twist: 'top', empathy: 'statement' }, fx: { hero: 'emphasize', proof: 'countUp', demo: 'emphasize', twist: 'typing', empathy: 'fadeUp' } },
    essay: { ko: '조용한 화보', d: '명조 제목, 크림색 여백, 밑줄이 천천히', theme: 'warm', f: 'batang', hs: 'under', lay: { hero: 'top', points: 'steps', twist: 'top', empathy: 'cover' }, fx: { hero: 'fadeUp', twist: 'underlineLines', making: 'fadeUp', empathy: 'fadeUp' } },
    talk: { ko: '친구처럼 말 걸기', d: '손글씨 제목, 둥근 카드, 통통 튀는 말', theme: 'soft', f: 'gaegu', hs: 'mark', lay: { hero: 'top', points: 'grid', twist: 'statement', empathy: 'cards' }, fx: { hero: 'pop', empathy: 'typing', demo: 'bounceLoop', twist: 'highlight' } },
    night: { ko: '밤의 쇼룸', d: '어두운 바탕, 얇은 명조, 빛나는 제품', theme: 'night', f: 'myeongjo', hs: 'color', lay: { hero: 'cover', points: 'steps', twist: 'statement', empathy: 'statement' }, fx: { hero: 'fadeUp', empathy: 'typing', twist: 'emphasize' } },
    plain: { ko: '담백한 설명', d: '흰 여백, 또렷한 고딕, 형광펜', theme: 'clean', f: 'noto', hs: 'mark', lay: { hero: 'top', points: 'grid', twist: 'statement', empathy: 'cards' }, fx: { hero: 'highlight', empathy: 'typing', twist: 'highlight' } },
    jolly: { ko: '왁자지껄', d: '둥글고 통통한 글자, 색 상자, 물결', theme: 'soft', f: 'jua', hs: 'box', lay: { hero: 'cover', points: 'cards', twist: 'statement', empathy: 'statement' }, fx: { hero: 'bounce', empathy: 'swing', twist: 'pulse', demo: 'pop' } },
  };
  // 첫 안은 제품 무드에 맞는 것, 나머지 둘은 일부러 다른 결. skip: 이미 본 것
  const FAR = { shout: ['essay', 'talk'], proof: ['plain', 'shout'], essay: ['shout', 'plain'], talk: ['shout', 'essay'], night: ['proof', 'essay'], plain: ['shout', 'essay'], jolly: ['plain', 'essay'] };
  // num: 확인된 수치가 있는지. 없으면 '숫자로 증명'은 권하지 않음
  const able = num => Object.keys(LOOKS).filter(k => num || k !== 'proof');
  function pick(theme, skip = [], num = true) { const K = able(num), first = K.find(k => LOOKS[k].theme === theme) || 'plain', L = [first, ...FAR[first], ...K].filter((k, i, a) => a.indexOf(k) === i && K.includes(k)), left = L.filter(k => !skip.includes(k)); return [...left, ...L.filter(k => skip.includes(k))].slice(0, 3); }
  return { HOLD, FONTS, MARKS, ANIMS, LOOKS, fam, weight, need, draw, still, tone, onText, chars, secs, at, frames, pick, able };
})();
if (typeof module !== 'undefined') module.exports = TextFX;
