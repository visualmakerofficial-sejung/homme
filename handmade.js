/* ============================================================
   handmade.js — 연출 스튜디오(사진·영상) 전용 연결 규칙
   · 사진·영상은 서버의 키로 바로 생성. 비밀번호 입력은 없고, 비용은 서버의 하루 한도(DAILY_LIMIT_USD)가 막음
   · 금액 확인창을 거친 것만 실행. 이 화면에 필요 없는 유료 기능(글 생성, AI 채점, 힉스필드 크레딧)은 막아 둠
   · studio-api.js 바로 뒤에 넣은 화면에만 적용 (상세페이지 메이커는 그대로)
   ============================================================ */
const HandMade = (() => {
  const SITE = 'https://grok-studio-xl3h.onrender.com/', api = StudioAPI, real = api.status, no = (code, reason) => ({ ok: false, code, reason });
  api.useOpen();
  const has = () => api.getServer().available, old = () => !!api.getServer().old;
  // 실제 생성이 되는지. 안 되면 이유
  const gen = kind => has() ? real(kind) : no('NO_SERVER', old() ? '서버가 아직 예전 버전이에요. Render에 최신 버전을 배포해야 여기서 만들 수 있어요' : '이 주소에는 생성 서버가 없어요. 스튜디오 사이트에서 열면 바로 만들 수 있어요');
  const free = st => st.ok && (st.via === 'higgs' || st.via === 'claude');   // 준비된 배경 합성, claude.ai 안의 사진 읽기: 비용 없음
  const stop = async () => { throw Object.assign(new Error('이 화면에서는 쓰지 않는 기능이에요. 비용은 나가지 않았어요'), { code: 'OFF' }); };
  const canRead = () => api.sandboxed() && !has(), analyze = api.analyzeProduct;
  Object.assign(api, {
    status: kind => { if (has() && ['image', 'video', 'assemble'].includes(kind || 'image')) return real(kind); const st = real(kind); return !has() && free(st) ? st : gen(kind === 'text' || kind === 'review' ? 'image' : kind).ok ? no('OFF', '이 화면에서는 쓰지 않는 기능이에요') : gen(kind); },
    canReview: () => false, login: async () => false, confirmCredits: stop, reviewImage: stop, askJson: stop,
    analyzeProduct: (...a) => canRead() ? analyze(...a) : stop(),
  });
  if (typeof Higgs !== 'undefined') { Higgs.image = stop; Higgs.init = async () => {}; }
  // 실패 이유를 사람 말로. 뒤에 원래 메시지를 짧게 붙임. end: 나머지 컷도 같은 이유로 안 되는 경우
  function why(e) {
    const m = String(e && e.message || e), code = e && e.code || '', n = +(/(?:Gemini|Omni|Kling[^:]*|Seedance[^:]*) (\d{3})/.exec(m) || [])[1], R = (t, end) => ({ t, end: !!end, raw: m.slice(0, 160) });
    if (['LIMIT', 'ZERO', 'NO_KEY', 'OLD_SERVER', 'TOO_MANY', 'NO_SERVER'].includes(code)) return R(m, true);
    if (code === 'CANCELLED') return R('만들지 않았어요. 비용은 없어요', true);
    if (/Failed to fetch|NetworkError|Load failed|network/i.test(m)) return R('서버와 연결이 끊겼어요. 이미 만들어졌다면 비용이 나갔을 수 있어요. 다시 만들면 비용이 새로 들어요');
    if (n === 429) return R('구글 사용량 제한에 걸렸어요. 몇 분 뒤에 다시 눌러 주세요', true);
    if (n === 401 || n === 403 || /API key/i.test(m)) return R('서버의 생성 키를 구글이 거절했어요. 담당자가 키를 확인해야 해요', true);
    if (n === 402 || /잔액|credit|balance/i.test(m)) return R('생성 업체의 잔액이 부족해요. 담당자가 충전해야 해요', true);
    if (n === 404) return R('고른 모델을 지금 쓸 수 없어요. 다른 모델로 바꿔 주세요', true);
    if (n === 400) return R('구글이 이 요청을 받지 않았어요. 사진이나 컷 내용을 바꿔 다시 해주세요');
    if (/안전 필터|반환되지 않|nsfw|safety/i.test(m)) return R('구글이 이미지를 돌려주지 않았어요. 안전 기준에 걸렸을 수 있어요. 컷 내용을 바꿔 보세요');
    if (n >= 500) return R('구글 서버가 잠깐 안 돼요. 조금 뒤에 다시 눌러 주세요');
    return R(m.slice(0, 200));
  }
  // 맨 위 안내
  function guide(what, first, st, each, extra = '') {
    const o = api.getServer().open, U = Pricing.usd, obj = what === '영상' ? '영상을' : '이미지를', here = what === '영상' ? 'video.html' : 'nukki.html';
    if (st.ok) return `<div><b>이 화면에서 ${obj} 바로 만들어요</b><ol><li>${first}</li><li>'${what} 생성'을 누르고 예상 금액을 확인하세요. ${each}</li><li>컷 자리에 나온 결과를 원본과 비교하고 ZIP으로 저장하세요</li></ol>오늘 ${U(o.spent)} 사용 · 하루 한도 ${U(o.limit)}</div>`;
    return `<div><b>지금 이 화면에서는 ${obj} 만들 수 없어요</b><br>${st.reason}${st.code === 'NO_SERVER' && !old() ? `<br><a href="${SITE}${here}" target="_blank" rel="noopener">스튜디오 사이트 열기</a>` : ''}<br>그동안 '제작 요청 파일'로 담당자에게 맡길 수 있어요.${extra ? `<br>${extra}` : ''}</div>`;
  }
  return { gen, canRead, why, guide, SITE };
})();
if (typeof module !== 'undefined') module.exports = HandMade;
