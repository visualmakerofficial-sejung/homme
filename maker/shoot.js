/* ============================================================
   shoot.js — 기획 → 필요한 컷 나누기(AI로 만들 것 / 실제로 찍을 것) · 촬영 시안 그림 · 촬영 의뢰서 (화면·서버 공용, 무료)
   · 그림은 구도를 알려주는 선그림. 실제 제품 모양이 아님
   ============================================================ */
(function (root, make) { const node = typeof module === 'object' && module.exports, m = make(node ? require('./story.js') : root.Story, node ? require('./wadiz.js') : root.Wadiz); if (node) module.exports = m; else root.Shoot = m; })(typeof self !== 'undefined' ? self : this, (St, W) => {
  // 섹션 → 기본 시안. comp: 그림 틀
  const SPEC = {
    hero:    { comp: 'hero', dist: '제품이 화면의 절반쯤 차게', angle: '제품 높이에서 살짝 올려다보기', model: '없음', light: '옆 창에서 들어오는 빛 하나. 그림자를 남김', dont: '제품 위에 소품을 겹치지 않기. 글자가 들어갈 아래쪽 1/3은 비우기' },
    empathy: { comp: 'use', dist: '손과 물건이 크게, 얼굴은 반만', angle: '눈높이', model: '실제 쓰는 나이대. 얼굴이 다 안 나와도 됨', light: '조금 어둡고 차분하게', dont: '우리 제품이 나오면 안 됨. 기존 방식의 불편만' },
    solution:{ comp: 'hero', dist: '제품 전체', angle: '정면에서 15도 옆', model: '없음', light: '앞 컷보다 확 밝게', dont: '배경에 다른 물건 두지 않기' },
    point:   { comp: 'macro', dist: '장점이 있는 부분만 화면 가득', angle: '그 부분이 정면으로 보이게', model: '손만', light: '빛을 비스듬히 줘서 질감이 보이게', dont: '흐린 배경에 제품까지 흐려지지 않기' },
    points:  { comp: 'lineup', dist: '장점마다 한 컷씩, 같은 거리', angle: '모두 같은 높이', model: '손만', light: '세 컷 모두 같은 빛', dont: '컷마다 배경색이 달라지지 않기' },
    compare: { comp: 'compare', dist: '둘 다 같은 거리', angle: '같은 높이, 같은 방향', model: '손만', light: '양쪽 같은 빛. 한쪽만 어둡게 하면 안 됨', dont: '다른 브랜드 이름이나 로고가 보이지 않게 가리기' },
    proof:   { comp: 'demo', dist: '결과가 보이는 부분을 크게', angle: '정면 고정', model: '손만', light: '밝고 고르게', dont: '중간에 끊거나 되감지 않기. 조건(온도·시간)을 메모로 같이 남기기' },
    demo:    { comp: 'demo', dist: '손과 제품이 화면의 2/3', angle: '위에서 45도 또는 정면, 카메라 고정', model: '손만. 손톱과 소매 정리', light: '밝고 고르게', dont: '빨리 감기나 바꿔치기 하지 않기. 한 번에 찍은 원본을 보관하기' },
    detail:  { comp: 'macro', dist: '손톱만 한 부분까지 가까이', angle: '표면을 따라 비스듬히', model: '없음', light: '한쪽에서만. 결과 이음매가 드러나게', dont: '먼지와 지문 닦기' },
    howto:   { comp: 'demo', dist: '손동작이 다 보이게', angle: '쓰는 사람 눈높이에서 내려다보기', model: '손만', light: '밝게', dont: '단계마다 카메라 위치를 바꾸지 않기' },
    usecase: { comp: 'use', dist: '사람 상반신과 제품', angle: '눈높이', model: '실제 쓰는 나이대 1명', light: '그 장소의 실제 빛', dont: '카메라를 보고 웃지 않기. 쓰는 중인 모습' },
    twist:   { comp: 'use', dist: '걱정되는 그 부분이 보이게', angle: '눈높이에서 살짝 아래', model: '손만 또는 1명', light: '앞 장면보다 한 단계 차분하게', dont: '앞 섹션과 같은 배경 쓰지 않기' },
    moment:  { comp: 'use', dist: '사람과 장소가 함께', angle: '한 걸음 떨어진 눈높이', model: '1명, 평소 옷차림', light: '아침·저녁처럼 시간이 느껴지게', dont: '장면마다 같은 자리에서 찍지 않기' },
    package: { comp: 'pack', dist: '구성품 전부', angle: '위에서 똑바로', model: '없음', light: '그림자 옅게', dont: '실제로 받는 것만 놓기. 하나라도 더 있으면 안 됨' },
    lineup:  { comp: 'lineup', dist: '전 종류가 한 줄로', angle: '정면', model: '없음', light: '색이 정확하게 보이는 흰빛', dont: '색 보정으로 실제 색과 달라지지 않기' },
    reward:  { comp: 'pack', dist: '리워드별로 받는 것 전부', angle: '위에서 똑바로', model: '없음', light: '고르게', dont: '구성 개수를 리워드표와 똑같이' },
    making:  { comp: 'maker', dist: '손과 작업대', angle: '어깨너머', model: '만든 사람 본인', light: '작업실 원래 조명', dont: '일부러 꾸민 표정 짓지 않기. 실패한 시제품도 같이' },
    maker:   { comp: 'maker', dist: '상반신', angle: '눈높이', model: '만든 사람 본인', light: '창가 쪽을 보고', dont: '증명사진처럼 찍지 않기. AI로 만들면 안 됨' },
    again:   { comp: 'hero', dist: '달라진 부분이 보이게', angle: '정면', model: '없음', light: '밝게', dont: '이전 버전과 섞이지 않게' },
    care:    { comp: 'demo', dist: '손동작이 다 보이게', angle: '45도 위', model: '손만', light: '밝게', dont: '세제 등 다른 브랜드 가리기' },
    guide:   { comp: 'macro', dist: '확인할 부분만', angle: '정면', model: '손가락으로 가리키기', light: '고르게', dont: '글자를 사진에 직접 쓰지 않기' },
    why:     { comp: 'maker', dist: '작업실이나 팀', angle: '눈높이', model: '실제 팀', light: '자연광', dont: '사무실 스톡 사진 쓰지 않기' },
    ship:    { comp: 'pack', dist: '포장 상자와 완충재', angle: '45도 위', model: '손만', light: '고르게', dont: '송장 개인정보 가리기' },
  };
  const PLACE = { home: ['실제로 쓰는 주방이나 거실', '물기 있는 도마나 접은 행주처럼 쓰던 흔적 하나'], tech: ['짙은 회색 책상 위', '노트북이나 손처럼 크기를 알 수 있는 것 하나'], beauty: ['밝은 욕실 선반이나 화장대', '젖은 수건 끝자락이나 제형 한 방울'], food: ['나무 식탁 위', '원재료 하나와 먹던 접시'], fashion: ['걷는 길이나 작업실', '같이 입을 만한 옷 한 벌'], kids: ['단색 종이 배경이나 아이 책상', '아이가 쓰던 연필이나 물병'], book: ['창가 책상', '찻잔과 책갈피'], sports: ['실제로 쓰는 야외 현장', '흙이나 물방울처럼 쓴 흔적'], etc: ['실제로 쓰는 장소', '크기를 알 수 있는 물건 하나'] };
  const REAL = { demo: '성능을 보여주는 장면은 진짜여야 해요', proof: '근거 장면은 진짜여야 해요', maker: '만든 사람은 실제 사진만 돼요', making: '만드는 과정은 실제 사진이 믿음을 줘요', why: '팀과 작업실은 실제 사진만 돼요', ship: '실제 포장이 보여야 해요', package: '받는 물건과 똑같아야 해요', lineup: '실제 색이 보여야 해요', reward: '받는 개수와 똑같아야 해요', compare: '비교는 같은 조건으로 실제로 찍어야 해요', review: '후기 사진은 실제 사진만 돼요' };
  // 컷 하나: 이미 있음 / 실제로 찍기 / AI로 만들기
  function way(s, im, o = {}) {
    if (im && !(REAL[s.type] && (im.src === 'gen' || im.src === 'gif' && im.meta && !im.shot))) return { k: 'have', why: '' };
    if (REAL[s.type]) return { k: 'shoot', why: REAL[s.type] }; if (s.visual.kind === 'photo') return { k: 'shoot', why: '기획에서 실제 사진으로 정했어요' };
    const top = String(o.cat || '').split('/')[0]; if (s.type === 'detail' && ['fashion', 'food'].includes(top)) return { k: 'shoot', why: top === 'food' ? '실제 단면과 다르면 바로 불만이 생겨요' : '소재와 봉제는 실물이 보여야 해요' };
    if (s.type === 'howto' && s.visual.kind === 'gif') return { k: 'shoot', why: '쓰는 순서는 휴대폰으로 찍는 게 정확해요' }; return { k: 'ai', why: s.visual.kind === 'gif' ? '분위기 움직임이라 AI로도 돼요' : '연출 장면이라 AI로도 돼요' };
  }
  function spec(s, o = {}) {
    const z = SPEC[s.type] || SPEC.point, top = String(o.cat || '').split('/')[0], [pl, pr] = PLACE[top] || PLACE.etc, mv = s.visual.kind === 'gif' || ['demo', 'howto', 'care'].includes(s.type), plainBg = ['demo', 'compare', 'lineup', 'package', 'reward', 'proof', 'ship'].includes(s.type), own = ['maker', 'making', 'why'].includes(s.type);
    return { ...z, move: mv, place: own ? '실제 작업실이나 사무실' : plainBg ? '무늬 없는 단색 바탕 (흰색이나 연회색)' : pl, props: own ? '작업 도구와 시제품' : plainBg ? '시연에 꼭 필요한 것만' : pr, size: s.type === 'hero' || s.layout === 'cover' ? '세로 4:5, 가로 2400px 이상' : '가로 4:3, 가로 2400px 이상', secs: mv ? '5초로 찍어서 가운데 3초 사용' : '', beats: mv ? BEAT[s.type] || BEAT.demo : [], also: mv ? '세로 9:16로 한 번 더 찍으면 릴스에 그대로 써요' : '같은 자리에서 가로·세로 한 장씩', want: s.visual.how || '', scene: s.visual.desc || s.goal };
  }
  const BEAT = { demo: ['시작: 하기 전 상태를 1초 멈춤', '동작: 한 번에, 평소 속도로', '결과: 바뀐 모습을 1초 보여주기'], proof: ['시작: 조건이 보이게 (시계·온도계)', '동작: 재는 모습', '결과: 숫자나 상태를 1초 멈춤'], howto: ['첫 동작', '가운데 동작', '다 된 모습'], care: ['더러워진 상태', '닦거나 분리하는 동작', '깨끗해진 모습'] };

  /* ---------- 시안 그림 (SVG) ---------- */
  const INK = '#23272c', FA = '#dfe3e8', AC = '#d9452b', shape = k => ({ fashion: 'shirt', beauty: 'bottle', food: 'pouch', tech: 'box', book: 'book' })[k] || 'cup';
  function prod(k, x, y, h, o = {}) {   // 가운데 아래(x,y) 기준
    const f = o.fill || '#fff', s = `fill="${f}" stroke="${o.stroke || INK}" stroke-width="2.4" stroke-linejoin="round"`, w = h * .5;
    if (k === 'bottle') return `<path d="M${x - w * .16} ${y - h}h${w * .32}v${h * .16}h${w * .16}q${w * .12} 0 ${w * .12} ${h * .1}V${y}h${-w * .88}V${y - h * .74}q0 ${-h * .1} ${w * .12} ${-h * .1}h${w * .16}z" ${s}/><path d="M${x - w * .3} ${y - h * .5}h${w * .6}v${h * .24}h${-w * .6}z" fill="none" stroke="${INK}" stroke-width="1.4"/>`;
    if (k === 'shirt') return `<path d="M${x - h * .18} ${y - h}q${h * .18} ${h * .14} ${h * .36} 0l${h * .26} ${h * .16}l${-h * .1} ${h * .2}l${-h * .1} ${-h * .05}V${y}h${-h * .48}V${y - h * .69}l${-h * .1} ${h * .05}l${-h * .1} ${-h * .2}z" ${s}/>`;
    if (k === 'pouch') return `<path d="M${x - w * .55} ${y - h}h${w * 1.1}l${w * .08} ${h}h${-w * 1.26}z" ${s}/><path d="M${x - w * .55} ${y - h * .86}h${w * 1.1}" stroke="${INK}" stroke-width="1.6"/>`;
    if (k === 'box') return `<rect x="${x - h * .62}" y="${y - h * .72}" width="${h * 1.24}" height="${h * .72}" rx="6" ${s}/><circle cx="${x + h * .42}" cy="${y - h * .18}" r="${h * .05}" fill="${INK}"/><path d="M${x - h * .48} ${y - h * .56}h${h * .7}v${h * .36}h${-h * .7}z" fill="none" stroke="${INK}" stroke-width="1.4"/>`;
    if (k === 'book') return `<path d="M${x - w * .7} ${y - h}h${w * 1.4}V${y}h${-w * 1.4}z" ${s}/><path d="M${x - w * .5} ${y - h}V${y}" stroke="${INK}" stroke-width="1.6"/>`;
    return `<path d="M${x - w * .5} ${y - h}h${w}l${-w * .1} ${h}h${-w * .8}z" ${s}/><path d="M${x - w * .5} ${y - h * .84}h${w}" stroke="${INK}" stroke-width="1.6"/>`;
  }
  const hand = (x, y, d = 1) => `<g transform="translate(${x} ${y}) scale(${d} 1)"><path d="M64 34L34 22Q22 10 6 6Q-4 6 0 14L16 22Q0 20 -2 27Q0 34 18 34Q2 34 3 41Q8 48 26 46L64 58z" fill="#fff" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/></g>`;
  const person = (x, y, h, face = true) => `<g fill="#fff" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"><path d="M${x - h * .34} ${y}q0 ${-h * .46} ${h * .34} ${-h * .48}q${h * .34} ${h * .02} ${h * .34} ${h * .48}z"/><circle cx="${x}" cy="${y - h * .68}" r="${h * .17}"/>${face ? `<path d="M${x - h * .06} ${y - h * .69}v1M${x + h * .06} ${y - h * .69}v1M${x - h * .05} ${y - h * .61}q${h * .05} ${h * .03} ${h * .1} 0" fill="none"/>` : ''}</g>`;
  const lab = (x, y, t, c = INK, a = 'middle') => `<text x="${x}" y="${y}" text-anchor="${a}" font-size="12" font-weight="700" fill="${c}" font-family="'Noto Sans KR',sans-serif">${t}</text>`, sun = (x, y) => `<g stroke="${AC}" stroke-width="2.4" fill="none"><circle cx="${x}" cy="${y}" r="8"/><path d="M${x + 14} ${y + 8}L${x + 40} ${y + 24}m-9 0h9v-9"/></g>`, arrow = (x1, y1, x2, y2) => { const a = Math.atan2(y2 - y1, x2 - x1), p = (d, r) => `${(x2 - r * Math.cos(a + d)).toFixed(1)} ${(y2 - r * Math.sin(a + d)).toFixed(1)}`; return `<path d="M${x1} ${y1}L${x2} ${y2}M${p(.5, 11)}L${x2} ${y2}L${p(-.5, 11)}" fill="none" stroke="${AC}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`; }, table = (y, w, h) => `<path d="M0 ${y}H${w}V${h}H0z" fill="${FA}"/>`;
  function sketch(s, o = {}) {
    const z = spec(s, o), k = shape(String(o.cat || '').split('/')[0]), P = (x, y, h, q) => prod(k, x, y, h, q), sl = ({ box: .56, shirt: .82 })[k] || 1; let w = 320, h = 240, g = '';
    const F = { hero: () => { w = 240; h = 300; g = table(206, w, h) + P(120, 212, 128) + sun(28, 34) + `<rect x="18" y="238" width="204" height="46" rx="4" fill="none" stroke="${AC}" stroke-width="2" stroke-dasharray="6 5"/>` + lab(120, 266, '글자 자리 (비워두기)', AC); },
      macro: () => { g = `<circle cx="196" cy="118" r="92" fill="${FA}" stroke="${INK}" stroke-width="2.4"/><clipPath id="ID"><circle cx="196" cy="118" r="90"/></clipPath><g clip-path="url(#ID)">${P(196, 330, 330)}</g>` + P(52, 206, 82) + `<circle cx="52" cy="150" r="15" fill="none" stroke="${AC}" stroke-width="2.6"/>` + arrow(70, 142, 100, 128) + lab(52, 226, '이 부분만'); },
      use: () => { g = `<path d="M206 26h84v84h-84z" fill="${FA}"/><path d="M248 26v84M206 68h84" stroke="#fff" stroke-width="3"/>` + table(200, w, h) + person(126, 204, 176, s.type !== 'empathy') + P(196, 204, 66) + hand(214, 156, 1).replace('scale(1 1)', 'scale(-.8 .8)') + (s.type === 'empathy' ? lab(250, 224, '기존 물건', AC) : ''); },
      compare: () => { g = `<rect x="0" y="0" width="150" height="240" fill="#eceff2"/><path d="M160 12V228" stroke="${INK}" stroke-width="2" stroke-dasharray="5 5"/>` + `<rect x="46" y="110" width="58" height="76" rx="5" fill="#cfd5db" stroke="#8b939c" stroke-width="2.2"/>` + P(238, 190, 122 * (k === 'box' ? .86 : 1), { stroke: AC }) + lab(75, 218, '기존 방식', '#5a626b') + lab(238, 218, '우리 제품', AC); },
      lineup: () => { g = table(196, w, h) + [44, 122, 200, 278].map((x, i) => P(x, 200, 92 * sl, { fill: ['#fff', '#e9ecef', '#cfd5db', '#aab2ba'][i] })).join('') + lab(160, 224, '간격과 높이를 똑같이'); },
      pack: () => { g = `<rect x="22" y="58" width="118" height="128" rx="6" fill="${FA}" stroke="${INK}" stroke-width="2.4"/><path d="M22 92H140" stroke="${INK}" stroke-width="1.6"/>` + P(193, 186, 118 * (k === 'box' ? .62 : k === 'shirt' ? .84 : 1)) + `<rect x="246" y="66" width="52" height="38" rx="4" fill="#fff" stroke="${INK}" stroke-width="2.2"/><rect x="246" y="118" width="52" height="68" rx="4" fill="#fff" stroke="${INK}" stroke-width="2.2"/>` + lab(81, 210, '상자') + lab(196, 210, '제품') + lab(272, 210, '함께 받는 것'); },
      maker: () => { g = `<path d="M14 24h84v10h-84zM22 34v40M90 34v40M34 14h12v10h-12zM62 10h10v14h-10z" fill="#fff" stroke="${INK}" stroke-width="2"/>` + person(170, 206, 186) + table(200, w, h) + P(250, 206, 70) + `<rect x="60" y="184" width="54" height="14" fill="#fff" stroke="${INK}" stroke-width="2"/>` + lab(87, 224, '시제품') + sun(290, 34).replace(/L\d+ \d+m-9 0h9v-9/, 'L268 60m9 0h-9v-9').replace('M304', 'M282'); },
      demo: () => { w = 480; h = 190; const fr = i => i * 160; g = [0, 1, 2].map(i => `<g transform="translate(${fr(i)} 0)"><rect x="6" y="8" width="148" height="140" fill="#fff" stroke="${INK}" stroke-width="2.2"/><path d="M7 116h146v31H7z" fill="${FA}"/>${P(i === 1 ? 74 : 80, 122, 84)}${i === 0 ? hand(104, 26, 1) : i === 1 ? hand(92, 50, 1) + arrow(128, 34, 106, 52) : `<g stroke="${AC}" stroke-width="2.8" stroke-linecap="round"><path d="M34 44l-10 -9M80 28v-12M126 44l10 -9"/></g>`}${lab(80, 172, ['1. 시작', '2. 동작', '3. 결과'][i])}</g>`).join(''); } };
    (F[z.move ? 'demo' : z.comp] || F.hero)(); const id = 'k' + String(s.id || Math.random()).replace(/\W/g, '');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${St.TYPES[s.type].ko} 촬영 구도 그림"><rect width="${w}" height="${h}" fill="#fafbfc"/>${g.replace(/ID/g, id)}</svg>`;
  }
  const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const rows = z => [['장면', z.scene], z.want && ['연출', z.want], ['거리', z.dist], ['카메라', z.angle], ['장소', z.place], ['소품', z.props], ['모델', z.model], ['빛', z.light], z.move && ['길이', z.secs], ['크기', z.size], ['같이', z.also], ['주의', z.dont]].filter(Boolean);
  // 고객사·촬영팀에 보내는 의뢰서 (한 파일 HTML, 그대로 인쇄하면 PDF)
  function doc(plan, b, list, o = {}) {   // list: [{ s, n, why }] · o: { cat, today, photo }
    const L = list.map(({ s, n, why }) => ({ s, n, why, z: spec(s, o) })), mv = L.filter(x => x.z.move).length, md = L.filter(x => /1명|본인|팀|나이대/.test(x.z.model));
    const places = [...new Set(L.map(x => x.z.place))], css = `*{box-sizing:border-box;margin:0}body{font:15px/1.65 'Noto Sans KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif;color:#16191d;background:#fff;max-width:860px;margin:0 auto;padding:36px 24px 60px;word-break:keep-all}h1{font-size:27px;line-height:1.35}h2{font-size:18px;margin:34px 0 10px}.s{color:#596069}.c{display:grid;grid-template-columns:280px 1fr;gap:20px;border-top:2px solid #16191d;padding:18px 0 26px;break-inside:avoid}.c.m{grid-template-columns:1fr}.c svg{width:100%;display:block;border:1px solid #dde1e6}.c.m svg{max-width:560px}h3{font-size:17px;margin-bottom:2px}dl{display:grid;grid-template-columns:58px 1fr;gap:3px 10px;margin-top:8px;font-size:14px}dt{font-weight:700;color:#d9452b}ul{padding-left:20px}li{margin:3px 0}.k{font-size:13px;margin-top:8px}@media(max-width:620px){.c{grid-template-columns:1fr}}@media print{body{padding:0}}`;
    return `<!DOCTYPE html><html lang="ko"><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(b.name || '제품')} 촬영 의뢰서</title><style>${css}</style><body><p class="s">${esc(o.today || '')} · 비쥬얼메이커</p><h1>${esc(b.name || '제품')} 촬영 의뢰서</h1><p>상세페이지에 실제로 찍어야 하는 장면이 <b>${L.length}컷</b> 있어요. ${mv ? `그중 ${mv}컷은 짧은 영상이에요. 휴대폰으로 찍어도 돼요.` : ''} 그림은 구도만 보여주는 선그림이라 제품 모양은 실제와 달라요.</p>
${plan.strategy.hook ? `<h2>페이지의 첫 문장</h2><p style="font-size:20px;font-weight:700">${esc(St.plain(plan.strategy.hook.big))}</p><p class="s">모든 컷이 이 말을 증명하거나 이어 가면 돼요.</p>` : ''}
<h2>찍기 전에 준비할 것</h2><ul><li>제품 ${L.some(x => x.s.type === 'compare') ? '새것 2개와 비교할 기존 제품 1개 (상표는 가려요)' : '새것 2개. 하나는 시연용이에요'}</li><li>장소: ${places.map(esc).join(' / ')}</li>${md.length ? `<li>사람: ${md.map(x => `${x.n}번 ${esc(x.z.model)}`).join(', ')}. 얼굴이 나오면 사용 동의를 받아 주세요</li>` : ''}<li>휴대폰 설정: 사진은 가장 큰 크기, 영상은 4K나 1080p 60프레임. 필터와 인물 모드는 꺼 주세요</li><li>삼각대나 받침. 영상은 카메라가 움직이지 않아야 해요</li></ul>
<h2>찍을 장면</h2>${L.map(({ s, n, why, z }) => `<section class="c${z.move ? ' m' : ''}"><div>${sketch(s, o)}</div><div><h3>${n}. ${esc(St.TYPES[s.type].ko)}${z.move ? ' (영상)' : ''}</h3><p class="s">${esc(St.plain(s.headline))}</p><dl>${rows(z).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>${z.beats.length ? `<p class="k"><b>순서</b> ${z.beats.map(esc).join(' → ')}</p>` : ''}${why ? `<p class="k s">${esc(why)}</p>` : ''}</div></section>`).join('')}
<h2>보내 주실 때</h2><ul><li>파일 이름 앞에 번호를 붙여 주세요. 예: 03_시연.mp4</li><li>메신저로 보내면 화질이 줄어요. 클라우드 링크로 원본을 보내 주세요</li><li>한 장면에 2~3번 찍은 것을 모두 보내 주세요. 고르는 건 저희가 해요</li></ul></body></html>`;
  }
  return { SPEC, REAL, way, spec, rows, sketch, doc };
});
