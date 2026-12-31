// 자동 테스트: 임시 데이터로 서버를 띄워 실제 흐름 검증
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const PORT = 3107;
const BASE = `http://localhost:${PORT}`;
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ansan-test-'));
let cookie = '';
let pass = 0, fail = 0;
function check(name, cond, extra = '') {
  if (cond) { pass++; console.log('  PASS', name); }
  else { fail++; console.log('  FAIL', name, extra); }
}
async function req(p, body, useCookie = true) {
  const r = await fetch(BASE + p, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', ...(useCookie && cookie ? { Cookie: cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const set = r.headers.get('set-cookie');
  if (set && set.includes('ansan_session=') && !set.includes('ansan_session=;')) cookie = set.split(';')[0];
  return { status: r.status, data: await r.json().catch(() => ({})) };
}
function start() {
  const proc = spawn('node', ['server.js'], {
    cwd: __dirname,
    env: { ...process.env, PORT: String(PORT), DATA_DIR: dataDir, SETUP_CODE: 'test-setup-code' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('서버 시작 시간 초과')), 10000);
    proc.stdout.on('data', d => { if (String(d).includes('실행 중')) { clearTimeout(t); resolve(proc); } });
    proc.stderr.on('data', d => process.stderr.write('[server] ' + d));
  });
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  console.log('데이터 폴더:', dataDir);
  let proc = await start();

  let r = await req('/api/public', null, false);
  check('기본 카드 2개(플리마켓/AI교육)', r.data.cards?.length === 2 && r.data.cards.some(c => c.title.includes('플리마켓')));
  check('플리마켓 카드가 지정 구글폼으로 연결', r.data.cards.find(c => c.id === 'card-flea')?.type === 'google-form' && r.data.cards.find(c => c.id === 'card-flea')?.link === 'https://docs.google.com/forms/d/e/1FAIpQLScb4CLLpf67O9OXeGmQqscfnjL_EWYY32LnHa_t8kVEhJCMCw/viewform');
  check('AI 교육 카드가 지정 구글폼으로 연결', r.data.cards.find(c => c.id === 'card-ai')?.type === 'google-form' && r.data.cards.find(c => c.id === 'card-ai')?.link === 'https://docs.google.com/forms/d/e/1FAIpQLSeAiJ4EdFXqruBNlxRsubvxO4rc5lHOWQkTiHgVuWfUYDQXHg/viewform');
  check('처음엔 관리자 미설정', r.data.adminConfigured === false);

  r = await req('/api/setup', { setupCode: 'wrong', id: 'staff1', password: 'password123' }, false);
  check('틀린 설정 코드 거부', r.status === 403 && !!r.data.error);
  r = await req('/api/setup', { setupCode: 'test-setup-code', id: 'staff1', password: 'short' }, false);
  check('짧은 비밀번호 거부 + 오류 표시', r.status === 400 && r.data.error.includes('8자'));
  r = await req('/api/setup', { setupCode: 'test-setup-code', id: 'staff1', password: 'password123' }, false);
  check('대표님 설정으로 계정 생성+로그인', r.status === 200 && !!cookie);
  r = await req('/api/setup', { setupCode: 'test-setup-code', id: 'other', password: 'password123' }, false);
  check('설정 후 재설정 차단', r.status === 400);

  r = await req('/api/admin/cards', { type: 'google-form', title: '잘못된 링크 카드', link: 'https://example.com/form' });
  check('구글폼 아닌 신청 링크 거부 + 오류 표시', r.status === 400 && r.data.error.includes('구글폼 링크'));
  r = await req('/api/admin/cards', { type: 'google-form', title: '테스트 모집 카드', desc: '설명', badge: '모집 중', link: 'https://forms.gle/test-google-form' });
  check('구글폼 링크 카드 추가', r.status === 200 && r.data.cards.some(c => c.title === '테스트 모집 카드' && c.link === 'https://forms.gle/test-google-form'));
  const testCard = r.data.cards.find(c => c.title === '테스트 모집 카드');

  r = await req('/api/apply', { cardId: testCard.id, name: '홍길동', phone: '010-1234-5678', memo: '참여하고 싶어요' }, false);
  check('내부 신청 접수 차단(서버에 신청 데이터 저장 안 함)', r.status === 404);

  r = await req('/api/admin/me');
  check('관리자 응답에 내부 신청 목록 없음', !('applications' in r.data));

  await req('/api/logout', {});
  cookie = '';
  r = await req('/api/admin/me', null, false);
  check('로그아웃 후 관리자 접근 차단', r.status === 401);
  r = await req('/api/login', { id: 'staff1', password: 'wrong-password' }, false);
  check('잘못된 로그인 거부 + 오류 표시', r.status === 401 && r.data.error.includes('맞지 않습니다'));
  r = await req('/api/login', { id: 'staff1', password: 'password123' }, false);
  check('정상 로그인', r.status === 200 && !!cookie);

  r = await req('/api/admin/credentials', { id: 'staff2', password: 'newpassword9', currentPassword: 'wrong' });
  check('현재 비밀번호 틀리면 변경 거부', r.status === 401);
  r = await req('/api/admin/credentials', { id: 'staff2', password: 'newpassword9', currentPassword: 'password123' });
  check('아이디·비밀번호 변경', r.status === 200 && r.data.id === 'staff2');

  // 딜동 실제 동기화 (네트워크 필요, 실패 시 분리 보고)
  r = await req('/api/admin/sync-deals', {});
  if (r.status === 200) check(`딜동 즉시할인 실제 동기화 ${r.data.count}건`, r.data.count > 0);
  else console.log('  INFO 딜동 동기화 실패(네트워크/구조):', r.data.error);

  // 서버 재시작 후 유지 확인
  proc.kill(); await sleep(600);
  cookie = '';
  proc = await start();
  r = await req('/api/public', null, false);
  check('재시작 후 카드 유지', r.data.cards.some(c => c.title === '테스트 모집 카드'));
  check('재시작 후 딜동 캐시 유지', Array.isArray(r.data.deals));
  r = await req('/api/login', { id: 'staff2', password: 'newpassword9' }, false);
  check('재시작 후 새 비밀번호 로그인', r.status === 200);
  r = await req('/api/admin/me');
  check('재시작 후에도 내부 신청 목록 없음', !('applications' in r.data));
  r = await req('/api/admin/cards/delete', { id: testCard.id });
  check('카드 삭제', r.status === 200 && !r.data.cards.some(c => c.id === testCard.id));

  const dbRaw = fs.readFileSync(path.join(dataDir, 'db.json'), 'utf8');
  check('비밀번호 평문 미저장(해시만)', !dbRaw.includes('newpassword9') && !dbRaw.includes('password123'));
  check('신청자 개인정보가 서버 DB에 없음', !dbRaw.includes('홍길동') && !dbRaw.includes('010-1234-5678') && !dbRaw.includes('"applications"'));

  proc.kill();
  console.log(`\n결과: ${pass} 통과, ${fail} 실패`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
