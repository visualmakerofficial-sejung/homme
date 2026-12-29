/* ============================================================
   planner.js — 인터뷰지 답변 → 1차 기획(시나리오 + 마케팅) → 2차 갱신 · 버전 비교 (서버 테스트·화면 공용, 무료)
   · 고객이 쓴 말을 그대로 씀. 없는 값은 [자료 필요: …]. AI 를 부르지 않음
   · s.pk 자리 이름 · s.pa 자동으로 넣은 값. 지금 값이 pa 와 다르면 사람이 고친 것이라 갱신해도 건드리지 않음
   · plan.rev 지금 몇 차 · plan.vers [{ n, at, why, strategy, sections, b, rw }]. 마지막 칸이 지금 기획
   ============================================================ */
(function (root, make) { const n = typeof module === 'object' && module.exports, m = n ? make(require('./market.js'), require('./story.js'), require('./interview.js'), require('./arcs.js'), require('./concept.js')) : make(root.Market, root.Story, root.Interview, root.Arcs, root.Concept); if (n) module.exports = m; else root.Planner = m; })(typeof self !== 'undefined' ? self : this, (MK, ST, IV, A, CO) => {
  const S = v => String(v == null ? '' : v).trim(), N = t => `[자료 필요: ${t}]`, J = JSON.stringify, C = v => JSON.parse(J(v)), L = v => S(v).split('\n').map(S).filter(Boolean), T = ST.TYPES;
  const two = l => { const m = /^(.+?)\s+[-–—→]\s+(.+)$/.exec(l) || /^([^:]{1,30}):\s+(.+)$/.exec(l); return m ? { t: S(m[1]), d: S(m[2]) } : { t: l, d: '' }; };
  // 긴 문장은 제목에 앞부분만 쓰고 전체는 본문에. 잘려서 사라지는 글이 없게
  const head = t => { t = S(t); if (t.length <= 48) return [t, '']; const c = /^(.{8,48}?[.!?,])\s/.exec(t); return [c ? c[1].replace(/,$/, '') : t.slice(0, 48).replace(/\s\S*$/, '') + '…', t]; };
  // 단락 목적과 기본 마케팅 장치
  const GOAL = { hero: '시선 잡기', empathy: '공감', solution: '해결', points: '이득 요약', point: '설득', compare: '비교', proof: '증명', detail: '증명', demo: '증명', record: '증명', howto: '쉬움', usecase: '상상', moment: '상상', review: '후기 증명', spec: '정보', package: '정보', price: '가격', reward: '가격', rwset: '가격', faq: '불안 해소', notice: '불안 해소', ship: '불안 해소', maker: '신뢰', making: '신뢰', why: '명분', cta: 'CTA', myth: '기준 바꾸기', guide: '기준 세우기', twist: '반전', text: '설명', choose: '선택 돕기', lineup: '선택 돕기', care: '불안 해소', event: '참여', again: '명분' };
  const DEV = { hero: '첫 화면 한 문장으로 무엇이고 누구 것인지 알림', empathy: '고객이 겪은 순간을 그대로 불러와 계속 읽게 함', solution: '문제 바로 뒤에 답을 붙여 기대를 만듦', points: '훑어보는 사람도 살 이유를 알게 요약', point: '장점 하나에 장면 하나', compare: '같은 기준으로 나란히 놓아 고를 이유를 보여줌', proof: '출처와 번호를 같이 보여줘 의심을 줄임', detail: '가까이 보여줘 품질을 확인시킴', howto: '몇 단계면 끝나는지 보여줘 부담을 줄임', usecase: '내 하루에 놓인 모습을 떠올리게 함', review: '먼저 쓴 사람의 말을 고치지 않고 보여줌', spec: '검색하고 비교하는 사람이 찾는 값을 한곳에', package: '받는 것과 안 받는 것을 나눠 오해를 막음', price: '원래 가격과 할인 가격을 같이 보여주고 바로 구매로 연결', reward: '정상가 옆에 얼리버드 가격, 남은 이유(수량·기간)', rwset: '리워드마다 받는 것을 나눠 고르기 쉽게', faq: '사기 직전의 걱정을 먼저 꺼내 답함', notice: '배송·교환·AS를 숨기지 않아 결제 불안을 줄임', ship: '언제 받는지와 늦어질 때의 약속을 같이 보여줌', maker: '만든 사람을 드러내 기다릴 이유를 줌', making: '만든 과정으로 가격과 품질을 납득시킴', why: '참여하면 무엇이 이루어지는지 알림', cta: '무엇을 하면 되는지 한 가지만 말함', record: '이미 고른 사람들로 안심시킴', twist: '남은 걱정을 먼저 꺼내 끝까지 읽게 함', guide: '고르는 기준을 먼저 알려주고 우리 제품으로 이어감', myth: '잘못 알던 것을 바로잡아 기준을 바꿈', moment: '비슷한 상황의 고객이 자기 이야기로 읽게 함', demo: '말 대신 눈으로 보여줌', event: '지금 참여할 이유를 줌', lineup: '고르는 재미를 줌', choose: '상황별로 하나를 골라 줌', care: '오래 쓸 수 있다고 안심시킴', again: '다시 연 이유로 믿음을 줌', text: '필요한 설명을 덧붙임', record2: '' };
  const SHOT = { hero: '제품 전체가 크게 보이는 대표 사진', empathy: '불편한 순간을 보여주는 장면', solution: '제품이 그 문제를 푸는 장면', points: '', point: '이 장점이 보이는 가까운 사진이나 GIF', compare: '', proof: '성적서·인증서 원본', detail: '소재와 마감을 가까이 찍은 사진', howto: '단계마다 손이 보이는 사진', usecase: '실제로 쓰는 장면', review: '후기 원본 캡처', package: '구성품을 모두 펼쳐 놓은 사진', maker: '메이커 실제 사진', making: '시제품·작업 과정 사진', rwset: '리워드별 구성 사진', cta: '첫 화면과 다른 대표 사진', moment: '실제로 쓰는 장면', demo: '시연 영상', lineup: '색상·종류를 모아 찍은 사진' };
  const ads = b => S(b.ads), viaSearch = b => /검색|네이버|구글|쿠팡/.test(ads(b)), viaAd = b => /광고|인스타|릴스|페이스북|유튜브|메타|틱톡|SNS/i.test(ads(b));

  /* ---------- 1차 기획의 단락들 ---------- */
  function draft(b, mode) {
    const wz = mode === 'wadiz', F = L(b.features).length > 1 ? L(b.features).map(two) : MK.feats(b).map(two), pain = L(b.pain), diff = L(b.diff), rival = L(b.rival), situ = L(b.situ), obj = L(b.objection).map(l => { const m = /^(.+?[??])\s*[-–—→:]?\s*(.*)$/.exec(l); return m ? { t: S(m[1]), d: S(m[2]) } : two(l); }), kw = S(b.keyword).split(/[,\n]/).map(S).filter(Boolean), out = [];
    const put = (pk, type, layout, x) => out.push({ pk, type, layout, eyebrow: '', headline: '', body: '', items: [], desc: SHOT[type] || '', dv: DEV[type], ev: '', kind: 'none', ...x });
    const core = head(b.core), first = pain[0] && viaAd(b);
    put('hero', 'hero', 'cover', { eyebrow: viaSearch(b) && kw[0] || S(b.type), headline: core[0] || diff[0] && head(diff[0])[0] || N('제품을 소개하는 한 문장'), body: core[1] || (S(b.core) && diff[0] ? diff[0] : S(b.target)), kind: 'gen', ev: S(b.core) ? '고객 답변: 한 문장 소개' : '', dv: viaSearch(b) && kw[0] ? `검색해서 온 사람이 바로 알아보게 "${kw[0]}"를 첫 화면에 넣음` : first ? '광고에서 본 말이 첫 화면에도 그대로 이어지게 함' : DEV.hero });
    put('pain', 'empathy', 'cards', { eyebrow: '혹시 이런 적 있으세요', headline: pain[0] ? head(pain[0])[0] : N('고객이 겪는 불편'), body: pain[0] ? head(pain[0])[1] : '', items: pain.slice(1, 7).map(two), kind: 'gen', ev: pain.length ? '고객 답변: 사기 전에 불편했던 점' : '', dv: first ? '광고 첫 문장으로도 쓸 불편을 가장 먼저 꺼냄' : DEV.empathy });
    put('answer', 'solution', 'top', { eyebrow: '그래서 이렇게 만들었어요', headline: diff[0] ? head(diff[0])[0] : N('다른 제품과 확실히 다른 점'), body: diff[0] ? head(diff[0])[1] : '', items: diff.slice(1, 5).map(two), kind: 'gen', ev: diff.length ? '고객 답변: 차별점' : '' });
    if (F.length > 1) put('points', 'points', 'cards', { eyebrow: '한눈에 보기', headline: '살펴볼 점을 먼저 모았어요', items: F.slice(0, 8).map(f => ({ t: f.t, d: '' })), ev: '고객 답변: 기능·특징' });
    (F.length ? F.slice(0, 6) : [{ t: '', d: '' }]).forEach((f, i) => { const w = f.t.split(/\s+/).filter(x => x.length > 1), hit = [...L(b.spec), ...L(b.proof), ...L(b.size)].find(l => w.some(x => l.includes(x))), H = head(f.t); put('pt' + (i + 1), 'point', i % 2 ? 'under' : 'top', { eyebrow: `특징 ${i + 1}`, headline: H[0] || N('기능과 특징'), body: [H[1], f.d || (f.t ? N(`"${H[0]}" 기능이 어떤 점에서 좋은지`) : '')].filter(Boolean).join('\n'), kind: 'gen', ev: hit ? `고객 답변: ${hit.slice(0, 60)}` : f.t ? '고객 답변: 기능·특징 (수치·시험 자료는 없음)' : '', desc: f.t ? `"${H[0]}" 장점이 보이는 가까운 사진이나 GIF` : SHOT.point }); });
    put('vs', 'compare', 'compare', { eyebrow: '비교', headline: '고를 때 볼 점을 나란히 놓았어요', items: (rival.length || diff.length ? Array.from({ length: Math.min(5, Math.max(rival.length, diff.length, 1)) }, (_, i) => ({ t: `비교 ${i + 1}`, d: `${rival[i] || N('기존 제품은 어떤지')} | ${diff[i] || N('우리 제품은 어떤지')}` })) : [{ t: '비교 1', d: `${N('기존 제품은 어떤지')} | ${N('우리 제품은 어떤지')}` }]), ev: rival.length && diff.length ? '고객 답변: 비교하는 제품, 차별점 (줄마다 짝이 맞는지 확인)' : '', dv: DEV.compare + '. 경쟁사 이름은 쓰지 않음' });
    if (situ.length) put('scene', 'usecase', 'under', { eyebrow: '이럴 때 써요', headline: head(situ[0])[0], body: head(situ[0])[1], items: situ.slice(1, 6).map(two), kind: 'gen', ev: '고객 답변: 쓰는 때와 장소' });
    if (S(b.howto)) put('how', 'howto', 'steps', { eyebrow: '사용 방법', headline: `${L(b.howto).length}단계면 돼요`, items: L(b.howto).slice(0, 8).map(two), kind: 'gen', ev: '고객 답변: 사용 방법' });
    if (S(b.proof)) put('proof', 'proof', 'cards', { eyebrow: '근거 자료', headline: head(L(b.proof)[0])[0], body: head(L(b.proof)[0])[1], items: L(b.proof).slice(1, 7).map(two), ev: '고객 답변: 판매 실적·수상·시험 수치 (원본 확인 필요)', dv: '숫자마다 기준일과 출처를 같이 보여줌' });
    if (wz && (b.certs || []).some(c => Object.values(c).some(S))) put('cert', 'proof', 'sheet', { ev: '고객 답변: 인증·시험 (원본 확인 필요)' });   // 내용은 market.js 가 1단계 값으로 채움
    if (S(b.making) || wz) put('story', wz ? 'making' : 'text', 'top', { eyebrow: '만들게 된 이야기', headline: S(b.making) ? head(L(b.making)[0])[0] : N('만든 계기'), body: S(b.making) ? [head(L(b.making)[0])[1], ...L(b.making).slice(1)].filter(Boolean).join('\n') : '', kind: S(b.making) ? 'gen' : 'none', ev: S(b.making) ? '고객 답변: 만들게 된 이야기' : '', dv: DEV.making, desc: SHOT.making, goal: T.making.goal });
    const sp = [...L(b.size).map(l => /^[^:]{1,30}:/.test(l) ? two(l) : { t: '크기·무게·용량', d: l }), ...L(b.spec).flatMap(l => /^[^:]{1,30}:/.test(l) ? [two(l)] : [{ t: '소재·사양', d: l }])]; put('spec', 'spec', 'table', { eyebrow: '제품 정보', headline: '사기 전에 확인하세요', items: sp.length ? sp.slice(0, 14) : [{ t: '크기·무게·용량', d: N('크기·무게·용량') }, { t: '소재·원산지', d: N('소재·원산지') }], ev: sp.length ? '고객 답변: 크기, 스펙' : '' });
    if (obj.length) put('faq', wz ? 'twist' : 'faq', 'faq', { eyebrow: '자주 묻는 질문', headline: '많이 물어보신 점이에요', items: obj.slice(0, 8).map(o => ({ t: o.t, d: o.d || N('이 질문의 답') })), ev: '고객 답변: 자주 묻는 질문', dv: DEV.faq, desc: '' });
    return out;
  }
  /* ---------- 3층 구조 (plan.struct 2) ----------
     도입부(intro): 문제 → 개념 → 해결 → 증거 요약 → 추천 대상. 여기까지만 읽어도 이야기가 끝남. 한 단락에 한 가지
     챕터(chapter): 슈퍼포인트마다 한 문장 → 자세히 → 근거 자리. 하단(base): 결정에 필요한 정보. market.js 가 뒤를 채움
     단락 수는 답변만큼만 나옴. 채우려고 늘리지 않음 */
  function draft2(b, mode) {
    const D = Object.fromEntries(draft(b, mode).map(d => [d.pk, d])), c = CO.get(b), out = [], put = (lay3, d, x) => { if (d) out.push({ role: '', ch: 0, slot: '', ...d, ...x, lay3 }); }, sec = (pk, type, layout, x) => ({ pk, type, layout, eyebrow: '', headline: '', body: '', items: [], desc: SHOT[type] || '', dv: DEV[type], ev: '', kind: 'none', ...x }), full = l => { const [h, d] = head(l); return { headline: h, body: d }; };
    const pain = L(b.pain), diff = L(b.diff), rival = L(b.rival), fix = L(b.fix).map(two), F = CO.feats(b), ans = '고객 답변: ', big = '한 화면에 한 문장만 크게 놓아 넘기면서도 읽히게 함';
    put('intro', D.hero, { role: 'hero', ...(c.line ? { headline: c.line, body: head(b.core)[0] || D.hero.body, dv: '고른 개념어를 첫 문장으로 보여줘 제품을 한 낱말로 기억하게 함' } : {}), ...(c.nick ? { eyebrow: c.nick } : {}) });
    put('intro', { ...D.pain, items: [] }, { role: 'pain', layout: 'cover' }); pain.slice(1, 3).forEach((l, i) => put('intro', sec('pain' + (i + 2), 'empathy', 'statement', { ...full(l), ev: ans + '사기 전에 불편했던 점', dv: big }), { role: 'pain' }));
    if (rival[0]) { const r = two(rival[0]); put('intro', sec('old', 'text', 'statement', { eyebrow: '지금까지는', ...full(r.d || r.t), ev: ans + '비교하는 제품', dv: '기존 방식의 아쉬움을 먼저 짚음. 경쟁사 이름은 쓰지 않음' }), { role: 'pain' }); }
    put('intro', sec('concept', 'text', 'statement', { eyebrow: '그래서 다시 정했어요', headline: c.word ? `이제 고르는 기준은\n**${c.word}**` : (c.line || N('문제를 다시 정의하는 개념어')), body: fix[0] && fix[0].d ? `${fix[0].t}\n→ ${fix[0].d}` : '', ev: c.word ? '2단계에서 고른 개념어' : '', dv: '문제에 이름을 붙여 고르는 기준을 바꿈' }), { role: 'concept' });
    put('intro', { ...D.answer, items: [] }, { role: 'answer', layout: 'cover' }); diff.slice(1, 3).forEach((l, i) => put('intro', sec('ans' + (i + 2), 'solution', 'cover', { ...full(l), kind: 'gen', ev: ans + '차별점', dv: big }), { role: 'answer' }));
    put('intro', D.points, { role: 'sum', items: F.slice(0, 5).map((f, i) => ({ t: f.t, d: '' })), headline: '무엇이 다른지 먼저 모았어요', dv: '뒤에 나올 챕터를 차례처럼 보여줌' });
    { const E1 = [...(MK.na(b, 'cert') ? [] : (b.certs || []).filter(x => S(x && x.kind)).map(x => ({ t: S(x.kind), d: [x.res, x.no, x.org].map(S).filter(Boolean).join(' · ') }))), ...L(b.proof).map(two), ...(b.revs || []).filter(r => S(r && r.text)).slice(0, 1).map(r => ({ t: '받은 후기', d: S(r.text) }))].slice(0, 6); put('intro', sec('evsum', 'proof', 'cards', { eyebrow: '증거 요약', headline: '말 대신 자료로 보여드려요', items: E1.length ? E1 : [{ t: N('시험·인증·판매 실적·후기 중 가진 것'), d: '' }], ev: E1.length ? ans + '인증·근거·후기 (원본 확인 필요)' : '', dv: '근거를 앞에 한 번 모아 의심을 줄임', desc: '' }), { role: 'evsum' }); }
    put('intro', D.vs, { role: 'vs' });
    if (fix.some(x => x.d)) put('intro', sec('fix', 'compare', 'versus', { eyebrow: '단점에서 개선으로', headline: '아쉬웠던 점을 이렇게 고쳤어요', items: fix.filter(x => x.d).slice(0, 5).map((x, i) => ({ t: `고친 점 ${i + 1}`, d: `${x.t} | ${x.d}` })), ev: ans + '단점→개선', dv: '숨기지 않고 고친 이유를 보여줘 믿게 함' }), { role: 'fix' });
    { const G = [...L(b.target), ...L(b.situ)].slice(0, 6); put('intro', sec('fit', 'usecase', 'check', { eyebrow: '이런 분께 추천해요', headline: '하나라도 맞으면\n**끝까지** 보세요', items: (G.length ? G : [N('추천할 고객과 쓰는 상황')]).map(t => ({ t, d: '' })), ev: G.length ? ans + '타깃 고객, 쓰는 상황' : '', dv: '읽는 사람이 자기 이야기라고 느끼게 함', desc: '' }), { role: 'fit' }); }
    const PF = [...L(b.proof), ...(MK.na(b, 'cert') ? [] : (b.certs || []).map(x => [x && x.kind, x && x.res, x && x.org].map(S).filter(Boolean).join(' · ')))].filter(Boolean), RV = (b.revs || []).map(r => S(r && r.text)).filter(Boolean), SP = [...L(b.spec), ...L(b.size), ...L(b.process)], HW = L(b.howto);
    (F.length ? F.slice(0, 5) : [{ t: '', d: '' }]).forEach((f, i) => {
      const n = i + 1, w = f.t.split(/\s+/).filter(x => x.length > 1), hit = A => A.filter(l => w.some(x => l.includes(x))), H = head(f.t), tag = `${c.word ? c.word + ' · ' : ''}포인트 ${n}`, ch = { ch: n }, pf = hit(PF)[0], rv = hit(RV)[0], more = [...hit(SP), ...hit(HW)].slice(0, 4);
      put('chapter', sec('pt' + n, 'point', 'cover', { eyebrow: tag, headline: H[0] || N('기능과 특징'), body: f.d ? head(f.d)[0] : '', kind: 'gen', ev: f.t ? ans + '기능·특징' : '', desc: f.t ? `"${H[0]}" 장점이 보이는 가까운 사진이나 GIF` : SHOT.point, dv: '슈퍼포인트 하나를 화면 가득 보여줌' }), ch);
      put('chapter', sec('pt' + n + 'd', 'detail', i % 2 ? 'under' : 'top', { eyebrow: '자세히 보면', headline: f.d ? head(f.d)[0] : N(`"${H[0] || '이 기능'}"의 좋은 점과 원리`), body: [H[1], f.d ? head(f.d)[1] : ''].filter(Boolean).join('\n'), items: more.map(two), kind: 'gen', ev: more.length ? ans + more[0].slice(0, 60) : f.d ? ans + '기능·특징' : '', desc: f.t ? `"${H[0]}" 부분이 작동하는 모습을 가까이` : SHOT.detail }), ch);
      put('chapter', sec('pt' + n + 'e', 'proof', 'top', { eyebrow: '근거', headline: pf ? head(pf)[0] : rv ? `“${head(rv)[0]}”` : N(`"${H[0] || '이 기능'}" 근거 (시험·영상·후기)`), body: pf ? head(pf)[1] : rv ? head(rv)[1] : '', kind: 'photo', ev: pf ? ans + pf.slice(0, 60) + ' (원본 확인 필요)' : rv ? ans + '실제 후기' : '', desc: pf ? '성적서·인증서 원본' : rv ? '후기 원본 캡처' : '실제로 찍은 사용 증빙이나 시험 자료 원본', dv: '챕터마다 바로 근거를 붙여 말만 하는 페이지로 보이지 않게 함' }), { ...ch, slot: pf ? 'test' : rv ? 'review' : 'use' });
    });
    if (F.length > 5) put('chapter', sec('more', 'points', 'grid', { eyebrow: '이것도 챙겼어요', headline: '작지만 매일 쓰는 차이', items: F.slice(5, 13).map(f => ({ t: f.t, d: f.d })), ev: ans + '기능·특징' }));
    if (S(b.mstory)) put('chapter', sec('mat', 'detail', 'cover', { eyebrow: '소재 이야기', ...full(L(b.mstory)[0]), ...(L(b.mstory).length > 1 ? { body: L(b.mstory).slice(1).join('\n') } : {}), kind: 'gen', ev: ans + '소재 스토리', desc: '소재나 원료를 가까이 찍은 사진' }));
    if (S(b.process)) put('chapter', sec('proc', 'making', 'steps', { eyebrow: '만드는 과정', headline: '이렇게 만들어요', items: L(b.process).slice(0, 8).map(two), kind: 'gen', ev: ans + '제작 과정', desc: SHOT.making }));
    put('chapter', D.story); put('base', D.how); put('base', D.cert); put('base', D.faq); return out;
  }
  const drafts = (b, mode, struct) => struct === 2 ? draft2(b, mode) : draft(b, mode), strats = (b, struct) => { const G = strat(b); return struct === 2 ? { ...G, titles: CO.titles(b), thumbs: CO.thumbs(b) } : G; };
  function strat(b) {
    const F = MK.feats(b).map(two), D = L(b.diff), P = L(b.proof), us = (D.length ? D.map(two) : F).slice(0, 4), t = [b.core, ...D].map(x => head(x)[0]).filter(Boolean), miss = IV.missing;
    return { message: S(b.core) || D[0] || '', situation: [S(b.target), L(b.situ)[0]].filter(Boolean).join(' / ').slice(0, 300), usps: us.map(u => ({ t: u.t.slice(0, 120), why: u.d, proof: P.find(p => u.t.split(/\s+/).some(w => w.length > 1 && p.includes(w))) || '' })), objections: L(b.objection).slice(0, 5).map(l => { const m = /^(.+?[??])\s*[-–—→:]?\s*(.*)$/.exec(l), o = m ? { t: m[1], d: m[2] } : two(l); return { q: S(o.t), a: S(o.d) || N('답') }; }), hooks: S(b.keyword).split(/[,\n]/).map(S).filter(Boolean).slice(0, 8), titles: [...new Set(t)].slice(0, 4) };
  }
  const valOf = d => ({ eyebrow: d.eyebrow, headline: d.headline, body: d.body, items: d.items, desc: d.desc, dv: d.dv, ev: d.ev });
  function make(d) { const s = ST.section({ type: d.type, goal: d.goal, visual: { kind: d.kind, desc: d.desc } }); return Object.assign(s, { layout: d.layout, eyebrow: d.eyebrow, headline: d.headline, body: d.body, items: C(d.items), pk: d.pk, dv: d.dv, ev: d.ev, pa: C(valOf(d)), lu: true, ...(d.lay3 ? { lay3: d.lay3, role: d.role, ch: d.ch || 0, slot: d.slot || '' } : {}), visual: { ...s.visual, desc: d.desc } }); }
  // o: { arc, now, struct }  struct 1 이면 예전 구조
  function first(b, mode, rw, o = {}) {
    const Z = o.struct === 1 ? 0 : 2, D = drafts(b, mode, Z), base = ST.normalize({ strategy: { arc: o.arc || '' }, sections: [{ type: 'hero' }] }, mode, 0), G = strats(b, Z); if (Z) { base.struct = 2; base.tk = 2; } Object.assign(base.strategy, C(G)); base.sa = C(G); base.sections = D.map(make); base.pks = D.map(d => d.pk); MK.derive(b); ST.sell(base, b, rw, {}); tier(base); base.rev = 1; base.vers = []; stamp(base, b, rw, '인터뷰지 답변으로 만든 1차 기획', o.now); return base;
  }
  // 뒤에 붙은 필수 정보 단락은 하단 층
  const tier = p => { if (p.struct === 2) p.sections.forEach(s => { if (!s.lay3) s.lay3 = 'base'; }); return p; };
  const slim = b => { const c = C(b); delete c.m1; return c; };
  function stamp(p, b, rw, why, now) { p.vers = (p.vers || []).filter(v => v.n !== p.rev); p.vers.push({ n: p.rev, at: now || '', why, strategy: C(p.strategy), sections: C(p.sections), b: slim(b), rw: C(rw || { list: [] }) }); if (p.vers.length > 8) p.vers.splice(1, p.vers.length - 8); }
  /* 추가 정보로 다음 차수. b 는 이미 새 값. was: 갱신 전 1단계 값
     사람이 고친 글은 그대로, 사람이 뺀 단락은 다시 넣지 않음 */
  function next(p, b, rw, o = {}) {
    const last = (p.vers || [])[p.vers ? p.vers.length - 1 : 0]; if (!p.rev || !last) { p.rev = 1; stamp(p, o.was || b, rw, '갱신하기 전 기획', o.now); }
    const v = p.vers[p.vers.length - 1], old = { mode: p.mode, sections: C(p.sections) }; MK.sync(old, v.b, v.rw); v.sections = C(old.sections); v.strategy = C(p.strategy);
    const keep = refresh(p, b, v);
    MK.derive(b); ST.sell(p, b, rw, {}); tier(p); p.approved = false; p.rev = v.n + 1; stamp(p, b, rw, o.why || '추가 정보로 갱신', o.now); p.vers[p.vers.length - 1].keep = keep; return p;
  }
  // 답변·개념어가 바뀐 것을 단락에 옮김. 사람이 고친 글은 그대로 두고 그 단락 id 를 돌려줌
  function refresh(p, b, v) {
    const D = drafts(b, p.mode, p.struct), known = p.pks || [], keep = []; let at = -1;
    if (p.pks) {
      const set = new Set(D.map(d => d.pk)); p.sections = p.sections.filter(s => !s.pk || set.has(s.pk) || !same(s) || s.img);
      D.forEach(d => { const i = p.sections.findIndex(s => s.pk === d.pk); if (i < 0) { if (known.includes(d.pk) && v.sections.every(s => s.pk !== d.pk)) return; p.sections.splice(at + 1, 0, make(d)); at++; return; } at = i; const s = p.sections[i], n = valOf(d), a = s.pa || {}; let mine = false; Object.keys(n).forEach(k => { const cur = k === 'desc' ? s.visual.desc : s[k]; if (J(cur) === J(a[k])) { if (k === 'desc') s.visual.desc = n[k]; else s[k] = C(n[k]); } else if (J(n[k]) !== J(a[k])) mine = true; }); if (mine) keep.push(s.id); s.pa = C(n); if (d.lay3) { s.lay3 = d.lay3; s.role = d.role; s.ch = d.ch || 0; if (!s.slot && d.slot) s.slot = d.slot; } });
      p.pks = [...new Set([...known, ...D.map(d => d.pk)])]; const G = strats(b, p.struct), sa = p.sa || {}; Object.keys(G).forEach(k => { if (J(p.strategy[k]) === J(sa[k])) p.strategy[k] = C(G[k]); }); p.sa = C(G);
    } return keep;
  }
  // 개념어를 고르거나 바꿨을 때: 차수는 그대로 두고 자동으로 넣은 글만 새 개념어로
  function reconcept(p, b, rw) { if (!p || !p.pks || p.struct !== 2) return []; const v = (p.vers || [])[(p.vers || []).length - 1] || { sections: p.sections }, H = p.strategy.hook, h0 = p.sections[0]; if (H && h0 && h0.pa) { const eq = t => ST.plain(S(t)).replace(/\s+/g, ' ') === ST.plain(H.big).replace(/\s+/g, ' '); if (eq(h0.headline)) { h0.headline = h0.pa.headline; p.strategy.titles = p.strategy.titles.filter(t => !eq(t)); p.strategy.thumbs = (p.strategy.thumbs || []).slice(J(p.strategy.thumbs) === J((p.sa || {}).thumbs) ? 0 : (p.strategy.thumbs.length - ((p.sa || {}).thumbs || []).length > 0 ? 1 : 0)); delete p.strategy.hook; } } const k = refresh(p, b, { sections: C(v.sections) }); ST.sell(p, b, rw, {}); tier(p); p.approved = false; return k; }
  const same = s => !!s.pa && J([s.eyebrow, s.headline, s.body, s.items, s.visual.desc]) === J([s.pa.eyebrow, s.pa.headline, s.pa.body, s.pa.items, s.pa.desc]);
  /* ---------- 무엇이 바뀌었나 ---------- */
  const itx = s => (s.items || []).map(i => [i.t, i.d].map(S).filter(Boolean).join(': ')).join('\n'), FN = { type: ['단락 종류', s => (T[s.type] || {}).ko || ''], eyebrow: ['작은 제목', s => s.eyebrow], headline: ['제목', s => s.headline], body: ['본문', s => s.body], items: ['항목', itx], desc: ['필요한 사진', s => s.visual && s.visual.desc], dv: ['마케팅 장치', s => s.dv], ev: ['근거', s => s.ev] };
  const label = s => MK.NAME && s.mk && MK.NAME[s.mk] || (T[s.type] || {}).ko || s.type;
  function diff(A0, B0) {   // 버전 둘 → [{ id, no, ko, kind: add|del|mod, f: [{ ko, a, b }] }]
    const a = A0.sections, b = B0.sections, out = []; b.forEach((s, i) => { const o = a.find(x => x.id === s.id); if (!o) return out.push({ id: s.id, no: i + 1, ko: label(s), kind: 'add', f: [{ ko: '제목', a: '', b: ST.plain(s.headline) }, ...(itx(s) || S(s.body) ? [{ ko: '내용', a: '', b: [S(s.body), itx(s)].filter(Boolean).join('\n') }] : [])] }); const f = Object.values(FN).map(([ko, g]) => ({ ko, a: ST.plain(S(g(o))), b: ST.plain(S(g(s))) })).filter(x => x.a !== x.b); if (f.length) out.push({ id: s.id, no: i + 1, ko: label(s), kind: 'mod', f }); });
    a.forEach((s, i) => { if (!b.some(x => x.id === s.id)) out.push({ id: s.id, no: i + 1, ko: label(s), kind: 'del', f: [{ ko: '제목', a: ST.plain(s.headline), b: '' }] }); }); return out;
  }
  const val = (b, k) => IV.skip(b, k) && !IV.show(b, k) ? '없음' : IV.show(b, k), info = (A0, B0) => Object.keys(IV.A).filter(k => val(A0.b, k) !== val(B0.b, k)).map(k => ({ k, ko: IV.ko(k), a: val(A0.b, k), b: val(B0.b, k) }));
  /* ---------- 한 화면 기획표 ---------- */
  const SRC = { cert: 'certs', rev: 'revs', parts: 'parts', rwset: 'rws' }, needs = s => [...new Set([...(s.need || []), ...([s.headline, s.body, itx(s)].join(' ').match(/\[(?:자료|확인) 필요[^\]]*\]/g) || []).map(x => x.replace(/^\[(?:자료|확인) 필요:?\s*|\]$/g, ''))])].filter(Boolean);
  function rows(p, b, rw, has = () => false) {
    return p.sections.map((s, i) => { const nd = needs(s), mk = s.mk && MK.TYPE[s.mk] === s.type, part = mk ? !nd.length : !!S(s.ev), shot = S(s.visual && s.visual.desc) || SHOT[s.type] || ''; let ev = S(s.ev); if (!ev && mk) ev = nd.length ? '' : s.mk === 'cta' ? '' : '고객 답변을 그대로 옮김';
      return { i, id: s.id, type: s.type, ko: label(s), goal: GOAL[s.type] || '설명', key: s.headline, ev: ev || (s.type === 'cta' || s.type === 'text' ? '근거가 필요 없는 단락' : nd.length ? `자료 필요: ${nd.slice(0, 3).join(', ')}${nd.length > 3 ? ` 외 ${nd.length - 3}개` : ''}` : '근거 없음. 확인하세요'), noev: !ev && !['cta', 'text'].includes(s.type), shot, pic: has(s), dv: s.dv || DEV[s.type] || '', need: nd, ok: !nd.length && (part || ['cta', 'text'].includes(s.type)) }; });
  }
  // 마케팅 방향 한 묶음: 답변에 있으면 그대로, 없으면 자료 필요
  const market = b => [['이번 목표', 'goal'], ['사는 사람', 'target'], ['들어오는 길', 'ads'], ['검색할 말', 'keyword'], ['망설이는 이유', 'objection'], ['차별점', 'diff'], ['쓰면 안 되는 말', 'ban'], ['가진 사진·영상', 'pics'], ['방향성', 'dirn'], ['레퍼런스', 'ref']].map(([ko, k]) => ({ ko, k, v: IV.show(b, k) }));
  const cell = t => ST.plain(S(t)).replace(/\|/g, '/').replace(/\n+/g, ' '); 
  function table(p, b, rw, has) { return [`## ${p.rev ? p.rev + '차 ' : ''}기획표`, '', '| 번호 | 단락 | 목적 | 핵심 문장 | 근거 | 필요한 사진 | 마케팅 장치 |', '|---|---|---|---|---|---|---|', ...rows(p, b, rw, has).map(r => `| ${r.i + 1} | ${[r.ko, r.goal, r.key, r.ev, r.shot + (r.pic ? ' (있음)' : ''), r.dv].map(cell).join(' | ')} |`), '', '### 마케팅 방향', '', ...market(b).map(m => `- ${m.ko}: ${m.v ? cell(m.v) : '자료 필요'}`), '', '### 부족한 정보', '', ...IV.missing(b, p.mode).map(m => `- ${m.ko}${m.must ? ' (꼭 필요)' : ''}: ${m.q}`), ''].join('\n'); }
  function changes(p, i = p.vers.length - 2, j = p.vers.length - 1) { const a = p.vers[i], b = p.vers[j]; return !a || !b ? '' : [`## ${a.n}차에서 ${b.n}차로 바뀐 점`, '', ...info(a, b).map(x => `- 새 정보 · ${x.ko}: ${cell(x.a) || '비어 있음'} → ${cell(x.b) || '비움'}`), '', ...diff(a, b).flatMap(d => [`- ${d.no}. ${d.ko} (${{ add: '새 단락', del: '뺀 단락', mod: '수정' }[d.kind]})`, ...d.f.map(f => `  - ${f.ko}: ${cell(f.a) || '없음'} → ${cell(f.b) || '없음'}`)]), ''].join('\n'); }
  return { draft, draft2, reconcept, LAY3: { intro: '도입부', chapter: '챕터', base: '하단 정보' }, first, next, diff, info, rows, market, table, changes, stamp, GOAL, DEV };
});
