/* ============================================================
   hooks.js — 첫 도입 후킹: 유형 11가지 · 3안 제안 · 고른 뒤 이야기로 잇는 법 (서버·화면 공용)
   · 2026-12-25~26 와디즈 제목·첫 화면을 보고 "말을 거는 방법"만 정리. 문장은 가져오지 않음
   · seen: 제목이나 첫 화면에서 그 방법을 본 프로젝트 번호. 달성률은 후킹만의 결과가 아님 (메이커·광고·혜택이 섞임)
   ============================================================ */
(function (root, make) { const m = make(); if (typeof module === 'object' && module.exports) module.exports = m; else root.Hooks = m; })(typeof self !== 'undefined' ? self : this, () => {
  // arc: 이 후킹에 이어 붙이기 좋은 이야기 줄기 · say: 쓰는 법 · scene: 첫 장면
  const TYPES = {
    ban:   { ko: '하지 마세요', d: '늘 하던 행동을 말려서 "왜?"를 만든다', arc: 'flip', when: '기존 방식을 통째로 대신하는 제품', need: '하지 않아도 되는 이유를 보여줄 장면', say: '금지하는 말 뒤에 바로 무엇인지 보이게 한다. 금지만 있고 제품이 안 보이면 안 된다', scene: '왼쪽에 기존 방식이 실패하는 모습, 오른쪽에 우리 제품이 크게', seen: ['428820', '434921', '434035', '436351', '430801'] },
    ask:   { ko: '겪어봤는지 묻기', d: '고객만 아는 순간을 콕 집어 묻는다', arc: 'pain', when: '매일 겪지만 당연하게 넘긴 불편이 있을 때', need: '그 순간을 찍은 사진이나 짧은 영상', say: '"불편하셨죠?"처럼 넓게 묻지 않는다. 시간·장소·손동작이 보이는 한 순간을 묻는다', scene: '질문 속 순간을 가까이. 얼굴보다 손과 물건', seen: ['423883', '435145', '434082', '436826', '434711', '369304', '435273'] },
    alike: { ko: '정체 바꾸기', d: '모두가 아는 물건에 빗대 크기나 정체를 바꿔 부른다', arc: 'nick', when: '처음 보는 형태이거나 설명이 길어지는 제품', need: '빗댄 모습이 그대로 보이는 사진', say: '"○○를 온몸에 덮는다면"처럼 아는 물건을 엉뚱한 자리에 놓는다. 끝까지 그 비유로 부른다', scene: '빗댄 물건으로 착각할 만큼 비슷하게 연출한 한 장', seen: ['432631', '437571', '428820', '430767', '436212', '391759'] },
    heart: { ko: '비싼 것의 핵심만', d: '이름난 비싼 것에서 딱 한 가지를 떼어 왔다고 말한다', arc: 'price', when: '원래 비싸게 쓰던 것을 낮은 값에 할 수 있을 때', need: '비싼 쪽의 실제 가격과 무엇이 같은지에 대한 근거', say: '값 차이보다 "무엇을 떼어 왔는지"를 먼저 말한다. 다른 브랜드 이름은 쓰지 않는다', scene: '핵심 부분을 갈라서 속을 보여주는 한 장', seen: ['437142', '434150', '380856', '432961', '433677', '433434', '354385'] },
    quote: { ko: '들은 말 그대로', d: '쓰는 사람이 뱉은 한마디로 시작한다', arc: 'person', when: '쓰기 전과 후에 사람의 반응이 달라지는 제품', need: '실제로 들은 말. 지어내면 안 됨', say: '따옴표 안의 말은 입력에 있는 실제 후기나 대화만 쓴다. 다듬더라도 뜻을 바꾸지 않는다', scene: '그 말을 하는 순간의 뒷모습이나 손', seen: ['423883', '435212', '433677'] },
    sound: { ko: '소리·별명', d: '의성어·의태어나 별명을 이름처럼 붙여 입에 남긴다', arc: 'show', when: '움직임이나 소리가 재미있는 제품', need: '그 소리가 나는 순간의 3초 영상', say: '한두 글자를 크게. 별명은 원래 이름이나 쓰임에서 비튼다. 같은 말을 제목·썸네일·본문에 되풀이한다', scene: '소리가 나는 바로 그 순간의 클로즈업', seen: ['435981', '433636', '434921', '433356', '412042', '435969', '432989', '432606', '432347', '429405'] },
    number:{ ko: '낯선 숫자', d: '보통은 세지 않는 것을 세어 보여준다', arc: 'doubt', when: '확인된 숫자가 있고 그게 뜻밖일 때', need: '숫자의 출처와 조건', say: '입력에 있는 숫자만 쓴다. 숫자 뒤에 그래서 무엇이 달라지는지를 한마디로 붙인다', scene: '숫자를 크게, 그 숫자를 눈으로 보여주는 시연을 아래에', seen: ['434711', '354385', '435519', '434467', '426864', '435432', '426638', '433434'] },
    rule:  { ko: '전용 기준 세우기', d: '"○○를 위한 ○○는 달라야 한다"로 고르는 기준을 바꾼다', arc: 'flip', when: '특정 상황 전용이거나 고르는 기준이 다른 제품', need: '왜 달라야 하는지에 대한 이유 두 가지', say: '"A 말고 B" 꼴도 좋다. 기준은 고객이 매장에서 바로 확인할 수 있는 것으로', scene: '제품만 단독으로, 여백을 넓게', seen: ['433636', '430643', '423523', '433356', '433665'] },
    person:{ ko: '한 사람의 순간', d: '만든 사람의 나이·장소·한마디로 시작한다', arc: 'person', when: '만든 사람의 사연이나 이력이 뚜렷할 때', need: '메이커 실물 사진과 실제 이력', say: '큰 꿈보다 작은 순간 하나. 나이와 햇수처럼 확인되는 사실을 넣는다', scene: '만든 사람의 손이나 작업대. 실제 사진만', seen: ['433677', '433539', '433544', '431047', '434258', '430801'] },
    who:   { ko: '딱 너', d: '좁은 한 무리를 별명으로 불러 "내 얘기네"를 만든다', arc: 'pain', when: '유난히 좋아하거나 유난히 힘든 사람이 있는 제품', need: '그 사람들이 실제로 쓰는 말', say: '나이·성별 대신 버릇이나 취향으로 부른다. 부르는 말은 듣는 사람이 기분 나쁘지 않아야 한다', scene: '그 사람의 가방이나 책상처럼 버릇이 보이는 물건들', seen: ['416986', '412042', '432109', '436371', '431047'] },
    self:  { ko: '저절로', d: '사람이 할 일을 물건이 혼자 한다고 주어를 바꾼다', arc: 'scene', when: '손이 덜 가거나 놓기만 하면 되는 제품', need: '손을 뗀 뒤에도 일이 되는 영상', say: '주어를 사람에서 제품이나 반려동물·아이로 바꾼다. "~만 하면"으로 사람이 할 일을 하나만 남긴다', scene: '사람은 다른 일을 하고 제품은 일하는 한 화면', seen: ['435236', '434219', '428868', '420676', '434916', '432676'] },
  };
  const DEF = { home: ['ban', 'sound', 'alike'], tech: ['self', 'heart', 'number'], beauty: ['ask', 'rule', 'number'], food: ['who', 'person', 'ask'], fashion: ['person', 'heart', 'rule'], kids: ['ask', 'sound', 'quote'], book: ['person', 'number', 'who'], sports: ['ask', 'alike', 'sound'], etc: ['ask', 'alike', 'heart'] };
  const S = v => String(v == null ? '' : v).trim(), cut = (t, n) => { t = S(t).replace(/\s+/g, ' '); if (t.length <= n) return t; const c = t.slice(0, n), i = c.lastIndexOf(' '); return (i > n * .5 ? c.slice(0, i) : c).replace(/[,.·]$/, ''); };
  // 받침에 맞는 조사
  const josa = (w, a, b) => { const c = S(w).replace(/[^가-힣0-9A-Za-z]/g, '').slice(-1), k = c.charCodeAt(0); return w + (k >= 0xAC00 && k <= 0xD7A3 ? ((k - 0xAC00) % 28 ? a : b) : /[013678LMNR]/i.test(c) ? a : b); };
  // 가진 자료로 어울리는 유형을 점수순으로. 이야기 줄기가 겹치지 않는 3개
  function pick(b, cat, skip = []) {
    const t = k => S(b && b[k]), L = DEF[String(cat || '').split('/')[0]] || DEF.etc, sc = {}, why = {}, up = (k, n, w) => { sc[k] = (sc[k] || 0) + n; (why[k] = why[k] || []).push(w); };
    L.forEach((k, i) => up(k, 2.6 - i * .5, '이 종류에서 쓰기 좋은 방법이에요')); up('who', .3, '쓰는 사람을 좁히면 바로 와닿아요'); up('alike', .35, '설명 없이 그림이 그려져요');
    if (t('rival').length > 8) { up('ask', 1.3, '기존 제품의 불편을 구체적으로 적어주셨어요'); up('ban', 1, '대신할 기존 방식이 분명해요'); } if (/\d+\s*(시간|분|초|회|배|도|kg|g|겹|단계|번)/.test(t('proof') + t('features'))) up('number', 1.3, '확인된 숫자가 있어요');
    if (t('making').length > 30 || /\d+\s*년/.test(t('maker'))) up('person', 1.3, '만든 이야기와 이력이 있어요'); if (t('reviews').length > 10) up('quote', 1.7, '실제 후기가 있어요'); if (/자동|알아서|혼자|놓기만|꽂기만|원터치|한\s*번에/.test(t('features'))) up('self', 1.1, '손이 덜 가는 제품이에요'); if (/원\b|만원|명품|호텔|전문|매장|병원/.test(t('rival') + t('memo'))) up('heart', .9, '비교할 비싼 선택지가 있어요'); if (/전용|위한/.test(t('features') + t('type'))) up('rule', .9, '쓰임이 정해진 제품이에요');
    const O = Object.keys(sc).filter(k => !skip.includes(k)).sort((a, c) => sc[c] - sc[a]), out = []; for (const k of O) if (out.length < 3 && !out.some(x => TYPES[x].arc === TYPES[k].arc)) out.push(k); for (const k of [...O, ...Object.keys(TYPES)]) if (out.length < 3 && !out.includes(k) && !skip.includes(k)) out.push(k);
    return out.map(k => ({ k, why: (why[k] || ['지금까지와 다른 방법이에요']).slice(-1)[0] }));
  }
  // AI 없이 쓰는 초안. 모르는 자리는 [ ]로 비움
  function draft(k, b, why = '') {
    const T = (S(b.type) || S(b.name) || '제품').split(/\s+/).slice(-1)[0].slice(0, 12), F = S(b.features).split(/[,\n·]/).map(S).filter(Boolean), f = cut(F[0] || '[가장 큰 장점]', 16), r = cut(S(b.rival).split(/[,.\n]/)[0], 20), ns = (S(b.proof) + ' ' + S(b.features)).match(/\d[\d,.]*\s*(?:시간|분|초|회|배|도|kg|g|겹|단계|번|년|개월|%)/g) || [], n = ns.find(x => /시간|회|번|겹|년|개월/.test(x)) || ns[0] || '', w = cut(S(b.target).split(/[.\n]/)[0], 20), q = cut(S(b.reviews).split(/[.\n]/)[0].replace(/["“”]/g, ''), 22), mk = cut(S(b.making).split(/[.\n]/)[0], 26), pv = cut(b.proof, 44);
    const X = {
      ban: [r || `쓰던 ${T}`, `쓰던 ${josa(T, '은', '는')}\n**이제 꺼내지 마세요**`, `${f}. 그거면 됩니다`], ask: ['혹시, 이런 적 있으세요?', r ? `**${r}**\n그 순간` : '[시간·장소가 보이는 불편한 순간]', `그래서 ${f}부터 바꿨어요`], alike: [`${T}인 줄 아셨죠?`, `${T}보다는\n**[모두가 아는 물건]**에 가깝습니다`, f], heart: [`비싼 ${T}에서`, `**${f}**\n그것만 꺼내 왔습니다`, '[비싼 쪽 가격] 대신 [우리 가격]'], quote: ['써 본 분이 먼저 한 말', q ? `"${q}"` : '"[실제로 들은 한마디]"', f], sound: ['딱 한 번이면', `**[소리나 의태어]**\n끝나는 ${T}`, f], number: ['세어 봤습니다', n ? `**${n}**\n그동안 벌어지는 일` : '**[확인된 숫자]**\n그동안 벌어지는 일', pv || f], rule: ['고르는 기준부터', `[특정 상황]을 위한 ${josa(T, '은', '는')}\n**달라야 합니다**`, f], person: [cut(b.maker, 16) || '[만든 사람 한 줄]', mk ? `**${mk}**` : '**[한 순간의 이야기]**', '그래서 직접 만들었습니다'], who: ['딱 이런 분께', `**${w || '[버릇이나 취향으로 부르는 말]'}**`, `${f}. 이유가 있습니다`], self: ['손은 떼셔도 됩니다', `**${f}**\n나머지는 알아서`, `[딱 하나 할 일]만 하면 끝`],
    }[k], z = TYPES[k];
    return hook({ type: k, small: X[0], big: X[1], sub: X[2], next: [], thumbSmall: X[0], thumbBig: cut(X[1].replace(/\*\*/g, '').split('\n').sort((a, c) => a.length - c.length)[0], 12), scene: z.scene, why: why || z.when, need: z.need });
  }
  const str = (v, n) => typeof v === 'string' ? v.trim().slice(0, n) : '';
  function hook(x) { x = x || {}; const k = TYPES[x.type] ? x.type : 'ask'; return { k, small: str(x.small, 60), big: str(x.big, 90), sub: str(x.sub, 120), next: (Array.isArray(x.next) ? x.next : []).slice(0, 3).map(n => str(n, 120)).filter(Boolean), thumbSmall: str(x.thumbSmall, 40), thumbBig: str(x.thumbBig, 30), scene: str(x.scene, 240), why: str(x.why, 200), need: str(x.need, 120) }; }
  // AI 답 정리: 같은 유형이 겹치면 초안으로 채워 항상 서로 다른 3안
  function normalize(d, b, cat, skip) { const out = []; for (const x of (d && Array.isArray(d.hooks) ? d.hooks : [])) { if (!x || !TYPES[x.type] || !str(x.big, 90) || out.some(o => o.k === x.type)) continue; out.push(hook(x)); if (out.length > 2) break; } if (!out.length) throw new Error('후킹 문장을 읽지 못했어요. 다시 눌러주세요'); for (const p of pick(b, cat, [...(skip || []), ...out.map(o => o.k)])) if (out.length < 3) out.push(draft(p.k, b, p.why)); return out; }
  const drafts = (b, cat, skip) => pick(b, cat, skip).map(p => draft(p.k, b, p.why));

  const RULES = `첫 문장 원칙:
- 첫 화면 세 줄은 이어서 읽힌다: small(여는 말 20자 이내) → big(가장 센 한마디. 두 줄까지, 24자 안팎. 강조할 말 하나만 **별표**) → sub(그래서 무엇인지. 30자 이내).
- 세 줄만 보고 무슨 물건인지 알아야 한다. 분위기만 있는 문장("포근한 겨울 하나" 같은)은 쓰지 않는다. 제품 설명만 있는 문장도 쓰지 않는다.
- 이 제품에서만 할 수 있는 말을 쓴다. 제품 이름을 다른 제품으로 바꿔도 말이 되면 버리고 다시 쓴다.
- 고객이 실제로 쓰는 말, 의태어, 별명, 뜻밖의 동사를 겁내지 않는다. 과감하게 쓴다. 표현이 센지는 뒤에서 따로 표시하니 미리 순하게 만들지 않는다.
- 남의 프로젝트 문장이나 유명 광고 문구를 가져오지 않는다.`;
  const SHAPE = '{"hooks":[{"type":"","small":"","big":"","sub":"","next":["","",""],"thumbSmall":"","thumbBig":"","scene":"","why":"","need":""}]}';
  function prompt(b, cat, o) {   // o: { data, truth, catBrief, skip, want, photos }
    const P = pick(b, cat, o.skip), rest = Object.keys(TYPES).filter(k => !P.some(p => p.k === k) && !(o.skip || []).includes(k));
    return `당신은 한국에서 가장 많이 팔리는 펀딩·상세페이지의 첫 문장을 쓰는 카피라이터다. 아래 제품의 "첫 도입 후킹" 3안을 만든다. JSON 객체 하나로만 답한다. 모양은 ${SHAPE}

${o.truth}

방법 (type 은 아래 영어 이름 중에서. 3안은 서로 다른 type):
${[...P.map(p => p.k), ...rest].map((k, i) => `- ${k} = ${TYPES[k].ko}: ${TYPES[k].d}. ${TYPES[k].say}. 맞는 때: ${TYPES[k].when}${i < 3 ? ' ← 이 자료에 어울려 보임' : ''}`).join('\n')}

${RULES}

칸 설명:
- next: 이 첫 화면 다음 세 화면에서 이어 갈 말. 각각 40자 이내. 앞 말에 바로 대답하듯 이어진다.
- thumbSmall, thumbBig: 목록 썸네일에 얹을 말. 각각 16자, 12자 이내.
- scene: 첫 화면 사진. 장소, 제품 상태, 사람 유무, 구도까지 한 문장. 사진 안에 글자를 넣지 않는다.
- why: 고객사에게 설명할 이유. 이 제품의 어떤 자료 때문에 이 방법이 먹히는지 한 문장. 매출이나 달성률을 약속하지 않는다.
- need: 이 안을 쓰려면 꼭 확인하거나 찍어야 할 것 하나.
${o.want ? `요청: ${S(o.want).slice(0, 300)}\n` : ''}${o.catBrief || ''}
첨부 사진: ${o.photos || '없음'}

<입력>
${o.data}
</입력>`;
  }
  // 고른 후킹을 기획 지시문에 넣는 말
  function brief(h) {
    const z = TYPES[h.k];
    return `고객이 고른 첫 후킹 (바꾸지 않는다):
- 방법: ${z.ko}. ${z.d}
- 첫 화면(hero): eyebrow="${h.small}", headline="${h.big.replace(/\n/g, ' ')}", body="${h.sub}". 이 문장을 그대로 쓴다.
- 첫 장면: ${h.scene || z.scene}
${h.next.length ? `- 바로 다음 화면들은 이 말로 이어 간다: ${h.next.map((n, i) => `${i + 2}번째 "${n}"`).join(' / ')}. 말투와 비유를 유지하며 다듬는다.\n` : ''}- 첫 화면에서 만든 궁금증은 두세 섹션 안에 답한다. 첫 화면에 쓴 핵심 낱말을 중간에 한 번, 마지막 설득 섹션에서 한 번 다시 불러 처음과 끝이 이어지게 한다.
- hooks 와 titles, thumbs 도 이 후킹과 같은 낱말로 맞춘다.`;
  }
  return { TYPES, DEF, pick, draft, drafts, hook, normalize, prompt, brief, josa };
});
