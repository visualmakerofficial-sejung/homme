/* ============================================================
   video.js — 3~5초 제품 필름 (제품 사진 → 첫 장면 → 실제 AI 영상 → 자막·전환·소리 편집)
   · 구성: 후킹(소재가 움직이는 매크로) → 제품 등장·사용 → 이름이 읽히는 마지막 장면
   · 정지 이미지를 밀고 확대하는 가짜 움직임은 쓰지 않음. 만든 영상도 '카메라만 움직임'이면 표시
   · 모든 유료 생성은 금액 확인 뒤에만 실행
   기준: criteria.js 의 VIDEO (대표 장면에서 확인한 것 seen / 광고 문법으로 보충한 추정 guess)
   ============================================================ */
(() => {
  const el = id => document.getElementById(id);
  const { today, safeName, loadImg, fileToDataURL, toast, prepCutout, pickColors, makeZip, dataURLBytes, escapeHtml } = VM;
  const v = id => { const e = el(id); return e ? e.value.trim() : ''; }, U = Pricing.usd;

  /* ---------------- 스타일: 어떤 소재가 어떤 빛 속에서 움직이나 ---------------- */
  const STYLES = {
    powder: { name: '파우더 임팩트', d: '가루가 터지고 흩어지는 매크로. 색조·분말·식품', mat: 'pressed pigment that breaks into crumbs, grains and fine dust', join: 'cut',
      look: 'near-monochrome world in the exact color of the material and product; low hard light from the side-back so every grain is lit and throws a shadow, dust glowing in the beam', caps: 'burst' },
    glint:  { name: '빛 · 광택', d: '어둠 속에서 금속·유리·보석이 번쩍이는 매크로', mat: 'tiny bright flares and one moving bar of light', join: 'flash',
      look: 'almost black-and-silver world with raw mineral or brushed texture around the product; one tiny hard light source so edges and facets flash bright against deep darkness', caps: 'glint' },
    fall:   { name: '소재 낙하', d: '원두·곡물·부품이 떨어지고 튀어 오름. 가전·식품·도구', mat: 'solid pieces that drop, collide, bounce and roll', join: 'cut',
      look: 'warm charcoal world, matte dark surfaces and one natural material; a long soft strip light from above drawing clean edges, pieces in crisp focus as they pass the light', caps: 'fall' },
    liquid: { name: '액체 · 스플래시', d: '물·오일·제형이 감기고 튀는 매크로. 스킨케어·음료', mat: 'clear or product-colored liquid with beads, sheets and a crown splash', join: 'dissolve',
      look: 'one luminous hue taken from the product; strong backlight passing through the liquid so it glows, dark refracted rims, crisp white highlights', caps: 'liquid' },
  };
  /* ---------------- 컷 ----------------
     role: hook(후킹) · show(등장·장점) · use(사람) · end(마지막) · one(원테이크)
     key: 첫 장면(정지 이미지) · act: 그 뒤에 실제로 일어나는 일 · speed: 편집 속도 */
  const M = b => b.materialEn, SHOTS = [
    { id: 'hook', role: 'hook', name: '소재 폭발', desc: '첫 프레임부터 소재가 터지거나 떨어지는 초근접', speed: 'snap',
      key: b => `Extreme macro, 100mm probe-lens closeness. A corner of the product surface fills the lower half, and ${M(b)} is ALREADY exploding or dropping onto it: a dense cluster frozen a split second after impact, big chunks and fine particles at many different depths, some razor sharp, some blurred right in front of the lens. Only a part of the product is visible, intriguing but recognizable by its edge and material.`,
      act: b => `0.0s: the impact is already under way. ${cap(M(b))} hits the surface hard, bursts outward toward the lens, bounces and scatters with true weight; then the last particles slow down, tumble and settle in extreme slow motion. The low camera glides a few centimetres forward through the flying particles, following one of them.` },
    { id: 'glide', role: 'hook', name: '빛이 훑는 매크로', desc: '빛 한 줄기가 질감을 깨우며 번쩍', speed: 'fast',
      key: b => `Extreme macro of the most beautiful edge of the product (bevel, cap thread, embossed letter, facet), resting against raw mineral or brushed texture, mostly in darkness, one tiny highlight just starting to burn at the edge.`,
      act: b => `A hard narrow light travels across the surface from left to right: micro-texture wakes up line by line, edges flare one after another into star-like glints, reflections slide over the curves, fine dust drifts through the beam. The camera arcs slightly around the edge as the light moves.` },
    { id: 'rise', role: 'show', name: '소재를 뚫고 등장', desc: '흩어진 소재 속에서 제품이 솟아 정면을 봄', speed: 'snap',
      key: b => `The product breaks through a bed of ${M(b)}: half emerged, tilted 20 degrees, pieces sliding off its shoulders and flying around it, seen from a very low camera close to the surface.`,
      act: b => `The product pushes up out of the ${M(b)} in one powerful movement, material pouring off its sides and tumbling away, and rotates about 60 degrees until its label faces the lens and it stops with a tiny settle. The camera stays low and pulls back just enough to keep it in frame.` },
    { id: 'spin', role: 'show', name: '회전 후 정지', desc: '제품이 빠르게 돌다 라벨이 보이는 각도에서 딱 멈춤', speed: 'snap',
      key: b => `The product stands on a dark turntable seen in three-quarter back view, its label turned away, long strip highlights along both edges, a thin trail of ${M(b)} lifted into the air by its rotation.`,
      act: b => `The product spins quickly one and a half turns around its vertical axis, highlights racing across its surface, dragging a swirl of ${M(b)} around it, then decelerates and locks exactly with the label facing the lens while the swirl keeps moving past it.` },
    { id: 'feature', role: 'show', name: '장점 한 동작', desc: '제품은 그대로, 빛·카메라·소재만 움직여 장점 하나를 보여줌', speed: 'real',
      key: b => `Close three-quarter view of the product standing upright and complete, label facing the lens; the part that explains "${b.benefit || 'its main quality'}" is nearest to the lens. ${cap(M(b))} is already moving beside it.`,
      act: b => `The product itself stays rigid, upright and in place. One single action explains "${b.benefit || 'its main quality'}": ${M(b)} passes along or meets the product with believable weight while one band of light travels across it and the camera arcs about 15 degrees around it. The backdrop light shifts slowly. Nothing about the product changes.` },
    { id: 'open', role: 'show', name: '열리는 순간', desc: '뚜껑·부품이 열리며 안이 드러남 (실패가 잦은 컷)', speed: 'fast', risky: true,
      key: b => `Close three-quarter top view of the product just before it is opened, the cap or lid loosened by a few millimetres, light leaking along the seam.`,
      act: b => `The cap or lid lifts off smoothly in one real mechanical motion and moves out of frame; a little ${M(b)} jumps from the opening and catches the light. The body of the product does not move or change.` },
    { id: 'grab', role: 'use', name: '손이 낚아챔', desc: '손이 들어와 제품을 집어 드는 한 동작', speed: 'snap', person: true,
      key: b => `The product stands on the set surrounded by a little ${M(b)}; one hand of {model} has just entered from the right, fingertips a few centimetres from the product, five correct fingers, natural nails, slight motion blur on the hand only.`,
      act: b => `The hand of {model} closes around the product in one quick confident move, lifts it and turns the label to the lens; ${M(b)} scatters from the surface where it stood. Real grip pressure, five fingers, fingertips never cover the name.` },
    { id: 'wear', role: 'use', name: '사용하는 사람', desc: '얼굴 가까이에서 쓰는 순간', speed: 'fast', person: true,
      key: b => `Tight beauty close-up of {model} using the {type} the way it is really used, caught in the middle of the gesture; the product is in the hand next to the face, label toward the lens, as sharp as the eyes. Luminous skin with visible pores and fine hairs, a few loose strands of hair.`,
      act: b => `{model} finishes the gesture of using the {type} in one fluid move, turns the face toward the light, eyes open to the lens, a breath and the start of a smile; hair and fabric move naturally. The product stays in frame, unchanged, label readable.` },
    { id: 'land', role: 'end', name: '착지 · 이름', desc: '제품이 내려앉고 소재가 가라앉으며 이름이 뜸', speed: 'real',
      key: b => `Hero frame. The product hangs two centimetres above the surface, perfectly upright, label facing the lens, sharp and readable, occupying the {side}; the last ${M(b)} hangs in the air around its base. A calm, darker empty area {space} is left free for a title.`,
      act: b => `The product drops the last two centimetres and lands with weight: a ring of ${M(b)} jumps from the surface around its base, falls back and settles; then everything is still and the edge light on the product slowly brightens. Camera almost locked, the label stays readable to the last frame. The title area stays empty.` },
    { id: 'bloom', role: 'end', name: '빛이 차오름 · 이름', desc: '어둠 속 제품에 빛이 켜지며 이름이 뜸', speed: 'real',
      key: b => `Hero frame. The product stands upright in near darkness on the {side}, only one thin rim light along its edge, label facing the lens, a few last pieces of ${M(b)} resting around the base. A calm empty dark area {space} is left free for a title.`,
      act: b => `The key light swells on: the label becomes fully readable, a glow opens on the backdrop right behind the product, long highlights run up its edges, fine particles drift down through the light and come to rest. Camera almost locked. The title area stays empty.` },
    { id: 'one5', role: 'one', name: '5초 원테이크', desc: '시선 고정 → 장점 → 제품 정지를 한 번에. 영상 1개 값', speed: 'real', beats: true,
      key: b => `Low macro view: ${M(b)} is ALREADY moving toward the lens, filling most of the frame; behind it the product stands upright, complete, slightly out of focus, label facing the lens. A calm darker area {space} is free.`,
      act: b => `0.0 to 0.8s: ${M(b)} rushes past the lens and stops the eye. 0.8 to 3.3s: focus snaps to the product; it stays rigid and in place while one band of light and the same material show "${b.benefit || 'its main quality'}", the camera arcs slowly. 3.3s to the end: everything settles, camera almost locked, a clean hero frame with the label sharp and the title area {space} empty.` },
    { id: 'one', role: 'one', name: '원테이크', desc: '터짐 → 제품 등장 → 정지까지 한 번에', speed: 'real',
      key: b => `Low macro view: ${M(b)} is ALREADY bursting toward the lens, filling most of the frame; behind it, half hidden, the product stands upright and out of focus with its label facing the lens. A calm darker area {space} is free.`,
      act: b => `First second: ${M(b)} bursts past the lens and scatters with true weight. Second beat: the camera passes through the falling material and focus snaps to the product, now fully visible, label sharp. Last beat: the material settles around its base, the edge light brightens and everything comes to rest on a clean hero frame with the title area {space} empty.` },
  ];
  const shot = id => SHOTS.find(s => s.id === id);
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  /* ---------------- 구성: 모두 3~5초 ---------------- */
  // five: 0~0.8 시선 고정 · 0.8~3.3 장점 하나 · 3.3~5 제품 고정 + 이름·문구
  const BEATS = [0.8, 2.5, 1.7];
  const PRESETS = {
    five:   { name: '5초 · 장점 하나', shots: s => [[s === 'glint' ? 'glide' : 'hook', BEATS[0]], ['feature', BEATS[1]], [s === 'glint' ? 'bloom' : 'land', BEATS[2]]] },
    five1:  { name: '5초 · 원테이크', shots: () => [['one5', 5]] },
    trio:   { name: '5초 · 등장', shots: s => [[s === 'glint' ? 'glide' : 'hook', 1.2], [s === 'glint' ? 'spin' : 'rise', 1.6], [s === 'glint' ? 'bloom' : 'land', 2.2]] },
    person: { name: '5초 · 사람', shots: s => [[s === 'glint' ? 'glide' : 'hook', 1.1], ['wear', 1.8], [s === 'glint' ? 'bloom' : 'land', 2.1]] },
    duo:    { name: '4초 · 2컷', shots: s => [[s === 'glint' ? 'glide' : 'hook', 1.5], [s === 'glint' ? 'bloom' : 'land', 2.5]] },
    one:    { name: '3초 · 원테이크', shots: () => [['one', 3]] },
  };
  const MIN = 3, MAX = 5;
  const MOOD_EN = { '미니멀 프리미엄': 'minimal premium', '따뜻한 내추럴': 'warm natural', '모던 시크': 'modern chic', '밝고 경쾌한': 'bright, energetic', '럭셔리 하이엔드': 'luxurious high-end', '테크·미래적': 'precise, futuristic', '귀엽고 친근한': 'playful, friendly' };
  const MODELS = { '한국 여성 20대': 'a Korean woman in her mid-20s with a natural, distinctive face', '한국 여성 30~40대': 'an elegant Korean woman around 40', '한국 남성 20~30대': 'a Korean man around 30 with short hair', '글로벌 여성': 'a woman in her mid-20s with freckles and curly hair' };
  // 영상 AI: 키가 서버에 있는 것만 고를 수 있음
  const ENGINE = {
    omni:      { name: 'Gemini Omni', d: '기본값. 가장 싸고 빠름' },
    kling_hf:  { name: 'Kling 4.0 · 힉스필드', d: '사람 동작과 무게감 있는 움직임용' },
    seed_hf:   { name: 'Seedance 2.5 · 힉스필드', d: '가장 비쌈. 최종 1컷용' },
    kling_fal: { name: 'Kling 4.0 · fal', d: '같은 Kling. fal 계정이 있을 때' },
    seedance:  { name: 'Seedance 2.5 · fal', d: '같은 Seedance. fal 계정이 있을 때' },
  };
  const Q = () => ({ engine: S.engine, res: S.res, img: S.res === '720p' ? '1K' : '2K', label: `${ENGINE[S.engine].name} ${S.res}` });
  const JOINS = { cut: ['바로 컷', 0], flash: ['섬광', 0.17], whip: ['휙 넘김', 0.21], dissolve: ['겹침', 0.25], dip: ['암전', 0.25] };
  const SPEEDS = { real: ['제 속도', 1], fast: ['1.5배', 1.5], snap: ['빠르게 → 제 속도', 1.25] };

  /* ---------------- 상태 ---------------- */
  const S = { photos: [], sb: [], style: 'powder', preset: 'five', use: 'reels', rights: false, engine: 'omni', res: '720p', aspect: '9:16', gifCrop: 'orig', logo: null, music: null, uid: 1, final: null, person: null };
  const MAT_EN = [[/커피\s*원두|원두/, 'roasted coffee beans'], [/찻잎|녹차잎/, 'dried tea leaves'], [/섀도|파우더|가루|분말/, 'crumbled powder chunks and fine pigment dust in the product color'], [/물방울|물\b|워터/, 'clear water with beads of mixed sizes'],
    [/모래/, 'fine sand'], [/꽃잎|꽃/, 'flower petals'], [/얼음/, 'cracked ice'], [/우유|밀크/, 'thick milk'], [/글리터|반짝이|펄/, 'shimmering glitter'], [/오일|세럼|앰플/, 'golden viscous serum'], [/크림|젤/, 'glossy cream'],
    [/거품|버블/, 'foam and bubbles'], [/과일/, 'fresh fruit pieces with juice'], [/곡물|쌀/, 'grains'], [/허브|잎/, 'fresh green leaves'], [/초콜릿|카카오/, 'chocolate shards and cocoa dust'], [/암석|돌/, 'broken mineral stone and dust']];
  const kindId = () => v('bKind') || Product.guessKind(v('bType') + ' ' + v('bName')), kindOf = () => Product.KINDS[kindId()];
  // 가구·자전거·텐트처럼 큰 제품은 후킹·등장·마지막 장면을 제품군에 맞는 것으로 바꿔 씀
  const txt = (r, k, b) => { const f = (kindOf().film || {})[r.id]; return f ? f[k] : shot(r.id)[k](b); };
  const refsFor = r => Product.pick(S.photos, shot(r.id).role === 'hook' ? 'macro' : shot(r.id).person ? 'person' : 'hero', 6);
  function brief() {
    const m = v('bMaterial'), hit = MAT_EN.find(([re]) => re.test(m));
    return { name: v('bName') || '제품', type: v('bType') || 'product', benefit: v('bBenefit'), endLine: v('bEndLine'), mood: MOOD_EN[v('bMood')] || 'premium', c1: el('bColor1').value, c2: el('bColor2').value, dir: Product.DIR[kindId()], materialEn: hit ? hit[1] : m || (S.style === kindOf().style && kindOf().matter) || STYLES[S.style].mat, place: kindOf().place, facts: v('bFacts'), model: MODELS[v('modelType')] || Object.values(MODELS)[0] };
  }
  const place = () => S.aspect === '9:16' ? { side: 'lower half of the frame, centered', space: 'across the upper third' } : { side: 'right third of the frame', space: 'on the left half' };
  const fill = (t, b) => { const o = { ...b, ...place() }; return t.replace(/\{(\w+)\}/g, (_, k) => o[k] || ''); };

  // 공통 안전 규칙 (guard.js): 고른 소재만 날릴 수 있고 연기·안개·가짜 화면은 금지
  const guardG = r => { const b = brief(), g = Guard.detect({ text: [b.name, b.type, b.facts, b.benefit].join(' '), photos: S.photos, kind: kindId(), sure: !!(v('bType') || el('bKind').dataset.touched) }); return r && shot(r.id).role === 'hook' ? { ...g, parts: [] } : g; };
  function keyPrompt(r) {
    const b = brief(), s = shot(r.id), st = STYLES[S.style];
    return [
      'You are the director of photography of a top Korean product-film studio composing the FIRST FRAME of one shot in a 3 to 5 second product film.',
      `PRODUCT: a ${b.type}${b.name !== '제품' ? ` called "${b.name}"` : ''}. `,
      Product.refText(refsFor(r)), Product.facts(kindId(), b),
      'IDENTITY LOCK: exact shape, proportions, colors, materials, logo and every printed letter as in the reference. Never redesign, add or translate text. One product only.',
      `FRAME: ${fill(txt(r, 'key', b), b)}${r.note ? ` Also: ${r.note}.` : ''}`,
      `WORLD: ${st.look}. Every shot of this film shares this one world, colors ${b.c1} and ${b.c2}, mood ${b.mood}.`,
      `CAMERA: ${S.aspect} frame, ${kindOf().big && s.role !== 'hook' ? 'cinema camera with a 35 to 50 mm lens far enough away to show the whole full-size product, natural depth of field.' : 'high-speed cinema camera with a macro or probe lens, very thin depth of field, layers of blur in front and behind.'} The frame must look like it was taken in the middle of an action, with clear potential for motion.`,
      'TONE: true deep darks and near-white sparkles in the same frame, never flat or milky. Real matter: mixed particle sizes, irregular shapes, correct shadows. Not CGI.',
      ...(s.person ? ['PEOPLE: skin with real pores and fine hair, luminous, no plastic; hands with five correct fingers.', ...(S.person && S.person.uid !== r.uid ? ['The LAST attached image shows the person of this film: keep exactly the same face, hair and clothing.'] : [])] : ['No people, no hands.']),
      ...(b.dir ? [`PRODUCT GROUP CAUTION: ${b.dir.care}.`] : []),
      'AVOID: a static centered packshot on an empty gradient, extra logos, captions, watermarks, warped label, cartoon splash shapes, uniform particle confetti.',
      Guard.house(guardG(r), { kind: kindId(), matter: b.materialEn || st.mat, log: Guard.load() }),
    ].join('\n');
  }
  function motionPrompt(r) {
    const b = brief(), s = shot(r.id);
    return [
      `One continuous high-speed product film shot of ${genSec(r)} seconds, starting exactly from the given frame. ACTION: ${fill(txt(r, 'act', b), b)}${r.note ? ` ${r.note}.` : ''}`,
      'The subject and the material must really move with believable weight, collisions and inertia. A camera move alone over a frozen picture is a failure.',
      `Shot at a high frame rate: fast at the beginning, then slow and detailed. ${STYLES[S.style].look}.`,
      'The product keeps the same shape, label, logo, letters and colors in every frame; it never morphs, melts or duplicates. No new text, no cuts, no flicker.',
      `The air stays clear: no smoke, fog, haze, steam or light trails.${guardG(r).screen ? ' Every screen stays switched off, no digits or icons appear.' : ''}${guardG(r).hold ? ' No device is lifted off or removed.' : ''}${S.photos.length === 1 ? ' Never turn the product or move the camera far enough to reveal a side that the first frame does not show.' : ''}`,
      s.person ? 'Natural human motion, stable face, hands with five fingers.' : 'No people or hands appear.',
    ].join(' ');
  }

  /* ---------------- 길이 · 비용 ---------------- */
  const total = () => Math.round(S.sb.reduce((t, r) => t + r.dur, 0) * 10) / 10;
  const joinSec = i => i < S.sb.length - 1 ? JOINS[S.sb[i].join][1] : 0;
  const useSec = r => (r.dur + joinSec(S.sb.indexOf(r))) * SPEEDS[r.speed][1];
  const genSec = r => Math.max(Pricing.VIDEO[Q().engine].min, Math.ceil(useSec(r) + 0.3));   // 앞뒤 여유를 두고 만들어 좋은 구간만 씀
  const refsOf = r => refsFor(r).length + (shot(r.id).person && S.person && S.person.uid !== r.uid ? 1 : 0);
  const keyItem = r => ({ t: 'image', model: StudioAPI.IMAGE_MODEL, size: Q().img, refs: Math.max(1, refsOf(r)) });
  const vidItem = r => ({ t: 'video', engine: Q().engine, res: Q().res, sec: genSec(r) });
  const sum = a => { const q = a.length ? Pricing.quote(a) : { total: 0 }; return q ? q.total : 0; };

  /* ---------------- 연결 상태 ---------------- */
  function conn() {
    const b = el('connBanner'); b.className = 'conn-banner guide'; b.innerHTML = HandMade.guide('영상', '제품 사진을 넣고 구성과 자막을 정해 주세요', HandMade.gen('video'), '첫 장면을 먼저 만들고, 확인한 컷만 영상으로 만들어요');
    renderEngines();
    renderTotals(); renderCuts();
  }

  /* ---------------- 1. 사진 ---------------- */
  async function addFiles(files) {
    for (const f of [...files].filter(f => /^image\//.test(f.type)).slice(0, Product.MAX - S.photos.length)) {
      if (f.size > 15 * 1024 * 1024) { toast('15MB 이하 사진만 넣을 수 있어요'); continue; }
      const url = await fileToDataURL(f), i = S.photos.length; let p = await prepCutout(url);
      if (!p.transparent && !i) { try { p = await prepCutout(await VM.cutout(url, m => toast(m.step === 'load' ? `누끼 AI 불러오는 중 ${m.p}%` : '배경 지우는 중…'))); toast('배경을 지웠어요'); } catch (e) { toast('배경 지우기 실패: ' + (e.message || e)); } }
      S.photos.push(Object.assign(p, { role: Product.guessRole(f.name, i), note: '', refJ: await VM.refJpeg(url) }));
      if (S.photos.length === 1) { try { const [a] = await pickColors(p.src); el('bColor2').value = a; } catch (e) { /* 무시 */ } }
    }
    renderPhotos();
  }
  function renderPhotos() {
    el('cutouts').innerHTML = S.photos.map((p, i) => `<div class="nk-cut"><div class="nk-cut-img nk-checker"><img src="${p.src}" alt=""></div>${i === 0 ? '<span class="nk-cut-tag">대표</span>' : ''}<button type="button" class="nk-cut-x" data-i="${i}" title="빼기">×</button>
      <div class="nk-cut-meta"><b>${p.w}×${p.h}px</b><br>${p.transparent ? '<span class="ok">배경 없음 ✓</span>' : '참고 사진'}${Math.max(p.w, p.h) < 1200 ? '<br><span class="warn">해상도 낮음</span>' : ''}</div>${Product.roleUI(p)}</div>`).join('');
    [...el('cutouts').children].forEach((d, i) => Product.bindRole(d, S.photos[i], () => { photoTip(); renderTotals(); })); photoTip();
    el('cutouts').querySelectorAll('.nk-cut-x').forEach(b => b.onclick = () => { S.photos.splice(+b.dataset.i, 1); renderPhotos(); }); renderTotals();
  }

  function photoTip() {
    const t = el('photoTip'), miss = S.photos.length ? Product.missing(kindId(), S.photos) : []; t.hidden = !S.photos.length;
    t.innerHTML = [S.photos.length === 1 ? '사진이 1장이면 보이는 각도 근처로만 만들어요.' : `사진 ${S.photos.length}장을 합쳐서 하나의 제품으로 이해시켜요.`, miss.length ? `<b>${kindOf().ko}</b>는 <b>${miss.join('·')}</b> 사진이 더 있으면 정확해져요.` : '', S.unseen ? `AI가 못 본 부분: ${escapeHtml(S.unseen)}` : ''].filter(Boolean).join('<br>');
  }
  let lastKind = '';
  function syncKind() {
    const k = kindId(); el('kindNow').textContent = v('bKind') ? '' : `지금: ${kindOf().ko}`;
    if (k !== lastKind) { lastKind = k; if (!S.styleTouched && !hasKeys() && STYLES[kindOf().style]) { S.style = kindOf().style; el('styleSeg').querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.s === S.style)); applyPreset(); } }
    photoTip(); renderTotals();
  }
  const auto = {};
  async function autoFill() {
    if (!S.photos.length) return toast('제품 사진을 먼저 넣어 주세요');
    const btn = el('btnAutoFill'); btn.disabled = true; btn.textContent = '분석 중…';
    try {
      const an = await StudioAPI.analyzeProduct(S.photos.map(p => p.refJ), { brief: true }), set = (id, val) => { const cur = v(id); if (cur && cur !== auto[id]) return; el(id).value = val || ''; auto[id] = val || ''; };
      set('bName', an.productName); set('bType', an.category); set('bBenefit', an.features); set('bFacts', an.facts); set('bMaterial', an.matter);
      if (!el('bKind').dataset.touched) el('bKind').value = an.kind; S.unseen = an.unseen; Product.applyRoles(S.photos, an); renderPhotos(); syncKind(); renderSB(); toast('채웠어요. 사진만 보고 쓴 내용이라 확인하고 고쳐주세요');
    } catch (e) { toast(e.code === 'CANCELLED' ? '분석하지 않았어요' : '분석 실패: ' + (e.message || e)); }
    btn.disabled = false; btn.textContent = '사진 보고 자동 채우기';
  }
  function renderEngines() {
    const sv = StudioAPI.getServer(), av = sv.video2.engines || {}, know = sv.available;
    if (know && !av[S.engine]) S.engine = Object.keys(ENGINE).find(k => av[k]) || 'omni';
    el('engSeg').innerHTML = Object.entries(ENGINE).map(([k, e]) => { const m = Pricing.VIDEO[k], off = !av[k], p = m[S.res]; return `<button type="button" data-e="${k}" class="${k === S.engine && !off ? 'on' : ''}" ${off ? `disabled title="${know ? `서버에 ${Pricing.KEYS[m.key]}가 없어요` : '생성 서버에 연결되지 않았어요'}"` : ''}><b>${e.name}</b><span>${e.d}<br>1초 약 $${p.toFixed(p < .1 ? 3 : 2)}${m.min > 3 ? ` · 최소 ${m.min}초` : ''}${off ? `<br><b class="vd-off">${know ? '키가 없어 쓸 수 없어요' : '서버 연결 안 됨'}</b>` : ''}</span></button>`; }).join('');
    el('engSeg').querySelectorAll('button').forEach(b => b.onclick = () => { S.engine = b.dataset.e; renderEngines(); renderTotals(); renderCuts(); });
  }

  /* ---------------- 3. 구성 ---------------- */
  function applyPreset() {
    if (S.sb.some(r => r.cut && r.cut.key) && !confirm('지금까지 만든 컷이 화면에서 사라져요. 구성을 바꿀까요?')) return false;
    S.person = null; S.final = null; el('finalBox').hidden = true;
    S.sb = PRESETS[S.preset].shots(S.style).map(([id, dur]) => ({ uid: S.uid++, id, dur, speed: shot(id).speed, join: STYLES[S.style].join, note: '', cap: null, cut: null }));
    renderSB(); renderCuts(); return true;
  }
  // 자막 기본값: 후킹은 비우고, 가운데는 장점, 마지막은 제품명 + 엔딩 문구
  const autoCap = r => { const b = brief(), role = shot(r.id).role; return role === 'end' || role === 'one' ? (v('bName') || '') : role === 'hook' ? '' : b.benefit; };
  const capOf = r => r.cap == null ? autoCap(r) : r.cap;
  function renderSB() {
    el('storyboard').innerHTML = S.sb.map((r, i) => { const s = shot(r.id); return `<div class="vd-row" data-uid="${r.uid}">
      <div class="vd-row-n">${i + 1}</div>
      <div class="vd-row-main"><select data-k="id" aria-label="컷 종류">${SHOTS.map(x => `<option value="${x.id}" ${x.id === r.id ? 'selected' : ''}>${{ hook: '후킹', show: '등장', use: '사람', end: '마지막', one: '전체' }[x.role]} · ${x.name}</option>`).join('')}</select>
        <span class="vd-row-s">${s.desc}</span>
        <input type="text" data-k="cap" maxlength="40" placeholder="자막 (비우면 없음)" value="${escapeHtml(capOf(r))}" aria-label="자막">
        <input type="text" data-k="note" placeholder="추가 연출 (선택)" value="${escapeHtml(r.note)}" aria-label="추가 연출"></div>
      <div class="vd-row-opt"><label>길이 <input type="number" data-k="dur" min="0.8" max="5" step="0.1" value="${r.dur}">초</label>
        <label>속도 <select data-k="speed">${Object.entries(SPEEDS).map(([k, x]) => `<option value="${k}" ${k === r.speed ? 'selected' : ''}>${x[0]}</option>`).join('')}</select></label>
        ${i < S.sb.length - 1 ? `<label>다음 컷으로 <select data-k="join">${Object.entries(JOINS).map(([k, x]) => `<option value="${k}" ${k === r.join ? 'selected' : ''}>${x[0]}</option>`).join('')}</select></label>` : ''}</div>
      <div class="vd-row-acts"><button type="button" class="vd-ib" data-a="up" title="위로">↑</button><button type="button" class="vd-ib" data-a="down" title="아래로">↓</button><button type="button" class="vd-ib" data-a="del" title="빼기">×</button></div></div>`; }).join('');
    el('storyboard').querySelectorAll('.vd-row').forEach(row => {
      const r = S.sb.find(x => x.uid === +row.dataset.uid);
      row.querySelectorAll('[data-k]').forEach(i => i.onchange = () => {
        const k = i.dataset.k;
        if (k === 'dur') r.dur = Math.max(0.8, Math.min(5, +i.value || 1.5));
        else if (k === 'id') { if (r.cut && r.cut.key && !confirm('이 컷에 만든 장면이 사라져요. 바꿀까요?')) { i.value = r.id; return; } r.id = i.value; r.speed = shot(r.id).speed; r.cut = null; if (S.person && S.person.uid === r.uid) S.person = null; renderSB(); }
        else r[k] = i.value.trim();
        renderTotals(); renderCuts();
      });
      row.querySelectorAll('.vd-ib').forEach(b => b.onclick = () => {
        const i = S.sb.indexOf(r), a = b.dataset.a;
        if (a === 'del') { if (r.cut && r.cut.key && !confirm('이 컷을 뺄까요? 만든 장면도 화면에서 사라져요.')) return; S.sb.splice(i, 1); }
        if (a === 'up' && i > 0) [S.sb[i - 1], S.sb[i]] = [S.sb[i], S.sb[i - 1]];
        if (a === 'down' && i < S.sb.length - 1) [S.sb[i + 1], S.sb[i]] = [S.sb[i], S.sb[i + 1]];
        renderSB(); renderCuts();
      });
    });
    renderTotals();
  }
  const lenErr = () => { const t = total(); return !S.sb.length ? '컷이 없어요' : t < MIN - 0.01 ? `${t}초예요. ${MIN}초 이상으로 맞춰주세요` : t > MAX + 0.01 ? `${t}초예요. ${MAX}초 이내로 줄여주세요` : ''; };
  const idle = c => !c || (c.keyStatus !== 'run' && c.vStatus !== 'run');
  const keyTodo = () => S.sb.filter(r => !(r.cut && r.cut.key)), vidTodo = () => S.sb.filter(r => r.cut && r.cut.key && r.cut.vStatus !== 'done');
  function renderTotals() {
    const err = lenErr(), st = HandMade.gen('video'), lock = !st.ok, busy = !S.sb.every(r => idle(r.cut)), q = Q();
    el('sbTotal').textContent = S.sb.length ? `${S.sb.length}컷 · ${total()}초` : ''; el('sbTotal').classList.toggle('bad', !!err);
    const K = sum(S.sb.map(keyItem)), V = sum(S.sb.map(vidItem));
    el('qNote').textContent = S.res === '720p' ? '움직임 확인용이에요. 여기서 통과한 컷만 1080p로 다시 만드세요.' : S.engine === 'omni' ? '구글 쪽에서 키운 1080p예요.' : '납품용 1080p예요.';
    el('costBox').innerHTML = `이 구성 전체 예상 <b>약 ${U(K + V)}</b> · 첫 장면 ${S.sb.length}장 ${U(K)} + 영상 ${S.sb.length}컷 ${U(V)} <span>(${S.sb.map(r => genSec(r) + '초').join('+')} 생성 → ${total()}초만 골라 씀 · 재시도 제외)</span>`;
    const kt = keyTodo(), vt = vidTodo(), go = el('btnAsk'); go.disabled = busy; el('btnAskTop').disabled = busy;
    go.textContent = busy ? '만드는 중…' : lock ? '영상 생성' : kt.length ? `영상 생성 · ① 첫 장면 ${kt.length}장 약 ${U(sum(kt.map(keyItem)))}` : vt.length ? `영상 생성 · ② 영상 ${vt.length}컷 약 ${U(sum(vt.map(vidItem)))}` : '자막·소리 넣어 편집 (무료)';
    el('genInfo').innerHTML = lock ? (err ? `<b>${err}</b>` : `<b>${S.sb.length}컷 · ${total()}초</b> 구성이에요. ${S.photos.length ? '' : '제품 사진도 넣어 주세요. '}${escapeHtml(st.reason)}`) : err ? `<b>${err}</b>` : !S.photos.length ? '제품 사진을 먼저 넣어 주세요' : kt.length ? '누르면 금액을 먼저 확인해요. 첫 장면을 보고 괜찮을 때만 영상으로 넘어가세요' : vt.length ? '첫 장면의 제품 모양·라벨을 먼저 확인하세요' : '컷마다 쓸 구간을 고르고 편집하세요';
    const all = S.sb.length && S.sb.every(r => r.cut && r.cut.vStatus === 'done'), as = StudioAPI.status('assemble');
    el('btnAssemble').disabled = !all || !!err || !as.ok; el('btnAssemble').title = !as.ok ? as.reason : !all ? '모든 컷의 영상이 있어야 해요' : err;
  }

  /* ---------------- 컷 카드 ---------------- */
  const cutFor = r => r.cut || (r.cut = { key: null, keyStatus: 'idle', vStatus: 'idle', err: '', start: 0, usd: 0, qa: {} });
  const scoresOf = c => ({ ...(c.review ? Criteria.suggest(c.review.scores, true) : {}), ...(c.marks || {}) }), GS = { out: '즉시 탈락', wait: '검수 전', low: '보완 필요', pass: '합격' };
  const gradeOf = c => Criteria.grade({ video: true, scores: scoresOf(c), kills: c.kills || [], confirmed: c.qa.shape && c.qa.logo && c.qa.move && !!c.motion && c.motion.kind === 'alive', rights: S.rights });
  function rubric(c) {
    const g = gradeOf(c), s = scoresOf(c), ai = c.review ? Criteria.suggest(c.review.scores, true) : {}, m = c.marks || {};
    return `<details class="nk-rub ${g.state}" ${c.open ? 'open' : ''}><summary><b>${GS[g.state]}</b>${g.total != null ? ` ${g.total}점` : ''} <span>${g.kills.length ? g.kills.join(', ') : g.state === 'wait' ? `남은 것: ${g.todo.join(', ')}` : g.low.length ? `기준 미달: ${g.low.join(', ')}` : `기준 ${Criteria.PASS}점`}</span></summary>${Criteria.RUBRIC.map(r => `<label title="${r.d}"><span>${r.ko} <i>${r.w}</i>${ai[r.id] != null && m[r.id] == null ? ' <em>AI 제안</em>' : ''}</span><select data-mark="${r.id}" aria-label="${r.ko} 점수"><option value="">점수</option>${[10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0].map(n => `<option ${s[r.id] === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`).join('')}<div class="nk-kill"><b>하나라도 있으면 즉시 탈락</b>${Object.entries(Criteria.KILLS).filter(([k]) => k !== 'cost').map(([k, t]) => `<label><input type="checkbox" data-kill="${k}" ${(c.kills || []).includes(k) ? 'checked' : ''}>${t}</label>`).join('')}</div></details>`;
  }
  const MOTION = { alive: ['ok', '소재·제품이 실제로 움직여요'], camera: ['bad', '카메라만 움직여요. 단순 팬·줌이라 홍보 컷으로 부족해요'], still: ['bad', '거의 멈춰 있어요. 홍보 컷으로 부족해요'] };
  function renderCuts() {
    el('results').hidden = !S.sb.some(r => r.cut && r.cut.keyStatus !== 'idle');
    const usd = S.sb.reduce((t, r) => t + (r.cut ? r.cut.usd : 0), 0);
    el('resCount').textContent = `영상 ${S.sb.filter(r => r.cut && r.cut.vStatus === 'done').length}/${S.sb.length} · 예상 ${U(usd)}`;
    if (el('results').hidden) { renderTotals(); return; }
    const can = StudioAPI.canReview();
    el('cuts').innerHTML = S.sb.map((r, i) => {
      const s = shot(r.id), c = cutFor(r), use = useSec(r), maxS = Math.max(0, (c.len || genSec(r)) - use), start = Math.min(c.start, maxS); let media = '';
      if (c.vStatus === 'done') media = `<video src="${c.url}" muted playsinline autoplay></video><span class="vd-badge">실제 영상</span>`;
      else if (c.key) media = `<img src="${c.key}" alt="첫 장면"><span class="vd-badge still">첫 장면 (정지 이미지)</span>`;
      if (c.keyStatus === 'run') media += `<div class="nk-ph"><div class="nk-spin"></div>첫 장면 만드는 중 <span data-at="${c.at}"></span></div>`;
      if (c.vStatus === 'run') media += `<div class="nk-ph" style="background:rgba(0,0,0,.55)"><div class="nk-spin"></div>영상 만드는 중 <span data-at="${c.at}"></span></div>`;
      const mo = c.motion && MOTION[c.motion.kind];
      return `<div class="vd-cut ${c.vStatus === 'done' ? 'ok' : ''}" data-uid="${r.uid}"><div class="vd-media">${media}</div><div class="vd-cut-body">
        <div class="vd-cut-t">${i + 1}. ${s.name}<span>${r.dur}초</span></div>
        ${c.km ? `<div class="nk-card-meta">첫 장면 · ${escapeHtml(c.km.model)} · ${c.km.sec}초 · 예상 ${U(c.km.usd)}</div>` : ''}
        ${c.vm ? `<div class="nk-card-meta"><b>실제 영상</b> · ${escapeHtml(c.vm.model)} ${c.vm.res} · ${c.vm.sec}초 걸림 · 예상 ${U(c.vm.usd)}</div>` : ''}
        ${mo ? `<div class="vd-mo ${mo[0]}">${mo[1]}</div>` : ''}
        ${c.review ? `<div class="nk-rev"><b>AI 채점 ${c.review.total}점</b> ${c.review.pass ? '기준 통과' : '부족: ' + c.review.fail.map(escapeHtml).join(', ')}</div>` : ''}
        ${c.vStatus === 'done' ? `<label class="vd-trim">쓸 구간 <input type="range" min="0" max="${maxS.toFixed(2)}" step="0.05" value="${start}"><b>${start.toFixed(1)}~${(start + use).toFixed(1)}초</b></label>
          <div class="nk-qa">${[['shape', '모양'], ['logo', '라벨'], ['move', '움직임']].map(([k, t]) => `<label><input type="checkbox" data-qa="${k}" ${c.qa[k] ? 'checked' : ''}>${t}</label>`).join('')}</div>${rubric(c)}` : ''}
        ${s.risky ? '<div class="nk-tip">부품이 움직이는 컷은 모양이 바뀌기 쉬워요. 실사 촬영이 더 안전해요.</div>' : ''}
        ${c.err ? `<div class="vd-err">${escapeHtml(c.err)}</div>` : ''}
        <div class="vd-acts"><button type="button" data-a="key">${c.key ? '첫 장면 다시' : '첫 장면'} ${U(Pricing.price(keyItem(r)).usd)}</button>
          ${c.key ? `<button type="button" class="pri" data-a="anim">${c.vStatus === 'done' ? '영상 다시' : '영상으로'} ${U(Pricing.price(vidItem(r)).usd)}</button>${c.vStatus === 'done' ? '<button type="button" data-a="dlv"><b>⬇ 영상 저장</b></button>' : ''}<button type="button" data-a="dl">⬇ 첫 장면</button>` : ''}
          ${c.vStatus === 'done' && can ? `<button type="button" data-a="review">AI 채점 ${U(Pricing.TEXT.review)}</button>` : ''}
          <button type="button" data-a="prompt">프롬프트 복사</button></div></div></div>`;
    }).join('');
    el('cuts').querySelectorAll('.vd-cut').forEach(box => {
      const r = S.sb.find(x => x.uid === +box.dataset.uid), c = cutFor(r), use = useSec(r);
      box.querySelectorAll('.vd-acts button').forEach(b => { if (!idle(c) && b.dataset.a !== 'prompt') b.disabled = true; b.onclick = () => act(r, b.dataset.a); });
      box.querySelectorAll('[data-qa]').forEach(q => q.onchange = () => { c.qa[q.dataset.qa] = q.checked; renderCuts(); });
      const dt = box.querySelector('.nk-rub'); if (dt) dt.ontoggle = () => { c.open = dt.open; };
      box.querySelectorAll('[data-mark]').forEach(q => q.onchange = () => { const m = c.marks = c.marks || {}; if (q.value === '') delete m[q.dataset.mark]; else m[q.dataset.mark] = +q.value; renderCuts(); });
      box.querySelectorAll('[data-kill]').forEach(q => q.onchange = () => { c.kills = (c.kills || []).filter(k => k !== q.dataset.kill); if (q.checked) c.kills.push(q.dataset.kill); renderCuts(); });
      const tr = box.querySelector('.vd-trim input'), vid = box.querySelector('video');
      if (tr) { tr.oninput = () => { c.start = +tr.value; box.querySelector('.vd-trim b').textContent = `${c.start.toFixed(1)}~${(c.start + use).toFixed(1)}초`; if (vid) vid.currentTime = c.start; }; tr.onchange = () => check(r); }
      if (vid) vid.ontimeupdate = () => { if (vid.currentTime < c.start - 0.05 || vid.currentTime > c.start + use || vid.ended) { vid.currentTime = c.start; vid.play().catch(() => {}); } };
    });
    renderTotals();
  }
  async function act(r, a) {
    const c = cutFor(r);
    if (a === 'dl') return VM.download(c.key, `${today()}_${safeName(brief().name)}_${shot(r.id).name}_첫장면.png`);
    if (a === 'dlv') { if (!c.blob) return toast('영상 파일이 없어요'); VM.downloadBlob(c.blob, `${today()}_${safeName(brief().name)}_${String(S.sb.indexOf(r) + 1).padStart(2, '0')}_${safeName(shot(r.id).name)}_${c.vm.res}.mp4`); return toast('원본 컷을 저장했어요 (자막·소리 없음)'); }
    if (a === 'prompt') { if (navigator.clipboard) await navigator.clipboard.writeText(`[첫 장면]\n${keyPrompt(r)}\n\n[움직임]\n${motionPrompt(r)}`).catch(() => {}); return toast('프롬프트를 복사했어요'); }
    if (a === 'review') { try { const x = await StudioAPI.reviewImage(S.photos[0].ref, c.motion.sheet, { kind: 'video', concept: shot(r.id).name, scene: motionPrompt(r), light: STYLES[S.style].look, person: false }); c.review = x; c.usd += x.usd || 0; } catch (e) { toast(e.message); } return renderCuts(); }
    await batch([r], a === 'key' ? 'key' : 'vid');
  }

  /* ---------------- 생성 (금액 확인 → 실행) ----------------  첫 장면 → 영상 → 편집 순서로 같은 버튼이 이어짐 */
  let order = null; const oid = r => `cut${r.uid}`;
  function next() {
    const st = HandMade.gen('video'); if (!st.ok) return order.blocked(st); if (lenErr()) { el('storyboard').scrollIntoView({ behavior: 'smooth', block: 'center' }); return toast(lenErr()); }
    const k = keyTodo(), t = vidTodo(); if (k.length) return batch(k, 'key'); if (t.length) return batch(t, 'vid'); return assemble();
  }
  async function batch(list, kind) {
    if (!S.photos.length) { el('dropZone').scrollIntoView({ behavior: 'smooth', block: 'center' }); return toast('제품 사진을 먼저 넣어 주세요'); }
    const st = HandMade.gen('video'); if (!st.ok) return order.blocked(st); stopped = null; if (!await order.prepare()) return;
    const n = list.length;
    try {
      const ok = await StudioAPI.confirmCost(list.map(kind === 'key' ? keyItem : vidItem), kind === 'key' ? { title: `첫 장면 ${n}장을 만들까요?` } : { title: `영상 ${n}컷을 만들까요?`, note: `${Q().label}. 첫 장면에서 제품 모양과 라벨을 확인한 컷만 넘기세요.` });
      if (!ok) return toast('만들지 않았어요. 비용은 없어요');
    } catch (e) { return toast(HandMade.why(e).t); }
    if (kind === 'vid') list.forEach(r => order.setBusy(oid(r), '영상 만드는 중'));
    list.forEach(r => { const c = cutFor(r); c.err = ''; c.at = Date.now(); if (kind === 'key') c.keyStatus = 'run'; else c.vStatus = 'run'; }); renderCuts(); el('results').scrollIntoView({ block: 'start' });
    const clock = setInterval(() => el('cuts').querySelectorAll('[data-at]').forEach(x => { x.textContent = Math.round((Date.now() - x.dataset.at) / 1000) + '초'; }), 1000), leave = e => { e.preventDefault(); e.returnValue = ''; }; addEventListener('beforeunload', leave);
    if (kind === 'key') { // 사람 컷은 차례로: 처음 만든 사람 얼굴을 다음 컷이 이어받음
      const p = list.filter(r => shot(r.id).person), o = list.filter(r => !shot(r.id).person);
      await Promise.all([(async () => { for (const r of p) await makeKey(r); })(), ...[0, 1].map(async () => { while (o.length) await makeKey(o.shift()); })]);
    } else { const o = list.slice(); await Promise.all([0, 1].map(async () => { while (o.length) await animate(o.shift()); })); }
    clearInterval(clock); removeEventListener('beforeunload', leave); StudioAPI.dropApprovals(); renderCuts(); StudioAPI.init();
    const bad = list.filter(r => r.cut && r.cut.err).length; toast(bad ? `${list.length - bad}컷 완성, ${bad}컷은 못 만들었어요. 컷에서 이유를 확인하세요` : kind === 'key' ? '첫 장면을 만들었어요. 제품 모양을 확인하고 영상으로 넘어가세요' : '영상을 만들었어요. 원본과 비교해 주세요');
  }
  // 한도 소진처럼 나머지도 안 되는 이유면 남은 컷은 부르지 않음
  let stopped = null; const halt = () => { if (stopped) throw Object.assign(new Error(stopped.t), { code: 'STOP' }); }, reason = e => { const w = HandMade.why(e); if (w.end) stopped = w; return w; };
  async function makeKey(r) {
    const c = cutFor(r); let m = null;
    try {
      halt();
      const person = shot(r.id).person && S.person && S.person.uid !== r.uid ? [S.person.img] : [];
      const out = await StudioAPI.geminiImage(keyPrompt(r), [...refsFor(r).map(p => p === S.photos[0] || p.transparent ? p.ref : p.refJ), ...person], { aspect: S.aspect, size: keyItem(r).size, model: StudioAPI.IMAGE_MODEL, onMeta: x => { m = x; } });
      Object.assign(c, { key: out, keyStatus: 'done', vStatus: 'idle', url: null, blob: null, jobId: null, motion: null, review: null, vm: null, qa: {}, marks: {}, kills: [], start: 0, km: { model: m.model, sec: (m.ms / 1000).toFixed(1), usd: m.usd } }); c.usd += m.usd || 0;
      if (shot(r.id).person && (!S.person || S.person.uid === r.uid)) S.person = { uid: r.uid, img: await VM.shrink(out, 1536) };
    } catch (e) { c.keyStatus = c.key ? 'done' : 'error'; const w = reason(e); c.err = '첫 장면: ' + w.t + (w.raw && w.raw !== w.t ? ` (${w.raw})` : ''); }
    renderCuts();
  }
  async function animate(r) {
    const c = cutFor(r), q = Q(), sec = genSec(r);
    try {
      halt();
      const j = await StudioAPI.videoStart({ prompt: motionPrompt(r), image: await VM.shrink(c.key, 2048), aspect: S.aspect, duration: sec, engine: q.engine, resolution: q.res });
      const d = await StudioAPI.videoWait(j.id, null, window.__vdPoll || 5000);
      Object.assign(c, { vStatus: 'done', jobId: j.id, url: d.url, blob: d.blob, len: sec, review: null, qa: {}, marks: {}, kills: [], start: 0, vm: { model: d.model, res: d.resolution, sec: Math.round(d.ms / 1000), usd: d.usd } }); c.usd += d.usd || 0;
      await order.put(oid(r), d.blob, 'mp4', { model: d.model, usd: d.usd, ms: d.ms }).catch(() => {}); await check(r);
    } catch (e) { const w = reason(e); c.vStatus = 'error'; c.err = '영상: ' + w.t + (w.raw && w.raw !== w.t ? ` (${w.raw})` : ''); order.fail(oid(r), w); }
    renderCuts();
  }
  // 무료 점검: 실제로 무언가 움직이는지
  async function check(r) { const c = cutFor(r); if (!c.url) return; try { c.motion = await CutCheck.motion(c.url, c.start, useSec(r)); c.len = c.motion.duration; } catch (e) { c.motion = null; } renderCuts(); }

  /* ---------------- 자막 (화면에서 그려서 PNG로) ----------------
     레퍼런스 대표 장면의 문법: 아주 얇고 아주 큰 글자를 화면 폭 가득 */
  // 9:16 안전 영역: 위 14% · 아래 35% · 양옆 6% 를 비움 (릴스 광고 권장값. 앱 버튼과 글이 덮는 자리)
  const SAFE = { top: 0.14, bottom: 0.35, side: 0.06 };
  async function drawCap(text, end) {
    const [W, H] = S.aspect === '9:16' ? [1080, 1920] : [1920, 1080], cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'), F = "'Noto Sans KR', sans-serif", b = brief();
    await Promise.all(['200', '400'].map(w => document.fonts.load(`${w} 80px 'Noto Sans KR'`, text + b.endLine).catch(() => {})));
    const box = S.aspect === '9:16' ? W * 0.86 : (end ? W * 0.42 : W * 0.86), left = S.aspect === '9:16' ? W * 0.07 : W * 0.06;
    let px = end ? H * (S.aspect === '9:16' ? 0.13 : 0.2) : H * (S.aspect === '9:16' ? 0.055 : 0.1); const fit = () => { x.font = `200 ${px}px ${F}`; return x.measureText(text).width; };
    let lines = [text]; const w0 = fit(); if (w0 > box) { const small = px * box / w0; if (small > px * 0.42 || !/\s/.test(text)) px = small; else { const ws = text.split(/\s+/); let best = null; for (let i = 1; i < ws.length; i++) { const p = [ws.slice(0, i).join(' '), ws.slice(i).join(' ')], m = Math.max(...p.map(t => x.measureText(t).width)); if (!best || m < best.m) best = { p, m }; } lines = best.p; px *= Math.min(1, box / best.m); } }
    x.textBaseline = 'alphabetic'; x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = H * 0.012; x.fillStyle = '#fff'; x.font = `200 ${px}px ${F}`;
    const tall = S.aspect === '9:16', logoH = end && S.logo ? H * 0.08 + px * 0.2 : 0;
    let y = end ? (tall ? H * SAFE.top + logoH + px * 0.95 : H * 0.47) : (tall ? H * (1 - SAFE.bottom) - px * 0.35 : H * 0.88) - (lines.length - 1) * px * 1.15;
    if (end && S.logo) { const g = await loadImg(S.logo), gw = Math.min(box * 0.5, g.width), gh = Math.min(H * 0.08, gw * g.height / g.width); x.drawImage(g, left, y - px * 1.05 - gh, gh * g.width / g.height, gh); }
    lines.forEach(t => { x.fillText(t, left, y); y += px * 1.15; });
    if (end && b.endLine) { let s = H * (S.aspect === '9:16' ? 0.021 : 0.034); x.font = `400 ${s}px ${F}`; const w = x.measureText(b.endLine).width; if (w > box) { s *= box / w; x.font = `400 ${s}px ${F}`; } x.fillText(b.endLine, left + px * 0.04, y - px * 1.15 + s * 2.1); }
    return cv.toDataURL('image/png');
  }
  async function captions() {
    if (S.use === 'detail') return [];
    const out = []; let t = 0;
    for (const r of S.sb) { const s = shot(r.id), end = s.role === 'end' || s.role === 'one', text = capOf(r); if (text || (end && brief().endLine)) out.push({ png: await drawCap(text, end), from: +(t + (s.role === 'one' ? r.dur * (s.beats ? 0.66 : 0.52) : end ? 0.45 : 0.12)).toFixed(2), to: +(t + r.dur - (end ? 0 : 0.05)).toFixed(2) }); t += r.dur; }
    return out;
  }
  async function soundtrack() {
    const mode = el('soundSel').value; if (mode === 'none' || S.use === 'detail') return null; if (mode === 'file') return S.music;
    const cuts = []; let t = 0; S.sb.slice(0, -1).forEach(r => { t += r.dur; cuts.push(+t.toFixed(3)); });
    return fileToDataURL(await VMSound.make({ total: total(), cuts: cuts.length ? cuts : [total() * 0.5], style: S.style }));
  }

  /* ---------------- 편집 (무료: 서버의 ffmpeg) ---------------- */
  const base = () => `${today()}_${safeName(brief().name)}_${total()}초필름`;
  async function assemble() {
    const btn = el('btnAssemble'); btn.disabled = true; btn.textContent = '편집 중…'; toast('무료 서버는 느려서 편집에 몇 분 걸려요. 이 창을 닫지 마세요');
    try {
      const body = async () => ({ cuts: S.sb.map(r => ({ jobId: r.cut.jobId, start: Math.min(r.cut.start, Math.max(0, r.cut.len - useSec(r))), dur: r.dur, speed: r.speed })), joins: S.sb.slice(0, -1).map(r => r.join), aspect: S.aspect, resolution: Q().res, captions: await captions(), music: await soundtrack(), gif: el('useGif').checked, gifCrop: S.gifCrop });
      let j; try { j = await StudioAPI.assemble(await body()); }
      catch (e) { if (e.code !== 'CLIP_GONE') throw e; for (const r of S.sb) r.cut.jobId = await StudioAPI.clipUpload(r.cut.blob); j = await StudioAPI.assemble(await body()); }   // 서버가 쉬면서 지워진 컷은 브라우저 파일로 다시 올림
      const d = await StudioAPI.videoWait(j.id, s => { btn.textContent = `${s.step || '편집 중'}…`; }, window.__vdPoll || 2500);
      const gif = d.out.gif ? await (await fetch(StudioAPI.fileUrl(d.out.gif))).blob() : null;
      S.final = { ...d, gifBlob: gif }; renderFinal(); order.put('final', d.blob, 'mp4', {}).catch(() => {});
    } catch (e) { toast('편집 실패: ' + (e.message || e)); }
    btn.textContent = '자막·전환·소리 넣어 편집 (무료)'; renderTotals();
  }
  function renderFinal() {
    const f = S.final, box = el('finalBox'), weak = S.sb.filter(r => r.cut.motion && r.cut.motion.kind !== 'alive'), noQa = S.sb.filter(r => gradeOf(r.cut).state !== 'pass'), usd = S.sb.reduce((t, r) => t + r.cut.usd, 0), ready = !weak.length && !noQa.length; box.hidden = false;
    box.innerHTML = `<div class="result-label">${ready ? '완성 영상' : '편집본 (검수 전)'} · ${f.out.sec}초 · ${f.out.width}×${f.out.height}</div>
      ${weak.length ? `<div class="vd-mo bad">${weak.map(r => S.sb.indexOf(r) + 1).join(', ')}번 컷이 단순 팬·줌이거나 멈춰 있어요. 완성본으로 쓰지 말고 그 컷만 다시 만드세요.</div>` : noQa.length ? '<div class="nk-tip">모든 컷이 검수표에서 합격해야 완성 영상으로 바뀌어요.</div>' : ''}
      <video src="${f.url}" controls playsinline loop></video>
      <div class="nk-card-meta">컷 생성: ${escapeHtml([...new Set(S.sb.map(r => r.cut.vm.model + ' ' + r.cut.vm.res))].join(', '))} · 지금까지 예상 비용 ${U(usd)} · 편집 ${Math.round(f.ms / 1000)}초(무료) · 소리: ${{ auto: '프로그램으로 합성한 효과음', file: '올린 음원', none: '없음' }[el('soundSel').value]}</div>
      <div class="vd-final-acts"><button class="tbtn" id="dlMp4">⬇ MP4</button>${f.gifBlob ? `<button class="tbtn" id="dlGif">⬇ GIF (${(f.gifBlob.size / 1048576).toFixed(1)}MB)</button>` : ''}</div>`;
    el('dlMp4').onclick = () => VM.downloadBlob(f.blob, `${base()}.mp4`); if (f.gifBlob) el('dlGif').onclick = () => VM.downloadBlob(f.gifBlob, `${base()}.gif`);
    box.scrollIntoView({ behavior: 'smooth' });
  }
  async function zipAll() {
    const files = [], enc = new TextEncoder(), caps = await captions(), snd = await soundtrack(), edl = { 만든날: today(), 쓰임: S.use === 'detail' ? '상세페이지용 (자막·소리 없음)' : '릴스용', 제품: brief(), 스타일: STYLES[S.style].name, 비율: S.aspect, 길이초: total(), 컷: [] };
    for (let i = 0; i < S.sb.length; i++) {
      const r = S.sb[i], c = cutFor(r), n = `${String(i + 1).padStart(2, '0')}_${safeName(shot(r.id).name)}`;
      if (c.key) files.push({ name: `${n}_첫장면.png`, data: dataURLBytes(await VM.shrink(c.key, 4096)) });
      if (c.blob) files.push({ name: `${n}_원본클립.mp4`, data: new Uint8Array(await c.blob.arrayBuffer()) });
      edl.컷.push({ 순서: i + 1, 컷: shot(r.id).name, 길이초: r.dur, 속도: SPEEDS[r.speed][0], 다음컷전환: i < S.sb.length - 1 ? JOINS[r.join][0] : null, 원본사용구간: c.blob ? [c.start, +(c.start + useSec(r)).toFixed(2)] : null, 자막: capOf(r), 검수: c.vm ? (g => ({ 결과: GS[g.state], 총점: g.total, 즉시탈락: g.kills }))(gradeOf(c)) : null, 모델: c.vm || null, 첫장면프롬프트: keyPrompt(r), 움직임프롬프트: motionPrompt(r) });
    }
    caps.forEach((c, i) => files.push({ name: `자막_${i + 1}_투명.png`, data: dataURLBytes(c.png) }));
    if (snd) files.push({ name: el('soundSel').value === 'file' ? '음원' + (/mpeg/.test(snd.slice(0, 30)) ? '.mp3' : '.wav') : '효과음_합성.wav', data: dataURLBytes(snd) });
    if (S.final) files.push({ name: `${base()}.mp4`, data: new Uint8Array(await S.final.blob.arrayBuffer()) });
    files.push({ name: '편집표.json', data: enc.encode(JSON.stringify(edl, null, 2)) });
    VM.downloadBlob(makeZip(files), `${base()}_편집소스.zip`);
  }

  // 담당자에게 보낼 영상 구성: 컷 순서·길이·자막·프롬프트를 글 파일 하나로 (비용 없음)
  function planMd() {
    const line = (k, t) => `- ${k}: ${t || '자료 필요'}`;
    const md = [`# 영상 구성 ${v('bName') || '제품명 미정'}`, line('만든날', today()), line('제품 종류', v('bType')), line('가장 큰 장점', v('bBenefit')), line('틀리면 안 되는 구조', v('bFacts').replace(/\n/g, ' / ')), line('함께 움직일 소재', v('bMaterial') || '스타일에 맞게'), line('무드', v('bMood')), line('브랜드 컬러', `${v('bColor1')}, ${v('bColor2')}`), line('엔딩 문구', v('bEndLine')), line('스타일', STYLES[S.style].name), line('비율', S.aspect), line('화질', S.res), line('쓰임', S.use === 'detail' ? '상세페이지' : '릴스'), line('전체 길이', total() + '초'), line('제품 사진', S.photos.length ? S.photos.length + '장 (따로 보내 주세요)' : ''), '',
      ...S.sb.flatMap((r, i) => [`## 컷 ${i + 1}. ${shot(r.id).name}`, line('길이', r.dur + '초'), line('속도', SPEEDS[r.speed][0]), line('자막', capOf(r) || '없음'), line('추가 연출', r.note || '없음'), i < S.sb.length - 1 ? line('다음 컷으로', JOINS[r.join][0]) : '', '', '첫 장면 프롬프트', '```', keyPrompt(r), '```', '움직임 프롬프트', '```', motionPrompt(r), '```', ''])].join('\n');
    return md;
  }
  function savePlan() { if (lenErr()) return toast(lenErr()); VM.downloadBlob(new Blob([planMd()], { type: 'text/markdown' }), `${today()}_${safeName(brief().name)}_영상구성.md`); toast('저장했어요. 제품 사진과 함께 담당자에게 보내 주세요'); }
  // 영상 생성 = 제작 요청 묶음 (order.js): 사진 + 구성 + 컷별 지시문 + 자막 그림·로고·음원
  async function buildOrder() {
    if (!S.photos.length) { el('dropZone').scrollIntoView({ behavior: 'smooth', block: 'center' }); return toast('제품 사진을 먼저 넣어 주세요'); } if (lenErr()) { el('storyboard').scrollIntoView({ behavior: 'smooth', block: 'center' }); return toast(lenErr()); }
    const pic = S.photos.map((p, i) => ({ p, name: `${String(i + 1).padStart(2, '0')}_${safeName(Product.ROLES[p.role].ko)}.${/^data:image\/(\w+)/.exec(p.src)[1].replace('jpeg', 'jpg')}` })), info = [['제품명', v('bName')], ['제품 종류', v('bType')], ['가장 큰 장점', v('bBenefit')], ['틀리면 안 되는 구조', v('bFacts').replace(/\n/g, ' / ')], ['함께 움직일 소재', v('bMaterial') || '스타일에 맞게'], ['무드', v('bMood')], ['브랜드 컬러', `${v('bColor1')}, ${v('bColor2')}`], ['엔딩 문구', v('bEndLine')], ['스타일', STYLES[S.style].name], ['비율', S.aspect], ['화질', S.res], ['쓰임', S.use === 'detail' ? '상세페이지' : '릴스'], ['전체 길이', total() + '초']];
    const cuts = S.sb.map((r, i) => ({ id: `cut${r.uid}`, n: i + 1, t: shot(r.id).name, how: 'video', ratio: S.aspect, refs: refsFor(r).map(p => (pic.find(z => z.p === p) || {}).name).filter(Boolean), rows: [['쓰는 길이', r.dur + '초'], ['만들 길이', genSec(r) + '초 (좋은 구간만 골라 써요)'], ['속도', SPEEDS[r.speed][0]], ['자막', capOf(r) || '없음'], ['추가 연출', r.note], ['다음 컷으로', i < S.sb.length - 1 ? JOINS[r.join][0] : '']], prompts: [['1. 첫 장면 이미지 지시문', keyPrompt(r)], ['2. 움직임 지시문 (첫 장면 이미지를 넣고)', motionPrompt(r)]] }));
    const files = [{ name: '영상구성.md', text: planMd() }], data = (n, u) => files.push({ name: `${n}.${(/^data:\w+\/(\w+)/.exec(u) || [])[1].replace('jpeg', 'jpg').replace('mpeg', 'mp3')}`, blob: new Blob([dataURLBytes(u)]) }); (await captions()).forEach((c, i) => data(`자막_${i + 1}_투명`, c.png)); if (S.logo) data('엔딩로고', S.logo); if (S.music && el('soundSel').value === 'file') data('음원', S.music);
    return { product: v('bName'), info, notes: info.slice(0, 4).filter(([, t]) => !t).map(([k]) => `${k} 비어 있음`), photos: pic.map((z, i) => ({ name: z.name, url: z.p.src, main: !i })), cuts: [...cuts, { id: 'final', n: 0, t: '편집 완성본', how: 'final', ratio: S.aspect, refs: [], rows: [], prompts: [] }], files };
  }
  // 넣은 영상 무료 검사: 실제로 움직이는지, 쓰기로 한 길이보다 짧지 않은지
  async function inspect(url, c, it) { if (!it.sec) return []; const r = S.sb.find(x => `cut${x.uid}` === c.id), t = r && it.sec < r.dur ? [`${r.dur}초를 쓰기로 했는데 영상이 ${it.sec}초예요`] : [], m = c.n ? await CutCheck.motion(url, 0, Math.min(it.sec, 5)) : null; if (m && MOTION[m.kind][0] === 'bad') t.push(MOTION[m.kind][1]); return t; }

  /* ---------------- 화면 연결 ---------------- */
  function seg(id, attr, fn) { el(id).querySelectorAll('.seg-btn').forEach(b => b.onclick = () => { if (fn(b.dataset[attr]) === false) return; el(id).querySelectorAll('.seg-btn').forEach(x => x.classList.toggle('on', x === b)); }); }
  const hasKeys = () => S.sb.some(r => r.cut && r.cut.key);
  function bind() {
    const dz = el('dropZone'), fi = el('fileInput'); dz.onclick = () => fi.click(); fi.onchange = () => { addFiles(fi.files); fi.value = ''; };
    dz.ondragover = e => { e.preventDefault(); dz.classList.add('over'); }; dz.ondragleave = () => dz.classList.remove('over'); dz.ondrop = e => { e.preventDefault(); dz.classList.remove('over'); addFiles(e.dataTransfer.files); };
    document.addEventListener('paste', e => { const f = [...(e.clipboardData || {}).files || []]; if (f.length) addFiles(f); });
    el('btnSample').onclick = async () => { try { const r = await fetch('sample/cup.jpg'); if (!r.ok) throw new Error(r.status); addFiles([new File([await r.blob()], '예시.jpg', { type: 'image/jpeg' })]); } catch (e) { toast('예시 사진을 못 불러왔어요'); } };
    el('btnPickColor').onclick = async () => { if (!S.photos[0]) return toast('사진을 먼저 넣어 주세요'); const [a] = await pickColors(S.photos[0].src); el('bColor2').value = a; };
    el('logoInput').onchange = async e => { const f = e.target.files[0]; S.logo = f ? await fileToDataURL(f) : null; };
    el('musicInput').onchange = async e => { const f = e.target.files[0]; S.music = f ? await fileToDataURL(f) : null; if (f) el('soundSel').value = 'file'; };
    el('bKind').innerHTML = Product.kindOptions(''); el('bKind').onchange = () => { el('bKind').dataset.touched = '1'; syncKind(); }; ['bType', 'bName'].forEach(id => el(id).addEventListener('change', syncKind));
    el('btnAutoFill').onclick = autoFill; el('btnAutoFill').hidden = !HandMade.canRead(); el('btnPlan').onclick = savePlan; order = Order.mount({ box: el('orderBox'), kind: 'video', build: buildOrder, inspect }); el('btnAsk').onclick = el('btnAskTop').onclick = next; el('btnReq').onclick = () => order.start(); el('btnAutoFill').textContent = '사진 보고 자동 채우기';
    ['bName', 'bBenefit', 'bEndLine'].forEach(id => el(id).addEventListener('change', renderSB));
    el('styleSeg').innerHTML = Object.entries(STYLES).map(([k, s]) => `<button type="button" class="vd-style ${k === S.style ? 'on' : ''}" data-s="${k}"><b>${s.name}</b><span>${s.d}</span></button>`).join('');
    el('styleSeg').querySelectorAll('button').forEach(b => b.onclick = () => { const old = S.style; S.styleTouched = true; S.style = b.dataset.s; if (!applyPreset()) { S.style = old; return; } el('styleSeg').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); });
    el('presetSeg').innerHTML = Object.entries(PRESETS).map(([k, p]) => `<button type="button" class="seg-btn ${k === S.preset ? 'on' : ''}" data-p="${k}">${p.name}</button>`).join('');
    seg('presetSeg', 'p', p => { const old = S.preset; S.preset = p; if (!applyPreset()) { S.preset = old; return false; } });
    seg('qSeg', 'q', q => { S.res = q; renderEngines(); renderTotals(); renderCuts(); });
    seg('arSeg', 'ar', a => { if (a === S.aspect) return; if (hasKeys() && !confirm('비율을 바꾸면 만든 컷이 화면에서 사라져요. 바꿀까요?')) return false; S.aspect = a; S.person = null; document.querySelector('.vd').classList.toggle('v916', a === '9:16'); S.sb.forEach(r => { r.cut = null; }); renderCuts(); });
    seg('gifSeg', 'g', g => { S.gifCrop = g; });
    seg('useSeg', 'u', u => { S.use = u; el('useNote').textContent = u === 'detail' ? '자막과 소리를 빼고 GIF를 4:5로 잘라요. 글자는 상세페이지 디자인에서 넣으세요.' : '자막과 로고를 릴스 버튼에 가리지 않는 자리(위 14%, 아래 35% 제외)에 넣어요.'; if (u === 'detail' && S.gifCrop === 'orig') el('gifSeg').querySelector('[data-g="4:5"]').click(); });
    el('rightsOk').onchange = e => { S.rights = e.target.checked; renderCuts(); };
    el('btnHandoff').onclick = () => Handoff.open(h => { S.handoff = h; const o = h.ok, put = (id, t) => { if (t) el(id).value = t; }; put('bName', o.product_name); put('bType', o.category); put('bBenefit', (o.main_benefit || '').slice(0, 40)); put('bEndLine', o.cta); put('bMaterial', o.video_material); put('bFacts', [o.fixed_parts, o.label_text && `라벨 글자: ${o.label_text}`].filter(Boolean).join('\n')); el('bKind').value = Handoff.kind(o, Product.guessKind); el('bKind').dataset.touched = '1'; const cs = (o.colors || '').match(/#[0-9a-f]{6}\b/gi) || []; if (cs[0]) el('bColor2').value = cs[0].toLowerCase(); S.rights = h.rights.photo && h.rights.logo; el('rightsOk').checked = S.rights; el('askBox').hidden = !h.ask.length; el('askBox').innerHTML = `<b>확인 필요 ${h.ask.length}개</b><ul>${h.ask.map(t => `<li>${escapeHtml(t)}</li>`).join('')}</ul>`; syncKind(); renderSB(); renderCuts(); toast('칸에 넣었어요'); }, S.handoff ? S.handoff.raw : '');
    el('btnAssemble').onclick = assemble; el('btnZip').onclick = zipAll;
    StudioAPI.onChange(conn);
  }
  bind(); applyPreset(); syncKind(); conn(); StudioAPI.init();
  window.__vd = { S, SHOTS, PRESETS, STYLES, keyPrompt, motionPrompt, genSec, captions, drawCap, SAFE, gradeOf, renderCuts, cutFor };
})();
