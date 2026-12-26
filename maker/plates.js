/* ============================================================
   plates.js — 준비된 빈 배경 27장 + 실제 누끼 합성 (이 화면 안에서만 처리, 비용 없음)
   · 배경은 2026-12-26 힉스필드 Nano Banana 3 으로 만든 것. 제품·글자·사람 없음
   · hz: 바닥이 시작되는 높이, max: 제품을 놓을 수 있는 가장 앞쪽, prop: 소품이 있는 쪽
   ============================================================ */
const Plates = (() => {
  const P = (id, ko, hz, max, o = {}) => ({ id, ko, hz, max, ...o });
  const LIST = [
    P('hero1', '웜그레이 스튜디오', .5, .94), P('hero2', '아이보리 벽 · 창가 빛', .5, .93), P('kitchen', '오크 주방 상판', .465, .91), P('living', '거실 원목 테이블', .5, .86), P('bath', '욕실 석재 선반', .5, .94), P('desk', '월넛 책상', .425, .91),
    P('sunset', '린넨 위 늦은 햇살', .5, .72), P('dawn', '새벽 정원 창가', .49, .94), P('stone', '트래버틴 테이블', .5, .94), P('walnut', '월넛 · 브론즈 벽', .5, .94, { dark: .1 }),
    P('winter', '겨울 린넨 · 전구 빛', .4, .79, { prop: 'l', dark: .06 }), P('spring', '봄 벚꽃 테이블', .39, .94, { prop: 'r' }), P('summer', '바다 앞 석재', .475, .94, { hard: 1 }), P('autumn', '가을 창가 오크', .42, .94, { prop: 'l' }), P('holiday', '한옥 창 · 보자기', .455, .87, { prop: 'r' }), P('nature', '숲속 자연석', .44, .86, { dark: .06 }),
    P('mono', '제품색 톤온톤', .47, .93, { tint: 1, prop: 'r' }), P('pop', '제품색 · 사선 햇빛', .53, .94, { tint: 1, hard: 1 }), P('oak', '원목 도마 · 린넨', .5, .87), P('water', '얕은 물결', .49, .94, { gloss: .3 }), P('dew', '물방울 유리', .5, .94, { gloss: .26 }), P('lab', '화이트 실험대', .405, .94, { gloss: .14 }), P('noir', '블랙 슬레이트', .5, .94, { dark: .2 }), P('gift', '리본 · 포장지', .46, .81, { prop: 'l' }), P('pastel', '제품색 · 광택 바닥', .5, .94, { tint: 1, gloss: .2 }),
    P('linen', '위에서 본 석고 · 린넨', 0, 1, { top: 1 }), P('check', '위에서 본 체크 천', 0, 1, { top: 1 }),
  ];
  const get = id => LIST.find(p => p.id === id);
  const LIFE = { beauty: ['bath', 'living'], food: ['kitchen', 'living'], device: ['desk', 'living'], living: ['living', 'kitchen', 'desk', 'bath'], fashion: ['living', 'desk'] };
  const SEASON = { '연말·겨울': 'winter', '봄': 'spring', '여름': 'summer', '가을': 'autumn', '설·추석 선물': 'holiday' };
  const BY = { hero: ['hero1', 'hero2', 'stone'], mood: ['sunset', 'dawn'], pedestal: ['stone', 'walnut'], nature: ['nature'], pop: ['pop'], mono: ['mono'], ingredient: ['oak'], water: ['water'], bubble: ['dew'], lab: ['lab'], noir: ['noir', 'walnut'], gift: ['gift'], acrylic: ['pastel'], flatlay: ['linen'], kitsch: ['check'], custom: ['hero2'] };
  const BIG = ['furniture', 'camp', 'bike'], FLOOR = { hero: ['hero1'], mono: ['mono'], pop: ['pop'], noir: ['noir'], acrylic: ['pastel'] };   // 큰 제품은 테이블 배경에 올리면 거짓말이 됨
  const options = (cid, kind, season) => BIG.includes(kind) ? FLOOR[cid] || [] : cid === 'life' ? LIFE[kind] || LIFE.living : cid === 'season' ? [SEASON[season] || 'winter'] : BY[cid] || [];
  function pick(cid, kind, season, used = []) { const L = options(cid, kind, season); return [...L].sort((a, b) => used.filter(x => x === a).length - used.filter(x => x === b).length)[0] || null; }

  const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('배경을 열지 못했어요. 새로고침하고 다시 눌러주세요')); i.src = src; });
  const cache = {}; const plate = p => cache[p.src || p.id] || (cache[p.src || p.id] = load(p.src || `plates/${p.id}.jpg`));
  const cvs = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const rgb = h => { const n = parseInt(String(h).slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
  // 톤온톤: 흰 배경에 제품색을 곱함. 어두운 색은 제품과 붙어 보이지 않게 밝힘
  function tone(hex) { const c = rgb(hex), l = (c[0] * .3 + c[1] * .59 + c[2] * .11) / 255, k = l < .35 ? .5 : l < .6 ? .3 : l > .9 ? 0 : .12; return `rgb(${c.map(v => Math.round(v + (255 - v) * k)).join(',')})`; }
  // 누끼에서 실제로 보이는 부분만 남김 (투명 여백이 있으면 공중에 뜸)
  function trim(img) {
    if (img._t) return img._t; const k = Math.min(1, 500 / Math.max(img.width, img.height)), w = Math.round(img.width * k), h = Math.round(img.height * k), c = cvs(w, h), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data; let a = w, b = h, e = 0, f = 0;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (d[(j * w + i) * 4 + 3] > 90) { if (i < a) a = i; if (i > e) e = i; if (j < b) b = j; if (j > f) f = j; }
    if (e <= a) { a = b = 0; e = w - 1; f = h - 1; } return (img._t = { x: a / k, y: b / k, w: (e - a + 1) / k, h: (f - b + 1) / k });
  }
  // set: { h 제품 높이(화면 비율), x 가로 중심, y 앞뒤(-1~1) }
  const start = (p, size, pos, wide) => ({ h: { crop: .72, big: .62, mid: .5, small: .38 }[size] || .55, x: p.prop === 'l' ? .57 : p.prop === 'r' ? .43 : { left: .4, right: .6 }[pos] || .5, y: 0, ...(wide ? { h: .62 } : {}) });
  async function compose(p, cutURL, ratio, set, o = {}) {
    const bg = await plate(p), pr = typeof cutURL === 'string' ? await load(cutURL) : cutURL, B = trim(pr), W0 = bg.width, H0 = bg.height, [ra, rb] = ratio.split(':').map(Number), R = ra / rb;
    const cw = R >= W0 / H0 ? W0 : H0 * R, ch = cw / R, hc = ch / H0, base0 = Math.min(p.max, p.hz + .3 * hc), top = p.top ? (H0 - ch) / 2 : Math.max(0, Math.min(H0 - ch, (base0 + .17 * hc) * H0 - ch)), k = Math.min(1, (o.max || 4096) / Math.max(cw, ch)), W = Math.round(cw * k), H = Math.round(ch * k), c = cvs(W, H), x = c.getContext('2d');
    x.imageSmoothingQuality = 'high'; x.drawImage(bg, (W0 - cw) / 2, top, cw, ch, 0, 0, W, H);
    if (p.tint && o.color) { x.globalCompositeOperation = 'multiply'; x.fillStyle = tone(o.color); x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over'; }
    const Y = f => (f * H0 - top) * k, hz = Y(p.hz), lo = hz + (H - hz) * .1, hi = Math.min(Y(p.max), H * .97); let gy = p.top ? 0 : Math.max(lo, Math.min(hi, Y(base0) + set.y * (hi - lo) * .5));
    let ph = H * set.h, pw = ph * B.w / B.h; const mw = W * .84; if (pw > mw) { ph *= mw / pw; pw = mw; } if (!p.top && ph > gy - H * .04) { const q = (gy - H * .04) / ph; ph *= q; pw *= q; }
    const X = Math.max(W * .03, Math.min(W * .97 - pw, W * set.x - pw / 2)), T = p.top ? (H - ph) / 2 + set.y * (H - ph) * .4 : gy - ph; if (p.top) gy = T + ph;
    // 제품을 배경의 빛 색에 살짝 맞춤
    const g = cvs(pw, ph), gx = g.getContext('2d'); gx.imageSmoothingQuality = 'high'; gx.drawImage(pr, B.x, B.y, B.w, B.h, 0, 0, g.width, g.height);
    const s1 = cvs(24, 24), sx = s1.getContext('2d', { willReadFrequently: true }); sx.imageSmoothingQuality = 'high'; sx.drawImage(c, 0, 0, 24, 24); const q = sx.getImageData(0, 0, 24, 24).data, av = [0, 0, 0]; for (let i = 0; i < q.length; i += 4) for (let j = 0; j < 3; j++) av[j] += q[i + j]; const m = Math.max(...av, 1), amb = av.map(v => Math.round(255 - (255 - v / m * 255) * .16));   // 제품색이 바뀌면 안 되니 아주 조금만
    const sil = cvs(pw, ph), lx = sil.getContext('2d'); lx.drawImage(g, 0, 0); lx.globalCompositeOperation = 'source-in'; lx.fillStyle = '#000'; lx.fillRect(0, 0, sil.width, sil.height);
    gx.globalCompositeOperation = 'source-atop'; gx.globalAlpha = 1; const wash = gx.createLinearGradient(0, 0, g.width, 0), dk = p.dark || 0; wash.addColorStop(0, 'rgba(0,0,0,0)'); wash.addColorStop(1, `rgba(0,0,0,${.05 + dk * .5})`); const save = cvs(pw, ph); save.getContext('2d').drawImage(g, 0, 0);
    gx.globalCompositeOperation = 'multiply'; gx.fillStyle = `rgb(${amb.map(v => Math.round(v * (1 - dk))).join(',')})`; gx.fillRect(0, 0, g.width, g.height); gx.fillStyle = wash; gx.fillRect(0, 0, g.width, g.height); gx.globalCompositeOperation = 'destination-in'; gx.drawImage(save, 0, 0);
    // 아이폰에서도 되게 filter 대신 그림자 기능으로 흐림: 화면 밖에 그리고 그림자만 들여옴
    const FAR = W * 4, blur = (px, f) => { x.save(); x.shadowColor = '#000'; x.shadowBlur = Math.max(1, px * 2); x.shadowOffsetX = FAR; f(-FAR); x.restore(); };
    if (p.top) { blur(W * .014, F => { x.globalAlpha = .34; x.drawImage(sil, F + X + W * .012, T + W * .016, pw, ph); }); blur(W * .003, F => { x.globalAlpha = .3; x.drawImage(sil, F + X + W * .002, T + W * .003, pw, ph); }); }
    else {
      // 뻗는 그림자: 제품 윤곽을 바닥에 눕힘. 바닥이 끝나는 선 위로는 못 넘어감
      x.save(); x.beginPath(); x.rect(0, hz, W, H - hz); x.clip(); const len = Math.min(.34, Math.max(.08, (gy - hz) * .85 / ph)), al = (p.hard ? .4 : .26) + dk * .8;
      blur(W * (p.hard ? .006 : .013), F => { x.globalAlpha = al; x.setTransform(1, 0, -.95 * len, len, F + X + .95 * len * ph, gy - len * ph); x.drawImage(sil, 0, 0, pw, ph); });
      // 닿는 그림자: 바닥 쪽 윤곽만 눌러서 진하게
      blur(W * .008, F => { x.globalAlpha = .4 + dk; x.drawImage(sil, 0, sil.height * .45, sil.width, sil.height * .55, F + X + W * .004, T + ph * .45 + W * .011, pw, ph * .55); }); blur(W * .002, F => { x.globalAlpha = .42 + dk; x.drawImage(sil, 0, sil.height * .55, sil.width, sil.height * .45, F + X, T + ph * .55 + W * .0028, pw, ph * .45); });
      const bh = ph * .16; blur(W * .009, F => { x.globalAlpha = .24; x.drawImage(sil, 0, sil.height - bh, sil.width, bh, F + X + pw * .01, gy - ph * .022, pw, ph * .04); }); x.restore();
      if (p.gloss) { const rh = Math.min(ph * .45, H - gy); if (rh > 4) { const r = cvs(pw, rh), rx = r.getContext('2d'); rx.translate(0, rh); rx.scale(1, -1); rx.drawImage(g, 0, g.height - rh, g.width, rh, 0, 0, pw, rh); rx.setTransform(1, 0, 0, 1, 0, 0); rx.globalCompositeOperation = 'destination-in'; const f = rx.createLinearGradient(0, 0, 0, rh); f.addColorStop(0, '#000'); f.addColorStop(1, 'rgba(0,0,0,0)'); rx.fillStyle = f; rx.fillRect(0, 0, pw, rh); x.save(); x.globalAlpha = p.gloss; x.drawImage(r, X, gy); x.restore(); } }
    }
    x.drawImage(g, X, T, pw, ph); return { canvas: c, scale: pw / B.w };
  }
  // 새 배경을 만들 때 쓰는 문장. 준비된 배경과 같은 구도라 합성 규칙을 그대로 씀
  const prompt = scene => 'Photorealistic empty background plate for a commercial product photo, seen straight-on from slightly above table height with natural telephoto perspective. The foreground is one continuous flat horizontal surface: its back edge runs horizontally across the full width about 50% down from the top, and the surface fills everything below, fully empty, evenly lit and in focus, with nothing standing on it in the central 70% of the width. Any prop stays small, at the far left or right edge or blurred far behind. Main light from the upper left, natural fine texture, restrained grading, real materials, no CGI look. The front edge of the surface is outside the frame. No product, no bottle, no box, no device, no podium, no cylinder, no arch, no sphere, no smoke, no people, no hands, no camera, no text, no logo, no watermark. SCENE: ' + scene;
  const fresh = (src, ko) => ({ id: 'new', ko, src, hz: .5, max: .92 });
  const thumb = id => { const i = LIST.findIndex(p => p.id === id); return `background:url(plates/thumbs.jpg) ${-(i % 9) * 100}% ${-Math.floor(i / 9) * 100}%/900% 300%`.replace(/ -?(\d+)% -?(\d+)%\//, (_, a, b) => ` ${i % 9 / 8 * 100}% ${Math.floor(i / 9) / 2 * 100}%/`); };
  return { LIST, get, options, pick, start, compose, prompt, fresh, thumb };
})();
