/* 가짜 Gemini. 서버를 `node -r ./test/mock.js server.js` 로 켜면 외부로는 한 바이트도 나가지 않음
   MOCK_DIR 의 이미지(png/jpg)와 영상(mp4)을 차례로 돌려줌 */
const fs = require('fs'), path = require('path'), net = require('net'), tls = require('tls');
const D = process.env.MOCK_DIR, list = x => fs.readdirSync(D).filter(f => x.test(f)).sort().map(f => path.join(D, f)), IMG = list(/\.(png|jpe?g)$/), VID = list(/\.mp4$/);
let i = 0, v = 0; const log = o => fs.appendFileSync(path.join(D, 'calls.jsonl'), JSON.stringify(o) + '\n');
const real = net.Socket.prototype.connect; net.Socket.prototype.connect = function (...a) { const h = (a[0] && a[0].host) || (Array.isArray(a[0]) && a[0][0] && a[0][0].host); if (h && !/^(127\.|localhost|::1)/.test(h)) throw new Error('외부 연결 차단: ' + h); return real.apply(this, a); };
tls.connect = () => { throw new Error('외부 연결 차단(tls)'); };
globalThis.fetch = async (url, o = {}) => {
  const b = o.body ? JSON.parse(o.body) : {}, u = String(url).replace(/key=[^&]+/, 'key=***');
  if (/\/files\//.test(u)) { if (/download/.test(u)) return new Response(fs.readFileSync(VID[v++ % VID.length])); return Response.json({ state: 'ACTIVE' }); }
  log({ url: u, model: b.model || /models\/([^:]+)/.exec(u)?.[1], format: b.response_format, parts: (b.input || b.contents?.[0]?.parts || []).length, prompt: (b.input || b.contents?.[0]?.parts || []).map(p => p.text).filter(Boolean).join('') });
  const f = process.env.MOCK_FAIL; if (f) return new Response(JSON.stringify({ error: { message: 'mock ' + f } }), { status: +f });
  if (b.response_format?.type === 'video') { await new Promise(r => setTimeout(r, 200)); return Response.json({ output_video: { uri: 'https://generativelanguage.googleapis.com/v1beta/files/mock123' } }); }
  if (b.response_format?.type === 'image') { await new Promise(r => setTimeout(r, 150)); const p = IMG[i++ % IMG.length]; return Response.json({ usage: { total_output_tokens: 1 }, steps: [{ content: [{ type: 'image', mime_type: /png$/.test(p) ? 'image/png' : 'image/jpeg', data: fs.readFileSync(p).toString('base64') }] }] }); }
  const s = b.generationConfig?.responseSchema?.properties || {};
  if (s.identity) return Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify({ ...Object.fromEntries(Object.keys(s).map(k => [k, 7])), identity: 9, fix: 'deepen the shadows' }) }] } }] });
  return Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify({ productName: '', category: '커피잔', features: '붉은 도자기', size: '지름 약 9cm (추정)', mood: '따뜻한 내추럴', target: '홈카페족', avoid: '차가운 조명', productColor: '#ae2d10', palette: ['#f3e6dc', '#e3d5cb', '#cbb8ab', '#9c8f83', '#6f655c'] }) }] } }] });
};
