// 안산소식 링크 페이지 - 독립 웹앱 (의존성 없음, Node 18+)
// 저장: DATA_DIR/db.json (원자적 쓰기). 영구 볼륨/DB 연결 지점은 README 참고.
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const KAKAO = 'http://pf.kakao.com/_WxhMmV/chat';
const DEAL_URL = 'https://modil.co.kr/deals?type=' + encodeURIComponent('즉시할인');
const FLEA_GOOGLE_FORM = 'https://docs.google.com/forms/d/e/1FAIpQLScb4CLLpf67O9OXeGmQqscfnjL_EWYY32LnHa_t8kVEhJCMCw/viewform';
const AI_GOOGLE_FORM = 'https://docs.google.com/forms/d/e/1FAIpQLSeAiJ4EdFXqruBNlxRsubvxO4rc5lHOWQkTiHgVuWfUYDQXHg/viewform';

fs.mkdirSync(DATA_DIR, { recursive: true });

const defaultDb = () => ({
  admin: null, // {id, salt, hash}
  sessions: {}, // token -> {expires}
  loginFails: {}, // ip -> {count, until}
  cards: [
    { id: 'card-flea', type: 'google-form', title: '플리마켓 셀러 참여 신청', desc: '안산 플리마켓 셀러 모집에 신청하세요.', image: '', link: FLEA_GOOGLE_FORM, badge: '모집 중', createdAt: Date.now() },
    { id: 'card-ai', type: 'google-form', title: 'AI 교육 신청', desc: 'AI 교육 참여 신청을 받습니다.', image: '', link: AI_GOOGLE_FORM, badge: '모집 중', createdAt: Date.now() + 1 },
  ],
  deals: [], // {title, image, link}
  dealsSyncedAt: null,
  dealsError: null,
});

let db;
try { db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); }
catch { db = defaultDb(); save(); }

function save() {
  const tmp = DB_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, DB_FILE);
}

// 신청 데이터는 구글폼에서만 관리합니다. 예전 내부 신청 기록/폼 카드를 서버에서 제거·전환합니다.
let migrated = false;
if ('applications' in db) { delete db.applications; migrated = true; }
for (const card of db.cards || []) {
  if (card.id === 'card-flea' && (card.type !== 'google-form' || card.link !== FLEA_GOOGLE_FORM)) {
    card.type = 'google-form'; card.link = FLEA_GOOGLE_FORM; migrated = true;
  } else if (card.id === 'card-ai' && (card.type !== 'google-form' || card.link !== AI_GOOGLE_FORM)) {
    card.type = 'google-form'; card.link = AI_GOOGLE_FORM; migrated = true;
  } else if (card.type === 'form') {
    card.type = isGoogleFormUrl(card.link) ? 'google-form' : 'link'; migrated = true;
  }
}
if (migrated) save();

function isGoogleFormUrl(link) {
  try {
    const u = new URL(String(link || ''));
    return (u.hostname === 'docs.google.com' && u.pathname.startsWith('/forms/')) || u.hostname === 'forms.gle';
  } catch { return false; }
}

function hashPw(pw, salt) {
  return crypto.scryptSync(pw, salt, 64).toString('hex');
}
function setAdmin(id, pw) {
  const salt = crypto.randomBytes(16).toString('hex');
  db.admin = { id, salt, hash: hashPw(pw, salt) };
  save();
}
function checkPw(pw) {
  if (!db.admin) return false;
  const h = Buffer.from(hashPw(pw, db.admin.salt), 'hex');
  const orig = Buffer.from(db.admin.hash, 'hex');
  return h.length === orig.length && crypto.timingSafeEqual(h, orig);
}

// 환경변수로 처음 아이디/비밀번호를 정해둔 경우 첫 실행 때 해시 저장
if (!db.admin && process.env.ADMIN_ID && process.env.ADMIN_PASSWORD) {
  setAdmin(process.env.ADMIN_ID.trim(), process.env.ADMIN_PASSWORD);
  console.log('[setup] ADMIN_ID/ADMIN_PASSWORD 환경변수로 관리자 계정을 만들었습니다.');
}

