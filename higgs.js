/* ============================================================
   higgs.js — claude.ai 안에서 여는 화면용 생성 연결 (힉스필드 커넥터)
   · 무제한 무료로 잡힌 모델만 씀(use_unlim). 만들기 직전에 0크레딧인지 확인하고, 아니면 멈춤
   · 제품 사진은 보내지 않음. 빈 배경만 만들고 실제 누끼는 이 화면에서 합성
   ============================================================ */
const Higgs = (() => {
  const SERVER = 'higgsfield', MODEL = 'seedream_v4_5', NAME = 'Seedream 4.5';
  const AR = { '1:1': 1, '4:3': 4 / 3, '16:9': 16 / 9, '3:2': 1.5, '21:9': 21 / 9, '3:4': .75, '9:16': 9 / 16, '2:3': 2 / 3 };
  const URL_OK = /^https:\/\/[a-z0-9.-]+\.(cloudfront\.net|higgsfield\.ai)\/[\w./-]+$/i, UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[0-9a-f]{4}-[0-9a-f]{12}/gi;
  let mcp = null, on = false, why = '힉스필드 연결을 확인하는 중이에요. 잠시만 기다려주세요';
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const fail = (code, m) => Object.assign(new Error(m), { code });
  const WHY = {
    server_not_connected: '힉스필드가 연결돼 있지 않아요. claude.ai 설정의 커넥터에서 힉스필드를 연결하고 새로고침해 주세요',
    needs_reauth: '힉스필드 로그인이 풀렸어요. claude.ai 설정의 커넥터에서 다시 연결해 주세요',
    approval_required: '힉스필드 사용을 허용해야 만들 수 있어요. 다시 누르고 허용을 골라주세요',
    not_granted: '힉스필드 사용을 허용해야 만들 수 있어요. 새로고침하고 허용을 골라주세요',
    not_in_manifest: '이 화면에서 힉스필드 사용이 꺼져 있어요. 새로고침하고 허용을 골라주세요',
    blocked_by_policy: '이 계정에서는 이 화면의 커넥터 사용이 막혀 있어요',
    rate_limited: '요청이 많아서 잠깐 막혔어요. 1분 뒤에 다시 눌러주세요',
  };
  async function init() {
    if (!(window.claude && claude.use)) { on = false; return on; }
    try {
      mcp = await claude.use('mcp'); if (!mcp) { why = '이 앱에서는 힉스필드를 연결할 수 없어요. 웹 브라우저의 claude.ai에서 열어주세요'; return on; }
      const L = await mcp.listTools(), s = (L.servers || []).find(x => x.server === SERVER);
      if (!s) why = WHY.server_not_connected; else if (s.authStatus === 'needs_reauth') why = WHY.needs_reauth; else on = true;
    } catch (e) { why = WHY[e.code] || `힉스필드 연결을 확인하지 못했어요 (${e.code || e.message})`; }
    return on;
  }
  const textOf = r => { const c = (r && r.content || []).filter(x => x.type === 'text').map(x => x.text).join('\n'); return c || (typeof (r && r.payload) === 'string' ? r.payload : JSON.stringify(r && (r.structuredContent || r.payload) || '')); };
  async function call(tool, args) {
    if (!mcp) throw fail('OFF', why);
    try { return await mcp.callTool(SERVER, tool, args, { cache: false }); } catch (e) { throw fail(e.code, WHY[e.code] || `힉스필드 오류: ${String(e.message || e.code).slice(0, 160)}`); }
  }
  const nearest = a => { const [w, h] = a.split(':').map(Number), t = w / h; return Object.keys(AR).sort((p, q) => Math.abs(Math.log(AR[p] / t)) - Math.abs(Math.log(AR[q] / t)))[0]; };
  const params = (prompt, aspect) => ({ model: MODEL, prompt, aspect_ratio: AR[aspect] ? aspect : nearest(aspect), quality: 'basic', count: 1, use_case: 'places', use_unlim: true });
  // 0크레딧이 아니면 절대 만들지 않음
  async function mustBeFree(p) {
    const t = textOf(await call('estimate_image_cost', { params: p })), m = t.match(/([\d.]+)\s*credits/i);
    if (!m) throw fail('COST', '비용을 확인하지 못해서 만들지 않았어요');
    if (+m[1] !== 0) throw fail('COST', `무료가 아니라 ${m[1]}크레딧이 든다고 나와서 만들지 않았어요`);
  }
  async function image(prompt, aspect, say = () => {}) {
    const p = params(prompt, aspect); say('무료인지 확인 중…'); await mustBeFree(p);
    say('배경 만드는 중…'); const r = await call('generate_image', { params: p }), rt = textOf(r) + ' ' + JSON.stringify(r.structuredContent || ''), ids = [...new Set((rt.match(/job_ids?\W{1,12}[0-9a-f-]{36}/gi) || rt.match(UUID) || []).flatMap(x => x.match(UUID) || []))].slice(0, 4);
    if (!ids.length) throw fail('START', '힉스필드가 작업을 시작하지 않았어요: ' + textOf(r).slice(0, 200));
    const jobs = ids.map((job_id, index) => ({ index, job_id })); let url = '';
    for (const t0 = Date.now(); Date.now() - t0 < 300000;) {
      const w = textOf(await call('jobs_wait', { jobs, timeout_seconds: 15 }));
      url = (w.match(/https:\/\/[^\s",\\]+\.(?:png|jpe?g|webp)/i) || [])[0] || ''; if (url) break;
      if (/all_terminal"?\s*:\s*true/.test(w)) throw fail('GEN', /nsfw|ip_detected/.test(w) ? '힉스필드가 이 내용은 만들 수 없다고 했어요. 컨셉이나 피할 것을 바꿔주세요' : '힉스필드에서 만들기에 실패했어요. 다시 눌러주세요');
      await wait(3000);
    }
    if (!url) throw fail('SLOW', '5분이 지나도 끝나지 않았어요. 힉스필드 보관함에서 결과를 확인해 주세요');
    say('가져오는 중…'); return { image: await crop(await bring(url, ids[0]), aspect), url, model: `${NAME} (힉스필드 무료)` };
  }
  // 이 화면은 바깥 그림을 직접 못 열어서, 힉스필드 작업 공간이 줄여 준 그림을 받음
  async function bring(url, id) {
    if (!URL_OK.test(url)) throw fail('URL', '결과 주소가 예상과 달라서 열지 않았어요');
    let err;
    for (const kb of [480, 240]) {
      try {
        const r = await call('sandbox_exec', { command: `mkdir -p ~/vm && cd ~/vm && curl -sf -m 50 -o ${id}.src '${url}' && convert ${id}.src -auto-orient -background white -alpha remove -resize '2048x2048>' -define jpeg:extent=${kb}kb ${id}.jpg`, image_paths: [`vm/${id}.jpg`] });
        const g = (r.content || []).find(x => x.type === 'image' && x.data); if (g) return `data:${g.mimeType || 'image/jpeg'};base64,${g.data}`;
        err = fail('BRING', '만들어졌지만 그림을 가져오지 못했어요. 힉스필드 보관함에는 있어요');
      } catch (e) { err = e; if (e.code !== 'response_too_large') break; }
    }
    throw err;
  }
  async function crop(src, aspect) {
    const [a, b] = aspect.split(':').map(Number), g = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('받은 그림을 열지 못했어요')); i.src = src; }), t = a / b, r = g.width / g.height;
    if (Math.abs(r / t - 1) < .01) return src;
    const w = r > t ? Math.round(g.height * t) : g.width, h = r > t ? g.height : Math.round(g.width / t), c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(g, (g.width - w) / 2, (g.height - h) / 2, w, h, 0, 0, w, h); return c.toDataURL('image/jpeg', .95);
  }
  return { init, image, ready: () => on, why: () => why, NAME };
})();
