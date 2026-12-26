/* ============================================================
   pricing.js — 예상 비용 계산 (서버·화면이 같은 표를 씀)
   · 단가 확인일 2026-12-25, 구글 AI Studio 요금표(Standard). USD
   · 실제 청구는 구글 기준. 여기 숫자는 생성 전 확인과 하루 한도 계산용
   ============================================================ */
(function (root, make) { const m = make(); if (typeof module === 'object' && module.exports) module.exports = m; else root.Pricing = m; })(typeof self !== 'undefined' ? self : this, () => {
  const IMAGE = {
    'gemini-nano-banana-3':   { name: 'Nano Banana 3',   '1K': 0.0336, '2K': 0.0504, '4K': 0.113 },
    'gemini-nano-banana-2.1': { name: 'Nano Banana 2.1', '1K': 0.0336, '2K': 0.0504, '4K': 0.113 },
    'gemini-3-pro-image':     { name: 'Nano Banana Pro', '1K': 0.134,  '2K': 0.134,  '4K': 0.24 },
  };
  const REF = 0.002;                                  // 참조 사진 1장 입력 (토큰 수로 어림)
  const VIDEO = {
    omni:     { name: 'Gemini Omni 1.2 Flash', key: 'gemini', '720p': 0.07, '1080p': 0.104, '4k': 0.209, min: 3, max: 15 },
    // 힉스필드 API: 정가 기준 (할인 중이면 실제로는 더 적게 나감). 단가 확인 2026-12-25 open.higgsfield.ai
    kling_hf: { name: 'Kling 4.0 (힉스필드)',     key: 'higgsfield', '720p': 0.157,  '1080p': 0.235,  min: 3, max: 15 },
    seed_hf:  { name: 'Seedance 2.5 (힉스필드)',  key: 'higgsfield', '720p': 0.2647, '1080p': 0.6518, min: 4, max: 15 },
    // fal.ai: 단가 확인 2026-12-25 fal.ai/learn/tools/kling-api
    kling_fal: { name: 'Kling 4.0 (fal)',      key: 'fal',    '720p': 0.157, '1080p': 0.235, min: 3, max: 15 },
    seedance: { name: 'Seedance 2.5 (fal)',    key: 'fal',    '720p': 0.473, '1080p': 1.164, min: 4, max: 15 },
  };
  const DEFAULT_LIMIT = 0;   // 하루 한도 기본값(달러). 0 = 유료 생성 잠금. 열 때는 서버 환경변수 DAILY_LIMIT_USD 로 정함
  const KEYS = { gemini: 'GEMINI_API_KEY', higgsfield: 'HIGGSFIELD_API_KEY', fal: 'FAL_KEY' };   // 엔진이 쓰는 서버 환경변수
  const TEXT = { analyze: 0.02, review: 0.02, hooks: 0.03, plan: 0.06, section: 0.02, fill: 0.05, check: 0.03 };       // 사진 읽기 1회 (넉넉히 잡은 어림값)
  const r4 = n => Math.round(n * 1e4) / 1e4;

  // 항목 → { ok, usd, label } · 표에 없는 조합은 만들지 않음
  function price(it) {
    if (!it) return null;
    if (it.t === 'image') {
      const m = IMAGE[it.model], p = m && m[it.size]; if (!p) return null;
      const refs = Math.max(0, Math.min(14, Math.round(it.refs || 0)));
      return { usd: r4(p + refs * REF), label: `이미지 · ${m.name} · ${it.size}` };
    }
    if (it.t === 'video') {
      const m = VIDEO[it.engine], p = m && m[it.res], s = Math.round(it.sec); if (!p || !(s >= m.min && s <= m.max)) return null;
      return { usd: r4(p * s + REF), label: `영상 · ${m.name} · ${it.res} · ${s}초`, unverified: !!m.unverified };
    }
    if (TEXT[it.t]) return { usd: TEXT[it.t], label: { analyze: '제품 사진 분석', review: 'AI 채점', hooks: '첫 후킹 3안', plan: '상세페이지 기획 1벌', section: '섹션 1개 다시 쓰기', fill: '예시 단락을 내 제품 문장으로 (12개까지)', check: '원고 검수' }[it.t] };
    return null;
  }
  const key = it => it.t === 'image' ? `image|${it.model}|${it.size}` : it.t === 'video' ? `video|${it.engine}|${it.res}|${Math.round(it.sec)}` : it.t;
  function quote(items) {
    const lines = {}; let total = 0;
    for (const it of items) {
      const p = price(it); if (!p) return null;
      const k = key(it) + '|' + p.usd; (lines[k] = lines[k] || { label: p.label, unit: p.usd, n: 0, usd: 0, unverified: p.unverified }); lines[k].n++; lines[k].usd = r4(lines[k].usd + p.usd); total += p.usd;
    }
    return { total: r4(total), lines: Object.values(lines) };
  }
  const usd = n => '$' + (n < 0.995 ? n.toFixed(n < 0.1 ? 3 : 2) : n.toFixed(2));
  return { DEFAULT_LIMIT, IMAGE, VIDEO, KEYS, TEXT, REF, price, key, quote, usd };
});