function send(res, code, body, type = 'application/json; charset=utf-8') {
  const data = type.startsWith('application/json') ? JSON.stringify(body) : body;
  res.writeHead(code, {
    'Content-Type': type,
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'SAMEORIGIN',
    'Referrer-Policy': 'same-origin',
  });
  res.end(data);
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > 3 * 1024 * 1024) { reject(new Error('too-large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => {
      try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}); }
      catch { reject(new Error('bad-json')); }
    });
    req.on('error', reject);
  });
}
function sessionToken(req) {
  const m = (req.headers.cookie || '').match(/ansan_session=([a-f0-9]{64})/);
  return m ? m[1] : null;
}
function isAdmin(req) {
  const t = sessionToken(req);
  if (!t || !db.sessions[t]) return false;
  if (db.sessions[t].expires < Date.now()) { delete db.sessions[t]; save(); return false; }
  return true;
}
function makeSession(res, req) {
  const t = crypto.randomBytes(32).toString('hex');
  db.sessions[t] = { expires: Date.now() + 7 * 24 * 3600 * 1000 };
  save();
  const secure = req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
  res.setHeader('Set-Cookie', `ansan_session=${t}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${7 * 24 * 3600}${secure}`);
}
const esc = s => String(s ?? '').slice(0, 500);

