/* ============================================================
   guard.js — 연출 스튜디오 공통 안전 규칙 (서버 테스트·화면 공용)
   입력 감지(화면·올려 둔 기기·가려진 부분) → 만들어도 되는 컷 결정 → 모든 프롬프트 끝에 붙는 금지 규칙
   → 만든 뒤 오류 유형별 자동 탈락 → 탈락 사유를 기록으로 쌓아 다음 프롬프트와 컷 허용에 다시 씀
   · "학습"은 AI 모델을 다시 훈련하는 것이 아니라 기록이 규칙으로 쌓이는 방식
   · 기록은 이 브라우저(localStorage)에 쌓임. 모두에게 적용하려면 저장한 파일을 저장소의 lessons.json 에 합침
   ============================================================ */
(function (root, make) { const m = make(); if (typeof module === 'object' && module.exports) module.exports = m; else root.Guard = m; })(typeof self !== 'undefined' ? self : this, () => {
  /* ---------- 오류 유형 ---------- ask: AI 채점에게 묻는 말 · again: 다시 나오지 않게 프롬프트에 넣는 말 */
  const ERR = {
    digits: { ko: '화면에 숫자·글자를 지어냄', fix: '화면을 끈 상태로 다시 만들고 실제 화면은 "실제 화면 합성"으로 넣으세요', ask: 'any lit digit, letter, icon or interface on a screen, clock or display of the product or of a device placed on it', again: 'digits, letters or icons appeared on a display. Every display must be switched off and empty' },
    cradle: { ko: '기기를 빼고 거치대 모양을 지어냄', fix: '기기 없이 찍은 원본 사진을 넣거나, 기기를 그대로 둔 컷으로 바꾸세요', ask: 'a device that rests on the product in image 1 is missing in image 2, so that an invented empty stand, cradle or pad is visible', again: 'a resting device was removed and an empty stand was invented. Every device stays exactly where it is in the reference' },
    prop:   { ko: 'AI 느낌 소품 (아치·구체·단상)', fix: '실제 공간 소품만 쓰는 컨셉으로 다시 만드세요', ask: 'arches, spheres, podiums, plinths, pedestals, steps, floating shapes or other abstract set geometry that would not exist in a real room', again: 'arches, spheres or podiums appeared. Only a real room and real everyday objects are allowed' },
    hidden: { ko: '핵심 구성품이 가려지거나 빠짐', fix: '그 구성품이 보이는 각도의 원본 사진을 넣고 다시 만드세요', ask: 'a key component listed below is missing, covered, cropped out or clearly less visible than in image 1', again: 'a key component was covered or cropped out. All listed components are visible at once' },
    angle:  { ko: '원본과 다른 각도라 안 보이던 면을 지어냄', fix: '원본과 같은 각도로 다시 만들거나 그 각도의 사진을 넣으세요', ask: 'the camera direction differs from image 1 by clearly more than 10 degrees, or a side that image 1 does not show is visible', again: 'the camera left the reference angle and an unseen side was invented. Stay within 10 degrees of a reference photo' },
    effect: { ko: '연기·안개 같은 불필요한 효과', fix: '효과 없이 다시 만드세요', ask: 'smoke, fog, haze, steam, sparks, light trails, glowing waves or floating particles', again: 'smoke or haze appeared. The air is completely clear' },
    shape:  { ko: '제품 변형', fix: '원본과 다른 곳을 "틀리면 안 되는 구조"에 적고 다시 만드세요', ask: 'the product has a different shape, proportion, part count, port, button or color than in image 1', again: 'the shape or part count of the product changed. Copy it exactly' },
    mark:   { ko: '상표·글자 틀림', fix: '"라벨 보존"으로 만들거나 상표를 디자인에서 넣으세요', ask: 'a printed logo or label text is misspelled, changed or invented', again: 'printed text or a logo changed. Copy it letter by letter or leave it out of focus' },
    fact:   { ko: '사실 왜곡', fix: '확인되지 않은 부품·효과를 빼세요', ask: 'a feature, accessory, award or effect is shown that image 1 does not support', again: 'an unconfirmed feature was shown' },
    rights: { ko: '권리 문제', fix: '사용 권리를 확인하거나 다른 회사 상표가 안 보이게 하세요' },
    cost:   { ko: '확인 없이 쓴 비용', fix: '' },
  };
  const STRUCT = ['digits', 'cradle', 'prop', 'hidden', 'angle', 'effect'];

  /* ---------- 1. 입력 감지 ---------- */
  const RE = {
    screen: /시계|디스플레이|화면|액정|LCD|OLED|모니터|노트북|태블릿|스마트\s*(폰|워치)|휴대폰|워치|계기판|표시창|온도\s*표시/i,
    carrier: /무선\s*충전|충전\s*(기|대|독|도크|패드|스테이션|거치)|거치대|크래들|도크|홀더|받침\s*스탠드|(폰|태블릿|노트북|모니터|워치|이어폰)\s*(스탠드|받침)|맥\s*세이프|magsafe|charg(er|ing)|dock|cradle|phone\s*(stand|holder)/i,
  };
  const PARTS = [['휴대폰', /스마트폰|휴대폰|핸드폰|아이폰/], ['워치', /워치/], ['이어폰', /이어폰|이어버드|에어팟|버즈/], ['시계 화면', /알람\s*시계|시계\s*(화면|모듈)|캘린더|디스플레이/], ['램프', /램프|무드등|조명/], ['케이블', /케이블/], ['뚜껑', /뚜껑|캡\b/], ['손잡이', /손잡이/]];
  const PART_EN = { 휴대폰: 'the phone', 워치: 'the smartwatch', 이어폰: 'the earbud case', '시계 화면': 'the clock display', 램프: 'the lamp', 케이블: 'the cable', 뚜껑: 'the lid', 손잡이: 'the handle' };
  // 글이나 직접 고른 제품군으로 볼 때 기기를 올려 쓸 일이 없는 제품군. 이때만 '없음'이라고 자동으로 정함
  const PLAIN = /텀블러|머그|컵|물병|보온병|접시|그릇|냄비|프라이팬|도마|수저|칫솔|수건|비누|양말|신발|모자|인형|노트\s*패드|다이어리/;
  const NOCARRY = new Set(['beauty', 'food', 'bike', 'furniture', 'camp', 'fashion']);
  // carrier 는 셋: true(있음·추정 포함) / false(없음) / ask(확실하지 않음). hold = 기기 없는 원본 사진이 없고 '없음'이 아닌 상태 → 기기를 빼는 컷을 막음
  // kind: 제품군, sure: 그 제품군이 글·선택에서 나왔는지 (기본값이면 false)
  // o: { text, photos:[{role, lit}], screen:'auto|yes|no', carrier:'auto|yes|no', parts:[{t, s:'ok|part|none'}] }
  function detect(o = {}) {
    const t = String(o.text || ''), P = o.photos || [], roles = new Set(P.map(p => p.role)), lit = P.some(p => p.lit), pick = (v, a) => v === 'yes' ? true : v === 'no' ? false : a;
    const screen = pick(o.screen, RE.screen.test(t) || lit), carrier = pick(o.carrier, RE.carrier.test(t)), parts = o.parts || [], hidden = parts.filter(p => p.s !== 'ok').map(p => p.t), G = { screen, carrier, lit, parts, hidden, bare: roles.has('bare'), top: roles.has('top'), detail: roles.has('detail'), n: P.length, why: { screen: o.screen && o.screen !== 'auto' ? '직접 고름' : lit ? '사진에서 켜진 화면을 찾음' : RE.screen.test(t) ? `"${RE.screen.exec(t)[0]}"이 적혀 있음` : '', carrier: o.carrier && o.carrier !== 'auto' ? '직접 고름' : RE.carrier.test(t) ? `"${RE.carrier.exec(t)[0]}"이 적혀 있음` : '' } };
    G.ask = !carrier && o.carrier !== 'no' && !((o.sure && NOCARRY.has(o.kind) || PLAIN.test(t)) && !lit); G.hold = (carrier || G.ask) && !G.bare; if (carrier && o.carrier !== 'yes') G.why.carrier += ' · 추정';
    if (!carrier && !G.ask && o.carrier !== 'no') G.why.carrier = '제품군으로 판단';
    const W = G.warn = []; if (!P.length) return G;
    if (lit) W.push({ t: 'digits', m: P.some(p => p.lit && !p.off) ? '사진의 화면에 숫자·글자가 켜진 채로 보내요. 모든 컷에 같은 숫자가 따라 나올 수 있어요. 사진 아래 "화면 끄고 보내기"를 켜세요.' : '사진의 화면에 켜진 숫자·글자를 찾아서, 지운 사진으로 바꿔 보내요. 실제 화면은 만든 뒤에 합성해요.' });
    else if (screen) W.push({ t: 'digits', m: '화면이 있는 제품이에요. 화면은 꺼진 상태로 만들고, 실제 화면은 만든 뒤에 합성해요.' });
    if (G.ask && G.hold) W.push({ t: 'cradle', ask: true, m: ASK_CARRIER });
    if (carrier && !G.bare) W.push({ t: 'cradle', m: '기기를 올려 쓰는 제품인데 "기기 없이 찍은 사진"이 없어요. 기기를 빼거나 옮기는 컷은 막았어요. 사진을 넣고 역할을 "기기 없는 모습"으로 고르면 열려요.' });
    if (hidden.length) W.push({ t: 'hidden', m: `${hidden.join(', ')}: 사진에서 잘 안 보여요. 이 부분이 보이는 사진을 넣어야 해요. AI가 가려진 곳을 지어내지 않도록 원본에 보이는 만큼만 나오게 했어요.` });
    if (P.length === 1) W.push({ t: 'angle', m: '사진이 1장이라 모든 컷이 원본 각도에서 10도 안으로만 나와요. 다른 각도로 찍은 사진을 더 넣으면 그 각도도 쓸 수 있어요.' });
    return G;
  }
  const ASK_CARRIER = '이 제품 위에 휴대폰·워치·이어폰 같은 기기를 올려 쓰는지 확인이 필요해요. 위의 "기기를 올려 쓰나요"에서 있음이나 없음을 골라 주세요. 그전에는 기기를 빼거나 옮기는 컷을 막아 둬요.';
  const guessParts = t => PARTS.filter(([, re]) => re.test(String(t || ''))).map(([k]) => ({ t: k, s: 'ok' }));

  /* ---------- 2. 만들어도 되는 컷 ---------- */
  const TOP = new Set(['flatlay', 'texture', 'kitsch']);                 // 위에서 내려다보는 컷
  const MOVE = new Set(['hand', 'm_face', 'm_pose', 'm_hands', 'm_look', 'm_floor', 'float', 'bind', 'clamp', 'stack', 'lineup', 'pop', 'water', 'pour', 'gift', 'ingredient', 'set', 'pack', 'nature']);   // 들거나 눕히거나 옮기는 컷
  const PART = new Set(['macro']);
  const BAN = { bubble: '커다란 구체가 주인공이라 공통 금지 소품에 걸려요' };
  // → { ok, why, type, off(기록 때문에 기본으로 꺼 둠), risk }
  function allow(id, G, purpose, log) {
    const no = (type, why) => ({ ok: false, type, why });
    if (BAN[id]) return no('prop', BAN[id]);
    if (G && G.n) {
      if (TOP.has(id) && !G.top) return no('angle', '위에서 찍은 사진이 없어서 윗면을 지어내요');
      if (G.hold) {
        const A = '기기를 올려 쓰는 제품인지 먼저 확인해 주세요. ';
        if (MOVE.has(id)) return no('cradle', (G.ask ? A : '') + '기기를 빼거나 옮기는 컷이에요. 기기 없이 찍은 사진이 필요해요');
        if ((PART.has(id) || purpose === 'texture' || purpose === 'detail') && !G.detail) return no('cradle', (G.ask ? A : '') + '가까이 찍으면 기기에 가린 거치대를 지어내요. 디테일 사진이나 기기 없이 찍은 사진이 필요해요');
      }
    }
    const r = G && log ? risk(log, id, G) : null; return r ? { ok: true, off: r.n >= 3, risk: r, why: `비슷한 제품에서 "${ERR[r.type].ko}"로 ${r.n}번 탈락했어요` } : { ok: true };
  }

  /* ---------- 3. 모든 프롬프트 끝에 붙는 규칙 ---------- */
  const BAN_PROPS = ['arches', 'archways', 'spheres', 'orbs', 'podiums', 'plinths', 'pedestals', 'display steps', 'geometric cylinders', 'cones', 'cubes', 'floating shapes', 'abstract geometric blocks', 'torn-paper or swirl shapes'];
  const BAN_FX = ['smoke', 'fog', 'mist', 'haze', 'steam', 'sparks', 'light trails', 'lens flares', 'glowing waves', 'energy rings', 'floating particles', 'magic dust'];
  // 컷마다 프롬프트 본문에 그대로 적는 금지 목록 (한국어 + 영어). matter: 영상에서 고른 소재만 예외
  const BAN_KO = { prop: ['아치', '아치형 문', '구체', '공 모양 오브제', '단상', '전시용 좌대', '전시용 계단', '원기둥', '원뿔', '정육면체', '떠 있는 도형', '추상 기하 블록', '찢은 종이·소용돌이 모양'], fx: ['연기', '안개', '물안개', '뿌연 공기', '수증기', '불꽃', '빛줄기 궤적', '렌즈 플레어', '빛나는 물결', '에너지 고리', '떠다니는 입자', '반짝이 가루'] };
  const banText = () => `금지 소품: ${BAN_KO.prop.join(', ')}. 금지 효과: ${BAN_KO.fx.join(', ')}. 하나도 넣지 않는다 (제품 자체의 모양과 부품은 예외).\nNever include these PROPS: ${BAN_PROPS.join(', ')}. Never include these EFFECTS: ${BAN_FX.join(', ')}. None of these may appear anywhere in the image (the product's own shape and parts are not props), and none of these words may be written in it.`;
  const banNeg = () => [...BAN_PROPS, ...BAN_FX].join(', ');
  const REAL = {
    beauty: 'a bathroom shelf, a washbasin edge, a vanity table, a towel, a window sill', device: 'a bedside table, a desk, a shelf, a book, a notebook, a lamp, a curtain, the edge of a pillow', food: 'a kitchen counter, a cutting board, a plate, a napkin, a cafe table',
    bike: 'a street, a wall, a railing, a riverside path, a garage', furniture: 'a living room, a rug, a plant, a floor lamp, a window', camp: 'grass, soil, stones, trees, a camping chair, a wooden box', fashion: 'a chair, a coat rack, a mirror, a street, a staircase of a real building', living: 'a table, a shelf, a sink, a window sill, a cloth, a book',
  };
  const list = a => a.join(', ');
  // o: { kind, person, matter(영상에서 고른 소재), plate(배경만 만듦), log }
  function house(G = {}, o = {}) {
    const L = ['HOUSE RULES (checked on every image; they win over everything written above):'];
    if (!o.plate) {
      // like: 고객이 고른 참고 이미지의 구도를 따르는 컷. 제품이 눕거나 기울 수 있지만, 사진에 없는 면은 여전히 금지
      if (o.like) L.push('- VIEW: take camera height, framing, tilt and lying or standing pose from the LAYOUT REFERENCE. Show only product faces that a product photo shows: turn the known face to the lens and rotate it within the frame instead of inventing an unseen side.');
      else L.push('- VIEW: keep the camera direction of the reference photo within 10 degrees left, right, up or down. If several angles are attached, choose one of them. Never show a side that no reference shows. Vary distance, crop, light and place instead of the angle.');
      if (G.screen) L.push('- SCREENS: every screen, clock or display is switched OFF: plain black glass with one soft reflection. No digits, no letters, no icons, no battery symbol, no interface, even if a reference shows them. The real screen is added later by hand.');
      if (G.hold) L.push('- DEVICES: every device resting on the product in the reference stays in exactly the same place, pose and size. Never remove, lift, swap or add a device and never show an empty stand, pad or cradle: its shape is unknown.');
      if ((G.parts || []).length) L.push(`- KEY COMPONENTS that must all be in the frame and uncovered, unless the reference itself covers them: ${G.parts.map(p => PART_EN[p.t] || p.t).join(', ')}.${(G.hidden || []).length ? ` In the reference these are partly covered: ${G.hidden.map(t => PART_EN[t] || t).join(', ')}. Show them exactly as far as the reference does and invent nothing behind them.` : ''}`);
      if (o.like) L.forEach((t, k) => { if (/^- (SCREENS|DEVICES|KEY)/.test(t)) L[k] = t.replace(/the reference/g, 'our product photo'); });   // 여기서 말하는 기준은 참고 이미지가 아니라 제품 사진
    }
    if (o.like) L.push(`- PROPS AND AIR: only the kinds of props, surface and atmosphere that are clearly visible in the LAYOUT REFERENCE. If the reference does not show them, never add ${list([...BAN_PROPS, ...BAN_FX])}.`);
    else L.push(`- PROPS: a real place only. No ${list(BAN_PROPS)}. Allowed: things that really stand there, such as ${REAL[o.kind] || REAL.living}. At most two, at true size.`);
    if (!o.like) L.push(`- AIR AND EFFECTS: the air is completely clear. No ${list(BAN_FX)}.${o.matter ? ` The only thing that may move through the air is: ${o.matter}.` : ''}`);
    const p = past(o.log, G).filter(x => !o.like || !['angle', 'prop', 'effect'].includes(x.type)); if (p.length) L.push(`- THESE MISTAKES HAPPENED BEFORE, check each one before you finish: ${p.map((x, i) => `(${i + 1}) ${ERR[x.type].again}.`).join(' ')}`);
    return L.join('\n');
  }
  // 넣은 문장이 공통 규칙과 부딪히는지 (직접 쓴 프롬프트·컨셉 검사). "없이·no·never" 가 붙은 문장은 넘어감
  const LINT = [['prop', /\b(arch(es|way)?|spheres?|orbs?|podiums?|plinths?|pedestals?|cylinders?|geometric (forms?|blocks?|shapes?))\b|아치|구체|단상|기하\s*(구조|도형)|원기둥/i], ['effect', /\b(smoke|fog|mist|haz[ey]|steam|sparks?|light trails?|particles)\b|연기|안개|스모크|불꽃|입자/i], ['digits', /\b(clock (shows|reads)|display (shows|reads)|digits? (show|read)|screen (shows|displays) (?!only|a plain|an abstract|nothing))|\d{1,2}:\d{2}|숫자가\s*(보이|켜)|화면에\s*(시간|숫자)/i], ['angle', /\b(overhead|top[- ]down|bird'?s[- ]eye|from (behind|below)|worm'?s[- ]eye)\b|위에서\s*(내려|본)|뒷면|뒤에서\s*본/i]];
  const lint = t => { const out = {}; String(t || '').split(/[.\n;]+/).forEach(s => { if (/\b(no|not|never|without|avoid|don't)\b|없이|금지|빼고|말\s*것/i.test(s)) return; LINT.forEach(([k, re]) => { const m = re.exec(s); if (m && !out[k]) out[k] = m[0]; }); }); return Object.entries(out).map(([type, word]) => ({ type, word, m: `"${word}"은 공통 규칙(${ERR[type].ko})과 부딪혀요. 규칙이 이겨요` })); };

  /* ---------- 4. 만든 뒤 검사 ---------- */
  // 어두운 면 안에 갇힌 밝은 조각이 셋 이상이면 켜진 화면으로 봄. px: { data, width, height } → { box, holes:[…], share } | null
  function litScreen(px) {
    const { data: d, width: w, height: h } = px, N = w * h, dark = new Uint8Array(N), lum = i => d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11;
    for (let i = 0; i < N; i++) dark[i] = d[i * 4 + 3] > 200 && lum(i) < 48 && Math.max(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]) - Math.min(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]) < 40 ? 1 : 0;
    const lab = new Int32Array(N), st = new Int32Array(N); let id = 0, best = null;
    const flood = (s, ok, mark, box) => { let n = 0, c = 0; st[n++] = s; mark[s] = id; while (n) { const p = st[--n], x = p % w, y = p / w | 0; c++; if (x < box[0]) box[0] = x; if (x > box[2]) box[2] = x; if (y < box[1]) box[1] = y; if (y > box[3]) box[3] = y; if (x && !mark[p - 1] && ok(p - 1)) { mark[p - 1] = id; st[n++] = p - 1; } if (x < w - 1 && !mark[p + 1] && ok(p + 1)) { mark[p + 1] = id; st[n++] = p + 1; } if (y && !mark[p - w] && ok(p - w)) { mark[p - w] = id; st[n++] = p - w; } if (y < h - 1 && !mark[p + w] && ok(p + w)) { mark[p + w] = id; st[n++] = p + w; } } return c; };
    for (let i = 0; i < N; i++) if (dark[i] && !lab[i]) {
      id++; const b = [w, h, 0, 0], area = flood(i, p => dark[p], lab, b), bw = b[2] - b[0] + 1, bh = b[3] - b[1] + 1; if (area < N * .003 || bw < 14 || bh < 14 || bw * bh > N * .4 || bw / bh > 6 || bh / bw > 6) continue;
      // 바깥과 이어진 곳을 빼면 안에 갇힌 조각만 남음
      const me = id, W2 = bw + 2, H2 = bh + 2, out = new Uint8Array(W2 * H2), q = [0]; out[0] = 1; const isD = (x, y) => x > 0 && y > 0 && x <= bw && y <= bh && lab[(y - 1 + b[1]) * w + x - 1 + b[0]] === me;
      while (q.length) { const p = q.pop(), x = p % W2, y = p / W2 | 0; [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].forEach(([a, c]) => { if (a < 0 || c < 0 || a >= W2 || c >= H2) return; const k = c * W2 + a; if (!out[k] && !isD(a, c)) { out[k] = 1; q.push(k); } }); }
      const seen = new Uint8Array(W2 * H2), holes = []; let inA = 0, lit = 0;
      for (let y = 1; y <= bh; y++) for (let x = 1; x <= bw; x++) { const k = y * W2 + x; if (out[k] || seen[k] || isD(x, y)) continue; const qq = [k], px2 = []; seen[k] = 1; let br = 0; while (qq.length) { const p = qq.pop(); const X = p % W2, Y = p / W2 | 0, g = (Y - 1 + b[1]) * w + X - 1 + b[0]; px2.push(g); br = Math.max(br, lum(g)); [p - 1, p + 1, p - W2, p + W2].forEach(z => { const zx = z % W2, zy = z / W2 | 0; if (!seen[z] && !out[z] && !isD(zx, zy)) { seen[z] = 1; qq.push(z); } }); } inA += px2.length; if (br > 120 && px2.length > 1) { holes.push(px2); lit += px2.length; } }
      const share = lit / (area + inA), solid = (area + inA) / (bw * bh); if (holes.length >= 3 && share > .012 && share < .42 && solid > .6 && (!best || holes.length > best.holes.length)) best = { box: b, holes, share };
    }
    return best;
  }
  // 켜진 숫자를 둘레의 어두운 색으로 덮음 (px.data 를 바꿈)
  function blank(px, s) { const { data: d, width: w, height: h } = px, m = new Uint8Array(w * h), r = Math.max(1, Math.round(Math.max(w, h) / 500)); s.holes.forEach(H => H.forEach(p => { const x = p % w, y = p / w | 0; for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const X = x + a, Y = y + b; if (X >= s.box[0] && X <= s.box[2] && Y >= s.box[1] && Y <= s.box[3]) m[Y * w + X] = 1; } })); let R = 0, G = 0, B = 0, n = 0; for (let y = s.box[1]; y <= s.box[3]; y++) for (let x = s.box[0]; x <= s.box[2]; x++) { const i = (y * w + x) * 4; if (!m[y * w + x] && d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11 < 40) { R += d[i]; G += d[i + 1]; B += d[i + 2]; n++; } } n = n || 1; for (let i = 0; i < m.length; i++) if (m[i]) { d[i * 4] = R / n; d[i * 4 + 1] = G / n; d[i * 4 + 2] = B / n; } return px; }
  // AI 채점에 붙이는 질문. 이미지마다 유형 이름만 돌려받음
  const askTypes = G => Object.keys(ERR).filter(k => ERR[k].ask && !(k === 'digits' && !G.screen) && !(k === 'cradle' && !G.hold) && !(k === 'hidden' && !(G.parts || []).length));
  const reviewAsk = (types, parts = []) => types.length ? ['Also check for these errors in image 2. In "errors" list only the ids that you can clearly see, with "where" as a few words. Empty list if none.', ...types.filter(k => ERR[k] && ERR[k].ask).map(k => `- ${k}: ${ERR[k].ask}`), ...(parts.length ? [`Key components: ${parts.map(p => String(PART_EN[p] || p).replace(/[\u0000-\u001f]+/g, ' ').slice(0, 30)).slice(0, 12).join(', ')}.`] : [])].join('\n') : '';
  const readErrors = (a, types) => { const seen = new Set(); return (Array.isArray(a) ? a : []).map(e => ({ type: e && e.type, where: String(e && e.where || '').slice(0, 80) })).filter(e => types.includes(e.type) && !seen.has(e.type) && seen.add(e.type)); };

  /* ---------- 5. 학습 기록 ---------- {id, at, type, concept, purpose, kind, screen, carrier, src:'auto|ai|human|report', n, note} */
  const s = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f<>]+/g, ' ').trim().slice(0, n);
  const entry = e => e && ERR[e.type] && e.type !== 'cost' ? { id: s(e.id, 60) || `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`, at: s(e.at, 10), type: e.type, concept: s(e.concept, 20), purpose: s(e.purpose, 20), kind: s(e.kind, 20), screen: !!e.screen, carrier: !!e.carrier, src: ['auto', 'ai', 'human', 'report'].includes(e.src) ? e.src : 'human', n: Math.max(1, Math.min(99, Math.round(+e.n) || 1)), note: s(e.note, 120) } : null;
  const merge = (...L) => { const m = new Map(); L.flat().forEach(x => { const e = entry(x); if (e && (x.id || !m.has(e.id))) m.set(e.id, e); }); return [...m.values()].slice(-600); };
  // 이 제품과 비슷한 상황에서 나온 기록만
  const near = (e, G) => e.type === 'digits' ? !!G.screen : e.type === 'cradle' ? !!G.carrier && !G.bare : true;
  const count = L => L.reduce((t, e) => t + e.n, 0);
  function past(log, G) { const by = {}; (log || []).filter(e => near(e, G || {}) && ERR[e.type].again).forEach(e => { by[e.type] = (by[e.type] || 0) + e.n; }); return Object.entries(by).map(([type, n]) => ({ type, n })).sort((a, b) => b.n - a.n).slice(0, 6); }
  // 같은 컨셉이 비슷한 제품에서 같은 이유로 2번 넘게 떨어졌으면 알림, 3번이면 기본으로 꺼 둠
  function risk(log, concept, G) { const by = {}; (log || []).filter(e => e.concept === concept && STRUCT.includes(e.type) && near(e, G) && e.screen === !!G.screen && e.carrier === !!G.carrier).forEach(e => { by[e.type] = (by[e.type] || 0) + e.n; }); const top = Object.entries(by).sort((a, b) => b[1] - a[1])[0]; return top && top[1] >= 2 ? { type: top[0], n: top[1] } : null; }
  const KEY = 'vm_lessons_v1';
  const load = () => { try { return merge(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch (e) { return []; } }, save = L => { try { localStorage.setItem(KEY, JSON.stringify(L.slice(-400))); return true; } catch (e) { return false; } };
  return { BAN_KO, BAN_PROPS, BAN_FX, banText, banNeg, ERR, STRUCT, RE, PART_EN, TOP, MOVE, BAN, REAL, detect, guessParts, allow, house, lint, litScreen, blank, askTypes, reviewAsk, readErrors, entry, merge, past, risk, count, load, save };
});
