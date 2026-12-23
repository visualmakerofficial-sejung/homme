/* ============================================================
   nukki.js — 누끼 1장 → 컨셉 연출컷 (VISUAL MAKER STUDIO)
   · AI 연출: 신형 Gemini 이미지 모델(Nano Banana 3 등)로 제품째 연출
   · 라벨 보존: 배경만 생성 → 실제 누끼를 캔버스로 합성(로고·글자 100% 유지)
   · 결과마다 원본 비교 + 검수 체크 → 통과 컷만 ZIP
   ============================================================ */
(() => {
  const $ = s => document.querySelector(s);
  const el = id => document.getElementById(id);

  /* ---------------- 컨셉 정의 ----------------
     scene: AI 연출 프롬프트(제품 포함)
     plate: 라벨 보존용 배경 프롬프트(제품 없이)
     anchor: 합성 위치 (cx 가로중심, by 바닥선, h 제품높이 비율)  */
  const CONCEPTS = [
    { id: 'hero', ic: '⭐', t: '히어로 스튜디오', u: '대표 이미지 · 썸네일', wadiz: true, keep: true,
      d: '브랜드 컬러 배경 + 부드러운 그림자. 첫 화면용 대표컷',
      scene: 'A premium studio hero packshot. The product stands alone, centered slightly below the middle, on a seamless curved paper backdrop in a smooth gradient from {c2} to a slightly deeper tone of {c1}. One large softbox key light from the upper left, a gentle fill from the right, a subtle rim light separating the product from the background. 85mm lens, camera slightly above eye level (about 10 degrees). A soft, natural contact shadow grounds the product.',
      plate: 'An empty premium studio set: a seamless curved paper backdrop in a smooth gradient from {c2} to a slightly deeper tone of {c1}, with a clean flat floor. Large softbox light from the upper left, soft falloff, subtle vignette.',
      anchor: { cx: 0.5, by: 0.8, h: 0.56 } },
    { id: 'life', ic: '🏠', t: '라이프스타일', u: '사용 장면 섹션', wadiz: true, keep: true,
      d: '실제로 쓰는 공간에 자연스럽게 놓인 컷',
      scene: 'A realistic lifestyle photograph in the exact place where the target customer ({target}) would actually use this {type}. The product sits naturally on a real surface in the foreground, in sharp focus, while the lived-in but tidy environment falls into a soft, shallow depth of field behind it. Soft natural daylight from a nearby window. 50mm lens at eye level. Only a few context props that make sense for how the product is used.',
      plate: 'A realistic, tidy lifestyle interior where a {type} would be used by {target}. A clear flat surface (table or counter) in the foreground, the room softly out of focus behind it. Soft natural daylight from a window on the left. 50mm lens at eye level.',
      anchor: { cx: 0.5, by: 0.78, h: 0.5 } },
    { id: 'mood', ic: '🌤️', t: '감성 무드', u: '스토리 도입부', wadiz: true, keep: true,
      d: '창가 햇살, 잎 그림자. 브랜드 이야기 시작용',
      scene: 'An emotional, editorial still life. Warm morning sunlight comes through a window and casts soft leaf-shaped shadows across a natural linen surface and the product. Calm, airy atmosphere with plenty of breathing room. 70mm lens, slightly low angle, gentle depth of field.',
      plate: 'An empty editorial still-life set: a natural linen-covered surface by a window, warm morning sunlight casting soft leaf-shaped shadows across the surface and the wall behind. Calm and airy. 70mm lens, slightly low angle.',
      anchor: { cx: 0.5, by: 0.8, h: 0.52 } },
    { id: 'macro', ic: '🔍', t: '소재 클로즈업', u: '특장점 · 디테일', wadiz: true, keep: false,
      d: '질감·마감이 보이는 매크로. 장점 설명 섹션용',
      scene: 'A macro close-up that fills most of the frame with the most important material and finish of the product (the part that proves "{benefit}"). 100mm macro lens, raking side light that reveals the real texture, surface finish and craftsmanship. The product must stay recognizable and true to the reference; shallow depth of field with the key detail tack sharp.',
      plate: '', anchor: null },
    { id: 'pedestal', ic: '🏛️', t: '프리미엄 오브제', u: '브랜드 가치 · 가격 설득', wadiz: true, keep: true,
      d: '석재 받침·기하 구조물. 고급스러움 강조',
      scene: 'A luxury art-directed still life: the product is displayed on a travertine stone plinth, surrounded by a few simple sculptural geometric forms (cylinder, arch) in muted tones harmonized with {c1}. Directional light from the upper left creates long, graphic shadows. Museum-like calm, 85mm lens, eye level.',
      plate: 'An empty luxury art-directed set: a travertine stone plinth with a flat top in the center, a few simple sculptural geometric forms (cylinder, arch) around it in muted tones harmonized with {c1}. Directional light from the upper left with long graphic shadows. 85mm lens, eye level.',
      anchor: { cx: 0.5, by: 0.66, h: 0.44 } },
    { id: 'season', ic: '🎄', t: '시즌 컨셉', u: '오픈 이벤트 · 앵콜', wadiz: true, keep: true, season: true,
      d: '오픈 시기에 맞춘 계절 연출',
      scene: 'A seasonal campaign photograph for {season}. The product is the clear hero, placed on a surface with a few tasteful seasonal elements around it ({seasonProps}), never covering the product. Cohesive palette that blends the season with the brand color {c1}. Soft, flattering light, 70mm lens.',
      plate: 'An empty seasonal campaign set for {season}: a clean surface in the center with a few tasteful seasonal elements around the edges ({seasonProps}). Cohesive palette with the brand color {c1}. Soft light from the upper left, 70mm lens.',
      anchor: { cx: 0.5, by: 0.78, h: 0.5 } },
    { id: 'flatlay', ic: '📐', t: '플랫레이', u: '구성품 · 패키지', wadiz: true, keep: true, top: true,
      d: '위에서 내려다본 정돈된 배치',
      scene: 'A clean top-down flat lay shot from directly above (90 degrees). The product lies in the center on a {c2} colored surface, with a few related items arranged in an orderly grid around it, generous spacing, soft even daylight and very soft shadows.',
      plate: 'An empty top-down flat lay surface seen from directly above (90 degrees): a {c2} colored surface with a few related small items arranged neatly around the edges, leaving a large clear empty area in the center. Soft even daylight, very soft shadows.',
      anchor: { cx: 0.5, cy: 0.52, h: 0.5 } },
    { id: 'hand', ic: '✋', t: '손에 든 컷', u: '크기감 · 사용감', wadiz: true, keep: false,
      d: '손만 보이게. 실제 크기가 바로 느껴지는 컷',
      scene: 'A natural photograph of one human hand holding the product the way it is really used, showing its true scale ({size}). Only the hand and wrist are visible, no face. Natural skin texture, short clean nails, five correctly formed fingers. Softly blurred real background, daylight, 50mm lens.',
      plate: '', anchor: null },
    { id: 'nature', ic: '🌿', t: '자연 소재', u: '원료 · 친환경 강조', wadiz: false, keep: true,
      d: '물결·돌·식물과 함께. 원료·성분 이야기용',
      scene: 'A fresh nature-inspired product photograph: the product rests on a smooth natural stone surrounded by real elements that match its story (water ripples, fresh leaves or raw ingredients), with clean daylight and a crisp, refreshing feel. 85mm lens, slightly above eye level.',
      plate: 'An empty nature-inspired set: a smooth flat natural stone in the center surrounded by water ripples and fresh leaves at the edges, clean daylight, crisp refreshing feel. 85mm lens, slightly above eye level.',
      anchor: { cx: 0.5, by: 0.72, h: 0.46 } },
    { id: 'pop', ic: '🎨', t: '컬러 팝', u: 'SNS 광고 소재', wadiz: false, keep: true,
      d: '강한 단색 배경 + 그래픽 그림자. 광고 썸네일용',
      scene: 'A bold, graphic advertising photograph: the product on a solid, saturated background color that complements {c1}, hard direct light creating a crisp graphic shadow, clean geometric composition, high contrast and modern energy. 85mm lens, eye level.',
      plate: 'An empty bold advertising set: a solid saturated background color that complements {c1} with a flat floor of the same color, hard direct light from the upper left. Clean and modern.',
      anchor: { cx: 0.5, by: 0.8, h: 0.55 } },
  ];
  const SEASONS = {
    '연말·겨울': { en: 'the year-end holidays and winter', props: 'soft wool texture, a few pine sprigs, warm fairy-light bokeh, subtle ribbon' },
    '봄': { en: 'spring', props: 'fresh blossoms, soft pastel light, light fabric' },
    '여름': { en: 'summer', props: 'bright sunlight, clear water reflections, cool ice or citrus accents' },
    '가을': { en: 'autumn', props: 'warm maple leaves, knit texture, golden-hour light' },
    '설·추석 선물': { en: 'a Korean holiday gift season (Seollal / Chuseok)', props: 'elegant gift wrapping cloth (bojagi), a few traditional patterns, warm wood' },
  };
  const MOOD_EN = {
    '미니멀 프리미엄': 'minimal and premium, calm, refined',
    '따뜻한 내추럴': 'warm and natural, cozy, honest materials',
    '모던 시크': 'modern and chic, sleek, confident',
    '밝고 경쾌한': 'bright and cheerful, fresh, energetic',
    '럭셔리 하이엔드': 'luxurious high-end, elegant, rich',
    '테크·미래적': 'high-tech and futuristic, precise, clean',
    '귀엽고 친근한': 'cute and friendly, playful, soft',
  };
  const WADIZ_SET = CONCEPTS.filter(c => c.wadiz).map(c => c.id);

  /* ---------------- 상태 ---------------- */
  const S = {
    cutouts: [],            // { id, src(dataURL 원본 다듬음), ref(API용 축소본), w, h, transparent }
    concepts: new Set(WADIZ_SET),
    season: '연말·겨울',
    mode: 'ai', aspect: '4:5', size: '2K', variants: 1,
    jobs: [],               // { id, concept, title, use, variant, prompt, mode, size, status, result, err, demo, qa:{shape,logo,color} }
  };
  let jobSeq = 0;

  /* ---------------- 유틸 ---------------- */
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const safeName = s => (s || '').replace(/[\\/:*?"<>|\s]+/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '').slice(0, 40);
  function loadImg(src) { return new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; }); }
  function fileToDataURL(f) { return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(f); }); }
  function toast(msg) {
    let t = el('nkToast');
    if (!t) { t = document.createElement('div'); t.id = 'nkToast'; t.style.cssText = 'position:fixed;left:50%;bottom:28px;transform:translateX(-50%);background:#221c19;color:#fff;font-size:13px;padding:10px 16px;border-radius:10px;z-index:999;opacity:0;transition:.2s;max-width:90vw'; document.body.appendChild(t); }
    t.textContent = msg; t.style.opacity = '1'; clearTimeout(t._h); t._h = setTimeout(() => { t.style.opacity = '0'; }, 2600);
  }
  function v(id) { const e = el(id); return e ? e.value.trim() : ''; }

  // 투명 여백을 잘라내고, 투명 배경인지 판정
  async function prepCutout(dataURL) {
    const img = await loadImg(dataURL);
    const MAX = 3000;
    const sc = Math.min(1, MAX / Math.max(img.width, img.height));
    const W = Math.round(img.width * sc), H = Math.round(img.height * sc);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d'); ctx.drawImage(img, 0, 0, W, H);
    const d = ctx.getImageData(0, 0, W, H).data;
    let minX = W, minY = H, maxX = -1, maxY = -1, clear = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const a = d[(y * W + x) * 4 + 3];
      if (a < 250) clear++;
      if (a > 12) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
    }
    const transparent = clear / (W * H) > 0.02;
    let src = dataURL, w = img.width, h = img.height;
    if (transparent && maxX > minX && maxY > minY) {
      const pad = Math.round(Math.max(maxX - minX, maxY - minY) * 0.02);
      const x0 = Math.max(0, minX - pad), y0 = Math.max(0, minY - pad);
      const x1 = Math.min(W, maxX + pad + 1), y1 = Math.min(H, maxY + pad + 1);
      const c2 = document.createElement('canvas'); c2.width = x1 - x0; c2.height = y1 - y0;
      c2.getContext('2d').drawImage(cv, x0, y0, c2.width, c2.height, 0, 0, c2.width, c2.height);
      src = c2.toDataURL('image/png'); w = c2.width; h = c2.height;
    }
    return { src, w, h, transparent, ref: await shrink(src, 2048) };
  }
  async function shrink(dataURL, max) {
    const img = await loadImg(dataURL);
    const sc = Math.min(1, max / Math.max(img.width, img.height));
    if (sc === 1) return dataURL;
    const cv = document.createElement('canvas'); cv.width = Math.round(img.width * sc); cv.height = Math.round(img.height * sc);
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
    return cv.toDataURL('image/png');
  }
  // 흰 배경 간이 제거 (키 없을 때 · 가장자리에서 연결된 밝은 픽셀만)
  async function removeWhiteBg(dataURL) {
    const img = await loadImg(dataURL);
    const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
    const ctx = cv.getContext('2d'); ctx.drawImage(img, 0, 0);
    const id = ctx.getImageData(0, 0, cv.width, cv.height), d = id.data, W = cv.width, H = cv.height;
    const seen = new Uint8Array(W * H), st = [];
    const bright = i => d[i * 4] > 232 && d[i * 4 + 1] > 232 && d[i * 4 + 2] > 232;
    for (let x = 0; x < W; x++) { st.push(x, (H - 1) * W + x); }
    for (let y = 0; y < H; y++) { st.push(y * W, y * W + W - 1); }
    while (st.length) {
      const i = st.pop(); if (seen[i] || !bright(i)) continue; seen[i] = 1; d[i * 4 + 3] = 0;
      const x = i % W, y = (i / W) | 0;
      if (x > 0) st.push(i - 1); if (x < W - 1) st.push(i + 1); if (y > 0) st.push(i - W); if (y < H - 1) st.push(i + W);
    }
    ctx.putImageData(id, 0, 0);
    return cv.toDataURL('image/png');
  }
  // 누끼에서 대표색 2개 추출
  async function pickColors(dataURL) {
    const img = await loadImg(dataURL);
    const cv = document.createElement('canvas'); const s = 64; cv.width = s; cv.height = s;
    const ctx = cv.getContext('2d'); ctx.drawImage(img, 0, 0, s, s);
    const d = ctx.getImageData(0, 0, s, s).data, bins = {};
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 200) continue;
      const k = `${d[i] >> 5},${d[i + 1] >> 5},${d[i + 2] >> 5}`;
      (bins[k] = bins[k] || { n: 0, r: 0, g: 0, b: 0 }); bins[k].n++; bins[k].r += d[i]; bins[k].g += d[i + 1]; bins[k].b += d[i + 2];
    }
    const top = Object.values(bins).sort((a, b) => b.n - a.n).map(b => [b.r / b.n, b.g / b.n, b.b / b.n]);
    const hex = c => '#' + c.map(x => Math.round(x).toString(16).padStart(2, '0')).join('');
    const c1 = top[0] || [232, 85, 58];
    const c2 = top.find(c => Math.abs(c[0] - c1[0]) + Math.abs(c[1] - c1[1]) + Math.abs(c[2] - c1[2]) > 90) || c1.map(x => x + (255 - x) * 0.7);
    return [hex(c1), hex(c2)];
  }

  /* ---------------- 프롬프트 ---------------- */
  function brief() {
    const sz = SEASONS[S.season] || SEASONS['연말·겨울'];
    return {
      name: v('bName'), type: v('bType') || 'product', benefit: v('bBenefit'), target: v('bTarget') || 'the target customer',
      size: v('bSize'), mood: MOOD_EN[v('bMood')] || 'minimal and premium', c1: el('bColor1').value, c2: el('bColor2').value,
      avoid: v('bAvoid'), season: sz.en, seasonProps: sz.props,
    };
  }
  function fill(tpl, b) {
    return tpl.replace(/\{(\w+)\}/g, (_, k) => (b[k] || (k === 'size' ? 'its real size' : k === 'benefit' ? 'its key quality' : '')));
  }
  const AVOID = 'no other products, no duplicate copies of the product, no invented logos or brand names, no changed or misspelled label text, no added text, captions or watermarks, nothing floating in the air, no distorted proportions or melted edges, no extra fingers, no cluttered props, no fake glow or lens flare';

  function aiPrompt(c, b, extra) {
    const n = S.cutouts.length;
    const lines = [
      `ROLE & INTENT: You are a senior commercial product photographer and art director. Create one photorealistic image for a Korean crowdfunding (Wadiz) product detail page. This image is the "${c.t}" shot, used for: ${c.u}. The single message it must deliver: ${b.benefit || 'the product looks desirable, trustworthy and premium'}. Target customer: ${b.target}.`,
      `PRODUCT: ${b.name ? `"${b.name}", ` : ''}a ${b.type}${b.size ? `, real size ${b.size}` : ''}. The ${n > 1 ? `${n} reference images all show the SAME single product from different angles` : 'reference image shows the product'}.`,
      `IDENTITY LOCK (most important): Reproduce the product from the reference exactly — same shape, proportions, colors, materials, finish, logo, label layout and every letter of printed text. Do not redesign, simplify, recolor or re-letter anything. Show exactly one product unless the concept says otherwise. Keep its true real-world scale against any surrounding object.`,
      `SCENE: ${fill(c.scene, b)}${extra ? ` Additional direction: ${extra}.` : ''}`,
      `MOOD & COLOR: ${b.mood}. Use the brand colors ${b.c1} and ${b.c2} only as quiet accents in the set; the product stays the hero.`,
      `COMPOSITION: one clear focal point (the product), clean visual hierarchy, intentional spacing and negative space, art-directed and balanced — like a premium brand campaign, not a template.${el('copySpace').checked && !c.top ? ' Keep the top quarter of the frame calm and uncluttered so a headline can be placed there later (do not write any text).' : ''}`,
      `REALISM: physically correct contact shadow where the product touches the surface, believable reflections on glossy parts, natural light falloff, the product in tack-sharp focus.`,
      `AVOID: ${AVOID}${b.avoid ? `, ${b.avoid}` : ''}.`,
      `OUTPUT: a photorealistic commercial photograph, aspect ratio ${S.aspect}, no text anywhere.`,
    ];
    return lines.join('\n');
  }
  function platePrompt(c, b) {
    const a = c.anchor;
    const where = c.top
      ? 'Leave a large, completely empty and flat area in the center of the frame'
      : `Leave the spot at the horizontal center, with its bottom edge about ${Math.round(a.by * 100)}% down from the top, completely empty: a clear flat surface where a product about ${Math.round(a.h * 100)}% of the frame height will be placed later in post-production`;
    return [
      `Create ONLY the empty background scene for a commercial product photograph (a "background plate") for a Korean Wadiz product detail page. A real ${b.type} will be composited into it later, so the scene must contain no product at all.`,
      `SCENE: ${fill(c.plate, b)}`,
      `${where}. Match the camera to a straight-on, front-facing packshot${c.top ? ' (top-down)' : ' (slightly above eye level)'} so the composited product looks natural. Keep the main light coming from the upper left.`,
      `MOOD & COLOR: ${b.mood}. Brand colors ${b.c1} and ${b.c2} as quiet accents.${el('copySpace').checked && !c.top ? ' Keep the top quarter calm and empty for a headline.' : ''}`,
      `AVOID: any product, bottle, box, packaging, device or object in the empty area, any text, logos or watermarks, clutter.`,
      `OUTPUT: photorealistic, aspect ratio ${S.aspect}.`,
    ].join('\n');
  }
  function customConcept() {
    const t = v('customConcept'); if (!t) return null;
    return { id: 'custom', ic: '✏️', t: '직접 컨셉', u: '직접 입력', keep: true,
      scene: `${t}. The product is the clear hero of the scene, naturally placed and grounded.`,
      plate: `${t}. A clear flat empty surface for a product in the center.`,
      anchor: { cx: 0.5, by: 0.78, h: 0.5 } };
  }

  /* ---------------- 합성 (라벨 보존 · 데모) ---------------- */
  const RATIO_PX = { '4:5': [1600, 2000], '1:1': [2000, 2000], '3:4': [1500, 2000], '9:16': [1125, 2000], '16:9': [2000, 1125] };
  async function composite(plateURL, c) {
    const plate = await loadImg(plateURL);
    const prod = await loadImg(S.cutouts[0].src);
    const W = plate.width, H = plate.height;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    ctx.drawImage(plate, 0, 0, W, H);
    const a = c.anchor || { cx: 0.5, by: 0.78, h: 0.5 };
    let ph = H * a.h, pw = ph * prod.width / prod.height;
    const maxW = W * (c.top ? 0.62 : 0.6);
    if (pw > maxW) { pw = maxW; ph = pw * prod.height / prod.width; }
    const x = W * a.cx - pw / 2;
    const y = c.top ? H * a.cy - ph / 2 : H * a.by - ph;
    if (c.top) {
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.28)'; ctx.shadowBlur = W * 0.03; ctx.shadowOffsetX = W * 0.006; ctx.shadowOffsetY = W * 0.01;
      ctx.drawImage(prod, x, y, pw, ph); ctx.restore();
    } else {
      // 접지 그림자 (바닥 타원) + 빛 반대편으로 번지는 그림자
      const gy = y + ph;
      const g = ctx.createRadialGradient(W * a.cx, gy, 1, W * a.cx, gy, pw * 0.6);
      g.addColorStop(0, 'rgba(0,0,0,0.42)'); g.addColorStop(0.45, 'rgba(0,0,0,0.16)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.save(); ctx.translate(W * a.cx, gy); ctx.scale(1, 0.12); ctx.translate(-W * a.cx, -gy);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(W * a.cx + pw * 0.06, gy, pw * 0.6, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.22)'; ctx.shadowBlur = W * 0.025; ctx.shadowOffsetX = W * 0.012; ctx.shadowOffsetY = W * 0.004;
      ctx.drawImage(prod, x, y, pw, ph); ctx.restore();
    }
    return cv.toDataURL('image/png');
  }
  // 데모용 배경 (키 없을 때) — 팔레트 그라데이션
  function demoPlate(c, b) {
    const [W, H] = RATIO_PX[S.aspect] || RATIO_PX['4:5'];
    const s = 0.5; const w = Math.round(W * s), h = Math.round(H * s);
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, h);
    const top = c.id === 'pop' ? b.c1 : b.c2, bot = c.id === 'pop' ? b.c1 : shade(b.c1, 0.55);
    g.addColorStop(0, top); g.addColorStop(1, bot);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    if (!c.top) { const fy = h * ((c.anchor && c.anchor.by) || 0.8); ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(0, fy, w, h - fy); }
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.font = `700 ${Math.round(w * 0.04)}px "Noto Sans KR", sans-serif`; ctx.textAlign = 'center';
    ctx.fillText(`DEMO · ${c.t}`, w / 2, h * 0.08);
    return cv.toDataURL('image/png');
  }
  function shade(hex, k) {
    const n = parseInt(hex.slice(1), 16); const r = n >> 16, g = (n >> 8) & 255, bl = n & 255;
    const m = x => Math.round(x + (255 - x) * k);
    return `rgb(${m(r)},${m(g)},${m(bl)})`;
  }

  /* ---------------- 생성 ---------------- */
  function selectedConcepts() {
    const list = CONCEPTS.filter(c => S.concepts.has(c.id));
    const cu = customConcept(); if (cu) list.push(cu);
    return list;
  }
  function makeJob(c, variant, mode, size) {
    return { id: ++jobSeq, c, variant, mode, size, status: 'wait', result: '', err: '', demo: false, prompt: '', qa: { shape: false, logo: false, color: false } };
  }
  async function runJob(job) {
    const b = brief();
    job.status = 'run'; job.err = ''; renderCard(job);
    const opts = { aspect: S.aspect, size: job.size, model: el('modelSel').value };
    try {
      const keepMode = job.mode === 'keep' && job.c.keep;
      if (keepMode) {
        job.prompt = platePrompt(job.c, b);
        let plate = await StudioAPI.geminiImage(job.prompt, [], opts);
        if (!plate) { plate = demoPlate(job.c, b); job.demo = true; }
        job.result = await composite(plate, job.c);
      } else {
        job.prompt = aiPrompt(job.c, b, job.extra);
        const refs = S.cutouts.map(x => x.ref);
        let img = await StudioAPI.geminiImage(job.prompt, refs, opts);
        if (!img) { img = await composite(demoPlate(job.c, b), job.c.anchor ? job.c : { ...job.c, anchor: { cx: 0.5, by: 0.78, h: 0.5 } }); job.demo = true; }
        job.result = img;
      }
      job.status = 'done';
    } catch (e) {
      job.status = 'err'; job.err = e.message || String(e);
    }
    renderCard(job); updateResCount();
  }
  async function runQueue(jobs) {
    const q = jobs.slice(); const N = 2;
    await Promise.all(Array.from({ length: N }, async () => { while (q.length) await runJob(q.shift()); }));
  }
  async function generate() {
    if (!S.cutouts.length) { toast('누끼 이미지를 먼저 올려주세요'); return; }
    const list = selectedConcepts();
    if (!list.length) { toast('컨셉을 하나 이상 골라주세요'); return; }
    const jobs = [];
    list.forEach(c => {
      const mode = (S.mode === 'keep' && !c.keep) ? 'ai' : S.mode;
      for (let i = 1; i <= S.variants; i++) jobs.push(makeJob(c, i, mode, S.size));
    });
    S.jobs.unshift(...jobs);
    el('results').hidden = false;
    renderGallery();
    el('btnGen').disabled = true;
    el('results').scrollIntoView({ behavior: 'smooth', block: 'start' });
    await runQueue(jobs);
    el('btnGen').disabled = false;
    const bad = jobs.filter(j => j.status === 'err').length;
    toast(bad ? `${jobs.length - bad}장 완료 · ${bad}장 실패 (카드에서 다시 시도)` : `${jobs.length}장 완료 — 원본과 비교해 검수해 주세요`);
  }

  /* ---------------- 결과 렌더 ---------------- */
  function renderGallery() {
    const g = el('gallery'); g.innerHTML = '';
    visibleJobs().forEach(j => { const d = document.createElement('div'); d.id = `job${j.id}`; g.appendChild(d); renderCard(j); });
    updateResCount();
  }
  function visibleJobs() { return el('onlyPassed').checked ? S.jobs.filter(passed) : S.jobs; }
  const passed = j => j.status === 'done' && j.qa.shape && j.qa.logo && j.qa.color;
  function updateResCount() {
    const done = S.jobs.filter(j => j.status === 'done').length;
    el('resCount').textContent = `· ${done}장 완료 · 검수 통과 ${S.jobs.filter(passed).length}장`;
  }
  function renderCard(j) {
    const box = el(`job${j.id}`); if (!box) return;
    box.className = 'nk-card' + (passed(j) ? ' passed' : '');
    const modeTag = j.mode === 'keep' && j.c.keep ? '🔒 라벨 보존' : '🎨 AI 연출';
    let img;
    if (j.status === 'done') img = `<img src="${j.result}" alt="${j.c.t}">`;
    else if (j.status === 'err') img = `<div class="nk-ph" style="aspect-ratio:${S.aspect.replace(':', '/')}">⚠️ 실패</div>`;
    else img = `<div class="nk-ph" style="aspect-ratio:${S.aspect.replace(':', '/')}"><div class="nk-spin"></div>${j.status === 'run' ? '만드는 중…' : '대기 중'}</div>`;
    box.innerHTML = `
      <div class="nk-card-img" data-act="view">${img}
        <span class="nk-card-badge${j.demo ? ' demo' : ''}">${j.demo ? 'DEMO' : modeTag} · ${j.size}</span></div>
      <div class="nk-card-body">
        <div><div class="nk-card-t">${j.c.ic} ${j.c.t}${S.variants > 1 || j.variant > 1 ? ` #${j.variant}` : ''}</div><div class="nk-card-u">${j.c.u}</div></div>
        ${j.status === 'err' ? `<div class="nk-card-err">${escapeHtml(j.err)}</div>` : ''}
        ${j.status === 'done' ? `<div class="nk-qa">
          <label><input type="checkbox" data-qa="shape" ${j.qa.shape ? 'checked' : ''}>모양</label>
          <label><input type="checkbox" data-qa="logo" ${j.qa.logo ? 'checked' : ''}>로고·글자</label>
          <label><input type="checkbox" data-qa="color" ${j.qa.color ? 'checked' : ''}>색</label></div>` : ''}
        <div class="nk-card-acts">
          ${j.status === 'done' ? `<button class="nk-btn pri" data-act="dl">⬇ 저장</button>` : ''}
          ${j.status !== 'run' && j.status !== 'wait' ? `<button class="nk-btn" data-act="redo">↻ 다시</button>` : ''}
          ${j.status === 'done' && !(j.mode === 'keep') && j.c.keep ? `<button class="nk-btn" data-act="keep">🔒 보존으로</button>` : ''}
          ${j.status === 'done' && j.size !== '4K' ? `<button class="nk-btn" data-act="4k">4K로</button>` : ''}
          ${j.prompt ? `<button class="nk-btn" data-act="copy">📋 프롬프트</button>` : ''}
        </div>
      </div>`;
    box.querySelectorAll('[data-qa]').forEach(cb => cb.onchange = () => { j.qa[cb.dataset.qa] = cb.checked; box.classList.toggle('passed', passed(j)); updateResCount(); });
    box.querySelectorAll('[data-act]').forEach(btn => btn.onclick = () => cardAction(j, btn.dataset.act));
  }
  function escapeHtml(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
  function fileName(j, ext = 'png') {
    return `${today()}_${safeName(v('bName') || '제품')}_${safeName(j.c.t)}${j.variant > 1 ? '_' + j.variant : ''}_${j.size}.${ext}`;
  }
  async function cardAction(j, act) {
    if (act === 'view' && j.status === 'done') {
      el('viewTitle').textContent = `${j.c.t} — 원본 비교`;
      el('cmpOrig').src = S.cutouts[0].src; el('cmpRes').src = j.result;
      el('viewModal').classList.add('open'); return;
    }
    if (act === 'dl') { const a = document.createElement('a'); a.href = j.result; a.download = fileName(j); a.click(); return; }
    if (act === 'copy') { await navigator.clipboard.writeText(j.prompt).catch(() => {}); toast('프롬프트를 복사했어요'); return; }
    if (act === 'redo') { j.qa = { shape: false, logo: false, color: false }; j.demo = false; return runJob(j); }
    if (act === 'keep' || act === '4k') {
      const nj = makeJob(j.c, j.variant, act === 'keep' ? 'keep' : j.mode, act === '4k' ? '4K' : j.size);
      S.jobs.splice(S.jobs.indexOf(j), 0, nj); renderGallery(); return runJob(nj);
    }
  }

  /* ---------------- ZIP (무압축 · 외부 라이브러리 없음) ---------------- */
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u8) { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function dataURLBytes(d) { const b = atob(d.split(',')[1]); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function makeZip(files) {
    const enc = new TextEncoder(); const parts = []; const central = []; let off = 0;
    files.forEach(f => {
      const name = enc.encode(f.name), data = f.data, crc = crc32(data);
      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true);
      lh.setUint32(14, crc, true); lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true); lh.setUint16(26, name.length, true);
      parts.push(new Uint8Array(lh.buffer), name, data);
      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true);
      ch.setUint32(16, crc, true); ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true); ch.setUint16(28, name.length, true); ch.setUint32(42, off, true);
      central.push(new Uint8Array(ch.buffer), name);
      off += 30 + name.length + data.length;
    });
    const csize = central.reduce((s, p) => s + p.length, 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, csize, true); end.setUint32(16, off, true);
    return new Blob([...parts, ...central, new Uint8Array(end.buffer)], { type: 'application/zip' });
  }
  function projectJson(jobs) {
    return {
      tool: 'VISUAL MAKER STUDIO · 누끼 연출', created: new Date().toISOString(),
      brief: { 제품명: v('bName'), 종류: v('bType'), 장점: v('bBenefit'), 타깃: v('bTarget'), 크기: v('bSize'), 무드: v('bMood'), 컬러: [el('bColor1').value, el('bColor2').value], 피할것: v('bAvoid') },
      settings: { 비율: S.aspect, 모델: el('modelSel').value, 시즌: S.season },
      cuts: jobs.map(j => ({ file: fileName(j), 컨셉: j.c.t, 용도: j.c.u, 방식: j.mode === 'keep' && j.c.keep ? '라벨 보존(누끼 합성)' : 'AI 연출', 해상도: j.size, 검수통과: passed(j), 데모: j.demo, prompt: j.prompt })),
    };
  }
  function exportZip() {
    const jobs = (el('onlyPassed').checked ? S.jobs.filter(passed) : S.jobs.filter(j => j.status === 'done'));
    if (!jobs.length) { toast(el('onlyPassed').checked ? '검수 통과한 컷이 없어요' : '완료된 컷이 없어요'); return; }
    const files = jobs.map(j => ({ name: fileName(j), data: dataURLBytes(j.result) }));
    files.push({ name: `${today()}_${safeName(v('bName') || '제품')}_프롬프트_설정.json`, data: new TextEncoder().encode(JSON.stringify(projectJson(jobs), null, 2)) });
    files.push({ name: `원본누끼_${safeName(v('bName') || '제품')}.png`, data: dataURLBytes(S.cutouts[0].src) });
    const a = document.createElement('a'); a.href = URL.createObjectURL(makeZip(files));
    a.download = `${today()}_${safeName(v('bName') || '제품')}_연출컷.zip`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  function exportJson() {
    const jobs = S.jobs.filter(j => j.prompt);
    const blob = new Blob([JSON.stringify(projectJson(jobs), null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = `${today()}_${safeName(v('bName') || '제품')}_프롬프트_설정.json`; a.click();
  }

  /* ---------------- 입력 UI ---------------- */
  async function addFiles(files) {
    const imgs = [...files].filter(f => /^image\//.test(f.type)).slice(0, 4 - S.cutouts.length);
    if (!imgs.length) { if (S.cutouts.length >= 4) toast('누끼는 최대 4장까지예요'); return; }
    for (const f of imgs) {
      if (f.size > 15 * 1024 * 1024) { toast(`${f.name}: 15MB를 넘어요`); continue; }
      const c = await prepCutout(await fileToDataURL(f));
      S.cutouts.push({ id: Date.now() + Math.random(), ...c });
    }
    renderCutouts();
    if (S.cutouts.length === 1) { const [a, b] = await pickColors(S.cutouts[0].src); el('bColor1').value = a; el('bColor2').value = b; }
    updateGenInfo();
  }
  function renderCutouts() {
    const box = el('cutouts'); box.innerHTML = '';
    S.cutouts.forEach((c, i) => {
      const d = document.createElement('div'); d.className = 'nk-cut' + (i === 0 ? ' main' : '');
      d.innerHTML = `<div class="nk-cut-img nk-checker"><img src="${c.src}"></div>
        ${i === 0 ? '<span class="nk-cut-tag">대표</span>' : ''}<button class="nk-cut-x" title="삭제">×</button>
        <div class="nk-cut-meta"><b>${c.w}×${c.h}px</b><br>${c.transparent ? '<span class="ok">투명 배경 ✓</span>' : '<span class="warn">배경 있음</span>'}${Math.max(c.w, c.h) < 1200 ? '<br><span class="warn">해상도 낮음</span>' : ''}</div>
        ${!c.transparent ? '<button class="nk-cut-fix">배경 지우기</button>' : ''}`;
      d.querySelector('.nk-cut-x').onclick = () => { S.cutouts.splice(i, 1); renderCutouts(); updateGenInfo(); };
      const fix = d.querySelector('.nk-cut-fix');
      if (fix) fix.onclick = () => fixBackground(i, fix);
      box.appendChild(d);
    });
  }
  async function fixBackground(i, btn) {
    btn.disabled = true; btn.textContent = '지우는 중…';
    try {
      const c = S.cutouts[i];
      let out = null;
      if (StudioAPI.hasGemini()) {
        const ratio = c.w / c.h; const ar = ratio > 1.4 ? '16:9' : ratio > 1.1 ? '4:3' : ratio > 0.9 ? '1:1' : ratio > 0.7 ? '3:4' : '9:16';
        out = await StudioAPI.geminiImage('Remove the background completely. Output only this exact product, unchanged in every detail (shape, colors, logo, every letter of the label), on a fully transparent background. No shadow, no new elements.', [c.ref], { aspect: ar, size: '2K', model: el('modelSel').value, background: 'transparent' });
      }
      if (!out) out = await removeWhiteBg(c.src);
      S.cutouts[i] = { id: c.id, ...(await prepCutout(out)) };
      toast(S.cutouts[i].transparent ? '배경을 지웠어요. 가장자리를 확인해 주세요' : '배경을 다 지우지 못했어요. 누끼 PNG를 따로 준비해 주세요');
    } catch (e) { toast('배경 지우기 실패: ' + (e.message || e)); }
    renderCutouts();
  }
  function renderConcepts() {
    const g = el('conceptGrid'); g.innerHTML = '';
    CONCEPTS.forEach(c => {
      const b = document.createElement('div');
      const dis = S.mode === 'keep' && !c.keep;
      b.className = 'nk-cc' + (S.concepts.has(c.id) ? ' on' : '') + (dis ? ' disabled' : '');
      b.innerHTML = `<div class="nk-cc-ck">✓</div><div class="nk-cc-ic">${c.ic}</div><div class="nk-cc-t">${c.t}</div><div class="nk-cc-u">${c.u}</div>
        <div class="nk-cc-d">${c.d}${dis ? ' · <b>라벨 보존에선 AI 연출로 만들어요</b>' : ''}</div>
        ${c.season ? `<select>${Object.keys(SEASONS).map(k => `<option ${k === S.season ? 'selected' : ''}>${k}</option>`).join('')}</select>` : ''}`;
      b.onclick = e => { if (e.target.tagName === 'SELECT' || e.target.tagName === 'OPTION') return; S.concepts.has(c.id) ? S.concepts.delete(c.id) : S.concepts.add(c.id); renderConcepts(); updateGenInfo(); };
      const sel = b.querySelector('select'); if (sel) sel.onchange = () => { S.season = sel.value; };
      g.appendChild(b);
    });
    el('conceptCount').textContent = `${S.concepts.size}개 선택`;
  }
  function updateGenInfo() {
    const n = selectedConcepts().length * S.variants;
    const live = StudioAPI.hasGemini();
    el('genInfo').innerHTML = !S.cutouts.length ? '누끼 이미지를 올리면 시작할 수 있어요'
      : `<b>${n}장</b> 생성 · ${S.size} · ${S.aspect} · ${S.mode === 'keep' ? '라벨 보존' : 'AI 연출'}${live ? '' : ' · <b>데모 모드</b>(API 키를 넣으면 실제 생성)'}`;
    el('modeNote').innerHTML = S.mode === 'keep'
      ? '배경만 AI로 만들고 <b>실제 누끼를 그대로 합성</b>해요. 로고·글자가 절대 안 바뀌어요. 손에 든 컷·클로즈업은 AI 연출로 만들어요.'
      : 'AI가 제품까지 다시 그려서 빛·그림자가 가장 자연스러워요. 라벨이 바뀌면 그 컷만 <b>🔒 보존으로</b> 다시 뽑으세요.';
  }
  function bindSeg(id, attr, fn) {
    el(id).querySelectorAll('.seg-btn').forEach(b => b.onclick = () => {
      el(id).querySelectorAll('.seg-btn').forEach(x => x.classList.toggle('on', x === b)); fn(b.dataset[attr]); updateGenInfo();
    });
  }
  async function autoFill() {
    if (!S.cutouts.length) { toast('누끼 이미지를 먼저 올려주세요'); return; }
    const btn = el('btnAutoFill'); btn.disabled = true; btn.textContent = '🧠 분석 중…';
    try {
      const an = await StudioAPI.analyzeProduct(S.cutouts.map(c => c.ref));
      const set = (id, val) => { if (val && !v(id)) el(id).value = val; };
      set('bName', an.productName); set('bType', an.category || an.bottleShape); set('bBenefit', an.features); set('bSize', an.size);
      if (an.productColor) el('bColor1').value = an.productColor;
      if (an.palette && an.palette[0]) el('bColor2').value = an.palette[0];
      toast(StudioAPI.hasGemini() ? '빈 칸을 채웠어요. 내용을 확인해 주세요' : '데모 분석이에요. 키를 넣으면 실제로 읽어요');
    } catch (e) { toast('분석 실패: ' + (e.message || e)); }
    btn.disabled = false; btn.textContent = '🧠 이미지로 자동 채우기';
  }
  async function connBanner() {
    await StudioAPI.init();
    const srv = StudioAPI.getServer(), live = StudioAPI.hasGemini(), b = el('connBanner');
    b.className = 'conn-banner ' + (live ? 'live' : 'demo');
    b.innerHTML = live
      ? `🟢 실제 생성 연결됨 (${srv.available && srv.gemini ? '서버 키' : '이 브라우저의 키'})`
      : '🟡 데모 모드 — 화면 흐름만 확인돼요. 실제 생성은 오른쪽 위 <b>🔑 API 연결</b>에 Gemini 키를 넣으세요.';
    updateGenInfo();
  }

  function init() {
    const dz = el('dropZone'), fi = el('fileInput');
    dz.onclick = () => fi.click();
    dz.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') fi.click(); };
    fi.onchange = () => { addFiles(fi.files); fi.value = ''; };
    dz.ondragover = e => { e.preventDefault(); dz.classList.add('over'); };
    dz.ondragleave = () => dz.classList.remove('over');
    dz.ondrop = e => { e.preventDefault(); dz.classList.remove('over'); addFiles(e.dataTransfer.files); };
    document.addEventListener('paste', e => { const f = [...(e.clipboardData?.files || [])]; if (f.length) addFiles(f); });

    bindSeg('modeSeg', 'mode', m => { S.mode = m; renderConcepts(); });
    bindSeg('arSeg', 'ar', a => { S.aspect = a; });
    bindSeg('sizeSeg', 'size', s => { S.size = s; });
    bindSeg('varSeg', 'v', n => { S.variants = parseInt(n, 10); });
    el('cWadiz').onclick = () => { S.concepts = new Set(WADIZ_SET); renderConcepts(); updateGenInfo(); };
    el('cAll').onclick = () => { S.concepts = new Set(CONCEPTS.map(c => c.id)); renderConcepts(); updateGenInfo(); };
    el('cNone').onclick = () => { S.concepts.clear(); renderConcepts(); updateGenInfo(); };
    el('customConcept').oninput = updateGenInfo;
    el('btnPickColor').onclick = async () => { if (!S.cutouts.length) return toast('누끼 이미지를 먼저 올려주세요'); const [a, b] = await pickColors(S.cutouts[0].src); el('bColor1').value = a; el('bColor2').value = b; };
    el('btnAutoFill').onclick = autoFill;
    el('btnGen').onclick = generate;
    el('btnZip').onclick = exportZip;
    el('btnJson').onclick = exportJson;
    el('onlyPassed').onchange = renderGallery;

    el('btnSettings').onclick = () => { el('setKey').value = StudioAPI.getSettings().geminiKey || ''; el('settingsModal').classList.add('open'); };
    el('btnSaveKey').onclick = () => { StudioAPI.saveSettings({ geminiKey: v('setKey') }); el('settingsModal').classList.remove('open'); connBanner(); toast('키를 저장했어요'); };
    el('btnClearKey').onclick = () => { StudioAPI.saveSettings({ geminiKey: '' }); el('setKey').value = ''; connBanner(); };
    document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => el(b.dataset.close).classList.remove('open'));
    document.querySelectorAll('.modal-ov').forEach(m => m.onclick = e => { if (e.target === m) m.classList.remove('open'); });

    renderConcepts(); updateGenInfo(); connBanner();
  }
  document.addEventListener('DOMContentLoaded', init);
})();
