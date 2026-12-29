/* ============================================================
   motion.js — 움직이는 단락 (GIF). 전부 브라우저에서 계산, 무료
   · 단락에는 GIF 파일이 아니라 "움직임 설명"(s.visual.mo)만 저장하고, 저장할 때 내보내기 가로 폭(기본 1000px) GIF 로 만듦
   · GIF 안에는 글자를 넣지 않음 (와디즈 안내: GIF 안의 한글은 번역되지 않음)
   · 한 장 10MB 를 넘으면 가로는 그대로 두고 장면 수를 줄여 다시 만듦
   mo: { k, im:[사진 id…], art, pts:[…], r(세로/가로) }  좌표는 사진 기준 0~1
   ============================================================ */
const Motion = (() => {
  const LIMIT = 9.6 * 1048576, cl = v => Math.max(0, Math.min(1, v)), ez = t => { t = cl(t); return t * t * (3 - 2 * t); }, TAU = Math.PI * 2;
  // pts: 몇 군데를 찍어야 하는지 [최소, 최대] · im: 사진 몇 장
  const KINDS = {
    spots: { ko: '자리를 차례로 표시', d: '사진을 살짝 어둡게 하고, 찍은 자리를 하나씩 밝혀요', im: 1, pts: [1, 6] },
    lamp: { ko: '불빛 단계 변화', d: '밤처럼 어둡게 한 사진에서 두 점을 잇는 선이 3단계로 밝아져요', im: 1, pts: [2, 3] },
    day: { ko: '밤에서 아침까지', d: '저녁, 밤, 새벽, 아침 빛이 차례로 지나가요. 두 점을 찍으면 그 선의 불빛도 같이 바뀌어요', im: 1, pts: [0, 3] },
    tour: { ko: '부분 둘러보기', d: '찍은 자리로 다가갔다가 전체로 돌아와요', im: 1, pts: [1, 6] },
    flow: { ko: '선을 따라 흐르는 빛', d: '찍은 점을 이은 길을 따라 빛이 지나가요', im: 1, pts: [2, 12] },
    wipe: { ko: '두 사진 나란히 넘기기', d: '세로선이 지나가며 첫 사진이 두 번째 사진으로 바뀌어요', im: 2, pts: [0, 0] },
    art: { ko: '움직이는 그림', d: '코드로 그린 그림이에요', im: 0, pts: [0, 0] },
  };
  // 이상한 값은 버림 (작업 파일을 열 때)
  function clean(m) { if (!m || !KINDS[m.k]) return null; const n = v => Number.isFinite(+v) ? cl(+v) : .5, o = { k: m.k, im: (Array.isArray(m.im) ? m.im : []).filter(x => /^\w+$/.test(x)).slice(0, 2), pts: (Array.isArray(m.pts) ? m.pts : []).slice(0, 12).map(p => Array.isArray(p) ? [n(p[0]), n(p[1]), ...(p[2] === undefined ? [] : [n(p[2])])] : [.5, .5]), r: Math.max(.4, Math.min(1.4, +m.r || .8)) }; if (m.k === 'art') { if (!Art.MOVES[m.art]) return null; o.art = m.art; } return o; }
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
  const pic = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('그림을 열지 못했어요')); i.src = src; }), svg = t => pic('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(t));
  // 채우기로 자를 때의 자리 (cx, cy, z: 볼 곳과 확대)
  function box(g, w, h, cx = .5, cy = .5, z = 1) { const k = Math.max(w / g.width, h / g.height) * z, sw = w / k, sh = h / k, x = Math.max(0, Math.min(g.width - sw, cx * g.width - sw / 2)), y = Math.max(0, Math.min(g.height - sh, cy * g.height - sh / 2)); return { x, y, sw, sh, k }; }
  /* 준비: 그리는 함수와 장면표를 돌려줌.  { w, h, draw(x, s), T: [{ s, ms }] }  s: 장면 안에서의 자리(0~총 단계) · q: 0 이 가장 부드러움 */
  async function make(mo, find, w, q = 0) {
    const h = Math.round(w * mo.r), G = await Promise.all((mo.im || []).map(find)); if (G.some(g => !g) || G.length < KINDS[mo.k].im) throw new Error('움직임에 쓸 사진이 없어요'); const g = G[0], P = mo.pts || [], n = [6, 4, 3, 2][q] || 2, T = [], hold = (s, ms) => T.push({ s, ms }), go = (a, b, ms, m = n) => { for (let i = 1; i <= m; i++) T.push({ s: a + (b - a) * i / (m + 1), ms }); };
    if (mo.k === 'art') { const M = Art.MOVES[mo.art], N = [M.n, 18, 13, 9][q], F = []; for (let i = 0; i <= N; i++) { const [c, x] = cv(w, h), im = await svg(Art.move(mo.art, i / N)), b = box(im, w, h); x.drawImage(im, b.x, b.y, b.sw, b.sh, 0, 0, w, h); F.push(c); T.push({ s: i, ms: i === 0 ? M.hold[0] : i === N ? M.hold[1] : 2600 / N }); } return { w, h, T, still: N, draw: (x, s) => x.drawImage(F[Math.round(s)], 0, 0) }; }
    const B = box(g, w, h), X = p => [(p[0] * g.width - B.x) * B.k, (p[1] * g.height - B.y) * B.k], full = x => x.drawImage(g, B.x, B.y, B.sw, B.sh, 0, 0, w, h), R = p => (p[2] || .11) * g.width * B.k;
    // 선 모양 불빛: 선까지의 거리로 밝기를 정해 부드럽게 번짐 (작게 계산해서 늘림)
    let GM = null; const glow = (x, v) => {
      if (v <= 0 || P.length < 2) return; if (!GM) { const m = 4, W4 = Math.ceil(w / m), H4 = Math.ceil(h / m), [c, y] = cv(W4, H4), D = y.createImageData(W4, H4), [a, b] = [X(P[0]), X(P[1])], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1, u = w / 1024; for (let q2 = 0, n2 = 0; q2 < H4; q2++) for (let p2 = 0; p2 < W4; p2++, n2 += 4) { const px = p2 * m + 2, py = q2 * m + 2, k = cl(((px - a[0]) * dx + (py - a[1]) * dy) / L2), d = Math.hypot(px - a[0] - dx * k, py - a[1] - dy * k) / u, o = Math.min(1, .85 / (1 + Math.exp((d - 20) / 4)) + .5 * Math.exp(-d / 62)); D.data[n2] = 255; D.data[n2 + 1] = 188 + 40 * Math.exp(-d / 16); D.data[n2 + 2] = 100 + 90 * Math.exp(-d / 14); D.data[n2 + 3] = 255 * o; } y.putImageData(D, 0, 0); GM = c; }
      x.save(); x.globalCompositeOperation = 'screen'; x.globalAlpha = v; x.imageSmoothingQuality = 'high'; x.drawImage(GM, 0, 0, w, h); x.restore();
    };
    // 어둡게 하되 세 번째 점(화면)은 그대로 밝게
    const grade = (x, c) => { full(x); if (c === '#ffffff') return; x.save(); x.globalCompositeOperation = 'multiply'; x.fillStyle = c; x.fillRect(0, 0, w, h); x.restore(); if (P[2]) { const [a, b] = X(P[2]), r = R(P[2]); x.save(); x.beginPath(); x.ellipse(a, b, r * .82, r, .12, 0, TAU); x.clip(); full(x); x.restore(); } };
    if (mo.k === 'lamp') { const V = [0, .3, .62, 1]; hold(0, 700); [1, 2, 3].forEach(i => { go(i - 1, i, 60, Math.max(1, n - 2)); hold(i, 950); }); go(3, 4, 60, Math.max(1, n - 2)); return { w, h, T, still: 3, draw: (x, s) => { const i = Math.floor(s), a = V[i % 4], b = V[(i + 1) % 4]; grade(x, '#584c4a'); glow(x, a + (b - a) * ez(s - i)); } }; }
    if (mo.k === 'day') { const C = [[176, 142, 118], [74, 72, 92], [128, 134, 160], [255, 255, 255]], V = [.85, .3, .15, 0]; hold(0, 1000); [1, 2, 3].forEach(i => { go(i - 1, i, 90, Math.max(2, n - 1)); hold(i, i === 3 ? 1300 : 900); }); return { w, h, T, still: 0, draw: (x, s) => { const i = Math.min(3, Math.floor(s)), j = Math.min(3, i + 1), e = ez(s - i), c = C[i].map((v, m) => Math.round(v + (C[j][m] - v) * e)); grade(x, c.every(v => v === 255) ? '#ffffff' : `rgb(${c})`); glow(x, V[i] + (V[j] - V[i]) * e); } }; }
    if (mo.k === 'spots') { hold(0, 800); P.forEach((_, i) => { go(i, i + 1, 60, Math.max(1, n - 3)); hold(i + 1, 1000); }); go(P.length, P.length + 1, 60, Math.max(1, n - 3)); const [c0, x0] = cv(w, h); full(x0); return { w, h, T, still: 1, draw: (x, s) => { const N = P.length, i = Math.floor(s), e = ez(s - i), a = k => k < 1 || k > N ? 0 : k === i ? 1 - e : k === i + 1 ? e : 0, any = s <= 1 ? ez(s) : s >= N ? 1 - ez(s - N) : 1; x.drawImage(c0, 0, 0); x.fillStyle = `rgba(28,22,18,${.52 * any})`; x.fillRect(0, 0, w, h); P.forEach((p, m) => { const o = a(m + 1); if (o < .02) return; const [u, v] = X(p), r = R(p); x.save(); x.globalAlpha = o; x.beginPath(); x.arc(u, v, r, 0, TAU); x.clip(); x.drawImage(c0, 0, 0); x.restore(); x.save(); x.globalAlpha = o; x.strokeStyle = '#ffffff'; x.lineWidth = 7 * w / 1024; x.beginPath(); x.arc(u, v, r, 0, TAU); x.stroke(); x.restore(); }); } }; }
    if (mo.k === 'tour') { const V = [[.5, .5, 1], ...P.map(p => [p[0], p[1], Math.max(1.35, Math.min(2.4, .27 / (p[2] || .11)))])]; hold(0, 900); V.forEach((_, i) => { go(i, i + 1, 70, Math.max(2, n - 1)); if (i < V.length - 1) hold(i + 1, 900); }); return { w, h, T, still: 0, draw: (x, s) => { const i = Math.floor(s) % V.length, j = (i + 1) % V.length, e = ez(s - Math.floor(s)), v = V[i].map((a, m) => a + (V[j][m] - a) * e), b = box(g, w, h, ...v); x.imageSmoothingQuality = 'high'; x.drawImage(g, b.x, b.y, b.sw, b.sh, 0, 0, w, h); } }; }
    if (mo.k === 'flow') { const L = P.map(X), D = L.slice(1).map((p, i) => Math.hypot(p[0] - L[i][0], p[1] - L[i][1])), S = D.reduce((a, b) => a + b, 0), pos = v => { let u = cl(v) * S; for (let i = 0; i < D.length; i++) { if (u <= D[i]) return [0, 1].map(m => L[i][m] + (L[i + 1][m] - L[i][m]) * u / (D[i] || 1)); u -= D[i]; } return L[L.length - 1]; }, N = [22, 16, 12, 9][q], [c0, x0] = cv(w, h); full(x0); for (let i = 0; i <= N; i++) T.push({ s: i / N, ms: i === N ? 700 : 80 }); return { w, h, T, still: .5, draw: (x, s) => { x.drawImage(c0, 0, 0); const u = w / 1024; for (let i = 7; i >= 0; i--) { const v = s * 1.18 - i * .025; if (v < 0 || v > 1) continue; const [a, b] = pos(v), o = 1 - i / 8, r = (i ? 15 : 24) * u; const gr = x.createRadialGradient(a, b, 0, a, b, r * 2.2); gr.addColorStop(0, `rgba(255,176,72,${.95 * o})`); gr.addColorStop(1, 'rgba(255,176,72,0)'); x.fillStyle = gr; x.beginPath(); x.arc(a, b, r * 2.2, 0, TAU); x.fill(); } } }; }
    const g2 = G[1], B2 = box(g2, w, h), N = [20, 15, 11, 8][q]; hold(0, 1100); for (let i = 1; i < N; i++) T.push({ s: i / N, ms: 60 }); hold(1, 1400); return { w, h, T, still: .5, draw: (x, s) => { full(x); const u = Math.round(w * ez(s)); if (u > 0) { x.save(); x.beginPath(); x.rect(0, 0, u, h); x.clip(); x.drawImage(g2, B2.x, B2.y, B2.sw, B2.sh, 0, 0, w, h); x.restore(); } if (s > 0 && s < 1) { x.fillStyle = '#ffffff'; x.fillRect(u - 4, 0, 8, h); } } };
  }
  // 대표 장면 한 장 (화면·PSD·PDF·긴 이미지에 쓰임)
  async function poster(mo, find, w = 1000) { const m = await make(mo, find, w, mo.k === 'art' ? 3 : 0), [c, x] = cv(m.w, m.h); m.draw(x, m.still); return c; }
  // → { blob, w, h, n }  가로는 항상 w 그대로
  async function gif(mo, find, w, h, step) {
    for (let q = 0; q < 4; q++) { const m = await make(h ? { ...mo, r: h / w } : mo, find, w, q), [, x] = cv(m.w, m.h), H = h || m.h, F = []; for (const f of m.T) { m.draw(x, f.s); F.push({ data: x.getImageData(0, 0, w, H).data, ms: f.ms, th: f.ms >= 600 || mo.k === 'art' || mo.k === 'wipe' ? 4 : 14 }); } const b = await Giffy.encode(F, w, H, step); if (b.size <= LIMIT) return { blob: b, w, h: H, n: F.length }; }
    throw new Error('움직임을 10MB 아래로 줄이지 못했어요. 세로 비율을 낮추거나 다른 움직임을 골라 주세요');
  }
  // 화면에서 바로 움직임. 화면 밖으로 나가면 멈춤. 돌려주는 값: 캔버스
  async function live(mo, find, w) {
    const m = await make(mo, find, w, 1), [c, x] = cv(m.w, m.h), S = m.T.reduce((a, f) => a + f.ms, 0); let last = -1, seen = false; const still = matchMedia('(prefers-reduced-motion: reduce)').matches, show = i => { if (i !== last) { last = i; m.draw(x, m.T[i].s); } }; m.draw(x, m.still);
    if (!still) (function tick(now) { if (!c.isConnected) { if (seen) return; } else { seen = true; const r = c.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) { let u = now % S, i = 0; while (u > m.T[i].ms) u -= m.T[i++].ms; show(i); } } requestAnimationFrame(tick); })(performance.now()); return c;
  }
  return { KINDS, clean, make, poster, gif, live };
})();
