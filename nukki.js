/* ============================================================
   nukki.js — 누끼 1장 → 컨셉 연출컷 (VISUAL MAKER STUDIO)
   · AI 연출: 신형 Gemini 이미지 모델(Nano Banana 3 등)로 제품째 연출
   · 라벨 보존: 배경만 생성 → 실제 누끼를 캔버스로 합성(로고·글자 100% 유지)
   · 만들기 전: 컷 설계표(plan.js)로 배경·빛·카메라·크기·위치를 컷마다 다르게 배정 → 비용 확인
   · 만든 뒤: 컷끼리 비교해 비슷한 컷 표시(cutcheck.js) + 원본 비교 + 검수 체크 → 통과 컷만 ZIP
   · 데모 이미지는 만들지 않음. 생성이 안 되는 곳에서는 버튼을 잠그고 이유를 보여줌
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
      scene: 'A monumental hero packshot. The product stands alone on a softly curved seamless set, its whole base planted; the only graphic element is its own long, clean shadow stretching across the floor and climbing the backdrop. Nothing else. The confidence of the shape and the light is the idea.',
      light: 'a single slightly hard key from the left at a low angle that draws the long diagonal shadow, a brighter pool on the backdrop behind the darker edge of the product, one slim strip highlight along the lit edge',
      plate: 'An empty premium studio set: a seamless curved paper backdrop in a smooth gradient from {c2} to a slightly deeper tone of {c1}, with a clean flat floor. Large softbox light from the upper left, soft falloff, subtle vignette.',
      anchor: { cx: 0.5, by: 0.8, h: 0.56 } },
    { id: 'life', ic: '🏠', t: '라이프스타일', u: '사용 장면 섹션', wadiz: true, keep: true,
      d: '실제로 쓰는 공간에 자연스럽게 놓인 컷',
      scene: 'An editorial lifestyle photograph in the place where {target} would really use this {type}. The product stands on a beautiful real surface (veined stone, oiled wood, worn linen) with only two personal objects near it, both cropped by the frame, that hint at the moment just before or after use. The room behind is simple and architectural. No desk clutter, no electronics unless the product needs them.',
      light: 'low morning or late-afternoon sun entering from the side, casting window-frame light and long soft shadows across the surface, warm highlights and cool shadows like a magazine interior shoot',
      plate: 'A realistic, tidy lifestyle interior where a {type} would be used by {target}. A clear flat surface (table or counter) in the foreground, the room softly out of focus behind it. Soft natural daylight from a window on the left. 50mm lens at eye level.',
      anchor: { cx: 0.5, by: 0.78, h: 0.5 } },
    { id: 'mood', ic: '🌤️', t: '감성 무드', u: '스토리 도입부', wadiz: true, keep: true,
      d: '창가 햇살, 잎 그림자. 브랜드 이야기 시작용',
      scene: 'An emotional still life for the opening of a brand story. The product rests on softly rumpled cloth, partly in shade; the shadow of a leafy branch moves across wall, cloth and product. One single natural object (a pebble, a dried flower, a slice of fruit) lies nearby. Quiet.',
      light: 'warm low sun through a window with crisp leaf-shadow patterns, bright patches next to deep soft shade, clear air',
      plate: 'An empty editorial still-life set: a natural linen-covered surface by a window, warm morning sunlight casting soft leaf-shaped shadows across the surface and the wall behind. Calm and airy. 70mm lens, slightly low angle.',
      anchor: { cx: 0.5, by: 0.8, h: 0.52 } },
    { id: 'macro', ic: '🔍', t: '소재 클로즈업', u: '특장점 · 디테일', wadiz: true, keep: false,
      d: '질감·마감이 보이는 매크로. 장점 설명 섹션용',
      scene: 'An extreme macro of the single most beautiful material detail of the product, the part that proves "{benefit}": an edge, a cap thread, liquid seen through glass, brushed metal, a stitch, an embossed letter. The frame is filled edge to edge with real surface: fine grain, tiny scratches of light, a clean bevel. Part of the logo or label crosses the frame so the product stays recognizable.',
      light: 'light skims across the surface so that every micro-ridge has its own highlight and shadow, one crisp specular line runs along the main edge',
      plate: '', anchor: null },
    { id: 'pedestal', ic: '🏛️', t: '프리미엄 공간', u: '브랜드 가치 · 가격 설득', wadiz: true, keep: true,
      d: '실제 석재 상판과 벽. 고급스러움 강조',
      scene: 'A luxury interior still life: the product stands with its whole base on a real travertine counter in a quiet, expensive home; behind it only a plain plaster wall and the soft edge of a real window. Restraint, porous stone against the smooth product.',
      light: 'directional light from the upper left raking over the stone so every pore shows, a warm glow from the window side, long shadow falling to the right',
      plate: 'An empty real travertine counter in a quiet, expensive home, a plain plaster wall and the soft edge of a real window behind it, muted tones harmonized with {c1}. Directional light from the upper left with long shadows. 85mm lens, eye level.',
      anchor: { cx: 0.5, by: 0.66, h: 0.44 } },
    { id: 'season', ic: '🎄', t: '시즌 컨셉', u: '오픈 이벤트 · 앵콜', wadiz: true, keep: true, season: true,
      d: '오픈 시기에 맞춘 계절 연출',
      scene: 'A seasonal campaign key visual for {season} with one single bold seasonal gesture instead of scattered decorations: ({seasonProps}), used large, cropped by the frame and touching or framing the product, while the rest stays empty. It must feel like a fashion house holiday campaign, never like a gift-shop display.',
      plate: 'An empty seasonal campaign set for {season}: a clean surface in the center with a few tasteful seasonal elements around the edges ({seasonProps}). Cohesive palette with the brand color {c1}. Soft light from the upper left, 70mm lens.',
      anchor: { cx: 0.5, by: 0.78, h: 0.5 } },
    { id: 'flatlay', ic: '📐', t: '플랫레이', u: '구성품 · 패키지', wadiz: true, keep: true, top: true,
      d: '위에서 내려다본 정돈된 배치',
      scene: 'A graphic top-down arrangement: the product and three or four parts that truly belong to it (its cap, its contents, its box, a tool used with it) laid on a flat colored ground with exact parallel edges and unequal, rhythmic gaps, one item cropped by the frame. Every object throws the same crisp shadow in the same direction.',
      plate: 'An empty top-down flat lay surface seen from directly above (90 degrees): a {c2} colored surface with a few related small items arranged neatly around the edges, leaving a large clear empty area in the center. Soft even daylight, very soft shadows.',
      anchor: { cx: 0.5, cy: 0.52, h: 0.5 } },
    { id: 'pack', ic: '📦', t: '패키지와 함께', u: '구성 안내 · 선물', keep: false, needs: 'package',
      d: '실제 패키지 옆에 제품을 꺼내 놓은 컷 (패키지 사진 필요)',
      scene: 'The product and its own real retail package together: the package stands slightly behind and to one side, exactly as in the package reference with its printing intact, the product in front as if just taken out. Correct size relation between the two. One inner paper or tray may show if it is in the references. Nothing else.',
      plate: '', anchor: null },
    { id: 'set', ic: '🧩', t: '구성품 전체', u: '구성품 · 스펙 섹션', keep: false, needs: 'parts',
      d: '들어 있는 구성품을 한 화면에 정렬 (구성품 사진 필요)',
      scene: 'A precise knolling photograph of everything that comes with the product: the product itself is the largest item, every accessory from the parts reference appears exactly once, in the correct number and true relative size, aligned on an invisible grid with even gaps. No invented extra items.',
      plate: '', anchor: null },
    { id: 'hand', ic: '✋', t: '손에 든 컷', u: '크기감 · 사용감', wadiz: true, keep: false,
      d: '손만 보이게. 실제 크기가 바로 느껴지는 컷',
      scene: 'One real human hand takes hold of the product with a confident, slightly unexpected gesture (pinched by two fingertips, offered on a flat palm, lifted by the cap), showing its true scale ({size}). Only the hand, wrist and a little forearm enter from one edge; no face. The hand and the product make one clear line.',
      light: 'the light models the hand like sculpture: fine skin lines, a soft sheen on the knuckles, short natural nails, and throws the shadow of the hand and product onto the backdrop',
      plate: '', anchor: null },
    { id: 'nature', ic: '🌿', t: '자연 소재', u: '원료 · 친환경 강조', wadiz: false, keep: true,
      d: '물결·돌·식물과 함께. 원료·성분 이야기용',
      scene: 'The product stands flat on a wet dark river stone with a thin film of water running over it, surrounded by real moss, fresh leaves and droplets that match its story; soft depth behind, one leaf very close to the lens and blurred.',
      light: 'dappled daylight from above and behind so leaves glow translucent and droplets sparkle, a soft front fill on the label',
      plate: 'An empty nature-inspired set: a smooth flat natural stone in the center surrounded by water ripples and fresh leaves at the edges, clean daylight, crisp refreshing feel. 85mm lens, slightly above eye level.',
      anchor: { cx: 0.5, by: 0.72, h: 0.46 } },
    { id: 'pop', ic: '🎨', t: '컬러 팝', u: 'SNS 광고 소재', wadiz: false, keep: true,
      d: '강한 단색 배경 + 그래픽 그림자. 광고 썸네일용',
      scene: 'A bold graphic advertising shot: the product stands on a real tabletop painted in one saturated color against a wall painted in a second color, the straight line where wall and table meet cuts through the background; the shadow is a strong colored shape of its own.',
      light: 'hard direct sun-like light giving a razor-sharp black-free colored shadow, punchy contrast, clean saturated color',
      plate: 'An empty bold advertising set: a solid saturated background color that complements {c1} with a flat floor of the same color, hard direct light from the upper left. Clean and modern.',
      anchor: { cx: 0.5, by: 0.8, h: 0.55 } },
  ];
  // ---- 광고 화보 스타일 ----
  // 기준: 국내 광고 스튜디오 포트폴리오(코스메틱·룩북·제품)의 빛·구도·색 문법을 분석해 컷마다 '빛 설계(light)'를 따로 지정
  const PRO = [
    { id: 'mono', ic: '🟧', t: '톤온톤 컬러', u: '메인 비주얼 · 광고 소재', keep: true,
      d: '배경·바닥·소품을 제품 색 하나로 통일',
      scene: 'A tone-on-tone campaign still life in ONE hue sampled from the product ({c1}). The product stands with its whole base flat on a real painted table of the same hue in front of a painted wall; one folded cloth of the same hue is cropped by the frame, softly defocused. The scene runs from near-white tint in the glow to a truly dark shade of the same hue in the corners, so the single color still has full contrast.',
      light: 'a large soft key from the upper left, a pool of brighter light glowing on the backdrop directly behind the product so the background falls from light to deep, and a narrow strip light drawing one clean continuous highlight down the product edge',
      plate: 'An empty tone-on-tone set in ONE hue ({c1}): a painted wall, a painted table and one folded cloth at the frame edge, all tints and shades of that hue. A pool of brighter light glows on the backdrop behind the empty center.',
      anchor: { cx: 0.5, by: 0.82, h: 0.6 } },
    { id: 'ingredient', ic: '🍊', t: '원료 스토리', u: '성분 · 원료 강조', keep: true,
      d: '실제 원료·과일·식물을 조형적으로 쌓기',
      scene: 'A sculptural ingredient still life like a Dutch painting made modern: the product is wedged into a precarious stack of two or three real, whole, vividly colored raw materials that tell the story of a {type} (fruit, botanicals, grain, stone, wood or the material it is made from), with one cut-open piece showing wet fibers and one thin stem arching over the top. Everything touches and balances convincingly; the label stays uncovered. Fresh, glossy and appetizing, never rustic or dusty.',
      light: 'a bright, slightly hard warm key from the upper left that makes fruit skin and water beads sparkle, saturated natural colors, a luminous pale cream-to-ivory backdrop lit brighter behind the product, soft defined shadows to the right',
      plate: 'An empty ingredient still-life set: a semi-gloss table, real whole raw materials and one cut-open piece stacked sculpturally at the left and right edges, a thin stem arching at the top, creamy muted backdrop, warm directional light from the left; the center is empty.',
      anchor: { cx: 0.5, by: 0.78, h: 0.54 } },
    { id: 'water', ic: '💧', t: '워터 리플', u: '수분 · 청량감', keep: true,
      d: '얕은 물결·물방울 위에 눕힌 제품',
      scene: 'The product lies half-sunk in a shallow sheet of perfectly clear water, sending two or three fine concentric ripples outward; real water beads of mixed sizes cling to its body and bright caustic light nets dance across the surface and onto the product.',
      light: 'hard low sunlight-like key raking from the back right so ripples, beads and caustics sparkle, plus a soft white card in front to keep the label readable; a clean pale palette tinted by {c1}',
      plate: 'An empty shallow sheet of perfectly clear water seen from slightly above, fine concentric ripples and bright caustic light nets, hard low sunlight raking from the back right, clean pale palette tinted by {c1}.',
      anchor: { cx: 0.5, by: 0.8, h: 0.56 } },
    { id: 'bubble', ic: '🫧', t: '버블 · 젤 구체', u: '제형 · 감각 표현', keep: true,
      d: '커다란 투명 젤 구체에 파묻힌 제품',
      scene: 'The product is nestled at a 20-degree tilt between huge glossy translucent gel spheres in the hue of {c1}, some larger than the product itself, pressing against each other and cropped by the frame edges; tiny air bubbles are trapped inside them, and the product is faintly refracted where a sphere overlaps its lower corner (never over the label).',
      light: 'very strong backlight shining THROUGH the gel spheres so they glow from inside in a vivid, saturated hue like sunlit honey, dark refracted rims where they overlap, with small crisp softbox windows reflected on each sphere and a soft front fill on the label; a smooth luminous gradient behind',
      plate: 'Huge glossy translucent gel spheres in the hue of {c1} crowd the frame edges, backlit so they glow like amber glass, tiny air bubbles inside, a smooth luminous gradient behind; the center is empty.',
      anchor: { cx: 0.5, by: 0.8, h: 0.6 } },
    { id: 'texture', ic: '🖌️', t: '텍스처 스와치', u: '제형 · 사용감', keep: false,
      d: '제형 위에 비스듬히 얹힌 제품 + 또렷한 그림자',
      scene: 'Seen from directly above: the product lies diagonally on a smooth warm-neutral paper surface, overlapping one single confident swipe of its own contents (cream, gel, serum or the actual material it is made of) with thick ridges, peaks and a feathered end that show the real texture. Generous empty space around them; nothing else in the frame.',
      light: 'one small hard light from the upper left like clear noon sun, giving the product and the ridges of the texture a crisp, short, slightly warm shadow; wet highlights only on the raised ridges',
      plate: '', anchor: null },
    { id: 'float', ic: '☁️', t: '공중 부양', u: 'SNS 광고 · 시선 집중', keep: false, float: true,
      d: '깊은 하늘·구름 속에 던져진 듯 떠 있는 컷',
      scene: 'The product is caught in mid-air as if just tossed, tilted 25 degrees toward the camera, with one soft real element (a cloud, a folded cloth or its own pouch) crossing in front of its lower edge and two small pieces flying with it.',
      light: 'crisp high sun from the upper right with a defined highlight and a clean terminator on the product, soft bluish bounce from below, real atmospheric depth between product and clouds',
      plate: '', anchor: null },
    { id: 'stack', ic: '🧱', t: '스택 · 조형', u: '브랜드 화보 · 표지', keep: false, multi: true,
      d: '같은 제품 3개를 아슬아슬하게 쌓은 조형',
      scene: 'Three identical units of the product build one bold sculpture: lying and leaning on each other at alternating angles, balanced at real contact points. Each unit is an exact copy of the reference with its label readable.',
      light: 'a bright gradient backdrop, large softbox from the top, black flags on both sides that carve dark clean edge lines into every unit, crisp small contact shadows between them',
      plate: '', anchor: null },
    { id: 'lineup', ic: '🎨', t: '라인업 반복', u: '옵션 · 컬러 구성', keep: false, multi: true,
      d: '사선으로 줄지어 리듬을 만드는 배치',
      scene: 'Five identical units of the product stand in one tight marching row, heights stepping rhythmically, the nearest one large and sharp and the last one softly out of focus; each is an exact copy of the reference.',
      light: 'even bright top light with a long strip light from the right repeating the same slim highlight on every unit, and a row of parallel soft shadows falling to the left',
      plate: '', anchor: null },
    { id: 'lab', ic: '🧪', t: '랩 · 클리닉', u: '효능 · 신뢰도', keep: true,
      d: '유리 비커·페트리 접시로 연구소 무드',
      scene: 'A precise laboratory still life with only three glass pieces: a tall measuring glass, a round flask holding a little liquid in the hue of the product, and a petri dish, with generous empty space. The product stands slightly forward and is partly seen again as a refraction inside the flask.',
      light: 'high-key backlight from a large white panel, dark-field edge lines defining every glass rim, a soft clean reflection under the product, no clutter and no color except the product and the liquid',
      plate: 'An immaculate high-key laboratory set: a tall measuring glass, a round flask with a little liquid in the hue of {c1} and a petri dish at the left and right, dark clean edge lines on the glass, white surface, pale cool-grey backdrop; the center is empty.',
      anchor: { cx: 0.5, by: 0.82, h: 0.58 } },
    { id: 'noir', ic: '🖤', t: '다크 드라마', u: '프리미엄 · 남성 · 향', keep: true,
      d: '한 가지 진한 색 어둠 + 좁은 스팟 조명',
      scene: 'A cinematic low-key portrait of the product. It stands with its whole base on a real dark wooden or stone tabletop in an unlit room; only the edge of one real object that belongs there is caught by the light. Clear air, visible contact shadow. Moody and quiet.',
      light: 'one narrow snooted spot from the upper right that grazes the label and leaves most of the frame in darkness, a thin rim light on the opposite edge, a faint glow on the backdrop, fine film grain in the shadows',
      plate: 'An empty cinematic low-key set in one deep saturated shade of {c1} sinking to near black, a dark semi-gloss tabletop, clear air, one narrow spot of light on the empty center.',
      anchor: { cx: 0.5, by: 0.82, h: 0.58 } },
    { id: 'gift', ic: '🎁', t: '기프트 리본', u: '선물 · 시즌 프로모션', keep: true,
      d: '굵은 새틴 리본이 크게 휘감는 컷',
      scene: 'One wide, heavy satin ribbon in a rich shade of {c1} sweeps through the whole frame in two big looping folds, passes behind the product and ends in a loose bow, never hiding the logo. The product lies ON a thick fold of the ribbon as if cradled by it.',
      light: 'a broad soft key from the left that rolls long liquid highlights along the satin folds, deep soft shadows inside the folds, gentle shadow of the product on the backdrop',
      plate: 'One wide heavy satin ribbon in a rich shade of {c1} sweeps along the edges of the frame in big looping folds, backdrop in a pale tint of the same hue, long liquid highlights on the satin; the center is empty.',
      anchor: { cx: 0.5, by: 0.82, h: 0.58 } },
    { id: 'kitsch', ic: '🧸', t: '키치 플랫레이', u: 'MZ 타깃 · SNS', keep: true, top: true,
      d: '위에서 본, 소품이 흩어진 발랄한 배치',
      scene: 'A witty top-down flat lay: the product lies diagonally in the middle of a dense but rhythmic scatter of small real objects a young customer carries (hair clips, beads, keyring charms, mini scissors, candy, a charm bracelet), all in a tight three-color pastel palette built from {c1}, on a pale glossy surface. Objects are cropped at the frame edges as if the scatter continues.',
      light: 'direct on-camera flash feeling: bright, crisp, short hard shadows and tiny sparkles on beads and metal',
      plate: 'A top-down pale glossy surface with a dense rhythmic scatter of small real objects (hair clips, beads, charms, mini scissors, candy) in a tight three-color pastel palette built from {c1} around the edges, crisp flash shadows, a clear empty center.',
      anchor: { cx: 0.5, cy: 0.5, h: 0.56 } },
    { id: 'acrylic', ic: '🔮', t: '파스텔 반사', u: '썸네일 · 뷰티', keep: true,
      d: '젖은 듯한 반사 상판과 은은한 배경',
      scene: 'The product stands on a wet-looking mirror floor that reflects it completely; one real clear drinking glass stands behind it, out of focus. Nothing else.',
      light: 'a glowing backdrop as the main light so the product edges light up from behind, a soft front fill, a bright halo on the horizon line, airy high-key exposure that still keeps true blacks in the label',
      plate: 'A wet-looking mirror tabletop with one real clear drinking glass at the side, a smooth background glow going from a pale tint of {c1} at the horizon to near white, airy high-key light; the center is empty.',
      anchor: { cx: 0.5, by: 0.78, h: 0.56 } },
    { id: 'pour', ic: '🫗', t: '떨어지는 액체', u: '제형 · 시선 집중', keep: false,
      d: '가느다란 액체 줄기가 제품 위로 떨어지는 순간',
      scene: 'The product lies on its side on a low wet surface while one thin, perfectly vertical stream of clear or product-colored liquid falls from the top edge of the frame and lands on its body, spreading into a small glossy pool with a clean rim. The stream is a sharp graphic line; beads and a thin film cling to the product, the label stays readable.',
      light: 'the stream and the pool edge carry bright white highlights against a darker area behind, every droplet has a dark outline',
      plate: '', anchor: null },
    { id: 'clamp', ic: '🔩', t: '메탈 스탠드', u: '기술력 · 효능', keep: false,
      d: '실험 스탠드 집게에 고정된 제품, 차가운 정밀함',
      scene: 'The product is held in mid-air by one real black laboratory clamp on a thin vertical steel rod that runs through the whole frame. A coil of clear glass tubing or one measuring glass is cropped at the frame edge. Exact verticals and horizontals, lots of empty space, engineered and precise. The clamp grips the product at a believable place and never covers the label.',
      light: 'glass and metal are drawn by dark clean edge lines, one narrow highlight runs down the rod and the product',
      plate: '', anchor: null },
    { id: 'bind', ic: '⛓️', t: '끈 · 체인 텐션', u: '패션 · 강한 인상', keep: false,
      d: '팽팽한 끈이나 체인에 매달린 제품',
      scene: 'The product hangs in mid-air, wrapped once by one taut cord or fine metal chain that crosses the whole frame corner to corner and pulls tight; the tension is visible at every contact point. Nothing else in the frame. A jewelry-campaign attitude. The line never crosses the main name on the label.',
      light: 'metal and cord glint link by link, the edge of the product is carved out by one thin rim',
      plate: '', anchor: null },
  ];
  // ---- 모델 화보 (코스메틱·룩북) ----
  const MODEL = [
    { id: 'm_face', ic: '💄', t: '뷰티 클로즈업', u: '뷰티 메인 · 광고 소재', keep: false, person: true,
      d: '제품을 얼굴 가까이 든 뷰티 화보',
      scene: 'A beauty campaign close-up of {model}, cropped from the top of the head to just below the collarbones. A dynamic pose: head tilted and chin slightly raised, long neck, one bare shoulder turned toward the camera, lips softly parted, confident gaze straight into the lens. One hand holds the product beside the cheek with loose, elegant fingers that support it from the side and below, label facing the camera and fully readable; the product is as sharp as the eyes. Sleek pulled-back hair with a few loose strands, minimal fresh makeup with glossy lips and a flush of {c1} on the cheeks, a simple thin-strap top.',
      light: 'one large soft source close to the camera axis and slightly above, a white card under the chin, a soft gradient on a plain pale backdrop tinted by {c1}; large bright catchlights, a wet-looking luminous glow on the cheekbones, nose bridge and collarbones, bright high-key exposure' },
    { id: 'm_pose', ic: '🙆', t: '상반신 포즈', u: '브랜드 화보 · 배너', keep: false, person: true,
      d: '팔과 몸의 선을 크게 쓴 상반신 포즈',
      scene: 'A bold beauty editorial of {model} leaning over a white table, forearms folded on it, shoulders turned 30 degrees, chin resting lightly near one hand while the other hand presents the product upright on the table in front, label facing the camera. The arms form a strong triangle that leads to the product. Slicked-back hair, minimal fitted white top, bare neck.',
      light: 'crisp frontal beauty light with a small defined shadow under the jaw against a solid saturated backdrop that contrasts with the product color {c1}, clean color separation, glowing but textured skin' },
    { id: 'm_hands', ic: '🤲', t: '손 제스처', u: '사용감 · 사용법', keep: false, person: true,
      d: '얼굴 없이 두 손의 동작만 보여주는 컷',
      noFace: true,
      scene: 'Tight crop on hands only: NO face, NO head, NO shoulders anywhere in the frame. Two graceful hands and forearms of {model} enter from opposite sides: one cradles the product from below, the other touches it exactly the way it is opened or used. Short clean natural nails, relaxed fingers, believable grip pressure. Plain backdrop in a warm tint of {c1}. The product sits in the center, is large and its label is readable.',
      light: 'soft directional window-like light from the left, gentle shadow of the hands on the backdrop, natural skin tone and fine skin lines kept' },
    { id: 'm_look', ic: '🧥', t: '룩북 라이프', u: '룩북 · 상세 도입부', keep: false, person: true,
      d: '실제 공간에서 자연스럽게 쓰는 순간',
      scene: 'A lookbook photograph of {model} in a real, beautifully styled place where this {type} belongs, caught in an unposed moment while using or wearing the product. Waist-up framing, asymmetrical composition, body at an angle, eyes away from the camera, the product held or worn toward the camera in the nearer hand so it is large in the frame and as sharp as the face. Wardrobe and room share one restrained palette that lets the product stand out; the product is clearly visible, correct in scale and in focus.',
      light: 'late-morning sun through a window making real light shapes on the wall and floor, soft contrast, slightly warm film-like color, 50mm look at f/2.8 with natural depth' },
    { id: 'm_floor', ic: '🧍', t: '컬러 배경 전신', u: '룩북 표지 · 배너', keep: false, person: true,
      d: '바닥에 앉거나 기대어 큰 선을 만드는 전신 포즈',
      scene: 'A lookbook cover of {model} sitting or reclining low on a seamless set, one leg stretched toward the camera and one arm propped, so the body draws one long diagonal across the frame. The product stands or is held in the front, closer to the lens than the face, so it looks large and its name is readable. Simple modern outfit in one or two plain colors, bare or minimal accessories, calm self-assured look into the lens.',
      light: 'crisp light with one defined shadow of the body on the seamless paper, natural skin sheen on shin, collarbone and cheek' },
  ];
  MODEL.forEach(c => { c.group = 'model'; c.plate = ''; c.anchor = null; });
  const MODELS = {
    '한국 여성 20대': 'a Korean woman in her mid-20s with a natural, distinctive face',
    '한국 여성 30~40대': 'an elegant Korean woman around 40 with healthy, naturally aged skin',
    '한국 남성 20~30대': 'a Korean man around 30 with clean natural skin and short hair',
    '글로벌 여성': 'a woman in her mid-20s with freckles and natural curly hair, from an international casting',
  };
  PRO.forEach(c => { c.group = 'pro'; CONCEPTS.push(c); });
  MODEL.forEach(c => CONCEPTS.push(c));
  const PRO_SET = ['mono', 'ingredient', 'water', 'bubble', 'float', 'clamp', 'noir', 'stack'];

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
    like: true,             // 컨셉 직접 고르기 + 참고 이미지: 구도까지 같게(true) / 느낌만(false)
    styleRefs: [],          // 스타일 참고 이미지(dataURL, 최대 2장)
    cutouts: [],            // { id, src(dataURL 원본 다듬음), ref(API용 축소본), w, h, transparent }
    concepts: new Set(WADIZ_SET),
    season: '연말·겨울',
    mode: 'ai', aspect: '4:5', size: '2K', variants: 1,
    jobs: [],               // { id, c, plan(컷 설계), variant, prompt, mode, size, status, result, err, near(비슷한 컷), m(무료 측정), review, qa }
    autoSet: true,          // 컨셉을 직접 고르기 전까지는 제품 종류에 맞는 추천을 따라감
    br: false, cuts: [], brUn: [], // 촬영기획서 컷 (brief.js)
    set8: true, pick8: {}, msg8: {}, off8: new Set(), // 상세페이지 8컷: 목적 고정, 컨셉만 바꿈
    rights: false, handoff: null,   // 사용 권리 확인 · 받은 기획 원본
    gd: { screen: 'auto', carrier: 'auto', parts: null }, force8: new Set(), log: Guard.load(), seedLog: [],   // 입력 감지 설정 · 기록 때문에 꺼 둔 컷 다시 켜기 · 학습 기록
    seed: 1, plans: new Map(), // 만들기 전 컷 설계표: 'id#시안번호' → 설계
  };
  let jobSeq = 0;

  /* ---------------- 유틸 (vm-shared.js) ---------------- */
  const { today, safeName, loadImg, fileToDataURL, toast, prepCutout, removeWhiteBg, pickColors, shade, makeZip, dataURLBytes, escapeHtml } = VM;
  function v(id) { const e = el(id); return e ? e.value.trim() : ''; }

  /* ---------------- 공통 안전 규칙 (guard.js) ---------------- */
  const gText = () => [v('bName'), v('bType'), v('bBenefit'), v('bFacts')].join(' '), partsNow = () => S.gd.parts || Guard.guessParts(gText());
  const G = () => Guard.detect({ text: gText(), photos: S.cutouts, screen: S.gd.screen, carrier: S.gd.carrier, parts: partsNow(), kind: kindId(), sure: !!(v('bType') || el('bKind').dataset.touched) }), logAll = () => Guard.merge(S.seedLog, S.log);
  const house = (g, plate) => '\n' + Guard.house(g, { kind: kindId(), plate, log: logAll() });
  // 탈락 사유: 자동(무료 화면 감지) + AI 채점 + 사람. 사람이 "아니에요"를 누르면 빠짐
  const flagsOf = j => { const m = new Map(); (j.auto || []).forEach(e => m.set(e.type, { ...e, src: 'auto' })); ((j.review && j.review.errors) || []).forEach(e => m.has(e.type) || m.set(e.type, { ...e, src: 'ai' })); (j.off || []).forEach(t => m.delete(t)); j.kills.forEach(t => m.set(t, { ...(m.get(t) || {}), type: t, src: m.has(t) ? m.get(t).src : 'human' })); if (j.usd > 0 && !j.paid) m.set('cost', { type: 'cost', src: 'auto' }); return [...m.values()]; };
  // 컷 하나의 탈락 사유를 기록에 맞춤 (같은 컷·같은 사유는 한 번만, 취소하면 빠짐)
  function learn(j) { if (!j.uid) j.uid = `${today()}-${Date.now().toString(36)}-${j.id}`; const g = j.g || G(), F = flagsOf(j).filter(f => f.type !== 'cost'); S.log = S.log.filter(e => !e.id.startsWith(j.uid + ':')).concat(F.map(f => Guard.entry({ id: `${j.uid}:${f.type}`, at: today(), type: f.type, concept: j.c.id, purpose: j.purpose ? j.purpose.id : '', kind: kindId(), screen: g.screen, carrier: g.carrier, src: f.src, n: 1, note: f.where || (j.notes || {})[f.type] || '' }))); if (!Guard.save(S.log)) S.nosave = true; renderLog(); }
  // 켜진 화면 찾기: 작은 크기로 찾고, 지울 때는 원래 크기에서
  async function pixels(url, max) { const g = await loadImg(url), k = Math.min(1, max / Math.max(g.width, g.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(g.width * k)); c.height = Math.max(1, Math.round(g.height * k)); const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(g, 0, 0, c.width, c.height); return { c, x, px: x.getImageData(0, 0, c.width, c.height) }; }
  async function screenOff(url) { try { const a = await pixels(url, 2000), s = Guard.litScreen(a.px); if (!s) return null; Guard.blank(a.px, s); a.x.putImageData(a.px, 0, 0); return a.c.toDataURL('image/png'); } catch (e) { return null; } }

  /* ---------------- 프롬프트 ---------------- */
  const kindId = () => v('bKind') || Product.guessKind(v('bType') + ' ' + v('bName')), kindOf = () => Product.KINDS[kindId()];
  const sceneOf = c => (kindOf().scene || {})[c.id] || c.scene;
  // 이 컷에 보낼 제품 사진: 컨셉에 필요한 역할만 골라 씀
  const refsFor = c => Product.pick(S.cutouts, c.id);
  const refOf = c => c.raw ? c.refJ : c === S.cutouts[0] || c.transparent ? c.ref : c.refJ;   // raw: 배경을 지우지 않은 원본을 보냄
  function brief() {
    const K = kindOf(), place = K.place;
    const sz = SEASONS[S.season] || SEASONS['연말·겨울'];
    return {
      place, dir: Product.DIR[kindId()], facts: v('bFacts'), name: v('bName'), type: v('bType') || 'product', benefit: v('bBenefit'), target: v('bTarget') || 'the target customer',
      size: v('bSize'), mood: MOOD_EN[v('bMood')] || 'minimal and premium', c1: el('bColor1').value, c2: el('bColor2').value,
      avoid: v('bAvoid'), season: sz.en, seasonProps: sz.props,
    };
  }
  function fill(tpl, b) {
    return tpl.replace(/\{(\w+)\}/g, (_, k) => (b[k] || (k === 'size' ? 'its real size' : k === 'benefit' ? 'its key quality' : '')));
  }
  const AVOID_PARTS = ['a plain centered packshot on a flat gradient', 'other brands or products', 'duplicate copies of the product', 'invented logos', 'changed, misspelled or added text', 'watermarks', 'plastic CGI or 3D-render look', 'uniform flat lighting', 'grey muddy shadows', 'generic stock-photo props', 'melted or bent edges'];
  const AVOID_PERSON = ['waxy or airbrushed skin', 'extra or fused fingers', 'fingers covering the label', 'stiff catalog smile', 'an oversized or shrunken product'];
  function avoidFor(c) {
    return [...AVOID_PARTS.filter(a => !(c.multi && (a.includes('duplicate') || a.startsWith('other')))), ...(c.person || c.id === 'hand' ? AVOID_PERSON : [])].join(', ');
  }
  // 화보 기준(criteria.js)과 같은 내용을 만드는 쪽 지시로 옮긴 것
  const FINISH = 'A real medium-format studio photograph, not a render. TONE: the frame contains near-white highlights that still hold detail AND true deep darks (inside shadows, label ink, dark reflections); never an all-midtone, milky picture. MATERIAL: glass shows its thickness and bends the light, liquid has a meniscus and beads of mixed sizes, metal reflects one bright and one dark card, plastic has a soft sheen, paper and fabric show fibre. RETOUCH: dust-free, straight label, product colors matched to the reference, one cohesive grade, very subtle film grain.';
  const FINISH_PERSON = 'SKIN: luminous like a top beauty campaign but alive: visible pores, fine facial hair, natural lip lines, a few baby hairs, highlight on cheekbone, nose bridge and collarbone; no blur, no plastic. HANDS: five fingers each, natural nails, believable grip pressure, fingertips never over the label.';
  // o: { refs: 이 컷에 보낼 제품 사진들, styles: 스타일 참고 수, aspect, copySpace, model: 모델 설명 }
  const PLAN_LIGHT = (c, p) => !p || CutPlan.O[c.id] && CutPlan.O[c.id].light[0] === p.light;   // 컨셉 고유의 빛 묘사는 설계된 빛과 같은 계열일 때만 덧붙임
  function buildPrompt(c, b, o, extra) {
    const p = o.plan, v2 = { ...b, model: o.model, ...(p && c.id !== 'mono' ? { c1: p.hex } : {}) };
    return [
      `You are the lead photographer of a top Seoul advertising studio shooting the key visual of a brand campaign ("${c.t}"). Make ONE finished photograph that would sit in the studio's portfolio.${b.benefit ? ` What it must make people feel: ${b.benefit}.` : ''}`,
      `PRODUCT: ${b.name ? `"${b.name}", ` : ''}a ${b.type}.`,
      Product.refText(o.refs), Product.facts(kindId(), b),
      ...(o.purpose ? [`PURPOSE OF THIS CUT (it wins over style): ${o.purpose.en}${o.purpose.message ? ` The one thing it must say, without any text in the picture (may be in Korean): ${o.purpose.message}.` : ''}`] : []),
      `KEEP THE PRODUCT IDENTICAL: same silhouette, proportions, materials, colors, parts, logo, label layout and every printed letter. Only its angle, lighting and reflections may change to fit the scene. ${c.multi ? 'Every unit is an exact copy of this one product.' : 'Show it once.'} True real-world scale.`,
      ...(b.dir ? [`PRODUCT GROUP RULES: props: ${b.dir.prop}. Caution: ${b.dir.care}. Never show a spec, effect, accessory, award or certificate that is not visible in the references.`] : []),
      ...(o.styles ? [`STYLE REFERENCE: the last ${o.styles} image(s) are for lighting, palette and mood only. Never copy their products, logos, text or people.`] : []),
      `SCENE: ${fill(sceneOf(c), v2)}${extra ? ` Also: ${extra}.` : ''}`,
      ...(p ? [CutPlan.en(p, { person: c.person && !c.noFace })] : []),
      ...(c.light && sceneOf(c) === c.scene && PLAN_LIGHT(c, p) ? [`LIGHT DETAIL: ${fill(c.light, v2)}.`] : []),
      `COLOR & MOOD: ${b.mood}. One controlled color world built on the backdrop above; the product keeps its own exact colors and separates clearly: the area right behind it is noticeably lighter or darker than the product. No stray colors.`,
      `COMPOSITION: ${c.noFace ? 'a tight still-life crop where hands and product fill the frame, no face visible' : c.person ? 'fashion-editorial framing, the arms or the gaze draw one clear line to the product' : 'one dominant diagonal or one strong axis, real depth from the room itself, not from added shapes'}; few elements, each cropped, touching or leaning on purpose.${(o.copySpace || o.purpose && o.purpose.id === 'end') && !c.top ? ' Keep one calm, uncluttered area near the top for a headline to be added later.' : ''}`,
      `FINISH: ${FINISH}${c.noFace || c.id === 'hand' ? ' Hands: five correct fingers, real skin texture, knuckle lines and natural nails.' : c.person ? ' ' + FINISH_PERSON : ''} The product label is tack sharp. ${c.float ? 'The shadow and light on the floating product match its surroundings.' : 'Gravity is believable: every tilted, hung or stacked object is visibly held by something, with correct contact shadows and reflections.'}`,
      `AVOID: ${avoidFor(c)}${b.avoid ? `, ${b.avoid}` : ''}.`,
      `Aspect ratio ${o.aspect}. No text other than what is printed on the product.`,
    ].join('\n');
  }
  // purpose: 8컷 목적 { id, en, message }
  // 금지 소품·효과는 컷마다 본문 둘째 줄에 직접 적음 (끝의 공통 규칙만으로는 전달 양식에서 빠져 보임)
  const withBan = t => { const i = t.indexOf('\n'); return i < 0 ? `${t}\n${Guard.banText()}` : `${t.slice(0, i)}\n${Guard.banText()}${t.slice(i)}`; };
  /* 참고 이미지처럼: 참고 이미지 1장마다 1컷. 구도·소품 배치·빛·무드는 참고 이미지, 제품은 우리 사진 */
  const likeOn = () => S.like && !S.set8 && !S.br && S.styleRefs.length > 0, stylesFor = c => c.like ? S.styleRefs.slice(c.like - 1, c.like) : S.styleRefs;
  const likeCuts = () => S.styleRefs.map((_, i) => ({ id: 'like' + (i + 1), like: i + 1, ic: '🖼️', t: `참고 이미지 ${i + 1}처럼`, u: '구도·무드 그대로', keep: false, scene: 'the set-up of the layout reference' }));
  function likePrompt(c, b, extra) {
    const refs = refsFor(c), n = Math.max(1, refs.length) + 1, t = v('customConcept');
    return [
      `You are the lead photographer of a top Seoul advertising studio. The client chose one advertising photograph as the LAYOUT REFERENCE and wants the same shot with their own product. Make ONE finished photograph.`,
      `PRODUCT: ${b.name ? `"${b.name}", ` : ''}a ${b.type}.`,
      Product.refText(refs).replace('keep the camera within about 10 degrees of that view and show no unseen side', 'show only that known face, but the product may lie flat, lean or be rotated within the frame'), Product.facts(kindId(), b),
      `LAYOUT REFERENCE: the last attached image (image ${n}). It is not our product. Study it first, then match all of this:\n1. CAMERA: the same height and viewing direction (for example straight down onto a surface), distance and lens feeling.\n2. MAIN OBJECT: our product takes the exact place of the reference's product: same position in the frame, same share of the frame, same tilt, same lying, leaning or standing pose.\n3. ARRANGEMENT: the same kinds of props in the same places around it, cropped by the same edges, with the same empty areas and the same foreground and background depth.\n4. SET: the same kind of surface, backdrop and texture.\n5. LIGHT: the same direction, hardness, shadow shape and highlights.\n6. MOOD: the same palette of the set, contrast, season and feeling.\nSide by side, a viewer must say: same set, same shot, different product.`,
      `REPLACE COMPLETELY: nothing of the reference's product may remain: not its shape, cap, contents, color, logo, label, brand name or any letter. Do not copy a recognisable person. If our product has a different shape, keep its own proportions and let the props make room for it.`,
      `KEEP OUR PRODUCT IDENTICAL: same silhouette, proportions, materials, colors, parts, logo, label layout and every printed letter as in the product photos. The palette of the set never tints or recolors it. Show it once. The label is readable and tack sharp.`,
      ...(t ? [`CHANGE FROM THE REFERENCE (the client's words, may be in Korean; everything else stays like the reference): ${t}.`] : []), ...(extra ? [`Also: ${extra}.`] : []),
      `FRAME: aspect ratio ${c.aspect || S.aspect}. If the reference has another ratio, extend or trim its surroundings; never squeeze the product or cut it off more than the reference does.${el('copySpace').checked ? ' Keep one calm area near the top for a headline to be added later.' : ''}`,
      `FINISH: ${FINISH} Gravity is believable, with correct contact shadows and reflections.`,
      `AVOID: the reference's product, brand or text, a second product, watermarks, any text other than what is printed on our product${b.avoid ? `, ${b.avoid}` : ''}.`,
    ].filter(Boolean).join('\n') + '\n' + Guard.house(G(), { kind: kindId(), like: true, log: logAll() });
  }
  function aiPrompt(c, b, extra, plan, purpose) {
    if (c.like) return likePrompt(c, b, extra);
    const own = purpose && S.prompt8 && S.prompt8[purpose.id];   // 양식으로 받은 최종 프롬프트는 고치지 않고 그대로 씀
    if (own) return `${own.final}\n${Guard.banText()}${extra ? `\nAlso: ${extra}.` : ''}${own.neg ? `\nAVOID: ${own.neg}.` : ''}${house(G())}`;
    return withBan(buildPrompt(c, b, { plan, purpose, refs: refsFor(c), styles: S.styleRefs.length, aspect: c.aspect || S.aspect, copySpace: el('copySpace').checked, model: MODELS[v('modelType')] || Object.values(MODELS)[0] }, extra)) + house(G());
  }
  // 라벨 보존: 설계표의 크기·위치를 실제 합성 자리로 옮김
  function planAnchor(c, p) {
    if (!p || !c.anchor) return c.anchor;
    const h = Math.min(0.74, CutPlan.SIZE[p.size].h), cx = CutPlan.POS[p.pos].x;
    return c.top ? { cx, cy: c.anchor.cy, h } : { cx, by: Math.min(0.93, p.pos === 'low' ? 0.92 : Math.max(c.anchor.by, h + 0.12)), h };
  }
  function platePrompt(c, b, p, purpose) {
    const a = planAnchor(c, p); if (p && c.id !== 'mono') b = { ...b, c1: p.hex };
    const where = c.top
      ? 'Leave a large, completely empty and flat area in the center of the frame'
      : `Leave the spot at ${Math.round(a.cx * 100)}% from the left, with its bottom edge about ${Math.round(a.by * 100)}% down from the top, completely empty: a clear flat surface where a product about ${Math.round(a.h * 100)}% of the frame height will be placed later in post-production`;
    return withBan([
      `Create ONLY the empty background scene for a commercial product photograph (a "background plate") for a Korean Wadiz product detail page. A real ${b.type} will be composited into it later, so the scene must contain no product at all.`,
      `SCENE: ${kindOf().big ? `An empty full-size set or location for a ${b.type}: ${fill(['life', 'mood', 'season', 'nature'].includes(c.id) ? '{place}' : 'a large seamless studio cyclorama', b)}, real floor or ground in the foreground, room-scale perspective` : fill(c.plate, b)}`,
      `${where}. Match the camera to a straight-on, front-facing packshot${c.top ? ' (top-down)' : ' (slightly above eye level)'} so the composited product looks natural.`,
      ...(p ? [`BACKDROP: ${CutPlan.BG[p.bg].en.replace('{x}', p.hex)}. LIGHT: ${CutPlan.LIGHT[p.light].en}. (Light the empty set exactly this way.)`] : []),
      `MOOD & COLOR: ${b.mood}. Tight palette built on ${b.c1} and ${b.c2}.${(el('copySpace').checked || purpose && purpose.id === 'end') && !c.top ? ' Keep the top quarter calm and empty for a headline.' : ''}`,
      ...(S.styleRefs.length ? [`STYLE REFERENCE: the attached image(s) are style references only. Match their lighting, palette, set design and polish, but leave the product area empty and never copy their products, logos, text or people.`] : []),
      `PHOTOGRAPHY: ${FINISH}`,
      `AVOID: any product, bottle, box, packaging, device or object in the empty area, any text, logos or watermarks, clutter.`,
      `OUTPUT: photorealistic, aspect ratio ${c.aspect || S.aspect}.`,
    ].join('\n')) + house(G(), true);
  }
  function customConcept() {
    const t = v('customConcept'); if (!t) return null;
    return { id: 'custom', ic: '✏️', t: '직접 컨셉', u: '직접 입력', keep: true,
      scene: `${t}. The product is the clear hero of the scene, naturally placed and grounded.`,
      plate: `${t}. A clear flat empty surface for a product in the center.`,
      anchor: { cx: 0.5, by: 0.78, h: 0.5 } };
  }

  /* ---------------- 합성 (라벨 보존: 실제로 만든 배경 + 실제 누끼) ---------------- */
  function composite(plateURL, c, p) { return VM.composite(plateURL, S.cutouts[0].src, planAnchor(c, p), c.top); }
  /* ---------------- 생성 ---------------- */
  function selectedConcepts() {
    if (likeOn()) return likeCuts();
    const g = G(), list = CONCEPTS.filter(c => S.concepts.has(c.id) && Guard.allow(c.id, g).ok);
    const cu = customConcept(); if (cu) list.push(cu);
    return list;
  }
  // 상세페이지 8컷: 사진과 크기에 따라 '실제 촬영'으로 빠지는 컷이 생김
  const rows8 = () => ((g, L) => Product.set8(kindId(), S.cutouts, v('bSize'), S.pick8, (c, p) => viaHiggs() && !inApp(c).ok ? inApp(c) : Guard.allow(c, g, p, L)))(G(), logAll()).map(r => ({ ...r, c: CONCEPTS.find(c => c.id === r.concept), message: S.msg8[r.id] || '' }));
  const on8 = r => r.c && !r.block && !S.off8.has(r.id) && !(r.hold && !S.force8.has(r.id)) && !(r.id === 'size' && r.shoot);
  // claude.ai 안: 준비된 배경 + 실제 누끼 합성 (plates.js). 새 배경은 고른 때만 힉스필드 크레딧으로
  const viaHiggs = () => StudioAPI.status('image').via === 'higgs';
  const topCut = () => S.cutouts.find(x => x.role === 'top' && x.transparent), cutFor = c => c.top ? topCut() : S.cutouts[0];
  function inApp(id) {   // 이 화면에서 만들 수 있는 컨셉인지
    const c = CONCEPTS.find(x => x.id === id) || {}, no = why => ({ ok: false, why });
    if (!c.keep) return no('제품을 새로 그려야 하는 컷이라 이 화면에서는 못 만들어요. 담당자에게 맡기거나 직접 찍어주세요');
    if (c.top && !topCut()) return no('위에서 찍은 제품 사진이 있어야 해요. 사진을 넣고 역할을 \'위\'로, 배경을 지워주세요');
    return Plates.options(id, kindId(), S.season).length ? { ok: true } : no('바닥에 두는 큰 제품은 이 장면을 테이블 배경으로 만들면 어색해요. 실제로 찍어주세요');
  }
  const jobMode = c => (S.mode === 'keep' && !c.keep) ? 'ai' : S.mode;
  // 지금 고른 컷 목록 (시안 수 포함)
  function cutList() { const L = cutAll(); return viaHiggs() ? L.filter(x => x.c.id === 'custom' || inApp(x.c.id).ok) : L; }   // claude.ai 안: 실제 누끼를 합성할 수 있는 컷만
  function cutAll() { const out = []; if (S.br) { brCuts().forEach(x => { for (let i = 1; i <= S.variants; i++) out.push({ key: `br:${x.c.id}#${i}`, c: x.concept, purpose: { id: 'brief', ko: x.c.t || `컷 ${x.n}`, en: x.c.purpose || x.c.t, message: x.c.purpose }, variant: i, mode: jobMode(x.concept) }); }); return out; } if (S.set8) { rows8().filter(on8).forEach(r => { for (let i = 1; i <= S.variants; i++) out.push({ key: `${r.id}:${r.c.id}#${i}`, c: r.c, purpose: { id: r.id, ko: r.ko, en: r.en, message: r.message }, variant: i, mode: jobMode(r.c) }); }); return out; } selectedConcepts().forEach(c => { for (let i = 1; i <= S.variants; i++) out.push({ key: `${c.id}#${i}`, c, variant: i, mode: jobMode(c) }); }); return out; }
  // 컷 설계표: 이미 만든 컷과도 겹치지 않게 배정. 고른 컷·색·방식이 바뀌면 다시 짬
  let planSig = '';
  function ensurePlans(force) {
    const list = cutList(), b = brief(), done = S.jobs.filter(j => j.status === 'done' && j.plan).map(j => j.plan).slice(0, 12);
    const sig = JSON.stringify([list.map(x => x.key + x.mode), b.c1, b.c2, S.seed, done.length, S.br && S.cuts.map(c => [c.scene, c.comp, c.bg, c.props, c.ban, c.ratio, c.set]), kindId(), G().hold, partsNow().length, viaHiggs(), S.season]);
    if (!force && sig === planSig) return list;
    planSig = sig; S.plans = new Map();
    S.plates = new Map(); if (viaHiggs()) { const used = S.jobs.filter(j => j.plate).map(j => j.plate.id); list.forEach(x => { const id = Plates.pick(x.c.id, kindId(), S.season, used) || 'hero1'; used.push(id); S.plates.set(x.key, id); }); }
    if (list.length) CutPlan.make(list.map(x => ({ id: x.c.id, keep: x.mode === 'keep', ...lim() })), b, S.seed, done).forEach((p, i) => S.plans.set(list[i].key, p));
    return list;
  }
  const lim = () => ({ ref: true, whole: G().carrier || G().hold || partsNow().length > 1 });   // 각도는 원본 근처만, 구성품이 여러 개면 잘리지 않게
  function makeJob(c, variant, mode, size, plan, purpose) {
    return { id: ++jobSeq, purpose, marks: {}, kills: [], c, variant, mode, size, plan, status: 'wait', result: '', err: '', prompt: '', qa: { shape: false, logo: false, color: false } };
  }
  const refCount = (mode, c) => mode === 'keep' ? S.styleRefs.length : (S.cutouts.length ? refsFor(c).length : 1) + stylesFor(c).length;
  const costItem = j => ({ t: 'image', model: el('modelSel').value, size: j.size, refs: refCount(j.mode === 'keep' && j.c.keep ? 'keep' : 'ai', j.c) });
  // 자동 보정을 켠 경우: 채점 2번 + 재생성 1장까지 미리 견적에 넣음
  const fixItems = j => el('autoFix').checked && StudioAPI.canReview() && j.mode !== 'keep' ? [{ t: 'review' }, costItem(j), { t: 'review' }] : [];
  const freshPrompt = c => Plates.prompt(fill(c.plate || c.scene, brief()));
  async function paint(job) { const cut = cutFor(job.c) || S.cutouts[0]; if (!job.set) job.set = Plates.start(job.plate, job.plan && job.plan.size, job.plan && job.plan.pos, cut.w > cut.h * 1.5); const r = await Plates.compose(job.plate, cut.src, job.c.aspect || S.aspect, job.set, { color: el('bColor1').value }); job.zoom = r.scale; job.result = r.canvas.toDataURL('image/jpeg', .94); }
  async function runJob(job, autoFix) {
    const b = brief();
    job.status = 'run'; job.err = ''; job.review = null; job.near = null; job.m = null; job.phase = ''; renderCard(job);
    const t0 = Date.now(); job.meta = null; job.usd = 0; job.g = G(); job.auto = []; job.off = [];
    const opts = { aspect: job.c.aspect || S.aspect, size: job.size, model: el('modelSel').value, title: `${job.c.t} 1장을 만들까요?`, say: t => { job.phase = t; renderCard(job); }, onMeta: m => { job.meta = m; job.usd += m.usd || 0; } };
    try {
      if (viaHiggs()) {
        if (job.fresh != null && !job.plate.src) { job.prompt = freshPrompt(job.c); const r = await Higgs.image(job.prompt, job.fresh, opts.say); job.plate = Plates.fresh(r.image, '새로 만든 배경'); job.credits = r.credits; }
        await paint(job); job.meta = { model: job.plate.ko };
      } else if (job.mode === 'keep' && job.c.keep) {
        job.prompt = platePrompt(job.c, b, job.plan, job.purpose);
        job.result = await composite(await StudioAPI.geminiImage(job.prompt, S.styleRefs.slice(), opts), job.c, job.plan);
      } else {
        job.prompt = aiPrompt(job.c, b, job.extra, job.plan, job.purpose);
        const refs = [...refsFor(job.c).map(refOf), ...stylesFor(job.c)];
        job.result = await StudioAPI.geminiImage(job.prompt, refs, opts);
        if (autoFix) await selfFix(job, b, refs, opts);
      }
      const im = await loadImg(job.result);
      job.px = `${im.width}×${im.height}px`; job.sec = (Date.now() - t0) / 1000; job.status = 'done';
      job.f = await CutCheck.features(im); job.m = await CutCheck.measure(im); await autoCheck(job);
    } catch (e) {
      if (job.status !== 'done') { job.status = e.code === 'CANCELLED' ? 'cancel' : 'err'; job.err = e.message || String(e); }
    }
    markNear(); renderCard(job); updateResCount();
  }
  // 만든 뒤 무료 자동 검사: 꺼져 있어야 할 화면이 켜졌는지. 다른 유형은 AI 채점이나 사람이 잡음
  async function autoCheck(j) { j.auto = []; if (j.g && j.g.screen && !j.fitted && !(j.mode === 'keep' && j.c.keep)) { const a = await pixels(j.result, 900); if (Guard.litScreen(a.px)) j.auto.push({ type: 'digits', where: '화면에 켜진 숫자·글자가 보여요' }); } learn(j); }
  // 컷끼리 비교 → 비슷한 컷에 표시. 다시 뽑을지는 사용자가 정함
  function markNear() {
    const done = S.jobs.filter(j => j.status === 'done' && j.f);
    done.forEach(j => {
      let top = null; done.forEach(k => { if (k === j) return; const s = CutCheck.similarity(j.f, k.f).score; if (!top || s > top.s) top = { s, k }; }); j.alike = top ? top.s : null;
      const was = j.near && j.near.k; j.near = top && top.s >= CutCheck.NEAR ? top : null;
      if ((j.near && j.near.k) !== was) renderCard(j);
    });
  }
  const reviewInfo = (job, b) => ({ concept: job.c.t, person: !!job.c.person || job.c.id === 'hand', scene: fill(sceneOf(job.c), { ...b, model: 'the model' }) + (job.plan ? ' ' + CutPlan.en(job.plan) : ''), light: job.plan ? CutPlan.LIGHT[job.plan.light].en : '', types: Guard.askTypes(job.g || G()), parts: ((job.g || G()).parts || []).map(p => p.t) });
  // 자동 보정(기본 꺼짐): 화보 기준으로 채점 → 부족하면 지적된 점만 고쳐 1번 다시 만들고, 나은 쪽을 남김
  async function selfFix(job, b, refs, opts) {
    const product = refOf(S.cutouts[0]), info = reviewInfo(job, b);
    try {
      const first = await StudioAPI.reviewImage(product, job.result, info); job.usd += first.usd || 0; job.review = first; learn(job);
      if (first.pass || !first.fix) return;
      job.phase = `보정 중 (${first.total}점)…`; renderCard(job);
      const img = await StudioAPI.geminiImage(aiPrompt(job.c, b, `fix these weaknesses of the previous attempt: ${first.fix}`, job.plan, job.purpose), refs, opts);
      const second = await StudioAPI.reviewImage(product, img, info); job.usd += second.usd || 0;
      if (second.scores.identity >= first.scores.identity && second.total >= first.total) { job.result = img; job.review = { ...second, before: first.total }; }
    } catch (e) { console.log('[selfFix]', e.message); }
    job.phase = '';
  }
  async function runQueue(jobs, autoFix) {
    const q = jobs.slice(); const N = 2;
    await Promise.all(Array.from({ length: N }, async () => { while (q.length) await runJob(q.shift(), autoFix); }));
    StudioAPI.dropApprovals();
  }
  async function generate() {
    const st = StudioAPI.status('image');
    if (!st.ok && st.code !== 'LOGIN') { toast(st.reason); return; }
    if (!S.cutouts.length) { toast('제품 사진을 먼저 올려주세요'); return; }
    const lack = !S.set8 && !S.br && selectedConcepts().find(c => c.needs && !S.cutouts.some(p => p.role === c.needs)); if (lack) { toast(`'${lack.t}' 컷은 ${Product.ROLES[lack.needs].ko} 사진이 있어야 해요. 사진을 넣고 역할을 골라주세요`); return; }
    if (S.cutouts.some(c => c.busy)) { toast('배경을 지우는 중이에요. 끝나면 다시 눌러주세요'); return; }
    if (viaHiggs() && !S.cutouts[0].transparent) { toast('대표 사진의 배경이 지워져야 합성할 수 있어요. 사진 아래 \'배경 다시 지우기\'를 눌러주세요'); return; }
    const list = ensurePlans(); if (!list.length) { toast('컨셉을 하나 이상 골라주세요'); return; }
    if (!st.ok && !await StudioAPI.login()) return;
    const fix = el('autoFix').checked && StudioAPI.canReview();
    const jobs = list.map(x => makeJob(x.c, x.variant, x.mode, S.size, S.plans.get(x.key), x.purpose));
    el('btnGen').disabled = true;
    try {
      let one = null; if (viaHiggs() && S.fresh) { one = await StudioAPI.confirmCredits(freshPrompt(jobs[0].c), jobs.length); if (one == null) { toast('만들지 않았어요'); return; } }
      if (viaHiggs()) jobs.forEach((j, i) => { j.plate = Plates.get(S.plates.get(list[i].key)); j.fresh = one; });
      const ok = viaHiggs() || await StudioAPI.confirmCost(jobs.flatMap(j => [costItem(j), ...fixItems(j)]), { title: `연출컷 ${jobs.length}장을 만들까요?`, note: fix ? '자동 보정을 켜서, 컷마다 채점 2번과 재생성 1장까지 최대로 잡은 금액이에요.' : '' });
      if (!ok) { toast('만들지 않았어요. 비용은 없어요'); return; } jobs.forEach(j => { j.paid = true; });
      S.jobs.unshift(...jobs);
      el('results').hidden = false;
      renderGallery();
      el('results').scrollIntoView({ behavior: 'smooth', block: 'start' });
      await runQueue(jobs, fix);
      const bad = jobs.filter(j => j.status !== 'done').length, near = jobs.filter(j => j.near).length;
      toast([bad ? `${jobs.length - bad}장 완료 · ${bad}장 실패` : `${jobs.length}장 완료`, near ? `비슷한 컷 ${near}장 표시했어요` : '', '원본과 비교해 검수해 주세요'].filter(Boolean).join(' · '));
      S.seed++;
    } catch (e) { toast(e.message || String(e)); }
    finally { updateGenInfo(); }
  }

  /* ---------------- 결과 렌더 ---------------- */
  function renderGallery() {
    const g = el('gallery'); g.innerHTML = '';
    visibleJobs().forEach(j => { const d = document.createElement('div'); d.id = `job${j.id}`; g.appendChild(d); renderCard(j); });
    updateResCount();
  }
  function visibleJobs() { return el('onlyPassed').checked ? S.jobs.filter(passed) : S.jobs; }
  // 100점 검수표: 사람이 매긴 점수 > AI 제안. 다양성과 비용은 자동
  const scoresOf = j => ({ ...(j.review ? Criteria.suggest(j.review.scores) : {}), ...j.marks, variety: Criteria.variety(j.alike) });
  const gradeOf = j => Criteria.grade({ scores: scoresOf(j), kills: flagsOf(j).map(f => f.type), confirmed: j.qa.shape && j.qa.logo && j.qa.color && (!needParts(j) || !!j.qa.parts), rights: S.rights });
  const needParts = j => !!(j.g && j.g.parts && j.g.parts.length), SRC = { auto: '자동 감지', ai: 'AI 채점', human: '사람' };
  const passed = j => j.status === 'done' && gradeOf(j).state === 'pass', GS = { out: '즉시 탈락', wait: '검수 전', low: '보완 필요', pass: '합격' };
  function rubric(j) {
    const g = gradeOf(j), s = scoresOf(j), ai = j.review ? Criteria.suggest(j.review.scores) : {};
    return `<details class="nk-rub ${g.state}" ${j.open ? 'open' : ''}><summary><b>${GS[g.state]}</b>${g.total != null ? ` ${g.total}점` : ''} <span>${g.kills.length ? g.kills.join(', ') : g.state === 'wait' ? `남은 것: ${g.todo.join(', ')}` : g.low.length ? `기준 미달: ${g.low.join(', ')}` : `기준 ${Criteria.PASS}점`}</span></summary>
      ${Criteria.RUBRIC.filter(r => !r.video).map(r => `<label title="${r.d}"><span>${r.ko} <i>${r.w}</i>${!r.auto && ai[r.id] != null && j.marks[r.id] == null ? ' <em>AI 제안</em>' : ''}</span>${r.auto ? `<b>${s.variety} 자동</b>` : `<select data-mark="${r.id}" aria-label="${r.ko} 점수"><option value="">점수</option>${[10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0].map(n => `<option ${s[r.id] === n ? 'selected' : ''}>${n}</option>`).join('')}</select>`}</label>`).join('')}
      <div class="nk-kill"><b>하나라도 있으면 즉시 탈락</b>${Object.entries(Criteria.KILLS).filter(([k]) => k !== 'cost').map(([k, t]) => `<label><input type="checkbox" data-kill="${k}" ${flagsOf(j).some(f => f.type === k) ? 'checked' : ''}>${t}</label>`).join('')}</div></details>`;
  }
  // 탈락 사유와 고치는 법. 잘못 잡았으면 사람이 뺄 수 있음
  const reasons = j => { const F = flagsOf(j); return F.length ? `<ul class="nk-why">${F.map(f => `<li><b>${Guard.ERR[f.type].ko}</b> <i>${SRC[f.src]}</i>${f.where ? `<br>${escapeHtml(f.where)}` : ''}${Guard.ERR[f.type].fix ? `<br><span>${escapeHtml(Guard.ERR[f.type].fix)}</span>` : ''}${f.type !== 'cost' ? ` <button type="button" data-no="${f.type}">잘못 잡았어요</button>` : ''}</li>`).join('')}</ul>` : ''; };
  function updateResCount() {
    const done = S.jobs.filter(j => j.status === 'done').length;
    const near = S.jobs.filter(j => j.near).length, usd = S.jobs.reduce((t, j) => t + (j.usd || 0), 0);
    el('resCount').textContent = `· ${done}장 완료 · 검수 통과 ${S.jobs.filter(passed).length}장${near ? ` · 비슷한 컷 ${near}장` : ''} ${viaHiggs() ? '' : ` · 예상 ${Pricing.usd(usd)}`}`;
  }
  function renderCard(j) {
    const box = el(`job${j.id}`); if (!box) return;
    box.className = 'nk-card' + (passed(j) ? ' passed' : '');
    const modeTag = j.mode === 'keep' && j.c.keep ? '라벨 보존' : 'AI 생성', U = Pricing.usd;
    let img;
    if (j.status === 'done') img = `<img src="${j.result}" alt="${j.c.t}">`;
    else if (j.status === 'err' || j.status === 'cancel') img = `<div class="nk-ph" style="aspect-ratio:${(j.c.aspect || S.aspect).replace(':', '/')}">${j.status === 'cancel' ? '만들지 않음' : '⚠️ 실패'}</div>`;
    else img = `<div class="nk-ph" style="aspect-ratio:${(j.c.aspect || S.aspect).replace(':', '/')}"><div class="nk-spin"></div>${j.status === 'run' ? (j.phase || '만드는 중…') : '대기 중'}</div>`;
    const lab = !!j.plate, plan = lab ? '배경: ' + j.plate.ko : j.plan ? Object.values(CutPlan.ko(j.plan)).join(' · ') : '', tips = j.m ? Criteria.readMeasure(j.m) : [], one = lab ? '' : U(Pricing.price(costItem(j)).usd);
    box.innerHTML = `
      <div class="nk-card-img" data-act="view">${img}
        ${j.status === 'done' ? `<span class="nk-card-badge">${lab ? '실제 사진 합성' : `${modeTag} · ${j.size}`}</span>` : ''}</div>
      <div class="nk-card-body">
        <div><div class="nk-card-t">${j.purpose ? `${j.purpose.ko} <small>${j.c.t}</small>` : `${j.c.ic} ${j.c.t}`}${S.variants > 1 || j.variant > 1 ? ` #${j.variant}` : ''}</div><div class="nk-card-u">${escapeHtml(j.purpose && j.purpose.message || j.c.u)}</div></div>
        ${plan ? `<div class="nk-card-plan">${plan}</div>` : ''}
        ${j.status === 'done' ? `<div class="nk-card-meta" title="${j.meta && j.meta.usage ? escapeHtml(JSON.stringify(j.meta.usage)) : ''}">${lab ? `<b>실제 사진 합성</b> · ${j.credits ? j.credits + '크레딧' : '비용 없음'} · ${j.px}` : `<b>실제 생성</b> · ${escapeHtml((j.meta && j.meta.model) || '')}<br>${j.sec.toFixed(1)}초 · 예상 ${U(j.usd)} · ${j.px}`}</div>` : ''}
        ${lab && j.zoom > 1.25 ? '<div class="nk-tip">제품 사진이 작아서 흐려 보일 수 있어요. 더 큰 사진을 쓰거나 크기를 줄여주세요</div>' : ''}
        ${j.near ? `<div class="nk-near">'${escapeHtml(j.near.k.c.t)}${j.near.k.variant > 1 ? ' #' + j.near.k.variant : ''}' 컷과 비슷해요 (${Math.round(j.near.s * 100)}%)</div>` : ''}
        ${tips.map(t => `<div class="nk-tip">${escapeHtml(t)}</div>`).join('')}
        ${j.status === 'done' ? reasons(j) : ''}${j.status === 'done' && j.g && j.g.screen && !j.fitted && !flagsOf(j).some(f => f.type === 'digits') ? '<div class="nk-tip">화면이 꺼진 상태예요. 실제 화면을 합성해 주세요</div>' : ''}
        ${j.review ? `<div class="nk-rev"><b>AI 채점 ${j.review.before ? j.review.before + '→' : ''}${j.review.total}점</b> ${j.review.pass ? '기준 통과' : '부족: ' + j.review.fail.map(escapeHtml).join(', ')}</div>` : ''}
        ${j.err ? `<div class="nk-card-err">${escapeHtml(j.err)}</div>` : ''}
        ${j.status === 'done' ? `<div class="nk-qa">
          <label><input type="checkbox" data-qa="shape" ${j.qa.shape ? 'checked' : ''}>모양</label>
          <label><input type="checkbox" data-qa="logo" ${j.qa.logo ? 'checked' : ''}>로고·글자</label>
          <label><input type="checkbox" data-qa="color" ${j.qa.color ? 'checked' : ''}>색</label>${needParts(j) ? `<label><input type="checkbox" data-qa="parts" ${j.qa.parts ? 'checked' : ''}>다 보임: ${escapeHtml(j.g.parts.map(p => p.t).join('·'))}</label>` : ''}</div>${rubric(j)}` : ''}
        <div class="nk-card-acts">
          ${j.status === 'done' ? `<button class="nk-btn pri" data-act="dl">⬇ 저장</button>` : ''}
          ${j.status !== 'run' && j.status !== 'wait' ? `<button class="nk-btn" data-act="diff" title="배경·빛·각도를 다른 컷과 겹치지 않게 새로 정해서 만들기">${lab ? '다른 배경으로 한 장 더' : '다르게 다시 ' + one}</button>${lab ? '' : `<button class="nk-btn" data-act="redo" title="같은 설계로 다시">같은 설계로 ${one}</button>`}` : ''}${lab && j.status === 'done' ? '<button class="nk-btn" data-act="edit">배치·배경 고치기</button>' : ''}
          ${j.status === 'done' && j.mode !== 'keep' && j.c.keep ? `<button class="nk-btn" data-act="keep">라벨 보존으로</button>` : ''}
          ${j.status === 'done' && j.size !== '4K' && !viaHiggs() ? `<button class="nk-btn" data-act="4k">4K로</button>` : ''}
          ${j.status === 'done' && StudioAPI.canReview() ? `<button class="nk-btn" data-act="review">AI 채점 ${U(Pricing.TEXT.review)}</button>` : ''}
          ${j.status === 'done' && j.g && j.g.screen ? `<button class="nk-btn" data-act="fit">실제 화면 합성</button>` : ''}
          ${j.prompt ? `<button class="nk-btn" data-act="copy">📋 프롬프트</button>` : ''}
        </div>
      </div>`;
    box.querySelectorAll('[data-qa]').forEach(cb => cb.onchange = () => { j.qa[cb.dataset.qa] = cb.checked; renderCard(j); updateResCount(); });
    const dt = box.querySelector('.nk-rub'); if (dt) dt.ontoggle = () => { j.open = dt.open; };
    box.querySelectorAll('[data-mark]').forEach(q => q.onchange = () => { if (q.value === '') delete j.marks[q.dataset.mark]; else j.marks[q.dataset.mark] = +q.value; renderCard(j); updateResCount(); });
    box.querySelectorAll('[data-kill]').forEach(q => q.onchange = () => { const k = q.dataset.kill; j.kills = j.kills.filter(x => x !== k); j.off = (j.off || []).filter(x => x !== k); if (q.checked) j.kills.push(k); else j.off.push(k); learn(j); renderCard(j); updateResCount(); });
    box.querySelectorAll('[data-no]').forEach(q => q.onclick = () => { const k = q.dataset.no; j.kills = j.kills.filter(x => x !== k); j.off = [...(j.off || []), k]; learn(j); renderCard(j); updateResCount(); });
    box.querySelectorAll('[data-act]').forEach(btn => btn.onclick = () => cardAction(j, btn.dataset.act));
  }
  function fileName(j, ext = j.plate ? 'jpg' : 'png') {
    return `${today()}_${safeName(v('bName') || '제품')}_${safeName(j.c.t)}${j.variant > 1 ? '_' + j.variant : ''}${j.plate ? "" : "_" + j.size}.${ext}`;
  }
  async function cardAction(j, act) {
    if (act === 'view' && j.status === 'done') {
      el('viewTitle').textContent = `${j.c.t} — 원본 비교`;
      el('cmpOrig').src = S.cutouts[0].src; el('cmpRes').src = j.result;
      el('viewModal').classList.add('open'); return;
    }
    if (act === 'fit') return fitScreen(j);
    if (act === 'dl') return VM.download(j.result, fileName(j));
    if (act === 'copy') { await navigator.clipboard.writeText(j.prompt).catch(() => {}); toast('프롬프트를 복사했어요'); return; }
    if (act === 'review') {
      try { const v = await StudioAPI.reviewImage(refOf(S.cutouts[0]), j.result, reviewInfo(j, brief())); j.review = v; j.usd += v.usd || 0; learn(j); renderCard(j); updateResCount(); } catch (e) { toast(e.message); }
      return;
    }
    if (act === 'edit') return editJob(j);
    if (act === 'diff' && viaHiggs()) { const L = Plates.options(j.c.id, kindId(), S.season), more = ['hero1', 'hero2', 'stone', 'mono'], all = j.c.top ? ['linen', 'check'] : [...new Set([...L, ...more])], used = S.jobs.filter(k => k.c.id === j.c.id).map(k => k.plate && k.plate.id), id = all.find(x => !used.includes(x)) || all[used.length % all.length], nj = makeJob(j.c, j.variant, 'keep', j.size, j.plan, j.purpose); nj.plate = Plates.get(id); return addJob(j, nj); }
    if (act === 'redo' || act === 'diff') {
      // 새 카드로 만들어서 원래 컷은 남겨 둠
      const others = S.jobs.filter(k => k.plan && k.status === 'done').map(k => k.plan);
      const plan = act === 'diff' ? CutPlan.make([{ id: j.c.id, keep: j.mode === 'keep', ...lim() }], brief(), ++S.seed, [...others, ...(j.plan ? [j.plan, j.plan] : [])])[0] : j.plan;
      return addJob(j, makeJob(j.c, j.variant, j.mode, j.size, plan, j.purpose));
    }
    if (act === 'keep' || act === '4k') {
      const keep = act === 'keep' || j.mode === 'keep';
      return addJob(j, makeJob(j.c, j.variant, keep ? 'keep' : j.mode, act === '4k' ? '4K' : j.size, act === 'keep' ? CutPlan.make([{ id: j.c.id, keep: true }], brief(), ++S.seed)[0] : j.plan, j.purpose));
    }
  }

  async function addJob(from, nj) {
    if (!S.cutouts.length) return toast('제품 사진을 먼저 올려주세요');
    try { if (!viaHiggs() && !await StudioAPI.confirmCost([costItem(nj)], { title: `${nj.c.t} 1장을 만들까요?` })) return toast('만들지 않았어요. 비용은 없어요'); nj.paid = true; } catch (e) { return toast(e.message); }
    S.jobs.splice(S.jobs.indexOf(from), 0, nj); renderGallery(); await runJob(nj); StudioAPI.dropApprovals();
  }

  // 배치·배경 고치기: 고치는 동안 미리보기가 위에 고정됨. 비용 없음
  function editJob(j) {
    const set = { ...j.set }; let p = j.plate, busy = false, again = false; const cut = cutFor(j.c) || S.cutouts[0], L = Plates.LIST.filter(x => !!x.top === !!j.c.top);
    return StudioAPI.dialog(`<div class="nk-ed"><div class="nk-ed-v"><canvas></canvas></div><label>크기<input type="range" data-s="h" min=".2" max=".86" step=".01"></label><label>왼쪽 · 오른쪽<input type="range" data-s="x" min=".1" max=".9" step=".01"></label><label>${j.c.top ? '위 · 아래' : '뒤 · 앞'}<input type="range" data-s="y" min="-1" max="1" step=".02"></label><div class="nk-ed-t">${j.plate.src ? `<button type="button" data-p="new" aria-label="새로 만든 배경" style="background:url(${j.plate.src}) center/cover"></button>` : ''}${L.map(x => `<button type="button" data-p="${x.id}" title="${x.ko}" aria-label="${x.ko}" style="${Plates.thumb(x.id)}"></button>`).join('')}</div><p data-ko></p></div><div class="b"><button type="button" data-no>취소</button><button type="button" class="ok">이대로 저장</button></div>`, (d, end) => {
      d.classList.add('nk-ed-dlg'); const box = d.querySelector('.nk-ed-v'), sl = [...d.querySelectorAll('[data-s]')], own = j.plate;
      const draw = async () => { if (busy) { again = true; return; } busy = true; try { const r = await Plates.compose(p, cut.src, j.c.aspect || S.aspect, set, { color: el('bColor1').value, max: 760 }); box.replaceChildren(r.canvas); } catch (e) { toast(e.message); } busy = false; if (again) { again = false; draw(); } };
      const mark = () => { d.querySelectorAll('[data-p]').forEach(b => b.setAttribute('aria-pressed', (b.dataset.p === 'new' ? own : Plates.get(b.dataset.p)) === p)); d.querySelector('[data-ko]').textContent = '배경: ' + p.ko; };
      sl.forEach(q => { q.value = set[q.dataset.s]; q.oninput = () => { set[q.dataset.s] = +q.value; draw(); }; }); d.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { p = b.dataset.p === 'new' ? own : Plates.get(b.dataset.p); mark(); draw(); });
      let at = null; box.onpointerdown = e => { at = [e.clientX, e.clientY, set.x, set.y]; box.setPointerCapture(e.pointerId); }; box.onpointermove = e => { if (!at) return; const r = box.getBoundingClientRect(); set.x = Math.max(.1, Math.min(.9, at[2] + (e.clientX - at[0]) / r.width)); set.y = Math.max(-1, Math.min(1, at[3] + (e.clientY - at[1]) / r.height * 4)); sl.forEach(q => { q.value = set[q.dataset.s]; }); draw(); }; box.onpointerup = box.onpointercancel = () => { at = null; };
      d.querySelector('.ok').onclick = () => end(true); mark(); draw();
    }).then(async ok => { if (!ok) return; j.set = set; j.plate = p; j.meta = { model: p.ko }; j.qa = { shape: false, logo: false, color: false }; j.marks = {}; j.kills = []; j.fitted = false; await paint(j); const im = await loadImg(j.result); j.px = `${im.width}×${im.height}px`; j.f = await CutCheck.features(im); j.m = await CutCheck.measure(im); await autoCheck(j); markNear(); renderCard(j); updateResCount(); toast('저장했어요'); });
  }
  function projectJson(jobs) {
    return {
      tool: 'VISUAL MAKER STUDIO · 누끼 연출', created: new Date().toISOString(),
      brief: { 제품명: v('bName'), 종류: v('bType'), 장점: v('bBenefit'), 타깃: v('bTarget'), 크기: v('bSize'), 무드: v('bMood'), 제품군: kindOf().ko, 구조: v('bFacts'), 사진: S.cutouts.map(c => ({ 역할: Product.ROLES[c.role].ko, 메모: c.note })), 컬러: [el('bColor1').value, el('bColor2').value], 피할것: v('bAvoid') },
      settings: { 비율: S.aspect, 모델: el('modelSel').value, 시즌: S.season },
      cuts: jobs.map(j => ({ file: fileName(j), 목적: j.purpose ? j.purpose.ko : null, 컨셉: j.c.t, 용도: j.c.u, 방식: j.mode === 'keep' && j.c.keep ? '라벨 보존(AI 배경 + 누끼 합성)' : 'AI 생성', 설계: j.plan ? CutPlan.ko(j.plan) : null, 생성모델: j.meta && j.meta.model, 걸린초: j.sec && +j.sec.toFixed(1), 예상비용USD: j.usd, 해상도: j.size, 비슷한컷: j.near ? j.near.k.c.t : null, 채점: j.review ? j.review.scores : null, 검수: (g => ({ 결과: GS[g.state], 총점: g.total, 즉시탈락: g.kills, 탈락근거: flagsOf(j).map(f => `${Guard.ERR[f.type].ko} (${SRC[f.src]})${f.where ? ': ' + f.where : ''}`), 화면합성: !!j.fitted, 남은것: g.todo }))(gradeOf(j)), 검수통과: passed(j), prompt: j.prompt })),
    };
  }
  // 전달 파일: 받은 원본은 그대로 두고 컷별 프롬프트·설계·검수만 더함. 이미지를 만들지 않아도 저장됨
  // 촬영기획서에서 만들지 않는 컷도 담당자가 보게 적음
  const brOut = k => judged().filter(x => x.j.k === k).map(({ c, n, j }) => `${n}. ${c.t || '이름 없음'}: ${[].concat(j.why || []).map(w => w.t || w).join(' / ')}${[['장면', c.scene || c.purpose], ['구도', c.comp], ['배경', c.bg], ['소품', c.props], ['금지', c.ban], ['비율', c.ratio]].filter(p => p[1]).map(p => ` | ${p[0]}: ${p[1]}`).join('')}`);
  function handoffYaml() {
    const b = brief(), list = ensurePlans(), h = S.handoff, form = { product_name: v('bName'), category: v('bType'), main_benefit: v('bBenefit'), target_customer: v('bTarget'), size: v('bSize'), fixed_parts: v('bFacts'), avoid: v('bAvoid') }, U = Handoff.UNKNOWN;
    const cuts = list.map((x, i) => { const p = S.plans.get(x.key), keep = x.mode === 'keep' && x.c.keep; return { n: i + 1, purpose: x.purpose ? x.purpose.id : 'free', purpose_ko: x.purpose ? x.purpose.ko : x.c.t, message: x.purpose && x.purpose.message || U, concept: x.c.t, layout: x.c.like ? { 참고: `참고 이미지 ${x.c.like}과 같은 구도·소품 배치·빛·무드` } : p ? CutPlan.ko(p) : {}, aspect: S.aspect, method: keep ? '배경만 AI, 제품은 실제 누끼 합성' : 'AI 생성', final_prompt: keep ? platePrompt(x.c, b, p, x.purpose) : aiPrompt(x.c, b, '', p, x.purpose), negative_prompt: [!keep && x.purpose && S.prompt8 && S.prompt8[x.purpose.id] ? S.prompt8[x.purpose.id].neg : [avoidFor(x.c), b.avoid].filter(Boolean).join(', '), Guard.banNeg()].filter(Boolean).join(', '), generated: S.jobs.some(j => j.status === 'done' && j.c.id === x.c.id && (j.purpose || {}).id === (x.purpose || {}).id) }; });
    const add = { made: today(), note: '프롬프트와 설계. generated 가 true 인 컷만 실제로 만든 이미지가 있음', product_group: kindOf().ko, group_rules: Product.DIR[kindId()].ko, banned_props: Guard.BAN_KO.prop, banned_effects: Guard.BAN_KO.fx, device_on_product: (g => g.carrier ? `있음 (${g.why.carrier})` : g.ask ? '확인 필요' : `없음 (${g.why.carrier})`)(G()), input_check: G().warn.map(w => w.m), ...(S.br ? { ask_cuts: brOut('ask') } : {}), blocked_cuts: S.br ? [] : S.set8 ? rows8().filter(r => r.block).map(r => `${r.ko}: ${r.shoot}`) : [], need_check: h ? h.ask : Handoff.FIELDS.filter(([k, , m]) => m && k in form && !form[k]).map(([, t]) => `${t.replace(/\s*\(.*$/, '')}: ${U}`), changed_in_form: h ? Object.keys(form).filter(k => h.ok[k] && form[k] !== h.ok[k].replace(/\n/g, k === 'fixed_parts' ? '\n' : ' ')).map(k => `${k}: ${form[k] || '비움'}`) : [], must_shoot: S.br ? brOut('shoot') : S.set8 ? rows8().filter(r => r.shoot).map(r => `${r.ko}: ${r.shoot}`) : [], cuts, reviews: S.jobs.filter(j => j.status === 'done').map(j => { const g = gradeOf(j); return { file: fileName(j), purpose: j.purpose ? j.purpose.ko : j.c.t, result: GS[g.state], total: g.total == null ? U : g.total, kills: g.kills, todo: g.todo }; }), estimated_cost_usd: +S.jobs.reduce((t, j) => t + (j.usd || 0), 0).toFixed(4) };
    return Handoff.attach(h ? h.raw : '', add);
  }
  /* ---------------- 이미지 생성 = 제작 요청 묶음 (order.js) ---------------- */
  let order = null;
  function buildOrder() {
    const go = (id, t) => { el(id).scrollIntoView({ behavior: 'smooth', block: 'center' }); toast(t); };
    if (!S.cutouts.length) return go('dropZone', '제품 사진을 먼저 올려 주세요');
    if (S.cutouts.some(c => c.busy)) return go('cutouts', '배경을 지우는 중이에요. 끝나면 다시 눌러 주세요');
    const b = brief(), list = cutAll(); if (!list.length && !(S.br && S.cuts.length)) return go('conceptCount', '컷을 하나 이상 골라 주세요');
    const pic = S.cutouts.map((c, i) => { const n = `${String(i + 1).padStart(2, '0')}_${safeName(Product.ROLES[c.role].ko)}`; return { c, n, orig: `${n}.${/^data:image\/(\w+)/.exec(c.orig)[1].replace('jpeg', 'jpg')}` }; }), nm = c => (pic.find(p => p.c === c) || {}).orig;
    const photos = pic.flatMap((p, i) => [{ name: p.orig, url: p.c.orig, main: !i }, ...(p.c.transparent && p.c.src !== p.c.orig ? [{ name: `${p.n}_배경제거.png`, url: p.c.src }] : [])]), style = S.styleRefs.map((u, i) => ({ name: `스타일참고_${i + 1}.png`, url: u }));
    const plan = CutPlan.make(list.map(x => ({ id: x.c.id, keep: x.mode === 'keep', ...lim() })), b, S.seed, []), ai = list.map((x, i) => {
      const p = S.plans.get(x.key) || plan[i], keep = !viaHiggs() && x.mode === 'keep' && x.c.keep && !!(cutFor(x.c) || S.cutouts[0]).transparent, k = CutPlan.ko(p), P = x.purpose, src = S.br ? judged().find(z => 'brief_' + z.c.id === x.c.id) : null, f = src ? src.c : {}, sty = x.c.like ? style.slice(x.c.like - 1, x.c.like) : style;
      const send = c => { const z = pic.find(q => q.c === c); return !z ? '' : refOf(c) === c.ref && c.transparent && photos.some(q => q.name === `${z.n}_배경제거.png`) ? `${z.n}_배경제거.png` : z.orig; };
      return { id: x.key, gen: { model: el('modelSel').value, size: S.size, refs: keep ? sty.map(z => z.name) : [...refsFor(x.c).map(send), ...sty.map(z => z.name)].filter(Boolean), keep: keep ? { src: send(cutFor(x.c) || S.cutouts[0]), anchor: planAnchor(x.c, p), top: !!x.c.top } : null }, t: (P ? P.ko : x.c.t) + (x.variant > 1 ? ` ${x.variant}안` : ''), how: 'ai', ratio: x.c.aspect || S.aspect, at: src ? src.n : 0, refs: keep ? sty.map(z => z.name) : [...refsFor(x.c).map(nm), ...sty.map(z => z.name)].filter(Boolean),
        rows: [['목적', P && P.message], ['컨셉', src ? '' : x.c.t], ['장면', f.scene], ['구도', f.comp], ['배경', f.bg], ['소품', f.props], ['금지', f.ban], ['비율', x.c.aspect || S.aspect], ['방식', keep ? '배경만 만들고 배경 제거한 제품 사진을 그대로 합성' : '제품 사진을 함께 올려 만들기'], x.c.like ? ['설계', `스타일참고_${x.c.like}.png와 같은 구도·소품 배치·빛·무드, 제품만 교체`] : ['설계', Object.values(k).join(' · ')], ['바꿀 점', x.c.like ? v('customConcept') : '']], prompts: [['지시문', keep ? platePrompt(x.c, b, p, P) : aiPrompt(x.c, b, '', p, P)]] }; });
    const rest = S.br ? judged().filter(z => z.j.k !== 'ai').map(({ c, n, j }) => ({ id: 'br:' + c.id, t: c.t || `컷 ${n}`, how: j.k, ratio: brAsp.includes(c.ratio) ? c.ratio : '', at: n, refs: [], prompts: [], rows: [['이유', [].concat(j.why || []).join(' / ')], ...Brief.FIELDS.filter(([k]) => !['t', 'n'].includes(k) && c[k]).map(([k, t]) => [t, c[k]])] })) : [];
    const cuts = [...ai, ...rest].sort((x, y) => x.at - y.at).map((c, i) => ({ ...c, n: i + 1 })), info = [['제품명', v('bName')], ['제품 종류', v('bType')], ['가장 큰 장점', v('bBenefit')], ['주 타깃', v('bTarget')], ['실제 크기', v('bSize')], ['무드', v('bMood')], ['브랜드 컬러', `${el('bColor1').value}, ${el('bColor2').value}`], ['틀리면 안 되는 구조', v('bFacts').replace(/\n/g, ' / ')], ['피할 것', v('bAvoid')], ['해상도', S.size]];
    const need = S.br || !S.set8 ? [] : rows8().filter(z => z.shoot && !on8(z)).map(z => `${z.ko} 컷은 실제 촬영: ${z.shoot}`);
    return { product: v('bName'), info, notes: [...info.slice(0, 5).filter(([, t]) => !t).map(([k]) => `${k} 비어 있음`), ...need], photos: [...photos, ...style], cuts, files: [{ name: '전달양식.yaml', text: handoffYaml() }] };
  }
  // 컷 하나를 서버에서 실제로 생성. 요청에 담아 둔 사진과 지시문을 그대로 써서, 새로고침한 뒤에도 다시 만들 수 있음
  const read = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(new Error('사진을 읽지 못했어요')); r.readAsDataURL(b); });
  const GEN = {
    status: () => HandMade.gen('image'), item: (c, R) => ({ t: 'image', model: c.gen.model, size: c.gen.size, refs: c.gen.refs.filter(n => R.photos.some(p => p.name === n)).length }),
    async make(c, R, note) {
      const g = c.gen, src = n => read(R.photos.find(p => p.name === n).blob), refs = []; for (const n of g.refs) if (R.photos.some(p => p.name === n)) refs.push(await VM.refJpeg(await src(n))); let m = {};
      const text = c.prompts[0][1] + (note ? `\nCORRECTION: the client reviewed the previous version and asks for this change (Korean): ${note.slice(0, 500)}. Fix it without changing the product itself.` : '');
      let img = await StudioAPI.geminiImage(text, refs, { aspect: c.ratio || S.aspect, size: g.size, model: g.model, title: `'${c.t}' 이미지를 만들까요?`, onMeta: x => { m = x; } }); if (g.keep) img = await VM.composite(img, await src(g.keep.src), g.keep.anchor, g.keep.top);
      return { data: img, ext: (/^data:image\/(\w+)/.exec(img) || [, 'png'])[1].replace('jpeg', 'jpg'), made: { model: m.model, usd: m.usd, ms: m.ms } };
    } };
  // 넣은 완성 이미지 무료 검사: 너무 밝거나 밋밋한지, 꺼져 있어야 할 화면이 켜졌는지
  async function inspect(url) { const t = Criteria.readMeasure(await CutCheck.measure(url)); if (G().screen && Guard.litScreen((await pixels(url, 900)).px)) t.push('화면에 켜진 숫자나 글자가 보여요. 원본과 비교해 주세요'); return t; }
  function applyHandoff(h) {
    S.handoff = h; const o = h.ok, put = (id, t) => { if (t) { el(id).value = t; } }; put('bName', o.product_name); put('bType', o.category); put('bBenefit', o.main_benefit); put('bTarget', o.target_customer); put('bSize', o.size); put('bFacts', [o.fixed_parts, o.label_text && `라벨 글자: ${o.label_text}`].filter(Boolean).join('\n')); put('bAvoid', o.avoid);
    const m = [...el('bMood').options].find(x => x.value === o.mood); if (m) { el('bMood').value = m.value; el('bMood').dataset.touched = '1'; } const cs = (o.colors || '').match(/#[0-9a-f]{6}\b/gi) || []; if (cs[0]) { el('bColor1').value = cs[0].toLowerCase(); colorTouched = true; } if (cs[1]) el('bColor2').value = cs[1].toLowerCase();
    el('bKind').value = Handoff.kind(o, Product.guessKind); el('bKind').dataset.touched = '1'; S.msg8 = Object.fromEntries(Object.entries(h.cuts).filter(([k, t]) => Product.PURPOSES[k] && t)); S.prompt8 = Object.fromEntries(Object.entries(h.prompts).filter(([k]) => Product.PURPOSES[k])); S.set8 = true; S.rights = h.rights.photo && h.rights.logo; el('rightsOk').checked = S.rights; showAsk(); syncKind(); render8(); updateGenInfo(); renderGallery(); toast(h.ask.length ? `칸에 넣었어요. 확인할 것이 ${h.ask.length}개 있어요` : '칸에 넣었어요');
  }
  function showAsk() { const a = S.handoff ? S.handoff.ask : [], q = el('askBox'); q.hidden = !a.length; q.innerHTML = a.length ? `<b>확인 필요 ${a.length}개</b><ul>${a.map(t => `<li>${escapeHtml(t)}</li>`).join('')}</ul>` : ''; }
  /* ---------------- 촬영기획서 → 컷 목록 ----------------  읽기·분류는 brief.js, 규칙은 guard.js */
  const BRK = 'vm_brief_v1', brSave = () => { try { localStorage.setItem(BRK, JSON.stringify({ cuts: S.cuts, un: S.brUn })); } catch (e) { /* 저장이 막힌 화면 */ } };
  const brG = () => ({ ...G(), known: S.gd.carrier === 'no' }), judged = () => { const g = brG(), L = logAll(); return S.cuts.map((c, i) => ({ c, n: i + 1, j: Brief.judge(c, g, L) })); }, brAsp = ['4:5', '1:1', '3:4', '9:16', '16:9'];
  // 생성 가능 컷 → 만들기에 쓰는 컨셉. 규칙에 걸린 말은 뺀 글만 씀
  const brCuts = () => { const g = brG(); return judged().filter(x => x.j.k === 'ai').map(x => { const s = Brief.safe(x.c, g), t = [s.scene || s.purpose, s.bg && `배경: ${s.bg}`, s.props && s.props !== '없음' ? `소품: ${s.props}` : '소품 없음', s.comp && `구도: ${s.comp}`, s.light && `조명: ${s.light}`, s.model && `인물: ${s.model}`].filter(Boolean).join('. '); return { ...x, concept: { id: 'brief_' + x.c.id, ic: '📋', t: x.c.t || `컷 ${x.n}`, u: '촬영기획서', keep: true, avoid: s.ban && s.ban !== '없음' ? s.ban : '', aspect: brAsp.includes(x.c.ratio) ? x.c.ratio : '', scene: `${t}. The product is the clear hero of the scene, naturally placed and grounded.${s.ban && s.ban !== '없음' ? ` Not allowed in this cut: ${s.ban}.` : ''}`, plate: `${t}. A clear flat empty surface for a product in the center.`, anchor: { cx: .5, by: .78, h: .5 } } }; }); };
  function brMsg(t, bad) { const m = el('brMsg'); m.hidden = !t; m.className = 'nk-br-msg' + (bad ? ' bad' : ''); m.textContent = t; }
  async function takeBrief(text, name) {
    const r = Brief.parse(text); if (!r.cuts.length) return brMsg('컷을 찾지 못했어요. 표의 첫 줄에 "목적, 구도, 배경" 같은 이름이 있거나, "컷 1. 첫 화면" 아래에 "목적: …"처럼 적혀 있어야 읽을 수 있어요', true);
    let keep = []; if (S.cuts.length) { const v = await brAsk(`"${name}"에서 ${r.cuts.length}컷을 찾았어요. 지금 목록 ${S.cuts.length}컷은 어떻게 할까요?`, [['add', '지금 목록 뒤에 더하기'], ['new', '새 목록으로 바꾸기 (지금 목록은 지워져요)']]); if (!v) return; if (v === 'add') keep = S.cuts; }
    S.cuts = [...keep, ...r.cuts].slice(0, Brief.MAX); S.brUn = r.un; S.br = true; brSave(); render8(); updateGenInfo(); const J = judged(), c = k => J.filter(x => x.j.k === k).length; brMsg(`${name}: ${r.how} 모양으로 읽어서 ${r.cuts.length}컷을 만들었어요. 생성 가능 ${c('ai')} · 실제 촬영 ${c('shoot')} · 확인 필요 ${c('ask')}${r.over ? `. ${Brief.MAX}컷까지라 ${r.over}컷은 뺐어요` : ''}`); el('brList').scrollIntoView({ block: 'start', behavior: 'smooth' });
  }
  function brAsk(msg, L) { return new Promise(ok => { const d = document.createElement('dialog'); d.className = 'nk-br-dlg'; let v = ''; d.innerHTML = `<p>${escapeHtml(msg)}</p>${L.map(([k, t]) => `<button type="button" class="nk-br-b" data-v="${k}">${escapeHtml(t)}</button>`).join('')}<button type="button" class="nk-br-b" data-v="">취소</button>`; d.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { v = b.dataset.v; d.close(); }); d.onclose = () => { d.remove(); ok(v); }; document.body.appendChild(d); d.showModal(); }); }
  async function briefFile(f) { if (!f) return; try { brMsg('파일 읽는 중…'); const r = await FileText.read(f, t => brMsg(t)); brMsg(''); if (/\.pdf$/i.test(f.name) && Brief.parse(r.text).how !== '표' && r.text.split('\n').some(l => l.split(/\s+/).length > 3 && ['목적', '구도', '배경', '소품', '비율', '금지'].filter(w => l.includes(w)).length >= 3 && !/[:：]/.test(l))) return brMsg('이 PDF의 표는 칸이 나뉘어 있지 않아서 컷을 정확히 못 만들어요. 워드(docx) 원본을 넣거나, 표를 복사해서 붙여넣어 주세요', true); await takeBrief(r.text, f.name); if (r.note) brMsg(`${el('brMsg').textContent}. ${r.note}`); } catch (e) { brMsg(e.message || '파일을 읽지 못했어요', true); } }
  const brGrow = t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; };
  function renderBrief() {
    const box = el('brList'), J = judged(), c = k => J.filter(x => x.j.k === k).length, hits = J.flatMap(x => x.j.hits.map(h => ({ ...h, n: x.n }))); el('segBrief').hidden = !S.cuts.length; if (!S.cuts.length) S.br = false; el('brCount').textContent = S.cuts.length ? `${S.cuts.length}컷` : ''; const set = el('briefSet'); set.hidden = !S.br; if (S.br) set.innerHTML = `위 목록의 <b>생성 가능 ${c('ai')}컷</b>을 만들어요. 실제 촬영 ${c('shoot')}컷과 확인 필요 ${c('ask')}컷은 만들지 않아요.`;
    if (!S.cuts.length) { box.innerHTML = ''; return; }
    box.innerHTML = `<div class="nk-br-sum"><p><b>${c('ai')}</b>생성 가능</p><p><b>${c('shoot')}</b>실제 촬영 필요</p><p class="${c('ask') ? 'q' : ''}"><b>${c('ask')}</b>확인 필요</p><div><button type="button" class="nk-br-b" data-x="shoot">촬영 목록 저장</button><button type="button" class="nk-br-b" data-x="all">전체 목록 저장</button><button type="button" class="mini-link" data-x="clear">목록 비우기</button></div></div>
      ${hits.length ? `<div class="nk-br-hit"><b>오류 학습 규칙으로 막은 것 ${hits.length}개</b><ul>${hits.map(h => `<li>컷 ${h.n}. ${escapeHtml(h.m)}</li>`).join('')}</ul></div>` : ''}${S.brUn.length ? `<details class="nk-br-un"><summary>컷으로 읽지 않은 글 ${S.brUn.length}줄</summary><p>${S.brUn.map(escapeHtml).join('<br>')}</p></details>` : ''}
      ${J.map(({ c, n, j }) => `<article class="nk-br-c ${j.k}" data-id="${c.id}"><header><b class="n">${n}</b><input data-f="t" value="${escapeHtml(c.t)}" placeholder="컷 이름" aria-label="컷 이름"><span class="k">${Brief.KO[j.k]}</span><span class="mv"><button type="button" data-a="up" aria-label="위로" ${n === 1 ? 'disabled' : ''}>↑</button><button type="button" data-a="down" aria-label="아래로" ${n === J.length ? 'disabled' : ''}>↓</button><button type="button" data-a="del">삭제</button></span></header>
        <p class="w">${escapeHtml(j.why)}</p>${j.lock ? '' : `<div class="pick"><button type="button" data-k="ai" aria-pressed="${c.set === 'ai'}">생성 가능으로</button><button type="button" data-k="shoot" aria-pressed="${c.set === 'shoot'}">실제 촬영으로</button>${c.set ? '<button type="button" data-k="">자동으로</button>' : ''}</div>`}
        ${j.hits.map(h => `<p class="h"><b>${h.act === 'stop' ? '막음' : '뺐음'}</b> ${escapeHtml(h.m)}</p>`).join('')}${j.past.map(p => `<p class="h"><b>전에 난 오류</b> 비슷한 제품에서 "${escapeHtml(Guard.ERR[p.type].ko)}"로 ${p.n}번 탈락했어요</p>`).join('')}
        <div class="fs">${Brief.FIELDS.map(([k, t]) => `<label class="${c[k] || k === 'scene' ? '' : 'no'}"><span>${t}</span>${k === 'ratio' ? `<input data-f="ratio" list="brRatio" value="${escapeHtml(c.ratio)}" placeholder="자료 필요">` : `<textarea rows="1" data-f="${k}" placeholder="${k === 'scene' ? '어떤 장면인지' : '자료 필요'}">${escapeHtml(c[k])}</textarea>`}</label>`).join('')}</div>${j.k === 'ai' && c.ratio && !brAsp.includes(c.ratio) ? `<p class="h">${escapeHtml(c.ratio)} 비율은 여기서 못 만들어서, 아래 출력 설정의 비율(${S.aspect})로 만들어요</p>` : ''}</article>`).join('')}<datalist id="brRatio">${brAsp.map(a => `<option value="${a}">`).join('')}</datalist><button type="button" class="nk-br-b" data-x="add">+ 컷 추가</button>`;
    const re = () => { brSave(); const y = scrollY; render8(); updateGenInfo(); scrollTo(0, y); }; box.querySelectorAll('textarea').forEach(brGrow);
    box.querySelectorAll('.nk-br-c').forEach(d => { const c = S.cuts.find(x => x.id === d.dataset.id), i = S.cuts.indexOf(c); d.querySelectorAll('[data-f]').forEach(q => { q.oninput = () => { c[q.dataset.f] = q.value; if (q.tagName === 'TEXTAREA') brGrow(q); brSave(); }; q.onchange = () => { c[q.dataset.f] = q.value.trim(); if (q.dataset.f === 'ratio') c.ratio = Brief.ratioOf(c.ratio) || c.ratio; setTimeout(re, 0); }; });
      d.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { c.set = b.dataset.k; re(); }); d.querySelectorAll('[data-a]').forEach(b => b.onclick = async () => { const a = b.dataset.a; if (a === 'del') { if (!await brAsk(`컷 ${i + 1}. ${c.t || '이름 없음'}을 목록에서 뺄까요?`, [['y', '빼기']])) return; S.cuts.splice(S.cuts.indexOf(c), 1); } else { const k = i + (a === 'up' ? -1 : 1); if (k < 0 || k >= S.cuts.length) return; S.cuts.splice(i, 1); S.cuts.splice(k, 0, c); } re(); }); });
    box.querySelectorAll('[data-x]').forEach(b => b.onclick = async () => { const x = b.dataset.x; if (x === 'add') { S.cuts.push(Brief.blank({ t: `컷 ${S.cuts.length + 1}` })); return re(); } if (x === 'clear') { if (await brAsk(`컷 ${S.cuts.length}개를 모두 지울까요? 되돌릴 수 없어요`, [['y', '모두 지우기']])) { S.cuts = []; S.brUn = []; S.br = false; brMsg(''); re(); } return; } if (x === 'shoot' && !c('shoot')) return toast('실제 촬영 컷이 없어요'); VM.downloadBlob(new Blob([Brief.toMd(S.cuts, brG(), logAll(), { name: v('bName'), date: today(), only: x === 'shoot' ? 'shoot' : '' })], { type: 'text/markdown' }), `${today()}_${safeName(v('bName') || '제품')}_${x === 'shoot' ? '촬영목록' : '컷목록'}.md`); });
  }
  function bindBrief() {
    try { const d = JSON.parse(localStorage.getItem(BRK) || 'null'); if (d && Array.isArray(d.cuts) && d.cuts.length) { S.cuts = d.cuts.filter(x => x && typeof x === 'object').slice(0, Brief.MAX).map(x => { const c = Brief.blank({}); Object.keys(c).forEach(k => { if (k !== 'id' && typeof x[k] === 'string') c[k] = x[k]; }); return c; }); S.brUn = Array.isArray(d.un) ? d.un.map(String) : []; S.br = true; brMsg('지난번 컷 목록을 이어서 열었어요'); } } catch (e) { /* 없음 */ }
    const dz = el('brDrop'), fi = el('brInput'); el('brFile').onclick = () => fi.click(); fi.onchange = () => { const f = fi.files[0]; briefFile(f); fi.value = ''; }; ['dragenter', 'dragover'].forEach(k => dz.addEventListener(k, e => { e.preventDefault(); dz.classList.add('over'); })); ['dragleave', 'drop'].forEach(k => dz.addEventListener(k, e => { e.preventDefault(); dz.classList.remove('over'); })); dz.addEventListener('drop', e => briefFile(e.dataTransfer.files[0]));
    el('brGo').onclick = () => { const t = el('brText').value; if (!t.trim()) return toast('기획서를 먼저 붙여넣어 주세요'); takeBrief(t, '붙여넣은 기획서'); }; el('brSample').onclick = () => takeBrief(Brief.SAMPLE, '샘플 기획서 (가상)');
  }
  /* ---------------- 상세페이지 8컷 ---------------- */
  function render8() {
    renderBrief(); el('set8Box').hidden = !S.set8 || S.br; el('customRow').hidden = S.set8 || S.br; el('conceptBox').hidden = S.set8 || S.br || likeOn(); renderLike(); el('set8Seg').querySelectorAll('.seg-btn').forEach(b => b.classList.toggle('on', b.dataset.s8 === (S.br ? 'b' : S.set8 ? '1' : '0'))); if (S.br) { el('conceptCount').textContent = `${brCuts().length}컷`; return; } if (!S.set8) { renderConcepts(); if (likeOn()) el('conceptCount').textContent = `참고 이미지 ${S.styleRefs.length}장`; return; } const L = rows8(); el('conceptCount').textContent = `${L.filter(on8).length}컷`; el('dir8').textContent = `${kindOf().ko}: ${Product.DIR[kindId()].ko}`;
    el('set8').innerHTML = L.map((r, i) => `<div class="nk-8 ${on8(r) ? '' : 'off'}" data-id="${r.id}"><label class="nk-8t"><input type="checkbox" data-on ${on8(r) ? 'checked' : ''} ${r.block ? 'disabled' : ''}><b>${i + 1}. ${r.ko}</b></label><select data-c aria-label="${r.ko} 컨셉">${r.options.map(id => { const c = CONCEPTS.find(x => x.id === id); return `<option value="${id}" ${id === r.concept ? 'selected' : ''}>${c.t}</option>`; }).join('')}</select><input data-m maxlength="160" value="${escapeHtml(r.message)}" placeholder="이 컷이 할 말 하나 (예: ${r.msg})" aria-label="${r.ko} 할 말">${S.prompt8 && S.prompt8[r.id] ? '<span class="nk-8w nk-8p">받은 최종 프롬프트를 그대로 쓰고, 끝에 공통 금지 규칙만 붙여요. 컨셉과 아래 설계표는 이 컷에 적용되지 않아요 <button type="button" data-np>자동으로 되돌리기</button></span>' : ''}${S.prompt8 && S.prompt8[r.id] ? Guard.lint(S.prompt8[r.id].final).map(x => `<span class="nk-8w">${escapeHtml(x.m)}</span>`).join('') : ''}${r.risk ? `<span class="nk-8w">${r.hold && !S.force8.has(r.id) ? '기본으로 꺼 뒀어요' : '주의'}: ${escapeHtml(r.risk)}</span>` : ''}${r.shoot ? `<span class="nk-8w">${r.block ? '만들 수 없어요' : r.id === 'size' ? '실제 촬영으로 남겨요' : '주의'}: ${r.shoot}</span>` : ''}</div>`).join('');
    el('set8').querySelectorAll('.nk-8').forEach(d => { const id = d.dataset.id; d.querySelector('[data-on]').onchange = e => { if (e.target.checked) { S.off8.delete(id); S.force8.add(id); } else S.off8.add(id); render8(); updateGenInfo(); }; d.querySelector('[data-c]').onchange = e => { S.pick8[id] = e.target.value; render8(); updateGenInfo(); }; d.querySelector('[data-m]').onchange = e => { S.msg8[id] = e.target.value.trim(); }; const np = d.querySelector('[data-np]'); if (np) np.onclick = () => { delete S.prompt8[id]; render8(); }; });
  }
  function exportZip() {
    const jobs = (el('onlyPassed').checked ? S.jobs.filter(passed) : S.jobs.filter(j => j.status === 'done'));
    if (!jobs.length) { toast(el('onlyPassed').checked ? '검수 통과한 컷이 없어요' : '완료된 컷이 없어요'); return; }
    const files = jobs.map(j => ({ name: fileName(j), data: dataURLBytes(j.result) }));
    files.push({ name: `${today()}_${safeName(v('bName') || '제품')}_프롬프트_설정.json`, data: new TextEncoder().encode(JSON.stringify(projectJson(jobs), null, 2)) });
    files.push({ name: `${today()}_${safeName(v('bName') || '제품')}_전달양식.yaml`, data: new TextEncoder().encode(handoffYaml()) });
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
  // 실패하면 어느 단계인지, 왜 그런지, 다음에 무엇을 하면 되는지 카드로 남김 (photoin.js)
  let addQ = Promise.resolve(); const wait = [], fails = [];   // wait: 여는 중 · fails: 못 연 사진
  function addFiles(files) { const L = [...(files || [])]; addQ = addQ.then(() => addNow(L)).catch(e => { fails.push({ id: ++cutSeq, name: '', e: PhotoIn.asErr(e, 'open', 'CRASH') }); renderCutouts(); }); return addQ; }
  async function putPhoto(o, name) {
    const orig0 = o.url, dim = await screenOff(orig0), orig = dim || orig0;
    const c = { id: ++cutSeq, orig, orig0, dim, lit: !!dim, off: !!dim, busy: '', err: null, name, note0: [o.small && `${o.w0}×${o.h0}px에서 자동으로 줄였어요`, o.cutoff && '파일이 덜 받아진 것 같아요. 아래쪽이 비었는지 보세요'].filter(Boolean).join('. '), role: Product.guessRole(name, S.cutouts.length), note: '', refJ: await VM.refJpeg(orig), ...(await prepCutout(orig)) };
    S.cutouts.push(c); return c;
  }
  async function addNow(files) {
    const room = Product.MAX - S.cutouts.length;
    if (!files.length) return; if (room <= 0) { toast(`제품 사진은 최대 ${Product.MAX}장까지예요`); return; } if (files.length > room) toast(`${Product.MAX}장까지라 ${files.length - room}장은 넣지 않았어요`);
    const first = !S.cutouts.length, added = [], L = files.slice(0, room).map(f => ({ id: ++cutSeq, f, name: f.name || '사진', text: '기다리는 중…' })); wait.push(...L); renderCutouts();
    for (const w of L) {
      const say = t => { w.text = t; const n = el('cutouts').querySelector(`[data-busy="${w.id}"]`); if (n) n.textContent = t; };
      try { const o = await PhotoIn.open(w.f, say); say('마무리 중…'); let c; try { c = await putPhoto(o, w.name); } catch (e) { throw PhotoIn.asErr(e, 'open', 'MEMORY'); } if (!c.transparent && S.cutouts.length === 1) c.busy = '준비 중…'; added.push(c); }
      catch (e) { fails.push({ id: w.id, f: w.f, name: w.name, e: PhotoIn.asErr(e, 'open', 'BROKEN') }); }
      wait.splice(wait.indexOf(w), 1); renderCutouts();
    }
    photoTip(''); render8(); updateGenInfo();
    if (!added.length) return;
    if (first) {
      tone = ''; applyColors();
      if (StudioAPI.sandboxed() && !StudioAPI.getServer().available) autoFill();   // claude.ai 안에서는 API 요금이 없어 바로 분석
      else briefStatus('', '제품명과 가장 큰 장점을 적어 주세요. 담당자가 컷을 만들 때 그대로 써요');
    }
    if (first && !added[0].transparent) await cutBackground(added[0]);   // 대표 사진만 배경을 지움. 나머지는 원본 그대로 참고용
  }
  let cutSeq = 0;
  // easy: AI 없이 한 가지 색 배경만 지움
  async function cutBackground(c, easy) {
    const alive = () => S.cutouts.includes(c);
    if (!alive()) return;
    const say = t => { c.busy = t; const n = el('cutouts').querySelector(`[data-busy="${c.id}"]`); if (n) n.textContent = t; };
    c.err = null; c.busy = '준비 중…'; renderCutouts(); updateGenInfo();
    // 브라우저가 멈춰도 사진을 되살릴 수 있게 적어 둠
    if (!easy) await PhotoIn.guard(S.cutouts.map(x => ({ name: x.name || '사진', url: x.orig0, role: x.role, note: x.note, main: x === c })));
    try {
      const out = easy ? await PhotoIn.simple(c.orig) : await PhotoIn.cutout(c.orig, m => say(m.step === 'load' ? `누끼 AI 받는 중 ${m.p}% (처음 한 번, 약 72MB)` : m.step === 'start' ? '누끼 AI 켜는 중…' : '배경 지우는 중…'));
      let d; try { d = await prepCutout(out); } catch (e) { throw PhotoIn.err('cut', 'MEMORY', e && e.message); } if (!d.transparent) throw PhotoIn.err('cut', 'FULL'); Object.assign(c, d);
      c.thin = await thinInside(c.src).catch(() => 0); c.raw = c.thin > 0.06; if (c.raw) toast('제품과 배경 색이 비슷해서 누끼가 제품까지 지웠어요. 배경째 보내도록 바꿨어요');
    } catch (e) { c.err = PhotoIn.asErr(e, 'cut', 'CRASH'); }
    if (!easy) await PhotoIn.clear();
    c.busy = '';
    if (!alive()) return;
    renderCutouts(); updateGenInfo();
    if (S.cutouts[0] === c) applyColors();
  }
  // 지난번에 배경을 지우다 브라우저가 멈췄으면: 사진을 되살리고, 이번에는 자동으로 돌리지 않음
  async function comeBack() {
    const L = await PhotoIn.recover(); if (!L || S.cutouts.length) return;
    for (const x of L) { try { const c = await putPhoto({ url: x.url }, x.name); c.role = x.role || c.role; c.note = x.note || ''; if (x.main) c.err = PhotoIn.err('cut', 'STOPPED'); } catch (e) { /* 다음 사진 */ } } if (S.cutouts.length) { renderCutouts(); photoTip(''); render8(); updateGenInfo(); applyColors(); }
  }
  const why = (e, acts) => `<div class="nk-err" role="alert"><p><b>${escapeHtml(e.where)} 단계에서 멈췄어요</b></p><p>${escapeHtml(e.title)}.</p><p>${escapeHtml(e.fix)}.</p>${e.detail && !/[가-힣]/.test(e.detail) ? `<p class="nk-err-d">${escapeHtml(e.detail)}</p>` : ''}<div>${acts}</div></div>`;
  // 제품 안쪽이 반투명해진 비율. 흰 배경의 흰 제품은 누끼가 몸통까지 깎음
  async function thinInside(src) {
    const g = await VM.loadImg(src), k = Math.min(1, 480 / Math.max(g.width, g.height)), w = Math.round(g.width * k), h = Math.round(g.height * k), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(g, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data, A = (i, j) => i < 0 || j < 0 || i >= w || j >= h ? 0 : d[(j * w + i) * 4 + 3], r = Math.max(3, Math.round(Math.max(w, h) * .025)); let n = 0, t = 0;
    for (let j = 0; j < h; j += 2) for (let i = 0; i < w; i += 2) { if (![[r, 0], [-r, 0], [0, r], [0, -r], [r * .7 | 0, r * .7 | 0], [-(r * .7) | 0, -(r * .7) | 0]].every(([a, b]) => A(i + a, j + b) > 20)) continue; n++; if (A(i, j) < 235) t++; } return n ? t / n : 0;
  }
  function renderCutouts() {
    const box = el('cutouts'); box.innerHTML = '';
    fails.forEach(x => { const d = document.createElement('div'); d.className = 'nk-fail'; d.innerHTML = `<p class="nk-fail-n">${escapeHtml(x.name)}</p>` + why(x.e, `${x.f ? '<button type="button" data-r>다시 시도</button>' : ''}<button type="button" data-n>다른 사진 고르기</button><button type="button" data-x>닫기</button>`); const off = () => { fails.splice(fails.indexOf(x), 1); renderCutouts(); }, q = d.querySelector('[data-r]'); if (q) q.onclick = () => { off(); addFiles([x.f]); }; d.querySelector('[data-n]').onclick = () => { off(); el('fileInput').click(); }; d.querySelector('[data-x]').onclick = off; box.appendChild(d); });
    S.cutouts.forEach((c, i) => {
      const d = document.createElement('div'); d.className = 'nk-cut' + (i === 0 ? ' main' : '') + (c.busy ? ' busy' : '') + (c.err ? ' stop' : '');
      d.innerHTML = `<div class="nk-cut-img nk-checker"><img src="${c.src}" alt="제품 사진 ${i + 1}">${c.busy ? `<div class="nk-cut-busy"><div class="nk-spin"></div><span data-busy="${c.id}">${escapeHtml(c.busy)}</span></div>` : ''}</div>
        ${i === 0 ? '<span class="nk-cut-tag">대표</span>' : ''}<button class="nk-cut-x" title="삭제">×</button>
        <div class="nk-cut-meta"><b>${c.w}×${c.h}px</b><br>${c.transparent ? c.thin > 0.06 ? '<span class="warn">누끼가 제품까지 지웠어요</span>' : '<span class="ok">누끼 완료 ✓</span>' : c.busy ? '배경 제거 중' : i === 0 ? '<span class="warn">배경 있음</span>' : '참고 사진'}${Math.max(c.w, c.h) < 1200 ? '<br><span class="warn">해상도 낮음</span>' : ''}${c.note0 ? `<br>${escapeHtml(c.note0)}` : ''}</div>${c.err && !c.busy ? why(c.err, '<button type="button" data-c="ai">다시 시도</button><button type="button" data-c="easy">간단히 지우기</button><button type="button" data-c="raw">배경째 쓰기</button>') : ''}
        ${Product.roleUI(c)}${c.lit && !c.busy ? `<label class="nk-cut-raw"><input type="checkbox" data-off ${c.off ? 'checked' : ''}> 화면 끄고 보내기</label>` : ''}${c.busy || c.err ? '' : c.transparent ? '<label class="nk-cut-raw"><input type="checkbox" data-raw> 배경째 보내기</label><button class="nk-cut-fix" data-a="save">누끼 PNG 저장</button>' : `<button class="nk-cut-fix" data-a="cut">${i ? '배경 지우기' : '배경 다시 지우기'}</button>`}`;
      d.querySelector('.nk-cut-x').onclick = () => { S.cutouts.splice(S.cutouts.indexOf(c), 1); renderCutouts(); photoTip(''); render8(); updateGenInfo(); if (i === 0) applyColors(); };
      Product.bindRole(d, c, () => { render8(); updateGenInfo(); photoTip(); renderGuard(); });
      const raw = d.querySelector('[data-raw]'); if (raw) { raw.checked = !!c.raw; raw.onchange = () => { c.raw = raw.checked; }; }
      const of = d.querySelector('[data-off]'); if (of) of.onchange = async () => { c.off = of.checked; c.orig = c.off ? c.dim : c.orig0; c.refJ = await VM.refJpeg(c.orig); const t = c.transparent; Object.assign(c, await prepCutout(c.orig)); renderGuard(); if (t) await cutBackground(c); else renderCutouts(); };
      d.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { if (b.dataset.c === 'raw') { c.err = null; c.raw = true; renderCutouts(); updateGenInfo(); } else cutBackground(c, b.dataset.c === 'easy'); });
      const fix = d.querySelector('.nk-cut-fix');
      if (fix) fix.onclick = () => fix.dataset.a === 'save' ? VM.download(c.src, `${today()}_${safeName(v('bName') || '제품')}_누끼${i ? '_' + (i + 1) : ''}.png`) : cutBackground(c);
      box.appendChild(d);
    });
    wait.forEach(w => { const d = document.createElement('div'); d.className = 'nk-cut busy'; d.innerHTML = `<div class="nk-cut-img nk-checker"><div class="nk-cut-busy"><div class="nk-spin"></div><span data-busy="${w.id}">${escapeHtml(w.text)}</span></div></div><div class="nk-cut-meta">${escapeHtml(w.name)}</div>`; box.appendChild(d); });
  }
  function photoTip(unseen) {
    if (unseen != null) S.unseen = unseen;
    const t = el('photoTip'), miss = S.cutouts.length ? Product.missing(kindId(), S.cutouts) : []; t.hidden = !S.cutouts.length;
    t.innerHTML = [S.cutouts.length === 1 ? '사진이 1장이면 보이는 각도 근처로만 만들어요.' : `사진 ${S.cutouts.length}장을 합쳐서 하나의 제품으로 이해시켜요. 컷마다 필요한 사진만 골라 보내요.`, miss.length ? `<b>${kindOf().ko}</b>는 <b>${miss.join('·')}</b> 사진이 더 있으면 정확해져요.` : '', S.unseen ? `AI가 못 본 부분: ${escapeHtml(S.unseen)}` : ''].filter(Boolean).join('<br>');
  }
  // 제품 종류가 바뀌면 추천 컨셉도 바뀜 (직접 고른 뒤에는 건드리지 않음)
  let lastKind = '';
  function syncKind() {
    const k = kindId(); el('kindNow').textContent = v('bKind') ? '' : `지금: ${kindOf().ko}`;
    if (k !== lastKind) { lastKind = k; if (S.autoSet) S.concepts = new Set(kindOf().fit.filter(id => { const c = CONCEPTS.find(x => x.id === id); return c && (!c.needs || S.cutouts.some(p => p.role === c.needs)); })); } render8();
    photoTip(); updateGenInfo();
  }
  function renderConcepts() {
    const g = el('conceptGrid'), gd = G(), lg = logAll(); g.innerHTML = '';
    let lastGroup = null;
    CONCEPTS.forEach(c => {
      const grp = c.group || 'base';
      if (grp !== lastGroup) {
        const h = document.createElement('div'); h.className = 'nk-cg-h';
        h.innerHTML = grp === 'model' ? '<b>모델 화보</b> 코스메틱·룩북 화보 문법으로 만드는 5종 (AI 가상 인물)' : grp === 'pro' ? '<b>광고 화보 스타일</b> 전문 스튜디오 제품 화보에서 자주 쓰는 연출 16종' : '<b>상세페이지 기본</b> 와디즈 상세페이지 흐름에 맞춘 12종';
        g.appendChild(h); lastGroup = grp;
      }
      const b = document.createElement('div');
      const dis = S.mode === 'keep' && !c.keep;
      const al = Guard.allow(c.id, gd, null, lg);
      b.className = 'nk-cc' + (al.ok ? '' : ' no') + (S.concepts.has(c.id) ? ' on' : '') + (dis ? ' disabled' : '');
      b.innerHTML = `<div class="nk-cc-ck">✓</div><div class="nk-cc-ic">${c.ic}</div><div class="nk-cc-t">${c.t}</div><div class="nk-cc-u">${c.u}</div>
        <div class="nk-cc-d">${c.d}${dis ? ' · <b>라벨 보존에선 AI 연출로 만들어요</b>' : ''}</div>${!al.ok ? `<div class="nk-cc-w">막음: ${al.why}</div>` : al.risk ? `<div class="nk-cc-w">${al.why}</div>` : ''}${c.needs && !S.cutouts.some(p => p.role === c.needs) ? `<div class="nk-cc-w">${Product.ROLES[c.needs].ko} 사진 필요</div>` : Product.unfit(kindId(), c.id) ? `<div class="nk-cc-w">${kindOf().ko}엔 잘 안 맞아요</div>` : ''}
        ${c.season ? `<select>${Object.keys(SEASONS).map(k => `<option ${k === S.season ? 'selected' : ''}>${k}</option>`).join('')}</select>` : ''}`;
      b.onclick = e => { if (e.target.tagName === 'SELECT' || e.target.tagName === 'OPTION') return; if (!al.ok) return toast(`${c.t}: ${al.why}`); S.autoSet = false; S.concepts.has(c.id) ? S.concepts.delete(c.id) : S.concepts.add(c.id); renderConcepts(); updateGenInfo(); };
      const sel = b.querySelector('select'); if (sel) sel.onchange = () => { S.season = sel.value; };
      g.appendChild(b);
    });
    el('conceptCount').textContent = `${S.concepts.size}개 선택`;
  }
  // 참고 이미지 칸: 컨셉 직접 고르기에서만 '구도까지 같게'를 고를 수 있음
  function renderLike() {
    const direct = !S.set8 && !S.br, on = likeOn(); el('likeSeg').hidden = !direct || !S.styleRefs.length; el('likeSeg').querySelectorAll('.seg-btn').forEach(b => b.classList.toggle('on', (b.dataset.like === '1') === S.like));
    el('customRow').firstChild.textContent = on ? '참고 이미지에서 바꿀 점 (선택)' : '직접 컨셉 추가 (선택)'; el('customConcept').placeholder = on ? '예: 눈 대신 하얀 모래, 빨간 열매는 그대로' : '예: 캠핑장 우드 테이블 위, 해질녘 랜턴 불빛';
    el('styleNote').textContent = on ? `참고 이미지 1장마다 1컷을 만들어요. 카메라 각도, 제품 위치와 기울기, 소품 배치, 빛, 무드를 그대로 따라 하고 제품만 우리 것으로 바꿔요. 다른 컨셉은 함께 만들지 않아요.${S.mode === 'keep' ? ' 이 컷은 라벨 보존을 쓸 수 없어 AI 연출로 만들어요.' : ''}` : direct ? '조명·색감·세트 느낌만 따라 해요. 참고 사진 속 제품·로고·글자·인물은 가져오지 않아요.' : "조명·색감·세트 느낌만 따라 해요. 구도까지 같게 하려면 위에서 '컨셉 직접 고르기'를 눌러 주세요.";
  }
  function renderStyleRefs() {
    const box = el('styleThumbs'); box.innerHTML = '';
    S.styleRefs.forEach((src, i) => {
      const d = document.createElement('div'); d.innerHTML = `<img src="${src}" alt=""><button type="button" title="빼기">×</button>`;
      d.querySelector('button').onclick = () => { S.styleRefs.splice(i, 1); renderStyleRefs(); render8(); updateGenInfo(); };
      box.appendChild(d);
    });
  }
  /* ---------------- 입력 점검 상자 ---------------- */
  let gSig = '';
  function renderGuard(force) {
    const g = G(), P = partsNow(), sig = JSON.stringify([g.screen, g.carrier, g.ask, g.warn, P, S.gd.screen, S.gd.carrier, g.n]); if (sig === gSig && !force) return; const first = gSig !== ''; gSig = sig;
    const sel = (k, t, on, why, ask) => `<label class="nk-f${ask ? ' nk-ask' : ''}">${t}<select data-g="${k}"><option value="auto" ${S.gd[k] === 'auto' ? 'selected' : ''}>${ask ? '확인 필요 · 골라 주세요' : `자동: ${on ? '있음' : '없음'}`}${S.gd[k] === 'auto' && why ? ` (${escapeHtml(why)})` : ''}</option><option value="yes" ${S.gd[k] === 'yes' ? 'selected' : ''}>있음</option><option value="no" ${S.gd[k] === 'no' ? 'selected' : ''}>없음</option></select></label>`;
    el('guardBox').innerHTML = `<b>만들기 전 점검</b><div class="nk-g2">${sel('screen', '화면이 있나요', g.screen, g.why.screen)}${sel('carrier', '기기를 올려 쓰나요', g.carrier, g.why.carrier, g.ask)}</div>
      <div class="nk-gp"><span>꼭 보여야 하는 구성품</span>${P.map((p, i) => `<label>${escapeHtml(p.t)} <select data-p="${i}" aria-label="${escapeHtml(p.t)} 보이는 정도"><option value="ok" ${p.s === 'ok' ? 'selected' : ''}>사진에 잘 보임</option><option value="part" ${p.s === 'part' ? 'selected' : ''}>일부 가려짐</option><option value="none" ${p.s === 'none' ? 'selected' : ''}>안 보임</option></select><button type="button" data-px="${i}" aria-label="${escapeHtml(p.t)} 빼기">×</button></label>`).join('')}<input id="gAdd" maxlength="16" placeholder="구성품 추가 후 Enter" aria-label="구성품 추가"></div>
      ${g.warn.length ? `<ul>${g.warn.map(w => `<li>${escapeHtml(w.m)}</li>`).join('')}</ul>` : ''}`;
    const done = () => { renderGuard(true); render8(); updateGenInfo(); }, own = () => (S.gd.parts = partsNow().map(p => ({ ...p })));
    el('guardBox').querySelectorAll('[data-g]').forEach(q => q.onchange = () => { S.gd[q.dataset.g] = q.value; done(); }); el('guardBox').querySelectorAll('[data-p]').forEach(q => q.onchange = () => { own()[+q.dataset.p].s = q.value; done(); }); el('guardBox').querySelectorAll('[data-px]').forEach(q => q.onclick = () => { own().splice(+q.dataset.px, 1); done(); });
    el('gAdd').onkeydown = e => { const t = e.target.value.trim(); if (e.key !== 'Enter' || !t || e.isComposing) return; e.preventDefault(); own().push({ t, s: 'ok' }); done(); el('gAdd').focus(); };
    if (first && !force) render8();
  }
  /* ---------------- 학습 기록 ---------------- */
  function renderLog() {
    const L = logAll(), by = {}, mine = S.log.length; L.forEach(e => { by[e.type] = (by[e.type] || 0) + e.n; }); const rows = Object.entries(by).sort((a, b) => b[1] - a[1]);
    el('logBox').innerHTML = `<summary>학습 기록 · 탈락 ${Guard.count(L)}건</summary><p>탈락한 이유가 쌓여서 다음 프롬프트의 주의 문장이 되고, 비슷한 제품에서 같은 컨셉이 3번 떨어지면 기본으로 꺼 둬요. AI 모델 자체를 훈련하는 것은 아니에요.${S.nosave ? ' <b>이 브라우저에서는 저장이 막혀 있어요. 파일로 저장하세요.</b>' : ''}</p>${rows.map(([t, n]) => `<div><b>${Guard.ERR[t].ko}</b> ${n}건</div>`).join('')}<p>기본 기록 ${S.seedLog.length}개 · 이 브라우저에 쌓인 기록 ${mine}개</p><div class="nk-la"><button type="button" class="mini-link" id="logSave">학습 기록 저장 (.json)</button><button type="button" class="mini-link" id="logOpen">기록 불러와 합치기</button><input type="file" id="logFile" accept=".json" hidden></div>`;
    el('logSave').onclick = () => VM.downloadBlob(new Blob([JSON.stringify({ about: '연출 스튜디오 학습 기록', items: logAll() }, null, 2)], { type: 'application/json' }), `${today()}_학습기록.json`);
    el('logOpen').onclick = () => el('logFile').click(); el('logFile').onchange = async e => { try { const d = JSON.parse(await e.target.files[0].text()), n = S.log.length, sd = new Set(S.seedLog.map(x => x.id)); S.log = Guard.merge(S.log, (d.items || d).filter(x => !sd.has(x.id))); Guard.save(S.log); renderLog(); render8(); updateGenInfo(); toast(`${S.log.length - n}개를 합쳤어요`); } catch (x) { toast('학습 기록 파일이 아니에요'); } };
  }
  /* ---------------- 실제 화면 합성 (무료) ----------------  네 모서리를 맞춰 실제 화면 이미지를 원근에 맞게 얹음 */
  async function fitScreen(j) {
    const base = await loadImg(j.raw0 || j.result), k = Math.min(1, 640 / base.width, 620 / base.height), W = Math.round(base.width * k), H = Math.round(base.height * k), d = document.createElement('dialog'); d.className = 'nk-fit';
    d.innerHTML = `<h3>실제 화면 합성</h3><p>실제 화면 캡처나 화면 사진을 고르고, 네 점을 화면 모서리에 맞추세요. 비용은 없어요.</p><div class="nk-fc" style="width:${W}px;height:${H}px"><canvas width="${W}" height="${H}"></canvas>${[0, 1, 2, 3].map(i => `<i data-h="${i}"></i>`).join('')}</div><div class="nk-fr"><button type="button" class="nk-btn" data-f>화면 이미지 고르기</button><input type="file" accept="image/*" hidden><label><input type="checkbox" data-o> 둥근 화면</label><label>밝기 <input type="range" min="40" max="130" value="95" data-b></label></div><div class="nk-fr"><button type="button" class="nk-btn" data-x>닫기</button><button type="button" class="nk-btn pri" data-ok disabled>합성하기</button></div>`; document.body.appendChild(d);
    const cv = d.querySelector('canvas'), box = d.querySelector('.nk-fc'), q = d.querySelectorAll('[data-h]'), P = [[.35, .35], [.65, .35], [.65, .65], [.35, .65]]; let pic = null;
    const paint = (c, w, h) => { const x = c.getContext('2d'); x.clearRect(0, 0, w, h); x.drawImage(base, 0, 0, w, h); if (pic) warp(x, pic, P.map(([a, b]) => [a * w, b * h]), d.querySelector('[data-o]').checked, +d.querySelector('[data-b]').value / 100); }, draw = () => { paint(cv, W, H); q.forEach((e, i) => { e.style.left = P[i][0] * W + 'px'; e.style.top = P[i][1] * H + 'px'; }); };
    q.forEach((e, i) => { e.onpointerdown = ev => { e.setPointerCapture(ev.pointerId); e.onpointermove = m => { const r = box.getBoundingClientRect(); P[i] = [Math.max(0, Math.min(1, (m.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (m.clientY - r.top) / r.height))]; draw(); }; e.onpointerup = () => { e.onpointermove = null; }; }; });
    const fi = d.querySelector('input[type=file]'); d.querySelector('[data-f]').onclick = () => fi.click(); fi.onchange = async () => { try { pic = await loadImg(await fileToDataURL(fi.files[0])); d.querySelector('[data-ok]').disabled = false; draw(); } catch (e) { toast('이미지를 열지 못했어요'); } }; d.querySelector('[data-o]').onchange = d.querySelector('[data-b]').oninput = draw; d.querySelector('[data-x]').onclick = () => d.close(); d.onclose = () => d.remove();
    d.querySelector('[data-ok]').onclick = async () => { const c = document.createElement('canvas'); c.width = base.width; c.height = base.height; paint(c, c.width, c.height); j.raw0 = j.raw0 || j.result; j.result = c.toDataURL('image/png'); j.fitted = true; await autoCheck(j); d.close(); renderCard(j); updateResCount(); toast('실제 화면을 넣었어요. 비용은 없어요'); }; d.showModal(); draw();
  }
  // 사각형을 잘게 나눠 원근대로 옮겨 그림
  function warp(x, img, Q, round, lum) {
    const [p0, p1, p2, p3] = Q, dx1 = p1[0] - p2[0], dx2 = p3[0] - p2[0], dx3 = p0[0] - p1[0] + p2[0] - p3[0], dy1 = p1[1] - p2[1], dy2 = p3[1] - p2[1], dy3 = p0[1] - p1[1] + p2[1] - p3[1], D = dx1 * dy2 - dx2 * dy1 || 1e-6, g = (dx3 * dy2 - dx2 * dy3) / D, h = (dx1 * dy3 - dx3 * dy1) / D, a = p1[0] - p0[0] + g * p1[0], b = p3[0] - p0[0] + h * p3[0], c = p1[1] - p0[1] + g * p1[1], e = p3[1] - p0[1] + h * p3[1], M = (u, v2) => { const w = g * u + h * v2 + 1; return [(a * u + b * v2 + p0[0]) / w, (c * u + e * v2 + p0[1]) / w]; };
    const s = document.createElement('canvas'), n = 24; s.width = Math.min(1600, img.width); s.height = Math.round(img.height * s.width / img.width); const y = s.getContext('2d'); if (round) { y.beginPath(); y.ellipse(s.width / 2, s.height / 2, s.width / 2, s.height / 2, 0, 0, 7); y.clip(); } y.filter = `brightness(${lum})`; y.drawImage(img, 0, 0, s.width, s.height);
    const tri = (S3, T) => { const [[u0, v0], [u1, v1], [u2, v2]] = S3, [[X0, Y0], [X1, Y1], [X2, Y2]] = T, t = (u1 - u0) * (v2 - v0) - (u2 - u0) * (v1 - v0), A = ((X1 - X0) * (v2 - v0) - (X2 - X0) * (v1 - v0)) / t, C = ((X2 - X0) * (u1 - u0) - (X1 - X0) * (u2 - u0)) / t, B = ((Y1 - Y0) * (v2 - v0) - (Y2 - Y0) * (v1 - v0)) / t, E = ((Y2 - Y0) * (u1 - u0) - (Y1 - Y0) * (u2 - u0)) / t, cx = (X0 + X1 + X2) / 3, cy = (Y0 + Y1 + Y2) / 3; x.save(); x.beginPath(); T.forEach(([X, Y], i) => { const l = Math.hypot(X - cx, Y - cy) || 1, q = 1 + .7 / l; x[i ? 'lineTo' : 'moveTo'](cx + (X - cx) * q, cy + (Y - cy) * q); }); x.clip(); x.transform(A, B, C, E, X0 - A * u0 - C * v0, Y0 - B * u0 - E * v0); x.drawImage(s, 0, 0); x.restore(); };
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const U = [i / n, (i + 1) / n], V = [j / n, (j + 1) / n], w = s.width, k = s.height, c4 = [[U[0], V[0]], [U[1], V[0]], [U[1], V[1]], [U[0], V[1]]], s4 = c4.map(([u, z]) => [u * w, z * k]), t4 = c4.map(([u, z]) => M(u, z)); tri([s4[0], s4[1], s4[2]], [t4[0], t4[1], t4[2]]); tri([s4[0], s4[2], s4[3]], [t4[0], t4[2], t4[3]]); }
  }
  function updateGenInfo() {
    renderGuard();
    const list = ensurePlans(), st = StudioAPI.status('image'), busy = S.jobs.some(j => j.status === 'run' || j.status === 'wait'), btn = el('btnGen');
    renderPlan(list);
    const n = list.length;
    const hg = viaHiggs(); btn.hidden = !hg; btn.disabled = busy || !hg; btn.textContent = `배경 합성해 보기 · ${list.length}장 무료`;
    const live = HandMade.gen('image'), est = live.ok && n ? Pricing.quote(list.map(x => costItem({ ...x, size: S.size }))) : null; el('btnAsk').textContent = est ? `이미지 생성 · ${n}장 약 ${Pricing.usd(est.total)}` : '이미지 생성';
    el('genInfo').innerHTML = !hg ? `${n ? `<b>${n}컷</b> · ${S.size} · ${S.aspect}. ` : '컷을 하나 이상 골라 주세요. '}${S.cutouts.length ? '' : '제품 사진도 넣어 주세요. '}${est ? `장당 약 ${Pricing.usd(est.total / n)}. 누르면 금액을 먼저 확인하고 만들어요` : live.ok ? '' : escapeHtml(live.reason)}` : !S.cutouts.length ? '제품 사진을 올리면 시작할 수 있어요'
      : `<b>${list.length}장</b> ${viaHiggs() ? '' : '· ' + S.size} · ${S.aspect} · ${S.mode === 'keep' ? '라벨 보존' : 'AI 연출'} · 비용 없음, 몇 초면 끝나요${skipNote()}`;
    el('modeNote').innerHTML = S.mode === 'keep'
      ? '배경만 AI로 만들고 <b>실제 누끼를 그대로 합성</b>해요. 로고·글자가 안 바뀌어요. 대신 제품 각도는 올린 사진 그대로예요. 손에 든 컷·클로즈업은 AI 연출로 만들어요.'
      : 'AI가 제품까지 다시 그려서 빛·그림자가 가장 자연스러워요. 작은 라벨 글자가 바뀌면 그 컷만 <b>라벨 보존으로</b> 다시 뽑으세요.';
  }
  const skipNote = () => { const n = cutAll().filter(x => x.c.id !== 'custom' && !inApp(x.c.id).ok); return n.length ? `<br>${n.length}컷은 이 화면에서 못 만들어서 빠져요: ${escapeHtml([...new Set(n.map(x => (x.purpose || {}).ko ? `${x.purpose.ko}(${x.c.t})` : x.c.t))].join(', '))}. 위에서 다른 컨셉으로 바꿔보세요` : ''; };
  function renderPlan(list) {
    const box = el('planBox'); box.hidden = !list.length; if (!list.length) return;
    if (viaHiggs()) { el('planSum').textContent = S.fresh ? '배경은 컨셉에 맞춰 새로 만들어요' : '만든 뒤에 배경·크기·위치를 바꿀 수 있어요'; el('btnReplan').hidden = true; el('planTable').innerHTML = '<tr><th></th><th>컷</th><th>배경</th></tr>' + list.map(x => { const p = Plates.get(S.plates.get(x.key)); return `<tr><td style="width:56px"><span class="nk-th" style="${S.fresh ? '' : Plates.thumb(p.id)}"></span></td><td><b>${x.purpose ? x.purpose.ko : x.c.t}</b></td><td>${S.fresh ? x.c.t : p.ko}</td></tr>`; }).join(''); return; }
    const ps = list.map(x => S.plans.get(x.key)), w = CutPlan.worst(ps); el('btnReplan').hidden = likeOn();
    el('planSum').textContent = likeOn() ? '참고 이미지가 구도를 정해요' : ps.length < 2 ? '' : w.score < 0.45 ? `${ps.length}컷 모두 다르게 배정됨` : `'${(list[w.pair[0]].purpose || {}).ko || list[w.pair[0]].c.t}'와 '${(list[w.pair[1]].purpose || {}).ko || list[w.pair[1]].c.t}'는 조금 겹쳐요`;
    el('planTable').innerHTML = `<tr><th></th><th>컷</th><th>배경</th><th>빛</th><th>카메라</th><th>제품 크기</th><th>위치</th></tr>` + list.map((x, i) => { if (x.c.like) return `<tr><td><img src="${S.styleRefs[x.c.like - 1]}" alt="" style="width:36px;height:36px;object-fit:cover;border-radius:6px"></td><td><b>${x.c.t}${S.variants > 1 ? ' #' + x.variant : ''}</b></td><td colspan="5">참고 이미지와 같게 (배경·빛·카메라·크기·위치)</td></tr>`; const k = CutPlan.ko(ps[i]); return `<tr><td><i style="background:${ps[i].hex}"></i></td><td><b>${x.purpose ? x.purpose.ko : x.c.t}${S.variants > 1 ? ' #' + x.variant : ''}</b></td>${Object.values(k).map(t => `<td>${t}</td>`).join('')}</tr>`; }).join('');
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
    el('bColor1').value = a; el('bColor2').value = tone || b; updateGenInfo();
  }
  function briefStatus(kind, msg) { const s = el('briefStatus'); s.className = 'nk-brief-st ' + kind; s.textContent = msg; s.hidden = !msg; }
  async function autoFill() {
    if (!S.cutouts.length) { toast('제품 사진을 먼저 올려주세요'); return; }
    const my = ++fillSeq, btn = el('btnAutoFill'); btn.disabled = true; btn.textContent = '🧠 분석 중…';
    briefStatus('run', '제품 사진을 분석하고 있어요. 허용을 묻는 창이 뜨면 허용을 눌러주세요 (보통 10초~1분)');
    try {
      const an = await StudioAPI.analyzeProduct(S.cutouts.map(c => c.refJ), { brief: true });
      if (my !== fillSeq) return;
      if (!an.category && !an.productName && !an.features) throw new Error('사진에서 제품 정보를 읽지 못했어요. 제품이 크게 나온 사진으로 다시 해주세요');
      const empty = [];
      const set = (id, val, name) => {
        const cur = v(id); if (cur && cur !== autoVal[id]) return;
        el(id).value = val || ''; autoVal[id] = val || ''; if (!val) empty.push(name);
      };
      set('bName', an.productName, '제품명'); set('bType', an.category || an.bottleShape, '제품 종류'); set('bBenefit', an.features, '가장 큰 장점');
      set('bTarget', an.target, '주 타깃'); set('bSize', an.size, '실제 크기'); set('bAvoid', an.avoid, '피할 것');
      set('bFacts', an.facts, '제품 구조'); if (!el('bKind').dataset.touched) el('bKind').value = an.kind;
      Product.applyRoles(S.cutouts, an); renderCutouts(); photoTip(an.unseen); syncKind();
      const mood = el('bMood'); if (!mood.dataset.touched && [...mood.options].some(o => o.value === an.mood)) mood.value = an.mood;
      tone = an.palette[0]; applyColors();
      briefStatus('ok', '브리프를 채웠어요. AI가 사진만 보고 쓴 내용이라 확인하고 고쳐주세요.' + (empty.length ? ` 사진에서 확인이 안 된 칸: ${empty.join(', ')}` : ''));
    } catch (e) { if (my === fillSeq) briefStatus(e.code === 'CANCELLED' ? '' : 'err', e.code === 'CANCELLED' ? '분석하지 않았어요. 직접 적어도 돼요' : '분석 실패: ' + (e.message || e)); }
    finally { if (my === fillSeq) { btn.disabled = false; btn.textContent = '🧠 이미지로 자동 채우기'; } }
  }
  function connBanner() {
    const st = StudioAPI.status('image'), live = HandMade.gen('image'), b = el('connBanner'); b.className = 'conn-banner guide'; el('modelSel').closest('.nk-opt').hidden = !live.ok;
    b.innerHTML = HandMade.guide('이미지', '제품 사진과 촬영기획서를 넣고 컷을 정해 주세요', live, `${S.size} 1장에 약 ${Pricing.usd(Pricing.price({ t: 'image', model: el('modelSel').value, size: S.size, refs: 1 }).usd)}예요`, st.via === 'higgs' ? '준비된 배경에 제품 사진을 얹어 보는 합성은 여기서도 비용 없이 돼요.' : '');
    el('btnAutoFill').hidden = !HandMade.canRead();
    if (st.via === 'higgs' && S.mode !== 'keep') { S.mode = 'keep'; el('modeSeg').querySelectorAll('.seg-btn').forEach(x => { x.classList.toggle('on', x.dataset.mode === 'keep'); x.disabled = x.dataset.mode !== 'keep'; }); ['modelSel', 'autoFix', 'sizeSeg'].forEach(id => { const f = el(id).closest('.nk-opt'); if (f) f.style.display = 'none'; }); render8(); }
    updateGenInfo();
  }

  function init() {
    const dz = el('dropZone'), fi = el('fileInput');
    dz.onclick = () => fi.click();
    el('btnSample').onclick = async e => {
      e.stopPropagation(); el('btnSample').disabled = true;
      try { const r = await fetch('sample/cup.jpg'); if (!r.ok) throw new Error(r.status); await addFiles([new File([await r.blob()], '예시_커피잔.jpg', { type: 'image/jpeg' })]); }
      catch (err) { toast('예시 사진을 못 불러왔어요 (' + err.message + ')'); }
      el('btnSample').disabled = false;
    };
    dz.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') fi.click(); };
    fi.onchange = () => { addFiles(fi.files); fi.value = ''; };
    dz.ondragover = e => { e.preventDefault(); dz.classList.add('over'); };
    dz.ondragleave = () => dz.classList.remove('over');
    dz.ondrop = e => { e.preventDefault(); dz.classList.remove('over'); addFiles(e.dataTransfer.files); };
    document.addEventListener('paste', e => { const f = [...(e.clipboardData?.files || [])]; if (f.length && !document.querySelector('dialog[open]')) addFiles(f); });

    order = Order.mount({ box: el('orderBox'), kind: 'image', build: buildOrder, inspect, gen: GEN }); el('btnAsk').onclick = el('btnAskTop').onclick = () => order.generate(); el('btnReq').onclick = () => order.start();
    comeBack(); bindBrief(); renderLog(); fetch('lessons.json').then(r => r.json()).then(d => { S.seedLog = Guard.merge(d.items || []); renderLog(); render8(); updateGenInfo(); }).catch(() => {});
    ['bBenefit', 'bFacts'].forEach(id => el(id).addEventListener('change', () => { render8(); updateGenInfo(); }));
    StudioAPI.onChange(connBanner);
    el('set8Seg').querySelectorAll('.seg-btn').forEach(b => b.onclick = () => { S.br = b.dataset.s8 === 'b'; if (!S.br) S.set8 = b.dataset.s8 === '1'; render8(); updateGenInfo(); });
    el('btnHandoff').onclick = () => Handoff.open(applyHandoff, S.handoff ? S.handoff.raw : ''); el('btnYaml').onclick = () => { VM.downloadBlob(new Blob([handoffYaml()], { type: 'text/yaml' }), `${today()}_${safeName(v('bName') || '제품')}_전달양식.yaml`); };
    el('rightsOk').onchange = e => { S.rights = e.target.checked; renderGallery(); }; el('bSize').addEventListener('change', () => { render8(); updateGenInfo(); });
    el('btnReplan').onclick = () => { S.seed++; updateGenInfo(); };
    el('modelSel').onchange = el('autoFix').onchange = updateGenInfo;
    bindSeg('modeSeg', 'mode', m => { S.mode = m; render8(); });
    bindSeg('arSeg', 'ar', a => { S.aspect = a; });
    bindSeg('sizeSeg', 'size', s => { S.size = s; });
    bindSeg('varSeg', 'v', n => { S.variants = parseInt(n, 10); });
    el('cWadiz').onclick = () => { S.autoSet = true; lastKind = ''; syncKind(); };
    el('bKind').innerHTML = Product.kindOptions(''); el('bKind').onchange = () => { el('bKind').dataset.touched = '1'; syncKind(); }; ['bType', 'bName'].forEach(id => el(id).addEventListener('change', syncKind));
    el('btnStyleRef').onclick = () => el('styleInput').click();
    el('styleInput').onchange = async e => {
      for (const f of [...e.target.files]) {
        if (S.styleRefs.length >= 2) { toast('스타일 참고 이미지는 2장까지예요'); break; }
        try { S.styleRefs.push(await VM.shrink((await PhotoIn.open(f)).url, 1536)); } catch (x) { x = PhotoIn.asErr(x, 'open', 'BROKEN'); toast(`${f.name}: ${x.title}. ${x.fix}`); }
      }
      e.target.value = ''; renderStyleRefs(); render8(); updateGenInfo();
    };
    ['cPro', 'cModel', 'cAll', 'cNone'].forEach(id => el(id).addEventListener('click', () => { S.autoSet = false; }));
    el('cPro').onclick = () => { S.concepts = new Set(PRO_SET); renderConcepts(); updateGenInfo(); };
    el('cModel').onclick = () => { S.concepts = new Set(MODEL.map(c => c.id)); renderConcepts(); updateGenInfo(); };
    el('cAll').onclick = () => { S.concepts = new Set(CONCEPTS.map(c => c.id)); renderConcepts(); updateGenInfo(); };
    el('cNone').onclick = () => { S.concepts.clear(); renderConcepts(); updateGenInfo(); };
    el('customConcept').oninput = updateGenInfo; el('likeSeg').querySelectorAll('.seg-btn').forEach(b => b.onclick = () => { S.like = b.dataset.like === '1'; render8(); updateGenInfo(); });
    el('btnPickColor').onclick = async () => { if (!S.cutouts.length) return toast('제품 사진을 먼저 올려주세요'); const [a, b] = await pickColors(S.cutouts[0].src); el('bColor1').value = a; el('bColor2').value = b; updateGenInfo(); };
    el('btnAutoFill').onclick = autoFill;
    ['bColor1', 'bColor2'].forEach(id => el(id).addEventListener('input', () => { colorTouched = true; updateGenInfo(); }));
    el('bMood').onchange = () => { el('bMood').dataset.touched = '1'; };
    el('btnGen').onclick = generate;
    el('btnZip').onclick = exportZip;
    el('btnJson').onclick = exportJson;
    el('onlyPassed').onchange = renderGallery;

    document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => el(b.dataset.close).classList.remove('open'));
    document.querySelectorAll('.modal-ov').forEach(m => m.onclick = e => { if (e.target === m) m.classList.remove('open'); });

    syncKind(); connBanner(); StudioAPI.init();
    window.__nk = { get order() { return order; }, buildOrder, render8,  S, rows8, cutList, gradeOf, handoffYaml, applyHandoff, aiPrompt, brief, ensurePlans, CONCEPTS, renderGallery };
  }
  document.addEventListener('DOMContentLoaded', init);
})();
