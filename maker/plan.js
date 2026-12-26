/* ============================================================
   plan.js — 컷 설계표: 한 번에 만드는 컷들의 배경·빛·카메라·크기·위치·제품 자세·소품을 서로 겹치지 않게 배정
   ============================================================ */
(function (root, make) { const m = make(); if (typeof module === 'object' && module.exports) module.exports = m; else root.CutPlan = m; })(typeof self !== 'undefined' ? self : this, () => {
  /* ---- 색 ---- */
  const h2r = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const hex = a => '#' + a.map(x => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('');
  function hsl(c) { const [r, g, b] = h2r(c).map(x => x / 255), M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, d = M - m; if (!d) return [0, 0, l]; const s = d / (1 - Math.abs(2 * l - 1)); const h = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, s, l]; }
  function mk(h, s, l) { h = ((h % 360) + 360) % 360; const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2; const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x]; return hex([r, g, b].map(v => (v + m) * 255)); }
  function lab(c) { let [r, g, b] = h2r(c).map(v => { v /= 255; return v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92; }); const f = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116; const X = f((r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.9505), Y = f(r * 0.2126 + g * 0.7152 + b * 0.0722), Z = f((r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.089); return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)]; }
  const dE = (a, b) => { const x = lab(a), y = lab(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };

  /* ---- 축별 선택지: ko 는 화면, en 은 프롬프트 ---- */
  const BG = {   // c(색상·채도 h,s) → 배경 대표색
    tonal:    { ko: '제품색 톤온톤', c: (h, s) => mk(h, Math.max(0.35, Math.min(0.85, s)), 0.58), en: 'tone-on-tone: backdrop, floor and props are all shades of {x}' },
    pale:     { ko: '아주 연한 틴트', c: (h, s) => mk(h, Math.min(0.5, s), 0.92), en: 'an airy, almost white tint {x} that glows' },
    deep:     { ko: '같은 색의 짙은 어둠', c: (h, s) => mk(h, Math.max(0.35, Math.min(0.75, s)), 0.13), en: 'the product hue sunk into rich near-black {x}' },
    contrast: { ko: '보색 단색', c: h => mk(h + 180, 0.68, 0.47), en: 'one bold saturated contrasting color {x}, seamless' },
    side:     { ko: '이웃색 단색', c: h => mk(h + 60, 0.62, 0.62), en: 'one saturated neighbouring color {x}, seamless' },
    warm:     { ko: '햇빛 옐로', c: () => '#f0bd5b', en: 'sunny warm yellow {x} falling to amber at the floor' },
    cream:    { ko: '크림 아이보리', c: () => '#f0e6d4', en: 'luminous cream {x}' },
    cobalt:   { ko: '선명한 블루', c: () => '#2f56c8', en: 'vivid blue {x} fading to pale at the bottom' },
    white:    { ko: '순백 하이키', c: () => '#f6f7f7', en: 'immaculate high-key white {x} with pale cool-grey falloff' },
    silver:   { ko: '실버 그레이', c: () => '#b9bec4', en: 'clean silver-grey gradient {x}, bright in the center' },
    black:    { ko: '완전한 검정', c: () => '#0b0b0d', en: 'pure deep black {x}, no visible horizon' },
    sky:      { ko: '파란 하늘', c: () => '#4f9ad6', en: 'deep clean blue sky {x} with a few real clouds' },
    stone:    { ko: '베이지 석재', c: () => '#cdb99c', en: 'raw travertine and sand tones {x}' },
    linen:    { ko: '햇빛 든 리넨', c: () => '#e2d5c1', en: 'sunlit natural linen and plaster {x}' },
    green:    { ko: '젖은 숲 그린', c: () => '#34523a', en: 'wet moss and deep leaf green {x}, out of focus' },
    water:    { ko: '맑은 물', c: () => '#9fcbe0', en: 'clear water over a pale blue-grey base {x}' },
    pastel:   { ko: '파스텔 3색', c: h => mk(h + 200, 0.5, 0.86), en: 'a tight pastel trio led by {x}' },
    room:     { ko: '실제 공간 (오후)', c: () => '#a98c6d', en: 'a real, architectural interior in warm afternoon tones {x}, far out of focus' },
    night:    { ko: '실제 공간 (밤)', c: () => '#2b2a33', en: 'a real interior at blue hour {x} with one warm practical lamp far behind' },
  };
  const LIGHT = {
    through: { ko: '뒤에서 투과하는 빛', en: 'strong backlight passing THROUGH liquid, glass or translucent parts so they glow from inside; soft white card in front for the label' },
    sun:     { ko: '한낮 직사광 + 또렷한 그림자', en: 'one small hard sun-like source, crisp graphic shadow with a clean edge, bright specular highlight' },
    spot:    { ko: '좁은 스팟, 나머지는 어둠', en: 'a narrow snooted spot on the label, most of the frame falls into darkness, thin rim light on the far edge' },
    halo:    { ko: '제품 뒤 배경이 밝아지는 빛', en: 'a pool of light glowing on the backdrop right behind the product, falling to deep at the corners, one long strip highlight down the edge' },
    strip:   { ko: '양옆 긴 띠 하이라이트', en: 'two tall strip softboxes drawing long clean highlights on both edges, black flags carving dark lines beside them' },
    window:  { ko: '창문·잎 그림자 햇빛', en: 'low window sun throwing real frame or leaf shadows across set and product, warm light and cool shade' },
    flash:   { ko: '정면 플래시', en: 'direct on-camera flash: crisp, short hard shadow right behind objects, tiny sparkles, snapshot energy' },
    high:    { ko: '하이키 백패널', en: 'large glowing white panel behind, dark-field lines defining every glass rim, soft clean reflection below' },
    rake:    { ko: '옆에서 긁는 저각 빛', en: 'very low side light raking across the surface so every grain, bead and ridge casts its own small shadow' },
    beauty:  { ko: '정면 위 뷰티 라이트', en: 'large soft source just above the lens with a white card below, luminous skin, defined shadow under the jaw' },
  };
  const CAM = {
    low:  { ko: '아래에서 올려다봄', en: 'low camera near the floor looking slightly up, monumental, 85mm' },
    eye:  { ko: '제품 눈높이 정면', en: 'straight-on at label height, 100mm, almost no perspective' },
    tq:   { ko: '위쪽 3/4 각도', en: 'three-quarter view from about 35 degrees above, 70mm' },
    top:  { ko: '바로 위에서', en: 'exactly overhead, 90 degrees down' },
    dutch:{ ko: '카메라를 기울인 사선', en: 'camera rolled about 15 degrees for a strong diagonal, 50mm close to the subject' },
    ref:  { ko: '원본과 같은 각도 (±10도)', en: 'the same direction and height as a reference photo, within 10 degrees; never from above, below or behind' },
    macro:{ ko: '초근접 매크로', en: '100mm macro at close range, very thin depth of field' },
    wide: { ko: '광각으로 바짝', en: '28mm very close, exaggerated foreshortening, the near end huge' },
  };
  const SIZE = {
    crop: { ko: '화면을 넘칠 만큼 크게', h: 0.98, en: 'huge: the product runs past the frame edge on one side, about 100 to 115 percent of the frame height, label still inside' },
    big:  { ko: '화면의 약 3/4', h: 0.72, en: 'about 75 percent of the frame height' },
    mid:  { ko: '화면의 절반 남짓', h: 0.55, en: 'about 55 percent of the frame height with working space around it' },
    small:{ ko: '여백 속에 작게', h: 0.36, en: 'only about 35 percent of the frame height inside deliberate empty space' },
  };
  const POS = {
    center:{ ko: '정중앙', x: 0.5, en: 'dead center on one strong axis' },
    left:  { ko: '왼쪽 1/3', x: 0.36, en: 'on the left third, light and space opening to the right' },
    right: { ko: '오른쪽 1/3', x: 0.64, en: 'on the right third, light and space opening to the left' },
    diag:  { ko: '대각선으로 가로질러', x: 0.5, en: 'running corner to corner along the diagonal' },
    low:   { ko: '아래쪽에 낮게', x: 0.5, en: 'low in the frame with open height above' },
  };

  /* ---- 컨셉별로 어울리는 선택지 (앞쪽일수록 우선) · pose/prop 은 컨셉 고유 ---- */
  const O = {
    hero:      { bg: ['tonal', 'cream', 'silver', 'side', 'contrast'], light: ['sun', 'halo', 'strip'], cam: ['low', 'eye'], size: ['big', 'mid'], pos: ['right', 'center', 'left'], pose: 'stand', prop: 'none' },
    life:      { bg: ['room', 'night', 'linen'], light: ['window', 'rake', 'spot'], cam: ['tq', 'eye', 'low'], size: ['mid', 'small', 'big'], pos: ['left', 'right'], pose: 'stand', prop: 'daily' },
    mood:      { bg: ['linen', 'cream', 'stone'], light: ['window', 'rake'], cam: ['tq', 'low'], size: ['small', 'mid'], pos: ['low', 'left', 'right'], pose: 'rest', prop: 'leaf' },
    macro:     { bg: ['deep', 'black', 'silver', 'tonal'], light: ['rake', 'strip', 'through'], cam: ['macro'], size: ['crop'], pos: ['diag', 'left', 'right'], pose: 'detail', prop: 'none' },
    pedestal:  { bg: ['stone', 'cream', 'warm'], light: ['rake', 'sun', 'halo'], cam: ['low', 'eye'], size: ['mid', 'small'], pos: ['center', 'right', 'left'], pose: 'stand', prop: 'counter' },
    season:    { bg: ['night', 'deep', 'cream', 'room'], light: ['spot', 'window', 'halo'], cam: ['tq', 'eye'], size: ['mid', 'big'], pos: ['left', 'right', 'center'], pose: 'stand', prop: 'season' },
    flatlay:   { bg: ['cream', 'silver', 'side', 'pastel'], light: ['sun', 'flash', 'window'], cam: ['top'], size: ['mid', 'small'], pos: ['center', 'diag', 'left'], pose: 'lie', prop: 'kit' },
    pack:      { bg: ['side', 'cream', 'silver', 'tonal'], light: ['sun', 'halo', 'strip'], cam: ['tq', 'eye', 'low'], size: ['mid', 'big'], pos: ['center', 'left', 'right'], pose: 'pair', prop: 'box' },
    set:       { bg: ['silver', 'cream', 'pale', 'side'], light: ['sun', 'high', 'window'], cam: ['top', 'tq'], size: ['mid', 'big'], pos: ['center'], pose: 'grid', prop: 'parts' },
    hand:      { bg: ['side', 'cream', 'contrast', 'room'], light: ['sun', 'window', 'beauty'], cam: ['eye', 'dutch', 'tq'], size: ['mid', 'big'], pos: ['center', 'right', 'left'], pose: 'held', prop: 'hand' },
    nature:    { bg: ['green', 'water', 'stone'], light: ['through', 'rake', 'window'], cam: ['low', 'tq'], size: ['mid', 'big'], pos: ['right', 'left', 'center'], pose: 'stand', prop: 'moss' },
    pop:       { bg: ['contrast', 'warm', 'cobalt', 'side'], light: ['sun', 'flash'], cam: ['top', 'dutch', 'wide'], size: ['crop', 'big'], pos: ['diag'], pose: 'stand', prop: 'painted' },
    mono:      { bg: ['tonal'], light: ['halo', 'strip', 'sun'], cam: ['low', 'eye', 'tq'], size: ['big', 'mid'], pos: ['center', 'left', 'right'], pose: 'stand', prop: 'cloth' },
    ingredient:{ bg: ['cream', 'warm', 'deep', 'side'], light: ['sun', 'rake', 'spot'], cam: ['eye', 'low'], size: ['mid', 'big'], pos: ['center', 'right', 'left'], pose: 'wedge', prop: 'raw' },
    water:     { bg: ['water', 'pale', 'cobalt', 'deep'], light: ['rake', 'through', 'sun'], cam: ['tq', 'top', 'dutch'], size: ['crop', 'big'], pos: ['diag'], pose: 'lie', prop: 'water' },
    bubble:    { bg: ['side', 'cobalt', 'tonal', 'warm'], light: ['through'], cam: ['eye', 'dutch'], size: ['big', 'mid'], pos: ['diag', 'center'], pose: 'tilt', prop: 'gel' },
    texture:   { bg: ['cream', 'silver', 'side', 'pale'], light: ['sun', 'rake'], cam: ['top'], size: ['small', 'mid'], pos: ['diag', 'left', 'right'], pose: 'lie', prop: 'smear' },
    float:     { bg: ['sky', 'side', 'cobalt', 'pale'], light: ['sun', 'halo'], cam: ['wide', 'low', 'dutch'], size: ['big', 'crop'], pos: ['diag', 'center', 'right'], pose: 'air', prop: 'cloud' },
    stack:     { bg: ['silver', 'white', 'warm', 'contrast'], light: ['strip', 'halo', 'high'], cam: ['eye', 'low'], size: ['crop', 'big'], pos: ['center'], pose: 'stack', prop: 'units' },
    lineup:    { bg: ['white', 'silver', 'side', 'cream'], light: ['strip', 'sun', 'high'], cam: ['tq', 'low', 'wide'], size: ['crop', 'big'], pos: ['diag'], pose: 'row', prop: 'units' },
    lab:       { bg: ['white', 'silver'], light: ['high', 'through'], cam: ['eye'], size: ['mid', 'big'], pos: ['right', 'left', 'center'], pose: 'stand', prop: 'glass' },
    noir:      { bg: ['deep', 'black'], light: ['spot'], cam: ['eye', 'tq', 'dutch'], size: ['mid', 'big'], pos: ['center', 'right', 'left'], pose: 'stand', prop: 'dark' },
    gift:      { bg: ['contrast', 'pale', 'deep', 'side'], light: ['halo', 'spot', 'rake'], cam: ['tq', 'top', 'eye'], size: ['mid', 'big'], pos: ['diag', 'center'], pose: 'lie', prop: 'ribbon' },
    kitsch:    { bg: ['pastel', 'side', 'warm'], light: ['flash'], cam: ['top'], size: ['small', 'mid'], pos: ['diag', 'center'], pose: 'lie', prop: 'charms' },
    acrylic:   { bg: ['pale', 'pastel', 'side'], light: ['halo', 'high'], cam: ['low', 'eye'], size: ['mid', 'big'], pos: ['center', 'left', 'right'], pose: 'stand', prop: 'glasscup' },
    pour:      { bg: ['silver', 'pale', 'black', 'cobalt'], light: ['high', 'halo', 'strip'], cam: ['eye', 'low'], size: ['mid', 'big'], pos: ['center', 'low'], pose: 'lie', prop: 'stream' },
    clamp:     { bg: ['white', 'silver', 'side'], light: ['high', 'sun', 'strip'], cam: ['eye'], size: ['mid', 'small'], pos: ['right', 'left'], pose: 'hang', prop: 'metal' },
    bind:      { bg: ['black', 'contrast', 'silver'], light: ['strip', 'spot', 'flash'], cam: ['eye', 'tq', 'dutch'], size: ['big', 'mid'], pos: ['center', 'diag'], pose: 'hang', prop: 'chain' },
    m_face:    { bg: ['pale', 'cobalt', 'silver', 'contrast'], light: ['beauty', 'sun'], cam: ['eye', 'dutch'], size: ['small'], pos: ['left', 'right'], pose: 'held', prop: 'face' },
    m_pose:    { bg: ['contrast', 'warm', 'white', 'side'], light: ['sun', 'beauty', 'flash'], cam: ['eye', 'low'], size: ['small'], pos: ['center', 'right', 'left'], pose: 'held', prop: 'body' },
    m_hands:   { bg: ['side', 'cream', 'deep', 'contrast'], light: ['window', 'spot', 'sun'], cam: ['tq', 'eye', 'top'], size: ['mid', 'big'], pos: ['center', 'diag'], pose: 'held', prop: 'hands' },
    m_look:    { bg: ['room', 'night', 'green', 'warm'], light: ['window', 'flash', 'rake'], cam: ['low', 'eye', 'wide'], size: ['small'], pos: ['right', 'left'], pose: 'held', prop: 'place' },
    m_floor:   { bg: ['silver', 'contrast', 'warm', 'cobalt'], light: ['flash', 'sun'], cam: ['wide', 'top', 'low'], size: ['small', 'mid'], pos: ['low', 'left', 'right'], pose: 'held', prop: 'floor' },
    custom:    { bg: ['cream', 'side', 'tonal', 'deep', 'contrast', 'silver'], light: ['sun', 'halo', 'window', 'spot', 'strip'], cam: ['eye', 'low', 'tq', 'dutch'], size: ['mid', 'big', 'small', 'crop'], pos: ['center', 'left', 'right', 'diag'], pose: 'free', prop: 'free' },
  };
  const AX = [['light', 2], ['cam', 2], ['size', 1.5], ['pos', 1], ['pose', 1.5], ['prop', 2]], WBG = 3, SUM = WBG + AX.reduce((t, a) => t + a[1], 0);

  function bgHex(k, b) { let [h, s] = hsl(b.c1); if (s < 0.12) { const t = hsl(b.c2); if (t[1] >= 0.12) { h = t[0]; s = t[1]; } else { h = 212; s = 0.3; } } return BG[k].c(h, s); }
  // 두 컷 설계가 얼마나 겹치는지 0~1
  function overlap(a, b) {
    let s = WBG * Math.max(a.bg === b.bg ? 0.75 : 0, 1 - dE(a.hex, b.hex) / 45); // 배경은 이름이 아니라 실제 색 차이로 봄
    for (const [k, w] of AX) if (a[k] === b[k]) s += w;
    return s / SUM;
  }
  function options(id, b, limits) {
    // ref: 원본 각도만. whole: 구성품이 잘리지 않게 화면을 넘치는 크기도 뺌
    const o0 = O[id] || O.custom, R = limits && limits.ref, sz = limits && limits.whole ? o0.size.filter(x => x !== 'crop') : o0.size, o = R ? { ...o0, cam: o0.cam.includes('macro') ? ['macro'] : o0.cam.length === 1 && o0.cam[0] === 'top' ? ['top'] : ['ref'], size: sz.length ? sz : ['big'] } : o0, out = [];
    o.bg.forEach((bg, i) => o.light.forEach((light, j) => o.cam.forEach((cam, k) => o.size.forEach((size, m) => o.pos.forEach((pos, n) => {
      if (limits && limits.keep && (cam === 'dutch' || cam === 'wide' || cam === 'macro' || size === 'crop')) return;   // 누끼 합성은 정면 사진이라 이 각도와 안 맞음
      out.push({ bg, light, cam, size, pos, pose: o.pose, prop: o.prop, hex: bgHex(bg, b), pref: i * 0.012 + j * 0.01 + k * 0.006 + m * 0.004 + n * 0.003 - (b.dir && b.dir.bg.includes(bg) ? 0.03 : 0) - (b.dir && b.dir.light.includes(light) ? 0.03 : 0) });
    })))));
    return out.length ? out : limits ? options(id, b, limits.ref ? { ref: true, whole: limits.whole } : null) : [];
  }
  function rnd(seed) { let a = seed >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // cuts:[{id, keep}] · fixed: 이미 만든 컷의 설계(이것들과도 겹치지 않게) → 컷마다 설계 하나
  function make(cuts, b, seed = 1, fixed = []) {
    const R = rnd(seed), opt = cuts.map(c => options(c.id, b, c.keep || c.ref ? { keep: c.keep, ref: c.ref, whole: c.whole } : null).map(o => ({ ...o, pref: o.pref + R() * 0.05 })));
    const cost = (o, i, cur) => { let s = o.pref; cur.forEach((p, j) => { if (p && j !== i) { const v = overlap(o, p); s += v * v * 2 + (v > 0.45 ? 1 : 0); } }); fixed.forEach(p => { const v = overlap(o, p); s += v * v * 2 + (v > 0.45 ? 1 : 0); }); return s; };
    const best = (i, cur) => opt[i].reduce((a, o) => { const c = cost(o, i, cur); return c < a[1] ? [o, c] : a; }, [opt[i][0], Infinity])[0];
    let win = null, low = Infinity;
    for (let t = 0; t < 4; t++) {
      const order = cuts.map((_, i) => i).sort((x, y) => opt[x].length - opt[y].length + (R() - 0.5) * 40 * t), cur = cuts.map(() => null);
      order.forEach(i => { cur[i] = best(i, cur); });
      for (let k = 0; k < 4; k++) { let ch = false; order.forEach(i => { const n = best(i, cur); if (n !== cur[i]) { cur[i] = n; ch = true; } }); if (!ch) break; }
      const total = cur.reduce((s, o, i) => s + cost(o, i, cur), 0); if (total < low) { low = total; win = cur; }
    }
    return win.map(({ pref, ...o }) => o);
  }
  function worst(plans) { let m = 0, p = null; plans.forEach((a, i) => plans.forEach((b, j) => { if (j > i) { const v = overlap(a, b); if (v > m) { m = v; p = [i, j]; } } })); return { score: m, pair: p }; }
  const ko = p => ({ 배경: BG[p.bg].ko, 빛: LIGHT[p.light].ko, 카메라: CAM[p.cam].ko, 크기: SIZE[p.size].ko, 위치: POS[p.pos].ko });
  function en(p, o = {}) {
    return [
      'ART DIRECTION FOR THIS CUT (decided so that every cut of the campaign looks different; where it disagrees with the scene text, this wins):',
      `- Backdrop: ${BG[p.bg].en.replace('{x}', p.hex)}.`,
      `- Light: ${LIGHT[p.light].en}.`,
      `- Camera: ${CAM[p.cam].en}.`,
      o.person ? `- Placement: product ${POS[p.pos].en.replace('dead center on one strong axis', 'near the center')}; large enough to read its name.` : `- Product size and place: ${SIZE[p.size].en}; ${POS[p.pos].en}.`,
    ].join('\n');
  }
  return { BG, LIGHT, CAM, SIZE, POS, O, make, overlap, worst, ko, en, bgHex, dE, hsl };
});
