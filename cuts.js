/* ============================================================
   cuts.js — 상세페이지 메이커(B): 기획이 끝난 단락마다 이미지 종류·이유·예상 비용·촬영 지시 (화면·서버 테스트 공용, 무료)
   · ai AI 생성 가능 · shoot 촬영 필수(실제가 증거) · design 디자인 소재 · text 텍스트
   · 사람이 고른 종류(s.cl)가 자동 분류보다 먼저. 여기서는 아무것도 만들지 않고 돈도 안 씀
   ============================================================ */
(function (root, make) { const node = typeof module === 'object' && module.exports, m = make(node ? require('./story.js') : root.Story, node ? require('./shoot.js') : root.Shoot); if (node) module.exports = m; else root.Cuts = m; })(typeof self !== 'undefined' ? self : this, (St, Shoot) => {
  const KO = { ai: 'AI 생성 가능', shoot: '촬영 필수', design: '디자인 소재', text: '텍스트' }, S = v => String(v == null ? '' : v).trim();
  const EVID = [[/구성품|패키지|언박싱|상자\s*안/, '받는 물건과 똑같아야 해서 실제 사진이 증거예요'], [/인증|성적서|시험|특허|수상/, '인증과 시험은 원본 사진이나 스캔이 증거예요'], [/크기|실측|치수|무게|줄자|몇\s*cm/i, '크기는 실제로 재서 찍어야 믿을 수 있어요'], [/작동|시연|실험|테스트|전후|비포/, '기능을 증명하는 장면이라 실제로 찍어야 해요'], [/단자|포트|버튼|이음매|마감|뒤쪽|뒷면|바닥면/, '실물의 세부가 증거라서 AI가 지어내면 안 돼요'], [/메이커|대표님|팀원|작업실|공장|시제품/, '실제 사람과 장소라서 AI로 만들면 안 돼요']];
  const TYPE = { package: '받는 물건과 똑같아야 해서 실제 사진이 증거예요', proof: '인증과 시험은 원본 사진이나 스캔이 증거예요', demo: '성능을 보여주는 장면은 진짜여야 해요', maker: '만든 사람은 실제 사진만 돼요', making: '만드는 과정은 실제 사진이 믿음을 줘요', lineup: '실제 색과 종류가 보여야 해요', howto: '쓰는 순서는 실제 제품으로 보여야 따라 할 수 있어요', care: '닦고 분리하는 모습은 실제 제품이어야 해요', point: '장점을 증명하는 컷이라 실제 제품 사진이 증거예요', detail: '제품의 세부를 보여주는 컷이라 실물이 증거예요', review: '후기 사진은 실제 사진만 돼요' };
  const DRAW = /번호를\s*단|그림|도식|도표|인포그래픽|비교표|비교$|아이콘/, TABLE = ['table', 'compare', 'versus', 'sheet', 'grid', 'check', 'cards', 'stats', 'price', 'notice', 'record', 'steps', 'myth'];
  function cls(s) {
    const none = s.visual.kind === 'none', d = S(s.visual.desc), gif = s.visual.kind === 'gif', R = (k, why) => ({ k, why }); if (Object.keys(KO).includes(s.cl)) return { k: s.cl, why: `직접 "${KO[s.cl]}"로 골랐어요`, own: true };
    if (['package', 'proof', 'maker'].includes(s.type)) return R('shoot', TYPE[s.type]);
    if (none) { if (['spec', 'price', 'reward', 'rwset', 'ship', 'notice'].includes(s.type)) return R('design', '값이 정확해야 하는 표라서 디자인에서 만들어요'); if (s.type === 'compare') return R('design', '비교표라서 사진이 아니라 디자인에서 만들어요'); if (['faq', 'review', 'cta', 'why', 'making', 'text'].includes(s.type)) return R('text', s.type === 'faq' ? '질문과 답은 글로 읽는 게 가장 정확해요' : '글로 전하는 단락이라 이미지가 없어도 돼요'); return TABLE.includes(s.layout) ? R('design', '항목을 카드나 표로 정리하는 단락이라 디자인에서 만들어요') : R('text', '이야기를 넘기는 문장이라 이미지가 없어도 돼요'); }
    if (DRAW.test(d)) return R('design', '번호나 비교로 설명하는 그림이라 디자인에서 만들어요'); const ev = EVID.find(([re]) => re.test(d)); if (ev) return R('shoot', ev[1]);
    if (s.type === 'compare') return R('shoot', '비교는 같은 조건으로 실제로 찍어야 해요'); if (TYPE[s.type]) return R('shoot', TYPE[s.type]); if (['reward', 'rwset', 'ship'].includes(s.type)) return R('shoot', '실제로 받는 물건과 포장이 보여야 해요');
    return R('ai', gif ? '분위기를 보여주는 움직임이라 AI로 만들 수 있어요' : s.type === 'hero' ? '첫인상을 만드는 연출컷이라 AI로 만들 수 있어요' : '생활 장면과 분위기를 보여주는 컷이라 AI로 만들 수 있어요');
  }
  /* 힉스필드 크레딧. 2026-12-27 금액 조회로 확인한 값 (만들지는 않음). 만들기 직전에 다시 조회해야 함 */
  const CR = { at: '2026-12-27', base: { ko: '기본', img: .75, vid: 7.5, d: '이미지 2K, GIF용 영상 720p 3초' }, high: { ko: '고화질', img: 2, vid: 11.25, d: '이미지 4K, GIF용 영상 1080p 3초' }, model: 'Nano Banana 3 · Kling 4.0' };
  const cost = (s, q = 'base') => { const c = CR[q] || CR.base; return s.visual.kind === 'gif' ? c.img + c.vid : c.img; }, n2 = v => String(Math.round(v * 100) / 100);
  // list: [{ s, i, k, why, has }] has: 이미 이미지가 있음
  function table(plan, has = () => false) { return plan.sections.map((s, i) => ({ s, i, n: i + 1, ...cls(s), has: !!has(s) })); }
  function sum(L, q) { const c = k => L.filter(x => x.k === k), A = c('ai'), t = X => X.reduce((n, x) => n + cost(x.s, q), 0), left = A.filter(x => !x.has); return { ai: A.length, shoot: c('shoot').length, design: c('design').length, text: c('text').length, img: A.filter(x => x.s.visual.kind !== 'gif').length, gif: A.filter(x => x.s.visual.kind === 'gif').length, all: t(A), left: t(left), leftN: left.length }; }
  // 촬영 지시. 이름은 연출 스튜디오(A)의 "촬영기획서 넣기"가 읽는 이름과 같게
  function guide(s, o = {}) { const z = Shoot.spec(s.visual.kind === 'none' ? { ...s, visual: { ...s.visual, kind: 'photo' } } : s, o), one = t => S(t).replace(/\s*\n\s*/g, ' '); return [['컷 목적', one(s.goal)], ['장면', one(s.visual.desc && !/^받은 제품 사진$|^움직이는 장면$/.test(s.visual.desc) ? s.visual.desc : St.plain(s.headline))], ['구도', `${z.angle}. ${z.dist}`], ['배경', z.place], ['소품', z.props], ['비율', z.size], ['금지 사항', z.dont], ['조명', z.light], ['모델', z.model], ...(z.move ? [['길이', z.secs]] : [])].map(([k, v]) => [k, one(v)]); }
  function md(L, b, o = {}) { const X = L.filter(x => x.k === 'shoot'); return [`# ${b.name || '제품'} 촬영기획서`, '', `${o.today || ''} · 비쥬얼메이커 · 꼭 찍어야 하는 컷 ${X.length}개`, '', ...X.flatMap((x, i) => [`### 컷 ${i + 1}. ${St.TYPES[x.s.type].ko} - ${St.plain(x.s.headline).replace(/\n/g, ' ')}`, ...guide(x.s, o).map(([k, v], j) => `- ${k}: ${v}${j ? '' : ` (상세페이지 ${x.n}번 단락)`}`), '- 구분: 실제 촬영', ''])].join('\n'); }
  /* 힉스필드로 넘길 목록 (JSON). 프롬프트와 설정, 예상 크레딧만. 실행은 확인 뒤 따로 */
  function jobs(L, b, o = {}) { const X = L.filter(x => x.k === 'ai' && (o.all || !x.has)), q = o.q || 'base'; return { made: o.today, note: '아직 아무것도 만들지 않았음. 만들기 전에 금액을 다시 조회하고 확인받을 것', product: b.name || '', unit_checked: CR.at, estimated_credits: +n2(X.reduce((n, x) => n + cost(x.s, q), 0)), items: X.map(x => ({ section: x.n, kind: x.s.visual.kind === 'gif' ? 'gif' : 'image', image: { model: 'nano_banana_3', resolution: q === 'high' ? '4k' : '2k', aspect_ratio: o.aspect ? o.aspect(x.s) : '4:5', prompt: o.prompt ? o.prompt(x.s) : '' }, ...(x.s.visual.kind === 'gif' ? { video: { model: 'kling4_0', resolution: q === 'high' ? '1080p' : '720p', duration: 3, prompt: o.motion ? o.motion(x.s) : '' } } : {}), estimated_credits: cost(x.s, q) })) }; }
  return { KO, CR, cls, cost, table, sum, guide, md, jobs, n2 };
});
