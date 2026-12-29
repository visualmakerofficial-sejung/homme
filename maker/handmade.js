/* ============================================================
   handmade.js — 연출 스튜디오(사진·영상) 전용: 화면에서 유료 생성을 부르지 않음
   · 연출컷은 담당자가 구독 도구로 만들고, 이 화면은 사진·기획서·컷 정하기와 양식 저장까지만 함
   · studio-api.js 바로 뒤에 넣은 화면에만 적용 (상세페이지 메이커는 그대로)
   · 서버 쪽 잠금(하루 한도 0원)은 server.js 에 따로 있음. 이 파일을 빼도 그 잠금은 남음
   ============================================================ */
const HandMade = (() => {
  const WHY = '연출컷 생성은 담당자가 제작해 드려요. 이 화면에서는 비용이 나가지 않아요';
  const real = StudioAPI.status, no = () => ({ ok: false, code: 'HANDMADE', reason: WHY });
  const free = st => st.ok && (st.via === 'higgs' || st.via === 'claude');   // 준비된 배경 합성, claude.ai 안의 사진 읽기: 비용 없음
  const stop = async () => { throw Object.assign(new Error(WHY), { code: 'HANDMADE' }); };
  const canRead = () => StudioAPI.sandboxed() && !StudioAPI.getServer().available, analyze = StudioAPI.analyzeProduct;
  Object.assign(StudioAPI, {
    status: kind => { const st = real(kind); return free(st) ? st : no(); },
    hasGemini: () => false, hasVideo2: () => false, canReview: () => false,
    login: async () => false, confirmCost: stop, confirmCredits: stop,
    geminiImage: stop, geminiPhoto: stop, reviewImage: stop, askJson: stop, videoStart: stop, clipUpload: stop, assemble: stop,
    analyzeProduct: (...a) => canRead() ? analyze(...a) : stop(),
  });
  if (typeof Higgs !== 'undefined') { Higgs.image = stop; Higgs.init = async () => {}; }   // 새 배경(크레딧)은 만들지도, 연결하지도 않음
  const guide = (what, first, extra = '') => `<div><b>${what} 생성은 담당자가 제작해 드려요</b><ol><li>${first}</li><li>'${what} 생성'을 누르고 저장된 요청 파일을 담당자에게 보내 주세요</li><li>완성 ${what}을(를) '결과물 넣기'에 올려 원본과 비교하고 저장하세요</li></ol>${extra}</div>`.replace('이미지을(를)', '이미지를').replace('영상을(를)', '영상을');
  return { WHY, canRead, guide };
})();
if (typeof module !== 'undefined') module.exports = HandMade;
