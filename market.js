/* ============================================================
   market.js — 구매(펀딩) 결정에 필요한 단락 (서버 테스트·화면 공용)
   · 1단계 입력칸 하나 = 단락 한 줄. 한 번 적으면 일반몰·와디즈 단락에 같이 들어감
   · 비어 있는 값은 추정하지 않고 [자료 필요: …] 로 두고, 검수가 "꼭 고치기"로 막음
   · 할인율은 판매가와 할인가가 둘 다 숫자일 때만 계산. 후기는 1단계에 적은 실제 후기만
   · 단락에는 마지막으로 자동으로 넣은 값(s.ma)을 남겨서, 사람이 고친 글은 덮어쓰지 않음
   ============================================================ */
(function (root, make) { const node = typeof module === 'object' && module.exports, m = make(node ? require('./wadiz.js') : root.Wadiz); if (node) module.exports = m; else root.Market = m; })(typeof self !== 'undefined' ? self : this, W => {
  const N = t => `[자료 필요: ${t}]`, NEED = /\[(?:자료|확인) 필요/, S = v => String(v == null ? '' : v).trim(), L = v => Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : [], plain = t => S(t).replace(/\*\*/g, '');
  const TYPE = { cert: 'proof', parts: 'package', rev: 'review', price: 'price', care: 'notice', why: 'why', rwset: 'rwset', reward: 'reward', ship: 'ship', maker: 'maker', caution: 'faq', cta: 'cta', event: 'event', info: 'spec', refund: 'notice' };
  const KEYS = { shop: ['cert', 'parts', 'rev', 'price', 'care', 'cta'], wadiz: ['why', 'rwset', 'reward', 'ship', 'maker', 'caution', 'cta'] };
  // 3층 구조(plan.struct 2)로 만든 기획의 하단 고정 세트. 예전 기획은 KEYS 그대로라 갑자기 '빠진 단락'이 생기지 않음
  const FULL = { shop: ['cert', 'parts', 'rev', 'price', 'info', 'care', 'cta'], wadiz: ['event', 'rwset', 'reward', 'info', 'maker', 'why', 'ship', 'caution', 'refund', 'cta'] }, is2 = p => !!p && p.struct === 2, keys = p => (is2(p) ? FULL : KEYS)[p.mode] || KEYS.shop;
  const NAME = { cert: '근거·인증', parts: '구성품', rev: '실제 후기', price: '가격·혜택', care: '배송·교환·AS', why: '펀딩 이유', rwset: '리워드 구성표', reward: '가격·얼리버드', ship: '배송 일정', maker: '메이커 소개', caution: '주의사항·FAQ', cta: '마무리', event: '알림신청 이벤트', info: '제품 정보고시', refund: '환불 안내' };
  const AFTER = { wadiz: ['choose', 'event'] };   // 와디즈에서 가격 바로 뒤에 두는 단락
  const keyOf = (s, mode) => s.mk || s.lay3 && s.pk !== 'cert' ? s.mk || '' : Object.keys(TYPE).find(k => TYPE[k] === s.type && (KEYS[mode].includes(k) || mode === 'wadiz' && ['cert', 'parts', 'rev'].includes(k))) || '';
  const na = (b, k) => !!(b.na && b.na[k]);
  /* ---------- 값 다루기 ---------- */
  const amount = v => { const m = S(v).match(/^(?:₩\s*)?(\d[\d,]*)\s*원?$/); return m ? +m[1].replace(/,/g, '') : 0; }, money = v => amount(v) ? amount(v).toLocaleString('ko-KR') + '원' : S(v);
  const rate = (a, b) => { const x = amount(a), y = amount(b); return x && y && y < x ? Math.floor((x - y) * 100 / x) : 0; };
  // 쉼표·가운뎃점으로 나누되 괄호 안과 숫자 사이(1,000)는 나누지 않음
  const split = (v, re) => { const out = []; let d = 0, q = ''; const t = S(v); for (let i = 0; i < t.length; i++) { const c = t[i]; if (/[(\[]/.test(c)) d++; if (/[)\]]/.test(c) && d) d--; if (c === '\n' || !d && re.test(c) && !(/\d/.test(t[i - 1] || '') && /\d/.test(t[i + 1] || ''))) { out.push(q); q = ''; if (c === '\n') d = 0; } else q += c; } return [...out, q].map(S).filter(Boolean); };
  // 문장으로 적은 칸: "휴대폰·워치·이어폰은 연출 소품이며 구성품이 아닙니다." 를 낱말로 쪼개지 않고, 이름만 읽어냄. 못 읽으면 문장 그대로 (N 이름, P 그중 연출 소품, T 문장)
  const SENT = /(?:니다|[가-힣](?:어|아|해|돼|세|예|에|네|여|워|와|려|져|개|래)요|[이한된없는았었]다|(?:은|는|이|가)\s.*(?:않음|아님|없음|미포함|제외|별도|별매))[.!?]*$/, isSent = t => { t = S(t); return /\s/.test(t) && (SENT.test(t) || /[가-힣][.!?]$/.test(t)); };
  function read(v) {
    const N = [], P = [], T = []; S(v).split(/\n|(?<=[가-힣][.!?])\s+/).map(S).filter(Boolean).forEach(l => {
      if (!isSent(l)) return N.push(...split(l, /[,·、/]/)); const m = l.replace(/^(?:(?:제품\s*)?(?:사진|화면|이미지)\s*(?:속|안|에)?(?:의|에)?\s*(?:나오는|나온|보이는|있는|함께\s*나온)?\s+|함께\s*(?:찍은|촬영한|나온)\s+)/, '').match(/^(.+?)(은|는)\s+(.+)$/), z = m && m[1].charCodeAt(m[1].length - 1) - 0xAC00, fit = m && (z < 0 || z >= 11172 || (z % 28 ? '은' : '는') === m[2]), not = m && /소품|구성품|포함|제외|별도|별매|따로/.test(m[3]) && /않|아닙|아니|아님|안\s|없|미포함|제외|별도|별매|따로|소품/.test(m[3]);
      const L = fit && not ? split(m[1], /[,·、/]/) : []; if (!L.length || L.some(x => x.length > 24 || /[을를]\s/.test(x))) return T.push(l); N.push(...L); if (/소품/.test(m[3])) P.push(...L);
    }); const u = a => [...new Set(a)]; return { N: u(N), P: u(P), T: u(T) };
  }
  const names = v => read(v).N, propsOf = b => [...new Set([...names(b.props), ...read(b.excl).P])], eunneun = t => { const c = t.charCodeAt(t.length - 1) - 0xAC00; return t + (c >= 0 && c < 11172 && c % 28 ? '은' : '는'); };
  const propLine = b => { const P = propsOf(b); return [P.length && `${eunneun(P.join('·'))} 연출 소품이며 구성품에 포함되지 않습니다.`, ...read(b.props).T].filter(Boolean).join('\n'); };

  /* ---------- 1단계 입력칸 ----------  f: [칸, 이름, 예시, 줄 수] · list: 여러 개 넣는 칸 · na: 해당 없을 때 */
  const FAR = [['sc_co', '택배사', '', 1], ['sc_day', '일일 배송량', '하루에 보낼 수 있는 양', 1], ['sc_pack', '포장 방법', '', 1], ['sc_ask', '배송 문의 채널', '', 1], ['sc_far', '도서산간 배송비', '', 1]];
  const GROUP = {
    cert: { d: '받은 인증과 시험만. 번호와 기관이 있어야 손님이 확인할 수 있어요', na: [['cert', '보여줄 인증·시험이 없어요 (단락 빼기)']], list: { k: 'certs', add: '인증·시험 추가', ko: '인증·시험', cols: [['kind', '인증·시험 종류', '예: KC 전기용품 안전확인'], ['no', '인증 번호', '서류에 적힌 그대로'], ['org', '인증·시험 기관', '서류에 적힌 이름'], ['res', '결과와 조건', '시험 결과, 시험 조건'], ['link', '자료 링크', 'https://']] }, f: [['proof', '그 밖의 근거 자료', '시험 조건, 수상, 판매 실적. 가진 것만', 2]] },
    parts: { d: '상자에 실제로 든 것만. 사진 소품은 아래 칸에 따로 적어요', na: [['excl', '따로 알릴 미포함 품목이 없어요']], list: { k: 'parts', add: '구성품 추가', ko: '구성품', cols: [['name', '구성품', '예: 본체'], ['qty', '수량', '예: 1개'], ['spec', '규격', '길이, 용량, 색'], ['model', '모델명', '']] }, f: [['excl', '포함되지 않는 것', '따로 사야 하는 것. 쉼표로 나누거나 문장 그대로', 1], ['props', '사진에만 나오는 연출 소품', '예: 휴대폰, 워치, 이어폰', 1]] },
    rev: { d: '받은 후기를 고치지 말고 그대로. 지어낸 후기는 쓸 수 없어요', na: [['rev', '아직 받은 후기가 없어요 (단락 빼기)']], list: { k: 'revs', add: '후기 추가', ko: '후기', cols: [['text', '후기 원문', '받은 글을 그대로 붙여넣기', 2], ['by', '작성자', '예: 김O영'], ['src', '출처', '어디에 남긴 후기인지'], ['date', '날짜', ''], ['used', '사용 기간', '']] }, f: [] },
    price: { d: '할인율은 판매가와 할인가를 둘 다 적으면 자동으로 계산해요', na: [['disc', '할인하지 않아요'], ['perk', '따로 드리는 혜택이 없어요']], f: [['sale', '판매가', '숫자만 적어도 돼요', 1], ['disc', '할인가', '', 1], ['shipfee', '배송비', '무료면 무료라고', 1], ['perk', '혜택', '실제로 드리는 것만', 1], ['perkdate', '할인·혜택 기간', '시작일과 끝나는 날', 1]] },
    care: { d: '사기 직전에 가장 많이 확인하는 자리예요', f: [['sh_time', '배송 기간', '주문 후 받기까지', 1], ['sh_way', '배송 방법', '택배사, 도서산간', 1], ['sh_ret', '교환·반품 조건', '기간, 비용, 안 되는 경우', 2], ['as_time', 'AS 기간', '', 1], ['as_way', 'AS 방법', '접수하는 곳과 순서', 1], ['ask', '문의처', '연락처와 상담 시간', 1], ...FAR] },
    why: { d: '펀딩금을 어디에 쓰는지 (와디즈 필수)', f: [['why', '와디즈에서 하는 이유·펀딩금 사용', '', 2], ['fund', '펀딩금 사용 계획', '한 줄에 하나씩. 정해진 것만', 2]] },
    event: { d: '오픈 전에 알림을 신청하게 하는 자리예요', na: [['event', '알림신청 이벤트가 없어요 (단락 빼기)']], f: [['ev_what', '알림 신청하면 드리는 것', '실제로 드리는 것만', 1], ['ev_date', '이벤트 기간', '', 1], ['ev_how', '참여 방법·발표', '', 1]] },
    info: { d: '라벨이나 서류에 적힌 그대로. 품목마다 꼭 적을 항목이 다르니 판매처 안내를 같이 확인하세요', f: [['nt_mfr', '제조사·수입사', '', 1], ['nt_country', '제조국', '', 1], ['nt_date', '제조일·사용기한', '', 1], ['nt_warr', '품질보증 기준', '', 1], ['nt_more', '그 밖의 고시 항목', '"항목: 값"으로 한 줄에 하나씩', 2]] },
    rwset: { d: '리워드마다 무엇을 몇 개 받는지', list: { k: 'rws', add: '리워드 추가', ko: '리워드', cols: [['name', '리워드명', ''], ['incl', '구성', '무엇이 몇 개 들었는지'], ['qty', '수량', '준비한 수량'], ['ship', '배송비', '']] }, f: [] },
    reward: { d: '얼리버드 할인율은 두 값이 다 있을 때만 계산해요', na: [['eb', '얼리버드가 없어요'], ['seb', '슈퍼얼리버드가 없어요']], f: [['seb_price', '슈퍼얼리버드 가격', '가장 먼저 여는 가격', 1], ['seb_qty', '슈퍼얼리버드 수량', '', 1], ['seb_date', '슈퍼얼리버드 기간', '', 1], ['eb_list', '정상가', '숫자만 적어도 돼요', 1], ['eb_price', '얼리버드 가격', '', 1], ['eb_qty', '한정 수량', '', 1], ['eb_date', '얼리버드 기간', '', 1]] },
    ship: { d: '언제 어떻게 받는지', f: [['sc_date', '발송 예정일', '', 1], ['sc_way', '발송 방법', '택배사, 도서산간 비용', 1], ['sc_late', '늦어질 때 안내', '언제 어디로 알려 드리는지', 1], ...FAR] },
    maker: { d: '실물 사진도 제품 사진 칸에 넣고 메모에 "메이커"라고 적어 주세요', f: [['mk_name', '메이커명', '', 1], ['mk_exp', '경험', '해 온 일과 기간. 사실만', 2], ['mk_ask', '연락 채널', '서포터가 물어볼 곳', 1]] },
    caution: { d: '참여 전에 꼭 알아야 하는 것', f: [['ca_fit', '호환성', '되는 기기·안 되는 기기', 2], ['ca_env', '사용 환경', '쓰면 안 되는 곳이나 조건', 2], ['ca_ret', '환불·교환 조건', '', 2]] },
  };
  const groups = mode => (mode === 'wadiz' ? ['cert', 'parts', 'event', 'rwset', 'reward', 'info', 'maker', 'why', 'ship', 'caution'] : ['cert', 'parts', 'rev', 'price', 'info', 'care']).map(k => ({ key: k, ko: NAME[k], ...GROUP[k] }));
  const LISTS = ['certs', 'parts', 'revs', 'rws'], ARR = o => Object.values(o).some(v => S(v));

  /* ---------- 입력 → 단락 ----------  { eyebrow, headline, body, items, layout, gaps: [비어 있는 칸] } */
  function build(key, mode, b, rw, full) {   // full: 3층 구조 기획. 세부 칸까지 물어봄
    const gaps = [], v = (x, label) => { const t = S(x); if (t) return t; gaps.push(label); return N(label); }, row = (t, d) => ({ t, d }), sheet = P => P.filter(Boolean).map(([k, d]) => `${k}: ${d}`).join(' | ');
    const o = (eyebrow, headline, body, items, layout) => ({ eyebrow, headline, body, items: items.filter(Boolean), layout, gaps });
    const far = () => full ? [row('택배사', v(b.sc_co, '택배사')), row('일일 배송량', v(b.sc_day, '일일 배송량')), row('포장', v(b.sc_pack, '포장 방법')), row('도서산간 배송비', money(v(b.sc_far, '도서산간 배송비'))), row('배송 문의', v(b.sc_ask, '배송 문의 채널'))] : [];
    if (key === 'event') return o('오픈 전 알림신청', '알림 신청하고\n**먼저** 만나보세요', '', [row('드리는 것', v(b.ev_what, '알림신청 이벤트 내용')), row('기간', v(b.ev_date, '알림신청 이벤트 기간')), row('참여 방법', v(b.ev_how, '이벤트 참여 방법과 발표'))], 'cards');
    if (key === 'info') { const each = (t, w) => S(t).split('\n').map(S).filter(Boolean).map(l => { const m = /^([^:]{1,30}):\s*(.+)$/.exec(l); return m ? row(S(m[1]), S(m[2])) : row(w, l); }), X = each(b.nt_more, '고시 항목'), C = L(b.certs).filter(ARR).map(c => [S(c.kind), S(c.no)].filter(Boolean).join(' ')).filter(Boolean).join(', ');
      return o('제품 정보고시', '서류에 적힌 **그대로** 알려 드려요', '', [row('품명', v(b.name, '품명·모델명')), ...(S(b.size) ? each(b.size, '크기·무게·용량') : [row('크기·무게·용량', v('', '크기·무게·용량'))]), ...(S(b.spec) ? each(b.spec, '소재·사양') : [row('소재·성분', v('', '소재·원산지'))]), row('제조사·수입사', v(b.nt_mfr, '제조사·수입사')), row('제조국', v(b.nt_country, '제조국')), row('제조일·사용기한', v(b.nt_date, '제조일·사용기한')), !na(b, 'cert') && row('인증·허가', v(C, '인증·허가 사항')), row('품질보증 기준', v(b.nt_warr, '품질보증 기준')), row('소비자 상담', v(mode === 'wadiz' ? b.mk_ask : b.ask, '소비자 상담 연락처')), ...X], 'table'); }
    if (key === 'refund') return o('환불 안내', '환불·교환은 **이렇게** 해요', '', [row('환불·교환 조건', v(b.ca_ret, '환불·교환 조건')), row('접수하는 곳', v(b.mk_ask, '메이커 연락 채널'))], 'notice');
    if (key === 'cert') { const C = L(b.certs).filter(ARR);
      return o('근거·인증', '확인 가능한 **근거부터** 보여드립니다', '', C.length ? C.map((c, i) => { const n = C.length > 1 ? ` (${i + 1}번째)` : ''; return row(v(c.kind, '인증·시험 종류' + n), sheet([(S(c.no) || !S(c.res)) && ['번호', v(c.no, '인증 번호나 시험 결과' + n)], ['기관', v(c.org, '인증·시험 기관' + n)], S(c.res) && ['결과', S(c.res)], S(c.link) && ['자료', S(c.link)]])); }) : [row(v('', '인증·시험 종류'), sheet([['번호', v('', '인증 번호')], ['기관', v('', '인증·시험 기관')], ['결과', v('', '시험 결과')], ['자료', v('', '자료 링크')]]))], 'sheet'); }
    if (key === 'parts') { const P = L(b.parts).filter(ARR), E = read(b.excl), R = propsOf(b), X = E.N.filter(t => !R.includes(t));
      return o('구성품', '상자에 **든 것**과 들지 않은 것', [propLine(b), ...E.T].filter(Boolean).join('\n'), [...(P.length ? P.map((p, i) => row(v(p.name, `구성품 이름 (${i + 1}번째)`), [v(p.qty, `${S(p.name) || i + 1 + '번째 구성품'} 수량`), S(p.spec), S(p.model) && `모델명 ${S(p.model)}`].filter(Boolean).join(' · '))) : [row(v('', '포함된 구성품'), v('', '구성품 수량·규격·모델명'))]), ...X.map(t => row('X ' + t, '포함되지 않아요')), ...R.map(t => row('X ' + t, '연출 소품이라 포함되지 않아요')), !X.length && !R.length && !E.T.length && !na(b, 'excl') && row('X ' + v('', '포함되지 않는 것'), '')], 'check'); }
    if (key === 'rev') { const R = L(b.revs).filter(ARR);
      return o('실제 후기', R.length ? '먼저 써 본 분들이 **적어 준 그대로**' : '실제 **후기**', '', R.length ? R.map((r, i) => row([v(r.by, `후기 작성자 (${i + 1}번째)`), S(r.used) && `${S(r.used)} 사용`, v(r.date, `후기 날짜 (${i + 1}번째)`), v(r.src, `후기 출처 (${i + 1}번째)`)].filter(Boolean).join(' · '), v(r.text, `후기 원문 (${i + 1}번째)`))) : [row(v('', '작성자·출처·날짜·사용 기간'), v('', '실제 후기 원문'))], 'quotes'); }
    if (key === 'price') { const r = na(b, 'disc') ? 0 : rate(b.sale, b.disc);
      return o('가격·혜택', r ? '지금 **이 가격**이에요' : '**가격**과 혜택', '', [row('판매가', money(v(b.sale, '판매가'))), !na(b, 'disc') && row('할인가', money(v(b.disc, '할인가'))), r && row('할인율', r + '%'), row('배송비', money(v(b.shipfee, '배송비'))), !na(b, 'perk') && row('혜택', v(b.perk, '혜택')), !(na(b, 'disc') && na(b, 'perk')) && row('할인·혜택 기간', v(b.perkdate, '할인·혜택 기간'))], 'table'); }
    if (key === 'care') return o('받을 때와 받은 뒤', '배송·교환·**AS** 안내', '', [row('배송 기간', v(b.sh_time, '배송 기간')), row('배송 방법', v(b.sh_way, '배송 방법')), row('교환·반품', v(b.sh_ret, '교환·반품 조건')), row('AS 기간', v(b.as_time, 'AS 기간')), row('AS 방법', v(b.as_way, 'AS 방법')), row('문의', v(b.ask, '문의처')), ...far()], 'notice');
    if (key === 'why') return o('', '왜 **와디즈**인가요', v(b.why, '와디즈에서 하는 이유와 펀딩금 사용 계획'), full ? [row('펀딩금 사용 계획', v(b.fund, '펀딩금 사용 계획'))] : [], 'top');
    const D = L(rw && rw.list), R0 = L(b.rws).filter(ARR);
    if (key === 'rwset') { const own = i => R0[i] || {};
      return o('리워드 구성표', '무엇을 **몇 개** 받나요', propLine(b), D.length ? D.map((r, i) => row(v(r.name, `리워드명 (${i + 1}번째)`), sheet([['구성', S(own(i).incl) || `제품 ${r.n}개`], ['수량', `${(+r.qty || 0).toLocaleString('ko-KR')}개`], ['배송비', money(v(own(i).ship, `${S(r.name) || i + 1 + '번째 리워드'} 배송비`))]]))) : (R0.length ? R0 : [{}]).map((r, i) => { const n = R0.length > 1 ? ` (${i + 1}번째)` : ''; return row(v(r.name, '리워드명' + n), sheet([['구성', v(r.incl, '리워드 구성' + n)], ['수량', v(r.qty, '리워드 수량' + n)], ['배송비', money(v(r.ship, '리워드 배송비' + n))]])); }), 'sheet'); }
    if (key === 'reward') { const eb = !na(b, 'eb');
      if (D.length) return o('', eb ? '리워드 **가격**과 얼리버드' : '리워드 **가격**', eb ? `얼리버드 기간: ${v(b.eb_date, '얼리버드 기간')}` : '', W.items(D, rw), 'price');
      const r = eb ? rate(b.eb_list, b.eb_price) : 0, se = eb && !na(b, 'seb') && (full || S(b.seb_price)), sr = se ? rate(b.eb_list, b.seb_price) : 0; return o('', r ? '먼저 오신 분께 **얼리버드 가격**' : '리워드 **가격**', '', [row(eb ? '정상가' : '펀딩 가격', money(v(b.eb_list, eb ? '정상가' : '펀딩 가격'))), se && row('슈퍼얼리버드 가격', money(v(b.seb_price, '슈퍼얼리버드 가격')) + (sr ? ` (${sr}% 할인)` : '')), se && row('슈퍼얼리버드 수량·기간', [v(b.seb_qty, '슈퍼얼리버드 수량'), v(b.seb_date, '슈퍼얼리버드 기간')].join(' · ')), eb && row('얼리버드 가격', money(v(b.eb_price, '얼리버드 가격'))), r && row('할인율', r + '%'), eb && row('한정 수량', v(b.eb_qty, '얼리버드 한정 수량')), eb && row('얼리버드 기간', v(b.eb_date, '얼리버드 기간'))], 'table'); }
    if (key === 'ship') return o('', '언제 **받을 수** 있나요', '', [row('발송 예정일', v(b.sc_date, '발송 예정일')), row('발송 방법', v(b.sc_way, '발송 방법')), row('늦어질 때', v(b.sc_late, '발송이 늦어질 때 안내')), ...far()], 'table');
    if (key === 'maker') return o('메이커 소개', '**누가** 만들었는지 알려 드려요', '', [row('메이커', v(b.mk_name, '메이커명')), row('경험', v(b.mk_exp, '메이커 경험')), row('연락 채널', v(b.mk_ask, '메이커 연락 채널'))], 'top');
    if (key === 'caution') return o('참여하기 전에', '**꼭 확인하세요**', '', [row('어떤 기기와 맞나요?', v(b.ca_fit, '호환성')), row('어디에서 쓰면 되나요?', v(b.ca_env, '사용 환경')), !full && row('환불·교환은 어떻게 하나요?', v(b.ca_ret, '환불·교환 조건'))], 'faq');
    // 마무리: 일반몰은 구매, 와디즈는 펀딩 참여. 값이 비었으면 가격 없는 문장으로
    if (mode === 'wadiz') { const p = D.length ? '' : !na(b, 'eb') && amount(b.eb_price) && amount(b.eb_list) ? `얼리버드 ${money(b.eb_price)}` : amount(b.eb_list) ? money(b.eb_list) : ''; return o('여기까지 읽으셨다면', '이제 **함께해**\n주세요', `${p ? `${p}, ` : ''}구성과 발송 일정을 확인하고\n**펀딩에 참여하기**`, [], 'statement'); }
    const pay = !na(b, 'disc') && amount(b.disc) ? money(b.disc) : na(b, 'disc') || !S(b.disc) && amount(b.sale) ? amount(b.sale) ? money(b.sale) : '' : ''; return o('확인은 끝났어요', '이제 **고르기만**\n하면 돼요', `${pay ? `${pay}, ` : ''}구성과 배송을 확인하고\n**지금 구매하기**`, [], 'statement');
  }
  const off2 = (b, k) => k === 'disc' && na(b, 'disc') || k === 'perk' && na(b, 'perk') || k === 'perkdate' && na(b, 'disc') && na(b, 'perk') || k === 'excl' && na(b, 'excl');   // '해당 없음'이면 숨길 칸
  const off = (k, b) => k === 'cert' && na(b, 'cert') || k === 'rev' && na(b, 'rev') || k === 'event' && na(b, 'event');

  /* ---------- 단락에 넣기 ---------- */
  const J = JSON.stringify;
  function put(s, m) {   // 지난번에 자동으로 넣은 값과 같으면 새 값으로, 사람이 고쳤으면 그대로
    const a = s.ma || {}, T = (k, n) => { if (a[k] === undefined ? !S(s[k]) : s[k] === a[k]) s[k] = n; };
    T('eyebrow', m.eyebrow); T('headline', m.headline); T('body', m.body); if (a.layout === undefined || s.layout === a.layout) s.layout = m.layout;
    const P = a.items || [], by = (A, t) => A.find(x => x.t === t), out = []; if (!a.items || J(s.items) !== J(m.items)) {
      m.items.forEach(n => { const p = by(P, n.t), c = by(s.items, n.t); if (p && !c && p.d === n.d) return; out.push(p && c && c.d !== p.d ? { t: n.t, d: c.d } : { ...n }); });
      s.items.forEach(c => { if (!by(P, c.t) && !by(m.items, c.t)) out.push(c); }); s.items = out; }
    s.ma = { eyebrow: m.eyebrow, headline: m.headline, body: m.body, layout: m.layout, items: m.items.map(x => ({ ...x })) }; s.lu = true; delete s.sm; delete s.nofit; return s;
  }
  function sync(plan, b, rw) { if (plan) plan.sections.forEach(s => { if (s.mk && TYPE[s.mk] === s.type) put(s, build(s.mk, plan.mode, b, rw, is2(plan))); }); return plan; }
  // 예전에 문장을 낱말로 쪼개 넣어 깨진 글("…아닙니다.는 연출 소품이며…")을 바로잡음. 고친 단락 수를 돌려줌
  const BROKEN = /^.*(?:다|요)[.!?]*(?:은|는) 연출 소품이며 구성품에 포함되지 않습니다\.$/m;
  function heal(plan, b, rw) {
    if (!plan) return 0; const was = J(plan.sections), bad = plan.sections.filter(s => BROKEN.test(s.body) || s.mk === 'parts' && s.items.some(i => /^X /.test(i.t) && isSent(i.t.slice(2)))); if (!bad.length) return 0;
    bad.forEach(s => { if (BROKEN.test(s.body)) { const auto = s.ma && s.ma.body === s.body; s.body = s.body.replace(BROKEN, propLine(b)).trim(); if (auto) s.ma.body = s.body; } if (s.mk && TYPE[s.mk] === s.type) put(s, build(s.mk, plan.mode, b, rw, is2(plan))); }); return J(plan.sections) === was ? 0 : bad.length;
  }
  // 확인된 수치: 시험 결과·근거 자료·이전 기록에 숫자가 있을 때만
  const proved = b => [...L(b.certs).map(c => na(b, 'cert') ? '' : c.res), b.proof, b.record].some(t => /\d/.test(S(t)) && !NEED.test(t));
  // 특징 칸 → 장점 하나씩 (문장은 통째로)
  const feats = b => S(b && b.features).split('\n').map(S).filter(Boolean).flatMap(l => isSent(l) ? [l] : split(l, /[,、]/)).filter(t => t.length > 1);
  const has = plan => plan.sections.some(s => s.mk);
  const missing = (plan, b) => keys(plan).filter(k => !off(k, b) && !plan.sections.some(s => s.mk === k));
  // 빠진 단락을 넣고 구매 결정 순서로 맨 뒤에 모음. section: Story.section · o.fresh: 예시로 새로 시작
  function ensure(plan, b, rw, section, o = {}) {
    const mode = plan.mode, K = keys(plan), done = {}, body = [], extra = [];
    plan.sections.forEach(s => {
      let k = keyOf(s, mode); const blankish = o.fresh || Array.isArray(s.sm) || !s.items.length && !S(s.body) || s.items.length && s.items.every(i => !S(i.d) && !S(i.t) || NEED.test(k === 'caution' ? i.t : i.d + i.t));   // 질문이 적힌 FAQ 는 답이 비어도 남김
      if (k === 'cert' && !s.mk && !blankish) k = '';   // 이미 쓴 근거 단락은 그대로 둠
      if (!k) return (AFTER[mode] || []).includes(s.type) ? extra.push(s) : body.push(s); if (off(k, b) || done[k]) return;
      if (!s.mk) { s.mk = k; if (blankish) { if (Array.isArray(s.sm) || o.fresh) { s.eyebrow = s.headline = s.body = ''; } s.items = []; delete s.st; } if (k !== 'maker' && !s.img) s.visual = { ...s.visual, kind: 'none' }; if (k === 'maker') s.visual = { ...s.visual, kind: 'photo' }; }
      put(s, build(k, mode, b, rw, is2(plan))); done[k] = s; if (!K.includes(k)) body.push(s);
    });
    K.forEach(k => { if (done[k] || off(k, b)) return; const s = section({ type: TYPE[k], visual: k === 'maker' ? { kind: 'photo', desc: '작업하는 메이커 실제 사진' } : { kind: 'none' } }); s.mk = k; s.items = []; s.eyebrow = s.headline = s.body = ''; done[k] = put(s, build(k, mode, b, rw, is2(plan))); });
    const tail = K.filter(k => done[k]).flatMap(k => k === 'reward' ? [done[k], ...extra] : [done[k]]); if (!K.includes('reward') || !done.reward) body.push(...extra); tail[tail.length - 1].link = '';
    plan.sections = [...body, ...tail]; return plan;
  }
  /* ---------- 비어 있는 칸 ---------- */
  const gaps = (b, mode, rw, full) => groups(mode).map(g => ({ key: g.key, ko: g.ko, L: off(g.key, b) || !full && ['event', 'info'].includes(g.key) ? [] : [...new Set([...build(g.key, mode, b, rw, full).gaps, ...(full && g.key === 'caution' ? build('refund', mode, b, rw, full).gaps.slice(0, 1) : [])])] }));
  function audit(plan, b, rw, add) {
    const mode = plan.mode, T = plan.sections, txt = s => [s.eyebrow, s.headline, s.body, ...s.items.flatMap(i => [i.t, i.d])].map(plain).join('\n');
    missing(plan, b).forEach(k => add(0, 'high', `${mode === 'wadiz' ? '펀딩' : '구매'} 결정에 필요한 단락이 없어요: ${NAME[k]}`, '이 화면 위쪽의 "빠진 단락 넣기"를 누르세요'));
    T.forEach((s, i) => { const n = i + 1, t = txt(s);
      if (s.mk && TYPE[s.mk] === s.type) { const g = build(s.mk, mode, b, rw, is2(plan)).gaps; if (g.length && !NEED.test(t)) add(n, 'high', `1단계 입력칸이 비어 있어요: ${g.slice(0, 4).join(', ')}`, '단락에서 지우거나 직접 적지 말고, 1단계에 실제 값을 넣으세요'); }
      if (s.type === 'review') { const R = L(b.revs).map(r => S(r.text).replace(/\s/g, '')).filter(Boolean), x = s.items.filter(q => S(q.d) && !NEED.test(q.d) && !R.some(r => r.includes(S(q.d).replace(/\s/g, '')))); if (x.length) add(n, 'high', `1단계 실제 후기에 없는 글이에요: "${plain(x[0].d).slice(0, 24)}"`, '받은 후기를 1단계에 그대로 넣거나 지우세요'); }
      if (s.type === 'package') { const P = propsOf(b), x = s.items.filter(q => !/^[Xx×]\s/.test(q.t) && P.some(p => plain(q.t).includes(p))); if (x.length) add(n, 'high', `연출 소품이 구성품에 들어 있어요: ${plain(x[0].t)}`, '포함된 물건이 아니면 빼세요'); }
      if (['price', 'reward', 'cta'].includes(s.type) && /할인|특가|세일|얼리버드\s*(가|\d)|\d\s*%/.test(plain(s.headline) + plain(s.body)) && !(rw && L(rw.list).length) && !rate(b.sale, b.disc) && !rate(b.eb_list, b.eb_price) && !(s.ma && s.headline === s.ma.headline && s.body === s.ma.body)) add(n, 'high', '두 가격이 없는데 할인이라고 썼어요', '1단계에 원래 가격과 할인된 가격을 둘 다 넣거나 할인 문구를 빼세요');
      if (s.type === 'cta') { if (mode === 'shop' && /펀딩|서포터|리워드/.test(t)) add(n, 'high', '일반몰 마무리에 펀딩 말이 있어요', '"지금 구매하기"처럼 구매로 끝내세요'); if (mode === 'wadiz' && /구매|주문하/.test(t)) add(n, 'mid', '와디즈 마무리에 구매 말이 있어요', '"펀딩에 참여하기"로 바꾸세요'); if (!(mode === 'wadiz' ? /펀딩|참여|서포터/ : /구매|주문|담기|골라|고르/).test(t)) add(n, 'mid', '마무리에 무엇을 하라는 말이 없어요', mode === 'wadiz' ? '"펀딩에 참여하기"를 넣으세요' : '"지금 구매하기"를 넣으세요'); } });
    const z = T[T.length - 1]; if (z && z.type !== 'cta' && T.some(s => s.type === 'cta')) add(T.length, 'mid', '마지막 단락이 마무리(CTA)가 아니에요', '마무리 단락을 맨 아래로 옮기세요');
    const bad = (p, d, w) => { if (S(p) && S(d)) { if (!amount(p) || !amount(d)) add(0, 'mid', `${w}을 숫자로 읽지 못해서 할인율을 계산하지 않았어요`, '39000이나 39,000원처럼 숫자로 적으세요'); else if (amount(d) >= amount(p)) add(0, 'high', `${w}이 맞지 않아요: 할인된 값이 원래 값보다 작아야 해요`, '1단계의 두 가격을 확인하세요'); } };
    if (mode === 'shop' && !na(b, 'disc')) bad(b.sale, b.disc, '판매가와 할인가'); if (mode === 'wadiz' && !na(b, 'eb') && !(rw && L(rw.list).length)) { bad(b.eb_list, b.eb_price, '정상가와 얼리버드 가격'); if (!na(b, 'seb')) bad(b.eb_price, b.seb_price, '얼리버드 가격과 슈퍼얼리버드 가격'); }
    S(b.ban).split(/[,\n]/).map(x => S(x).replace(/^["“'‘]|["”'’]$/g, '')).filter(x => x.length > 1 && x.length < 30).forEach(w => T.forEach((s, i) => { if (txt(s).replace(/\s/g, '').includes(w.replace(/\s/g, ''))) add(i + 1, 'high', `고객이 쓰지 말라고 한 말이 있어요: "${w}"`, '다른 말로 바꾸거나 지우세요'); }));
    if (na(b, 'cert') && mode === 'shop') add(0, 'mid', '근거·인증 단락을 뺐어요', '전기·어린이·생활용품은 법으로 정한 인증이 필요할 수 있어요. 해당하는지 확인하세요'); if (L(b.certs).some(c => ARR(c) && !S(c.link))) add(0, 'low', '인증 자료 링크가 없는 항목이 있어요', '손님이 확인할 수 있는 주소가 있으면 넣으세요');
  }
  /* ---------- 다른 곳에서 읽는 글로 ---------- */
  function derive(b) {
    const j = (a, s = ', ') => a.filter(Boolean).join(s), t = (k, w) => S(b[k]) && `${w} ${money(b[k])}`;
    b.price = j([t('sale', '판매가'), !na(b, 'disc') && t('disc', '할인가'), t('shipfee', '배송비'), !na(b, 'perk') && t('perk', '혜택'), t('perkdate', '기간')], ' / '); b.reviews = na(b, 'rev') ? '' : L(b.revs).filter(r => S(r.text)).map(r => S(r.text) + (j([S(r.by), S(r.src), S(r.date), S(r.used)]) ? ` (${j([S(r.by), S(r.src), S(r.date), S(r.used)])})` : '')).join('\n');
    b.ship = j([['배송 기간', b.sh_time], ['배송 방법', b.sh_way], ['교환·반품', b.sh_ret], ['AS 기간', b.as_time], ['AS 방법', b.as_way], ['문의', b.ask]].map(([k, v]) => S(v) && `${k}: ${S(v)}`), '\n'); b.maker = j([S(b.mk_name), S(b.mk_exp), S(b.mk_ask) && `연락 ${S(b.mk_ask)}`]); b.schedule = j([S(b.sc_date) && `발송 예정일 ${S(b.sc_date)}`, S(b.sc_way), S(b.sc_late)]); return b;
  }
  const lines = b => { const cc = b.concept && typeof b.concept === 'object' ? b.concept : {}, r = rate(b.sale, b.disc), e = rate(b.eb_list, b.eb_price), O = (k, cols) => L(b[k]).filter(ARR).map(x => cols.map(([c, t]) => S(x[c]) && `${t}: ${S(x[c])}`).filter(Boolean).join(', ')).join('\n'); return [['개념어', S(cc.word)], ['인증·시험', na(b, 'cert') ? '' : O('certs', GROUP.cert.list.cols)], ['구성품 (이것만 포함)', O('parts', GROUP.parts.list.cols)], ['포함되지 않는 것', S(b.excl)], ['연출 소품 (구성품 아님)', S(b.props)], ['할인율', r ? r + '%' : ''], ['얼리버드', [['정상가', b.eb_list], ['얼리버드 가격', b.eb_price], ['한정 수량', b.eb_qty], ['기간', b.eb_date], ['할인율', e && e + '%']].filter(x => S(x[1]) && x[1] !== 0).map(x => `${x[0]} ${money(x[1])}`).join(' / ')], ['리워드 구성', O('rws', GROUP.rwset.list.cols)], ['슈퍼얼리버드', na(b, 'eb') || na(b, 'seb') ? '' : [money(b.seb_price), rate(b.eb_list, b.seb_price) && rate(b.eb_list, b.seb_price) + '%', S(b.seb_qty), S(b.seb_date)].filter(Boolean).join(' / ')], ...[['mstory', '소재 스토리'], ['process', '제작 과정'], ['fix', '단점과 개선'], ['bkw', '브랜드 키워드'], ['fund', '펀딩금 사용 계획'], ['dirn', '방향성'], ['bguide', '브랜드 가이드라인'], ['nt_mfr', '제조사·수입사'], ['nt_country', '제조국'], ['nt_date', '제조일·사용기한'], ['nt_warr', '품질보증 기준'], ['nt_more', '고시 항목'], ['sc_co', '택배사'], ['sc_day', '일일 배송량'], ['sc_pack', '포장'], ['sc_ask', '배송 문의'], ['sc_far', '도서산간 배송비'], ['ev_what', '알림신청 이벤트'], ['ev_date', '이벤트 기간'], ['ev_how', '이벤트 참여 방법']].map(([k, t]) => [t, k.startsWith('ev_') && na(b, 'event') ? '' : S(b[k])]), ['호환성·사용 환경·환불', [b.ca_fit, b.ca_env, b.ca_ret].map(S).filter(Boolean).join('\n')]].filter(x => x[1]); };
  // 예전에 한 칸에 적은 글을 새 칸으로. 어디에 넣을지 모르는 글은 메모로 옮겨서 잃어버리지 않게
  function migrate(b) {
    if (b.m1) return b; b.m1 = 1; const memo = (w, t) => { b.memo = [S(b.memo), `[전에 적은 ${w}] ${S(t)}`].filter(Boolean).join('\n'); };
    if (S(b.price) && !S(b.sale)) { const m = S(b.price).match(/\d[\d,]*\s*원/g); if (m && m.length === 1) b.sale = m[0]; else memo('가격', b.price); }
    if (S(b.reviews) && !L(b.revs).length) b.revs = S(b.reviews).split('\n').map(S).filter(Boolean).slice(0, 12).map(text => ({ text })); if (S(b.ship) && !S(b.sh_time)) memo('배송·교환·AS', b.ship); if (S(b.maker) && !S(b.mk_exp)) b.mk_exp = S(b.maker); if (S(b.schedule) && !S(b.sc_date)) b.sc_date = S(b.schedule); return derive(b);
  }
  return { keys, is2, FULL, na, read, heal, proved, feats, KEYS, TYPE, NAME, GROUP, LISTS, groups, build, sync, ensure, missing, has, off, off2, gaps, audit, derive, lines, migrate, amount, money, rate, names, keyOf, NEED };
});
