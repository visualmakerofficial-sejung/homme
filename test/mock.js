/* 가짜 Gemini. 서버를 `node -r ./test/mock.js server.js` 로 켜면 외부로는 한 바이트도 나가지 않음
   MOCK_DIR 의 이미지(png/jpg)와 영상(mp4)을 차례로 돌려줌 */
const fs = require('fs'), path = require('path'), net = require('net'), tls = require('tls');
const D = process.env.MOCK_DIR, list = x => fs.readdirSync(D).filter(f => x.test(f)).sort().map(f => path.join(D, f)), IMG = list(/\.(png|jpe?g)$/), VID = list(/\.mp4$/);
let i = 0, v = 0; const log = o => fs.appendFileSync(path.join(D, 'calls.jsonl'), JSON.stringify(o) + '\n');
const real = net.Socket.prototype.connect; net.Socket.prototype.connect = function (...a) { const h = (a[0] && a[0].host) || (Array.isArray(a[0]) && a[0][0] && a[0][0].host); if (h && !/^(127\.|localhost|::1)/.test(h)) throw new Error('외부 연결 차단: ' + h); return real.apply(this, a); };
tls.connect = () => { throw new Error('외부 연결 차단(tls)'); };
globalThis.fetch = async (url, o = {}) => {
  const b = typeof o.body === 'string' ? JSON.parse(o.body) : {}, u = String(url).replace(/key=[^&]+/, 'key=***');
  // 가짜 힉스필드·fal
  if (/^https:\/\/cdn\.mock\//.test(u)) return new Response(fs.readFileSync(VID[v++ % VID.length]));
  if (/api\.higgsfield\.ai|queue\.fal\.run|up\.mock/.test(u)) {
    log({ url: u, method: o.method || 'GET', auth: (o.headers || {}).Authorization || '', body: /up\.mock/.test(u) ? { bytes: o.body.length } : b });
    if (/generate-upload-url/.test(u)) return Response.json({ upload_url: 'https://up.mock/put', public_url: 'https://cdn.mock/in.png' });
    if (/up\.mock/.test(u)) return new Response('');
    if (/\/requests\/.*\/status/.test(u)) return Response.json(process.env.MOCK_HF === 'nsfw' ? { status: 'nsfw' } : { status: 'completed', video: { url: 'https://cdn.mock/out.mp4' } });
    if (/higgsfield/.test(u)) return process.env.MOCK_HF === '402' ? new Response('{}', { status: 402 }) : Response.json({ request_id: 'req-12345678', status: 'queued' });
    if (o.method === 'POST') return Response.json({ status_url: 'https://queue.fal.run/x/status', response_url: 'https://queue.fal.run/x/out' });
    return Response.json(/status/.test(u) ? { status: 'COMPLETED' } : { video: { url: 'https://cdn.mock/out.mp4' } });
  }
  if (/\/files\//.test(u)) { if (/download/.test(u)) return new Response(fs.readFileSync(VID[v++ % VID.length])); return Response.json({ state: 'ACTIVE' }); }
  log({ url: u, model: b.model || /models\/([^:]+)/.exec(u)?.[1], format: b.response_format, parts: (b.input || b.contents?.[0]?.parts || []).length, prompt: (b.input || b.contents?.[0]?.parts || []).map(p => p.text).filter(Boolean).join('') });
  const f = process.env.MOCK_FAIL; if (f) return new Response(JSON.stringify({ error: { message: 'mock ' + f } }), { status: +f });
  if (b.response_format?.type === 'video') { await new Promise(r => setTimeout(r, 200)); return Response.json({ output_video: { uri: 'https://generativelanguage.googleapis.com/v1beta/files/mock123' } }); }
  if (b.response_format?.type === 'image') { await new Promise(r => setTimeout(r, 150)); const p = IMG[i++ % IMG.length]; return Response.json({ usage: { total_output_tokens: 1 }, steps: [{ content: [{ type: 'image', mime_type: /png$/.test(p) ? 'image/png' : 'image/jpeg', data: fs.readFileSync(p).toString('base64') }] }] }); }
  const s = b.generationConfig?.responseSchema?.properties || {};
  const txt = o2 => Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(o2) }] } }] });
  if (s.hooks) return txt({ hooks: [{ type: 'ask', small: '회의실에서 가방을 열었는데', big: '노트북이 **젖어 있던 적**\n있으세요?', sub: '뒤집어도 멀쩡한 텀블러', next: ['뚜껑이 문제였어요', '한 조각으로 바꿨어요', '거꾸로 들어볼게요'], thumbSmall: '가방 속', thumbBig: '물난리 끝', scene: '가방 안에 젖은 노트북', why: '불편을 구체적으로 적어주셨어요', need: '젖은 가방 사진' }, { type: 'ban', small: '업계 최초', big: '컵에 담지 마세요', sub: '무조건 안 새요', next: [], thumbSmall: '', thumbBig: '담지 마세요', scene: '빈 컵', why: '', need: '' }, { type: 'number', small: '세어 봤습니다', big: '**12시간** 뒤에도 얼음', sub: '실내 24도 기준', next: [], thumbSmall: '실내 24도', thumbBig: '12시간', scene: '얼음', why: '', need: '' }] });
  if (s.strategy) return txt(JSON.parse(fs.readFileSync(process.env.MOCK_PLAN || path.join(__dirname, 'mock-plan.json'), 'utf8')));
  if (s.section) return txt({ section: { type: 'point', goal: 'mock', eyebrow: 'MOCK', headline: '다시 쓴 **가짜 응답** 제목', body: '가짜 응답 본문이에요.', items: [], visual: { kind: 'gen', desc: '가짜 장면', photo: 0 }, need: [] } });
  if (s.verdict) return txt({ score: 62, verdict: '가짜 응답: 근거가 약해요', issues: [{ n: 2, level: 'high', what: '가짜 지적', fix: '가짜 해결' }] });
  if (s.identity) return Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify({ ...Object.fromEntries(Object.keys(s).filter(k => k !== 'errors').map(k => [k, 7])), identity: 9, fix: 'deepen the shadows', ...(s.errors ? { errors: JSON.parse(process.env.MOCK_ERRORS || '[]') } : {}) }) }] } }] });
  return Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify({ productName: '', category: '커피잔', features: '붉은 도자기', size: '지름 약 9cm (추정)', mood: '따뜻한 내추럴', target: '홈카페족', avoid: '차가운 조명', productColor: '#ae2d10', palette: ['#f3e6dc', '#e3d5cb', '#cbb8ab', '#9c8f83', '#6f655c'], ...(s.kind ? JSON.parse(process.env.MOCK_AN || '{"kind":"living","facts":"손잡이 1개","matter":"원두","unseen":"","photos":[]}') : {}) }) }] } }] });
};
