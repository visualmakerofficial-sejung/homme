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
  // ---- 광고 화보 스타일 (전문 광고 스튜디오 제품 포트폴리오의 공통 문법을 분석해 만든 연출) ----
  const PRO = [
    { id: 'mono', ic: '🟧', t: '톤온톤 컬러', u: '메인 비주얼 · 광고 소재', keep: true,
      d: '배경·바닥·소품을 제품 색 하나로 통일',
      scene: 'A monochromatic tone-on-tone advertising photograph: the backdrop, the floor and every prop are all variations of one hue taken from the product itself ({c1}), from pale tint to deep shade, so the product reads as part of a single color world. A few sculptural props in the same hue (glossy spheres, a low block). Large soft key light from the upper left plus a crisp strip light tracing the product edges.',
      plate: 'An empty monochromatic set where backdrop, floor and a few sculptural props (glossy spheres, a low block at the edges) are all variations of {c1}, from pale tint to deep shade. Large soft key light from the upper left.',
      anchor: { cx: 0.5, by: 0.8, h: 0.55 } },
    { id: 'ingredient', ic: '🍊', t: '원료 스토리', u: '성분 · 원료 강조', keep: true,
      d: '실제 원료·과일·식물을 조형적으로 배치',
      scene: 'An art-directed ingredient still life: the product is balanced among real raw ingredients that tell its story (for a {type}: the actual fruits, botanicals, grains, flowers or materials it is made from), arranged sculpturally — stacked, perched and overlapping with a little gravity-defying tension, but never covering the label. Soft warm daylight-style key light, gentle reflection on a glossy surface, muted backdrop that lets the natural colors sing.',
      plate: 'An empty art-directed ingredient set: a glossy surface with real raw ingredients, fruits, botanicals and flowers arranged sculpturally at the left and right edges and behind, leaving the center free. Soft warm key light, muted backdrop.',
      anchor: { cx: 0.5, by: 0.76, h: 0.5 } },
    { id: 'water', ic: '💧', t: '워터 리플', u: '수분 · 청량감', keep: true,
      d: '얕은 물결·물줄기·물방울과 함께',
      scene: 'A refreshing liquid advertising photograph: the product sits in a few millimetres of crystal-clear water on a reflective surface, with concentric ripples spreading around its base and a few fresh droplets on its body; caustic light patterns shimmer on the surface. Cool, clean palette harmonized with {c1}. Backlight plus a soft key from the front-left so the water glows.',
      plate: 'An empty set with a few millimetres of crystal-clear water on a reflective surface, gentle concentric ripples and caustic light patterns, cool clean palette harmonized with {c1}, backlit so the water glows.',
      anchor: { cx: 0.5, by: 0.78, h: 0.52 } },
    { id: 'bubble', ic: '🫧', t: '버블 · 젤 구체', u: '제형 · 감각 표현', keep: true,
      d: '투명 버블·젤리 구체가 제품을 감싸는 연출',
      scene: 'A sensorial beauty-ad photograph: glossy translucent spheres and bubbles (like gel drops or soap bubbles) in tones of {c1} float and rest around the product at different sizes and depths, some in soft focus in the foreground. The product is tilted slightly for energy. Saturated smooth gradient background, crisp specular highlights on every sphere.',
      plate: 'An empty set with glossy translucent spheres and bubbles in tones of {c1} at different sizes and depths around the edges, some in soft focus, a smooth saturated gradient background, crisp specular highlights; the center is left empty.',
      anchor: { cx: 0.5, by: 0.78, h: 0.55 } },
    { id: 'texture', ic: '🖌️', t: '텍스처 스와치', u: '제형 · 사용감', keep: false,
      d: '제품 옆에 실제 내용물·제형을 발라 보여줌',
      scene: 'A clean beauty-style texture photograph: the product lies at a slight angle on a smooth matte surface next to a generous, perfectly formed swatch or smear of its own contents (cream, gel, powder, liquid or the actual material it is made of), showing the real texture in sharp detail. Even soft top light, subtle shadow, neutral background that matches the product tones.',
      plate: '', anchor: null },
    { id: 'float', ic: '☁️', t: '공중 부양', u: 'SNS 광고 · 시선 집중', keep: false, float: true,
      d: '하늘·파스텔 그라데이션 속에 기울어져 떠 있는 컷',
      scene: 'A dreamy floating advertising photograph: the product floats in mid-air, tilted about 20 degrees, against a bright sky with soft white clouds (or a smooth pastel gradient harmonized with {c1}), with a soft shadow on a clean ledge far below. Crisp sunlight from the upper right, airy and weightless.',
      plate: '', anchor: null },
    { id: 'stack', ic: '🧱', t: '스택 · 조형', u: '브랜드 화보 · 표지', keep: false, multi: true,
      d: '같은 제품 2~3개를 쌓거나 대각선으로 조형 배치',
      scene: 'A sculptural brand-campaign photograph: two or three identical units of the product are stacked or balanced diagonally in an elegant, slightly gravity-defying composition, each one an exact copy of the reference with the label readable. Smooth backdrop in a tone harmonized with {c1}, crisp studio light with controlled reflections.',
      plate: '', anchor: null },
    { id: 'lineup', ic: '🎨', t: '라인업 반복', u: '옵션 · 컬러 구성', keep: false, multi: true,
      d: '같은 제품을 리듬감 있게 줄지어 배치',
      scene: 'A rhythmic line-up photograph: five to seven identical units of the product stand in a neat row with a gentle stagger in height or depth, creating a graphic repeating pattern; each unit is an exact copy of the reference. Clean light-grey seamless backdrop, soft even light, crisp reflections.',
      plate: '', anchor: null },
    { id: 'lab', ic: '🧪', t: '랩 · 클리닉', u: '효능 · 신뢰도', keep: true,
      d: '유리 비커·실험 스탠드로 연구소 무드',
      scene: 'A clinical laboratory-style product photograph: the product stands among clear laboratory glassware (beakers, flasks, a measuring cylinder) and a slim metal lab stand, on a clean white surface with a pale cool-grey background. Bright, precise, high-key lighting with glassy refractions — trustworthy, scientific, premium.',
      plate: 'An empty clinical laboratory set: clear laboratory glassware (beakers, flasks, a measuring cylinder) and a slim metal lab stand at the left and right edges, clean white surface, pale cool-grey background, bright high-key light; the center is left empty.',
      anchor: { cx: 0.5, by: 0.8, h: 0.55 } },
    { id: 'noir', ic: '🖤', t: '다크 드라마', u: '프리미엄 · 남성 · 향', keep: true,
      d: '검은 배경 + 강한 림라이트, 연기·금속 소품',
      scene: 'A dramatic low-key advertising photograph: the product on a deep black background, sculpted by hard rim lights and one narrow top light that make its edges glow, with a wisp of smoke or a sleek metal element (a chain or a metal plate) adding tension. Rich blacks, controlled highlights, luxurious and bold.',
      plate: 'An empty low-key set: deep black background, a dark glossy floor, a wisp of smoke and a sleek metal element at the edge, hard rim light from behind and one narrow top light; the center is left empty.',
      anchor: { cx: 0.5, by: 0.8, h: 0.55 } },
    { id: 'gift', ic: '🎁', t: '기프트 리본', u: '선물 · 시즌 프로모션', keep: true,
      d: '광택 리본으로 감싼 선물 무드',
      scene: 'A festive gift-campaign photograph: a glossy satin ribbon in a color harmonized with {c1} loops gracefully around and behind the product (never hiding the logo), on a soft tinted background, with a sense of celebration. Soft key light, bright highlights on the satin.',
      plate: 'An empty gift-campaign set: a glossy satin ribbon in a color harmonized with {c1} curling gracefully across the edges, a soft tinted background, soft key light; the center is left empty.',
      anchor: { cx: 0.5, by: 0.8, h: 0.55 } },
    { id: 'kitsch', ic: '🧸', t: '키치 플랫레이', u: 'MZ 타깃 · SNS', keep: true, top: true,
      d: '위에서 본, 소품이 흩어진 발랄한 배치',
      scene: 'A playful top-down editorial flat lay shot from directly above: the product lies in the center, surrounded by a curated scatter of cute everyday objects its young target customer carries (accessories, charms, small toys, stationery) in a pastel palette harmonized with {c1}, on a pale gradient surface. Bright even light, crisp short shadows.',
      plate: 'An empty top-down flat lay seen from directly above: a pale gradient surface with a curated scatter of cute everyday objects (accessories, charms, small toys, stationery) in a pastel palette harmonized with {c1} around the edges, a large clear area in the center. Bright even light.',
      anchor: { cx: 0.5, cy: 0.5, h: 0.5 } },
    { id: 'acrylic', ic: '🔮', t: '파스텔 반사', u: '썸네일 · 뷰티', keep: true,
      d: '유리구슬과 반사되는 아크릴 바닥',
      scene: 'A soft pastel beauty photograph: the product stands on a glossy reflective acrylic floor that mirrors it, with a few clear glass spheres of different sizes nearby, against a smooth pastel gradient background harmonized with {c1}. Soft, flattering light with a gentle bright fade at the bottom.',
      plate: 'An empty pastel set: a glossy reflective acrylic floor, a few clear glass spheres of different sizes at the sides, a smooth pastel gradient background harmonized with {c1}, soft flattering light; the center is left empty.',
      anchor: { cx: 0.5, by: 0.78, h: 0.55 } },
  ];
  PRO.forEach(c => { c.group = 'pro'; CONCEPTS.push(c); });
  const PRO_SET = ['mono', 'ingredient', 'water', 'bubble', 'float', 'lab', 'noir', 'acrylic'];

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
    styleRefs: [],          // 스타일 참고 이미지(dataURL, 최대 2장)
    cutouts: [],            // { id, src(dataURL 원본 다듬음), ref(API용 축소본), w, h, transparent }
    concepts: new Set(WADIZ_SET),
    season: '연말·겨울',
    mode: 'ai', aspect: '4:5', size: '2K', variants: 1,
    jobs: [],               // { id, concept, title, use, variant, prompt, mode, size, status, result, err, demo, qa:{shape,logo,color} }
  };
  let jobSeq = 0;

  /* ---------------- 유틸 (vm-shared.js) ---------------- */
  const { today, safeName, loadImg, fileToDataURL, toast, prepCutout, removeWhiteBg, pickColors, shade, makeZip, dataURLBytes, escapeHtml } = VM;
  function v(id) { const e = el(id); return e ? e.value.trim() : ''; }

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
  const AVOID_PARTS = ['no other products', 'no duplicate copies of the product', 'no invented logos or brand names', 'no changed or misspelled label text', 'no added text, captions or watermarks', 'nothing floating in the air', 'no distorted proportions or melted edges', 'no extra fingers', 'no cluttered props', 'no fake glow or lens flare', 'no plastic CGI look'];
  function avoidFor(c) {
    return AVOID_PARTS.filter(a => !(c.multi && a.includes('duplicate')) && !(c.multi && a === 'no other products') && !((c.float || c.id === 'bubble') && a.includes('floating'))).join(', ');
  }
  const AVOID = avoidFor({});
  // 전문 광고 스튜디오 수준의 촬영·리터칭 사양 (모든 컷 공통)
  const PRO_SPEC = 'Shot like a top-tier Korean commercial product studio: medium-format digital camera, 100–120mm lens, f/8–f/11 so the whole product is edge-to-edge sharp, studio strobes with large softboxes and strip lights, controlled specular highlights running cleanly along the product edges, deliberate color harmony between product and set. High-end retouching: spotless dust-free surfaces, perfectly straight label, colors matched exactly to the reference, subtle dodge-and-burn for shape, smooth gradients without banding, a polished commercial color grade.';

  function aiPrompt(c, b, extra) {
    const n = S.cutouts.length;
    const lines = [
      `ROLE & INTENT: You are a senior commercial product photographer and art director. Create one photorealistic image ${c.group === 'pro' ? 'that works as an advertising-campaign key visual and on a Korean crowdfunding (Wadiz) product detail page' : 'for a Korean crowdfunding (Wadiz) product detail page'}. This image is the "${c.t}" shot, used for: ${c.u}. The single message it must deliver: ${b.benefit || 'the product looks desirable, trustworthy and premium'}.${b.target && b.target !== 'the target customer' ? ` Target customer: ${b.target}.` : ''}`,
      `PRODUCT: ${b.name ? `"${b.name}", ` : ''}a ${b.type}${b.size ? `, real size ${b.size}` : ''}. The first ${n > 1 ? `${n} reference images all show the SAME single product from different angles` : 'reference image shows the product'}.`,
      ...(S.styleRefs.length ? [`STYLE REFERENCE: the last ${S.styleRefs.length} attached image(s) are style references only. Match their lighting, color palette, set design, props style, camera angle and overall polish. Never copy their products, brand names, logos, text or people.`] : []),
      `IDENTITY LOCK (most important): Reproduce the product from the reference exactly — same shape, proportions, colors, materials, finish, logo, label layout and every letter of printed text. Do not redesign, simplify, recolor or re-letter anything. ${c.multi ? 'Every unit in the scene is an identical copy of this one product.' : 'Show exactly one product.'} Keep its true real-world scale against any surrounding object.`,
      `SCENE: ${fill(c.scene, b)}${extra ? ` Additional direction: ${extra}.` : ''}`,
      `MOOD & COLOR: ${b.mood}. ${c.group === 'pro' ? `Build the set palette as described in SCENE around ${b.c1}${b.c2 ? ` with ${b.c2} as a secondary tone` : ''}; the product stays the hero and keeps its own exact colors.` : `Use the brand colors ${b.c1} and ${b.c2} only as quiet accents in the set; the product stays the hero.`}`,
      `COMPOSITION: one clear focal point (the product), clean visual hierarchy, intentional spacing and negative space, art-directed and balanced — like a premium brand campaign, not a template.${el('copySpace').checked && !c.top ? ' Keep the top quarter of the frame calm and uncluttered so a headline can be placed there later (do not write any text).' : ''}`,
      `REALISM: physically correct contact shadow where the product touches the surface, believable reflections on glossy parts, natural light falloff, the product in tack-sharp focus.`,
      `PHOTOGRAPHY & RETOUCH: ${PRO_SPEC}`,
      `AVOID: ${avoidFor(c)}${b.avoid ? `, ${b.avoid}` : ''}.`,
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
      ...(S.styleRefs.length ? [`STYLE REFERENCE: the attached image(s) are style references only. Match their lighting, palette, set design and polish, but leave the product area empty and never copy their products, logos, text or people.`] : []),
      `PHOTOGRAPHY: ${PRO_SPEC}`,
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
  function composite(plateURL, c) { return VM.composite(plateURL, S.cutouts[0].src, c.anchor, c.top); }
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
    const t0 = Date.now(); job.meta = null;
    const opts = { aspect: S.aspect, size: job.size, model: el('modelSel').value, onMeta: m => { job.meta = { model: m.model, usage: m.usage }; } };
    try {
      const keepMode = job.mode === 'keep' && job.c.keep;
      if (keepMode) {
        job.prompt = platePrompt(job.c, b);
        let plate = await StudioAPI.geminiImage(job.prompt, S.styleRefs.slice(), opts);
        if (!plate) { plate = demoPlate(job.c, b); job.demo = true; }
        job.result = await composite(plate, job.c);
      } else {
        job.prompt = aiPrompt(job.c, b, job.extra);
        const refs = [...S.cutouts.map(x => x.ref), ...S.styleRefs];
        let img = await StudioAPI.geminiImage(job.prompt, refs, opts);
        if (!img) { img = await composite(demoPlate(job.c, b), job.c.anchor ? job.c : { ...job.c, anchor: { cx: 0.5, by: 0.78, h: 0.5 } }); job.demo = true; }
        job.result = img;
      }
      const im = await loadImg(job.result);
      job.info = `${im.width}×${im.height}px · ${((Date.now() - t0) / 1000).toFixed(1)}초${job.meta && job.meta.model ? ' · ' + job.meta.model : ''}`;
      if (job.meta && job.meta.usage) console.log('[usage]', JSON.stringify(job.meta.usage));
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
    if (!S.cutouts.length) { toast('제품 사진을 먼저 올려주세요'); return; }
    if (S.cutouts.some(c => c.busy)) { toast('배경을 지우는 중이에요. 끝나면 다시 눌러주세요'); return; }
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
        <div><div class="nk-card-t">${j.c.ic} ${j.c.t}${S.variants > 1 || j.variant > 1 ? ` #${j.variant}` : ''}</div><div class="nk-card-u">${j.c.u}</div>${j.status === 'done' ? `<div class="nk-card-u" title="${j.meta && j.meta.usage ? escapeHtml(JSON.stringify(j.meta.usage)) : ''}">${escapeHtml(j.info || '')}</div>` : ''}</div>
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
  function fileName(j, ext = 'png') {
    return `${today()}_${safeName(v('bName') || '제품')}_${safeName(j.c.t)}${j.variant > 1 ? '_' + j.variant : ''}_${j.size}.${ext}`;
  }
  async function cardAction(j, act) {
    if (act === 'view' && j.status === 'done') {
      el('viewTitle').textContent = `${j.c.t} — 원본 비교`;
      el('cmpOrig').src = S.cutouts[0].src; el('cmpRes').src = j.result;
      el('viewModal').classList.add('open'); return;
    }
    if (act === 'dl') return VM.download(j.result, fileName(j));
    if (act === 'copy') { await navigator.clipboard.writeText(j.prompt).catch(() => {}); toast('프롬프트를 복사했어요'); return; }
    if (act === 'redo') { j.qa = { shape: false, logo: false, color: false }; j.demo = false; return runJob(j); }
    if (act === 'keep' || act === '4k') {
      const nj = makeJob(j.c, j.variant, act === 'keep' ? 'keep' : j.mode, act === '4k' ? '4K' : j.size);
      S.jobs.splice(S.jobs.indexOf(j), 0, nj); renderGallery(); return runJob(nj);
    }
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
    VM.downloadBlob(makeZip(files), `${today()}_${safeName(v('bName') || '제품')}_연출컷.zip`);
  }
  function exportJson() {
    const jobs = S.jobs.filter(j => j.prompt);
    const blob = new Blob([JSON.stringify(projectJson(jobs), null, 2)], { type: 'application/json' });
    VM.downloadBlob(blob, `${today()}_${safeName(v('bName') || '제품')}_프롬프트_설정.json`);
  }

  /* ---------------- 입력 UI ---------------- */
  // 사진을 올리면: 바로 목록에 보임 → 배경 제거(브라우저 안 AI) + 제품 분석이 같이 자동 실행
  async function addFiles(files) {
    const room = 4 - S.cutouts.length;
    const imgs = [...files].filter(f => /^image\//.test(f.type)).slice(0, room);
    if (!imgs.length) { toast(room <= 0 ? '제품 사진은 최대 4장까지예요' : '이미지 파일만 넣을 수 있어요'); return; }
    const first = !S.cutouts.length, added = [];
    for (const f of imgs) {
      if (f.size > 15 * 1024 * 1024) { toast(`${f.name}: 15MB를 넘어요`); continue; }
      try {
        const orig = await fileToDataURL(f);
        const c = { id: ++cutSeq, orig, busy: '', err: '', ...(await prepCutout(orig)) };
        if (!c.transparent) c.busy = '준비 중…';
        S.cutouts.push(c); added.push(c);
      } catch (e) { toast(`${f.name}: 열 수 없는 이미지예요 (JPG·PNG·WEBP로 바꿔주세요)`); }
    }
    renderCutouts(); updateGenInfo();
    if (!added.length) return;
    if (first) { tone = ''; autoFill(); applyColors(); }
    for (const c of added) if (!c.transparent) await cutBackground(c);
  }
  let cutSeq = 0;
  async function cutBackground(c) {
    const alive = () => S.cutouts.includes(c);
    if (!alive()) return;
    const say = t => { c.busy = t; const n = el('cutouts').querySelector(`[data-busy="${c.id}"]`); if (n) n.textContent = t; };
    c.err = ''; c.busy = '준비 중…'; renderCutouts(); updateGenInfo();
    try {
      const out = await VM.cutout(c.orig, m => say(m.step === 'load' ? `누끼 AI 불러오는 중 ${m.p}%` : '배경 지우는 중…'));
      Object.assign(c, await prepCutout(out));
      if (!c.transparent) c.err = '배경을 구분하지 못했어요';
    } catch (e) { c.err = e.message || String(e); }
    c.busy = '';
    if (!alive()) return;
    renderCutouts(); updateGenInfo();
    if (S.cutouts[0] === c) applyColors();
  }
  function renderCutouts() {
    const box = el('cutouts'); box.innerHTML = '';
    S.cutouts.forEach((c, i) => {
      const d = document.createElement('div'); d.className = 'nk-cut' + (i === 0 ? ' main' : '') + (c.busy ? ' busy' : '');
      d.innerHTML = `<div class="nk-cut-img nk-checker"><img src="${c.src}" alt="제품 사진 ${i + 1}">${c.busy ? `<div class="nk-cut-busy"><div class="nk-spin"></div><span data-busy="${c.id}">${escapeHtml(c.busy)}</span></div>` : ''}</div>
        ${i === 0 ? '<span class="nk-cut-tag">대표</span>' : ''}<button class="nk-cut-x" title="삭제">×</button>
        <div class="nk-cut-meta"><b>${c.w}×${c.h}px</b><br>${c.transparent ? '<span class="ok">누끼 완료 ✓</span>' : c.busy ? '배경 제거 중' : '<span class="warn">배경 있음</span>'}${Math.max(c.w, c.h) < 1200 ? '<br><span class="warn">해상도 낮음</span>' : ''}${c.err ? `<br><span class="warn">${escapeHtml(c.err)}</span>` : ''}</div>
        ${c.busy ? '' : c.transparent ? '<button class="nk-cut-fix" data-a="save">누끼 PNG 저장</button>' : '<button class="nk-cut-fix" data-a="cut">배경 다시 지우기</button>'}`;
      d.querySelector('.nk-cut-x').onclick = () => { S.cutouts.splice(S.cutouts.indexOf(c), 1); renderCutouts(); updateGenInfo(); if (i === 0) applyColors(); };
      const fix = d.querySelector('.nk-cut-fix');
      if (fix) fix.onclick = () => fix.dataset.a === 'save' ? VM.download(c.src, `${today()}_${safeName(v('bName') || '제품')}_누끼${i ? '_' + (i + 1) : ''}.png`) : cutBackground(c);
      box.appendChild(d);
    });
  }
  function renderConcepts() {
    const g = el('conceptGrid'); g.innerHTML = '';
    let lastGroup = null;
    CONCEPTS.forEach(c => {
      const grp = c.group || 'base';
      if (grp !== lastGroup) {
        const h = document.createElement('div'); h.className = 'nk-cg-h';
        h.innerHTML = grp === 'pro' ? '<b>광고 화보 스타일</b> 전문 스튜디오 제품 화보에서 자주 쓰는 연출 13종' : '<b>상세페이지 기본</b> 와디즈 상세페이지 흐름에 맞춘 10종';
        g.appendChild(h); lastGroup = grp;
      }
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
  function renderStyleRefs() {
    const box = el('styleThumbs'); box.innerHTML = '';
    S.styleRefs.forEach((src, i) => {
      const d = document.createElement('div'); d.innerHTML = `<img src="${src}" alt=""><button type="button" title="빼기">×</button>`;
      d.querySelector('button').onclick = () => { S.styleRefs.splice(i, 1); renderStyleRefs(); };
      box.appendChild(d);
    });
  }
  function updateGenInfo() {
    const n = selectedConcepts().length * S.variants;
    const live = StudioAPI.hasGemini();
    el('genInfo').innerHTML = !S.cutouts.length ? '제품 사진을 올리면 시작할 수 있어요'
      : `<b>${n}장</b> 생성 · ${S.size} · ${S.aspect} · ${S.mode === 'keep' ? '라벨 보존' : 'AI 연출'}${live ? '' : ' · <b>데모 모드</b>(배경은 색면으로 대체)'}`;
    el('modeNote').innerHTML = S.mode === 'keep'
      ? '배경만 AI로 만들고 <b>실제 누끼를 그대로 합성</b>해요. 로고·글자가 절대 안 바뀌어요. 손에 든 컷·클로즈업은 AI 연출로 만들어요.'
      : 'AI가 제품까지 다시 그려서 빛·그림자가 가장 자연스러워요. 라벨이 바뀌면 그 컷만 <b>🔒 보존으로</b> 다시 뽑으세요.';
  }
  function bindSeg(id, attr, fn) {
    el(id).querySelectorAll('.seg-btn').forEach(b => b.onclick = () => {
      el(id).querySelectorAll('.seg-btn').forEach(x => x.classList.toggle('on', x === b)); fn(b.dataset[attr]); updateGenInfo();
    });
  }
  // 자동 채우기: 직접 쓴 칸은 건드리지 않고, 빈 칸과 지난번 자동으로 채운 칸만 새로 채움
  const autoVal = {}; let colorTouched = false, tone = '', fillSeq = 0;
  async function applyColors() {
    const c = S.cutouts[0]; if (!c || colorTouched) return;
    const [a, b] = await pickColors(c.src).catch(() => []); if (!a) return;
    el('bColor1').value = a; el('bColor2').value = tone || b;
  }
  function briefStatus(kind, msg) { const s = el('briefStatus'); s.className = 'nk-brief-st ' + kind; s.textContent = msg; s.hidden = !msg; }
  async function autoFill() {
    if (!S.cutouts.length) { toast('제품 사진을 먼저 올려주세요'); return; }
    const my = ++fillSeq, btn = el('btnAutoFill'); btn.disabled = true; btn.textContent = '🧠 분석 중…';
    briefStatus('run', '제품 사진을 분석하고 있어요. 허용을 묻는 창이 뜨면 허용을 눌러주세요 (보통 10초~1분)');
    try {
      const an = await StudioAPI.analyzeProduct(S.cutouts.map(c => c.orig), { brief: true });
      if (my !== fillSeq) return;
      if (an.demo) throw new Error('분석 AI가 연결돼 있지 않아요. 서버에 GEMINI_API_KEY를 넣거나 API 연결에 Gemini 키를 넣어주세요');
      if (!an.category && !an.productName && !an.features) throw new Error('사진에서 제품 정보를 읽지 못했어요. 제품이 크게 나온 사진으로 다시 해주세요');
      const empty = [];
      const set = (id, val, name) => {
        const cur = v(id); if (cur && cur !== autoVal[id]) return;
        el(id).value = val || ''; autoVal[id] = val || ''; if (!val) empty.push(name);
      };
      set('bName', an.productName, '제품명'); set('bType', an.category || an.bottleShape, '제품 종류'); set('bBenefit', an.features, '가장 큰 장점');
      set('bTarget', an.target, '주 타깃'); set('bSize', an.size, '실제 크기'); set('bAvoid', an.avoid, '피할 것');
      const mood = el('bMood'); if (!mood.dataset.touched && [...mood.options].some(o => o.value === an.mood)) mood.value = an.mood;
      tone = an.palette[0]; applyColors();
      briefStatus('ok', '브리프를 채웠어요. AI가 사진만 보고 쓴 내용이라 확인하고 고쳐주세요.' + (empty.length ? ` 사진에서 확인이 안 된 칸: ${empty.join(', ')}` : ''));
    } catch (e) { if (my === fillSeq) briefStatus('err', '분석 실패: ' + (e.message || e)); }
    finally { if (my === fillSeq) { btn.disabled = false; btn.textContent = '🧠 이미지로 자동 채우기'; } }
  }
  async function connBanner() {
    await StudioAPI.init();
    const srv = StudioAPI.getServer(), live = StudioAPI.hasGemini(), b = el('connBanner');
    b.className = 'conn-banner ' + (live ? 'live' : 'demo');
    b.innerHTML = live
      ? `🟢 실제 생성 연결됨 (${srv.available && srv.gemini ? '서버 키' : '이 브라우저의 키'})`
      : StudioAPI.sandboxed()
      ? '<div>🟢 배경 제거 · 제품 분석: <b>키 없이 작동</b><br>🟡 연출컷 생성: <b>데모</b>. 이 미리보기는 외부 API가 막혀 있어 키를 넣어도 안 돼요. 실제 생성은 서버에 <b>GEMINI_API_KEY</b>를 넣은 개발 사이트에서 돼요.</div>'
      : '<div>🟢 배경 제거: <b>키 없이 작동</b><br>🟡 제품 분석 · 연출컷: 서버에 Gemini 키가 없어요. 오른쪽 위 <b>🔑 API 연결</b>에 키를 넣으면 이 브라우저에서 바로 실제 생성돼요.</div>';
    updateGenInfo();
  }

  function init() {
    const dz = el('dropZone'), fi = el('fileInput');
    dz.onclick = () => fi.click();
    el('btnSample').onclick = async e => {
      e.stopPropagation(); el('btnSample').disabled = true;
      try { const r = await fetch('sample/cup.jpg'); if (!r.ok) throw new Error(r.status); addFiles([new File([await r.blob()], '예시_커피잔.jpg', { type: 'image/jpeg' })]); }
      catch (err) { toast('예시 사진을 못 불러왔어요 (' + err.message + ')'); }
      el('btnSample').disabled = false;
    };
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
    el('btnStyleRef').onclick = () => el('styleInput').click();
    el('styleInput').onchange = async e => {
      for (const f of [...e.target.files].filter(f => /^image\//.test(f.type))) {
        if (S.styleRefs.length >= 2) { toast('스타일 참고 이미지는 2장까지예요'); break; }
        S.styleRefs.push(await VM.shrink(await fileToDataURL(f), 1536));
      }
      e.target.value = ''; renderStyleRefs();
    };
    el('cPro').onclick = () => { S.concepts = new Set(PRO_SET); renderConcepts(); updateGenInfo(); };
    el('cAll').onclick = () => { S.concepts = new Set(CONCEPTS.map(c => c.id)); renderConcepts(); updateGenInfo(); };
    el('cNone').onclick = () => { S.concepts.clear(); renderConcepts(); updateGenInfo(); };
    el('customConcept').oninput = updateGenInfo;
    el('btnPickColor').onclick = async () => { if (!S.cutouts.length) return toast('제품 사진을 먼저 올려주세요'); const [a, b] = await pickColors(S.cutouts[0].src); el('bColor1').value = a; el('bColor2').value = b; };
    el('btnAutoFill').onclick = autoFill;
    ['bColor1', 'bColor2'].forEach(id => el(id).addEventListener('input', () => { colorTouched = true; }));
    el('bMood').onchange = () => { el('bMood').dataset.touched = '1'; };
    if (StudioAPI.sandboxed()) el('keyNote').innerHTML = '이 미리보기에서는 외부 API 호출이 막혀 있어 여기에 키를 넣어도 연결되지 않아요. 배경 제거와 제품 분석은 키 없이 돼요. 연출컷 실제 생성은 개발 사이트 서버에 <b>GEMINI_API_KEY</b>를 넣어야 해요.';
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
