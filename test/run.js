/* 서버 점검: 가짜 응답만 사용. 비밀번호·견적·확인·한도·모델 고정·편집 */
const { spawn } = require('child_process'), fs = require('fs'), path = require('path'), os = require('os');
const dir = process.env.MOCK_DIR || (() => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vmmock-')); fs.copyFileSync(path.join(__dirname, '../sample/cup.jpg'), path.join(d, 'a.jpg')); require('child_process').execFileSync('ffmpeg', ['-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc2=s=720x1280:r=24:d=4', '-pix_fmt', 'yuv420p', path.join(d, 'a.mp4')]); return d; })();
const calls = path.join(dir, 'calls.jsonl'), nCalls = () => fs.existsSync(calls) ? fs.readFileSync(calls, 'utf8').trim().split('\n').filter(Boolean).length : 0;
let bad = 0, port = 6100; const ok = (n, c, x = '') => { console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${c ? '' : '  ' + JSON.stringify(x)}`); if (!c) bad++; };
async function boot(env, fn) {
  const p = ++port, s = spawn(process.execPath, ['-r', path.join(__dirname, 'mock.js'), path.join(__dirname, '../server.js')], { env: { PATH: process.env.PATH, HOME: '/tmp', PORT: p, MOCK_DIR: dir, ...env }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise(r => s.stdout.on('data', d => /▶/.test(d) && r()));
  let jar = {}; const B = `http://127.0.0.1:${p}`;
  const call = async (m, u, b, h = {}) => { const r = await fetch(B + u, { method: m, headers: { ...(b ? { 'Content-Type': 'application/json' } : {}), cookie: Object.entries(jar).map(x => x.join('=')).join('; '), ...h }, body: b && JSON.stringify(b) }); (r.headers.getSetCookie() || []).forEach(c => { const [k, v] = c.split(';')[0].split(/=(.*)/); jar[k] = v; }); const t = Buffer.from(await r.arrayBuffer()); let j = null; try { j = JSON.parse(t); } catch (e) { /* 파일 */ } return { s: r.status, j, t, h: r.headers }; };
  call.jar = x => { if (x) jar = x; return jar; };
  try { await fn(call); } finally { s.kill(); await new Promise(r => s.on('close', r)); }
}
const IMG = { t: 'image', model: 'gemini-nano-banana-3', size: '2K', refs: 1 }, cup = 'data:image/jpeg;base64,' + fs.readFileSync(path.join(__dirname, '../sample/cup.jpg')).toString('base64');
const photo = (o = {}) => ({ prompt: 'x', productImages: [cup], imageSize: '2K', model: IMG.model, aspect: '4:5', ...o });
const K = { GEMINI_API_KEY: 'fake', APP_PASSWORD: 'test-password', DAILY_LIMIT_USD: '1' };
const PAID = [['/api/photo', photo()], ['/api/analyze', { productImages: [cup] }], ['/api/review', {}], ['/api/video2', { prompt: 'x', image: cup }], ['/api/quote', { items: [IMG] }], ['/api/assemble', {}], ['/api/video', {}]];
(async () => {
  await boot({ GEMINI_API_KEY: 'fake' }, async c => { let all = true; for (const [u, b] of PAID) all = all && (await c('POST', u, b)).s === 503; ok('비밀번호 없는 서버: 모든 생성 주소 503 잠금', all); ok('  → config 에 ready:false', (await c('GET', '/api/config')).j.auth.ready === false); });
  await boot({ GEMINI_API_KEY: 'fake', APP_PASSWORD: 'short' }, async c => ok('8자 미만 비밀번호도 잠금', (await c('POST', '/api/quote', { items: [IMG] })).s === 503));
  await boot(K, async c => {
    let all = true; for (const [u, b] of PAID) all = all && (await c('POST', u, b)).s === 401; ok('로그인 전: 모든 생성 주소 401', all);
    ok('로그인 전 config 에 사용액이 안 보임', !(await c('GET', '/api/config')).j.usage);
    ok('틀린 비밀번호 401', (await c('POST', '/api/login', { password: 'nope' })).s === 401);
    c.jar({ vm_s: `${Date.now() + 1e9}.forged` }); ok('위조 쿠키 401', (await c('POST', '/api/quote', { items: [IMG] })).s === 401); c.jar({});
    ok('다른 사이트에서 보낸 요청 403', (await c('POST', '/api/login', { password: K.APP_PASSWORD }, { origin: 'https://evil.example' })).s === 403);
    const l = await c('POST', '/api/login', { password: K.APP_PASSWORD }); ok('맞는 비밀번호 → HttpOnly·SameSite 쿠키', l.s === 200 && /HttpOnly; SameSite=Strict/.test(l.h.get('set-cookie')));
    ok('https 뒤에서는 Secure 쿠키', /Secure/.test((await c('POST', '/api/login', { password: K.APP_PASSWORD }, { 'x-forwarded-proto': 'https' })).h.get('set-cookie')));
    const n0 = nCalls();
    ok('견적 없이 생성 → 402, 외부 호출 0', (await c('POST', '/api/photo', photo())).s === 402 && nCalls() === n0);
    let q = (await c('POST', '/api/quote', { items: [IMG, IMG] })).j; ok('견적 금액 = 단가 × 장수', q.total === 0.1048, q);
    ok('확인 전 생성 → 402', (await c('POST', '/api/photo', photo({ approval: q.id }))).s === 402 && nCalls() === n0);
    await c('POST', '/api/approve', { id: q.id });
    ok('확인한 것보다 비싼 모델 → 402', (await c('POST', '/api/photo', photo({ approval: q.id, model: 'gemini-3-pro-image' }))).s === 402 && nCalls() === n0);
    ok('확인한 것보다 큰 해상도 → 402', (await c('POST', '/api/photo', photo({ approval: q.id, imageSize: '4K' }))).s === 402 && nCalls() === n0);
    const p1 = await c('POST', '/api/photo', photo({ approval: q.id })); ok('확인 후 1장 → 이미지·모델·시간·금액 반환', p1.s === 200 && /^data:image/.test(p1.j.image) && p1.j.model === IMG.model && p1.j.usd === 0.0524 && p1.j.ms > 0, p1.j && p1.j.error);
    await c('POST', '/api/photo', photo({ approval: q.id })); ok('2장 확인 → 3번째는 402', (await c('POST', '/api/photo', photo({ approval: q.id }))).s === 402 && nCalls() === n0 + 2);
    ok('사용액 집계', (await c('GET', '/api/config')).j.usage.spent === 0.1048);
    ok('한도를 넘는 견적은 over 표시 + 확인 거절', await (async () => { const b = (await c('POST', '/api/quote', { items: Array(20).fill(IMG) })).j; return b.over && (await c('POST', '/api/approve', { id: b.id })).s === 402; })());
    ok('표에 없는 모델은 견적 불가', (await c('POST', '/api/quote', { items: [{ ...IMG, model: 'unknown' }] })).s === 400);
    // 영상 → 편집
    const V = { t: 'video', engine: 'omni', res: '720p', sec: 3 }; q = (await c('POST', '/api/quote', { items: [V, V] })).j; await c('POST', '/api/approve', { id: q.id });
    const wait = async id => { for (;;) { const s = (await c('GET', '/api/video2/status?id=' + id)).j; if (s.status !== 'running') return s; await new Promise(r => setTimeout(r, 200)); } };
    const vb = { prompt: 'x', image: cup, engine: 'omni', resolution: '720p', aspect: '9:16', approval: q.id };
    ok('확인한 3초를 10초로 늘려 요청 → 402', (await c('POST', '/api/video2', { ...vb, duration: 10 })).s === 402);
    const ids = []; for (let i = 0; i < 2; i++) { const j = (await c('POST', '/api/video2', { ...vb, duration: 3 })).j; await wait(j.id); ids.push(j.id); }
    const a = (await c('POST', '/api/assemble', { cuts: [{ jobId: ids[0], start: 0, dur: 1.5, speed: 'snap' }, { jobId: ids[1], start: 0.2, dur: 2.5, speed: 'real' }], joins: ['flash'], aspect: '9:16', resolution: '720p', gif: true })).j, d = await wait(a.id);
    ok('편집 완성: 정확히 4.0초', d.status === 'done' && d.out.sec === 4, d); ok('GIF 도 생성', !!(d.out && d.out.gif));
    const f = path.join(dir, 'out.mp4'); fs.writeFileSync(f, (await c('GET', '/api/video2/file?id=' + a.id)).t); const pr = JSON.parse(require('child_process').execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration:stream=codec_name,width,height,avg_frame_rate', '-of', 'json', f])); ok('MP4: h264 720×1280 24fps + aac', pr.streams[0].codec_name === 'h264' && pr.streams[0].width === 720 && pr.streams[0].avg_frame_rate === '24/1' && pr.streams[1].codec_name === 'aac' && Math.abs(pr.format.duration - 4) < 0.08, pr);
    ok('지워진 컷 → CLIP_GONE 안내', (await c('POST', '/api/assemble', { cuts: [{ jobId: 'none' }] })).j.code === 'CLIP_GONE');
    // 서버가 쉬었다 켜진 상황: 쿠키의 사용액이 이어지는지
    const used = (await c('GET', '/api/config')).j.usage.spent, jar = c.jar(); K.jar = jar; K.used = used;
    c.jar({}); for (let i = 0; i < 5; i++) await c('POST', '/api/login', { password: 'x' + i }); ok('비밀번호 5번 틀리면 429', (await c('POST', '/api/login', { password: K.APP_PASSWORD })).s === 429);
  });
  const { jar, used, ...E } = K;
  await boot(E, async c => { c.jar(jar); ok('서버 재시작 뒤에도 같은 브라우저는 사용액 유지', (await c('GET', '/api/config')).j.usage.spent === used && used > 0, used); });
  await boot({ ...E, MOCK_FAIL: '429' }, async c => { await c('POST', '/api/login', { password: E.APP_PASSWORD }); const q = (await c('POST', '/api/quote', { items: [IMG] })).j; await c('POST', '/api/approve', { id: q.id }); const n = nCalls(), r = await c('POST', '/api/photo', photo({ approval: q.id })); ok('구글이 거절하면: 다른 모델로 안 넘어감 + 사용액 되돌림', r.s === 502 && nCalls() === n + 1 && (await c('GET', '/api/config')).j.usage.spent === 0); });
  // 와디즈 구성·리워드 계산
  { const W = require('../wadiz.js'), S = require('../story.js'), A = require('../arcs.js');
    ok('두 번째 궁금증: 어느 구성에나 값보다 앞에', Object.keys(W.CATS).every(c => ['first', 'again'].every(r => ['short', 'long'].every(l => Object.keys(A.ARCS).every(a => { const f = W.flow(c, r, l, a), t = f.indexOf('twist'); return t > 1 && (f.indexOf('reward') < 0 || t < f.indexOf('reward')) && f.filter(x => x === 'twist').length === 1 && (r === 'again' || !f.includes('again')) && (r !== 'again' || f.filter(x => x === 'again').length === 1); })))));
    const pl = S.normalize({ strategy: { titles: ['포근한 겨울'], usps: [], spine: { key: '착', turn: '그래서 뒤집었어요' } }, sections: [{ type: 'hero', headline: '착 붙어요' }, { type: 'reward', headline: '값', items: [{ t: '1개', d: '40,000원 | 27,300원 | 30% | 1개 | 선착순 10개' }] }, { type: 'maker', headline: '만든 사람' }] }, 'wadiz', 0), w = S.audit(pl, { name: '후크', type: '자석 걸이', price: '40,000원 27,300원' }, () => null, { cat: 'home', rw: { price: 40000, cost: 9000, fee: 10, list: [{ badge: '', name: '1개', n: 1, price: 29900, qty: 10 }] } }).map(x => x.what).join('\n');
    ok('뼈대 검사: 낱말·뒤집는 줄·물건 이름·값 다름·사람 목소리', ['되풀이할 낱말', '뒤집는 한 줄', '무슨 물건인지', '27,300원', '사람 목소리'].every(k => w.includes(k)));
    const c = W.check([{ badge: '', name: '2세트', n: 2, price: 29900, qty: 50 }, { badge: '', name: '3세트', n: 3, price: 58600, qty: 600 }], { price: 23000, cost: 5000, fee: 10 }, 'food').map(x => x.what).join(); ok('리워드: 많이 살수록 비싸면 알림', /1개 값이 더 비싸요/.test(c) && /500개/.test(c));
    ok('추천 리워드는 스스로 경고에 안 걸림', Object.keys(W.PATS).every(pat => { const i = { price: 39000, cost: 12000, ship: 3000, fee: 15, qty: 300, max: 35, adds: '리필 9000/2000, 파우치 12000/3500', pat }; return !W.check(W.design(i, 'home').list, i, 'home').some(x => x.level !== 'low'); }));
    ok('이전 기록과 후기가 있으면 불만 고치기 추천', A.pick({ record: '1차 100%', reviews: '좋은데 먼지가 많이 붙어서 조금 아쉬웠어요' }, 'home')[0].k === 'fix'); }
  { const W = require('../wadiz.js'), S = require('../story.js'), A = require('../arcs.js'), cats = [...Object.keys(W.CATS), ...Object.keys(W.SUBS).map(k => 'beauty/' + k)]; let f = true, r = true, m = true, u = true;
    for (const c of cats) { for (const rd of ['first', 'again']) for (const l of ['short', 'long']) for (const a of ['', ...Object.keys(A.ARCS)]) { const L = W.flow(c, rd, l, a); f = f && L[0] === 'hero' && ['reward', 'why', 'ship', 'maker'].every(t => L.includes(t)) && L.every(t => S.TYPES[t]) && L.includes('record') === (rd === 'again') && L.includes('review') === (rd === 'again'); }
      for (const pat of ['', ...Object.keys(W.PATS)]) { const i = { price: 40000, cost: 18000, ship: 3000, fee: 12, qty: 300, pat, adds: '리필 5000/1500, 파우치 12,000/4,000' }, d = W.design(i, c), k = d.list.map(x => W.calc(x, i)); r = r && k.length >= 2 && k.every(x => x.price <= x.list && x.price > 0); m = m && k.every(x => x.left > 0); u = u && W.total(d.list, i).qty <= 300; } }
    ok('와디즈: 모든 카테고리 순서에 필수 항목', f); ok('리워드: 정가를 넘지 않음', r); ok('리워드: 원가를 넣으면 손해 없음', m); ok('리워드: 준비한 제품 수를 안 넘음', u);
    const p = S.normalize({ sections: [{ type: 'hero', headline: '누적 3만개 판매' }, { type: 'record', headline: '기록' }] }, 'wadiz', 0), a = S.audit(p, {}, () => null, { cat: 'home', round: 'first' }).map(x => x.what).join(); ok('검수: 기준일·없는 기록 잡음', /기준일/.test(a) && /기록 섹션/.test(a));
    const au = (d, o, b = {}) => S.audit(S.normalize(d, 'wadiz', 0), b, () => null, { round: 'first', ...o }).map(x => x.what).join('\n'), sec = (type, headline, link = '') => ({ type, headline, link });
    ok('줄기: 섹션 이름이 모두 있음, 추천 3개', Object.values(A.ARCS).every(x => x.head.every(h => S.TYPES[h[0]])) && cats.every(c => A.pick({}, c).length === 3));
    ok('광고 표현: 화장품 세포·시술 잡음', /세포/.test(au({ sections: [sec('hero', '세포를 깨우는 크림')] }, { cat: 'beauty/cream' })) && /리프팅/.test(au({ sections: [sec('hero', '리프팅 기기')] }, { cat: 'beauty/device' })));
    ok('광고 표현: 일반 제품에는 화장품 규칙을 안 씀', !/몸속/.test(au({ sections: [sec('hero', '세포 무늬 접시')] }, { cat: 'home' }))); ok('광고 표현: 식품 다이어트 말', /다이어트 효과/.test(au({ sections: [sec('hero', '날씬해지는 구미')] }, { cat: 'beauty/inner' })));
    ok('제목·썸네일 문장도 검사', (x => /제목 후보 1:.*재생/.test(x) && /썸네일 문장 1:.*시술/.test(x))(au({ strategy: { titles: ['재생 크림'], thumbs: [{ small: '시술 없이', big: '탱탱' }] }, sections: [sec('hero', '크림')] }, { cat: 'beauty/cream' })));
    const F = l => ({ sections: [sec('hero', '가', l), sec('empathy', '나', l), sec('solution', '다', l), sec('demo', '라', l), sec('reward', '마')] }); ok('이야기 끊김: 넘기는 말 없으면 잡고, 있으면 조용', /끊기는/.test(au(F(''), { cat: 'home' })) && !/끊기는|꺾이는/.test(au(F('그런데 왜?'), { cat: 'home' })));
    ok('기획 지시문: 줄기·모양·광고 규칙', (x => /strategy\.arc 는 "flip"/.test(x) && /"link":""/.test(x) && /화장품이다/.test(x) && x.length < 20000)(S.planPrompt({ name: 'x', type: '크림' }, 'wadiz', 'long', [], { cat: 'beauty/cream', round: 'first', arc: 'flip' }))); }
  // 힉스필드·fal 엔진
  const vid = (engine, res, sec) => ({ t: 'video', engine, res, sec }), log = () => fs.readFileSync(calls, 'utf8').trim().split('\n').map(JSON.parse);
  const run = async (c, it) => { const q = (await c('POST', '/api/quote', { items: [it] })).j; await c('POST', '/api/approve', { id: q.id }); const r = await c('POST', '/api/video2', { prompt: 'x', image: cup, engine: it.engine, resolution: it.res, duration: it.sec, aspect: '9:16', approval: q.id }); if (!r.j.id) return r.j; for (;;) { const s = (await c('GET', '/api/video2/status?id=' + r.j.id)).j; if (s.status !== 'running') return s; await new Promise(z => setTimeout(z, 50)); } };
  const X = { ...E, DAILY_LIMIT_USD: '20', POLL_MS: '20', HIGGSFIELD_API_KEY: 'kid:sec', FAL_KEY: 'falk' };
  await boot(E, async c => { await c('POST', '/api/login', { password: E.APP_PASSWORD }); const e = (await c('GET', '/api/config')).j.video2.engines; ok('키 없는 엔진은 닫힘', e.omni && !e.kling_hf && !e.kling_fal && !e.seedance, e); const n = nCalls(); ok('키 없이 Kling 요청 → 거절, 호출 0', /HIGGSFIELD_API_KEY/.test((await run(c, vid('kling_hf', '720p', 3))).error) && nCalls() === n); });
  await boot(X, async c => {
    await c('POST', '/api/login', { password: E.APP_PASSWORD }); let n = nCalls();
    const k = await run(c, vid('kling_hf', '1080p', 3)), L = log().slice(n), post = L.filter(l => /image-to-video/.test(l.url));
    ok('힉스필드 Kling: 사진 올림 → 제출 1번 → 영상 받음', k.status === 'done' && post.length === 1 && post[0].body.image_url === 'https://cdn.mock/in.png' && post[0].body.duration === 3 && post[0].body.resolution === '1080p' && post[0].auth === 'Key kid:sec', [k, L]);
    ok('  → 저장소에는 키를 안 보냄', L.filter(l => /up\.mock/.test(l.url)).every(l => !l.auth && l.body.bytes > 1000));
    ok('  → 금액 0.235×3', k.usd === 0.707, k.usd);
    for (const [e, u, f] of [['seed_hf', /bytedance\/seedance-2\.5\/image-to-video/, 'image_url'], ['kling_fal', /queue\.fal\.run\/kling\/v4\/image-to-video/, 'start_image_url'], ['seedance', /queue\.fal\.run\/bytedance/, 'image_url']]) { n = nCalls(); const r = await run(c, vid(e, '720p', 4)), p = log().slice(n).filter(l => l.method === 'POST' && u.test(l.url)); ok(`${e}: 제출 1번, 완료`, r.status === 'done' && p.length === 1 && !!p[0].body[f], r); }
  });
  { // 첫 문장 3안 · 보라색 표시 · 사례 · 촬영 시안
    const H = require('../hooks.js'), S2 = require('../story.js'), W2 = require('../wadiz.js'), K = require('../shoot.js'), b = { type: '스테인리스 텀블러', features: '원터치 뚜껑', rival: '뚜껑이 두 조각이라 샌다', proof: '12시간 뒤에도 얼음' };
    ok('3안: 모든 카테고리에서 서로 다른 3개', Object.keys(W2.CATS).every(c => new Set(H.drafts(b, c).map(x => x.k)).size === 3)); ok('3안: 다시 받으면 안 겹침', H.pick(b, 'home', H.pick(b, 'home').map(x => x.k)).every(x => !H.pick(b, 'home').some(y => y.k === x.k)));
    const n3 = H.normalize({ hooks: [{ type: 'ask', big: 'a' }, { type: 'ask', big: 'b' }, { type: 'zzz', big: 'c' }] }, b, 'home'); ok('3안: 겹치거나 모르는 유형은 초안으로 채움', n3.length === 3 && new Set(n3.map(x => x.k)).size === 3);
    const r = S2.risks('국내 최초, 무조건 안 새요', b, { wz: 1, cat: 'home' }); ok('보라색: 센 말 2개', r.length === 2, r); ok('보라색: "절대 먹지 마세요"는 장난이라 안 칠함', !S2.risks('절대 먹지 마세요!', b, { wz: 1, cat: 'home' }).length);
    const p = S2.applyHook(S2.blank('wadiz', 'long', { cat: 'home', arc: 'pain' }), n3[0]); p.sections[1].body = '무조건 돼요'; const A = S2.audit(p, b, () => null, { cat: 'home' }); ok('검수: 센 말은 막지 않고 보라색', A.some(x => x.level === 'ad' && x.k === '무조건') && !A.some(x => x.level === 'high' && /무조건/.test(x.what)));
    ok('지시문: 미리 막는 말 없음', !/표현을 쓰지 않는다/.test(S2.planPrompt(b, 'wadiz', 'short', [], { cat: 'home', hook: n3[0] }))); ok('사례 3개: 모든 카테고리', Object.keys(W2.CATS).every(c => W2.cases({ price: 39000, cost: 9000, fee: 12 }, c).length === 3 && W2.cases({ price: 39000, cost: 9000, fee: 12, adds: '리필 5000/800' }, c).length === 3));
    ok('촬영: 시연·메이커는 실제 촬영', ['demo', 'maker'].every(t => K.way(S2.section({ type: t }), null, {}).k === 'shoot')); ok('촬영: 모든 섹션 그림', Object.keys(S2.TYPES).every(t => /^<svg[\s\S]*<\/svg>$/.test(K.sketch(S2.section({ type: t }), { cat: 'home' })) && !/NaN|undefined/.test(K.sketch(S2.section({ type: t }), { cat: 'home' }))));
  }
  { // 실제로 한 편 만들어 보며 고친 것
    const W4 = require('../wadiz.js'), S4 = require('../story.js'), i4 = { price: 129000, cost: 47000, ship: 3000, fee: 12, qty: 300, keep: 20 };
    ok('카테고리: 백팩·우산·책장·만년필', ['자전거 출퇴근 백팩:fashion', '우산:home', '책장:home', '만년필:kids', '노트북 가방:fashion', '캠핑 랜턴:sports', '무선 청소기:tech', '드립백 커피:food'].every(x => W4.guess(x.split(':')[0]) === x.split(':')[1]));
    const d4 = W4.design({ ...i4, item: '롤탑 백팩' }, 'fashion'), P4 = d4.list.map(r => r.price); ok('리워드: 비싼 단품은 4개 묶음을 안 만들고 단계 값이 다 다름', d4.list.every(r => r.n <= 2) && new Set(P4).size === P4.length && /롤탑 백팩/.test(d4.list[0].name), d4.list);
    ok('리워드: 어느 단계도 남길 비율 아래로 안 감', d4.list.every(r => W4.calc(r, i4).rate >= .195));
    const sec = x => ({ visual: { kind: 'none' }, ...x }), p4 = S4.normalize({ strategy: { spine: { turn: '지퍼를 아예 뺐어요' } }, sections: [sec({ type: 'hero', headline: 'a' }), sec({ type: 'detail', headline: '지퍼를 **아예 뺐어요**' }), sec({ type: 'point', headline: '늘어나는 8L', items: [{ t: '18L', d: '' }, { t: '26L', d: '' }] }), sec({ type: 'maker', headline: 'b' })] }, 'wadiz', 0);
    ok('디자인: 뒤집는 한 줄은 크게 한마디, 같은 단위 숫자는 막대', p4.sections[1].layout === 'turn' && p4.sections[2].layout === 'bars', p4.sections.map(x => x.layout));
    const A4 = b => S4.audit(p4, b, () => null, { cat: 'fashion' }).filter(a => /없는 숫자/.test(a.what)); ok('검수: 26L-18L=8L 은 지어낸 숫자가 아님', !A4({ size: '18~26L' }).length, A4({ size: '18~26L' })); ok('검수: 근거 없는 8L 은 잡음', A4({ size: '18L, 30L' }).length > 0);
  }
  { // 디자인 시안 · 글자 움직임
    const T = require('../textfx.js'), S3 = require('../story.js'); const th = Object.keys(S3.THEMES || {});
    ok('시안: 늘 서로 다른 3개', [[], T.pick('clean', [])].every(sk => new Set(T.pick('clean', sk)).size === 3)); ok('시안: 다른 3안은 안 겹침', !T.pick('clean', T.pick('clean', [])).some(k => T.pick('clean', []).includes(k)));
    ok('시안: 글꼴·움직임이 모두 있는 것', Object.values(T.LOOKS).every(l => T.FONTS[l.f] && T.MARKS[l.hs] && Object.values(l.fx).every(k => T.ANIMS[k]))); ok('시안: 글꼴이 다 다름', new Set(Object.values(T.LOOKS).map(l => l.f)).size === Object.keys(T.LOOKS).length);
    console.log('   글꼴', Object.keys(T.FONTS).length, '움직임', Object.keys(T.ANIMS).length, '시안', Object.keys(T.LOOKS).length);
  }
  { const B = require('../blocks.js'), S = require('../story.js'), y = B.LIST, img = () => null, pl = secs => ({ ...S.blank('wadiz', 'short', {}), sections: secs });
    ok('단락: 이름표 안 겹침', new Set(y.map(t => t.k)).size === y.length); ok('단락: 모두 묶음 이름이 있음', y.every(t => B.GROUPS[t.g] && t.ko && t.when && t.secs.length)); ok('단락: 늘리기 순서에 없는 단락이 없음', B.ORDER.every(k => B.get(k)));
    ok('단락: 받침에 맞는 조사', B.put('{p은} {p을} {p으로}', '백팩') === '백팩은 백팩을 백팩으로' && B.put('{p이} {p으로}', '텀블러') === '텀블러가 텀블러로' && B.put('{p으로}', '연필') === '연필로'); ok('단락: 조사 틀이 남지 않음', !/\{p/.test(JSON.stringify(y.flatMap(t => B.make(t.k, { type: '텀블러' })))));
    ok('단락: 고치기 전에는 전부 예시로 잡힘', y.filter(t => !t.free).every(t => B.make(t.k, {}).filter(s => s.sm.length).every(s => S.left(s).length))); const one = B.make('pain_list', {}), before = S.audit(pl(one), {}, img, {}).some(a => a.level === 'high' && /예시 문장/.test(a.what)); one[0].headline = '바꿈'; const half = S.left(one[0]).length; one[0].items.forEach((i, n) => { i.t = '새 말 ' + n; }); ok('단락: 검수가 예시를 잡고, 다 고치면 풀림', before && half === 4 && !S.left(one[0]).length);
    const base = S.blank('wadiz', 'long', { cat: 'fashion' }).sections, r = B.spread(base, B.suggest(base).map(t => t.k), {}); ok('늘리기: 원래 단락 순서는 그대로', r.list.filter(s => base.includes(s)).every((s, i) => s === base[i]) && r.list.length === base.length + r.add.length); ok('늘리기: 첫 화면은 맨 앞, 끝은 안내 글', r.list[0].type === 'hero' && r.list[r.list.length - 1] === base[base.length - 1]); ok('늘리기: 같은 단락을 두 번 안 권함', (() => { const k = B.suggest(r.list); return !k.some(t => r.add.some(s => s.tpl === t.k)); })()); const D = B.dress(base, {}); ok('예시로 시작: 모든 칸이 채워지고 제목이 안 겹침', D.every(s => s.headline) && new Set(D.map(s => s.headline)).size === D.length); ok('쇼핑몰: 와디즈 전용 종류가 안 섞임', y.flatMap(t => B.make(t.k, { shop: true })).every(s => !S.TYPES[s.type].w));
    const q = B.make('compare', {})[0], q2 = B.make('review', {})[0], f = S.applyFill([{ s: q }, { s: q2 }], { list: [{ n: 1, headline: '새 제목', body: '', items: [{ t: '무게', d: '무거움 | 가벼움' }] }, { n: 2, fit: false, why: '후기 없음' }] }); ok('AI로 바꾸기: 맞는 것만 바꾸고 아닌 건 이유와 함께 남김', f.done === 1 && f.skip[0] === '후기 없음' && !S.left(q).length && S.left(q2).length > 0 && q.headline === '새 제목'); ok('AI로 바꾸기: 근거 없는 숫자 금지 문구가 들어감', /절대 만들지 않는다/.test(S.fillPrompt({ type: '가방' }, 'wadiz', pl([q2]), [{ s: q2, when: '' }], [], {})) && !!S.SCHEMA.fill); }
  { const H = require('../handoff.js'), P2 = require('../product.js'), C2 = require('../criteria.js'), CP = require('../plan.js'), PR = require('../pricing.js');
    const e = H.parse(H.TEMPLATE); ok('양식: 빈 양식은 전부 확인 필요', !Object.keys(e.ok).length && e.ask.length >= 9 && !e.rights.photo);
    const src = '```yaml\nproduct_name: "한빛: 텀블러"  # 이름\ncategory: 텀블러\nproduct_group: 생활용품\ncolors: [#112233, #aabbcc]\nsize: 높이 22cm\nmain_benefit: 24시간 보냉\nheadline: 22cm 한 손에\nfixed_parts: |\n  뚜껑 2중\n  손잡이 1개\nclaims:\n- text: 얼음 12시간\n  source: 자체 시험\n- text: 세계 1위\ncuts:\n  - purpose: hero\n    message: 새지 않아요\nrights:\n  photo: 확인함\n  logo: 확인함\n```', h = H.parse(src);
    ok('양식: 값·색·여러 줄 읽기', h.ok.product_name === '한빛: 텀블러' && h.ok.colors === '#112233, #aabbcc' && h.ok.fixed_parts === '뚜껑 2중\n손잡이 1개' && h.cuts.hero === '새지 않아요' && h.rights.logo); ok('양식: 출처 없는 주장·근거 없는 숫자는 안 씀', h.claims.length === 1 && !h.ok.main_benefit && h.ok.headline === '22cm 한 손에' && h.ask.some(a => /세계 1위/.test(a)) && h.ask.some(a => /24/.test(a)));
    const out = H.attach(h.raw, { cuts: [{ n: 1, final_prompt: 'A: b\n\n- c # d' }] }), back = H.parse(out); ok('양식: 원본은 글자 그대로, 더한 내용은 claude 아래', out.includes(h.raw) && back.data.claude.cuts[0].final_prompt === 'A: b\n\n- c # d' && back.ok.product_name === h.ok.product_name); ok('양식: 깨진 줄은 줄 번호로 알림', (() => { try { H.parse('product_name: a\n  이상한 줄'); return false; } catch (x) { return /2번째 줄/.test(x.message); } })()); ok('양식: JSON도 읽음', H.parse('{"product_name":"a","category":"b"}').ok.category === 'b');
    const all = [{ role: 'whole' }, { role: 'detail' }, { role: 'package' }, { role: 'parts' }], K = Object.keys(P2.KINDS); ok('8컷: 모든 제품군이 목적 8개, 컨셉 안 겹침, 안 맞는 컨셉 없음', K.every(k => { const L = P2.set8(k, all, '10cm'); return L.length === 8 && new Set(L.map(x => x.concept)).size === 8 && L.every(x => CP.O[x.concept] && !P2.unfit(k, x.concept) && !x.shoot); }));
    ok('8컷: 크기를 모르면 비교 컷은 실제 촬영으로', K.every(k => P2.set8(k, all, '').find(x => x.id === 'size').shoot) && P2.set8('device', [{ role: 'whole' }], '10cm').find(x => x.id === 'size').concept !== 'set'); ok('8컷: 제품군 방향의 배경·빛 이름이 진짜 있음', K.every(k => P2.DIR[k] && P2.DIR[k].bg.every(x => CP.BG[x]) && P2.DIR[k].light.every(x => CP.LIGHT[x])));
    const worst = Math.max(...K.map(k => CP.worst(CP.make(P2.set8(k, all, '10cm').map(x => ({ id: x.concept })), { c1: '#c8432b', c2: '#f4ede9', dir: P2.DIR[k] }, 3)).score)); ok('8컷: 설계가 서로 다름', worst < 0.5, worst); console.log('   가장 겹치는 두 컷', worst.toFixed(2));
    const A = { same: 10, blend: 9, variety: 9, sell: 9, fact: 10 }, g = (o, x = {}) => C2.grade({ scores: { ...A, ...o }, confirmed: true, rights: true, ...x }); ok('검수표: 배점 합 100, 합격선 90', C2.RUBRIC.reduce((t, r) => t + r.w, 0) === 100 && C2.PASS === 90); ok('검수표: 합격', g({}).state === 'pass'); ok('검수표: 총점이 높아도 제품이 다르면 불합격', g({ same: 7, blend: 10, variety: 10, sell: 10 }).total >= 90 && g({ same: 7, blend: 10, variety: 10, sell: 10 }).state === 'low'); ok('검수표: 즉시 탈락이 만점보다 앞섬', Object.keys(C2.KILLS).every(k => g({ blend: 10, variety: 10, sell: 10 }, { kills: [k] }).state === 'out')); ok('검수표: 대조·권리 확인 전에는 합격 아님', g({}, { confirmed: false }).state === 'wait' && g({}, { rights: false }).state === 'wait' && C2.grade({ scores: C2.suggest({ identity: 10, label: 10, light: 10 }), confirmed: true, rights: true }).state === 'wait'); ok('검수표: 영상은 일관성까지 봐야 함', g({}, { video: true }).todo.includes('영상 일관성') && g({ film: 9 }, { video: true }).state === 'pass'); ok('검수표: 비슷한 컷은 다양성 5점', C2.variety(0.6) === 5 && C2.variety(null) === 10 && C2.variety(0.9) === 0);
    { const r = H.parse('category: 충전기\ncuts:\n  - purpose: hero\n    final_prompt: |\n      LINE: one\n      LINE two\n    negative_prompt: extra buttons\n'); ok('양식: 최종 프롬프트를 글자 그대로 받음', r.prompts.hero.final === 'LINE: one\nLINE two' && r.prompts.hero.neg === 'extra buttons' && !H.parse('category: a').prompts.hero); }
    ok('비용: 기본 한도 0원', PR.DEFAULT_LIMIT === 0); }
  await boot({ ...X, DAILY_LIMIT_USD: '' }, async c => { await c('POST', '/api/login', { password: E.APP_PASSWORD }); const n = nCalls(), u = (await c('GET', '/api/config')).j.usage; const q = await c('POST', '/api/quote', { items: [{ t: 'plan' }] }), a = q.j.id ? await c('POST', '/api/approve', { id: q.j.id }) : { s: 402 }, t = await c('POST', '/api/text', { kind: 'plan', prompt: 'x', approval: q.j.id }); ok('비용: 한도 0원이면 승인도 호출도 안 됨', u.limit === 0 && q.j.over && a.s === 402 && t.s === 402 && nCalls() === n, [u, a.s, t.s]); });
  await boot(X, async c => {
    ok('기획: 로그인 전 401', (await c('POST', '/api/text', { kind: 'plan', prompt: 'x' })).s === 401); await c('POST', '/api/login', { password: E.APP_PASSWORD }); const n = nCalls();
    ok('기획: 확인 없이 402, 호출 0', (await c('POST', '/api/text', { kind: 'plan', prompt: 'x' })).s === 402 && nCalls() === n); ok('기획: 모르는 종류 400', (await c('POST', '/api/text', { kind: 'zzz', prompt: 'x' })).s === 400);
    const q = (await c('POST', '/api/quote', { items: [{ t: 'plan' }] })).j; await c('POST', '/api/approve', { id: q.id }); const r = await c('POST', '/api/text', { kind: 'plan', prompt: 'x', approval: q.id }); ok('기획: 확인 뒤 1번 호출, 구조 반환', r.s === 200 && r.j.data.sections.length > 5 && r.j.usd === 0.06 && nCalls() === n + 1, r.j && r.j.error);
  });
  for (const m of ['402', 'nsfw']) await boot({ ...X, MOCK_HF: m }, async c => { await c('POST', '/api/login', { password: E.APP_PASSWORD }); const r = await run(c, vid('kling_hf', '720p', 3)); ok(`힉스필드 ${m === '402' ? '잔액 부족' : '안전 필터'} → 이유 표시 + 사용액 되돌림`, r.status === 'error' && (await c('GET', '/api/config')).j.usage.spent === 0, r); });
  await boot(E, async c => { let all = true; for (const p of ['/server.js', '/.env', '/.git/config', '/render.yaml', '/test/mock.js', '/package.json']) { const s = (await c('GET', p)).s; all = all && s === 403; } ok('서버 코드·설정 파일은 403', all); ok('화면 파일은 열림', (await c('GET', '/nukki.html')).s === 200 && (await c('GET', '/pricing.js')).s === 200); });
  console.log(bad ? `\n${bad}개 실패` : '\n전부 통과'); process.exit(bad ? 1 : 0);
})();
