/* ============================================================
   product.js — 제품 종류별 규칙 + 여러 장의 제품 사진 읽는 법 (서버·화면 공용)
   · ROLES: 사진마다 역할(전체·다른 각도·디테일·패키지·구성품·사용 장면·다른 상태)
   · KINDS: 제품 종류마다 실제 크기·놓이는 곳·틀리면 안 되는 구조·어울리는 컨셉·영상 소재
   · 보이지 않는 면은 지어내지 말고, 사진에 있는 면이 보이게 돌려서 찍으라고 지시
   ============================================================ */
(function (root, make) { const m = make(); if (typeof module === 'object' && module.exports) module.exports = m; else root.Product = m; })(typeof self !== 'undefined' ? self : this, () => {
  const MAX = 10;                                   // Nano Banana 3: 제품(물건) 참조 최대 10장
  const ROLES = {
    whole:   { ko: '전체', en: 'the WHOLE product (master reference for silhouette, proportions and color)' },
    angle:   { ko: '다른 각도', en: 'the same product from ANOTHER ANGLE (use it for the sides the master does not show)' },
    detail:  { ko: '디테일', en: 'a CLOSE-UP of one part (use it for the exact texture, joint, port, stitch or printed text at that place)' },
    state:   { ko: '다른 상태', en: 'the same product in ANOTHER STATE such as open, folded or switched on (use it only if the scene shows that state)' },
    package: { ko: '패키지', en: 'its retail PACKAGE (not the product itself; show it only if the scene asks for the package)' },
    parts:   { ko: '구성품', en: 'the PARTS and accessories that come with it (show them only if the scene asks for them)' },
    bare:    { ko: '기기 없는 모습', en: 'the product ALONE with no phone, watch or other device on it (use it for the true shape of the empty stand and pads)' },
    top:     { ko: '위에서 본 모습', en: 'the same product seen from ABOVE (use it for the top side; allows a top-down view)' },
    use:     { ko: '사용 장면', en: 'the product IN USE (learn its true size against a person or a room and how it is held; do not copy the people or the place)' },
  };
  const GUESS = [[/디테일|detail|close|확대|클로즈/i, 'detail'], [/패키지|package|pack|박스|box|포장/i, 'package'], [/구성|부품|parts|kit|세트/i, 'parts'], [/사용|착용|use|life|wear/i, 'use'], [/접|펼|열|fold|open|닫/i, 'state'], [/기기\s*없|빈\s*거치|bare|empty/i, 'bare'], [/위에서|top/i, 'top']];
  const guessRole = (name, i) => i === 0 ? 'whole' : (GUESS.find(([re]) => re.test(name || '')) || [0, 'angle'])[1];

  /* ---------- 큰 제품(가구·자전거·텐트)은 손바닥만 한 제품용 연출을 못 씀 → 장면을 바꿔 씀 ---------- */
  const BIG = {
    hero: 'A monumental studio portrait of the full-size product on a seamless cyclorama large enough to walk into. The whole product is visible, standing on the floor exactly as in real life, its own long clean shadow is the only graphic element.',
    life: 'An editorial photograph in {place}, at true size next to architecture or landscape, placed exactly where and how it is really used, caught at a quiet moment just before or after someone uses it. Real floor or ground contact.',
    mood: 'An atmospheric wide photograph in {place}: the product is part of a quiet scene, low sun and long shadows cross it, one trace of a person (a jacket, a book, a mug) nearby at correct size.',
    macro: 'An extreme close-up of the single most convincing construction detail of the product (joint, weld, seam, hinge, zipper, grain or thread), exactly as in the close-up reference, filling the frame with real surface.',
    pedestal: 'An architectural portrait: the full-size product stands on the real concrete or stone floor of an empty modern building with one large window behind it. Restraint, true size.',
    season: 'A seasonal campaign photograph for {season} at true size in {place}, with one single large seasonal gesture ({seasonProps}) instead of scattered decorations.',
    nature: 'The full-size product stands outdoors in real landscape that fits it, on believable ground, weather and air visible, nothing miniature.',
    pop: 'A bold graphic studio shot of the full-size product against one saturated wall-and-floor color, seen from an unusual but believable angle, its hard shadow a strong shape of its own.',
    mono: 'A tone-on-tone set at room scale in ONE hue ({c1}): a painted wall and floor, with the full-size product standing on the floor.',
    noir: 'A low-key studio portrait of the full-size product in near darkness; light only draws its main contour lines and one material.',
    m_look: 'A lookbook photograph of {model} really using the product in {place}, whole body or three-quarter framing, correct human-to-product size, natural posture, the product fully visible and in focus.',
    m_floor: 'A studio cover of {model} together with the full-size product on seamless paper (sitting on it, leaning on it or standing beside it the way it is really used), bodies and product in correct relative size.',
  };
  const BIG_FIT = ['hero', 'life', 'mood', 'macro', 'pedestal', 'season', 'm_look', 'pop'], BIG_OK = ['nature', 'mono', 'noir', 'm_floor', 'pack', 'set', 'float'];
  const ALL_SMALL = null;                            // null = 전부 어울림

  const KINDS = {
    beauty: { ko: '화장품·뷰티', re: /크림|세럼|앰플|화장|로션|토너|향수|립스틱|섀도|쿠션|샴푸|스킨|마스크팩|오일|뷰티/, place: 'a bright bathroom or dressing table', scale: 'palm-sized, 3 to 20 cm tall',
      truth: 'cap shape, glass thickness, label layout and every printed line', need: ['whole', 'angle', 'detail', 'package'], fit: ['hero', 'life', 'mood', 'macro', 'ingredient', 'water', 'texture', 'hand'], ok: ALL_SMALL, style: 'liquid' },
    device: { ko: '노트북·전자기기', re: /노트북|태블릿|모니터|키보드|마우스|이어폰|헤드폰|스피커|카메라|충전|가전|마사지|EMS|드라이|그라인더|청소기|컴퓨터|스마트|워치|기기|로봇|프로젝터/i, place: 'a calm, tidy desk or studio by a window', scale: 'as given; a phone is about 15 cm tall and a laptop 30 to 36 cm wide',
      truth: 'number, order and position of ports, keys, buttons, lenses, vents and hinges; screen size, bezel and thickness. The screen is either switched off or shows a plain abstract gradient, never invented software or text', need: ['whole', 'angle', 'detail', 'state', 'package'],
      fit: ['hero', 'life', 'macro', 'pedestal', 'mono', 'noir', 'flatlay', 'm_look'], off: ['water', 'bubble', 'ingredient', 'nature', 'pour', 'texture', 'kitsch', 'bind', 'gift'], style: 'glint', matter: 'fine dust in a beam of light and thin metal shavings',
      scene: { life: 'An editorial photograph in {place}. The product is in its real working position, one cable at most, two personal objects cropped by the frame, late sun across the surface.', mood: 'A quiet evening desk: the product half in shade, one warm lamp, a window with blue dusk behind it.' } },
    food: { ko: '사탕·초콜릿·식품', re: /사탕|캔디|초콜|젤리|과자|쿠키|떡|빵|견과|간식|케이크|커피|음료|주스|소스|즙|꿀|차$|식품|밀키트|라면|김치/, place: 'a sunlit kitchen or cafe table', scale: 'bite-sized pieces of 1 to 5 cm, package about hand-sized',
      truth: 'the exact shape, color, coating, filling and surface of the food piece and the printing on its wrapper; keep unwrapped food and package as two different things', need: ['whole', 'detail', 'package'],
      fit: ['hero', 'macro', 'ingredient', 'flatlay', 'pack', 'pop', 'season', 'hand'], off: ['water', 'bubble', 'lab', 'clamp', 'bind', 'texture'], style: 'powder', matter: 'cocoa dust, sugar crystals and broken pieces of the same food',
      scene: { macro: 'An extreme appetizing macro: one piece of the food is freshly broken or bitten, showing the true inside exactly as in the references, crumbs and a soft sheen on the edge, everything glossy and fresh.', texture: 'Several pieces of the food melt or crumble in one confident graphic line on a plain surface.' } },
    bike: { ko: '자전거·탈것', big: true, re: /자전거|바이크|킥보드|유모차|스쿠터|오토바이|휠체어|카트/, place: 'an empty city street or riverside path at first light', scale: 'full size; a bicycle is about 170 cm long and 100 cm tall',
      truth: 'frame geometry, tube angles, number of spokes and gears, chain path, brake and cable routing, fork and handlebar shape; both wheels are round, equal and touch the ground; it leans on something, uses its stand or is held', need: ['whole', 'angle', 'detail', 'use'], style: 'glint', matter: 'fine gravel, road dust and water drops',
      film: { hook: { key: 'Extreme low macro beside the wheel: tire tread and rim fill the frame, fine gravel and water drops are ALREADY flying off the tire toward the lens.', act: 'The wheel spins fast, tread blurs, gravel and drops shoot past the lens with true weight; the camera glides forward along the rim and the drivetrain flashes by.' },
        rise: { key: 'The complete bicycle enters from the left at an angle, still slightly motion-blurred at the wheels, frame tube sharp.', act: 'The product rolls into frame in one smooth movement and turns its side to the camera; light runs along the frame from fork to rear wheel.' },
        land: { key: 'Hero frame. The complete product stands still in perfect side view on its real support, whole silhouette visible at true proportions.', act: 'The wheels make their last slow turn and stop; dust settles on the ground, the edge light along the frame brightens. Camera locked.' } } },
    furniture: { ko: '의자·가구', big: true, re: /의자|소파|테이블|책상|침대|선반|수납|가구|커튼/, place: 'a beautiful, lived-in Korean apartment with daylight', scale: 'full size; a chair is about 80 cm tall with the seat at 45 cm',
      truth: 'number, angle and thickness of legs, joints, armrests, back shape, upholstery seams and wood grain direction; all legs stand on the floor', need: ['whole', 'angle', 'detail', 'use'], style: 'fall', matter: 'wood shavings, sawdust and threads of the upholstery fabric',
      film: { hook: { key: 'Extreme macro of the key joint or upholstery edge: wood shavings and fine dust are ALREADY falling through a beam of light onto it.', act: 'Shavings and dust fall and bounce on the surface, the light beam sweeps along grain and seam, the camera follows the edge.' },
        rise: { key: 'The complete product in three-quarter back view on a dark studio floor, long soft highlights along its contour.', act: 'The product rotates on its own axis by about 120 degrees until it faces the camera, light rolling over every curve, and stops precisely.' },
        land: { key: 'Hero frame. The complete product stands on the floor in {place}, whole silhouette visible.', act: 'Morning light moves across the floor and climbs up the product, a curtain moves slightly, dust floats in the light. Camera almost locked.' } } },
    camp: { ko: '텐트·캠핑', big: true, re: /텐트|타프|침낭|캠핑|랜턴|배낭|아웃도어|매트|화로/, place: 'a quiet mountain meadow or lakeside at blue hour', scale: 'full size; a tent for two is about 210 x 140 cm and 110 cm tall',
      truth: 'number and curve of the poles, door and window positions, seam lines, guy lines and pegs, fabric color panels; it is pitched taut on real ground', need: ['whole', 'angle', 'detail', 'state', 'parts', 'use'], style: 'fall', matter: 'rain drops, pine needles and grass',
      film: { hook: { key: 'Extreme macro of the taut fabric and one seam: big rain drops are ALREADY hitting it, bursting and beading.', act: 'Heavy drops hit the fabric, burst, bead and run off; the fabric trembles and stays dry; the camera slides along the seam.' },
        rise: { key: 'The complete pitched product in {place}, dark, grass moving behind it.', act: 'A warm lamp switches on inside and the whole product glows from within; grass moves in the wind, fabric breathes slightly.' },
        land: { key: 'Hero frame. The complete product in {place}, whole silhouette visible, glowing softly, generous calm sky.', act: 'Wind calms, the grass behind the product stands still, the inner glow brightens slightly. Camera almost locked.' } } },
    fashion: { ko: '패션·잡화', re: /가방|신발|운동화|옷|셔츠|티셔츠|바지|자켓|코트|모자|지갑|시계|주얼리|반지|목걸이|안경|벨트|양말/, place: 'a city street or a sunlit room', scale: 'true wearable size',
      truth: 'cut, stitching, pattern repeat, hardware, sole and strap shape, logo position', need: ['whole', 'angle', 'detail', 'use'], fit: ['hero', 'life', 'macro', 'mono', 'float', 'bind', 'm_look', 'm_floor'], off: ['water', 'bubble', 'lab', 'pour', 'texture', 'ingredient'], style: 'glint', matter: 'threads and fine dust in the light' },
    living: { ko: '생활용품·기타', re: /./, place: 'the real place where it is used every day', scale: 'as given', truth: 'silhouette, number of parts, lid, handle and joint shapes, logo and printed text', need: ['whole', 'angle', 'detail', 'package'], fit: ['hero', 'life', 'mood', 'macro', 'pedestal', 'season', 'flatlay', 'hand'], ok: ALL_SMALL, style: 'fall' },
  };
  /* ---------- 상세페이지 8컷: 목적을 고정하고, 컨셉은 제품군에 맞게 ---------- */
  const PURPOSES = {
    hero:    { ko: '대표 히어로', msg: '무엇인지 한눈에', en: 'KEY VISUAL: one glance must tell what the product is. The whole product and its name are the clear hero.' },
    life:    { ko: '라이프스타일', msg: '내 생활에 놓인 모습', en: 'LIFESTYLE: show the product living in the real place where it is used. The place tells who it is for.' },
    detail:  { ko: '핵심 디테일', msg: '가까이 봐야 아는 완성도', en: 'KEY DETAIL: show the one construction detail that proves quality, exactly as in the close-up reference.' },
    use:     { ko: '사용 장면', msg: '이렇게 써요', en: 'IN USE: the exact moment of real use, correct grip and correct product-to-body size.' },
    size:    { ko: '구성·크기 비교', msg: '받는 것과 실제 크기', en: 'CONTENTS AND TRUE SIZE: show only the parts seen in the references, laid out so that true size is easy to judge. Never invent an accessory and never print numbers.' },
    texture: { ko: '소재·질감', msg: '손에 닿는 느낌', en: 'MATERIAL: the viewer must almost feel the surface. Light explains the material; a different part or distance than a normal close-up.' },
    mood:    { ko: '분위기 확장', msg: '브랜드의 분위기', en: 'BRAND WORLD: widen the mood around the product; the product may be smaller but still readable.' },
    end:     { ko: '마무리·CTA', msg: '마지막으로 기억할 한 장', en: 'CLOSING SHOT: calm and confident, the complete product at rest. Keep one large quiet area for a headline and button that a designer adds later. Do not draw any text or button.' },
  };
  // 목적마다 쓸 컨셉 후보. 앞이 기본
  const SET8 = {
    beauty:    { hero: ['mono', 'hero'], life: ['life'], detail: ['macro'], use: ['m_hands', 'hand'], size: ['pack', 'flatlay'], texture: ['texture', 'ingredient'], mood: ['water', 'mood', 'nature'], end: ['pedestal', 'gift'] },
    food:      { hero: ['hero', 'pop'], life: ['life'], detail: ['macro'], use: ['hand', 'm_hands'], size: ['pack', 'flatlay'], texture: ['ingredient'], mood: ['season', 'mood'], end: ['pedestal', 'mono'] },
    device:    { hero: ['hero', 'mono'], life: ['life'], detail: ['macro'], use: ['m_look', 'hand'], size: ['set', 'flatlay'], texture: ['noir'], mood: ['mood', 'pop'], end: ['pedestal', 'mono'] },
    fashion:   { hero: ['hero', 'mono'], life: ['m_look', 'life'], detail: ['macro'], use: ['m_pose', 'hand'], size: ['flatlay', 'pack'], texture: ['bind', 'noir'], mood: ['mood', 'float'], end: ['pedestal', 'mono'] },
    living:    { hero: ['hero', 'mono'], life: ['life'], detail: ['macro'], use: ['hand', 'm_hands'], size: ['set', 'flatlay'], texture: ['noir', 'ingredient'], mood: ['mood', 'nature'], end: ['pedestal', 'season'] },
    furniture: { hero: ['hero', 'mono'], life: ['life'], detail: ['macro'], use: ['m_look', 'm_floor'], size: ['set', 'pop'], texture: ['noir'], mood: ['mood', 'season'], end: ['pedestal'] },
    camp:      { hero: ['hero', 'pop'], life: ['life'], detail: ['macro'], use: ['m_look', 'm_floor'], size: ['set', 'pack'], texture: ['noir'], mood: ['nature', 'season'], end: ['pedestal', 'mood'] },
    bike:      { hero: ['hero', 'pop'], life: ['life'], detail: ['macro'], use: ['m_look', 'm_floor'], size: ['set', 'mono'], texture: ['noir'], mood: ['mood', 'nature'], end: ['pedestal', 'season'] },
  };
  // 제품군별 배경·빛 우선순위와 소품·주의점 (CutPlan 의 배경·빛 이름)
  const DIR = {
    beauty:    { bg: ['tonal', 'pale', 'cream', 'water'], light: ['through', 'halo', 'strip'], prop: 'at most two: the real ingredient, water or a real bathroom object', care: 'no before/after, no changed skin condition, no medical look; liquid color and fill level as in the reference', ko: '투명한 빛 · 원료와 물 · 전후 비교와 의료 느낌 금지' },
    food:      { bg: ['cream', 'warm', 'linen', 'stone'], light: ['window', 'rake', 'sun'], prop: 'only ingredients that are really in it, a plain dish or board', care: 'portion, filling and color as in the reference; never add toppings that are not included', ko: '창가 빛 · 실제 원재료만 · 양과 속재료 부풀리기 금지' },
    device:    { bg: ['silver', 'black', 'deep', 'room'], light: ['strip', 'spot', 'rake'], prop: 'at most one everyday object for scale', care: 'ports, buttons and screen exactly as in the reference; no invented interface, sparks or performance effects', ko: '긴 띠 빛 · 크기 비교 소품 1개 · 가짜 화면과 성능 효과 금지' },
    fashion:   { bg: ['contrast', 'silver', 'warm', 'linen'], light: ['sun', 'window', 'flash'], prop: 'clothing of the wearer or one real chair or bench', care: 'pattern repeat, stitching, hardware count and logo position unchanged; true wearable size', ko: '또렷한 그림자 · 봉제선·장식 개수 유지 · 착용 크기 유지' },
    living:    { bg: ['linen', 'room', 'cream', 'side'], light: ['window', 'sun', 'halo'], prop: 'things that really stand next to it at home', care: 'true size against known objects; show no effect that was not confirmed', ko: '집 안 햇빛 · 실제로 옆에 두는 물건 · 확인 안 된 효과 금지' },
    furniture: { bg: ['room', 'linen', 'stone', 'cream'], light: ['window', 'rake', 'sun'], prop: 'one rug, plant or book at true size', care: 'legs, joints and proportions unchanged; all legs touch the floor', ko: '방 안 낮은 햇빛 · 소품 1개 · 다리 수와 비율 유지' },
    camp:      { bg: ['green', 'sky', 'night', 'stone'], light: ['rake', 'through', 'spot'], prop: 'one real camping item at true size', care: 'pole count, seams and panels unchanged; no fire near fabric', ko: '새벽·해질녘 야외 · 폴대와 봉제선 유지 · 천 옆 불 금지' },
    bike:      { bg: ['room', 'sky', 'stone', 'silver'], light: ['sun', 'rake', 'strip'], prop: 'none, or a helmet at true size', care: 'spokes, chain and cables complete; it is supported believably; riders wear a helmet', ko: '이른 아침 길 · 바퀴살과 체인 유지 · 타는 사람은 헬멧' },
  };
  // 이 제품의 8컷. 사진이 없어 증명할 수 없는 컷은 컨셉을 바꾸고, 그래도 안 되면 shoot(실제 촬영)로 표시
  function set8(kind, photos = [], size = '', choice = {}, allow = null) {
    const K = SET8[kind] ? kind : 'living', have = new Set(photos.map(p => p.role)), NEED = { pack: 'package', set: 'parts' }, used = new Set();
    return Object.keys(PURPOSES).map(id => { const all = SET8[K][id], A = Object.fromEntries(all.map(c => [c, allow ? allow(c, id) : { ok: true }])), can = all.filter(c => A[c].ok && (!NEED[c] || have.has(NEED[c]))), pickC = can.includes(choice[id]) ? choice[id] : can.find(c => !used.has(c) && !A[c].off) || can.find(c => !used.has(c)) || can[0]; used.add(pickC);
      const no = !can.length && all.map(c => A[c]).find(a => !a.ok), risky = pickC && A[pickC].risk ? A[pickC] : null, why = no ? no.why : id === 'size' ? !pickC ? '구성품 사진이 있어야 해요' : !size ? '실제 크기를 적어야 해요' : '' : id === 'detail' && photos.length && !have.has('detail') ? '디테일 사진이 없어서 지어낼 수 있어요' : ''; return { id, ...PURPOSES[id], concept: pickC || all[0], options: can.length ? can : all, shoot: why, block: !!no, risk: risky ? risky.why : '', hold: !!(risky && risky.off), blocked: all.filter(c => !A[c].ok).map(c => ({ id: c, why: A[c].why })) }; });
  }
  const BIG_USE = { key: '{model} is really using the {type} in {place}, whole body in frame at correct relative size, caught in the middle of a natural movement; the product is complete, sharp and unobstructed.', act: '{model} continues the natural movement of using the {type} with real weight and balance; hair and clothes move, the product reacts physically correctly and never changes shape.' };
  for (const k of Object.values(KINDS)) if (k.big) { k.film.wear = k.film.grab = BIG_USE; k.film.glide = k.film.hook; k.film.spin = k.film.rise; k.film.bloom = k.film.land; k.fit = BIG_FIT; k.scene = { ...BIG, ...k.scene }; k.only = new Set([...BIG_FIT, ...BIG_OK]); }
  const guessKind = text => { const t = String(text || '').trim(); return !t ? 'living' : Object.keys(KINDS).find(k => KINDS[k].re.test(t)) || 'living'; };
  // 이 제품에 안 어울리는 컨셉인지 (고를 수는 있게 두고 표시만)
  const unfit = (kind, id) => { const k = KINDS[kind] || KINDS.living; return id !== 'custom' && (k.only ? !k.only.has(id) : (k.off || []).includes(id)); };

  /* ---------- 컷마다 필요한 사진만 골라 보냄 (관계없는 사진은 헷갈리게 하고 비용도 늘림) ---------- */
  const NEEDS = { macro: ['detail', 'whole', 'bare', 'angle'], pack: ['whole', 'package', 'angle', 'detail'], set: ['whole', 'parts', 'package', 'detail', 'angle'], flatlay: ['whole', 'top', 'parts', 'package', 'angle', 'detail'], texture: ['whole', 'top', 'detail'], kitsch: ['whole', 'top', 'angle'], hand: ['whole', 'use', 'angle', 'detail'] };
  const DEF = ['whole', 'angle', 'bare', 'detail', 'state'], PERSON = ['whole', 'use', 'bare', 'angle', 'detail', 'state'];
  function pick(photos, id, max = 8) {
    const order = NEEDS[id] || (/^m_|^person$/.test(id) ? PERSON : DEF), L = photos.map((p, i) => ({ p, r: order.indexOf(p.role || 'angle'), i })).filter(x => x.r >= 0 || x.i === 0);
    // 전체 사진은 늘 1장 이상, 나머지는 역할 순서대로 골고루
    const main = L.find(x => x.p.role === 'whole') || L[0], rest = L.filter(x => x !== main), out = main ? [main] : [], by = {};
    rest.forEach(x => (by[x.r] = by[x.r] || []).push(x));
    const q = Object.keys(by).sort((a, b) => a - b).map(k => by[k]);
    while (out.length < max && q.some(a => a.length)) q.forEach(a => { if (a.length && out.length < max) out.push(a.shift()); });
    return out.map(x => x.p);
  }
  function refText(list) {
    if (!list.length) return '';
    const roles = new Set(list.map(p => p.role || 'angle')), single = list.length === 1;
    return ['REFERENCE PHOTOS of the one real product, in the order attached. Combine them into one consistent three-dimensional understanding before composing:',
      ...list.map((p, i) => `- image ${i + 1}: ${(ROLES[p.role] || ROLES.angle).en}${p.note ? ` — note: ${p.note}` : ''}`),
      `Backgrounds, tables, hands and lighting in these photos are not part of the product. ${single ? 'Only one side is known: keep the camera within about 10 degrees of that view and show no unseen side.' : 'If a side, part or text appears in no photo, do not invent it: turn the product so that a known side faces the lens, or let shadow, depth of field or the crop hide it.'}${roles.has('package') ? ' Never print the package artwork onto the product.' : ''}`].join('\n');
  }
  function facts(kind, info = {}) {
    const k = KINDS[kind] || KINDS.living;
    return [`TRUE SIZE: ${info.size || k.scale}. Everything around it obeys that size.`, `MUST BE EXACT: ${k.truth}.`, ...(info.facts ? [`CONFIRMED STRUCTURE (from the photos and the client, may be in Korean): ${info.facts}`] : [])].join('\n');
  }
  const missing = (kind, photos) => { const have = new Set(photos.map(p => p.role)); return (KINDS[kind] || KINDS.living).need.filter(r => !have.has(r) && r !== 'package').map(r => ROLES[r].ko); };

  /* ---------- AI 분석에 덧붙이는 규칙 (서버·브라우저 같은 문장) ---------- */
  const RULES = `

여러 장의 사진은 한 제품의 전체·각도·디테일·패키지·구성품·사용 장면일 수 있습니다. 모두 맞춰 보고 하나의 제품으로 이해한 뒤 아래 필드도 답합니다.
- kind: 다음 중 하나만: ${Object.entries(KINDS).map(([k, x]) => `${k}(${x.ko})`).join(' / ')}. 괄호 앞의 영문만
- photos: 사진 순서대로 {role, shows} 배열. role은 다음 중 하나: ${Object.entries(ROLES).map(([k, x]) => `${k}(${x.ko})`).join(' / ')}. shows는 무엇이 보이는지 한국어 25자 이내
- facts: 연출할 때 틀리면 안 되는 구조를 한국어로 300자 이내. 개수·위치·재질·색·접히거나 열리는 방식처럼 사진에서 확인되는 것만. 추측은 쓰지 말 것
- matter: 영상에서 제품과 함께 움직이면 어울리는 실제 소재 한국어 짧은 구 (예: 카카오 가루와 부서진 초콜릿 조각)
- unseen: 어느 사진에도 안 보여서 추가 촬영이 필요한 부분 한국어 짧은 구. 없으면 ""`;
  const SCHEMA = { kind: { type: 'STRING' }, facts: { type: 'STRING' }, matter: { type: 'STRING' }, unseen: { type: 'STRING' }, photos: { type: 'ARRAY', items: { type: 'OBJECT', properties: { role: { type: 'STRING' }, shows: { type: 'STRING' } } } } };
  const s = (v, n) => typeof v === 'string' ? v.trim().slice(0, n) : '';
  const normalize = d => ({ kind: KINDS[d.kind] ? d.kind : guessKind(d.category), facts: s(d.facts, 500), matter: s(d.matter, 60), unseen: s(d.unseen, 80), photos: (Array.isArray(d.photos) ? d.photos : []).map(p => ({ role: p && ROLES[p.role] ? p.role : '', shows: s(p && p.shows, 40) })) });

  /* ---------- 화면: 사진 카드의 역할 선택 ---------- */
  const esc = t => String(t || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const roleUI = p => `<div class="nk-role"><select data-role aria-label="사진 역할">${Object.entries(ROLES).map(([k, r]) => `<option value="${k}" ${k === p.role ? 'selected' : ''}>${r.ko}</option>`).join('')}</select><input data-note maxlength="40" placeholder="메모 (예: 접었을 때)" value="${esc(p.note)}" aria-label="사진 메모"></div>`;
  function bindRole(box, p, done) { const r = box.querySelector('[data-role]'), n = box.querySelector('[data-note]'); if (r) r.onchange = () => { p.role = r.value; p.touched = true; done(); }; if (n) n.onchange = () => { p.note = n.value.trim(); p.noted = true; done(); }; }
  // 분석 결과를 사진에 적용 (직접 고른 역할·메모는 그대로)
  function applyRoles(photos, an) { an.photos.forEach((a, i) => { const p = photos[i]; if (!p) return; if (a.role && !p.touched) p.role = a.role; if (a.shows && !p.noted) p.note = a.shows; }); if (photos.length && !photos.some(p => p.role === 'whole')) photos[0].role = 'whole'; }
  const kindOptions = sel => `<option value="">자동 (제품 종류로 판단)</option>` + Object.entries(KINDS).map(([k, x]) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${x.ko}</option>`).join('');
  return { PURPOSES, SET8, DIR, set8, MAX, ROLES, KINDS, guessRole, guessKind, unfit, pick, refText, facts, missing, RULES, SCHEMA, normalize, roleUI, bindRole, applyRoles, kindOptions };
});
