/* ============================================================
   wadiz.js — 와디즈 카테고리별 구성 + 뷰티 세부 + 광고 표현 + 리워드 설계 (서버·화면 공용, AI 없이 계산)
   · 2026-12-25에 진행 중이던 프로젝트 45개와 와디즈 메이커센터 자료를 보고 정리한 "순서와 방법"
   · 문장·이미지는 가져오지 않음. basis 에 무엇을 보고 만든 규칙인지 적어 둠
   ============================================================ */
(function (root, make) { const node = typeof module === 'object' && module.exports, m = make(node ? require('./arcs.js') : root.Arcs); if (node) module.exports = m; else root.Wadiz = m; })(typeof self !== 'undefined' ? self : this, Arcs => {
  // band: 와디즈가 안내한 리워드 가격대(저가·주력·고가, 만원) · max: 처음 제안할 가장 큰 할인율
  const CATS = {
    home: { ko: '홈리빙·주방', re: /팬|냄비|주방|이불|침구|베개|매트리스|수납|컵|텀블러|식기|도마|칼|가위|샤워|수건|조명|청소|욕실|커튼|의자|가구|우산|양산|책상|테이블|선반|행거|옷걸이|빨래|세탁|세제|걸레|행주|쓰레기|도어|방석|러그|카펫|토퍼|담요|블랭킷|타월|칫솔|비누|디퓨저|캔들|화분|액자|벽\s*시계|탁상\s*시계|책장|프라이|그릇|접시|커트러리|수저|젓가락|머그|잔\b|보온병|물병|도시락|밀폐|주전자|드리퍼|그라인더|에어프라이|정리함|바구니|생활용품|반려|강아지|고양이|펫|차량|자동차/, basis: '팬·이불·가위칼·샤워필터·가습기 5개를 봤어요',
      flow: ['hero', 'empathy', 'demo', 'compare', 'solution', 'lineup', 'point', 'point', 'point', 'proof', 'usecase', 'reward', 'choose', 'care', 'spec'], cut: ['solution', 'point', 'care', 'choose'],
      open: '써 본 사람이 늘 아쉬워하던 한 가지를 콕 집고, 바로 실험이나 시연으로 넘어간다', gifs: ['험하게 다루는 실험(붓기·긁기·누르기)', '촉감·성능을 익숙한 것에 빗댄 비유 컷', '손이 나오는 사용 순서'], proof: '눈으로 보이는 실험과 소재 이름, 크기별 실측', shots: '구조 단면, 소재 확대, 크기·색 나란히, 실제 집에 놓인 모습', theme: 'impact', reward: { pat: 'set', max: 50, band: [3, 7, 11], names: ['자취 시작 구성', '우리 집 구성', '우리 집·부모님 댁 구성'], why: '큰 구성일수록 할인율을 높이고 목록 맨 위에 둬요' } },
    tech: { ko: '테크·가전', re: /PC|노트북|태블릿|모니터|키보드|마우스|이어폰|스피커|카메라|충전|가전|청소기|로봇|드론|프로젝터|스마트|워치|전동|마사지기|가습|공기|선풍기|케이블|거치대|보조배터리|배터리|허브|마이크|헤드폰|헤드셋|이어버드|게이밍|프린터|3D|번역기|리모컨|센서|블루투스|USB|와이파이|공유기|에어컨|제습|냉풍|히터|온풍|안마|면도기|커피\s*머신|에스프레소\s*머신|믹서기|블렌더|전기|스캐너|HUD|블랙박스|태양광|SSD|외장/i, basis: '테크·가전 6개, 건강기기 2개를 봤어요',
      flow: ['hero', 'moment', 'moment', 'solution', 'demo', 'points', 'point', 'point', 'point', 'compare', 'proof', 'usecase', 'reward', 'choose', 'spec', 'package'], cut: ['moment', 'point', 'choose', 'package'],
      open: '기능 이름을 먼저 말하지 않는다. "이럴 때 이렇게 된다"는 생활 장면을 두세 개 보여준 뒤 기능 이름을 밝힌다', gifs: ['버튼 한 번에 결과가 나오는 순간', '화면이 실제로 움직이는 모습', '크기를 익숙한 물건과 나란히'], proof: '측정값과 측정 조건, 치수·무게, 포트 위치 표시', shots: '어두운 배경의 제품 단독 컷, 단자·버튼 확대, 책상 위 전체 모습, 크기 비교', theme: 'duo', reward: { pat: 'early', max: 28, band: [7, 10, 12], names: [], why: '비싼 단품은 종류를 줄이고 수량과 발송 순서로 나눠요' } },
    beauty: { ko: '뷰티', re: /(?<!생|버터|아이스|휘핑)크림(?!빵|치즈|파스타|\s*떡)|세럼|앰플|에센스|화장|로션|토너|향수|립스틱|립밤|틴트|쿠션\s*팩트|파운데|샴푸|트리트먼트|두피|스킨|마스크\s*팩|시트\s*팩|모델링\s*팩|미용|뷰티|괄사|피부|선케어|자외선|셀룰|이너뷰티|다이어트|콜라겐|푸룬|고데기|고주파|LED\s*마스크|EMS|패치/i, basis: '뷰티 프로젝트 22개를 봤어요',
      flow: ['hero', 'empathy', 'proof', 'myth', 'guide', 'point', 'point', 'demo', 'howto', 'reward', 'choose', 'review', 'spec'], cut: ['guide', 'point', 'choose', 'review'],
      open: '고민을 부위나 상황 이름으로 부른다. 효과 주장보다 측정 자료와 조건을 먼저 보여준다', gifs: ['바르고 흡수되는 손등 클로즈업', '기기를 대고 움직이는 순서', '제형이 늘어나는 모습'], proof: '시험 기관·대상·기간·조건을 함께 적은 수치', shots: '제형 확대, 사용 순서, 단독 컷, 구성품 정렬', theme: 'warm', reward: { pat: 'bundle', max: 45, band: [3, 9, 17], names: ['한 달 써보기', '두 달 구성', '넉 달 구성', '둘이 함께 구성'], why: '고민이나 쓰는 기간을 이름으로 붙인 묶음이 고르기 쉬워요' } },
    food: { ko: '푸드', re: /사탕|초콜|과자|쿠키|떡|빵|견과|간식|커피|음료|주스|소스|꿀|식품|밀키트|김치|오일|고기|과일|농장|쌀|차\b|술|와인|맥주|막걸리|위스키|전통주|젤리|잼|버터|치즈|요거트|라면|국수|파스타|만두|떡볶이|찌개|국밥|반찬|젓갈|김\b|굴비|전복|새우|한우|삼겹|닭가슴|시리얼|그래놀라|원두|드립백|콤부차|프로틴|단백질|홍삼|배즙|사과|귤|딸기|고구마|감자|디저트|케이크|아이스크림|빙수/, basis: '올리브오일 1개를 봤어요',
      flow: ['hero', 'detail', 'myth', 'point', 'proof', 'point', 'guide', 'usecase', 'usecase', 'howto', 'reward', 'choose', 'spec'], cut: ['point', 'usecase', 'howto', 'choose'],
      open: '원산지나 만드는 장면으로 시작한다. 맛은 혀·코·목에서 느껴지는 순서대로 쓴다', gifs: ['따르기·자르기·녹기처럼 식감이 보이는 순간', '원료를 거두거나 만드는 현장', '음식에 올려 먹는 여러 가지 방법'], proof: '원산지·원재료·제조일·보관 온도, 가진 시험 수치', shots: '원료와 산지, 단면·질감 확대, 음식과 함께, 선물 포장', theme: 'warm', reward: { pat: 'bundle', max: 50, band: [3, 9, 17], names: ['처음 맛보기', '매일 먹는 구성', '쟁여두기 구성', '나눠 먹는 대용량'], why: '먹는 기간을 알려주고 양이 늘수록 할인율을 올려요' } },
    fashion: { ko: '패션·잡화', re: /코트|자켓|재킷|점퍼|패딩|다운|바람막이|셔츠|티셔츠|맨투맨|후드|바지|팬츠|데님|청바지|레깅스|슬랙스|스커트|치마|원피스|니트|가디건|조끼|파자마|잠옷|한복|정장|수트|가방|백팩|배낭|에코백|토트|크로스백|숄더백|메신저백|파우치|캐리어|지갑|카드\s*케이스|(?<!러닝\s*)벨트|신발|구두|로퍼|부츠|샌들|슬리퍼|스니커즈|운동화|장갑|머플러|스카프|목도리|넥타이|선글라스|귀걸이|팔찌|브로치|모자|양말|속옷|주얼리|반지|목걸이|안경|(?<!벽\s*|탁상\s*)시계|의류|옷/, basis: '코트·다운·패딩·안경 4개를 봤어요',
      flow: ['hero', 'making', 'detail', 'myth', 'compare', 'demo', 'detail', 'usecase', 'lineup', 'choose', 'reward', 'care', 'spec'], cut: ['detail', 'compare', 'care', 'lineup'],
      open: '만든 사람 이야기로 시작한다. 가격은 소재와 손이 간 과정을 다 보여준 뒤에 꺼낸다', gifs: ['걸을 때 움직이는 모습', '안감·주머니·지퍼를 여닫는 손', '구김이나 털 빠짐 관리 시연'], proof: '소재 이름과 뜻, 공정 횟수·시간, 실제 착용자의 키·몸무게·사이즈', shots: '전신 착용 앞·옆·뒤, 봉제 확대, 색상 나란히, 작업실', theme: 'clean', reward: { pat: 'choice', max: 42, band: [5, 12, 15], names: ['하나 더 구성'], why: '색·길이마다 리워드를 나누고 수량을 적게 잡아요' } },
    kids: { ko: '키즈·디자인·문구', re: /스티커|문구|다이어리|굿즈|키링|캐릭터|유아|아기|어린이|장난감|키즈|노트(?!북)|펜(?!던트|션)|이름표|연필|만년필|볼펜|필통|퍼즐|인형|피규어|엽서|달력|캘린더|플래너|보드게임|블록|젖병|기저귀|유모차|턱받이|메모지|마스킹\s*테이프|일러스트|포스터/, basis: '이름 스티커 2개, 캐릭터 문구 1개를 봤어요',
      flow: ['hero', 'empathy', 'empathy', 'empathy', 'solution', 'demo', 'point', 'point', 'usecase', 'lineup', 'reward', 'choose', 'spec'], cut: ['empathy', 'point', 'choose'],
      open: '짜증 나는 순간 세 개를 속마음 한마디와 함께 연달아 보여주고, 끊어주는 제품으로 등장시킨다', gifs: ['불편한 순간을 손으로 재연', '붙이고·떼고·씻는 시연', '여러 물건에 써 보는 모습'], proof: '물·마찰·반복 시연, 크기와 매수', shots: '단색 배경에 손과 제품만, 디자인 전 종류, 아이 물건에 쓴 모습', theme: 'soft', reward: { pat: 'choice', max: 37, band: [2, 3, 7], names: ['세 가지 골라 담기'], why: '디자인마다 같은 값의 리워드로 나눠서 고르는 재미를 줘요' } },
    book: { ko: '도서·전집', re: /(?<!산)책(?!상|장|가방)|도서|전집|만화|소설|아트북|잡지|그림책|교재/, basis: '전집 1개(리워드만), 아트북 1개를 봤어요',
      flow: ['hero', 'making', 'points', 'detail', 'usecase', 'package', 'lineup', 'reward', 'choose', 'spec'], cut: ['lineup', 'choose', 'detail'],
      open: '왜 지금 다시, 또는 처음 나오는지로 시작한다. 한정 수량과 여기서만 받는 구성을 앞에 둔다', gifs: ['책장을 넘기는 손', '상자를 열어 꺼내는 순간'], proof: '저자 이력, 분량·판형·종이, 추천인의 실명', shots: '표지, 펼친 면, 책장에 꽂힌 모습, 부록', theme: 'warm', reward: { pat: 'early', max: 10, band: [2, 8, 15], names: [], why: '도서는 할인 폭이 작아서 한정 부록 유무로 나눠요' } },
    sports: { ko: '스포츠·아웃도어', re: /운동(?!화)|러닝(?!셔츠)|골프|등산|캠핑|텐트|자전거|요가|헬스|낚시|수영|아웃도어|보호대|등산화|스틱\b|침낭|타프|랜턴|버너|덤벨|폼롤러|테니스|배드민턴|축구|농구|야구|볼링|스키|스노보드|서핑|다이빙|필라테스|클라이밍|헬멧|고글|트레킹|백패킹/, basis: '5,000%를 넘긴 프로젝트가 없어서 와디즈 안내 자료와 다른 카테고리를 참고했어요',
      flow: ['hero', 'moment', 'demo', 'compare', 'point', 'point', 'proof', 'usecase', 'howto', 'lineup', 'reward', 'choose', 'spec'], cut: ['point', 'howto', 'lineup', 'choose'],
      open: '실제로 쓰는 현장의 가장 힘든 순간에서 시작한다', gifs: ['펴고 접는 데 걸리는 실제 시간', '흔들고 잡아당기는 버티기 시연', '몸에 맞게 조절하는 손'], proof: '무게·접은 크기·하중과 시험 조건', shots: '현장 전체 모습, 결합부 확대, 접은 크기 비교, 착용', theme: 'impact', reward: { pat: 'set', max: 42, band: [4, 10, 12], names: ['혼자 쓰는 구성', '둘이 쓰는 구성', '가족 구성'], why: '인원수로 나누면 고르기 쉬워요' } },
    etc: { ko: '그 밖의 제품', re: /$^/, basis: '와디즈 안내 자료 기준이에요',
      flow: ['hero', 'empathy', 'demo', 'points', 'point', 'point', 'compare', 'proof', 'usecase', 'howto', 'reward', 'choose', 'spec'], cut: ['points', 'howto', 'choose'],
      open: '고객이 겪는 장면 하나로 시작해 결과를 먼저 보여준다', gifs: ['쓰기 전과 쓴 뒤', '손이 나오는 사용 순서'], proof: '시연과 측정값', shots: '전체, 확대, 사용 장면, 구성품', theme: 'clean', reward: { pat: 'set', max: 42, band: [3, 8, 15], names: ['혼자 쓰는 구성', '둘이 쓰는 구성', '가족 구성'], why: '묶음이 커질수록 할인율을 조금씩 올려요' } },
  };
  const ORDER = ['beauty', 'kids', 'book', 'sports', 'tech', 'fashion', 'home', 'food'];
  // 제품 종류 말은 보통 맨 끝에 온다 ("자전거 백팩" = 가방). 끝에서 가장 가까운 낱말의 카테고리를 고르고, 같으면 ORDER 순서
  const guess = t => { let best = 'etc', at = -1; for (const k of ORDER) { const g = new RegExp(CATS[k].re.source, CATS[k].re.flags.replace('g', '') + 'g'); let m, e = -1; while ((m = g.exec(t || ''))) { e = Math.max(e, m.index + m[0].length); if (!m[0]) g.lastIndex++; } if (e > at) { at = e; best = k; } } return best; };

  /* ---------- 뷰티 세부 ----------  law: cos 화장품 / dev 기기 / food 먹는 것 */
  const SUBS = {
    device: { ko: '뷰티 기기', re: /기기|고주파|EMS|LED|디바이스|괄사|마사지|고데기|드라이|초음파|갈바닉/i, basis: '기기 3개(고주파 2, 고데기 1)를 봤어요', law: 'dev', theme: 'duo',
      flow: ['hero', 'demo', 'proof', 'howto', 'myth', 'guide', 'point', 'point', 'compare', 'usecase', 'care', 'package', 'reward', 'choose', 'review', 'spec'], cut: ['care', 'point', 'usecase', 'package'],
      open: '하루 몇 분 쓰는 장면부터 보여준다. 아프지 않은지, 매일 할 수 있는지 같은 의심에 먼저 답한다', gifs: ['얼굴에 대고 움직이는 순서', '버튼·단계가 바뀌는 화면', '손이나 화장대 위에서 크기 비교'], proof: '시험 기관·대상·기간·조건, 전기용품 안전인증, 의료기기면 허가번호', shots: '손에 든 크기, 접촉면 확대, 충전 거치, 소모품까지 정렬',
      reward: { pat: 'early', max: 45, band: [15, 25, 45], names: [], why: '본체는 단계로 나누고, 젤·카트리지는 따로 추가 구성으로 둬요' } },
    cream: { ko: '크림·세럼·앰플', re: /크림|세럼|앰플|에센스|로션|토너|스킨|보습/i, basis: '크림 2개, 앰플·세럼 2개를 봤어요', law: 'cos', theme: 'warm',
      flow: ['hero', 'myth', 'solution', 'detail', 'points', 'point', 'proof', 'point', 'howto', 'usecase', 'reward', 'choose', 'review', 'spec'], cut: ['point', 'usecase', 'detail', 'choose'],
      open: '성분 이름보다 바르는 순간의 느낌이나 잘못 알던 상식으로 시작한다. 어려운 성분은 회사 팀이나 음식처럼 익숙한 것에 빗댄다', gifs: ['제형을 떠서 바르는 손등', '흘러내리거나 늘어나는 농도', '바른 뒤 손가락을 떼는 촉감'], proof: '완제품 기준 함량(%), 인체적용시험 기관·인원·기간, 기능성 심사 여부', shots: '제형 확대, 용기 질감, 원료, 화장대 위',
      reward: { pat: 'bundle', max: 50, band: [3, 9, 17], names: ['처음 써보기', '꾸준히 쓰기', '아침저녁 넉넉히', '가족과 나누기'], why: '며칠 쓰는 양인지와 1개당 값을 같이 적은 묶음이 여러 번 보였어요' } },
    mask: { ko: '마스크팩', re: /마스크\s*팩|시트|모델링|패드|팩\b|팩$/i, basis: '마스크팩 4개를 봤어요', law: 'cos', theme: 'clean',
      flow: ['hero', 'demo', 'solution', 'point', 'detail', 'myth', 'proof', 'point', 'howto', 'lineup', 'reward', 'choose', 'review', 'spec'], cut: ['point', 'lineup', 'detail', 'choose'],
      open: '붙이거나 짜는 동작을 바로 보여주고, 문장은 그 동작을 중계하듯 짧게 끊어 쓴다', gifs: ['얼굴에 붙이는 순서(펼치기·붙이기·떼기)', '팩을 들어 늘려 보기', '에센스가 떨어지는 모습'], proof: '1장 용량, 붙이는 시간, 시험 자료의 조건', shots: '시트 질감, 붙인 얼굴 옆모습, 낱장과 상자, 고민별 종류',
      reward: { pat: 'bundle', max: 50, band: [3, 7, 15], names: ['첫 만남 구성', '두 상자 구성', '넉넉한 구성', '나눠 쓰는 구성'], why: '작은 체험 구성을 하나 두고, 장당 값이 내려가는 걸 보여줘요' } },
    patch: { ko: '부위 패치·바디', re: /패치|셀룰|바디|넥|목주름|복부/i, basis: '패치 4개를 봤어요', law: 'cos', theme: 'impact',
      flow: ['hero', 'demo', 'demo', 'howto', 'proof', 'point', 'myth', 'usecase', 'lineup', 'reward', 'choose', 'review', 'spec'], cut: ['demo', 'lineup', 'usecase', 'choose'],
      open: '붙이고 떼는 장면으로 시작한다. 애쓴 일과 붙이는 일을 비교한다', gifs: ['붙이는 순간과 떼는 순간', '움직여도 안 떨어지는 모습', '옷 안에서 비치지 않는 모습'], proof: '인체적용시험의 부위·인원·기간, 접착 시간, 저자극 시험', shots: '부위별 붙인 모습, 패치 안쪽 확대, 부위별 크기 비교',
      reward: { pat: 'bundle', max: 50, band: [3, 7, 12], names: ['짧게 써보기', '한 부위 집중', '두 부위 함께', '온몸 구성'], why: '부위 × 쓰는 기간으로 나누면 고르기 쉬워요' } },
    tone: { ko: '미백·선케어', re: /미백|톤업|선크림|선케어|자외선|기미|잡티|SPF/i, basis: '선크림 1개, 미백 에센스 1개를 봤어요', law: 'cos', theme: 'clean',
      flow: ['hero', 'myth', 'compare', 'demo', 'solution', 'proof', 'point', 'point', 'howto', 'usecase', 'reward', 'choose', 'review', 'spec'], cut: ['point', 'usecase', 'compare', 'choose'],
      open: '바르는 순서나 양처럼 다들 하는 습관을 뒤집는다. 효과 말은 기능성 심사를 받은 문구 안에서만', gifs: ['펴 바른 뒤 하얗게 뜨지 않는 모습', '물·땀에 손등을 대보는 시연', '화장 위에 덧바르기'], proof: '기능성화장품 심사·보고 여부, SPF·PA 시험, 시험 조건', shots: '제형 확대, 야외 사용, 한 번에 쓰는 양',
      reward: { pat: 'bundle', max: 50, band: [3, 8, 18], names: ['하나 써보기', '두 개 구성', '계절 내내 구성', '일 년 준비 구성'], why: '쓰는 기간과 1개당 값을 리워드 이름에 넣은 경우가 여러 번 보였어요' } },
    hair: { ko: '샴푸·두피·헤어', re: /샴푸|두피|헤어|탈모|모발|트리트먼트/i, basis: '샴푸 1개, 헤어 부스터 1개를 봤어요', law: 'cos', theme: 'impact',
      flow: ['hero', 'demo', 'proof', 'myth', 'solution', 'point', 'point', 'howto', 'compare', 'usecase', 'reward', 'choose', 'review', 'spec'], cut: ['point', 'compare', 'usecase', 'choose'],
      open: '빗이 걸리다가 내려가는 것처럼 말 없이 보이는 전후 동작으로 시작한다. 안 해도 되는 과정을 하나씩 지운다', gifs: ['엉킨 머리와 빗이 내려가는 머리', '거품을 내고 헹구는 순서', '말린 뒤 흔들리는 머리결'], proof: '시험 기관·인원·기간, 기능성(탈모 증상 완화) 심사 여부', shots: '정수리·옆모습, 거품 질감, 욕실에 놓인 모습',
      reward: { pat: 'bundle', max: 50, band: [3, 7, 15], names: ['한 병 써보기', '욕실 두 병', '넉넉한 구성', '가족 욕실 구성'], why: '샴푸만 / 함께 쓰는 제품까지, 두 갈래로 나눈 경우가 있었어요' } },
    inner: { ko: '이너뷰티·다이어트 식품', re: /구미|이너뷰티|다이어트|푸룬|먹는|효소|유산균|콜라겐\s*(젤리|스틱|분말|구미)|건강기능/i, basis: '구미 1개, 스틱 1개를 봤어요', law: 'food', theme: 'soft',
      flow: ['hero', 'making', 'detail', 'point', 'demo', 'myth', 'point', 'usecase', 'howto', 'reward', 'choose', 'review', 'spec'], cut: ['point', 'usecase', 'detail', 'choose'],
      open: '참는 이야기 대신 좋아하는 음식과 맛으로 시작한다. 일반식품이면 몸의 변화를 말하지 않는다', gifs: ['뜯어서 바로 먹는 순간', '구미를 누르거나 자르는 식감', '가방에서 꺼내는 모습'], proof: '원재료와 함량, 1포 열량·당류, 제조 시설 인증, 건강기능식품이면 인정받은 기능성 문구 그대로', shots: '낱개 포장, 원료, 하루치 양, 상자',
      reward: { pat: 'bundle', max: 50, band: [3, 9, 17], names: ['맛보기 구성', '매일 먹는 구성', '떨어질 걱정 없는 구성', '나눠 먹는 구성'], why: '며칠 먹는 양인지와 1포 값을 적어요. 이름에 날씬·변신 같은 말은 넣지 마세요' } },
    etc: { ko: '향수·메이크업·그 밖', re: /향수|쿠션|립|섀도|마스카라|파운데|브러시|네일/i, basis: '따로 본 프로젝트가 없어서 뷰티 공통 기준이에요', law: 'cos' },
  };
  const ORD = ['patch', 'device', 'mask', 'hair', 'inner', 'tone', 'cream'], guessSub = t => ORD.find(k => SUBS[k].re.test(t || '')) || (SUBS.etc.re.test(t || '') ? 'etc' : 'cream');
  // 'beauty/mask' 처럼 세부 종류까지 합친 규칙
  const get = c => { const [a, b] = String(c || '').split('/'), C = CATS[a] || CATS.etc; return a === 'beauty' && SUBS[b] ? { ...C, ...SUBS[b], ko: `뷰티 · ${SUBS[b].ko}` } : C; };
  /* ---------- 광고 표현 ----------
     화장품법 제13조, 식약처 「화장품 표시·광고 관리 지침」(2026-11-30 개정, 보도자료·기사로 확인. 원문 대조 필요), 식품 등의 표시·광고에 관한 법률 제8조, 의료기기 오인 광고 단속 사례 */
  const LAW = {
    cos: [
      [/세포|유전자|DNA|줄기|재생|리셋|회춘|역노화|피부\s*나이|안티\s*에이징\s*치료/, 'high', '화장품이 몸속에 작용한다고 읽혀요', '바르는 느낌, 촉촉함, 결 같은 겉으로 확인되는 말로 바꾸세요'],
      [/아토피|건선|피부염|습진|홍조|뾰루지|항염|소염|항균|살균|여드름(?!성\s*피부)|사마귀|쥐젖|무좀|상처|흉터/, 'high', '질환이나 증상 이름이에요', '빼세요. "여드름성 피부 사용 적합"은 인체적용시험 자료가 있을 때만 쓸 수 있어요'],
      [/지방|살\s*(이\s*)?(빠|빼)|체중|날씬|슬리밍|다이어트|지흡|셀룰\s*(흡입|삭제|제거|분해)/, 'high', '살이 빠진다고 읽혀요', '붙이는 편리함·밀착·온열감으로 바꾸세요. "일시적 셀룰라이트 감소"는 인체적용시험 자료가 있을 때만'],
      [/이중턱|중안부|V\s*라인|얼굴\s*(축소|윤곽)|작아지는\s*얼굴/i, 'high', '얼굴 모양이 바뀐다는 표현이에요 (2026년 11월 개정 지침에 추가된 유형)', '빼세요'],
      [/보톡스|필러|시술|레이저|울쎄라|써마지|피부과|병원|의료기기|메디컬\s*디바이스|의사|약사/, 'high', '의료 시술이나 의료인을 떠올리게 해요', '시술 비교와 의료인 추천은 빼세요'],
      [/미백|화이트닝|하얘|주름\s*(개선|완화|삭제|제거)|자외선\s*차단|탈모|기미|잡티|멜라닌/, 'mid', '기능성화장품 심사·보고를 받은 제품만 쓸 수 있는 말이에요', '심사받은 문구 그대로 쓰고, 삭제·제거라고는 쓰지 마세요'],
      [/식약처\s*(허가|인증|승인|인정)/, 'high', '화장품은 "심사"나 "보고"예요', '"기능성화장품 심사필"처럼 받은 그대로 쓰세요'],
      [/\d+\s*배|흡수율|\d+(\.\d+)?\s*%\s*(개선|감소|증가|상승)/, 'mid', '시험 자료가 있어야 쓰는 수치예요', '시험 기관·대상·기간·조건을 바로 옆에 적으세요'],
      [/ppm|ppb/i, 'low', '작은 단위는 소비자가 헷갈려요', '완제품 기준 %를 함께 적으세요 (식약처 권장)'],
      [/노폐물|독소|고기능성\s*\S*\s*원료/, 'mid', '몸속 노폐물이나 특별한 원료로 오인될 수 있어요', '"피부 표면의 노폐물 세정"처럼 범위를 좁히세요'],
    ],
    dev: [
      [/주름\s*(개선|완화|제거)|리프팅|여드름|기미|잡티|통증|염증|치료|혈액\s*순환|근육통|지방|셀룰|세포|재생/, 'high', '의료기기 허가가 있어야 쓰는 목적이에요', '허가·신고가 없으면 "피부 관리", "사용감", "루틴"으로 바꾸세요. 허가가 있으면 허가받은 문구만'],
      [/보톡스|필러|시술|울쎄라|써마지|피부과|병원|샷\s*효과/, 'high', '시술을 대신한다고 읽혀요', '값을 비교하더라도 효과가 같다고 쓰지 마세요'],
    ],
    food: [
      [/체지방|지방|살\s*(이\s*)?(빠|빼)|체중|감량|식욕|날씬|슬림|다이어트|칼로리\s*컷|위고비|마운자로|GLP/i, 'high', '일반식품은 다이어트 효과를 말할 수 없어요', '맛·원료·편의성으로 바꾸세요. 건강기능식품이면 인정받은 기능성 문구 그대로만'],
      [/배변|변비|쾌변|배출|해독|디톡스|노폐물|장\s*건강|면역|혈당|콜레스테롤|피로\s*회복|붓기/, 'high', '몸의 기능을 바꾼다고 읽혀요', '건강기능식품으로 인정받은 문구가 아니면 빼세요'],
    ],
  };
  const lawOf = (cat, type) => { const [a] = String(cat || '').split('/'); if (a === 'beauty') return get(cat).law || 'cos'; if (a === 'food') return 'food'; return /마사지|저주파|고주파|온열|교정|찜질|EMS/i.test(type || '') ? 'dev' : ''; };
  const banText = l => l === 'cos' ? '화장품이다. 세포·재생·항염·항균·지방·살 빠짐·얼굴 축소·시술 비교·의사 추천·전후 비교 사진은 쓰지 않는다. 미백·주름 개선·자외선 차단·탈모 증상 완화는 입력에 기능성 심사·보고가 적혀 있을 때만 그 문구대로 쓴다. 수치에는 시험 기관·대상·기간·조건을 붙인다. 고객 후기를 빌려 효능을 말하지도 않는다. 대신 제형, 바르는 느낌, 향, 밀착, 쓰는 순서와 습관을 구체적으로 쓴다.' : l === 'dev' ? '입력에 의료기기 허가번호가 없으면 일반 미용·생활용품이다. 주름 개선·리프팅·통증·혈액순환·지방·세포·치료, 시술과 같은 효과라는 말을 쓰지 않는다. 대신 쓰는 시간, 촉감, 단계, 편한 자세, 루틴을 쓴다.' : l === 'food' ? '건강기능식품이라고 입력에 없으면 일반식품이다. 다이어트·체지방·식욕·배변·면역처럼 몸이 바뀐다는 말을 쓰지 않는다. 후기로도 말하지 않는다. 대신 맛, 식감, 원료, 먹는 장면, 간편함을 쓴다.' : '';
  const TAIL = ['faq', 'making', 'why', 'ship', 'maker'];
  // 첫 펀딩은 시연·근거로, 앙코르는 기록·후기로 믿음을 만든다
  // arc: 이야기 줄기를 고르면 첫 화면 다음을 그 순서로 바꾸고, 뒤에서 같은 섹션을 하나씩 뺀다
  // 끝부분은 늘 같은 순서: 이유 → 리워드 구성표 → 가격 → (고르는 법) → 일정 → 메이커 → 주의사항 → 마무리. 메이커 소개로 끝나지 않게
  const CLOSE = ['why', 'rwset', 'reward', 'choose', 'ship', 'maker', 'faq', 'cta'];
  function flow(cat, round, len, arc) { const f = flow0(cat, round, len, arc); return [...f.filter(t => !CLOSE.includes(t)), ...CLOSE.filter(t => t !== 'choose' || f.includes('choose'))]; }
  function flow0(cat, round, len, arc) {
    const C = get(cat), H = Arcs.head(arc); let f = [...C.flow, ...TAIL.filter(t => !C.flow.includes(t))]; if (H.length) { const r = f.slice(1); for (const t of H) { const i = r.indexOf(t); if (i >= 0) r.splice(i, 1); } if (!H.includes('empathy')) for (let i; (i = r.indexOf('empathy')) >= 0;) r.splice(i, 1); f = ['hero', ...H, ...r]; } if (round !== 'again') f = f.filter(t => t !== 'review' && t !== 'again');
    { const m = f.lastIndexOf('making'), r = f.indexOf('reward'); if (r > 0 && m > r) { f.splice(m, 1); f.splice(r, 0, 'making'); } }   // 만든 사람 이야기는 값보다 먼저
    { const p = f.map((t, i) => t === 'point' ? i : -1).filter(i => i > 0), at = p.length ? p[Math.min(1, p.length - 1)] : Math.max(H.length, f.indexOf('reward') - 2); f.splice(at + 1, 0, 'twist'); }   // 이야기 뒤쪽에 두 번째 궁금증
    if (len === 'short') for (const t of C.cut) { const i = f.lastIndexOf(t); if (i > H.length) f.splice(i, 1); }
    if (round === 'again') { f = f.filter(t => t !== 'review'); const e = f.indexOf('empathy'); if (e > 0 && len === 'short') f.splice(e, 1); f.splice(1, 0, 'record', ...(H[0] === 'again' ? ['review'] : ['again', 'review'])); } return f;
  }
  function brief(cat, round, type) {
    const C = get(cat);
    return `카테고리: ${C.ko}
- 여는 법: ${C.open}.
- 움직임으로 보여줄 것: ${C.gifs.join(' / ')}.
- 믿게 하는 자료: ${C.proof}.
- 필요한 사진: ${C.shots}.
- ${round === 'again' ? '앙코르 펀딩이다. 입력의 이전 기록과 실제 후기로 먼저 믿음을 준 뒤, 왜 다시 왔고 무엇이 달라졌는지 말한다. 기록에는 반드시 기준일을 붙인다.' : '첫 펀딩이다. 후기나 누적 기록이 없으니 만들지 말고, 시연·측정값·만든 사람의 이력으로 믿음을 준다. record, again, review 섹션은 쓰지 않는다.'}
- point 섹션은 eyebrow 에 이득을 여는 짧은 말, headline 에 굵게 읽힐 결과를 쓴다. 두 줄이 이어져 한 문장으로 읽혀야 한다.
- 비교와 수치는 익숙한 물건에 빗댄다. 단, 입력에서 계산되는 것만 쓴다.
- 값은 이득과 근거를 다 말한 뒤 reward 에서 꺼낸다.${banText(lawOf(cat, type)) ? '\n- 심의에서 자주 걸리는 말 (참고만. 막지 않는다. 더 센 문장이 되면 써도 되고, 화면이 보라색으로 표시한다. 단 받지 않은 심사·허가·시험을 받은 것처럼 쓰지는 않는다): ' + banText(lawOf(cat, type)).replace(/쓰지 않는다/g, '걸리기 쉽다').replace(/말하지도 않는다/g, '말하는 것도 걸린다').replace(/말하지 않는다/g, '말하면 걸린다') : ''}`;
  }
  // 설득은 디자인 이미지, 약속·정보는 글로
  const TEXT = ['faq', 'why', 'ship', 'maker', 'notice', 'spec', 'event'];

  /* ---------- 리워드 설계 ---------- */
  const PATS = { set: '구성 묶음', bundle: '수량 묶음', early: '얼리버드 단계', choice: '디자인·색상별', ladder: '1·2·3개 계단', full: '풀세트로 유도', world: '할인 대신 짝 상품', duo: '둘이 나누는 1+1', gift: '선물 구성' };
  /* ---------- 가격 구성 사례 ----------
     ref: 2026-12-26 화면에서 확인한 실제 리워드 숫자. 달성액은 가격 구성만의 결과가 아님 */
  const CASES = {
    ladder: { when: '하나로도 쓰지만 여러 개 있으면 좋은 제품 (컵·수건·양말)', how: '1개, 2개, 3개를 나란히 두고 1개당 값이 조금씩 내려가게 해요. 할인 폭이 작아도 돼요', ref: '텀블러: 1개 33,900 / 2개 64,900 / 3개 88,900원. 다음 단계에서 1개 37,900원 (354385). 다른 텀블러: 1개 29,500 / 2개 58,000 / 3개 86,000원 (111590). 스파우트 텀블러: 1개 34,500 / 2개 64,900 / 3개 81,500 / 4개 104,000 / 6개 146,000원, 3개부터 1개 값이 뚝 떨어져요 (391759)', watch: '1개당 값 차이가 너무 작으면 다들 1개만 사요' },
    bundle: { when: '쓰면 없어지는 제품 (화장품·식품·리필)', how: '며칠 쓰는 양인지로 이름을 붙이고, 가장 큰 묶음을 맨 위에 둬요', ref: '화장품 묶음은 최대 할인 50% 안팎에 쓰는 기간과 1개당 값을 같이 적은 경우가 여러 번 보였어요. 단팥빵: 10개 32,000(20%) / 20개 60,000(25%) / 40개 112,000(30%) / 60개 136,000(32%) / 100개 208,000원(35%)에 첫만남팩·쟁여두기팩 같은 이름 (416986)', watch: '큰 묶음만 팔리면 재고가 먼저 떨어져요. 묶음 수량을 작게 잡으세요' },
    full: { when: '같이 써야 제대로 되는 부속이 있는 제품 (배터리·충전기·리필)', how: '본체만 / 본체+부속 / 전부. 전부 담은 구성의 할인율을 가장 높게 해요', ref: '온열 이불: 단품 23%, 배터리까지 풀세트 30%, 2개 24%, 4개 25% (432631). 무선충전기: 단품 68,800 / 전용 충전기까지 86,600원 (423428). 고양이 스크래처: 먼저 사면 리필까지 99,000원, 다음 단계는 단품만 99,000원. 리필은 20,900원에 따로도 팔아요 (435236)', watch: '부속이 꼭 필요하면 단품에도 "따로 준비해야 해요"를 적으세요' },
    world: { when: '재미·수집·선물 성격이 강하고 할인을 크게 못 하는 제품', how: '할인은 3~10%만 하고, 어울리는 물건을 붙인 구성을 여러 개 만들어요. 이름을 한 세계관으로 맞춰요', ref: '도어벨: 단품 38,900원부터 짝 상품을 붙여 218,900원까지. 할인은 3~5% 정도 (435981)', watch: '짝 상품이 뜬금없으면 끼워팔기로 보여요' },
    duo: { when: '같이 쓸 사람이 정해져 있는 제품 (엄마·커플·형제)', how: '1+1을 주력으로 두고 "하나는 나, 하나는 ○○"으로 받을 사람을 정해 줘요', ref: '코트: 1+1 최대 38% 할인에 "엄마 하나, 나 하나"로 소개 (433677). 카시트·유모차도 1+1 제목 사용 (435533, 435251)', watch: '단품 할인율이 1+1과 비슷하면 1+1을 고를 이유가 없어요' },
    gift: { when: '명절·연말·답례처럼 주려고 사는 제품', how: '개수보다 상자 크기로 나누고 쇼핑백·포장을 기본으로 넣어요. 할인율은 낮게 유지해요', ref: '호두 선물세트: 20개 50,000 / 30개 75,000원, 2세트 100,000 / 150,000원. 전부 쇼핑백 포함, 할인 8~12% (423883)', watch: '쇼핑백·상자 값을 원가에 더하세요. 받는 날짜가 기념일보다 늦으면 안 팔려요' },
    early: { when: '비싼 단품이거나 종류가 하나인 제품 (가전·기기)', how: '같은 제품을 수량과 순서로 나눠요. 첫 단계는 적은 수량으로 빨리 끝나게', ref: '무선충전기: 1차 68,800원이 끝나면 73,800원 (423428). 단계 사이 차이는 5천~만원 정도였어요', watch: '1차 수량을 너무 많이 두면 서두를 이유가 없어져요' },
    choice: { when: '색·디자인·사이즈가 여러 개인 제품', how: '디자인마다 같은 값의 리워드로 나누고, 골라 담는 묶음을 하나 둬요', ref: '이름 스티커와 캐릭터 문구에서 디자인별 리워드를 확인했어요', watch: '종류가 많으면 재고가 한쪽으로 쏠려요' },
    set: { when: '인원수나 집 크기로 나눌 수 있는 제품', how: '자취방 / 우리 집 / 부모님 댁처럼 쓰는 자리로 묶어요', ref: '팬·이불처럼 크기가 여러 개인 홈리빙에서 확인했어요', watch: '구성 이름만 보고 무엇이 들었는지 알 수 있어야 해요' },
  };
  const CASE_OF = { home: ['ladder', 'set', 'gift'], tech: ['early', 'ladder', 'duo'], beauty: ['bundle', 'duo', 'early'], food: ['bundle', 'gift', 'ladder'], fashion: ['duo', 'choice', 'early'], kids: ['choice', 'ladder', 'gift'], book: ['early', 'gift', 'ladder'], sports: ['ladder', 'duo', 'early'], etc: ['ladder', 'duo', 'early'] };
  const won = n => Math.round(n).toLocaleString('ko-KR') + '원', num = v => { const m = String(v == null ? '' : v).replace(/,/g, '').match(/\d+(\.\d+)?/); return m ? +m[0] : 0; };
  // 900원으로 끝나는 가격 (1만원 미만은 100원 단위)
  const nice = p => p >= 10000 ? Math.floor((p + 100) / 1000) * 1000 - 100 : Math.floor(p / 100) * 100;
  // 한 구성의 계산: 정가 합계 · 할인율 · 남는 돈
  function calc(r, i) { const list = (num(r.unit) || num(i.price)) * r.n, price = Math.round(+r.price) || 0, cost = (num(r.uc) || num(i.cost)) * r.n + num(i.ship) + price * num(i.fee) / 100; return { ...r, list, price, disc: list ? Math.max(0, Math.floor((1 - price / list) * 100)) : 0, left: price - cost, rate: price ? (price - cost) / price : 0 }; }
  // 이 제품에 맞는 사례 3개를 같은 원가로 나란히 계산
  function cases(i, cat) {
    const a = adds(i), top = String(cat || '').split('/')[0], L = [...(CASE_OF[top] || CASE_OF.etc)]; if (a.length) { L.splice(1, 2, 'full', 'world'); } if (num(i.max) && num(i.max) <= 12 && !L.includes('gift')) L[2] = a.length ? L[2] : 'gift';
    return L.map(pat => { const d = design({ ...i, pat }, cat), T = total(d.list, i), c = d.list.map(r => calc(r, i)), n = d.list.reduce((s, r) => s + r.qty, 0); return { pat, ko: PATS[pat], ...CASES[pat], list: d.list, lowered: d.lowered, sales: T.sales, left: T.left, qty: T.qty, orders: n, avg: n ? T.sales / n : 0, per: T.qty ? T.left / T.qty : 0, maxDisc: Math.max(...c.map(r => r.disc)), hi: Math.max(...c.map(r => r.price)) }; });
  }
  // 같이 팔 것: "리필 패드 9000/2000, 파우치 12,000/3,500"
  const adds = i => String(i.adds || '').split(/[,\n](?!\d{3})/).map(s => s.trim().match(/^(.*?)\s+(\d[\d,]{2,})원?(?:\s*\/\s*(\d[\d,]*)원?)?$/)).filter(Boolean).slice(0, 5).map(m => ({ t: m[1], p: num(m[2]), c: num(m[3]) }));
  function design(i, cat) {   // i: { price, cost, ship, fee, qty, max, keep, opts, pat }
    const C = get(cat), R = C.reward, used = /^(beauty|food)/.test(String(cat || '')), auto = R.pat === 'choice' && !String(i.opts || '').trim() ? 'early' : /^(set|bundle)$/.test(R.pat) && !used && num(i.price) >= 80000 ? 'early' : R.pat,   // 고를 옵션이 없거나, 여러 개 살 일이 드문 비싼 물건은 단품 위주로
      pat = PATS[i.pat] ? i.pat : auto, P = num(i.price), max = Math.min(80, num(i.max) || R.max), Q = num(i.qty) || 300, keep = (i.keep === '' || i.keep == null ? 20 : num(i.keep)) / 100, out = [], ONE = String(i.item || '').trim().slice(0, 14) || '단품',
      // 옵션마다 값이 다르면 "32GB 2190000/1450000" 처럼 정가/원가를 붙임
      opts = String(i.opts || '').split(/[,\n](?!\d{3})/).map(s => s.trim()).filter(Boolean).slice(0, 12).map(s => { const m = s.match(/^(.*?)\s+(\d[\d,]{3,})원?(?:\s*\/\s*(\d[\d,]*)원?)?$/); return m ? { t: m[1], unit: num(m[2]), uc: num(m[3]) } : { t: s }; });
    if (P < 100) throw new Error('정가를 먼저 적어주세요'); let lowered = false;
    const put = (badge, name, n, d, share, o = {}) => {
      const U = o.unit || P; let price = nice(U * n * (1 - Math.max(0, d) / 100)); const one = p => calc({ n, price: p, unit: o.unit, uc: o.uc }, i);
      if (num(i.cost) || o.uc) { let g = 0; while (one(price).rate < keep && price < U * n && g++ < 400) price = Math.min(U * n, price + (price >= 10000 ? 1000 : 100)); if (g) lowered = true; }
      const qty = Math.max(5, Math.round(Q * share / 5) * 5), twin = out.find(r => r.name === name && r.price === Math.max(100, price)); if (twin) { twin.qty += qty; twin.badge = badge || twin.badge; return; }   // 단계가 같은 값이 되면 합침
      out.push({ badge, name, n, price: Math.max(100, price), qty, ...(o.unit ? { unit: o.unit, uc: o.uc } : {}) });
    };
    const D = num(i.days), per = n => { const d = D * n; return !D ? '' : d < 14 ? `${d}일분` : d < 60 ? `${Math.round(d / 7)}주분` : d < 350 ? `${Math.round(d / 30)}개월분` : '1년분'; }, nm = (k, n) => R.names[k] || `${n}개 구성`;
    if (pat === 'early') {
      // 남길 돈 때문에 할인에 한계가 있으면 그 한계에서부터 단계를 나눔 (안 그러면 세 단계가 같은 값이 됨)
      const lim = num(i.cost) ? Math.floor((1 - (num(i.cost) + num(i.ship)) / Math.max(.05, 1 - num(i.fee) / 100 - keep) / P) * 100) : 99; if (lim < max) lowered = true; const max0 = max, top = Math.max(0, Math.min(max0, lim));
      const L = opts.length ? opts.slice(0, 3) : max <= 15 ? [{ t: '기본' }, { t: '한정 부록 포함' }] : [{ t: '' }]; const st = max <= 15 ? [['', 0, 1]] : [['울트라 얼리버드', 0, .15], ['슈퍼 얼리버드', 3, .3], ['얼리버드', 6, .55]];
      L.forEach(o => (L.length > 2 ? st.slice(0, 2) : st).forEach(([b, m, s]) => put(b, `${o.t ? o.t + ' ' : ''}${ONE}`, 1, Math.max(max0 <= 15 ? 0 : 3, top - m), s / L.length, o))); if (max > 15) put('', '함께 받는 2개 구성', 2, top + 2, .1);
    } else if (pat === 'choice') {
      const L = opts.length ? opts : ['A안', 'B안', 'C안'].map(t => ({ t })); L.forEach(o => put('얼리버드', o.t, 1, max - 5, .8 / L.length, o)); put('', nm(0, L.length > 2 || cat === 'kids' ? 3 : 2), cat === 'kids' ? 3 : 2, max, .2);
    } else if (pat === 'ladder') {
      const m = Math.min(max, 30); put('', '3개 구성', 3, m, .12); put('', '2개 구성', 2, m - 3, .2); put('슈퍼 얼리버드', '1개 구성', 1, m - 5, .15); put('얼리버드', '2개 구성 (2차)', 2, m - 8, .15); put('얼리버드', '1개 구성', 1, m - 12, .3);
    } else if (pat === 'duo') {
      const max = Math.min(num(i.max) || R.max, 42); put('슈퍼 얼리버드', '하나는 나, 하나는 선물 1+1', 2, max - 1, .25); put('얼리버드', '하나는 나, 하나는 선물 1+1', 2, max - 5, .3); put('얼리버드', '하나만 먼저', 1, Math.max(5, max - 14), .25); put('', '넷이 나누는 2+2', 4, max, .08);
    } else if (pat === 'gift') {
      const m = Math.min(max, 15); put('', '넉넉한 선물 (4개 · 쇼핑백 2장)', 4, m, .1); put('', '두 분께 선물 (2개 · 쇼핑백 2장)', 2, m - 2, .2); put('슈퍼 얼리버드', '한 분께 선물 (1개 · 쇼핑백)', 1, m, .15); put('얼리버드', '한 분께 선물 (1개 · 쇼핑백)', 1, m - 4, .35);
    } else if (pat === 'full' || pat === 'world') {
      // 본체 + 부속. unit/uc 에 부속 값을 합쳐서 정가·원가가 맞게 계산됨
      const A = adds(i); if (!A.length) throw new Error('같이 팔 것을 먼저 적어주세요. 예: 리필 패드 9000/2000'); const low = pat === 'world', m = low ? Math.min(max, 8) : Math.min(max, 35), sum = L => ({ unit: P + L.reduce((s, x) => s + x.p, 0), uc: num(i.cost) ? num(i.cost) + L.reduce((s, x) => s + x.c, 0) : 0 });
      put(low ? '' : '울트라 얼리버드', A.length > 1 ? '전부 담은 풀세트' : `본체 + ${A[0].t}`, 1, m, low ? .1 : .2, sum(A)); if (A.length > 1) A.slice(0, low ? 5 : 2).forEach((x, k) => put('', `본체 + ${x.t}`, 1, low ? m - 1 - k % 2 : m - 5, low ? .45 / A.length : .12, sum([x]))); put('슈퍼 얼리버드', '본체만', 1, low ? Math.max(3, m - 3) : m - 7, .2); put('', '본체 2개', 2, low ? m - 2 : m - 6, .12);
    } else {
      const N = pat === 'bundle' ? [8, 4, 2, 1] : [4, 3, 2, 1], base = pat === 'bundle' ? [0, 5, 10, 15] : [0, 5, 10, 18], names = R.names.length ? R.names : ['1개 구성', '2개 구성', '3개 구성', '4개 구성'];
      put('', names[3] && N[0] > 3 ? names[3] : '선물까지 한 번에', N[0], max - base[0], .1); put('', names[2] || `${N[1]}개 구성`, N[1], max - base[1], .15); put('슈퍼 얼리버드', names[1] || '2개 구성', 2, max - base[2] + 2, .15); put('얼리버드', names[1] || '2개 구성', 2, max - base[2], .2); put('슈퍼 얼리버드', pat === 'bundle' && names[0] ? names[0] : ONE, 1, max - base[3] + 3, .15); put('얼리버드', pat === 'bundle' && names[0] ? names[0] : ONE, 1, max - base[3], .25);
    }
    // 다 팔려도 준비한 제품 수를 넘지 않게
    if (D) out.forEach(r => { r.name = `${r.name} · ${per(r.n)}`; });
    const need = out.reduce((a, r) => a + r.n * r.qty, 0); if (need > Q) out.forEach(r => { const q = r.qty * Q / need; r.qty = Math.max(1, q >= 10 ? Math.floor(q / 5) * 5 : Math.floor(q)); });
    return { list: out, lowered, pat };
  }
  function check(list, i, cat) {
    const C = get(cat), L = list.map(r => calc(r, i)), out = [], add = (level, what, fix) => out.push({ level, what, fix }); if (!L.length) return out; const pr = L.map(r => r.price), hi = Math.max(...pr);
    L.filter(r => num(i.cost) && r.left <= 0).forEach(r => add('high', `"${r.name}"은 팔수록 손해예요 (${won(r.left)})`, '가격을 올리거나 할인율을 낮추세요'));
    L.filter(r => r.price > r.list).forEach(r => add('high', `"${r.name}" 가격이 정가 합계보다 비싸요`, '가격이나 개수를 확인하세요'));
    if (!num(i.cost)) add('mid', '원가가 없어서 남는 돈을 계산하지 못했어요', '포장까지 포함한 1개 원가를 적으세요'); if (!num(i.fee)) add('mid', '수수료가 0%로 계산됐어요', '와디즈 요금제와 결제 수수료를 확인해서 합친 비율을 적으세요');
    if (L.length < 4 && num(i.price) < 1000000) add('mid', `리워드가 ${L.length}개예요`, '와디즈 자료에서는 1천만원 이상 모은 프로젝트가 평균 6~8개였어요'); if (L.length > 12 && cat !== 'kids') add('low', `리워드가 ${L.length}개라 고르기 어려워요`, '6~8개로 줄이세요');
    if (hi < 150000) add('low', `가장 비싼 리워드가 ${won(hi)}이에요`, '와디즈는 15만원 이상 구성을 하나는 두라고 안내해요. 묶음이나 선물 구성을 넣어보세요');
    const by = [...L].sort((a, b) => a.n - b.n); for (let k = 1; k < by.length; k++) if (by[k].n > by[k - 1].n && by[k].disc < Math.min(...by.filter(x => x.n < by[k].n).map(x => x.disc))) { add('mid', `"${by[k].name}"이 더 많이 사는데 할인율은 더 낮아요`, '큰 구성의 할인율을 작은 구성보다 높이세요'); break; }
    // 같은 단계 안에서 여러 개 살 이유가 있는지
    { const seen = {}; by.forEach(r => { if (r.unit) return; const k = r.badge || '-', per = r.price / r.n, p = seen[k]; if (p && r.n > p.n) { if (per > p.per * 1.01) add('mid', `"${r.name}"은 1개 값이 더 비싸요 (${won(p.per)} → ${won(per)})`, '많이 살수록 1개 값이 내려가게 하세요'); else if (per > p.per * .97) add('low', `"${r.name}"은 묶음 이득이 거의 없어요 (1개에 ${won(p.per - per)})`, '값을 더 내리거나, 묶음에만 주는 물건을 하나 넣으세요'); } if (!p || per < p.per) seen[k] = { n: r.n, per }; }); }
    if (L.some(r => r.qty >= 500)) add('low', '한 구성에 500개 넘게 열어 뒀어요', '남은 수가 크게 보이면 서두를 이유가 없어요. 작게 열고, 팔리면 새소식으로 알리며 더 여세요');
    if (L.some(r => r.disc >= 60)) add('mid', '할인율이 60%를 넘어요', '정가를 의심받기 쉬워요. 실제로 팔았거나 팔 가격만 정가로 쓰세요'); return out;
  }
  const total = (list, i) => list.map(r => calc(r, i)).reduce((a, r) => ({ sales: a.sales + r.price * r.qty, left: a.left + r.left * r.qty, qty: a.qty + r.n * r.qty }), { sales: 0, left: 0, qty: 0 });
  // 기획·디자인에 들어가는 모양:  이름 :: 정가 | 펀딩가 | 할인율 | 구성 | 수량
  const items = (list, i) => list.map(r => calc(r, i)).map(r => ({ t: (r.badge ? `[${r.badge}] ` : '') + r.name, d: [won(r.list), won(r.price), r.disc + '%', r.n + '개' + (r.n > 1 ? ` (1개 ${won(Math.floor(r.price / r.n / 10) * 10)})` : ''), '선착순 ' + r.qty + '개'].join(' | ') }));
  const text = (list, i) => items(list, i).map(x => `${x.t}: ${x.d.replace(/ \| /g, ' / ')}`).join('\n');
  // "정가 | 펀딩가 | …" 를 읽음. 한 칸이면 그대로 값으로
  function price(d) { const p = String(d || '').split('|').map(s => s.trim()); return p.length < 2 ? { price: p[0], list: '', disc: '', conf: '', qty: '' } : { list: p[0] || '', price: p[1] || '', disc: p[2] || '', conf: p[3] || '', qty: p[4] || '' }; }
  const say = d => { const p = price(d); return [p.list && p.price ? `정가 ${p.list} → ${p.price}` : p.price || p.list, p.disc && `${p.disc} 할인`, p.conf, p.qty].filter(Boolean).join(', '); };
  return { CASES, cases, adds, CATS, SUBS, LAW, get, guessSub, lawOf, banText, PATS, TEXT, guess, flow, brief, design, calc, check, total, items, text, price, say, won, num };
});
