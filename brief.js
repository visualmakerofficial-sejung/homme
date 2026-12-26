/* ============================================================
   brief.js — 촬영기획서 → 컷 목록 (연출 스튜디오 A · 화면·서버 테스트 공용, 무료)
   · 표(워드·CSV·엑셀에서 복사·md), "컷 1 / 목적: …" 묶음, 한 줄에 한 컷인 글을 읽음. AI 를 부르지 않음
   · 기획서에 없는 항목은 채우지 않고 비워 둠 (화면이 "자료 필요"로 보여줌)
   · 분류: ai 생성 가능 · shoot 실제 촬영 필요 · ask 확인 필요. 이유를 항상 같이 돌려줌
   · 오류 학습 규칙(guard.js)이 기획서보다 먼저. 부딪힌 말은 빼고, 무엇을 왜 막았는지 남김
   ============================================================ */
(function (root, make) { const node = typeof module === 'object' && module.exports, m = make(node ? require('./guard.js') : root.Guard); if (node) module.exports = m; else root.Brief = m; })(typeof self !== 'undefined' ? self : this, Guard => {
  const S = v => String(v == null ? '' : v).replace(/\u00a0/g, ' ').trim(), MAX = 120;
  const FIELDS = [['purpose', '컷 목적'], ['scene', '장면'], ['comp', '구도'], ['bg', '배경'], ['props', '소품'], ['ratio', '비율'], ['ban', '금지 사항']], MUST = ['purpose', 'comp', 'bg', 'props', 'ratio', 'ban'];
  // 항목 이름 → 칸. 위에서부터 먼저 맞는 것
  const LABEL = [['no', /^(?:컷\s*)?(?:번호|no\.?|순번|순서|#)$/i], ['mark', /구분|제작\s*(?:방식|방법)|촬영\s*(?:방식|여부|구분)|이미지\s*(?:종류|구분|유형)|분류|담당/], ['ban', /금지|주의|피할|피해야|하지\s*말|넣지\s*말|빼야|제외/], ['ratio', /비율|규격|이미지\s*크기|사이즈|해상도/], ['purpose', /목적|역할|의도|전할\s*말|메시지|말할\s*것/], ['comp', /구도|앵글|각도|카메라|프레이밍|프레임|샷|거리/], ['bg', /배경|장소|공간|로케|촬영지|무대/], ['props', /소품|오브제|스타일링|준비물|함께\s*놓/], ['light', /조명|빛|광원|톤/], ['model', /모델|인물|출연|손\s*모델/], ['scene', /장면|이미지|촬영\s*(?:내용|컷)|필요한\s*(?:사진|이미지|컷)|내용|설명|묘사|연출|상세/], ['t', /단락|섹션|파트|컷\s*(?:명|이름|제목)|제목|^컷$|이름|위치/]];
  const keyOf = t => { t = S(t).replace(/^[\s*#•·\-–\[(【]+|[\s*\])】:：]+$/g, ''); if (!t || t.length > 16) return ''; const h = LABEL.find(([, re]) => re.test(t)); return h ? h[0] : ''; };
  const HEAD = /^\s*(?:#{1,6}\s*)?(?:[\[【(<]\s*)?(?:(?:컷|cut|씬|scene|단락|섹션|s#|c#|#)\s*[-.]?\s*(\d{1,3})|(\d{1,3})\s*(?:번\s*)?(?:컷|단락|번째\s*(?:컷|단락))|(\d{1,3})\s*[.)]\s)\s*(?:[\]】)>]\s*)?[.:：)\-–—|]*\s*(.*)$/i, NONE = /^(?:없음|없다|해당\s*없음|-+|x|미정|추후.*|tbd|확인\s*(?:중|필요))$/i;
  const RATIO = /(\d{1,2})\s*[:：×x]\s*(\d{1,2})(?!\d)/, ratioOf = t => { const m = RATIO.exec(S(t)); if (m && +m[1] && +m[2] && +m[1] <= 21 && +m[2] <= 21) return `${+m[1]}:${+m[2]}`; return /정사각|정방형/.test(t) ? '1:1' : ''; };
  let seq = 0; const blank = o => ({ id: 'c' + Date.now().toString(36) + (++seq).toString(36), t: '', purpose: '', scene: '', comp: '', bg: '', props: '', ratio: '', ban: '', light: '', model: '', mark: '', set: '', ...o });
  const add = (c, k, v) => { v = S(v); if (!v || k === 'no' || k === 't' && /^\d{1,3}$/.test(v)) return; if (NONE.test(v)) { if (/^없|해당/.test(v) && ['props', 'ban'].includes(k)) c[k] = '없음'; return; } c[k] = c[k] && !c[k].includes(v) ? c[k] + (k === 't' ? ' ' : ', ') + v : c[k] || v; };
  const fin = c => { if (!c.ratio) { const r = ratioOf([c.comp, c.scene, c.t].join(' ')); if (['1:1', '4:5', '5:4', '3:4', '4:3', '2:3', '3:2', '9:16', '16:9', '21:9'].includes(r)) c.ratio = r; } else c.ratio = ratioOf(c.ratio) || c.ratio; ['t', 'purpose', 'scene', 'comp', 'bg', 'props', 'ratio', 'ban', 'light', 'model', 'mark'].forEach(k => { c[k] = S(c[k]).slice(0, k === 't' ? 80 : 400); }); if (!c.t) c.t = (c.purpose || c.scene || '').split(/[.,\n]/)[0].slice(0, 30); return c; };
  // 한 줄에 다 적은 컷: 쉼표로 나눠 낱말로 짝지음. 어디인지 모르는 말은 장면에 그대로 둠
  const PART = [['ban', /금지|넣지\s*말|빼고|없이|안\s*됨|제외/], ['ratio', /\d\s*[:：]\s*\d|정사각|비율/], ['comp', /정면|측면|사선|탑\s*뷰|탑뷰|부감|로우\s*앵글|하이\s*앵글|눈높이|클로즈업|접사|풀샷|미디엄|위에서|구도|앵글|샷\b|비스듬/], ['bg', /배경|침실|거실|주방|부엌|책상|욕실|카페|사무실|야외|테이블|바닥|선반|협탁|벽|창가|스튜디오/], ['props', /소품|머그|책(?!상)|노트|화분|커튼|조명\s*소품|꽃|쿠션|러그|안경|이불|아치|구체|단상/], ['light', /조명|자연광|역광|빛/]];
  function loose(c, t) { S(t).split(/\s*[,/|;]\s*|\.\s+/).map(S).filter(Boolean).forEach(x => { const h = PART.find(([k, re]) => re.test(x)); add(c, h ? h[0] : 'scene', x); if (h && h[0] === 'comp' && PART[3][1].test(x)) add(c, 'bg', x); if (!c.t) c.t = x.slice(0, 30); }); return c; }

  function table(lines) {   // 탭이나 | 로 나뉜 표. 칸 안의 줄바꿈은 앞 칸에 이어 붙임
    const R = lines.map(l => l.includes('\t') ? l.split('\t') : /^\s*\|.*\|\s*$/.test(l) ? l.trim().slice(1, -1).split('|') : [l]); const cuts = []; let H = null, row = null, title = '';
    const out = () => { if (!row || !H) return; const c = blank({}); row.forEach((v, i) => { const k = H[i]; if (k) add(c, k, v.replace(/\n+/g, k === 't' ? ' ' : ', ')); else if (H.length > i && S(v)) add(c, 'scene', v); }); if (c.t && /^\d{1,3}$/.test(c.t)) c.t = ''; if (FIELDS.some(([k]) => c[k]) || c.mark) { if (title && !c.t) c.t = title; cuts.push(fin(c)); } row = null; };
    for (const r of R) {
      if (r.every(x => /^[\s:\-–—]*$/.test(x))) continue; const ks = r.map(keyOf); if (r.length > 2 && ks.filter(Boolean).length >= 2 && new Set(ks.filter(Boolean)).size >= 2 && r.every(x => S(x).length <= 20)) { out(); H = ks; continue; } if (!H) continue;
      if (row && row.length < H.length) { row[row.length - 1] += '\n' + r[0]; row.push(...r.slice(1)); } else if (r.length > 1) { out(); row = r.slice(); } else if (row) row[row.length - 1] += '\n' + r[0]; if (row && row.length > H.length) { row[H.length - 1] = row.slice(H.length - 1).join(' '); row.length = H.length; }
    } out(); return cuts;
  }
  function blocks(lines) {   // "컷 1. 첫 화면" 아래에 "목적: …"
    const cuts = [], un = []; let c = null, k = '', labeled = 0; const flush = () => { if (c) cuts.push(c); c = null; k = ''; };
    for (const l0 of lines) {
      const l = S(l0.replace(/\t+/g, ': ').replace(/\*\*/g, '')); if (!l || /^[-=_*]{3,}$/.test(l)) continue; const m = /^[\s•·*\-–]*([^:：]{1,16}?)\s*[:：]\s*(.*)$/.exec(l), lk = m && !/^\d+$/.test(S(m[1])) ? keyOf(m[1]) : '', hd = HEAD.exec(l);
      if (hd && !(lk && !/^(?:컷|cut|단락|섹션)/i.test(S(m[1])))) { flush(); c = blank({ rest: hd[4] || '' }); continue; }
      if (lk) { if (lk === 't' && c && (c.t || c.rest) || !c || c[lk] && labeled && lk === 'purpose' && cuts.length === 0 && !c.rest) { flush(); c = blank({}); } add(c, lk, m[2]); k = lk; labeled++; continue; }
      const only = keyOf(l); if (c && only && l.length <= 12) { k = only; labeled++; continue; } if (!c) { un.push(l); continue; } if (k) add(c, k, l.replace(/^[•·*\-–]\s*/, '')); else c.rest += (c.rest ? ', ' : '') + l;
    } flush();
    cuts.forEach(x => { const r = S(x.rest); delete x.rest; const has = FIELDS.some(([q]) => x[q]); if (r && has) { if (!x.t) x.t = r.length <= 60 ? r : r.slice(0, 60); if (r.length > 60) add(x, 'scene', r); } else if (r) { const h = /^([^,:：|]{1,24})\s*[:：|\-–—]\s+(.+)$/.exec(r); if (h) { x.t = S(h[1]); loose(x, h[2]); } else loose(x, r); } fin(x); });
    return { cuts: cuts.filter(x => FIELDS.some(([q]) => x[q]) || x.t), un };
  }
  /* 돌려주는 값: { cuts, un: [컷으로 못 읽은 줄], how: 표|묶음|한 줄 } */
  function parse(raw) {
    const lines = String(raw || '').replace(/\r\n?/g, '\n').slice(0, 300000).split('\n'); const T = table(lines); if (T.length) return { cuts: T.slice(0, MAX), un: [], how: '표', over: Math.max(0, T.length - MAX) };
    const B = blocks(lines); if (B.cuts.length) return { cuts: B.cuts.slice(0, MAX), un: B.un, how: '묶음', over: Math.max(0, B.cuts.length - MAX) };
    const L = lines.map(l => S(l.replace(/^\s*[•·*\-–]\s*/, ''))).filter(l => l.length > 7 && /[,/]/.test(l) && PART.filter(([, re]) => re.test(l)).length >= 2); return { cuts: L.slice(0, MAX).map(l => fin(loose(blank({}), l))), un: L.length ? [] : lines.map(S).filter(Boolean).slice(0, 20), how: '한 줄', over: Math.max(0, L.length - MAX) };
  }

  /* ---------- 오류 학습 규칙과 부딪히는 말 ---------- */
  const words = { prop: Guard.BAN_KO.prop, effect: Guard.BAN_KO.fx }, esc = t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), NEG = /없이|없는|없고|금지|빼고|말\s*것|안\s*(?:보이|나오|넣)|제외|\b(?:no|without|never)\b/i;
  const RULES = [['prop', new RegExp(`${words.prop.map(esc).join('|')}|원형\\s*단|포디움|좌대|기하\\s*(?:도형|구조|블록)|기하학\\S*\\s*(?:도형|오브제)`, 'g')], ['effect', new RegExp(`${words.effect.map(esc).join('|')}|스모크|드라이\\s*아이스|김이\\s*(?:나|오르)\\S*|스파크|파티클|빛\\s*(?:번짐|줄기)|글로우\\s*효과|물보라`, 'g')],
    ['digits', /\d{1,2}\s*:\s*\d{2}(?!\s*비율)|(?:화면|시계|디스플레이|액정)\S*\s*(?:에|의)?\s*(?:현재\s*)?(?:숫자|시간|시각|글자|아이콘|배터리|퍼센트|UI|날짜)[^,.\n]{0,12}|(?:숫자|시각|시간|날짜|배터리\s*표시|충전\s*표시)\S*\s*(?:켜|보이|표시|나오|뜨)[^,.\n]{0,8}|화면\s*(?:켠|켜진|켜고|ON)[^,.\n]{0,8}/gi],
    ['cradle', /(?:휴대폰|스마트폰|핸드폰|폰|워치|이어폰|버즈|기기)\S*\s*(?:[^,.\n]{0,8})?(?:빼|없이|없는|제거|치우|내려놓|들어\s*올)\S*|(?:빈|비어\s*있는|비운)\s*(?:거치대|충전대|충전기|크래들|스탠드|패드|독)|(?:거치대|충전기|스테이션|제품)만\s*(?:단독|보이|나오)\S*/g],
    ['angle', /탑\s*뷰|부감|항공\s*샷|바로\s*위에서|위에서\s*(?:내려|똑바로|본|수직)\S*|뒷면|뒤에서\s*본\S*|바닥면|밑면/g]];
  const TXT = ['scene', 'comp', 'bg', 'props', 'light', 'model', 'purpose', 't'];
  // → [{ type, word, field, act: 'strip' 빼고 만듦 | 'stop' 만들지 않음, m }]
  function clash(c, G = {}) {
    const out = [], seen = new Set(); TXT.forEach(f => S(c[f]).split(/[,\n.;]+/).forEach(part => RULES.forEach(([type, re]) => { re.lastIndex = 0; for (const m of part.matchAll(re)) { const w = S(m[0]); if (type !== 'cradle' && NEG.test(part)) continue; if (type === 'digits' && ratioOf(w) && !/화면|시계|숫자|시각/.test(part)) continue; if (type === 'angle' && G.top && !/뒷면|뒤에서|바닥면|밑면/.test(w)) continue; if (type === 'cradle' && !(G.hold || !G.n && !G.known)) continue; const id = type + w; if (seen.has(id)) continue; seen.add(id);
      const stop = type === 'cradle' || type === 'angle', ko = Guard.ERR[type].ko; out.push({ type, word: w, field: f, act: stop ? 'stop' : 'strip', m: { prop: `금지 소품 "${w}": AI 느낌이 나서 이 컷에서 뺐어요`, effect: `금지 효과 "${w}": 이 컷에서 뺐어요`, digits: `"${w}": 화면 숫자·글자는 지어내서 못 넣어요. 화면은 끈 상태로 만들고 실제 화면은 나중에 합성해요`, cradle: `"${w}": 기기를 빼면 거치대 모양을 지어내서 막았어요. 기기 없이 찍은 사진이 있어야 해요`, angle: `"${w}": 그 각도 사진이 없으면 안 보이는 면을 지어내서 막았어요` }[type], ko }); } }))); return out;
  }
  const EVID = [[/구성품|패키지|언박싱|상자\s*(?:안|속)|들어\s*있는\s*것/, '받는 물건과 똑같아야 해서 실제 사진이 증거예요'], [/인증|성적서|시험|특허증|수상|상장/, '인증과 시험은 원본 사진이나 스캔만 써야 해요'], [/크기\s*(?:비교|확인|를)|실측|줄자|치수|무게\s*(?:측정|재)|손에\s*(?:쥔|든)\s*크기/, '크기는 실제로 재서 찍어야 믿을 수 있어요'], [/작동|시연|실험|테스트|충전\s*(?:되는|속도|확인|표시)|실제\s*(?:화면|구동|사용)|전\s*[·/]?\s*후\s*비교|비포|before/i, '기능을 증명하는 장면이라 실제로 찍어야 해요'], [/포트|단자|버튼\s*(?:위치|조작)|이음매|마감\s*(?:확인|디테일)|라벨\s*(?:글자|확대)|질감\s*확인/, '실물의 세부 모양이 증거라서 AI가 지어내면 안 돼요'], [/후기|리뷰|구매자/, '후기 사진은 실제 사진만 돼요'], [/메이커|대표님|대표\s*(?:얼굴|인물|소개)|창업자|팀\s*(?:사진|원)|작업실|공장|제작\s*과정|시제품/, '실제 사람과 장소라서 AI로 만들면 안 돼요']];
  const MOOD = /라이프\s*스타일|분위기|무드|감성|연출|히어로|대표\s*(?:컷|이미지)|메인\s*(?:컷|비주얼)|첫\s*화면|침실|거실|주방|책상|욕실|카페|창가|야외|일상|아침|저녁|밤|공감|상상|배경\s*컷|공간/, DESIGN = /비교표|인포그래픽|가격표|도표|그래프|아이콘|(?:^|[^대])표\s*(?:이미지|디자인)|텍스트\s*(?:만|컷|이미지)|글자만|타이포|배너\s*문구/, REAL = /실사|실제\s*촬영|직접\s*촬영|촬영\s*필수|스튜디오\s*촬영|현장/, AI = /\bAI\b|생성|힉스필드|나노\s*바나나|합성|렌더/i, TOUCH = /들고|드는|쥐|손에|꺼내|올려\s*놓|옮기|눕/;
  // G: Guard.detect 결과 (사진이 없으면 n 0) · log: 학습 기록
  function judge(c, G = {}, log) {
    const hits = clash(c, G), stop = hits.filter(h => h.act === 'stop'), all = TXT.map(f => c[f]).join(' '), ev = EVID.find(([re]) => re.test(all)), real = REAL.test(c.mark) && !AI.test(c.mark), ai = AI.test(c.mark) && !REAL.test(c.mark), past = Guard.past ? Guard.past(log, G).filter(p => hits.some(h => h.type === p.type)) : [], R = (k, why, src) => ({ k, why, src, hits, past, lock: stop.length > 0 });
    if (stop.length && ev) return R('shoot', ev[1], '증거 컷');
    if (stop.length) return R('shoot', stop[0].type === 'cradle' ? '기기를 빼거나 옮기는 컷이라 AI로 만들면 거치대를 지어내요' : '그 각도로 찍은 사진이 없어서 AI가 안 보이는 면을 지어내요', '오류 학습 규칙');
    if (c.set === 'ai' || c.set === 'shoot') return R(c.set, c.set === 'ai' ? '직접 "생성 가능"으로 골랐어요' : '직접 "실제 촬영"으로 골랐어요', '직접 고름');
    if (real) return R('shoot', `기획서 구분이 "${c.mark}"로 되어 있어요`, '기획서'); if (ev && (ai || MOOD.test(c.purpose + ' ' + c.mark))) return R('ask', `${ev[1]}. 그런데 기획서에는 ${ai ? `"${c.mark}"` : '연출컷처럼'} 적혀 있어요. 어느 쪽인지 골라 주세요`, '확인 필요'); if (ev) return R('shoot', ev[1], '증거 컷');
    if (/제품\S*\s*(?:이|은|을)?\s*(?:나오지|안\s*나오|안\s*보이|보이지|빼|없이|넣지)/.test(`${all} ${c.ban}`)) return R('ask', '제품이 안 나오는 컷인데, 이 화면은 제품을 넣어서만 만들어요. 직접 찍을지, 제품을 넣어 만들지 골라 주세요', '확인 필요');
    if (DESIGN.test(all)) return R('ask', '표나 글자가 주인공이라 사진이 아니라 디자인에서 만들 컷 같아요. 맞는지 확인해 주세요', '확인 필요'); if (G.ask && TOUCH.test(all)) return R('ask', '제품에 기기를 올려 쓰는지 먼저 확인해야 해요. 위 입력 확인 칸에서 골라 주세요', '확인 필요');
    if (![c.scene, c.comp, c.bg].some(S)) return R('ask', '장면, 구도, 배경이 모두 비어 있어서 정할 수 없어요', '확인 필요'); if (ai) return R('ai', `기획서 구분이 "${c.mark}"로 되어 있고, 증거가 필요한 컷이 아니에요`, '기획서'); if (MOOD.test(all)) return R('ai', '분위기와 사용 장면을 보여주는 연출컷이에요', '연출 컷');
    return R('ask', '연출컷인지 실물을 증명하는 컷인지 기획서만으로는 알 수 없어요', '확인 필요');
  }
  // 막힌 말을 뺀 글. 비면 빈칸
  function safe(c, G) { const o = { ...c }, H = clash(c, G); H.forEach(h => { TXT.forEach(f => { o[f] = (S(o[f]).match(/[^,\n.;]+[,\n.;]?/g) || []).map(p => p.includes(h.word) ? (f === 'props' || h.type === 'digits' || p.length < h.word.length + 8 ? '' : p.replace(h.word, '')) : p).join('').replace(/^[\s,]+|[\s,]+$/g, ''); }); }); return o; }
  const missing = c => MUST.filter(k => !S(c[k])), ko = k => (FIELDS.find(f => f[0] === k) || [])[1] || k;
  const KO = { ai: '생성 가능', shoot: '실제 촬영 필요', ask: '확인 필요' };
  function toMd(cuts, G, log, o = {}) { const J = cuts.map(c => ({ c, j: judge(c, G, log) })); return [`# ${o.name || '제품'} 촬영기획서`, '', o.date || '', '', ...['shoot', 'ai', 'ask'].filter(k => !o.only || o.only === k).flatMap(k => { const L = J.filter(x => x.j.k === k); return L.length ? [`## ${KO[k]} ${L.length}컷`, '', ...L.flatMap(({ c, j }) => [`### 컷 ${cuts.indexOf(c) + 1}. ${c.t || '이름 없음'}`, ...FIELDS.map(([f, n]) => `- ${n}: ${S(c[f]).replace(/\n/g, ' ') || '자료 필요'}`), ...(c.light ? [`- 조명: ${c.light}`] : []), ...(c.model ? [`- 모델: ${c.model}`] : []), `- 구분: ${KO[k]} (${j.why})`, ...j.hits.map(h => `- 규칙으로 막음: ${h.m}`), ''])] : []; })].join('\n'); }
  const SAMPLE = `컷\t단락\t컷 목적\t장면\t구도\t배경\t소품\t비율\t금지 사항\n1\t첫 화면\t대표 이미지로 시선 잡기\t침대 옆 협탁 위에 놓인 충전 스테이션\t정면에서 살짝 위\t밤의 침실\t책 한 권, 아치형 오브제\t4:5\t글자 넣지 않기\n2\t공감\t선이 엉킨 불편 보여주기\t바닥에 엉킨 케이블\t눈높이\t거실 바닥\t케이블 3개\t4:5\t우리 제품 나오지 않기\n3\t시계 기능\t밤에도 보이는 시계 분위기\t시계 화면에 14:55 표시\t정면 클로즈업\t어두운 침실\t없음\t1:1\t\n4\t거치대 구조\t접히는 부분 보여주기\t휴대폰을 뺀 빈 거치대\t측면\t흰 배경\t\t4:5\t로고 가리기\n5\t구성품\t받는 물건 확인\t상자 안 구성품 모두 펼치기\t위에서 똑바로\t흰 바탕\t없음\t1:1\t구성품이 아닌 것 놓지 않기\n6\t마무리\t아침 분위기\t연기가 은은하게 깔린 책상\t사선\t창가 책상\t머그\t16:9\t`;
  return { FIELDS, MUST, KO, parse, clash, judge, safe, missing, ko, blank, ratioOf, toMd, SAMPLE, MAX };
});