// ---------- 딜동 즉시할인 동기화 ----------
async function syncDeals() {
  try {
    const r = await fetch(DEAL_URL, { headers: { 'User-Agent': 'AnsanNewsLink/1.0' }, signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const html = await r.text();
    const deals = [];
    const seen = new Set();
    const re = /href="\/deal\/([0-9a-f-]{36})"[^>]*>([\s\S]{0,3000}?)<\/a>/g;
    let m;
    while ((m = re.exec(html)) && deals.length < 12) {
      const id = m[1];
      if (seen.has(id)) continue;
      const block = m[2];
      const alt = (block.match(/<img[^>]*alt="([^"]*)"/) || [])[1] || '';
      let img = (block.match(/<img[^>]*src="([^"]*)"/) || [])[1] || '';
      if (!alt) continue;
      img = img.replace(/&amp;/g, '&');
      if (img.startsWith('/')) img = 'https://modil.co.kr' + img;
      seen.add(id);
      deals.push({ title: alt.replace(/&quot;/g, '"').replace(/&amp;/g, '&'), image: img, link: 'https://modil.co.kr/deal/' + id });
    }
    if (!deals.length) throw new Error('게시물을 찾지 못했습니다');
    db.deals = deals;
    db.dealsSyncedAt = Date.now();
    db.dealsError = null;
    save();
    console.log(`[deals] 딜동 즉시할인 ${deals.length}건 동기화 완료`);
    return { ok: true, count: deals.length };
  } catch (e) {
    db.dealsError = String(e.message || e);
    save();
    console.warn('[deals] 동기화 실패, 기존 카드 유지:', db.dealsError);
    return { ok: false, error: db.dealsError, count: db.deals.length };
  }
}

const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml' };

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;
  try {
    // ----- 공개 API -----
    if (p === '/api/public' && req.method === 'GET') {
      return send(res, 200, {
        cards: db.cards, deals: db.deals, dealsSyncedAt: db.dealsSyncedAt,
        adminConfigured: !!db.admin, kakao: KAKAO,
      });
    }
    // ----- 처음 설정 (대표님만: SETUP_CODE 환경변수 필요) -----
    if (p === '/api/setup' && req.method === 'POST') {
      if (db.admin) return send(res, 400, { error: '이미 관리자 아이디·비밀번호가 설정되어 있습니다.' });
      if (!process.env.SETUP_CODE) return send(res, 400, { error: '호스팅 환경변수 SETUP_CODE가 아직 설정되지 않았습니다. README를 확인해 주세요.' });
      const b = await readBody(req);
      if (b.setupCode !== process.env.SETUP_CODE) return send(res, 403, { error: '설정 코드가 맞지 않습니다.' });
      const id = esc(b.id).trim(), pw = String(b.password || '');
      if (!/^[a-z0-9]{3,30}$/.test(id)) return send(res, 400, { error: '아이디는 영문 소문자·숫자 3~30자로 정해 주세요.' });
      if (pw.length < 8) return send(res, 400, { error: '비밀번호는 8자 이상으로 정해 주세요.' });
      setAdmin(id, pw);
      makeSession(res, req);
      return send(res, 200, { ok: true });
    }

    // ----- 로그인/로그아웃 -----
    if (p === '/api/login' && req.method === 'POST') {
      const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown';
      const fail = db.loginFails[ip];
      if (fail && fail.until > Date.now()) return send(res, 429, { error: '로그인 시도가 많아 잠시 막혔습니다. 10분 뒤 다시 시도해 주세요.' });
      const b = await readBody(req);
      if (!db.admin) return send(res, 400, { error: '아직 관리자 아이디·비밀번호가 설정되지 않았습니다.' });
      if (esc(b.id).trim() !== db.admin.id || !checkPw(String(b.password || ''))) {
        const f = db.loginFails[ip] || { count: 0, until: 0 };
        f.count += 1;
        if (f.count >= 5) { f.until = Date.now() + 10 * 60 * 1000; f.count = 0; }
        db.loginFails[ip] = f; save();
        return send(res, 401, { error: '아이디 또는 비밀번호가 맞지 않습니다.' });
      }
      delete db.loginFails[ip];
      makeSession(res, req);
      return send(res, 200, { ok: true });
    }
    if (p === '/api/logout' && req.method === 'POST') {
      const t = sessionToken(req);
      if (t) { delete db.sessions[t]; save(); }
      res.setHeader('Set-Cookie', 'ansan_session=; HttpOnly; Path=/; Max-Age=0');
      return send(res, 200, { ok: true });
    }

    // ----- 관리자 API -----
    if (p.startsWith('/api/admin/')) {
      if (!isAdmin(req)) return send(res, 401, { error: '관리자 로그인이 필요합니다.' });

      if (p === '/api/admin/me' && req.method === 'GET') {
        return send(res, 200, { id: db.admin.id, cards: db.cards, deals: db.deals, dealsSyncedAt: db.dealsSyncedAt, dealsError: db.dealsError });
      }
      if (p === '/api/admin/credentials' && req.method === 'POST') {
        const b = await readBody(req);
        if (!checkPw(String(b.currentPassword || ''))) return send(res, 401, { error: '현재 비밀번호가 맞지 않습니다.' });
        const id = esc(b.id).trim(), pw = String(b.password || '');
        if (!/^[a-z0-9]{3,30}$/.test(id)) return send(res, 400, { error: '아이디는 영문 소문자·숫자 3~30자로 정해 주세요.' });
        if (pw.length < 8) return send(res, 400, { error: '새 비밀번호는 8자 이상으로 정해 주세요.' });
        setAdmin(id, pw);
        return send(res, 200, { ok: true, id });
      }
      if (p === '/api/admin/cards' && req.method === 'POST') {
        const b = await readBody(req);
        const title = esc(b.title).trim();
        if (!title) return send(res, 400, { error: '카드 제목을 입력해 주세요.' });
        const type = b.type === 'link' ? 'link' : 'google-form';
        const link = esc(b.link).trim();
        if (type === 'google-form' && !isGoogleFormUrl(link)) return send(res, 400, { error: '구글폼 링크를 붙여넣어 주세요. (docs.google.com/forms 또는 forms.gle 주소)' });
        if (link && !/^https?:\/\//.test(link)) return send(res, 400, { error: '링크는 https:// 로 시작해야 합니다.' });
        const image = typeof b.image === 'string' && b.image.startsWith('data:image/') && b.image.length < 2_500_000 ? b.image : '';
        if (b.id) {
          const card = db.cards.find(c => c.id === b.id);
          if (!card) return send(res, 404, { error: '카드를 찾지 못했습니다.' });
          Object.assign(card, { title, desc: esc(b.desc), type, link, badge: esc(b.badge) || '모집 중', image: b.image === null ? '' : (image || card.image) });
        } else {
          db.cards.unshift({ id: crypto.randomUUID(), title, desc: esc(b.desc), type, link, badge: esc(b.badge) || '모집 중', image, createdAt: Date.now() });
        }
        save();
        return send(res, 200, { ok: true, cards: db.cards });
      }
      if (p === '/api/admin/cards/delete' && req.method === 'POST') {
        const b = await readBody(req);
        db.cards = db.cards.filter(c => c.id !== b.id);
        save();
        return send(res, 200, { ok: true, cards: db.cards });
      }
      if (p === '/api/admin/sync-deals' && req.method === 'POST') {
        const r = await syncDeals();
        return send(res, r.ok ? 200 : 502, r.ok ? r : { error: '딜동 동기화 실패: ' + r.error + ' (기존 카드는 그대로 표시됩니다)', count: r.count });
      }
      return send(res, 404, { error: '없는 주소입니다.' });
    }

    // ----- 정적 파일 -----
    if (req.method === 'GET') {
      const file = p === '/' ? 'index.html' : p.slice(1);
      if (/^[a-zA-Z0-9._-]+$/.test(file)) {
        const fp = path.join(__dirname, 'public', file);
        if (fs.existsSync(fp)) return send(res, 200, fs.readFileSync(fp), MIME[path.extname(file)] || 'application/octet-stream');
      }
      // SPA: 알 수 없는 경로는 메인으로
      return send(res, 200, fs.readFileSync(path.join(__dirname, 'public', 'index.html')), MIME['.html']);
    }
    return send(res, 404, { error: '없는 주소입니다.' });
  } catch (e) {
    console.error(e);
    return send(res, 500, { error: '저장 중 문제가 생겼습니다. 다시 시도해 주세요.' });
  }
});

server.listen(PORT, () => {
  console.log(`안산소식 링크 페이지 실행 중: http://localhost:${PORT}`);
  syncDeals();
  setInterval(syncDeals, 30 * 60 * 1000);
});
