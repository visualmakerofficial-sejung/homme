/* ============================================================
   layout.js — 상세페이지 디자인 엔진 (화면 전용)
   · 섹션 → 그릴 요소 목록(사각형·사진·글자) → 같은 목록으로 화면·JPG·PNG·SVG를 만듦 (보이는 그대로 나옴)
   · 기준 폭 860px. 휴대폰에서 읽히도록 본문 30px, 제목 58~72px
   · SVG는 글자가 글자로 남아서 피그마·일러스트레이터에서 고칠 수 있음
   ============================================================ */
const Layout = (() => {
  const W = 860, P = 64, IW = W - P * 2, SANS = "'Noto Sans KR', sans-serif", SERIF = "'Noto Serif KR', serif";
  const THEMES = {
    clean: { ko: '클린', d: '흰 여백, 또렷한 글자. 어디든 무난', bg: '#ffffff', alt: '#f4f5f6', dark: '#15171a', ink: '#15171a', sub: '#555b63', head: SANS, hw: 700, bw: 400, r: 18, align: 'left' },
    impact: { ko: '임팩트', d: '크고 굵은 글자, 진한 면. 기능·가전·스포츠', bg: '#ffffff', alt: '#eceef1', dark: '#0c0d0f', ink: '#0c0d0f', sub: '#444a52', head: SANS, hw: 900, bw: 500, r: 6, align: 'left', big: 1.16 },
    warm: { ko: '따뜻한 에디토리얼', d: '명조 제목, 크림색. 식품·리빙·화장품', bg: '#fbf8f2', alt: '#f1ebdf', dark: '#2a241d', ink: '#2a241d', sub: '#6b6054', head: SERIF, hw: 600, bw: 400, r: 2, align: 'center' },
    night: { ko: '다크', d: '어두운 바탕에 빛나는 제품. 테크·프리미엄', bg: '#111316', alt: '#1a1d21', dark: '#08090a', ink: '#f3f4f5', sub: '#a6adb6', head: SANS, hw: 700, bw: 300, r: 14, align: 'left' },
    duo: { ko: '블랙·그레이 교차', d: '검정과 연회색이 번갈아, 숫자를 크게. 가전·디지털', bg: '#0b0c0e', alt: '#e5e6ea', dark: '#000000', ink: '#ffffff', sub: '#aab0b8', head: SANS, hw: 900, bw: 400, r: 14, align: 'left' },
    soft: { ko: '밝고 통통하게', d: '크림색 면, 둥근 카드, 굵은 글자. 키즈·문구·간식', bg: '#ffffff', alt: '#fcf4e6', dark: '#2b2622', ink: '#26211d', sub: '#6d635a', head: SANS, hw: 900, bw: 500, r: 30, align: 'center' },
  };
  /* ---------- 색 ---------- */
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), hex = a => '#' + a.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
  const lum = h => { const [r, g, b] = rgb(h).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * t)); };
  // 브랜드 색이 바탕에서 안 읽히면 읽힐 때까지 진하게(또는 밝게)
  function legible(c, bg, min = 3) { const to = lum(bg) > .4 ? '#000000' : '#ffffff'; let o = c; for (let t = 0; t <= 1 && contrast(o, bg) < min; t += .06) o = mix(c, to, t); return o; }
  /* ---------- 글자 ---------- */
  const mc = document.createElement('canvas').getContext('2d');
  const font = o => `${o.weight} ${o.size}px ${o.font}`;
  const runs = t => String(t || '').split(/(\*\*[^*]+\*\*)/).filter(Boolean).map(s => /^\*\*/.test(s) ? { t: s.slice(2, -2), hl: true } : { t: s.replace(/\*\*/g, '') });
  function wrap(text, o, w) {
    mc.font = font(o); const out = [];
    for (const para of String(text || '').split('\n')) {
      let line = [], lw = 0; const push = () => { while (line.length && !line[line.length - 1].t.trim()) line.pop(); if (line.length) line[line.length - 1].t = line[line.length - 1].t.replace(/\s+$/, ''); out.push(line); line = []; lw = 0; };
      const put = (t, hl) => { const l = line[line.length - 1]; if (l && !!l.hl === !!hl) l.t += t; else line.push({ t, hl }); lw += mc.measureText(t).width; };
      const words = []; for (const r of runs(para)) for (const p of r.t.split(/(\s+)/)) if (p) { const l = words[words.length - 1]; if (/^\s+$/.test(p)) words.push({ sp: true, parts: [{ t: ' ', hl: r.hl }] }); else if (l && !l.sp) l.parts.push({ t: p, hl: r.hl }); else words.push({ parts: [{ t: p, hl: r.hl }] }); }
      for (const wd of words) {
        const ww = wd.parts.reduce((s, p) => s + mc.measureText(p.t).width, 0);
        if (wd.sp) { if (lw) put(' ', wd.parts[0].hl); continue; }
        if (lw && lw + ww > w) push();
        if (ww <= w) wd.parts.forEach(p => put(p.t, p.hl)); else for (const p of wd.parts) for (const ch of p.t) { if (lw + mc.measureText(ch).width > w) push(); put(ch, p.hl); }
      }
      push();
    }
    // 마지막 줄에 한두 글자만 남으면 폭을 조금 줄여 고르게
    const last = out[out.length - 1]; if (!o.tight && out.length > 1 && last && last.reduce((s, r) => s + r.t.length, 0) <= 3 && w > 300) return wrap(text, { ...o, tight: true }, w * .88);
    return out;
  }
  // 제목은 줄 길이가 비슷하게: 줄 수가 늘지 않는 가장 좁은 폭으로 다시 나눔
  function balance(text, o, w) { let L = wrap(text, o, w); if (L.length > 1 && !/\n/.test(text || '') && L.some((l, i) => i && l.length && l[0].hl && L[i - 1].length && L[i - 1][L[i - 1].length - 1].hl)) { const N = wrap(String(text).replace(/\s+\*\*(?!\s)/, '\n**'), { ...o, tight: true }, w); if (N.length <= L.length) L = N; }   // 강조한 말은 되도록 한 줄에
    if (L.length < 2 || L.length > 3 || /\n/.test(text || '')) return L; const cutHl = Q => Q.some((l, i) => i && l.length && l[0].hl && Q[i - 1].length && Q[i - 1][Q[i - 1].length - 1].hl), n = L.length; let ok = cutHl(L) ? null : L; const widest = Math.max(...L.map(l => lineW(l, o))); for (let q = widest - 12; q > w * .42; q -= 14) { const N = wrap(text, { ...o, tight: true }, q); if (N.length !== n || N.some(l => lineW(l, o) > q + 1)) break; L = N; if (!cutHl(N)) ok = N; } return ok || L; }
  const lineW = (l, o) => { mc.font = font(o); return l.reduce((s, r) => s + mc.measureText(r.t).width, 0); };

  const plainT = t => String(t || '').replace(/\*\*/g, ''), num = t => Wadiz.num(t);

  // 제품 색을 바탕에 아주 옅게 번지게 (글자 대비는 build 에서 다시 맞춤)
  const tinted = (T, c) => !c ? T : lum(T.bg) < .3 ? { ...T, bg: mix(T.bg, c, .1), dark: mix(T.dark, c, .1), alt: lum(T.alt) < .3 ? mix(T.alt, c, .12) : mix(T.alt, c, .07) } : { ...T, alt: mix(T.alt, c, .045), dark: mix(T.dark, c, .16) };
  // 보라색 표시: 글자 요소에서 찾은 말의 자리를 줄마다 사각형으로. 화면에만 쓰고 저장 파일에는 안 들어감
  function marks(L, find) {
    const out = []; L.els.forEach(e => { if (e.k !== 't') return; const ch = []; e.lines.forEach((l, i) => { let x = e.x + (e.align === 'center' ? (e.w - lineW(l, e)) / 2 : 0); mc.font = font(e); const s = l.map(r => r.t).join(''); for (let k = 0; k < s.length; k++) if (/\S/.test(s[k])) ch.push([s[k], i, x + mc.measureText(s.slice(0, k)).width, mc.measureText(s[k]).width]); });
      const all = ch.map(c => c[0]).join(''), full = e.lines.map(l => l.map(r => r.t).join('')).join(' '); find(full).forEach(({ k }) => { const q = k.replace(/\s/g, ''); if (!q) return; for (let a = all.indexOf(q); a >= 0; a = all.indexOf(q, a + q.length)) { const by = {}; ch.slice(a, a + q.length).forEach(c => { const b = by[c[1]] = by[c[1]] || [1e9, 0]; b[0] = Math.min(b[0], c[2]); b[1] = Math.max(b[1], c[2] + c[3]); }); Object.entries(by).forEach(([i, [x0, x1]]) => out.push({ x: x0 - 3, y: e.y + i * e.size * e.lh + e.size * (e.lh / 2 - .58), w: x1 - x0 + 6, h: e.size * 1.14 })); } }); }); return out;
  }
  function purple(cv, L, scale, find) { const x = cv.getContext('2d'); x.save(); x.setTransform(scale, 0, 0, scale, 0, 0); marks(L, find).forEach(m => { x.fillStyle = 'rgba(139,69,255,.34)'; x.fillRect(m.x, m.y, m.w, m.h); x.fillStyle = '#7a2ff0'; x.fillRect(m.x, m.y + m.h - 4, m.w, 4); }); x.restore(); }

  /* ---------- 섹션 그리기 ---------- */
  // C.look: 고른 시안 { f: 제목 글꼴, hs: 강조 모양 } · C.bf: 본문 글꼴 · s.st: 이 섹션만 { f, z(배율), c, hc, hs, al }
  function build(s, C) {   // C: { theme, accent, img(이미지 요소|null), gif, look, bf }
    const st = s.st || {}, TH = THEMES[C.theme] || THEMES.clean, lk = C.look || {}, hf = st.f || lk.f, BF = C.bf ? TextFX.fam(C.bf) : SANS, T = tinted(hf ? { ...TH, head: TextFX.fam(hf), hw: TextFX.weight(hf, TH.hw), big: (TH.big || 1) * TextFX.FONTS[hf].z } : TH, C.tint), E = [], tone = s.tone || C.tone || 'base', bg = tone === 'dark' ? T.dark : tone === 'accent' ? legible(C.accent, '#ffffff', 4.5) : tone === 'alt' ? T.alt : T.bg, darkTone = lum(bg) < .3;
    const flip = darkTone !== lum(T.ink) > .5, ink = tone === 'dark' || tone === 'accent' ? '#ffffff' : flip ? (darkTone ? '#ffffff' : '#0d0e10') : T.ink, sub = tone === 'dark' || tone === 'accent' ? mix('#ffffff', bg, .22) : flip ? mix(ink, bg, .3) : T.sub, acc = tone === 'accent' ? '#ffffff' : legible(C.accent, bg, 4.5), card = darkTone ? mix(bg, '#ffffff', .08) : tone === 'alt' ? (lum(T.bg) < .3 ? '#ffffff' : T.bg) : T.alt, rule = mix(bg, ink, .14);
    let y = 0; const rect = (x, yy, w, h, fill, r = 0) => E.push({ k: 'r', x, y: yy, w, h, fill, r }), pic = (x, yy, w, h, r = 0, n) => E.push({ k: 'i', x, y: yy, w, h, r, ...(n ? { n } : {}) });
    const text = (t, o) => { o = { x: P, w: IW, font: BF, weight: T.bw, size: 30, lh: 1.6, color: ink, align: T.align, ...o }; if (!t && !o.ref) return 0; const lines = (o.ref === 'headline' ? balance : wrap)(t || '', o, o.w), h = lines.length * o.size * o.lh; if (t || o.hint) E.push({ k: 't', ...o, y: o.y, h, lines, hl: o.hl || acc }); return t || o.hint ? h : 0; };
    const H = (size, extra) => ({ font: T.head, weight: T.hw, size: Math.round(size * (T.big || 1)), lh: 1.28, ...extra });
    // 실전 규격(C.tk 2): 제목은 화면을 채우게, 사진은 가장자리까지. 예전 기획은 C.tk 가 없어서 그대로
    const tk = C.tk === 2, BIG = { 72: 104, 60: 90, 66: 98, 88: 116, 58: 78 };
    const head = (o = {}) => { // 작은 제목 → 제목 → 본문
      const c = o.color || ink, cs = o.sub || sub, x = o.x ?? P, w = o.w ?? IW, a = o.align || T.align;
      if (C.label) y += text(C.label, { y, x, w, align: a, size: 25, weight: 900, color: o.eye || acc, lh: 1.4 }) + 18;
      // 얇은 윗줄 + 굵은 아랫줄이 한 문장으로 이어지는 제목
      if (C.pair && s.eyebrow) y += text(s.eyebrow, { y, x, w, align: a, size: Math.round((o.size || 58) * .7), weight: 400, color: c, lh: 1.35, ref: 'eyebrow' }) + 4; else if (s.eyebrow) y += text(s.eyebrow, { y, x, w, align: a, size: tk ? 30 : 26, weight: 700, color: o.eye || acc, lh: 1.4, ref: 'eyebrow' }) + 16;
      if (s.headline) { // 낱말이 폭보다 길거나 줄이 너무 많아지면 글자를 줄여 문장이 온전히 보이게
        const hz = z => { const o1 = H(z * (+st.z || 1)); return { o1, L: balance(s.headline, o1, w) }; }, maxL = Math.max(3, String(s.headline).split('\n').length); let z = tk && BIG[o.size || 58] || o.size || 58; for (let n = 0; n < 14; n++) { const { o1, L: q } = hz(z), long = plainT(s.headline).split(/\s+/).some(v => lineW([{ t: v }], o1) > w); if (!long && q.length <= maxL || o1.size <= 34) break; z *= .93; }
        const h0 = H(z * (+st.z || 1), { y, x, w, align: st.al || a, color: st.c || c, hl: st.hc || o.hl || acc, hs: st.hs || lk.hs || 'color', ref: 'headline', fullW: W }); if (h0.hs === 'box' && !st.hc) { const bx = legible(C.accent, '#ffffff', 4.2), on = tone === 'dark' || c === '#ffffff' ? '#101114' : bg; if (tone !== 'accent' && contrast(bx, on) >= 1.7) h0.hl = bx; } if (h0.hs === 'mark' || h0.hs === 'under' || h0.hs === 'box') h0.lh = 1.38; y += text(s.headline, h0) + 26; }
      if (s.body) y += text(s.body, { y, x, w, align: a, color: cs, hl: c, lh: 1.65, size: o.body || (tk ? 33 : 30), ref: 'body' }) + 8;
    };
    const im = C.img, zoomed = im && C.at && C.at.z > 1.12, ratio = im ? zoomed ? Math.min(im.height / im.width, 1.02) : im.height / im.width : C.sk ? Math.min(1.1, C.sk.height / C.sk.width + .2) : 1.1, has = s.visual.kind !== 'none';
    const lay = C.gif ? 'top' : s.layout, pad = 108, strip = !C.gif && lay === 'top' && s.items.length > 1 && s.items.length < 5 && s.items.every(i => i.t.length <= 9 && i.d.length <= 16);
    // 크게 한마디: 분위기가 바뀌는 자리. 사진이 있으면 어둡게 깔고, 없으면 진한 면
    if (lay === 'turn') {
      const dk = darkTone && !im ? sub : 'rgba(255,255,255,.86)', on = im && has; const m = E.length; y = 0; head({ size: 88, align: 'center', ...(on ? { color: '#ffffff', sub: dk, eye: '#ffffff', hl: legible(C.accent, '#1a1a1a', 4) } : {}) }); const th = y, h = Math.max(on ? 920 : 700, th + 340), y0 = Math.round((h - th) / 2); E.slice(m).forEach(e => { e.y += y0; });
      if (on) { E.splice(m, 0, { k: 'i', x: 0, y: 0, w: W, h, r: 0 }, { k: 'g', x: 0, y: 0, w: W, h: h + 1, from: .6, to: .78 }); return done(h, '#0a0b0d'); } return done(h);
    }
    if (lay === 'cover' && has) {
      const ih = Math.round(Math.max(900, Math.min(1200, W * ratio))); let h = ih; const save = E.length; pic(0, 0, W, ih);
      const mark = E.length; y = 0; const top = tone === 'alt';   // alt: 글자를 위로
      head({ size: s.type === 'hero' ? 72 : 60, color: '#ffffff', sub: 'rgba(255,255,255,.88)', eye: '#ffffff', hl: legible(C.accent, '#1a1a1a', 4), align: T.align });
      const th = y; if (!top) h = ih + Math.round(Math.min(th * .62, 300)); const y0 = top ? 92 : h - th - 84;   // 글자가 제품을 덮지 않게 사진 아래로 화면을 늘림
      E.slice(mark).forEach(e => { e.y += y0; });
      E.splice(save + 1, 0, { k: 'g', x: 0, y: top ? 0 : Math.max(0, y0 - 260), w: W, h: top ? y0 + th + 220 : ih - Math.max(0, y0 - 260) + 1, from: top ? .78 : 0, to: top ? 0 : 1 });
      return done(h, '#0a0b0d');
    }
    // 사진만 크게 + 짧은 말 한 줄
    if (lay === 'full' && has) { const h = Math.round(Math.max(620, Math.min(1180, W * ratio))); pic(0, 0, W, h); if (!s.headline && !s.eyebrow && !s.body) return done(h); y = h + 44; head({ size: 44, body: 27, align: 'center' }); return done(y + 34); }
    // 색 띠 한 줄
    if (lay === 'band') { y = 66; head({ size: 46, body: 27, align: 'center' }); return done(y + 40); }
    y = pad;
    if (lay === 'under' && has) { const h = Math.round(Math.max(560, Math.min(1120, W * ratio))); pic(0, 0, W, h); y = h + 64; head(); return done(y + pad - 20); }
    if (lay === 'split' && has) { const iw = 380, ih = Math.round(Math.max(420, Math.min(640, iw * ratio))); const x = P + iw + 40, w = W - P - x; const m = E.length; y = 0; head({ x, w, size: 42, body: 25, align: 'left' }); const th = y, hh = Math.max(ih, th); E.slice(m).forEach(e => { e.y += pad + (hh - th) / 2; }); pic(P, pad + (hh - ih) / 2, iw, ih, T.r); return done(pad * 2 + hh); }
    if (lay === 'statement') { y = 170; const q = s.type === 'cta' && /^([\s\S]*?)\n?\*\*([^*\n]+)\*\*\s*$/.exec(s.body || ''), b0 = s.body;   // 마무리: 끝줄의 "지금 구매하기 / 펀딩에 참여하기"를 크게
      if (q) s = { ...s, body: q[1].trim() }; head({ size: 66, align: 'center' }); if (q) { y += 26; y += text(q[2], { ...H(50, { font: T.head }), y, align: 'center', color: acc, ref: 'body' }) + 4; s = { ...s, body: b0 }; } return done(y + 150); }
    head({ size: lay === 'notice' ? 40 : 58, align: ['cards', 'steps', 'stats', 'quotes', 'compare', 'table', 'faq', 'price', 'record', 'grid', 'versus', 'myth', 'pair', 'chat', 'check', 'sheet', 'badge'].includes(lay) && T.align === 'center' ? 'center' : T.align });
    const L = s.items; if (L.length || lay === 'top') y += lay === 'top' ? 40 : 34;
    const item = (it, i, f, o) => text(it[f], { ...o, ref: `items.${i}.${f}` });
    if (lay === 'cards') L.forEach((it, i) => { const m = E.length, y0 = y; rect(P, y, IW, 10, card, T.r); let yy = y + 36; yy += item(it, i, 't', { x: P + 40, w: IW - 80, y: yy, size: 34, weight: 700, lh: 1.35, align: 'left' }) + (it.d ? 10 : 0); yy += item(it, i, 'd', { x: P + 40, w: IW - 80, y: yy, size: 27, color: sub, align: 'left', lh: 1.55 }); E[m].h = yy + 34 - y0; y = yy + 34 + 18; });
    else if (lay === 'steps') L.forEach((it, i) => { const y0 = y; rect(P, y + 4, 54, 54, acc, 27); text(String(i + 1), { x: P, w: 54, y: y + 12, size: 26, weight: 700, color: lum(acc) > .45 ? '#111111' : '#ffffff', align: 'center', lh: 1.4 }); y += item(it, i, 't', { x: P + 84, w: IW - 84, y: y + 4, size: 33, weight: 700, lh: 1.4, align: 'left' }) + 8; y += item(it, i, 'd', { x: P + 84, w: IW - 84, y: y + 4, size: 27, color: sub, align: 'left', lh: 1.55 }); y = Math.max(y, y0 + 60); if (i < L.length - 1) rect(P + 26, y0 + 72, 2, Math.max(0, y + 30 - y0 - 80), rule); y += 42; });
    else if (lay === 'stats') L.forEach((it, i) => { rect(P, y, IW, 2, rule); y += 34; y += item(it, i, 't', H(it.t.length > 14 ? 42 : 64, { y, color: acc, align: T.align, lh: 1.25 })) + 8; y += item(it, i, 'd', { y, size: 27, color: sub, lh: 1.55 }) + 34; });
    else if (lay === 'quotes') L.forEach((it, i) => { const m = E.length, y0 = y; rect(P, y, IW, 10, card, T.r); let yy = y + 38; yy += item(it, i, 'd', { x: P + 40, w: IW - 80, y: yy, size: 29, lh: 1.6, align: 'left' }) + 16; yy += item(it, i, 't', { x: P + 40, w: IW - 80, y: yy, size: 24, color: sub, weight: 500, align: 'left' }); E[m].h = yy + 32 - y0; y = yy + 32 + 18; });
    // 정보 카드: 큰 이름 + "칸: 값" 줄. 칸이 여러 개인 표를 휴대폰에서도 안 깨지게
    else if (lay === 'sheet') L.forEach((it, i) => { const m = E.length, y0 = y; rect(P, y, IW, 10, card, T.r); let yy = y + 34; yy += item(it, i, 't', { x: P + 36, w: IW - 72, y: yy, size: 35, weight: 700, lh: 1.35, align: 'left' }) + 14; it.d.split(' | ').forEach(q => { const k = q.indexOf(': '), a = k > 0 && k < 9 ? q.slice(0, k) : '', d = a ? q.slice(k + 2) : q; if (!d.trim()) return; rect(P + 36, yy, IW - 72, 1, rule); yy += 14; const h1 = a ? text(a, { x: P + 36, w: 130, y: yy, size: 28, color: sub, align: 'left', lh: 1.5 }) : 0; yy += Math.max(h1, text(d, { x: P + 36 + (a ? 140 : 0), w: IW - 72 - (a ? 140 : 0), y: yy, size: 29, weight: 500, align: 'left', lh: 1.5, ref: `items.${i}.d` })) + 14; }); E[m].h = yy + 16 - y0; y = yy + 16 + 18; });
    else if (lay === 'table' || lay === 'notice') { const PAY = ['price', 'reward'].includes(s.type), last = PAY ? L.reduce((q, it, i) => /^(판매가|할인가|정상가|펀딩 가격|얼리버드 가격)$/.test(plainT(it.t)) && /^\d/.test(it.d) ? i : q, -1) : -1, kw = PAY ? 230 : 210, fs = PAY ? 30 : lay === 'notice' ? 26 : 27; rect(P, y, IW, 2, ink); y += 2; L.forEach((it, i) => { const y0 = y + 24, a = item(it, i, 't', { x: P + 8, w: kw - 20, y: y0, size: fs, weight: 700, align: 'left', lh: 1.5 }), b = item(it, i, 'd', i === last ? { x: P + kw, w: IW - kw - 8, y: y0 - 8, size: 48, weight: 900, color: acc, align: 'left', lh: 1.25 } : { x: P + kw, w: IW - kw - 8, y: y0, size: fs, color: sub, align: 'left', lh: 1.5 }); y = y0 + Math.max(a, b) + 24; rect(P, y, IW, 1, rule); y += 1; }); }
    else if (lay === 'compare') { const kw = 190, cw = (IW - kw) / 2, y0 = y, m = E.length; rect(P + kw + cw, y, cw, 10, card, T.r); const hd = [['기존 방식', P + kw, sub], ['이 제품', P + kw + cw, acc]]; hd.forEach(([t, x, c]) => text(t, { x: x + 14, w: cw - 28, y: y + 24, size: 27, weight: 700, color: c, align: 'center', lh: 1.4 })); y += 84; L.forEach((it, i) => { const [a, b] = it.d.split('|').map(v => (v || '').trim()); rect(P, y, IW, 1, rule); const yy = y + 26, h = Math.max(item(it, i, 't', { x: P, w: kw - 16, y: yy, size: 25, weight: 700, align: 'left', lh: 1.45 }), text(a, { x: P + kw + 14, w: cw - 28, y: yy, size: 25, color: sub, align: 'center', lh: 1.45, ref: `items.${i}.d` }), text(b, { x: P + kw + cw + 14, w: cw - 28, y: yy, size: 25, weight: 700, align: 'center', lh: 1.45, ref: `items.${i}.d` })); y = yy + h + 26; }); E[m].h = y - y0; }
    else if (lay === 'faq') L.forEach((it, i) => { rect(P, y, IW, 1, rule); y += 32; text('Q', { x: P, w: 40, y, size: 31, weight: 900, color: acc, align: 'left', lh: 1.45 }); y += item(it, i, 't', { x: P + 48, w: IW - 48, y, size: 31, weight: 700, align: 'left', lh: 1.45 }) + 12; y += item(it, i, 'd', { x: P + 48, w: IW - 48, y, size: 27, color: sub, align: 'left', lh: 1.6 }) + 32; });
    // 리워드 가격 카드: 정가(취소선) → 할인율 → 펀딩가. 맨 위 하나는 강조
    else if (lay === 'price') L.forEach((it, i) => {
      const v = Wadiz.price(it.d), bm = it.t.match(/^\[([^\]]+)\]\s*(.*)$/), m = E.length, y0 = y, top = i === 0 && L.length > 2, X = P + 36, w = IW - 72; if (top) rect(P - 4, y - 4, IW + 8, 10, acc, T.r + 4); rect(P, y, IW, 10, top ? mix(bg, acc, darkTone ? .16 : .07) : card, T.r); let yy = y + 32;
      if (bm || v.qty) { let bx = X; [[bm && bm[1], acc, true], [v.qty, sub, false]].forEach(([t, c, on]) => { if (!t) return; const bw = lineW([{ t }], { weight: 700, size: 22, font: SANS }) + 28; if (on) rect(bx, yy, bw, 40, c, 8); text(t, { x: !on && bx > X ? bx + 6 : bx, w: bw, y: yy + 4, size: 22, weight: 700, color: on ? (lum(c) > .45 ? '#111111' : '#ffffff') : c, align: on ? 'center' : 'left', lh: 1.45 }); bx += bw + (on ? 8 : 0); }); yy += 54; }
      yy += text(bm ? bm[2] : it.t, { x: X, w, y: yy, size: 34, weight: 700, lh: 1.35, align: 'left', ref: `items.${i}.t` }) + 4; if (v.conf) yy += text(v.conf, { x: X, w, y: yy, size: 25, color: sub, align: 'left', lh: 1.5, ref: `items.${i}.d` });
      yy += 14; if (v.list) { const o = { weight: 400, size: 26, font: SANS }, lw = lineW([{ t: v.list }], o); text(v.list, { x: X, w, y: yy, ...o, color: sub, align: 'left', lh: 1.4, ref: `items.${i}.d` }); rect(X, yy + 19, lw, 2, sub); yy += 40; }
      const dw = v.disc && num(v.disc) ? lineW([{ t: v.disc }], { weight: 900, size: 52, font: SANS }) + 18 : 0; if (dw) text(v.disc, { x: X, w: dw + 20, y: yy, size: 52, weight: 900, color: acc, align: 'left', lh: 1.25, ref: `items.${i}.d` }); yy += text(v.price, { x: X + dw, w: w - dw, y: yy, size: dw || v.list ? 52 : 34, weight: 900, align: 'left', lh: 1.25, ref: `items.${i}.d` });
      E[m].h = top ? yy + 34 - y0 + 4 + 4 : yy + 34 - y0; if (top) E[m + 1].h = yy + 34 - y0; y = yy + 34 + (top ? 26 : 18); });
    // 큰 숫자 두 칸씩
    else if (lay === 'record') { const cw = (IW - 24) / 2; for (let i = 0; i < L.length; i += 2) { const row = L.slice(i, i + 2), one = row.length < 2; rect(P, y, IW, 2, rule); let mh = 0; row.forEach((it, k) => { const x = P + k * (cw + 24), w = one ? IW : cw; let sz = 74; while (sz > 34 && lineW([{ t: plainT(it.t) }], { weight: 900, size: sz, font: SANS }) > w) sz -= 4; let yy = y + 36; yy += item(it, i + k, 't', { x, w, y: yy, size: sz, weight: 900, color: acc, align: 'left', lh: 1.2 }) + 8; yy += item(it, i + k, 'd', { x, w, y: yy, size: 26, color: sub, align: 'left', lh: 1.5 }); mh = Math.max(mh, yy - y); }); y += mh + 36; } }
    // 크기가 다른 카드: 첫 칸은 넓게
    else if (lay === 'grid') { const cw = (IW - 16) / 2; let i = 0; while (i < L.length) { const wide = i === 0 && L.length % 2 === 1 || i === L.length - 1 && (L.length - i) % 2 === 1, row = wide ? [i] : [i, i + 1], ms = []; let mh = 0; row.forEach((n, k) => { const x = P + k * (cw + 16), w = wide ? IW : cw; ms.push(E.length); rect(x, y, w, 10, card, T.r); let yy = y + 34; yy += item(L[n], n, 't', { x: x + 30, w: w - 60, y: yy, size: wide ? 42 : 32, weight: 700, align: 'left', lh: 1.35 }) + 8; yy += item(L[n], n, 'd', { x: x + 30, w: w - 60, y: yy, size: 25, color: sub, align: 'left', lh: 1.5 }); mh = Math.max(mh, yy + 32 - y); }); ms.forEach(m => { E[m].h = mh; }); y += mh + 16; i += row.length; } }
    // 기존(작게·흐리게) vs 이 제품(크게·브랜드색)
    else if (lay === 'versus') { const cols = L.map(it => it.d.split('|').map(v => (v || '').trim())), lw = 300, rw = IW - lw - 16, y0 = y + 46, m = E.length; rect(P, y0, lw, 10, card, T.r); rect(P + lw + 16, y, rw, 10, acc, T.r); const on = lum(acc) > .45 ? '#111111' : '#ffffff'; text('기존 방식', { x: P + 26, w: lw - 52, y: y0 + 28, size: 25, weight: 700, color: sub, align: 'left' }); text('이 제품', { x: P + lw + 46, w: rw - 60, y: y + 30, size: 32, weight: 900, color: on, align: 'left' }); y += 120; cols.forEach(([a, b], i) => { const h = Math.max(24 + text(L[i].t, { x: P + 26, w: lw - 52, y, size: 22, color: sub, weight: 700, align: 'left', lh: 1.45, ref: `items.${i}.t` }) + text(a, { x: P + 26, w: lw - 52, y: y + 34, size: 25, color: sub, align: 'left', lh: 1.45, ref: `items.${i}.d` }), text(b || a, { x: P + lw + 46, w: rw - 60, y: y + 8, size: 34, weight: 700, color: on, hl: on, align: 'left', lh: 1.35, ref: `items.${i}.d` })); y += h + 34; }); E[m].h = y - y0 - 20; E[m + 1].h = y + 6 - (y0 - 46); y += 10; }
    // 사진 두 장 나란히: 왼쪽은 흐린 이름표, 오른쪽은 브랜드색
    else if (lay === 'pair') { const g = 14, x0 = 32, cw = (W - x0 * 2 - g) / 2, h = Math.round(cw * 1.28); let mh = 0; [0, 1].forEach(k => { const x = x0 + k * (cw + g), it = L[k] || { t: '', d: '' }; if (k) rect(x - 5, y - 5, cw + 10, h + 10, acc, T.r + 5); pic(x, y, cw, h, T.r, k + 1); let yy = y + h + 24; if (it.t) { const o = { weight: 700, size: 27, font: BF }, bw = Math.min(cw, lineW([{ t: plainT(it.t) }], o) + 40), c = k ? acc : mix(bg, ink, .16); rect(x + (cw - bw) / 2, yy, bw, 50, c, 25); item(it, k, 't', { ...o, x, w: cw, y: yy + 6, color: k ? (lum(c) > .45 ? '#111111' : '#ffffff') : ink, align: 'center', lh: 1.4 }); yy += 66; } yy += item(it, k, 'd', { x: x + 6, w: cw - 12, y: yy, size: 27, color: k ? ink : sub, weight: k ? 700 : T.bw, align: 'center', lh: 1.5 }); mh = Math.max(mh, yy - y); }); y += mh; }
    // 대화: "나"는 오른쪽
    else if (lay === 'chat') { const m = E.length, y0 = y; rect(P - 24, y, IW + 48, 10, card, T.r + 8); y += 40; let pre = ''; L.forEach((it, i) => { const me = plainT(it.t).trim() === '나', o = { size: 29, lh: 1.5, align: 'left', font: BF, weight: 500 }, mw = IW * .74, ls = wrap(it.d || '', o, mw - 56), tw = Math.max(60, ...ls.map(l => lineW(l, { ...o }))), bw = tw + 56, x = me ? P + IW - bw - 6 : P + 6, who = !me && it.t !== pre; if (who) y += item(it, i, 't', { x: x + 4, w: 400, y, size: 23, color: sub, align: 'left', lh: 1.4 }) + 8; const c = me ? acc : lum(card) < .3 ? mix(card, '#ffffff', .12) : mix(card, '#ffffff', .85), h = ls.length * 43.5 + 36; rect(x, y, bw, h, c, 24); E.push({ k: 'p', pts: me ? [[x + bw - 34, y + h - 6], [x + bw + 10, y + h + 6], [x + bw - 8, y + h - 30]] : [[x + 34, y + h - 6], [x - 10, y + h + 6], [x + 8, y + h - 30]], fill: c }); item(it, i, 'd', { ...o, x: x + 28, w: mw - 56, y: y + 18, color: lum(c) > .45 ? '#15171a' : '#ffffff', hl: lum(c) > .45 ? '#15171a' : '#ffffff' }); y += h + 24; pre = it.t; }); y += 14; E[m].h = y - y0; }
    // 체크 목록: "X " 로 시작하면 가위표
    // 원형 배지: 짧은 말이나 숫자를 동그라미 안에. 설명은 아래에
    else if (lay === 'badge') { const n = L.length === 1 ? 1 : L.length === 2 || L.length === 4 ? 2 : 3, gp = 22, cw = (IW - gp * (n - 1)) / n, D = Math.min(cw, n === 1 ? 420 : 340); for (let i = 0; i < L.length; i += n) { const R = L.slice(i, i + n), off = (IW - (R.length * cw + gp * (R.length - 1))) / 2; let mh = 0; R.forEach((it, k) => { const x = P + off + k * (cw + gp), cx = x + (cw - D) / 2, fill = (i + k) % 2 ? mix(bg, ink, .12) : acc, on = lum(fill) > .4 ? '#111111' : '#ffffff'; rect(cx, y, D, D, fill, D / 2); const w = D * .76, long = Math.max(...plainT(it.t).split(/\s+/).map(v => [...v].length)), ln = [...plainT(it.t)].length, sz = Math.max(24, Math.min(ln <= 5 ? 76 : ln <= 12 ? 50 : 34, w / Math.max(1, long) * 1.02)), m = E.length, h = item(it, i + k, 't', { ...H(sz / (T.big || 1)), x: cx + (D - w) / 2, w, y, color: on, hl: on, align: 'center', lh: 1.2 }); E.slice(m).forEach(e => { e.y += (D - h) / 2; }); mh = Math.max(mh, D + (it.d ? 20 + item(it, i + k, 'd', { x, w: cw, y: y + D + 20, size: 26, color: sub, align: 'center', lh: 1.45 }) : 0)); }); y += mh + 34; } }
    else if (lay === 'check') L.forEach((it, i) => { const no = /^[Xx×]\s/.test(it.t), m = E.length, y0 = y, B = { x: P + 104, w: IW - 140, align: 'left' }; rect(P, y, IW, 10, card, T.r); let yy = y + 30; const c = no ? sub : acc, cx = P + 34, cy = yy + 2; rect(cx, cy, 44, 44, no ? mix(bg, ink, .14) : c, 12); const g = no ? ink : lum(c) > .45 ? '#111111' : '#ffffff'; const bar = (a, b, w) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), nx = -dy / l * w / 2, ny = dx / l * w / 2; E.push({ k: 'p', pts: [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]].map(q => [cx + q[0], cy + q[1]]), fill: g }); }; if (no) { bar([13, 13], [31, 31], 5); bar([31, 13], [13, 31], 5); } else { bar([11, 22], [20, 32], 5.5); bar([18.4, 32], [33, 13], 5.5); }
      yy += text(no ? it.t.replace(/^[Xx×]\s*/, '') : it.t, { ...B, y: yy, size: 31, weight: no ? 500 : 700, lh: 1.45, ref: `items.${i}.t` }); if (it.d) yy += 6 + item(it, i, 'd', { ...B, y: yy + 6, size: 26, color: sub, lh: 1.5 }); E[m].h = yy + 28 - y0; y = yy + 28 + 14; });
    // 흔한 생각(취소선) → 실제
    else if (lay === 'myth') L.forEach((it, i) => { const m = E.length, y0 = y; rect(P, y, IW, 10, card, T.r); let yy = y + 36; const o = { x: P + 38, w: IW - 76, y: yy, size: 28, weight: 500, color: sub, align: 'left', lh: 1.5 }; const h = item(it, i, 't', o), ln = E[E.length - 1].lines; ln.forEach((l, k) => rect(P + 38, yy + k * 42 + 23, lineW(l, { ...o, font: SANS }), 2, sub)); yy += h + 14; yy += item(it, i, 'd', { x: P + 38, w: IW - 76, y: yy, size: 37, weight: 700, align: 'left', lh: 1.4 }); E[m].h = yy + 36 - y0; y = yy + 36 + 18; });
    // 상황(얇게) → 결과(굵게) → 사진
    else if (lay === 'moment') { L.forEach((it, i) => { y += item(it, i, 't', { y, size: 31, color: sub, lh: 1.45 }) + 2; y += item(it, i, 'd', { y, size: 38, weight: 700, lh: 1.35 }) + 30; }); if (has) { const h = Math.round(Math.max(460, Math.min(860, IW * ratio))); y += 6; pic(P, y, IW, h, T.r); y += h; } }
    // 숫자 막대: 같은 단위의 숫자를 0에서 시작하는 막대로. 높이는 값에 정확히 비례
    else if (lay === 'bars') { const V = L.map(it => numOf(it.t)), blank = V.every(v => !v || !v.n), mx = Math.max(...V.map(v => v ? v.n : 0)) || 1, gap = 28, cw = Math.min(300, (IW - gap * (L.length - 1)) / L.length), x0 = P + (IW - cw * L.length - gap * (L.length - 1)) / 2, bh = 380, base = y + 96 + bh, hot = V.findIndex(v => v && v.n === mx); let mh = 0; L.forEach((it, i) => { const h = blank ? bh * (i ? .45 : .85) : V[i] ? Math.max(6, bh * V[i].n / mx) : 6,   // 숫자를 아직 안 넣었으면 자리만 보임
        x = x0 + i * (cw + gap); rect(x, base - h, cw, h, i === hot ? acc : mix(bg, ink, .16), Math.min(14, T.r)); let sz = 66; while (sz > 30 && lineW([{ t: plainT(it.t) }], { weight: 900, size: sz, font: T.head }) > cw + gap - 6) sz -= 4; item(it, i, 't', { ...H(sz / (T.big || 1)), x: x - gap / 2, w: cw + gap, y: base - h - sz * 1.36, color: i === hot ? acc : ink, align: 'center', lh: 1.2 }); mh = Math.max(mh, item(it, i, 'd', { x: x - gap / 2 + 4, w: cw + gap - 8, y: base + 22, size: 26, color: sub, align: 'center', lh: 1.45 })); }); rect(P, base, IW, 2, rule); y = base + 22 + mh + 10; }
    if (['cards', 'steps', 'stats', 'bars'].includes(lay) && has && im) { y += 16; const h = Math.round(Math.max(420, Math.min(900, IW * ratio))); pic(P, y, IW, h, T.r); y += h; }
    if (lay === 'top') {
      if (L.length && !strip) L.forEach((it, i) => { y += item(it, i, 't', { y, size: 29, weight: 700, lh: 1.5 }) + 2; y += item(it, i, 'd', { y, size: 27, color: sub, lh: 1.55 }) + 20; });
      if (has) { const full = C.gif || tk || T.r < 10, w = full ? W : IW, h = C.gif ? Math.round(W * ratio) : Math.round(Math.max(520, Math.min(1080, w * ratio))); if (L.length) y += 14; pic(full ? 0 : P, y, w, h, full ? 0 : T.r); y += h; if (full && !strip) return done(y); }
      if (strip) { const cw = IW / L.length, y0 = y + 30; let mh = 0; rect(P, y0, IW, 2, rule); L.forEach((it, i) => { let yy = y0 + 26; yy += item(it, i, 't', { x: P + i * cw + 8, w: cw - 16, y: yy, size: 34, weight: 700, align: 'center', lh: 1.35 }) + 4; yy += item(it, i, 'd', { x: P + i * cw + 8, w: cw - 16, y: yy, size: 23, color: sub, align: 'center', lh: 1.45 }); mh = Math.max(mh, yy - y0); }); for (let i = 1; i < L.length; i++) rect(P + i * cw, y0 + 26, 1, mh - 26, rule); y = y0 + mh + 24; rect(P, y, IW, 2, rule); }
    }
    return done(y + pad - 10);
    // 섹션 끝의 넘기는 말: 가는 세로선이 다음 제목으로 시선을 내려보냄
    function done(h, b) {
      // 말의 모양에 따라 셋으로: 물음은 말풍선, 끊긴 말은 점 셋, 나머지는 가는 선
      if (s.link && !C.last) { const g = b || bg, c = lum(g) < .3 ? '#ffffff' : '#15171a', full = E.some(e => e.k === 'i' && e.y + e.h > h - 30); let yy = h + (full || b ? 34 : -34); const o = { size: 34, weight: 700, color: c, align: 'center', lh: 1.4, ref: 'link' }, t = plainT(s.link).trim();
        if (/[?？]$/.test(t) && lineW([{ t }], { ...o, font: BF }) < IW - 90) { const w = lineW([{ t }], { ...o, font: BF }) + 76, x = (W - w) / 2; rect(x, yy - 6, w, 78, c, 39); E.push({ k: 'p', pts: [[W / 2 - 16, yy + 68], [W / 2 + 16, yy + 68], [W / 2, yy + 92]], fill: c }); text(s.link, { ...o, y: yy + 9, color: c === '#ffffff' ? '#15171a' : '#ffffff' }); h = yy + 128; }
        else if (/(면|데|니|고|서|만|까지|도|은|는)$|…$|\.\.\.$/.test(t)) { yy += text(s.link, { ...o, y: yy }) + 20; [0, 1, 2].forEach(k => rect(W / 2 - 4 - k * .5, yy + k * 24, 8 + k, 8 + k, mix(g, c, .35 + k * .3), 5)); h = yy + 100; }
        else { yy += text(s.link, { ...o, y: yy }) + 26; rect(W / 2 - 1, yy, 2, 76, mix(g, c, .5)); h = yy + 76; } }
      return { w: W, h: Math.round(h), bg: b || bg, els: E, at: C.at, im: im ? { w: im.width, h: im.height } : null, at2: C.at2, im2: C.img2 ? { w: C.img2.width, h: C.img2.height } : null };
    }
  }

  /* ---------- 목록 → 캔버스 ---------- */
  function round(x, e) { x.beginPath(); const r = Math.min(e.r || 0, e.w / 2, e.h / 2); if (r) x.roundRect(e.x, e.y, e.w, e.h, r); else x.rect(e.x, e.y, e.w, e.h); }
  // at: { x, y, z } 사진에서 보여줄 곳(0~1)과 확대. 없으면 가운데보다 조금 위
  const crop = (im, w, h, at) => { const k = Math.max(w / im.width, h / im.height) * (at ? Math.max(1, at.z || 1) : 1), sw = w / k, sh = h / k, cl = (v, m) => Math.max(0, Math.min(m, v)); return at ? [cl(at.x * im.width - sw / 2, im.width - sw), cl(at.y * im.height - sh / 2, im.height - sh), sw, sh] : [(im.width - sw) / 2, (im.height - sh) * .42, sw, sh]; };
  // 사진에서 제품이 있는 자리 짐작: 테두리 색과 많이 다르고 색이 진한 곳. { x0, y0, x1, y1 } (0~1)
  const seen = new WeakMap();
  function focus(im) {
    if (!im) return null; if (seen.has(im)) return seen.get(im); const n = 48, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, n, n); let d; try { d = x.getImageData(0, 0, n, n).data; } catch (e) { return null; }
    const px = (i, j) => { const p = (j * n + i) * 4; return [d[p], d[p + 1], d[p + 2]]; }, B = []; for (let i = 0; i < n; i++) B.push(px(i, 0), px(0, i), px(n - 1, i)); const mean = [0, 1, 2].map(k => B.reduce((a, b) => a + b[k], 0) / B.length), V = []; let sum = 0;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = px(i, j), sat = Math.max(...q) - Math.min(...q), df = Math.hypot(q[0] - mean[0], q[1] - mean[1], q[2] - mean[2]), e = 1 - .45 * Math.hypot((i - n / 2) / n, (j - n / 2) / n); V.push((sat * 1.5 + df * .5) * e); }
    const top = [...V].sort((a, b) => b - a)[Math.floor(V.length * .12)], M = V.map(v => v > top * .55 ? v : 0), X = Array(n).fill(0), Y = Array(n).fill(0); M.forEach((v, k) => { X[k % n] += v; Y[k / n | 0] += v; sum += v; }); const q = (A, t) => { let a = 0; for (let i = 0; i < n; i++) { a += A[i]; if (a >= sum * t) return (i + .5) / n; } return 1; };
    const r = sum ? { x0: q(X, .06), x1: q(X, .94), y0: q(Y, .06), y1: q(Y, .94) } : null; seen.set(im, r); return r;
  }
  // 같은 사진을 다시 쓸 때 n번째마다 다른 곳을 다른 크기로
  function cut(im, n) { const f = focus(im) || { x0: .2, x1: .8, y0: .2, y1: .8 }, fw = f.x1 - f.x0, fh = f.y1 - f.y0, cx = (f.x0 + f.x1) / 2, V = [[cx, (f.y0 + f.y1) / 2, 0], [cx, f.y0 + fh * .24, .62], [cx, f.y0 + fh * .7, .58], [f.x0 + fw * .72, f.y0 + fh * .3, .44], [f.x0 + fw * .34, f.y0 + fh * .62, .46]], v = V[n ? (n - 1) % 4 + 1 : 0]; if (!v[2]) return { x: v[0], y: v[1], z: 1 }; const base = Math.min(im.width, im.height), z = base / Math.max(fw * im.width, fh * im.height) / v[2]; return { x: v[0], y: v[1], z: Math.max(1.25, Math.min(3, z, base / 420)) }; }
  const numOf = t => { const m = plainT(t).trim().match(/^[^\d]{0,4}([\d,]+(?:\.\d+)?)\s*([^\d\s(]{1,6})/); return m ? { n: +m[1].replace(/,/g, ''), u: m[2] } : null; }, canBars = s => { const V = s.items.map(i => numOf(i.t)); return V.length > 1 && V.length < 5 && V.every(v => v && v.n > 0 && v.u === V[0].u) && Math.max(...V.map(v => v.n)) / Math.min(...V.map(v => v.n)) < 40; };
  function draw(L, C, scale, o = {}) {
    const y0 = o.y0 || 0, y1 = o.y1 || L.h, cv = o.canvas || document.createElement('canvas'); cv.width = Math.round(L.w * scale); cv.height = Math.round((y1 - y0) * scale); const x = cv.getContext('2d'); x.scale(scale, scale); x.translate(0, -y0); if (!o.clear) { x.fillStyle = L.bg; x.fillRect(-2, y0 - 2, L.w + 4, y1 - y0 + 6); } x.imageSmoothingQuality = 'high';
    for (const e of L.els) {   // o.only: PSD 레이어를 하나씩 뽑을 때 · o.part: deco 강조 모양만 / text 글자만
      if (o.only && !o.only(e)) continue;
      if (e.k === 'r') { x.fillStyle = e.fill; round(x, e); x.fill(); }
      else if (e.k === 'p') { x.fillStyle = e.fill; x.beginPath(); e.pts.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](...p)); x.closePath(); x.fill(); }
      else if (e.k === 'g') { const g = x.createLinearGradient(0, e.y, 0, e.y + e.h); g.addColorStop(0, `rgba(10,11,13,${e.from})`); g.addColorStop(1, `rgba(10,11,13,${e.to})`); x.fillStyle = g; x.fillRect(e.x, e.y, e.w, e.h); }
      else if (e.k === 'i') {
        x.save(); round(x, e); x.clip(); const g0 = e.n === 2 ? C.img2 : C.img, small = e.w < 520;
        if (g0) x.drawImage(g0, ...crop(g0, e.w, e.h, e.n === 2 ? C.at2 : C.at), e.x, e.y, e.w, e.h);
        if (g0 && C.stamp) { x.font = `700 ${small ? 20 : 26}px ${SANS}`; const t = C.stamp, w = x.measureText(t).width + 36, hh = small ? 38 : 50; x.fillStyle = '#b3261e'; x.fillRect(e.x + 16, e.y + 16, w, hh); x.fillStyle = '#fff'; x.textAlign = 'left'; x.fillText(t, e.x + 34, e.y + 16 + hh * .68); }
        if (g0) { /* 위에서 그림 */ }
        else if (C.sk) { x.fillStyle = '#ffffff'; x.fillRect(e.x, e.y, e.w, e.h); x.strokeStyle = '#c9cdd2'; x.lineWidth = 3; x.setLineDash([12, 10]); x.strokeRect(e.x + 2, e.y + 2, e.w - 4, e.h - 4); x.setLineDash([]); // 글자가 사진 위에 얹히는 배치면 시안 그림을 글자 없는 쪽으로 줄여 겹치지 않게
          const ov = L.els.filter(q => q.k === 't' && q.y >= e.y && q.y < e.y + e.h - 20 && q.x < e.x + e.w && q.x + q.w > e.x), up = ov.length && Math.min(...ov.map(q => q.y)) > e.y + e.h * .4, a0 = !ov.length || up ? e.y : Math.min(e.y + e.h - 260, Math.max(...ov.map(q => q.y + q.h))), a1 = up ? Math.min(...ov.map(q => q.y)) : e.y + e.h, ah = a1 - a0;
          const k = Math.min((e.w - 60) / C.sk.width, (ah - (ov.length ? 110 : 190)) / C.sk.height), w = C.sk.width * k, h = C.sk.height * k; x.drawImage(C.sk, e.x + (e.w - w) / 2, a0 + Math.max(74, (ah - h) / 2 - 4), w, h); x.fillStyle = '#4c535b'; x.font = `700 25px ${SANS}`; x.textAlign = 'center'; x.fillText(C.skT || (small ? '촬영할 장면' : '촬영할 장면 (찍으면 이 자리에 들어가요)'), e.x + e.w / 2, a0 + 50); if (C.hint && e.h > 420 && !ov.length) { x.font = `500 24px ${SANS}`; x.fillStyle = '#596069'; wrap(C.hint, { size: 24, weight: 500, font: SANS }, e.w - 70).slice(0, 2).forEach((l, i, A) => x.fillText(l.map(r => r.t).join(''), e.x + e.w / 2, e.y + e.h - 26 - (A.length - 1 - i) * 34)); } }
        else { x.fillStyle = '#c9cdd2'; x.fillRect(e.x, e.y, e.w, e.h); x.fillStyle = '#4c535b'; x.font = `500 26px ${SANS}`; x.textAlign = 'center'; const ls = wrap(`이미지 자리 · ${C.hint || ''}`, { size: 26, weight: 500, font: SANS }, Math.min(e.w - 60, 560)).slice(0, 5); ls.forEach((l, i) => x.fillText(l.map(r => r.t).join(''), e.x + e.w / 2, e.y + Math.min(e.h / 2, 420) + (i - ls.length / 2) * 38)); }
        x.restore();
      } else { if (o.fx && e.ref === 'headline') { if (o.fx.t !== null) TextFX.draw(x, e, o.fx.k, o.fx.t, o.fx.D); continue; } if (e.hs && o.part !== 'text') TextFX.still(x, e); if (o.part === 'deco') continue; x.textBaseline = 'alphabetic'; x.textAlign = 'left'; x.font = font(e); e.lines.forEach((l, i) => { const lw = lineW(l, e); x.font = font(e); let px = e.x + (e.align === 'center' ? (e.w - lw) / 2 : 0); const py = e.y + i * e.size * e.lh + e.size * (e.lh / 2 + .36); for (const r of l) { x.fillStyle = e.hs ? TextFX.tone(e, r) : r.hl ? e.hl : e.color; x.fillText(r.t, px, py); px += x.measureText(r.t).width; } }); }
    }
    return cv;
  }
  /* ---------- 목록 → SVG (글자를 고칠 수 있는 원본) ---------- */
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function svg(parts, title) {   // parts: [{L, src(dataURL|''), src2, name}]
    let y = 0, n = 0; const g = parts.map(({ L: L0, src: src1, src2, name }) => {
      const b = L0.els.map(e => { n++; const two = e.n === 2, src = two ? src2 : src1, L = two ? { ...L0, im: L0.im2, at: L0.at2 } : L0;
        if (e.k === 'r') return `<rect x="${e.x}" y="${e.y}" width="${e.w}" height="${e.h}" rx="${Math.min(e.r || 0, e.h / 2)}" fill="${e.fill}"/>`;
        if (e.k === 'p') return `<polygon points="${e.pts.map(p => p.join(',')).join(' ')}" fill="${e.fill}"/>`;
        if (e.k === 'g') return `<linearGradient id="g${n}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a0b0d" stop-opacity="${e.from}"/><stop offset="1" stop-color="#0a0b0d" stop-opacity="${e.to}"/></linearGradient><rect x="${e.x}" y="${e.y}" width="${e.w}" height="${e.h}" fill="url(#g${n})"/>`;
        if (e.k === 'i' && src && L.im && L.at) { const [sx, sy, sw] = crop({ width: L.im.w, height: L.im.h }, e.w, e.h, L.at), k = e.w / sw; return `<clipPath id="c${n}"><rect x="${e.x}" y="${e.y}" width="${e.w}" height="${e.h}" rx="${e.r || 0}"/></clipPath><image x="${e.x - sx * k}" y="${e.y - sy * k}" width="${L.im.w * k}" height="${L.im.h * k}" preserveAspectRatio="none" clip-path="url(#c${n})" href="${src}"/>`; }
        if (e.k === 'i') return src ? `<clipPath id="c${n}"><rect x="${e.x}" y="${e.y}" width="${e.w}" height="${e.h}" rx="${e.r || 0}"/></clipPath><image x="${e.x}" y="${e.y}" width="${e.w}" height="${e.h}" preserveAspectRatio="xMidYMid slice" clip-path="url(#c${n})" href="${src}"/>` : `<rect x="${e.x}" y="${e.y}" width="${e.w}" height="${e.h}" fill="#c9cdd2"/>`;
        const op = /^rgba/.test(e.color) ? ` fill="#ffffff" fill-opacity="${e.color.split(',')[3].replace(')', '')}"` : ` fill="${e.color}"`;
        const fm = (/'([^']+)'/.exec(e.font) || [, 'Noto Sans KR'])[1], back = !e.hs || e.hs === 'color' ? '' : TextFX.chars(mc, e).lines.flatMap(l => { const o = []; l.C.forEach(c => { const p = o[o.length - 1]; if (c.hl) p && p.g === c.gi ? (p.b = c.x + c.w, p.g++) : o.push({ a: c.x, b: c.x + c.w, g: c.gi + 1 }); }); return o.map(q => e.hs === 'under' ? `<rect x="${q.a}" y="${l.y + e.size * .11}" width="${q.b - q.a}" height="${Math.max(4, e.size * .09)}" fill="${e.hl}"/>` : e.hs === 'mark' ? `<rect x="${q.a - e.size * .05}" y="${l.mid - e.size * .06}" width="${q.b - q.a + e.size * .1}" height="${e.size * .52}" fill="${e.hl}" fill-opacity=".38"/>` : `<rect x="${q.a - e.size * .1}" y="${l.mid - e.size * .58}" width="${q.b - q.a + e.size * .2}" height="${e.size * 1.16}" rx="${e.size * .1}" fill="${e.hl}"/>`); }).join('');
        return back + e.lines.map((l, i) => `<text x="${e.align === 'center' ? e.x + e.w / 2 : e.x}" y="${(e.y + i * e.size * e.lh + e.size * (e.lh / 2 + .36)).toFixed(1)}" font-family="${fm}" font-size="${e.size}" font-weight="${e.weight}"${e.align === 'center' ? ' text-anchor="middle"' : ''}${op} xml:space="preserve">${l.map(r => r.hl ? `<tspan fill="${e.hs ? TextFX.tone(e, r) : e.hl}">${esc(r.t)}</tspan>` : esc(r.t)).join('')}</text>`).join('');
      }).join('\n'); const o = `<g id="${esc(name)}" transform="translate(0 ${y})"><rect width="${L0.w}" height="${L0.h}" fill="${L0.bg}"/>\n${b}\n</g>`; y += L0.h; return o; }).join('\n');
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${y}" viewBox="0 0 ${W} ${y}"><title>${esc(title)}</title>\n${g}\n</svg>`;
  }
  // 섹션 바탕을 자동으로 번갈아
  function toneOf(s, i, all) { if (s.tone) return s.tone; if (s.layout === 'cover' && s.visual.kind !== 'none') return 'base'; if (s.layout === 'turn') return 'dark'; if (s.type === 'cta') return 'accent'; if (s.type === 'proof' && !(all[i - 1] && (all[i - 1].layout === 'turn' || all[i - 1].type === 'empathy'))) return 'dark'; if (s.type === 'record' || s.type === 'empathy' && (s.layout === 'statement' || all.filter(x => x.type === 'empathy').length < 2)) return 'dark'; if (s.type === 'notice') return 'alt'; const k = all.slice(0, i).filter(x => !(x.layout === 'cover' && x.visual.kind !== 'none')).length; return k % 2 ? 'alt' : 'base'; }
  const LAY = { cover: '사진 위 글자', top: '글자 → 사진', under: '사진 → 글자', split: '사진 옆 글자', cards: '카드', steps: '순서', stats: '큰 숫자', quotes: '후기 카드', table: '표', compare: '비교표', faq: '질문·답', statement: '한마디', notice: '안내', sheet: '정보 카드', price: '가격 카드', record: '큰 숫자 2칸', grid: '크고 작은 카드', versus: '크기로 비교', myth: '오해 → 실제', moment: '상황 → 결과', turn: '크게 한마디', bars: '숫자 막대', full: '사진 크게', pair: '사진 2장', chat: '대화', check: '체크 목록', badge: '원형 배지', band: '색 띠 한 줄' };
  const TONE = { '': '자동', base: '기본', alt: '연한 면', dark: '어두운 면', accent: '브랜드색' };
  // 글꼴이 다 온 뒤에 그려야 줄바꿈이 맞음
  async function fonts(text, theme, extra = []) { const T = THEMES[theme]; await TextFX.need(extra); await Promise.all([[300, SANS], [400, SANS], [500, SANS], [700, SANS], [900, SANS], [T.hw, T.head], ...extra.filter(k => TextFX.FONTS[k]).map(k => [TextFX.weight(k, T.hw), TextFX.fam(k)])].map(([w, f]) => document.fonts.load(`${w} 30px ${f}`, text || '가').catch(() => {}))); }
  /* ---------- 움직이는 제목 ----------  제목이 있는 가로 띠만 GIF 로 만들고 위아래는 그대로 이미지 */
  function band(L, k = 1, stop) { const e = L.els.find(q => q.ref === 'headline'); if (!e) return null; const m = e.size * .55, lo = Math.max(0, e.y - m), hi = Math.min(stop || L.h, e.y + e.h + m); return { y0: Math.floor(lo * k) / k, y1: Math.ceil(Math.min(L.h, hi) * k) / k, e }; }
  // 띠의 바탕을 한 번만 그려 두고 장면마다 글자만 얹음
  function mover(L, C, scale, b) { const base = draw(L, C, scale, { y0: b.y0, y1: b.y1, fx: { t: null } }), cv = document.createElement('canvas'); cv.width = base.width; cv.height = base.height; const x = cv.getContext('2d', { willReadFrequently: true }); return { cv, x, frame(k, t, D) { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); x.drawImage(base, 0, 0); x.setTransform(scale, 0, 0, scale, 0, 0); x.translate(0, -b.y0); TextFX.draw(x, b.e, k, t, D); } }; }
  /* ---------- 썸네일·광고 이미지 ----------  t: { small, big } · 글자가 없으면 사진만 */
  function thumb(t, img, o) {   // o: { w, h, accent, side: 'left'|'bottom' }
    const cv = document.createElement('canvas'), w = cv.width = o.w, h = cv.height = o.h, x = cv.getContext('2d'); x.imageSmoothingQuality = 'high'; x.fillStyle = '#1b1d21'; x.fillRect(0, 0, w, h); const big = plainT(t.big), small = plainT(t.small), left = o.side === 'left'; if (!big && !small) { if (img) x.drawImage(img, ...crop(img, w, h, cut(img, 0)), 0, 0, w, h); return cv; }
    // 가로형은 사진을 오른쪽에 두어 글자가 제품을 덮지 않게
    const ix = left ? Math.round(w * .44) : 0; if (img) { const c0 = cut(img, 0); if (!left) c0.y += .1; x.drawImage(img, ...crop(img, w - ix, h, c0), ix, 0, w - ix, h); }
    const pad = Math.round(Math.min(w, h) * .075), bw = left ? w * .53 - pad : w - pad * 2;
    const g = left ? x.createLinearGradient(ix, 0, w * .66, 0) : x.createLinearGradient(0, h, 0, h * .34), rgbv = left ? '27,29,33' : '8,9,11'; g.addColorStop(0, `rgba(${rgbv},${left ? 1 : .88})`); g.addColorStop(left ? .4 : .55, `rgba(${rgbv},${left ? .55 : .68})`); g.addColorStop(1, `rgba(${rgbv},0)`); x.fillStyle = g; x.fillRect(ix, 0, w - ix, h);
    const fit = (txt, size, weight, max, ff = SANS) => { if (max > 1) { const one = fit(txt, size, weight, 1, ff); if (one.f.size >= size * .66) return one; } for (let z = size; ; z -= 2) { const f = { size: z, weight, font: ff, tight: true }, L = wrap(txt, f, bw); if (L.length <= max && L.every(l => lineW(l, f) <= bw + 1) || z < 22) return { f, L }; } };
    const BF = o.font || SANS, B = big && fit(big, Math.round(Math.min(w, h) * .15), o.weight || 900, 2, BF), s1 = small && fit(small, Math.round(Math.min(w, h) * .068), 500, 2), bh = B ? B.L.length * B.f.size * 1.34 : 0, sh = s1 ? s1.L.length * s1.f.size * 1.4 : 0, gap = B && s1 ? h * .02 : 0; let y = left ? (h - bh - sh - gap) / 2 : h - pad - bh - sh - gap;
    x.textBaseline = 'alphabetic'; x.textAlign = 'left'; [[s1, 1.4, '#ffffff'], [B, 1.34, '#ffffff']].forEach(([q, lh, c], i) => { if (!q) return; x.font = font(q.f); q.L.forEach(l => { if (i) { const t = l.map(r => r.t).join(''), pw = x.measureText(t).width, bx = legible(o.accent, '#ffffff', 4.2), z = q.f.size; x.fillStyle = bx; x.beginPath(); x.roundRect(pad - z * .12, y + z * .05, pw + z * .24, z * 1.24, z * .1); x.fill(); } x.fillStyle = c; x.fillText(l.map(r => r.t).join(''), pad, y + q.f.size * (lh * .5 + .36)); y += q.f.size * lh; }); y += i ? 0 : gap; });
    return cv;
  }
  return { focus, cut, crop, canBars, band, mover, marks, purple, thumb, W, THEMES, LAY, TONE, build, draw, svg, toneOf, fonts, contrast, legible };
})();
