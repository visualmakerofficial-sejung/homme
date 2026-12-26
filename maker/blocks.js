/* ============================================================
   blocks.js — 단락 템플릿 창고 (서버 테스트·화면 공용)
   · 단락마다 예시 문장이 들어 있어서, 넣은 뒤 내 제품 말로 고치기만 하면 됨
   · 예시 문장은 전부 새로 쓴 것. 숫자는 00, 후기는 빈칸으로 두어 가짜 근거가 나가지 않게 함
   · 제품이 어떻다는 말(가볍다·튼튼하다·편하다)은 예시로도 쓰지 않고 [확인 필요: …] 로 비움. 1단계에 적은 특징·크기·스펙이 있으면 그 말이 들어감
   · 고치지 않은 예시는 s.sm 에 원문이 남아서 검수가 "꼭 고치기"로 잡음 (Story.left)
   · {p} 제품 종류, {p은} {p이} {p을} {p으로} 는 받침에 맞춰 바뀜
   ============================================================ */
(function (root, make) { const node = typeof module === 'object' && module.exports, m = make(node ? require('./story.js') : root.Story, node ? require('./market.js') : root.Market); if (node) module.exports = m; else root.Blocks = m; })(typeof self !== 'undefined' ? self : this, (Story, Market) => {
  const GROUPS = { open: '시작하기', pain: '불편 꺼내기', show: '보여주기', point: '장점 파기', trust: '믿게 하기', comp: '비교하기', pick: '고르게 하기', calm: '안심시키기', rest: '쉬어가기', set: '묶음으로 넣기' };
  const L = [], I = a => (a || []).map(x => Array.isArray(x) ? { t: x[0], d: x[1] || '' } : { t: x, d: '' });
  // 한 단락: 종류, 배치, 작은 제목, 제목, 본문, 항목, 그림(photo|gif|none), 장면, 찍는 법, 그 밖
  const s = (type, layout, eyebrow, headline, body, items, vis, desc, how, x = {}) => ({ type, layout, eyebrow, headline, body: body || '', items: I(items), vis: vis || 'none', desc: desc || '', how: how || '', ...x });
  // at: 늘리기에서 들어갈 자리 · has: 이 종류가 이미 있으면 늘리기에서 뺌 · free: 고치지 않고 써도 거짓이 되지 않는 말
  const t = (k, g, ko, when, secs, x = {}) => L.push({ k, g, ko, when, secs: Array.isArray(secs) ? secs : [secs], ...x });

  /* ---------- 시작하기 ---------- */
  t('hero_ask', 'open', '물음으로 여는 첫 화면', '손님이 매일 겪는 일이 뚜렷할 때', s('hero', 'cover', '아침마다 같은 실랑이', '아직도 **그렇게** 쓰세요?', '{p}. [확인 필요: 이 제품이 바꿔 주는 것 하나]', [], 'photo', '제품을 쓰는 손과 제품이 함께 보이는 장면', '허리 높이에서 비스듬히, 창가 빛'));
  t('hero_one', 'open', '한 줄로 끝내는 첫 화면', '제품이 하는 일이 한마디로 설명될 때', s('hero', 'top', '설명은 짧게', '**[확인 필요: 제품이 하는 일 한마디]**', '{p}', [], 'photo', '제품만 또렷하게 놓인 정면 컷', '제품 높이에서 정면, 배경은 한 가지 색'));
  t('nums', 'open', '숫자 세 개로 소개', '크기·무게·시간처럼 확인된 숫자가 있을 때', s('proof', 'record', '먼저 숫자부터', '세 가지만 **기억하세요**', '', [['00g', '손에 들었을 때 무게'], ['00초', '준비에 걸리는 시간'], ['00시간', '한 번에 쓸 수 있는 시간']]), { at: 'hero', o: 1 });
  t('gifline', 'open', '첫 화면 아래 움직이는 장면', '핵심 동작이 3초면 보이는 제품', s('demo', 'top', '말보다 빠른 3초', '이게 **전부**예요', '', [], 'gif', '제품을 꺼내 쓰는 동작을 처음부터 끝까지 한 번에', '카메라는 고정, 손만 움직이게, 3초'), { at: 'hero', o: 2 });
  t('forwho', 'open', '이런 분께 권해요', '쓸 사람이 뚜렷할 때. 내 얘기라고 느끼게', s('choose', 'check', '하나라도 해당된다면', '이런 분께 **권해요**', '', ['비슷한 제품을 사 놓고 서랍에 넣어 둔 분', '아침 5분이 늘 모자란 분', '물건 하나를 사면 오래 쓰는 분', '선물할 때 실용적인 걸 고르는 분']), { at: 'sol', o: 8 });
  t('againback', 'open', '다시 돌아온 이유', '앙코르 펀딩. 달라진 점을 먼저', s('again', 'top', '기다려 주신 분들께', '받은 말씀을 **그대로 반영**했어요', '[확인 필요: 지난 펀딩에서 받은 의견과 실제로 고친 점]', [], 'photo', '이전 제품과 새 제품을 나란히 놓은 컷', '위에서 내려다보기, 두 제품 간격 한 뼘'));
  t('record', 'open', '이전 펀딩 기록', '기준일이 있는 실제 기록이 있을 때만', s('record', 'record', '0000년 00월 기준', '먼저 고른 분들이 **있어요**', '', [['0,000명', '함께한 서포터'], ['0.0점', '받은 평점']]));

  /* ---------- 불편 꺼내기 ---------- */
  t('pain_morning', 'pain', '불편한 순간 한 장면', '문제를 그림처럼 떠올리게 할 때', s('empathy', 'cover', '바쁜 아침', '하필 **지금** 말썽이죠', '나가야 하는데 손은 두 개뿐이고, 꺼내 놓은 건 제자리에 안 들어가요.', [], 'photo', '바쁜 상황에서 기존 물건 때문에 멈칫한 손', '어깨 뒤에서, 손에 초점', { link: '한두 번이 아니에요' }), { at: 'hero', o: 8 });
  t('pain_list', 'pain', '불편 목록 (체크)', '겪은 적 있는 항목이 여러 개일 때', s('empathy', 'check', '몇 개나 해당되세요?', '써 보면 꼭 **이래요**', '', ['X 며칠 쓰고 나면 손이 안 간다', 'X 씻기 귀찮아서 미루게 된다', 'X 자리만 차지한다', 'X 결국 예전 걸 다시 꺼낸다']), { at: 'pain', o: 1 });
  t('pain_chat', 'pain', '대화로 꺼내는 불편', '손님들이 자주 하는 말이 있을 때', s('empathy', 'chat', '어디서 들어 본 대화', '다들 **같은 말**을 해요', '*이해를 돕기 위해 꾸민 대화예요', [['친구', '너 그거 아직 써?'], ['나', '아니… 두 번 쓰고 넣어놨어'], ['친구', '나도. 꺼내기가 귀찮더라'], ['나', '좋은 건 맞는데 손이 안 가']]), { at: 'pain', o: 2, alt: ['pain_cost'] });
  t('pain_cost', 'pain', '그냥 두면 생기는 일', '불편을 참는 대가를 보여줄 때', s('empathy', 'stats', '귀찮아서 넘긴 사이', '작은 불편이 **쌓이면**', '', [['매일 00분', '같은 일을 다시 하느라 쓰는 시간'], ['일 년에 00번', '새로 사거나 버리는 횟수']]), { at: 'pain', alt: ['pain_chat', 'pain_list'] });
  t('pain_why', 'pain', '원인은 따로 있었어요', '손님이 엉뚱한 데서 이유를 찾고 있을 때', s('myth', 'myth', '내 탓인 줄 알았는데', '문제는 **습관이 아니에요**', '', [['내가 게을러서 안 쓰는 거야', '꺼내기 어렵게 만들어져 있었어요'], ['비싼 걸 사면 나아지겠지', '값보다 순서가 문제였어요']]), { at: 'pain', o: 4, alt: ['pain_list'] });
  t('making', 'pain', '만들게 된 계기', '메이커가 직접 겪은 불편이 있을 때', s('making', 'under', '시작은 이랬어요', '**만들게 된** 이야기', '[확인 필요: 만들게 된 실제 계기와 고친 부분]', [], 'photo', '작업대 위 시제품과 메모', '위에서 내려다보기, 손이 살짝 보이게'));

  /* ---------- 보여주기 ---------- */
  t('sol', 'show', '그래서 이렇게 바꿨어요', '불편 바로 다음, 답을 처음 꺼낼 때', s('solution', 'top', '그래서', '이렇게 **바꿨어요**', '[확인 필요: 무엇이 어떻게 달라졌는지, 확인할 수 있는 사실로]', [], 'photo', '제품을 바로 쓰는 깔끔한 장면', '눈높이, 배경 정리, 왼쪽에서 드는 빛'));
  t('full', 'show', '사진 한 장 크게', '글이 이어져서 숨이 찰 때. 말은 한 줄만', s('usecase', 'full', '', '있던 것처럼 **어울려요**', '', [], 'photo', '실제 공간에 놓인 제품 전체', '방 전체가 보이게 한 걸음 물러서서'), { at: 'point' });
  t('gif', 'show', '움직임으로 증명', '글로 쓰면 길고 보면 바로 아는 장점', s('demo', 'top', '직접 보세요', '**[확인 필요: 보여줄 동작]**', '', [], 'gif', '한 손만 써서 제품을 여닫는 모습', '손과 제품만, 정면, 3초'), { at: 'point', alt: ['gifline'] });
  t('zoom', 'show', '가까이 보기', '마감·재질이 자신 있을 때', s('detail', 'under', '가까이서 보면', '**여기**를 봐 주세요', '[확인 필요: 자신 있는 부분과 마감 방법]', [], 'photo', '모서리나 이음새를 바짝 찍은 컷', '10cm 거리, 옆에서 스치는 빛'), { at: 'point' });
  t('place3', 'show', '이럴 때 이렇게', '하루 중 쓰는 순간이 여러 번일 때', s('moment', 'moment', '하루에 몇 번이나', '생각보다 **자주** 찾게 돼요', '', [['나가기 직전에', '[확인 필요: 나가기 전에 달라지는 점]'], ['돌아와서 바로', '[확인 필요: 돌아와서 달라지는 점]']], 'photo', '현관이나 거실에서 쓰는 모습', '사람은 어깨 아래만'), { at: 'use', alt: ['set_place'] });
  t('use_cover', 'show', '사용 장면 크게', '내 생활에 놓인 모습을 상상하게', s('usecase', 'cover', '주말 오후', '꺼내 놓고 **그냥 쓰세요**', '[확인 필요: 꺼내 두고 써도 되는 이유]', [], 'photo', '쉬는 날 집에서 쓰는 장면', '낮은 높이, 창을 옆에 두고'), { at: 'use', alt: ['set_place'] });
  t('howto', 'show', '쓰는 법 3단계', '처음 쓰는 사람이 겁먹을 만할 때', s('howto', 'steps', '쓰는 순서', '**이 순서대로** 쓰세요', '', [['첫 번째', '[확인 필요: 첫 번째 동작]'], ['두 번째', '[확인 필요: 두 번째 동작]'], ['세 번째', '[확인 필요: 세 번째 동작]']]), { at: 'use', has: 'howto', alt: ['set_steps'] });
  t('tip', 'show', '더 잘 쓰는 팁', '알면 더 좋은 사용법이 있을 때', s('care', 'cards', '알아두면 좋은 것', '써 본 사람만 아는 **팁**', '', [['첫 번째 팁', '[확인 필요: 첫 번째 사용 팁]'], ['두 번째 팁', '[확인 필요: 두 번째 사용 팁]']]), { at: 'use' });

  /* ---------- 장점 파기 ---------- */
  t('points', 'point', '장점 세 가지 요약', '자세한 설명 전에 한눈에', s('points', 'cards', '딱 세 가지', '**이것만** 보고 결정하세요', '', [['[확인 필요: 첫 번째 장점]', '[확인 필요: 첫 번째 장점의 근거]'], ['[확인 필요: 두 번째 장점]', '[확인 필요: 두 번째 장점의 근거]'], ['[확인 필요: 세 번째 장점]', '[확인 필요: 세 번째 장점의 근거]']]));
  t('pt_time', 'point', '장점: 시간이 줄어요', '빨라지는 제품', s('point', 'top', '시간', '**[확인 필요: 줄어드는 시간]**', '[확인 필요: 어느 단계가 줄었는지와 잰 조건]', [], 'photo', '제품을 쓰고 난 뒤 여유 있는 장면', '정면, 시계나 창이 살짝 보이게'));
  t('pt_hand', 'point', '장점: 손이 편해요', '들고 쓰는 제품', s('point', 'under', '손에 쥐었을 때', '**[확인 필요: 손이 편한 이유]**', '[확인 필요: 무게와 쥐는 부분의 구조]', [], 'photo', '제품을 쥔 손', '손 높이, 손가락 위치가 보이게'));
  t('pt_clean', 'point', '장점: 닦기 쉬워요', '관리가 걱정인 제품', s('point', 'split', '쓰고 나서가 진짜', '**[확인 필요: 닦기 쉬운 이유]**', '[확인 필요: 분리되는 부분과 닦는 방법]', [], 'photo', '천으로 제품을 닦는 손', '옆에서, 닦인 부분에 빛이 비치게'));
  t('pt_store', 'point', '장점: 자리를 안 먹어요', '작거나 접히는 제품', s('point', 'cover', '두는 자리', '**[확인 필요: 들어가는 자리]**', '[확인 필요: 보관할 때의 실제 크기]', [], 'photo', '선반이나 서랍에 들어간 제품', '선반 정면, 옆에 크기를 알 수 있는 물건'));
  t('twist', 'point', '그런데 하나 더', '장점 때문에 생기는 걱정을 먼저 꺼낼 때', s('twist', 'statement', '여기까지 읽으면', '**[확인 필요: 손님이 할 걱정 하나]**', '[확인 필요: 그 걱정에 대한 실제 답]', [], 'none', '', '', { link: '이렇게 답할게요' }), { at: 'point' });
  t('inside', 'point', '속을 열어 보면', '안쪽 구조가 장점일 때', s('detail', 'grid', '겉은 단순하지만', '안에서 **이만큼** 일해요', '', [['겉면', '[확인 필요: 겉면의 소재와 역할]'], ['가운데', '[확인 필요: 가운데의 소재와 역할]'], ['안쪽', '[확인 필요: 안쪽의 소재와 역할]']]), { at: 'point' });
  t('material', 'point', '소재를 고른 이유', '소재가 값의 이유일 때', s('detail', 'top', '소재', '**이 소재**로 정했어요', '[확인 필요: 소재 이름과 고른 이유]', [], 'photo', '소재 조각 여러 개와 제품을 함께 놓은 컷', '위에서 내려다보기, 조각을 부채꼴로'), { at: 'point' });

  /* ---------- 믿게 하기 ---------- */
  t('bars', 'trust', '시험 결과 막대', '같은 단위 숫자가 둘 이상 있을 때', s('proof', 'bars', '같은 조건에서 재 봤어요', '차이는 **막대로** 보세요', '*시험한 곳과 조건을 여기에 적어요', [['00분', '기존 방식'], ['00분', '이 제품']]), { at: 'proof' });
  t('cert', 'trust', '받은 인증·시험', '실제 서류가 있을 때만', s('proof', 'cards', '서류로 확인하세요', '말 대신 **번호**를 적어 둘게요', '', [['인증 이름', '인증 번호와 받은 날짜'], ['시험 이름', '시험한 곳, 결과, 조건']]), { at: 'proof', has: 'proof', alt: ['proof'] });
  t('fail', 'trust', '실패한 시제품', '만드는 과정이 길었을 때', s('making', 'steps', '한 번에 되지 않았어요', '**버린 것들**이 말해 줘요', '', [['첫 번째', '[확인 필요: 첫 시제품을 접은 이유]'], ['두 번째', '[확인 필요: 두 번째 시제품을 접은 이유]'], ['세 번째', '[확인 필요: 지금 모양이 된 이유]']], 'photo', '시제품들을 순서대로 늘어놓은 컷', '위에서, 왼쪽부터 오래된 순서'), { at: 'proof' });
  t('test', 'trust', '일부러 괴롭혀 봤어요', '튼튼함·방수처럼 실험이 되는 장점', s('demo', 'top', '직접 시험한 장면', '**그래도** 멀쩡할까요?', '[확인 필요: 시험 방법, 조건, 결과]', [], 'gif', '물을 붓거나 떨어뜨리는 실험을 끊지 않고', '카메라 고정, 배경에 자나 시계'), { at: 'proof', alt: ['set_hard'] });
  t('review', 'trust', '받은 후기', '실제 후기를 그대로 옮길 때', s('review', 'quotes', '먼저 써 본 분들', '적어 주신 **그대로** 옮겼어요', '', [['이름 일부 · 쓴 기간', '여기에 받은 후기를 고치지 말고 붙여넣으세요'], ['이름 일부 · 쓴 기간', '여기에 두 번째 후기를 붙여넣으세요']]), { at: 'proof', has: 'review' });
  t('maker', 'trust', '만드는 사람', '얼굴과 이력을 보여줄 때', s('maker', 'top', '제가 만들었어요', '문의하시면 **제가** 답해요', '[확인 필요: 메이커가 해 온 일과 기간]', [], 'photo', '작업하는 메이커 실제 사진', '눈높이, 작업 공간이 보이게'));
  t('honest', 'trust', '솔직히 이건 안 돼요', '한계를 먼저 말해 믿음을 얻을 때', s('guide', 'check', '사기 전에 읽어 주세요', '**안 되는 것**도 적어 둘게요', '', ['[확인 필요: 잘 맞는 용도]', '[확인 필요: 쓰기 좋은 장소]', 'X [확인 필요: 쓰면 안 되는 곳]', 'X [확인 필요: 맞지 않는 용도]']), { at: 'reward', o: 7 });

  /* ---------- 비교하기 ---------- */
  t('compare', 'comp', '기존 방식과 비교표', '바뀐 점이 여러 개일 때', s('compare', 'compare', '나란히 놓으면', '**어디가** 다른지 보여요', '', [['준비', '[확인 필요: 기존 방식] | [확인 필요: 이 제품]'], ['쓰는 방법', '[확인 필요: 기존 방식] | [확인 필요: 이 제품]'], ['정리', '[확인 필요: 기존 방식] | [확인 필요: 이 제품]']]), { at: 'proof', has: 'compare' });
  t('pair', 'comp', '사진 두 장 나란히', '전과 후, 기존과 이 제품을 눈으로', s('usecase', 'pair', '같은 자리, 같은 물건', '바꾼 건 **하나**예요', '', [['전에는', '[확인 필요: 바꾸기 전 모습]'], ['지금은', '[확인 필요: 바꾼 뒤 모습]']], 'photo', '같은 장소에서 바꾸기 전과 후', '카메라를 고정하고 두 장, 빛도 같게'), { at: 'sol', o: 6 });
  t('size', 'comp', '크기 가늠하기', '실제 크기가 궁금한 제품', s('detail', 'under', '사진만 보면 모르죠', '**이만해요**', '[확인 필요: 실제 크기]', [], 'photo', '휴대폰이나 손 옆에 놓인 제품', '정면, 두 물건의 바닥 선을 맞춰서'), { at: 'point', o: 6 });
  t('versus', 'comp', '한쪽을 크게 비교', '이긴 점이 분명할 때', s('compare', 'versus', '고를 때 보는 것', '**이 차이**면 충분해요', '', [['무게', '[확인 필요: 기존 제품] | [확인 필요: 이 제품]'], ['꺼내기', '[확인 필요: 기존 제품] | [확인 필요: 이 제품]']]), { has: 'compare' });

  /* ---------- 고르게 하기 ---------- */
  t('guide', 'pick', '고를 때 볼 것', '살 때의 기준을 먼저 알려줄 때', s('guide', 'cards', '어디서 사시든', '**세 가지는** 확인하세요', '', [['손이 닿는 부분', '마감이 거칠지 않은지'], ['씻는 법', '분리가 필요한지, 통째로 되는지'], ['고장 났을 때', '연락할 곳이 적혀 있는지']]), { at: 'point', has: 'guide' });
  t('colors', 'pick', '색상·종류 소개', '고를 게 여러 개일 때', s('lineup', 'grid', '놓을 자리를 떠올려 보세요', '어떤 **색**이 어울릴까요', '', [['첫 번째 색', '[확인 필요: 첫 번째 색 이름과 어울리는 곳]'], ['두 번째 색', '[확인 필요: 두 번째 색 이름과 어울리는 곳]']]), { has: 'lineup', at: 'breward', o: 2 });
  t('choose', 'pick', '상황별 추천', '구성이 여러 개라 헷갈릴 때', s('choose', 'cards', '고민되시면', '**이렇게** 고르세요', '', [['처음 써 보는 분', '[확인 필요: 처음 쓰는 분께 권할 구성]'], ['가족이 같이 쓰는 집', '[확인 필요: 가족에게 권할 구성]'], ['선물하실 분', '[확인 필요: 선물용으로 권할 구성]']]), { at: 'reward', has: 'choose' });
  t('package', 'pick', '상자 안에 든 것', '받는 물건이 여러 개일 때', s('package', 'top', '상자를 열면', '**이만큼** 들어 있어요', '[확인 필요: 상자에 실제로 든 것]', [], 'photo', '구성품을 모두 꺼내 줄 맞춰 놓은 컷', '바로 위에서, 간격을 똑같이'), { at: 'reward', has: 'package' });
  t('reward', 'pick', '리워드 가격 카드', '1단계에서 리워드를 짜면 숫자가 자동으로 들어가요', s('reward', 'price', '펀딩에서만', '**리워드** 구성', '', [['[얼리버드] 1개', '정가 00,000원 → 00,000원 (00%) 선착순 000개']]), {});
  t('event', 'pick', '초반 혜택', '실제로 드릴 혜택이 정해졌을 때', s('event', 'cards', '먼저 오신 분께', '고마운 마음을 **더 담았어요**', '', [['오픈 알림 신청', '드릴 혜택을 적어요'], ['첫날 펀딩', '드릴 혜택과 수량을 적어요'], ['사진 후기', '드릴 혜택과 기간을 적어요']]), { at: 'reward', has: 'event' });

  /* ---------- 안심시키기 ---------- */
  t('faq', 'calm', '자주 묻는 질문', '문의가 반복되는 내용', s('faq', 'faq', '많이 물어보셨어요', '사기 전 **마지막 확인**', '', [['매일 써도 괜찮나요?', '[확인 필요: 사용 횟수에 대한 실제 답]'], ['고장 나면 어떻게 하나요?', '[확인 필요: 고장 났을 때 실제 처리 방법]'], ['선물 포장이 되나요?', '[확인 필요: 선물 포장이 되는지]']]), { has: 'faq' });
  t('care', 'calm', '오래 쓰는 관리법', '관리가 어려워 보이는 제품', s('care', 'steps', '오래 쓰려면', '**이것만** 지켜 주세요', '', [['쓰고 나서', '[확인 필요: 쓰고 나서 닦는 방법]'], ['한 달에 한 번', '[확인 필요: 한 달에 한 번 할 일]'], ['오래 안 쓸 때', '[확인 필요: 오래 안 쓸 때 보관 방법]']]), { at: 'reward', has: 'care' });
  t('spec', 'calm', '제품 정보표', '크기·소재·원산지를 적는 자리', s('spec', 'table', '', '제품 **정보**', '', [['크기', '[확인 필요: 크기]'], ['무게', '[확인 필요: 무게]'], ['스펙·소재', '[확인 필요: 소재]'], ['제조국', '[확인 필요: 제조국과 제조사]']]), { has: 'spec' });
  t('ship', 'calm', '발송 일정', '언제 받는지', s('ship', 'steps', '', '언제 **받을 수** 있나요', '', [['펀딩 마감', '00월 00일'], ['생산과 검수', '00월 00일까지'], ['순서대로 발송', '00월 00일부터, 택배사 이름']]), { has: 'ship' });
  t('why', 'calm', '펀딩하는 이유', '펀딩금을 어디에 쓰는지', s('why', 'top', '', '왜 **와디즈**인가요', '[확인 필요: 와디즈에서 하는 이유와 펀딩금 사용 계획]', []), { has: 'why' });
  t('notice', 'calm', '배송·교환 안내', '쇼핑몰에 꼭 필요한 안내', s('notice', 'notice', '', '배송·교환 안내', '', [['배송', '주문 후 발송까지 걸리는 날'], ['교환·반품', '받은 뒤 며칠 안, 비용 부담'], ['문의', '연락할 곳과 시간']]), { has: 'notice' });
  t('worry', 'calm', '걱정 하나씩 풀기', '살까 말까 망설이는 이유가 뚜렷할 때', s('twist', 'cards', '이런 걱정 하셨죠', '**하나씩** 답할게요', '', [['"금방 질리지 않을까요?"', '[확인 필요: 첫 번째 걱정에 대한 실제 답]'], ['"설치가 어렵지 않을까요?"', '[확인 필요: 설치 방법에 대한 실제 답]']]), { at: 'reward', alt: ['twist'] });

  /* ---------- 쉬어가기 ---------- */
  t('turn1', 'rest', '크게 한마디 (전환)', '불편에서 답으로 넘어가는 자리', s('twist', 'turn', '', '그래서 **바꿨습니다**', '', []), { at: 'pain', free: 1, o: 9 });
  t('turn2', 'rest', '움직이는 한마디', '글자가 한 자씩 나타나는 전환', s('twist', 'statement', '', '여기서 끝이 **아니에요**', '', [], 'none', '', '', { fx: { k: 'typing' } }), { at: 'proof', free: 1, o: 1 });
  t('band1', 'rest', '색 띠 한 줄: 보여드릴게요', '다음 내용을 예고하는 짧은 띠', s('twist', 'band', '', '말보다 **보여드릴게요**', '', [], 'none', '', '', { tone: 'accent' }), { at: 'sol', free: 1, o: 1 });
  t('band2', 'rest', '색 띠 한 줄: 이제 고르세요', '리워드 바로 앞', s('twist', 'band', '', '이제 **고르기만** 하세요', '', [], 'none', '', '', { tone: 'accent' }), { at: 'breward', free: 1, o: 9 });
  t('cta', 'rest', '마지막 한마디', '페이지를 닫기 전 처음 이야기로 돌아올 때', s('cta', 'statement', '처음 그 장면으로 돌아가면', '내일 아침은 **다를 거예요**', '', []), {});

  /* ---------- 묶음 ---------- */
  t('set_pain', 'set', '불편 세 번 → 전환', '같은 불편을 장면만 바꿔 세 번 쌓고 뒤집기', [
    s('empathy', 'under', '하나', '꺼낼 때 **한 번**', '다른 걸 다 치워야 손이 닿아요.', [], 'photo', '물건 사이에서 제품을 꺼내려 애쓰는 손', '선반 정면'), s('empathy', 'under', '둘', '쓸 때 **또 한 번**', '맞추고 끼우다 보면 이미 지쳐요.', [], 'photo', '기존 제품을 조립하는 손', '위에서 내려다보기'), s('empathy', 'under', '셋', '치울 때 **또**', '씻고 말리는 건 늘 다음 날로 밀려요.', [], 'photo', '싱크대에 쌓인 부품', '싱크대 높이에서'), s('twist', 'turn', '', '왜 **아무도** 안 고쳤을까요', '', [])], { at: 'pain' });
  t('set_steps', 'set', '동작 3컷', '쓰는 순서를 한 단계씩 큰 사진으로', [
    s('howto', 'under', 'STEP 1', '**꺼내고**', '', [], 'photo', '제품을 꺼내는 손', '정면, 세 컷 모두 같은 위치'), s('howto', 'under', 'STEP 2', '**맞추고**', '', [], 'photo', '제자리에 맞추는 손', '정면, 세 컷 모두 같은 위치'), s('howto', 'under', 'STEP 3', '**끝**', '', [], 'gif', '마지막 동작이 끝나는 순간', '정면, 3초')], { at: 'use', alt: ['howto'] });
  t('set_hard', 'set', '난이도 올리는 실험', '쉬운 것부터 어려운 것까지 차례로', [
    s('demo', 'top', '1단계', '이 정도는 **가볍게**', '', [], 'gif', '가장 쉬운 조건의 실험', '카메라 고정'), s('demo', 'top', '2단계', '조금 **심하게**', '', [], 'gif', '한 단계 센 조건의 실험', '1단계와 같은 자리'), s('demo', 'top', '3단계', '**여기까지** 해 봤어요', '*실험 조건을 여기에 적어요', [], 'gif', '가장 센 조건의 실험', '1단계와 같은 자리')], { at: 'proof', alt: ['test'] });
  t('set_place', 'set', '장소별 장면 3컷', '집, 일터, 밖에서 모두 쓰는 제품', [
    s('usecase', 'full', '', '집에서', '', [], 'photo', '거실이나 주방에 놓인 제품', '한 걸음 물러서서'), s('usecase', 'full', '', '일하는 곳에서', '', [], 'photo', '책상 위에 놓인 제품', '책상 높이'), s('usecase', 'full', '', '밖에서도', '', [], 'photo', '야외에서 쓰는 제품', '해가 낮을 때, 역광 피해서')], { at: 'use' });
  t('set_more', 'set', '같이 파는 제품 소개', '리워드에 다른 제품이 하나 더 있을 때', [
    s('twist', 'band', '', '**하나 더** 있어요', '', [], 'none', '', '', { tone: 'accent' }), s('solution', 'top', '같이 쓰면 좋은', '**두 번째 제품** 이름', '이 제품과 함께 쓰면 무엇이 달라지는지 적어요.', [], 'photo', '두 제품을 함께 놓은 컷', '정면, 본품을 앞에'), s('detail', 'check', '이럴 때 고르세요', '두 번째 제품이 **필요한 분**', '', ['본품만으로 모자란 상황을 적어요', '선물용으로 묶고 싶은 분'])], {});

  /* ---------- 만들기 ---------- */
  const word = b => { const w = String((b && (b.type || b.name)) || '').replace(/\([^)]*\)/g, '').trim(); return !w ? '이 제품' : w.length > 12 ? w.split(/\s+/).pop() : w; };
  const JO = { 은: ['은', '는'], 이: ['이', '가'], 을: ['을', '를'], 으로: ['으로', '로'] };
  const put = (x, w) => String(x || '').replace(/\{p(은|이|을|으로)?\}/g, (m, j) => { if (!j) return w; const c = w.charCodeAt(w.length - 1) - 0xAC00, b = c >= 0 && c < 11172 ? c % 28 : 0; return w + JO[j][b && !(j === '으로' && b === 8) ? 0 : 1]; });
  // 기능 하나마다 여섯 단락 (소개 띠 → 좋은 점 → 쓰는 순서 → 찾는 순간 → 쓰기 전 확인 → 움직임). f: 1단계에 적은 특징
  const ORD = ['첫', '두', '세', '네', '다섯', '여섯'], Q = t => `[확인 필요: ${t}]`;
  function dive(i, x, f0) {
    const f = f0 || `${ORD[i]} 번째 장점`, at = { at: 'dive', o: i * 10 + 'abifcdegh'.indexOf(x) }, mk = (ko, sec, y = {}) => ({ k: `dv${i}_${x}`, g: 'point', ko: `${f}: ${ko}`, when: '기능 하나를 끝까지 보여줄 때', secs: [sec], ...at, ...y });
    return x === 'a' ? mk('소개 띠', s('twist', 'band', '', `${ORD[i]} 번째 이야기, **${f0 || Q(f)}**`, '', [], 'none', '', '', { tone: 'accent' }), f0 ? { free: 1 } : {})
      : x === 'b' ? mk('좋은 점', s('point', 'top', f, `**${Q(f + '의 가장 좋은 점')}**`, Q(f + '을 확인할 수 있는 사실'), [], 'photo', `${f}이 한눈에 보이는 장면`, '그 부분만 화면 가득, 옆에서 스치는 빛'))
      : x === 'c' ? mk('쓰는 순서', s('howto', 'steps', f, `${f}, **이 순서로**`, '', [['처음', Q(f + ' 첫 동작')], ['그다음', Q(f + ' 다음 동작')], ['마지막', Q(f + ' 끝난 모습')]], 'photo', `${f}을 쓰는 손`, '위에서 비스듬히, 손과 제품만'))
      : x === 'd' ? mk('찾는 순간', s('moment', 'cards', f, `**이럴 때** 찾는 ${f}`, '', [['집에서', Q(f + '을 집에서 쓰는 때')], ['일할 때', Q(f + '을 일할 때 쓰는 때')], ['밖에서', Q(f + '을 밖에서 쓰는지')]], 'photo', `${f}을 쓰는 생활 장면`, '한 걸음 물러서서, 실제 장소의 빛'))
      : x === 'e' ? mk('쓰기 전 확인', s('guide', 'check', f, `${f}, 쓰기 전에 **볼 것**`, '', [Q(f + '이 되는 조건'), 'X ' + Q(f + '이 안 되는 조건'), 'X ' + Q(f + '을 쓸 때 조심할 것')]))
      : x === 'g' ? mk('바꾸기 전과 후', s('compare', 'compare', f, `${f}, **무엇이** 달라지나요`, '', [['전에는', `${Q('기존 방식')} | ${Q('이 제품')}`], ['걸리는 일', `${Q('기존에 하던 일')} | ${Q('줄어든 일')}`], ['끝난 뒤', `${Q('기존 상태')} | ${Q('달라진 상태')}`]]))
      : x === 'h' ? mk('자주 묻는 것', s('twist', 'faq', f, `${f}, **이게 궁금해요**`, '', [['매일 써도 괜찮나요?', Q(f + '을 매일 쓸 때의 실제 답')], ['고장 나면 어떻게 하나요?', Q(f + ' 고장 때 처리 방법')], ['다른 제품과 무엇이 다른가요?', Q(f + '의 확인된 차이')]]))
      : x === 'i' ? mk('가까이 보기', s('detail', 'under', f, `**가까이서** 본 ${f}`, Q(f + '에서 눈여겨볼 부분과 마감'), [], 'photo', `${f} 부분을 바짝 찍은 컷`, '10cm 거리, 옆에서 스치는 빛'))
      : mk('움직임', s('usecase', 'top', f, `**움직임**으로 보는 ${f}`, '', [], 'gif', `${f}이 움직이는 3초`, '카메라 고정, 손만 움직이게'));
  }
  const dives = b => { const F = Market.feats(b).slice(0, 6); while (F.length < 5) F.push(''); return F.flatMap((f, i) => [...'abifcdegh'].map(x => dive(i, x, f))); };
  const get = (k, b) => { const m = /^dv([0-5])_([a-i])$/.exec(k); return m ? dive(+m[1], m[2], b ? Market.feats(b)[+m[1]] : '') : L.find(x => x.k === k); };
  const texts = o => [o.headline, o.body, ...o.items.map(i => i.d || i.t)].filter(Boolean);
  // 일반 쇼핑몰에는 와디즈 전용 종류가 없어서 가까운 종류로
  const SHOP = { demo: 'usecase', twist: 'solution', myth: 'compare', guide: 'points', choose: 'points', care: 'howto', lineup: 'detail', moment: 'usecase', event: 'points', making: 'solution', record: 'proof', again: 'solution', maker: 'detail', why: 'solution', ship: 'notice', reward: 'spec' };
  // 1단계에 적은 사실이 있으면 그 말로. 예시가 아니라서 예시 표시(sm)에 넣지 않음
  const V = (b, k) => String((b && b[k]) || '').trim(), HOLD = /^\*{0,2}\[확인 필요/;
  function facts(x, T, b, n) {
    const F = Market.feats(b), k = T.k;
    if (k === 'hero_ask') return F[0] ? { body: `{p}. ${F[0]}` } : 0; if (k === 'hero_one') return F[0] ? { headline: `**${F[0]}**` } : 0; if (k === 'points') return { items: x.items.map((i, j) => ({ t: F[j] || i.t, d: i.d })) };
    if (k === 'size' && V(b, 'size')) return { body: V(b, 'size') }; if (k === 'making' && V(b, 'making')) return { body: V(b, 'making') }; if (k === 'spec') return { items: x.items.map(i => i.t === '크기' && V(b, 'size') ? { t: i.t, d: V(b, 'size').replace(/\n/g, ', ') } : i.t === '스펙·소재' && V(b, 'spec') ? { t: i.t, d: V(b, 'spec').replace(/\n/g, ', ') } : i) };
    // 처음부터 시작할 때의 장점 단락: 적은 특징을 하나씩. 없으면 몇 번째 장점인지만
    if (x.type === 'point' && n !== undefined) return { eyebrow: `장점 ${n + 1}`, headline: `**${F[n] || `[확인 필요: ${n + 1}번째 장점]`}**`, body: F[n] ? '[확인 필요: 이 장점을 확인할 수 있는 사실]' : `[확인 필요: ${n + 1}번째 장점의 근거]` }; return 0;
  }
  function one(x0, T, b, n) { const x = { ...x0, ...(facts(x0, T, b, n) || {}) };
    const w = word(b), o = Story.section({ type: b && b.shop && SHOP[x.type] || x.type, eyebrow: put(x.eyebrow, w), headline: put(x.headline, w), body: put(x.body, w), items: x.items.map(i => ({ t: put(i.t, w), d: put(i.d, w) })), link: x.link || '', visual: { kind: x.vis === 'none' ? 'none' : 'gen', desc: x.desc, how: x.how } });
    o.layout = x.layout; o.lu = true; if (x.vis !== 'none') o.visual.kind = x.vis; if (x.tone) o.tone = x.tone; if (x.fx) { o.fx = { ...x.fx }; o.fu = true; } o.tpl = T.k; if (!T.free) { const mine = new Set([x.headline !== x0.headline && !HOLD.test(x.headline) && o.headline, x.body !== x0.body && !HOLD.test(x.body) && o.body, ...x.items.flatMap((i, j) => i.d !== x0.items[j].d && !HOLD.test(i.d) ? [o.items[j] && (o.items[j].d || o.items[j].t)] : [])].filter(Boolean)); o.sm = texts(o).filter(q => !mine.has(q)); } return o;
  }
  const make = (k, b) => { const T = get(k, b); return T ? T.secs.map(x => one(x, T, b)) : []; };
  // 빈 틀의 칸마다 같은 종류의 예시를 하나씩 (같은 예시는 두 번 안 씀)
  function dress(secs, b) {
    let pt = 0; const pool = {}; L.filter(T => T.g !== 'set').concat(L.filter(T => T.g === 'set')).forEach(T => T.secs.forEach(x => (pool[x.type] = pool[x.type] || []).push([x, T])));
    return secs.map(q => { const P = pool[q.type]; if (!P || !P.length || q.mk) return q; const [x, T] = P.shift(), n = one(x, T, b, q.type === 'point' ? pt++ : undefined); return { ...n, goal: q.goal, id: q.id }; });
  }
  /* ---------- 늘리기 ----------  어떤 단락을 어느 자리에 권할지. 앞에 있을수록 먼저 */
  const ORDER = ['pair', 'gifline', 'turn1', 'pain_list', 'full', 'forwho', 'band1', 'zoom', 'set_hard', 'compare', 'set_place', 'size', 'choose', 'band2', 'set_steps', 'gif', 'test', 'howto', 'worry', 'pain_chat', 'material', 'twist', 'bars', 'set_steps', 'fail', 'honest', 'colors', 'package', 'turn2', 'pain_why', 'inside', 'use_cover', 'set_hard', 'guide', 'care', 'place3', 'cert', 'tip', 'pain_morning', 'nums', 'event', 'pain_cost'];
  // alt: 같은 이야기를 되풀이하는 단락. 둘 중 앞의 것만 권함
  const suggest = (secs, b, deep) => { const used = new Set(secs.map(q => q.tpl)), types = new Set(secs.map(q => q.type)), D = b ? dives(b) : []; return [...(deep ? D : []), ...ORDER.map(k => get(k)), ...(deep ? [] : D)].filter(T => { if (!T || used.has(T.k) || T.k === 'turn1' && secs.some(q => q.layout === 'turn') || T.has && types.has(T.has) || (T.alt || []).some(k => used.has(k))) return false; used.add(T.k); return true; }); };
  function slot(at, secs, n) {   // 돌려주는 값: 이 번호 뒤에 넣음 (-1 이면 맨 앞)
    const F = f => secs.findIndex(f), last = (ty, lim) => { let r = -1; secs.forEach((q, i) => { if (i < lim && ty.includes(q.type)) r = i; }); return r; }, end = (() => { const i = F(q => ['reward', 'rwset', 'choose', 'spec', 'why', 'ship', 'maker', 'faq', 'cta', 'notice', 'price', 'package', 'review'].includes(q.type)); return i < 0 ? secs.length : i; })(), hero = Math.max(0, F(q => q.type === 'hero')), sol = F(q => ['solution', 'points', 'point', 'demo', 'lineup', 'detail'].includes(q.type)), pain = sol > hero ? sol - 1 : hero;
    if (at === 'hero') return hero; if (at === 'pain') return pain; if (at === 'sol') return Math.min(end - 1, Math.max(sol, pain)); if (at === 'point') { const P = secs.map((q, i) => i < end && ['point', 'points', 'detail', 'solution'].includes(q.type) ? i : -1).filter(i => i >= 0); return P.length ? P[n % P.length] : pain; }
    if (at === 'dive') { const u = last(['point', 'points', 'solution'], end); return u >= 0 ? u : pain; }
    if (at === 'use') { const u = last(['usecase', 'howto', 'moment'], end); return u >= 0 ? u : end - 1; } if (at === 'proof') { const u = last(['proof', 'compare', 'demo', 'myth'], end); return u >= 0 ? u : end - 1; } if (at === 'breward') { const i = F(q => q.type === 'reward'); return i > 0 ? i - 1 : end - 1; }
    if (at === 'reward') { const u = last(['reward', 'choose', 'event', 'lineup', 'package'], secs.length); return u >= 0 ? u : end - 1; } return end - 1;
  }
  // 고른 단락들을 제자리에. 원래 단락의 순서는 그대로 둠
  function spread(secs, keys, b) { const by = {}, cnt = {}, add = []; keys.map(k => get(k, b)).filter(Boolean).forEach(T => { const a = T.at || 'end', i = slot(a, secs, cnt[a] = (cnt[a] || 0) + 1), n = make(T.k, b); add.push(...n); (by[i] = by[i] || []).push([T.o || 5, n]); }); const out = []; secs.forEach((q, i) => { out.push(q, ...(by[i] || []).sort((x, y) => x[0] - y[0]).flatMap(x => x[1])); }); return { list: out, add }; }
  return { dives, GROUPS, LIST: L, ORDER, get, make, dress, suggest, spread, word, put };
});
