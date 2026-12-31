const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let state = { cards: [], deals: [], adminConfigured: true };
let editingCardId = null, cardImageData = '';

async function api(path, body) {
  const r = await fetch(path, body ? { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(body) } : {});
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || '요청이 실패했습니다. 다시 시도해 주세요.');
  return data;
}
function showMsg(el, text, ok) {
  el.textContent = text;
  el.className = ok ? 'ok' : 'error';
  el.classList.remove('hidden');
}

// ---------- 방문자 화면 ----------
function renderVisitor() {
  $('cardList').innerHTML = state.cards.length ? state.cards.map(c => `
    <button class="join-card" data-card="${esc(c.id)}" type="button">
      <span class="join-thumb">${c.image ? `<img src="${c.image}" alt="">` : `<span class="big-title">${esc(c.title)}</span>`}</span>
      <span class="join-body">
        <span class="badge">${esc(c.badge || '모집 중')}</span>
        <h3>${esc(c.title)}</h3>
        ${c.desc ? `<p>${esc(c.desc)}</p>` : ''}
        <span class="join-cta">${c.type === 'google-form' ? '구글폼으로 신청하기 →' : (c.link ? '자세히 보기 →' : '')}</span>
      </span>
    </button>`).join('')
    : '<p class="muted">지금 참여할 수 있는 모집이 없어요.</p>';
  document.querySelectorAll('[data-card]').forEach(el => el.onclick = () => {
    const c = state.cards.find(x => x.id === el.dataset.card);
    if (!c) return;
    if (c.link) window.open(c.link, '_blank', 'noopener');
  });

  const deals = state.deals.length ? state.deals : [{ title: '딜동에서 안산 즉시할인 혜택 보기', image: '', link: 'https://modil.co.kr/deals?type=' + encodeURIComponent('즉시할인') }];
  $('dealList').innerHTML = deals.map(d => `
    <a class="deal-card" href="${esc(d.link)}" target="_blank" rel="noopener">
      ${d.image ? `<img src="${esc(d.image)}" alt="" loading="lazy">` : ''}
      <div class="deal-title">${esc(d.title)}</div>
    </a>`).join('');
  $('dealSyncInfo').textContent = state.dealsSyncedAt
    ? '딜동 즉시할인 게시물 · ' + new Date(state.dealsSyncedAt).toLocaleString('ko-KR') + ' 기준'
    : '';
}
async function loadPublic() {
  try { state = await api('api/public'); renderVisitor(); }
  catch (e) { $('cardList').innerHTML = '<p class="error">페이지를 불러오지 못했습니다. 새로고침해 주세요.</p>'; }
}

// ---------- 로그인 / 처음 설정 ----------
$('adminBtn').onclick = () => {
  const setup = !state.adminConfigured;
  $('setupFields').classList.toggle('hidden', !setup);
  $('setupPw2Wrap').classList.toggle('hidden', !setup);
  $('loginSubmit').textContent = setup ? '아이디·비밀번호 만들기' : '로그인';
  $('loginError').classList.add('hidden');
  $('loginModal').classList.remove('hidden');
};
$('loginSubmit').onclick = async () => {
  try {
    if (!state.adminConfigured) {
      if ($('loginPw').value !== $('loginPw2').value) throw new Error('비밀번호 확인이 일치하지 않습니다.');
      await api('api/setup', { setupCode: $('setupCode').value, id: $('loginId').value, password: $('loginPw').value });
    } else {
      await api('api/login', { id: $('loginId').value, password: $('loginPw').value });
    }
    $('loginModal').classList.add('hidden');
    await loadPublic();
    await openAdmin();
  } catch (e) { showMsg($('loginError'), e.message, false); }
};
document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => b.closest('.modal').classList.add('hidden'));

// ---------- 관리자 화면 ----------
async function openAdmin() {
  const me = await api('api/admin/me');
  $('visitorView').classList.add('hidden');
  $('adminView').classList.remove('hidden');
  $('currentAdminId').textContent = me.id;
  $('credId').value = me.id;
  renderAdminCards(me.cards);
  $('adminDealInfo').textContent = me.dealsSyncedAt
    ? `딜동 즉시할인 ${me.deals.length}건 · 마지막 동기화 ${new Date(me.dealsSyncedAt).toLocaleString('ko-KR')}` + (me.dealsError ? ` · 최근 실패: ${me.dealsError}` : '')
    : '아직 동기화된 딜동 게시물이 없습니다.';
  window.scrollTo(0, 0);
}
$('viewSiteBtn').onclick = async () => {
  $('adminView').classList.add('hidden');
  $('visitorView').classList.remove('hidden');
  await loadPublic();
};
$('logoutBtn').onclick = async () => {
  await api('api/logout', {});
  $('adminView').classList.add('hidden');
  $('visitorView').classList.remove('hidden');
  await loadPublic();
};

