/* ============================================================
   wadiz.js — 와디즈 카테고리별 구성 + 리워드 설계 (서버·화면 공용, AI 없이 계산)
   · 2026-12-25에 진행 중이던 1만% 이상 프로젝트 8개와 와디즈 메이커센터 자료를 보고 정리한 "순서와 방법"
   · 문장·이미지는 가져오지 않음. basis 에 무엇을 보고 만든 규칙인지 적어 둠
   ============================================================ */
(function (root, make) { const m = make(); if (typeof module === 'object' && module.exports) module.exports = m; else root.Wadiz = m; })(typeof self !== 'undefined' ? self : this, () => {
  // band: 와디즈가 안내한 리워드 가격대(저가·주력·고가, 만원) · max: 처음 제안할 가장 큰 할인율
  const CATS = {
    home: { ko: '홈리빙·주방', re: /팬|냄비|주방|이불|침구|베개|매트리스|수납|컵|텀블러|식기|도마|칼|가위|샤워|수건|조명|청소|욕실|커튼|의자|가구/, basis: '팔각팬·이불 2개를 봤어요',
      flow: ['hero', 'empathy', 'demo', 'compare', 'solution', 'lineup', 'point', 'point', 'point', 'proof', 'usecase', 'reward', 'choose', 'care', 'spec'], cut: ['solution', 'point', 'care', 'choose'],
      open: '써 본 사람이 늘 아쉬워하던 한 가지를 콕 집고, 바로 실험이나 시연으로 넘어간다', gifs: ['험하게 다루는 실험(붓기·긁기·누르기)', '촉감·성능을 익숙한 것에 빗댄 비유 컷', '손이 나오는 사용 순서'], proof: '눈으로 보이는 실험과 소재 이름, 크기별 실측', shots: '구조 단면, 소재 확대, 크기·색 나란히, 실제 집에 놓인 모습', theme: 'impact', reward: { pat: 'set', max: 50, band: [3, 7, 11], names: ['자취 시작 구성', '우리 집 구성', '우리 집·부모님 댁 구성'], why: '큰 구성일수록 할인율을 높이고 목록 맨 위에 둬요' } },
    tech: { ko: '테크·가전', re: /PC|노트북|태블릿|모니터|키보드|마우스|이어폰|스피커|카메라|충전|가전|청소기|로봇|드론|프로젝터|스마트|워치|전동|마사지기|가습|공기|선풍기/i, basis: '미니PC 1개를 봤어요',
      flow: ['hero', 'moment', 'moment', 'solution', 'demo', 'points', 'point', 'point', 'point', 'compare', 'proof', 'usecase', 'reward', 'choose', 'spec', 'package'], cut: ['moment', 'point', 'choose', 'package'],
      open: '기능 이름을 먼저 말하지 않는다. "이럴 때 이렇게 된다"는 생활 장면을 두세 개 보여준 뒤 기능 이름을 밝힌다', gifs: ['버튼 한 번에 결과가 나오는 순간', '화면이 실제로 움직이는 모습', '크기를 익숙한 물건과 나란히'], proof: '측정값과 측정 조건, 치수·무게, 포트 위치 표시', shots: '어두운 배경의 제품 단독 컷, 단자·버튼 확대, 책상 위 전체 모습, 크기 비교', theme: 'duo', reward: { pat: 'early', max: 28, band: [7, 10, 12], names: [], why: '비싼 단품은 종류를 줄이고 수량과 발송 순서로 나눠요' } },
    beauty: { ko: '뷰티', re: /크림|세럼|앰플|화장|로션|토너|향수|립|쿠션|샴푸|스킨|팩|미용|괄사|피부|LED\s*마스크|EMS/i, basis: '피부 관리기기 1개(앙코르·재고 특가)를 봤어요',
      flow: ['hero', 'empathy', 'proof', 'myth', 'guide', 'point', 'point', 'demo', 'howto', 'reward', 'choose', 'review', 'spec'], cut: ['guide', 'point', 'choose', 'review'],
      open: '고민을 부위나 상황 이름으로 부른다. 효과 주장보다 측정 자료와 조건을 먼저 보여준다', gifs: ['바르고 흡수되는 손등 클로즈업', '기기를 대고 움직이는 순서', '제형이 늘어나는 모습'], proof: '시험 기관·대상·기간·조건을 함께 적은 수치', shots: '제형 확대, 사용 순서, 단독 컷, 구성품 정렬', theme: 'warm', reward: { pat: 'bundle', max: 45, band: [3, 9, 17], names: ['한 달 써보기', '두 달 구성', '넉 달 구성', '둘이 함께 구성'], why: '고민이나 쓰는 기간을 이름으로 붙인 묶음이 고르기 쉬워요' } },
    food: { ko: '푸드', re: /사탕|초콜|과자|쿠키|떡|빵|견과|간식|커피|음료|주스|소스|꿀|식품|밀키트|김치|오일|고기|과일|농장|쌀|차\b|술|와인/, basis: '올리브오일 1개를 봤어요',
      flow: ['hero', 'detail', 'myth', 'point', 'proof', 'point', 'guide', 'usecase', 'usecase', 'howto', 'reward', 'choose', 'spec'], cut: ['point', 'usecase', 'howto', 'choose'],
      open: '원산지나 만드는 장면으로 시작한다. 맛은 혀·코·목에서 느껴지는 순서대로 쓴다', gifs: ['따르기·자르기·녹기처럼 식감이 보이는 순간', '원료를 거두거나 만드는 현장', '음식에 올려 먹는 여러 가지 방법'], proof: '원산지·원재료·제조일·보관 온도, 가진 시험 수치', shots: '원료와 산지, 단면·질감 확대, 음식과 함께, 선물 포장', theme: 'warm', reward: { pat: 'bundle', max: 50, band: [3, 9, 17], names: ['처음 맛보기', '매일 먹는 구성', '쟁여두기 구성', '나눠 먹는 대용량'], why: '먹는 기간을 알려주고 양이 늘수록 할인율을 올려요' } },
    fashion: { ko: '패션·잡화', re: /코트|자켓|재킷|셔츠|바지|원피스|니트|가방|지갑|신발|구두|운동화|모자|양말|속옷|주얼리|반지|목걸이|안경|시계|의류|옷/, basis: '에코퍼 코트 1개를 봤어요',
      flow: ['hero', 'making', 'detail', 'myth', 'compare', 'demo', 'detail', 'usecase', 'lineup', 'choose', 'reward', 'care', 'spec'], cut: ['detail', 'compare', 'care', 'lineup'],
      open: '만든 사람 이야기로 시작한다. 가격은 소재와 손이 간 과정을 다 보여준 뒤에 꺼낸다', gifs: ['걸을 때 움직이는 모습', '안감·주머니·지퍼를 여닫는 손', '구김이나 털 빠짐 관리 시연'], proof: '소재 이름과 뜻, 공정 횟수·시간, 실제 착용자의 키·몸무게·사이즈', shots: '전신 착용 앞·옆·뒤, 봉제 확대, 색상 나란히, 작업실', theme: 'clean', reward: { pat: 'choice', max: 42, band: [5, 12, 15], names: ['하나 더 구성'], why: '색·길이마다 리워드를 나누고 수량을 적게 잡아요' } },
    kids: { ko: '키즈·디자인·문구', re: /스티커|문구|다이어리|굿즈|키링|캐릭터|유아|아기|어린이|장난감|키즈|노트|펜|이름표/, basis: '이름 스티커 1개를 봤어요',
      flow: ['hero', 'empathy', 'empathy', 'empathy', 'solution', 'demo', 'point', 'point', 'usecase', 'lineup', 'reward', 'choose', 'spec'], cut: ['empathy', 'point', 'choose'],
      open: '짜증 나는 순간 세 개를 속마음 한마디와 함께 연달아 보여주고, 끊어주는 제품으로 등장시킨다', gifs: ['불편한 순간을 손으로 재연', '붙이고·떼고·씻는 시연', '여러 물건에 써 보는 모습'], proof: '물·마찰·반복 시연, 크기와 매수', shots: '단색 배경에 손과 제품만, 디자인 전 종류, 아이 물건에 쓴 모습', theme: 'soft', reward: { pat: 'choice', max: 37, band: [2, 3, 7], names: ['세 가지 골라 담기'], why: '디자인마다 같은 값의 리워드로 나눠서 고르는 재미를 줘요' } },
    book: { ko: '도서·전집', re: /책|도서|전집|만화|소설|아트북|잡지|그림책|교재/, basis: '전집 1개의 리워드만 봤어요. 본문 순서는 일반 와디즈 기준이에요',
      flow: ['hero', 'making', 'points', 'detail', 'usecase', 'package', 'lineup', 'reward', 'choose', 'spec'], cut: ['lineup', 'choose', 'detail'],
      open: '왜 지금 다시, 또는 처음 나오는지로 시작한다. 한정 수량과 여기서만 받는 구성을 앞에 둔다', gifs: ['책장을 넘기는 손', '상자를 열어 꺼내는 순간'], proof: '저자 이력, 분량·판형·종이, 추천인의 실명', shots: '표지, 펼친 면, 책장에 꽂힌 모습, 부록', theme: 'warm', reward: { pat: 'early', max: 10, band: [2, 8, 15], names: [], why: '도서는 할인 폭이 작아서 한정 부록 유무로 나눠요' } },
    sports: { ko: '스포츠·아웃도어', re: /운동|러닝|골프|등산|캠핑|텐트|자전거|요가|헬스|낚시|수영|아웃도어|보호대/, basis: '1만%를 넘긴 프로젝트가 없어서 와디즈 안내 자료와 다른 카테고리를 참고했어요',
      flow: ['hero', 'moment', 'demo', 'compare', 'point', 'point', 'proof', 'usecase', 'howto', 'lineup', 'reward', 'choose', 'spec'], cut: ['point', 'howto', 'lineup', 'choose'],
      open: '실제로 쓰는 현장의 가장 힘든 순간에서 시작한다', gifs: ['펴고 접는 데 걸리는 실제 시간', '흔들고 잡아당기는 버티기 시연', '몸에 맞게 조절하는 손'], proof: '무게·접은 크기·하중과 시험 조건', shots: '현장 전체 모습, 결합부 확대, 접은 크기 비교, 착용', theme: 'impact', reward: { pat: 'set', max: 42, band: [4, 10, 12], names: ['혼자 쓰는 구성', '둘이 쓰는 구성', '가족 구성'], why: '인원수로 나누면 고르기 쉬워요' } },
    etc: { ko: '그 밖의 제품', re: /$^/, basis: '와디즈 안내 자료 기준이에요',
      flow: ['hero', 'empathy', 'demo', 'points', 'point', 'point', 'compare', 'proof', 'usecase', 'howto', 'reward', 'choose', 'spec'], cut: ['points', 'howto', 'choose'],
      open: '고객이 겪는 장면 하나로 시작해 결과를 먼저 보여준다', gifs: ['쓰기 전과 쓴 뒤', '손이 나오는 사용 순서'], proof: '시연과 측정값', shots: '전체, 확대, 사용 장면, 구성품', theme: 'clean', reward: { pat: 'set', max: 42, band: [3, 8, 15], names: ['혼자 쓰는 구성', '둘이 쓰는 구성', '가족 구성'], why: '묶음이 커질수록 할인율을 조금씩 올려요' } },
  };
  const ORDER = ['beauty', 'kids', 'book', 'sports', 'tech', 'fashion', 'home', 'food'];
  const guess = t => ORDER.find(k => CATS[k].re.test(t || '')) || 'etc';
  const TAIL = ['faq', 'making', 'why', 'ship', 'maker'];
  // 첫 펀딩은 시연·근거로, 앙코르는 기록·후기로 믿음을 만든다
  function flow(cat, round, len) {
    const C = CATS[cat] || CATS.etc; let f = [...C.flow, ...TAIL.filter(t => !C.flow.includes(t))]; if (round !== 'again') f = f.filter(t => t !== 'review');
    if (len === 'short') for (const t of C.cut) { const i = f.lastIndexOf(t); if (i > 0) f.splice(i, 1); }
    if (round === 'again') { f = f.filter(t => t !== 'review'); const e = f.indexOf('empathy'); if (e > 0 && len === 'short') f.splice(e, 1); f.splice(1, 0, 'record', 'again', 'review'); } return f;
  }
  function brief(cat, round) {
    const C = CATS[cat] || CATS.etc;
    return `카테고리: ${C.ko}
- 여는 법: ${C.open}.
- 움직임으로 보여줄 것: ${C.gifs.join(' / ')}.
- 믿게 하는 자료: ${C.proof}.
- 필요한 사진: ${C.shots}.
- ${round === 'again' ? '앙코르 펀딩이다. 입력의 이전 기록과 실제 후기로 먼저 믿음을 준 뒤, 왜 다시 왔고 무엇이 달라졌는지 말한다. 기록에는 반드시 기준일을 붙인다.' : '첫 펀딩이다. 후기나 누적 기록이 없으니 만들지 말고, 시연·측정값·만든 사람의 이력으로 믿음을 준다. record, again, review 섹션은 쓰지 않는다.'}
- point 섹션은 eyebrow 에 이득을 여는 짧은 말, headline 에 굵게 읽힐 결과를 쓴다. 두 줄이 이어져 한 문장으로 읽혀야 한다.
- 비교와 수치는 익숙한 물건에 빗댄다. 단, 입력에서 계산되는 것만 쓴다.
- 값은 이득과 근거를 다 말한 뒤 reward 에서 꺼낸다.`;
  }
  // 설득은 디자인 이미지, 약속·정보는 글로
  const TEXT = ['faq', 'making', 'why', 'ship', 'maker', 'notice', 'spec', 'event'];

  /* ---------- 리워드 설계 ---------- */
  const PATS = { set: '구성 묶음', bundle: '수량 묶음', early: '얼리버드 단계', choice: '디자인·색상별' };
  const won = n => Math.round(n).toLocaleString('ko-KR') + '원', num = v => { const m = String(v == null ? '' : v).replace(/,/g, '').match(/\d+(\.\d+)?/); return m ? +m[0] : 0; };
  // 900원으로 끝나는 가격 (1만원 미만은 100원 단위)
  const nice = p => p >= 10000 ? Math.floor((p + 100) / 1000) * 1000 - 100 : Math.floor(p / 100) * 100;
  // 한 구성의 계산: 정가 합계 · 할인율 · 남는 돈
  function calc(r, i) { const list = (num(r.unit) || num(i.price)) * r.n, price = Math.round(+r.price) || 0, cost = (num(r.uc) || num(i.cost)) * r.n + num(i.ship) + price * num(i.fee) / 100; return { ...r, list, price, disc: list ? Math.max(0, Math.floor((1 - price / list) * 100)) : 0, left: price - cost, rate: price ? (price - cost) / price : 0 }; }
  function design(i, cat) {   // i: { price, cost, ship, fee, qty, max, keep, opts, pat }
    const C = CATS[cat] || CATS.etc, R = C.reward, pat = PATS[i.pat] ? i.pat : R.pat, P = num(i.price), max = Math.min(80, num(i.max) || R.max), Q = num(i.qty) || 300, keep = (i.keep === '' || i.keep == null ? 20 : num(i.keep)) / 100, out = [],
      // 옵션마다 값이 다르면 "32GB 2190000/1450000" 처럼 정가/원가를 붙임
      opts = String(i.opts || '').split(/[,\n](?!\d{3})/).map(s => s.trim()).filter(Boolean).slice(0, 12).map(s => { const m = s.match(/^(.*?)\s+(\d[\d,]{3,})원?(?:\s*\/\s*(\d[\d,]*)원?)?$/); return m ? { t: m[1], unit: num(m[2]), uc: num(m[3]) } : { t: s }; });
    if (P < 100) throw new Error('정가를 먼저 적어주세요'); let lowered = false;
    const put = (badge, name, n, d, share, o = {}) => {
      const U = o.unit || P; let price = nice(U * n * (1 - Math.max(0, d) / 100)); const one = p => calc({ n, price: p, unit: o.unit, uc: o.uc }, i);
      if (num(i.cost) || o.uc) { let g = 0; while (one(price).rate < keep && price < U * n && g++ < 400) price = Math.min(U * n, price + (price >= 10000 ? 1000 : 100)); if (g) lowered = true; }
      const qty = Math.max(5, Math.round(Q * share / 5) * 5), twin = out.find(r => r.name === name && r.price === Math.max(100, price)); if (twin) { twin.qty += qty; twin.badge = badge || twin.badge; return; }   // 단계가 같은 값이 되면 합침
      out.push({ badge, name, n, price: Math.max(100, price), qty, ...(o.unit ? { unit: o.unit, uc: o.uc } : {}) });
    };
    const nm = (k, n) => R.names[k] || `${n}개 구성`;
    if (pat === 'early') {
      const L = opts.length ? opts.slice(0, 3) : max <= 15 ? [{ t: '기본' }, { t: '한정 부록 포함' }] : [{ t: '' }]; const st = max <= 15 ? [['', 0, 1]] : [['울트라 얼리버드', 0, .15], ['슈퍼 얼리버드', 3, .3], ['얼리버드', 6, .55]];
      L.forEach(o => (L.length > 2 ? st.slice(0, 2) : st).forEach(([b, m, s]) => put(b, `${o.t ? o.t + ' ' : ''}단품`, 1, max - m, s / L.length, o))); if (max > 15) put('', '함께 받는 2개 구성', 2, max, .1);
    } else if (pat === 'choice') {
      const L = opts.length ? opts : ['A안', 'B안', 'C안'].map(t => ({ t })); L.forEach(o => put('얼리버드', o.t, 1, max - 5, .8 / L.length, o)); put('', nm(0, L.length > 2 || cat === 'kids' ? 3 : 2), cat === 'kids' ? 3 : 2, max, .2);
    } else {
      const N = pat === 'bundle' ? [8, 4, 2, 1] : [4, 3, 2, 1], base = pat === 'bundle' ? [0, 5, 10, 15] : [0, 5, 10, 18], names = R.names.length ? R.names : ['1개 구성', '2개 구성', '3개 구성', '4개 구성'];
      put('', names[3] && N[0] > 3 ? names[3] : '선물까지 한 번에', N[0], max - base[0], .1); put('', names[2] || `${N[1]}개 구성`, N[1], max - base[1], .15); put('슈퍼 얼리버드', names[1] || '2개 구성', 2, max - base[2] + 2, .15); put('얼리버드', names[1] || '2개 구성', 2, max - base[2], .2); put('슈퍼 얼리버드', pat === 'bundle' && names[0] ? names[0] : '단품', 1, max - base[3] + 3, .15); put('얼리버드', pat === 'bundle' && names[0] ? names[0] : '단품', 1, max - base[3], .25);
    }
    // 다 팔려도 준비한 제품 수를 넘지 않게
    const need = out.reduce((a, r) => a + r.n * r.qty, 0); if (need > Q) out.forEach(r => { const q = r.qty * Q / need; r.qty = Math.max(1, q >= 10 ? Math.floor(q / 5) * 5 : Math.floor(q)); });
    return { list: out, lowered, pat };
  }
  function check(list, i, cat) {
    const C = CATS[cat] || CATS.etc, L = list.map(r => calc(r, i)), out = [], add = (level, what, fix) => out.push({ level, what, fix }); if (!L.length) return out; const pr = L.map(r => r.price), hi = Math.max(...pr);
    L.filter(r => num(i.cost) && r.left <= 0).forEach(r => add('high', `"${r.name}"은 팔수록 손해예요 (${won(r.left)})`, '가격을 올리거나 할인율을 낮추세요'));
    L.filter(r => r.price > r.list).forEach(r => add('high', `"${r.name}" 가격이 정가 합계보다 비싸요`, '가격이나 개수를 확인하세요'));
    if (!num(i.cost)) add('mid', '원가가 없어서 남는 돈을 계산하지 못했어요', '포장까지 포함한 1개 원가를 적으세요'); if (!num(i.fee)) add('mid', '수수료가 0%로 계산됐어요', '와디즈 요금제와 결제 수수료를 확인해서 합친 비율을 적으세요');
    if (L.length < 4 && num(i.price) < 1000000) add('mid', `리워드가 ${L.length}개예요`, '와디즈 자료에서는 1천만원 이상 모은 프로젝트가 평균 6~8개였어요'); if (L.length > 12 && cat !== 'kids') add('low', `리워드가 ${L.length}개라 고르기 어려워요`, '6~8개로 줄이세요');
    if (hi < 150000) add('low', `가장 비싼 리워드가 ${won(hi)}이에요`, '와디즈는 15만원 이상 구성을 하나는 두라고 안내해요. 묶음이나 선물 구성을 넣어보세요');
    const by = [...L].sort((a, b) => a.n - b.n); for (let k = 1; k < by.length; k++) if (by[k].n > by[k - 1].n && by[k].disc < Math.min(...by.filter(x => x.n < by[k].n).map(x => x.disc))) { add('mid', `"${by[k].name}"이 더 많이 사는데 할인율은 더 낮아요`, '큰 구성의 할인율을 작은 구성보다 높이세요'); break; }
    if (L.some(r => r.disc >= 60)) add('mid', '할인율이 60%를 넘어요', '정가를 의심받기 쉬워요. 실제로 팔았거나 팔 가격만 정가로 쓰세요'); return out;
  }
  const total = (list, i) => list.map(r => calc(r, i)).reduce((a, r) => ({ sales: a.sales + r.price * r.qty, left: a.left + r.left * r.qty, qty: a.qty + r.n * r.qty }), { sales: 0, left: 0, qty: 0 });
  // 기획·디자인에 들어가는 모양:  이름 :: 정가 | 펀딩가 | 할인율 | 구성 | 수량
  const items = (list, i) => list.map(r => calc(r, i)).map(r => ({ t: (r.badge ? `[${r.badge}] ` : '') + r.name, d: [won(r.list), won(r.price), r.disc + '%', r.n + '개', '선착순 ' + r.qty + '개'].join(' | ') }));
  const text = (list, i) => items(list, i).map(x => `${x.t}: ${x.d.replace(/ \| /g, ' / ')}`).join('\n');
  // "정가 | 펀딩가 | …" 를 읽음. 한 칸이면 그대로 값으로
  function price(d) { const p = String(d || '').split('|').map(s => s.trim()); return p.length < 2 ? { price: p[0], list: '', disc: '', conf: '', qty: '' } : { list: p[0] || '', price: p[1] || '', disc: p[2] || '', conf: p[3] || '', qty: p[4] || '' }; }
  const say = d => { const p = price(d); return [p.list && p.price ? `정가 ${p.list} → ${p.price}` : p.price || p.list, p.disc && `${p.disc} 할인`, p.conf, p.qty].filter(Boolean).join(', '); };
  return { CATS, PATS, TEXT, guess, flow, brief, design, calc, check, total, items, text, price, say, won, num };
});