$('credSave').onclick = async () => {
  try {
    const r = await api('api/admin/credentials', { id: $('credId').value, password: $('credPw').value, currentPassword: $('credCurrentPw').value });
    $('currentAdminId').textContent = r.id;
    $('credPw').value = $('credCurrentPw').value = '';
    showMsg($('credMsg'), '아이디·비밀번호를 바꿨어요. 직원에게 새 아이디·비밀번호를 공유해 주세요.', true);
  } catch (e) { showMsg($('credMsg'), e.message, false); }
};

$('cardType').onchange = () => {
  const google = $('cardType').value === 'google-form';
  $('cardLinkWrap').firstChild.textContent = google ? '구글폼 링크' : '연결할 링크';
  $('cardLink').placeholder = google ? 'https://docs.google.com/forms/... 또는 https://forms.gle/...' : 'https://';
};
$('cardImage').onchange = () => {
  const file = $('cardImage').files[0];
  if (!file) return;
  const img = new Image();
  img.onload = () => {
    const scale = Math.min(1, 1200 / Math.max(img.width, img.height));
    const cv = document.createElement('canvas');
    cv.width = Math.round(img.width * scale); cv.height = Math.round(img.height * scale);
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
    cardImageData = cv.toDataURL('image/jpeg', 0.85);
    $('cardImagePreview').src = cardImageData;
    $('cardImagePreview').classList.remove('hidden');
    URL.revokeObjectURL(img.src);
  };
  img.src = URL.createObjectURL(file);
};
function resetCardForm() {
  editingCardId = null; cardImageData = '';
  $('cardFormTitle').textContent = '참여하기 카드 올리기';
  $('cardSave').textContent = '카드 올리기';
  $('cardTitle').value = $('cardDesc').value = $('cardLink').value = '';
  $('cardBadge').value = '모집 중';
  $('cardType').value = 'google-form'; $('cardType').onchange();
  $('cardImage').value = '';
  $('cardImagePreview').classList.add('hidden');
  $('removeImageWrap').classList.add('hidden');
  $('removeImage').checked = false;
  $('cardCancel').classList.add('hidden');
}
$('cardCancel').onclick = resetCardForm;
$('cardSave').onclick = async () => {
  try {
    const body = {
      id: editingCardId, type: $('cardType').value, title: $('cardTitle').value,
      desc: $('cardDesc').value, link: $('cardLink').value, badge: $('cardBadge').value,
      image: $('removeImage').checked ? null : (cardImageData || undefined),
    };
    const r = await api('api/admin/cards', body);
    renderAdminCards(r.cards);
    showMsg($('cardMsg'), editingCardId ? '카드를 수정했어요.' : '카드를 올렸어요. 공개 페이지 맨 위에 바로 보입니다.', true);
    resetCardForm();
  } catch (e) { showMsg($('cardMsg'), e.message, false); }
};
function renderAdminCards(cards) {
  state.cards = cards;
  $('adminCardList').innerHTML = cards.length ? cards.map(c => `
    <div class="admin-row">
      <div><b>${esc(c.title)}</b><div class="meta">${c.type === 'google-form' ? '구글폼 신청' : '링크·정보'} · ${esc(c.badge || '')}${c.desc ? ' · ' + esc(c.desc) : ''}</div></div>
      <div class="row-btns">
        <button class="small-btn" data-edit="${esc(c.id)}" type="button">수정</button>
        <button class="small-btn danger" data-del="${esc(c.id)}" type="button">삭제</button>
      </div>
    </div>`).join('') : '<p class="muted">올라간 카드가 없습니다.</p>';
  document.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => {
    const c = state.cards.find(x => x.id === b.dataset.edit);
    if (!c) return;
    editingCardId = c.id; cardImageData = '';
    $('cardFormTitle').textContent = '카드 수정하기';
    $('cardSave').textContent = '수정 저장';
    $('cardType').value = c.type; $('cardType').onchange();
    $('cardTitle').value = c.title; $('cardDesc').value = c.desc || '';
    $('cardLink').value = c.link || ''; $('cardBadge').value = c.badge || '모집 중';
    if (c.image) { $('cardImagePreview').src = c.image; $('cardImagePreview').classList.remove('hidden'); $('removeImageWrap').classList.remove('hidden'); }
    else { $('cardImagePreview').classList.add('hidden'); $('removeImageWrap').classList.add('hidden'); }
    $('cardCancel').classList.remove('hidden');
    $('cardFormTitle').scrollIntoView({ behavior: 'smooth' });
  });
  document.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
    if (!confirm('이 카드를 내릴까요?')) return;
    try {
      const r = await api('api/admin/cards/delete', { id: b.dataset.del });
      renderAdminCards(r.cards);
    } catch (e) { showMsg($('cardMsg'), e.message, false); }
  });
}
$('syncDealsBtn').onclick = async () => {
  try {
    const r = await api('api/admin/sync-deals', {});
    showMsg($('syncMsg'), `딜동 즉시할인 ${r.count}건을 가져왔어요.`, true);
    await openAdmin();
  } catch (e) { showMsg($('syncMsg'), e.message, false); }
};

loadPublic();
