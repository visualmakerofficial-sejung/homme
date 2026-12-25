/* ============================================================
   page.js — VISUAL MAKER PAGE: 제품 정보 → 기획 → 이미지 → 디자인 → 검수·내보내기
   · 기획을 확정해야 이미지·디자인으로 넘어감
   · 작업은 이 브라우저에 자동 저장(IndexedDB) + 작업 파일(.json)로 옮길 수 있음
   · 유료 작업은 전부 StudioAPI의 금액 확인창을 거침
   ============================================================ */
(() => {
  const { today, safeName, loadImg, fileToDataURL, toast, makeZip, dataURLBytes, escapeHtml: h, downloadBlob, refJpeg } = VM, U = Pricing.usd;
  const el = id => document.getElementById(id), main = el('main'), T = Story.TYPES;
  const STEPS = ['제품 정보', '기획', '이미지', '디자인', '검수·내보내기'];
  const fresh = () => ({ v: 1, step: 0, mode: 'shop', len: 'short', b: { tone: Story.TONES[0] }, kind: '', pool: [], plans: {}, theme: 'clean', accent: '#d9452b', usd: 0, wview: 'mix', sel: '', ai: {}, round: 'first', arc: '', cat: '', rw: { keep: 20, list: [] } });
  let S = fresh(); const busy = new Map(), IM = new Map();   // IM: 이미지 id → 불러온 <img>
  const plan = () => S.plans[S.mode], photos = () => S.pool.filter(p => p.src === 'photo' && p.product), poolOf = id => S.pool.find(p => p.id === id), imgOf = s => s.img ? poolOf(s.img) || null : null;
  const kindId = () => S.kind || Product.guessKind((S.b.type || '') + ' ' + (S.b.name || '')), pid = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  const wz = () => S.mode === 'wadiz', catId = () => { const t = (S.b.type || '') + ' ' + (S.b.name || ''), c = S.cat || Wadiz.guess(t); return c === 'beauty' ? 'beauty/' + Wadiz.guessSub(t) : c; }, cat = () => Wadiz.get(catId()), opt = () => ({ arc: S.arc || '', cat: catId(), round: S.round, rewards: S.rw.list.length > 0, rw: S.rw });
  // 와디즈: 설득은 이미지로, 약속·정보는 글로 (섹션마다 바꿀 수 있음)
  const outOf = s => !wz() || S.wview === 'design' ? 'img' : S.wview === 'story' ? 'text' : s.out || (Wadiz.TEXT.includes(s.type) ? 'text' : 'img');
  const isAi = p => p.src === 'gen' || p.src === 'gif' && p.meta && !p.shot;

  /* ---------------- 저장 ---------------- */
  const DB = { open: () => new Promise((ok, no) => { const r = indexedDB.open('vm-page', 1); r.onupgradeneeded = () => r.result.createObjectStore('w'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }),
    async run(mode, fn) { const d = await DB.open(); return new Promise((ok, no) => { const t = d.transaction('w', mode), q = fn(t.objectStore('w')); t.oncomplete = () => { d.close(); ok(q.result); }; t.onerror = () => { d.close(); no(t.error); }; }); } };
  let saveT = 0; function touch() { el('saved').textContent = '저장 중…'; clearTimeout(saveT); saveT = setTimeout(async () => { try { await DB.run('readwrite', s => s.put(S, 'cur')); el('saved').textContent = '이 브라우저에 저장됨'; } catch (e) { el('saved').textContent = '자동 저장 안 됨. 작업 파일로 저장하세요'; } }, 500); }
  async function im(p) { if (!p) return null; if (!IM.has(p.id)) IM.set(p.id, await loadImg(p.url)); return IM.get(p.id); }
  const name = () => safeName(S.b.name || '제품'), fbase = () => `${today()}_${name()}_${S.mode === 'wadiz' ? '와디즈' : '상세페이지'}`;

  // 확인·입력창: 미리보기 안에서는 브라우저 기본 창이 막혀서 직접 만듦
  function ask(msg, o = {}) {
    return new Promise(ok => {
      const d = document.createElement('dialog'); d.className = 'pool'; d.innerHTML = `<p style="font-weight:700;margin-bottom:12px"></p>${o.text ? '<textarea class="in" rows="3" style="margin-bottom:12px"></textarea>' : ''}<div class="row"><button class="btn" data-no>취소</button><button class="btn pri" data-ok></button></div>`;
      d.querySelector('p').textContent = msg; d.querySelector('[data-ok]').textContent = o.go || '계속하기'; const t = d.querySelector('textarea'); if (t) t.placeholder = o.text; let v = o.text ? null : false;
      d.querySelector('[data-no]').onclick = () => d.close(); d.querySelector('[data-ok]').onclick = () => { v = t ? t.value.trim() : true; d.close(); }; d.onclose = () => { d.remove(); ok(v); }; document.body.appendChild(d); d.showModal();
    });
  }

  /* ---------------- 공통 화면 ---------------- */
  function steps() {
    el('steps').innerHTML = STEPS.map((t, i) => `<button type="button" data-i="${i}" ${i === S.step ? 'aria-current="step"' : ''} ${i > 1 && !(plan() && plan().approved) || i === 1 && !plan() ? 'disabled' : ''}><i>${i + 1}</i>${t}</button>`).join('');
    el('steps').querySelectorAll('button').forEach(b => b.onclick = () => go(+b.dataset.i));
  }
  function conn() {
    const t = StudioAPI.status('text'), i = StudioAPI.status('image'), c = el('conn'), sv = StudioAPI.getServer(); c.className = 'conn' + (i.ok ? '' : ' lock');
    c.innerHTML = i.ok ? `<b>기획·이미지 실제 생성 가능</b>${sv.usage ? ` · 오늘 ${U(sv.usage.spent)} / 한도 ${U(sv.usage.limit)}` : ''}${S.usd ? ` · 이 작업 누적 약 ${U(S.usd)}` : ''}` : i.code === 'LOGIN' ? `<b>잠김</b> · 비밀번호를 넣으면 기획과 이미지를 만들 수 있어요 <button class="link" id="lg">비밀번호 입력</button>` : t.ok ? '<b>기획은 여기서 Claude가 해요 (API 요금 없음)</b> · AI 이미지는 여기서 잠겨 있어요. 가진 사진으로 디자인까지 할 수 있어요' : `<b>AI 잠김</b> · ${h(t.reason)}`;
    const l = el('lg'); if (l) l.onclick = () => StudioAPI.login();
  }
  function go(i) { S.step = i; touch(); render(); scrollTo(0, 0); }
  function render() { steps(); conn(); [v1, v2, v3, v4, v5][S.step](); }
  const grow = t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; };
  function autoGrow(root) { root.querySelectorAll('textarea').forEach(t => { grow(t); t.addEventListener('input', () => grow(t)); }); }
  async function work(key, fn) { if (busy.has(key)) return; busy.set(key, 1); render(); try { await fn(); } catch (e) { toast(e.code === 'CANCELLED' ? '만들지 않았어요. 비용은 없어요' : e.message || String(e)); } busy.delete(key); StudioAPI.dropApprovals(); touch(); render(); }
  const spin = t => `<div class="spin"></div>${t}`, free = () => StudioAPI.status('text').via === 'claude', cost = k => free() ? '' : ` · 약 ${U(Pricing.TEXT[k])}`;

  /* ---------------- 1. 제품 정보 ---------------- */
  const F = (k, t, ph, o = {}) => `<label class="f">${t}${o.s ? `<small>${o.s}</small>` : ''}${o.r ? `<textarea data-b="${k}" rows="${o.r}" placeholder="${ph}">${h(S.b[k] || '')}</textarea>` : `<input data-b="${k}" value="${h(S.b[k] || '')}" placeholder="${ph}">`}</label>`;
  function v1() {
    const P = photos(), wz = S.mode === 'wadiz', miss = P.length ? Product.missing(kindId(), P) : [];
    main.innerHTML = `<h1>무엇을 팔까요?</h1><p class="lead">자료가 구체적일수록 기획이 세져요. 여기 없는 숫자나 후기는 AI가 지어내지 않고 "자료 필요"로 비워 둬요.</p>
    <div class="box"><h2>어디에 올리나요</h2><div class="modes">${Object.entries(Story.MODES).map(([k, m]) => `<button type="button" class="pick" data-mode="${k}" aria-pressed="${k === S.mode}"><b>${m.ko}</b><span>${m.d}</span></button>`).join('')}</div>
      <div class="lab">길이</div><div class="chips">${[['short', '짧게'], ['long', '길게']].map(([k, t]) => [k, `${t} (${wz ? Wadiz.flow(catId(), S.round, k, S.arc).length : k === 'short' ? 12 : 18}섹션 안팎)`]).map(([k, t]) => `<button type="button" data-len="${k}" aria-pressed="${k === S.len}">${t}</button>`).join('')}</div></div>
    <div class="box"><h2>제품 사진 <small class="note">${P.length}/${Product.MAX}</small></h2><div class="photos" id="ph">${P.map(p => `<div class="ph" data-id="${p.id}"><img src="${p.url}" alt=""><button type="button" class="x" aria-label="사진 빼기">×</button>${Product.roleUI(p)}</div>`).join('')}${P.length < Product.MAX ? '<button type="button" class="add" id="addP">사진 넣기<br><span class="note">전체·디테일·패키지·사용 장면</span></button>' : ''}</div>${miss.length ? `<p class="note" style="margin-top:10px">${Product.KINDS[kindId()].ko} 제품은 ${miss.join('·')} 사진이 더 있으면 좋아요.</p>` : ''}</div>
    <div class="box"><div class="row" style="justify-content:space-between"><h2>제품</h2><button type="button" class="link" id="fill" ${busy.has('fill') ? 'disabled' : ''}>${busy.has('fill') ? '사진 읽는 중…' : `사진 보고 채우기${free() ? '' : ' · 약 ' + U(Pricing.TEXT.analyze)}`}</button></div>
      <div class="g2">${F('name', '제품명', '예: 한빛 보온 텀블러 500')}${F('type', '제품 종류', '예: 스테인리스 텀블러')}</div>
      ${F('features', '특징', '이 제품이 가진 특징을 아는 대로 적어주세요', { r: 3 })}
      ${F('target', '누가 어떤 상황에서 쓰나요', '예: 출근길 가방에 넣고 다니다 오후까지 얼음물을 마시는 직장인', { r: 2 })}
      <div class="g2">${F('price', '가격', '예: 정가 39,000원')}${F('size', '크기·용량', '예: 500ml, 높이 22cm')}</div>
      ${F('spec', '스펙·소재·원산지', '예: 본체 스테인리스 304, 뚜껑 PP, 중국 제조', { r: 2 })}
      ${F('proof', '근거 자료', '인증 번호, 시험 결과와 조건, 수상, 판매 실적. 가진 것만', { r: 3, s: '설득력을 가장 크게 바꿔요' })}
      ${F('reviews', '실제 후기', '받은 후기를 그대로 붙여넣기', { r: 2, s: '없으면 비워두세요' })}
      ${F('rival', '기존 제품의 불편', '예: 뚜껑이 새서 가방에 못 넣는다', { r: 2 })}
      ${F('ship', '배송·교환·AS', '예: 평일 2시 이전 당일 발송, 7일 이내 교환', { r: 2 })}</div>
    ${wz ? wadizBox() + `<div class="box"><h2>와디즈에 필요한 것</h2>${S.round === 'again' ? F('record', '이전 펀딩 기록', '예: 누적 3,200만원, 서포터 640명, 평점 4.8 (2026년 12월 기준)', { r: 2, s: '기준일도 같이' }) : ''}${F('maker', '메이커 이름과 이력', '예: 10년 차 금속 가공 엔지니어 김한빛', { r: 2 })}${F('making', '만든 계기와 과정', '어떤 불편에서 시작했고, 무엇이 실패했고, 어떻게 풀었는지', { r: 4 })}${F('why', '와디즈에서 하는 이유·펀딩금 사용', '예: 금형 제작비 마련', { r: 2 })}${F('schedule', '펀딩·발송 일정', '예: 3월 2일 오픈, 4월 10일부터 순차 발송, CJ대한통운', { r: 2 })}<p class="note">메이커 실물 사진도 제품 사진 칸에 같이 넣고 메모에 "메이커"라고 적어주세요. AI 이미지는 쓸 수 없어요.</p></div>` + rewardBox() : ''}
    <details class="box" ${S.b.memo || S.b.avoid ? 'open' : ''}><summary>더 넣기 (기획안·말투·피할 것)</summary>${F('memo', '가지고 있는 기획안·메모', '붙여넣으면 기획에 반영해요', { r: 4 })}${F('facts', '제품 구조', '예: 손잡이 1개, 뚜껑 2중 잠금', { r: 2, s: 'AI 이미지가 틀리지 않게' })}${F('avoid', '피할 것', '예: 물방울 연출, 할인 강조')}
      <div class="g2"><label class="f">말투<select data-b="tone">${Story.TONES.map(t => `<option ${t === S.b.tone ? 'selected' : ''}>${t}</option>`).join('')}</select></label><label class="f">제품군<select id="kind">${Product.kindOptions(S.kind)}</select></label></div></details>
    <div class="sticky"><button class="btn pri big" id="mk" ${busy.has('plan') || !StudioAPI.status('text').ok && StudioAPI.status('text').code !== 'LOGIN' ? 'disabled' : ''}>${busy.has('plan') ? '기획하는 중… (30초~2분)' : (plan() ? '기획 새로 만들기' : '기획 만들기') + cost('plan')}</button><button class="btn" id="blank">AI 없이 빈 틀로 시작</button><button class="link" id="ex">예시 제품 정보 넣어보기</button></div>`;
    if (wz) bindWadiz();
    main.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { S.mode = b.dataset.mode; S.sel = ''; touch(); render(); }); main.querySelectorAll('[data-len]').forEach(b => b.onclick = () => { S.len = b.dataset.len; touch(); render(); });
    main.querySelectorAll('[data-b]').forEach(i => i.oninput = () => { S.b[i.dataset.b] = i.value; touch(); }); autoGrow(main);
    main.querySelectorAll('.ph').forEach(d => { const p = poolOf(d.dataset.id); d.querySelector('.x').onclick = () => { p.product = false; if (!Object.values(S.plans).some(q => q && q.sections.some(s => s.img === p.id))) S.pool = S.pool.filter(x => x !== p); touch(); render(); }; Product.bindRole(d, p, touch); });
    const a = el('addP'); if (a) a.onclick = () => pick(fs => addPhotos(fs, true));
    el('kind').onchange = e => { S.kind = e.target.value; touch(); }; el('fill').onclick = fill; el('mk').onclick = makePlan;
    el('blank').onclick = async () => { if (plan() && !await ask('지금 기획이 빈 틀로 바뀌어요. 계속할까요?')) return; S.plans[S.mode] = Story.blank(S.mode, S.len, opt()); afterPlan(S.plans[S.mode]); go(1); };
    el('ex').onclick = async () => { if (S.b.name && !await ask('적은 내용이 예시로 바뀌어요. 계속할까요?')) return; Object.assign(S.b, EX); touch(); render(); toast('가상의 예시 제품이에요. 실제 판매용으로 쓰지 마세요'); };
  }
  /* ---------------- 와디즈: 카테고리 · 리워드 ---------------- */
  function wadizBox() {
    const C = cat(), id = catId(), [top, sub] = id.split('/'), P = Arcs.pick(S.b, id), f = Wadiz.flow(id, S.round, S.len, S.arc || P[0].k), A = Arcs.ARCS[S.arc], cv = A || Arcs.ARCS[P[0].k], law = Wadiz.banText(Wadiz.lawOf(id, S.b.type));
    return `<div class="box"><h2>카테고리와 펀딩 종류</h2><div class="chips">${Object.entries(Wadiz.CATS).map(([k, c]) => `<button type="button" data-cat="${k}" aria-pressed="${k === top}">${c.ko}</button>`).join('')}</div>${sub ? `<div class="lab">뷰티 세부 종류</div><div class="chips">${Object.entries(Wadiz.SUBS).map(([k, c]) => `<button type="button" data-cat="beauty/${k}" aria-pressed="${k === sub}">${c.ko}</button>`).join('')}</div>` : ''}
      <div class="lab">펀딩</div><div class="chips"><button type="button" data-round="first" aria-pressed="${S.round !== 'again'}">첫 펀딩</button><button type="button" data-round="again" aria-pressed="${S.round === 'again'}">앙코르 (기록·후기 있음)</button></div>
      <div class="lab">이야기 줄기 <span class="note">첫 화면 다음을 무엇으로 끌고 갈지</span></div><div class="chips"><button type="button" data-arc="" aria-pressed="${!A}">자료 보고 고르기</button>${[...new Set([...P.map(x => x.k), ...Object.keys(Arcs.ARCS)])].map(k => `<button type="button" data-arc="${k}" aria-pressed="${k === S.arc}">${Arcs.ARCS[k].ko}${P.some(x => x.k === k) ? ' <i class="rec">추천</i>' : ''}</button>`).join('')}</div>
      <div class="arc"><p><b>${A ? A.ko : `지금 자료로는 "${cv.ko}"`}</b> ${h(cv.d)}.${A ? '' : ` ${P[0].why}.`}</p><ol>${cv.head.map(x => `<li><b>${T[x[0]].ko}</b> ${h(x[1])}<br><span class="note">넘기는 말의 느낌: ${h(x[2])}</span></li>`).join('')}</ol><p class="note">맞는 때: ${h(cv.when)} · 있어야 할 자료: ${h(cv.need)} · 본 프로젝트 ${cv.seen.length}개에서 확인</p></div>
      <div class="learn"><p><b>여는 법</b> ${h(C.open)}</p><p><b>순서</b> ${f.map(t => T[t].ko).join(' → ')}</p><p><b>GIF로 찍을 것</b> ${h(C.gifs.join(', '))}</p><p><b>사진</b> ${h(C.shots)}</p><p><b>믿게 하는 자료</b> ${h(C.proof)}</p><p><b>리워드</b> ${h(C.reward.why)}</p>${law ? `<p><b>광고 표현</b> ${h(law)} <span class="note">법률 검토는 아니에요. 심의는 따로 받으세요.</span></p>` : ''}<p class="note">2026년 12월 25~26일에 본 와디즈 프로젝트 기준. ${h(C.basis)}. 대부분 앞부분만 읽었어요</p></div></div>`;
  }
  const RF = [['price', '정가 (1개)', '39,000'], ['cost', '원가 (포장 포함)', '9,000'], ['ship', '메이커가 내는 배송비', '3,000'], ['fee', '수수료 합계 %', '계약 요율'], ['qty', '준비한 제품 수', '300'], ['max', '가장 큰 할인율 %', ''], ['days', '1개로 쓰는 날수 (선택)', '30'], ['keep', '꼭 남길 비율 %', '20']];
  function rewardBox() {
    const R = S.rw, L = R.list.map(r => Wadiz.calc(r, R)), C = cat(), W = Wadiz.won;
    return `<div class="box" id="rwBox"><h2>리워드 설계 <span class="note">무료 계산</span></h2><p class="note" style="margin-bottom:12px">정가와 원가를 넣으면 카테고리에 맞는 구성을 짜 드려요. 원가를 넣으면 손해 보는 할인은 자동으로 막아요.</p>
      <div class="g3">${RF.map(([k, t, ph]) => `<label class="f">${t}<input inputmode="decimal" data-rw="${k}" value="${h(String(R[k] ?? ''))}" placeholder="${ph || C.reward.max}"></label>`).join('')}</div>
      <label class="f">옵션 <small>색·디자인·사양을 쉼표로. 정가와 원가가 다르면 뒤에 붙여요</small><input data-rw="opts" value="${h(R.opts || '')}" placeholder="예: 화이트, 블랙  또는  32GB 2190000/1450000"></label>
      <div class="lab">구성 방식</div><div class="chips"><button type="button" data-pat="" aria-pressed="${!R.pat}">추천 (${Wadiz.PATS[C.reward.pat]})</button>${Object.entries(Wadiz.PATS).map(([k, t]) => `<button type="button" data-pat="${k}" aria-pressed="${R.pat === k}">${t}</button>`).join('')}</div>
      <div class="row" style="margin-top:14px"><button type="button" class="btn pri" id="rwGo">${L.length ? '다시 짜기' : '리워드 짜기'}</button>${L.length ? '<button type="button" class="btn" id="rwX">리워드표 (엑셀)</button>' : ''}<button type="button" class="link" id="rwAdd">직접 한 줄 추가</button></div>
      ${L.length ? `<div class="scroll"><table class="rw"><thead><tr><th>뱃지</th><th>이름</th><th>개수</th><th>펀딩가</th><th>수량</th><th>할인</th><th>1건 남는 돈</th><th></th></tr></thead><tbody>${L.map((r, i) => `<tr data-r="${i}"><td><input data-k="badge" value="${h(r.badge)}" aria-label="뱃지"></td><td><input data-k="name" value="${h(r.name)}" aria-label="이름"></td><td><input data-k="n" inputmode="numeric" value="${r.n}" aria-label="개수"></td><td><input data-k="price" inputmode="numeric" value="${r.price.toLocaleString('ko-KR')}" aria-label="펀딩가"></td><td><input data-k="qty" inputmode="numeric" value="${r.qty}" aria-label="수량"></td><td class="n" data-d>${r.disc}%</td><td class="n" data-l>${Wadiz.num(R.cost) || r.uc ? W(r.left) : '-'}</td><td><button type="button" class="link" data-del aria-label="지우기">빼기</button></td></tr>`).join('')}</tbody></table></div><div id="rwSum">${rwSum()}</div>` : ''}</div>`;
  }
  function rwSum() {
    const R = S.rw, t = Wadiz.total(R.list, R), c = Wadiz.check(R.list, R, catId());
    return `<p style="margin:10px 0"><b>다 팔리면 매출 ${Wadiz.won(t.sales)}</b>${Wadiz.num(R.cost) ? ` · 남는 돈 약 ${Wadiz.won(t.left)}` : ''} · 제품 ${t.qty.toLocaleString('ko-KR')}개 필요</p>${R.lowered ? '<p class="note">원가 때문에 할인율을 제안보다 낮춘 리워드가 있어요.</p>' : ''}${c.map(x => `<p class="rwc ${x.level}"><b>${h(x.what)}</b> ${h(x.fix)}</p>`).join('')}<p class="note">펀딩을 연 뒤에는 수량을 못 바꾸니 열기 전에 확정하세요. 정가는 실제로 팔거나 팔 가격이어야 해요.</p>`;
  }
  // 리워드표가 바뀌면 기획의 리워드 섹션 숫자도 같이 맞춤
  function syncRw() { S.b.reward = Wadiz.text(S.rw.list, S.rw); const p = S.plans.wadiz, x = p && p.sections.find(q => q.type === 'reward'); if (x && S.rw.list.length) x.items = Wadiz.items(S.rw.list, S.rw); touch(); }
  function bindWadiz() {
    const Q = s => main.querySelectorAll(s); Q('[data-cat]').forEach(b => b.onclick = () => { S.cat = b.dataset.cat; touch(); render(); }); Q('[data-arc]').forEach(b => b.onclick = () => { S.arc = b.dataset.arc; touch(); render(); }); Q('[data-round]').forEach(b => b.onclick = () => { S.round = b.dataset.round; touch(); render(); });
    Q('[data-rw]').forEach(i => { i.oninput = () => { S.rw[i.dataset.rw] = i.value; touch(); }; i.onchange = () => { if (S.rw.list.length) { syncRw(); redoRw(); } }; }); Q('[data-pat]').forEach(b => b.onclick = () => { S.rw.pat = b.dataset.pat; touch(); redoRw(); });
    el('rwGo').onclick = async () => { if (S.rw.list.length && !await ask('지금 리워드표가 새로 짠 표로 바뀌어요. 계속할까요?')) return; try { if (!S.rw.price) S.rw.price = Wadiz.num((S.b.price || '').match(/\d[\d,]*/)) || ''; const d = Wadiz.design(S.rw, catId()); S.rw.list = d.list; S.rw.lowered = d.lowered; syncRw(); redoRw(); } catch (e) { toast(e.message); } };
    el('rwAdd').onclick = () => { S.rw.list.push({ badge: '', name: '새 구성', n: 1, price: Wadiz.num(S.rw.price) || 0, qty: 50 }); syncRw(); redoRw(); }; const x = el('rwX'); if (x) x.onclick = () => downloadBlob(rwXlsx(), `${today()}_${name()}_리워드표.xlsx`);
    Q('[data-r]').forEach(tr => { const i = +tr.dataset.r, r = S.rw.list[i]; tr.querySelectorAll('[data-k]').forEach(q => q.oninput = () => { const k = q.dataset.k; r[k] = ['n', 'price', 'qty'].includes(k) ? Math.max(k === 'n' ? 1 : 0, Math.round(Wadiz.num(q.value))) : q.value; const c = Wadiz.calc(r, S.rw); tr.querySelector('[data-d]').textContent = c.disc + '%'; tr.querySelector('[data-l]').textContent = Wadiz.num(S.rw.cost) || r.uc ? Wadiz.won(c.left) : '-'; el('rwSum').innerHTML = rwSum(); syncRw(); }); tr.querySelector('[data-del]').onclick = () => { S.rw.list.splice(i, 1); syncRw(); redoRw(); }; });
  }
  function redoRw() { const b = el('rwBox'); if (!b) return; b.outerHTML = rewardBox(); bindWadiz(); }
  // 엑셀: 할인율·남는 돈·매출은 수식이라 숫자를 바꾸면 다시 계산됨
  function rwXlsx() {
    const R = S.rw, X = v => String(v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), col = i => String.fromCharCode(65 + i), n0 = Wadiz.num, L = R.list, F0 = 8;
    const cell = (r, i, v, st) => v === '' || v == null ? '' : typeof v === 'object' ? `<c r="${col(i)}${r}" s="${st}"><f>${X(v.f)}</f><v>${v.v}</v></c>` : typeof v === 'number' ? `<c r="${col(i)}${r}" s="${st}"><v>${v}</v></c>` : `<c r="${col(i)}${r}" s="${st}" t="inlineStr"><is><t>${X(v)}</t></is></c>`, row = (r, vs, st) => `<row r="${r}">${vs.map((v, i) => cell(r, i, v, Array.isArray(st) ? st[i] : st)).join('')}</row>`;
    const C = L.map(r => Wadiz.calc(r, R)), t = Wadiz.total(L, R), end = F0 + L.length - 1, rows = [row(1, [`${S.b.name || '제품'} 리워드표`], 1), row(2, ['정가(1개)', n0(R.price)], [0, 2]), row(3, ['원가(1개)', n0(R.cost)], [0, 2]), row(4, ['메이커 부담 배송비', n0(R.ship)], [0, 2]), row(5, ['수수료 합계', n0(R.fee) / 100], [0, 3]), row(7, ['뱃지', '이름', '개수', '1개 정가', '1개 원가', '정가 합계', '펀딩가', '할인율', '수량', '1건 남는 돈', '다 팔릴 때 매출', '다 팔릴 때 남는 돈'], 4)];
    C.forEach((r, k) => { const q = F0 + k; rows.push(row(q, [r.badge, r.name, r.n, r.unit ? n0(r.unit) : { f: '$B$2', v: n0(R.price) }, r.uc ? n0(r.uc) : { f: '$B$3', v: n0(R.cost) }, { f: `C${q}*D${q}`, v: r.list }, r.price, { f: `IF(F${q}=0,0,ROUNDDOWN(1-G${q}/F${q},2))`, v: r.disc / 100 }, r.qty, { f: `G${q}-C${q}*E${q}-$B$4-G${q}*$B$5`, v: r.left }, { f: `G${q}*I${q}`, v: r.price * r.qty }, { f: `J${q}*I${q}`, v: r.left * r.qty }], [0, 0, 2, 2, 2, 2, 2, 3, 2, 2, 2, 2])); });
    rows.push(row(end + 1, ['합계', '', '', '', '', '', '', '', '', '', { f: `SUM(K${F0}:K${end})`, v: t.sales }, { f: `SUM(L${F0}:L${end})`, v: t.left }], [4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 5, 5]));
    const H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', M = 'http://schemas.openxmlformats.org/', f = (name, x) => ({ name, data: enc(H + x) });
    return makeZip([f('[Content_Types].xml', `<Types xmlns="${M}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`),
      f('_rels/.rels', `<Relationships xmlns="${M}package/2006/relationships"><Relationship Id="rId1" Type="${M}officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`), f('xl/workbook.xml', `<workbook xmlns="${M}spreadsheetml/2006/main" xmlns:r="${M}officeDocument/2006/relationships"><sheets><sheet name="리워드" sheetId="1" r:id="rId1"/></sheets></workbook>`),
      f('xl/_rels/workbook.xml.rels', `<Relationships xmlns="${M}package/2006/relationships"><Relationship Id="rId1" Type="${M}officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${M}officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`),
      f('xl/styles.xml', `<styleSheet xmlns="${M}spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="0%"/></numFmts><fonts count="3"><font><sz val="11"/><name val="맑은 고딕"/></font><font><b/><sz val="14"/><name val="맑은 고딕"/></font><font><b/><sz val="11"/><name val="맑은 고딕"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFEDEFF2"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="6"><xf fontId="0"/><xf fontId="1" applyFont="1"/><xf fontId="0" numFmtId="3" applyNumberFormat="1"/><xf fontId="0" numFmtId="164" applyNumberFormat="1"/><xf fontId="2" fillId="2" applyFont="1" applyFill="1"/><xf fontId="2" fillId="2" numFmtId="3" applyFont="1" applyFill="1" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`),
      f('xl/worksheets/sheet1.xml', `<worksheet xmlns="${M}spreadsheetml/2006/main"><cols><col min="1" max="1" width="18" customWidth="1"/><col min="2" max="2" width="28" customWidth="1"/><col min="3" max="12" width="15" customWidth="1"/></cols><sheetData>${rows.join('')}</sheetData></worksheet>`)]);
  }
  // 기획이 새로 생기면: 리워드 숫자는 계산한 표 그대로, 분위기는 카테고리에 맞게
  function afterPlan(p) { if (p.mode !== 'wadiz') return; if (S.rw.list.length) { let x = p.sections.find(q => q.type === 'reward'); if (!x) { x = Story.section({ type: 'reward', headline: '리워드 구성' }); const at = p.sections.findIndex(q => ['choose', 'spec', 'faq', 'why', 'ship', 'maker'].includes(q.type)); p.sections.splice(at < 0 ? p.sections.length : at, 0, x); } x.items = Wadiz.items(S.rw.list, S.rw); } if (!S.themeSet) S.theme = cat().theme; }
  const EX = { name: '(예시) 한빛 텀블러 500', type: '스테인리스 텀블러', features: '진공 이중 구조, 원터치 손잡이 뚜껑, 분말 도장 무광 마감, 차량 컵홀더에 들어가는 지름 7cm', target: '아침에 얼음을 담아 오후 회의까지 마시는 직장인. 가방 안에서 새는 게 걱정인 사람', price: '정가 39,000원', size: '500ml, 높이 22cm, 지름 7cm, 320g', spec: '본체 스테인리스 304, 뚜껑 PP, 패킹 실리콘', proof: '자체 테스트: 실내 24도에서 얼음 200g이 12시간 뒤에도 남음', rival: '뚜껑이 두 조각이라 잃어버리고, 가방 안에서 샌다', ship: '평일 오후 2시 이전 주문 당일 발송, 수령 후 7일 이내 교환', maker: '금속 가공 일을 10년 한 김한빛', making: '회의 때마다 가방에서 샌 텀블러 때문에 노트북을 적신 뒤 만들기 시작. 뚜껑 시제품 6번 실패', reward: '얼리버드 1개 29,900원 / 2개 세트 57,000원', why: '뚜껑 금형 제작비 마련', schedule: '3월 2일 오픈, 4월 10일부터 순차 발송, 택배' };
  function pick(fn, multi = true, accept = 'image/*') { const i = el('picInput'); i.accept = accept; i.multiple = multi; i.value = ''; i.onchange = () => i.files.length && fn([...i.files]); i.click(); }
  async function toPool(f, extra) { if (f.size > 20 * 1024 * 1024) throw new Error(`${f.name}: 20MB를 넘어요`); const raw = await fileToDataURL(f), g = await loadImg(raw), gif = /gif/.test(f.type); const url = gif || Math.max(g.width, g.height) <= 2400 ? raw : await refJpeg(raw, 2400); const p = { id: pid(), src: gif ? 'gif' : 'photo', url, w: g.width, h: g.height, role: 'angle', note: '', name: f.name, ...extra }; S.pool.push(p); return p; }
  async function addPhotos(fs, product) { for (const f of fs.slice(0, Product.MAX - photos().length)) { try { await toPool(f, { product, role: Product.guessRole(f.name, photos().length) }); } catch (e) { toast(e.message && e.message.includes('20MB') ? e.message : `${f.name}: 열 수 없는 이미지예요`); } } if (photos().length && !S.colorSet) { try { const a = await vivid(photos()[0]); if (a) S.accent = a; } catch (e) { /* 무시 */ } } touch(); render(); }
  // 사진 가운데에서 가장 또렷한 색 하나 (배경 회색·갈색은 무시). 없으면 기본색 유지
  async function vivid(p) {
    const g = await im(p), c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), k = Math.min(g.width, g.height) * .7; x.drawImage(g, (g.width - k) / 2, (g.height - k) / 2, k, k, 0, 0, 64, 64); const d = x.getImageData(0, 0, 64, 64).data, B = {};
    for (let i = 0; i < d.length; i += 4) { const [r, q, b] = [d[i], d[i + 1], d[i + 2]], mx = Math.max(r, q, b), mn = Math.min(r, q, b), s = mx ? (mx - mn) / mx : 0; if (d[i + 3] < 200 || s < .5 || mx - mn < 32) continue; const t = mx === r ? ((q - b) / (mx - mn) + 6) % 6 : mx === q ? (b - r) / (mx - mn) + 2 : (r - q) / (mx - mn) + 4, h2 = Math.round(t * 1.5) % 9, w = s * s * Math.sqrt(mx / 255); const e = B[h2] = B[h2] || [0, 0, 0, 0]; e[0] += r * w; e[1] += q * w; e[2] += b * w; e[3] += w; }
    const e = Object.values(B).sort((a, b) => b[3] - a[3])[0]; return e && e[3] > 12 && Math.max(e[0], e[1], e[2]) / e[3] > 95 ? '#' + e.slice(0, 3).map(v => Math.round(v / e[3]).toString(16).padStart(2, '0')).join('') : '';
  }
  const refs = async (list) => Promise.all(list.map(p => refJpeg(p.url, 1536)));
  const fill = () => work('fill', async () => {
    const P = photos(); if (!P.length) throw new Error('제품 사진을 먼저 넣어 주세요');
    const a = await StudioAPI.analyzeProduct(await refs(P), { brief: true }); if (!free()) S.usd += Pricing.TEXT.analyze;
    const set = (k, v) => { if (v && !S.b[k]) S.b[k] = v; }; set('name', a.productName); set('type', a.category); set('features', a.features); set('size', a.size); set('target', a.target); set('facts', a.facts); set('avoid', a.avoid); if (!S.kind) S.kind = a.kind; Product.applyRoles(P, a); toast('빈칸만 채웠어요. AI가 사진만 보고 쓴 거라 확인하세요');
  });
  const roleText = P => P.map(p => ({ role: Product.ROLES[p.role].ko, note: p.note }));
  const makePlan = async () => { if (!S.b.name && !S.b.type) return toast('제품명이나 종류를 적어주세요'); if (plan() && !await ask('지금 기획이 새 기획으로 바뀌어요. 계속할까요?')) return; const mode = S.mode; return work('plan', async () => {
    const P = photos(), r = await StudioAPI.askJson('plan', Story.planPrompt(S.b, mode, S.len, roleText(P), opt()), await refs(P), '상세페이지를 기획할까요?'); S.usd += r.usd || 0;
    const p = Story.normalize(r.data, mode, P.length); p.model = r.model; const maker = P.find(x => /메이커|대표/.test(x.note)); p.sections.forEach(s => { if (s.type === 'maker') s.img = maker ? maker.id : null; else if (s.visual.kind === 'photo') s.img = P[s.visual.photo - 1] ? P[s.visual.photo - 1].id : null; });
    S.plans[mode] = p; afterPlan(p); delete S.ai[mode]; S.step = 1;
  }); };

  /* ---------------- 2. 기획 ---------------- */
  const KINDS = { photo: '실제 사진', gen: 'AI 연출컷', gif: 'GIF', none: '이미지 없음' }, needText = s => [...new Set([...s.need, ...((([s.headline, s.body, ...s.items.flatMap(i => [i.t, i.d])].join(' ')).match(/\[자료 필요[^\]]*\]/g)) || []).map(x => x.replace(/^\[자료 필요:?\s*|\]$/g, ''))])].filter(Boolean);
  const itemsText = s => s.items.map(i => i.d ? `${i.t} :: ${i.d}` : i.t).join('\n'), parseItems = t => t.split('\n').map(l => l.trim()).filter(Boolean).map(l => { const [a, ...b] = l.split('::'); return { t: a.trim(), d: b.join('::').trim() }; });
  // 와디즈: 줄기 · 후킹 단어 · 제목 · 썸네일 문장 · 초반 반응 문장
  const guide = L => `<details class="fx"><summary>쓰는 방법 보기</summary><ul>${L.map(x => `<li><b>${x[0]}</b> ${h(x[1])}</li>`).join('')}</ul></details>`;
  function stratBox(s) {
    const A = Arcs.ARCS[s.arc]; s.hooks = s.hooks || []; s.thumbs = s.thumbs || []; s.launch = s.launch || [];
    return `${A ? `<div class="arc"><p><b>이야기 줄기: ${A.ko}</b> ${h(A.d)}.${s.arcWhy ? ` ${h(s.arcWhy)}` : ''}</p></div>` : ''}
      <label class="f">후킹 단어<small>광고와 제목에 되풀이해 쓸 말. 쉼표로 나눠요</small><input class="in" id="hk" value="${h(s.hooks.join(', '))}" placeholder="예: 착, 한 번에, 가방 속 물난리"></label>
      <div class="lab">프로젝트 제목 후보</div>${s.titles.map((t, i) => `<div class="tl"><textarea class="in" rows="1" data-p="strategy.titles.${i}">${h(t)}</textarea><button class="btn s" data-title="${i}">첫 화면에 넣기</button><button class="link" data-x="titles.${i}">빼기</button></div>`).join('')}<button class="link" data-new="titles">제목 추가</button>${guide(Arcs.TITLES)}
      <div class="lab">썸네일·광고 이미지에 얹을 말 <span class="note">5단계에서 사진에 얹어 저장해요</span></div>${s.thumbs.map((t, i) => `<div class="tb"><textarea class="in" rows="1" data-p="strategy.thumbs.${i}.small" placeholder="작은 윗줄">${h(t.small)}</textarea><textarea class="in hl" rows="1" data-p="strategy.thumbs.${i}.big" placeholder="큰 아랫줄">${h(t.big)}</textarea><textarea class="in" rows="1" data-p="strategy.thumbs.${i}.photo" placeholder="같이 보여줄 장면">${h(t.photo)}</textarea><button class="link" data-x="thumbs.${i}">빼기</button></div>`).join('')}<button class="link" data-new="thumbs">문장 추가</button>${guide(Arcs.THUMBS)}
      <div class="lab">초반 반응을 모으는 문장 <span class="note">오픈예정 글·새소식·광고에 써요</span></div>${s.launch.map((t, i) => `<div class="tl"><b class="wh">${h(t.when)}</b><textarea class="in" rows="1" data-p="strategy.launch.${i}.text">${h(t.text)}</textarea><button class="link" data-x="launch.${i}">빼기</button></div>`).join('')}${Arcs.LAUNCH.some(l => !s.launch.some(x => x.when === l[0])) ? `<div class="chips">${Arcs.LAUNCH.filter(l => !s.launch.some(x => x.when === l[0])).map(l => `<button type="button" data-lw="${l[0]}">+ ${l[0]}</button>`).join('')}</div>` : ''}${guide(Arcs.LAUNCH)}`;
  }
  function v2() {
    const p = plan(); if (!p) return go(0); const s = p.strategy, ti = (path, v, c = '', ph = '') => `<textarea class="in ${c}" rows="1" data-p="${path}" placeholder="${ph}">${h(v || '')}</textarea>`;
    main.innerHTML = `<div class="row" style="justify-content:space-between"><h1>${Story.MODES[S.mode].ko} 기획</h1><button class="btn s" id="md">기획안 저장 (.md)</button></div><p class="lead">여기서 이야기를 끝까지 다듬고 확정하면, 이 내용 그대로 이미지와 디자인을 만들어요. 문장은 바로 고칠 수 있어요.</p>
    <div class="box"><h2>전략</h2><label class="f">핵심 메시지${ti('strategy.message', s.message, 'hl')}</label><label class="f">필요한 상황${ti('strategy.situation', s.situation)}</label>
      ${wz() ? stratBox(s) : s.titles.length ? `<div class="lab">첫 화면 문구 후보 <span class="note">누르면 첫 화면 제목으로 들어가요</span></div><div class="chips">${s.titles.map((t, i) => `<button type="button" data-title="${i}">${h(Story.plain(t))}</button>`).join('')}</div>` : ''}
      <div class="lab">소구점과 근거</div><table class="usp"><thead><tr><th>소구점</th><th>고객에게 생기는 변화</th><th>근거</th></tr></thead><tbody>${s.usps.map((u, i) => `<tr class="${u.proof ? '' : 'none'}"><td>${ti(`strategy.usps.${i}.t`, u.t)}</td><td>${ti(`strategy.usps.${i}.why`, u.why)}</td><td>${ti(`strategy.usps.${i}.proof`, u.proof, '', '근거가 없어요. 자료를 적어주세요')}</td></tr>`).join('')}</tbody></table><button class="link" id="addU">소구점 추가</button>
      ${s.objections.length ? `<div class="lab">살까 말까 망설이는 이유</div>${s.objections.map(o => `<p style="margin-bottom:6px"><b>${h(o.q)}</b> → ${h(o.a)}</p>`).join('')}` : ''}</div>
    ${s.missing.length ? `<div class="box"><h2>이 자료가 있으면 더 잘 팔려요</h2><ul class="need">${s.missing.map(m => `<li>${h(m)}</li>`).join('')}</ul><button class="link" id="back1">1단계로 가서 자료 넣기</button></div>` : ''}
    <h2 style="margin:22px 0 10px">구성 ${p.sections.length}섹션</h2>
    ${p.sections.map((x, i) => { const n = needText(x), b = busy.has('sec' + x.id); return `<article class="sec" data-s="${i}"><div class="no">${i + 1}</div><div><div class="sec-h"><select data-type aria-label="섹션 종류">${Object.entries(T).filter(([, t]) => S.mode === 'wadiz' || !t.w).map(([k, t]) => `<option value="${k}" ${k === x.type ? 'selected' : ''}>${t.ko}</option>`).join('')}</select><div class="row"><button class="btn s" data-a="up" aria-label="위로" ${i ? '' : 'disabled'}>↑</button><button class="btn s" data-a="down" aria-label="아래로" ${i < p.sections.length - 1 ? '' : 'disabled'}>↓</button><button class="btn s" data-a="re" ${b ? 'disabled' : ''}>${b ? '쓰는 중…' : '다시 쓰기' + cost('section')}</button><button class="btn s" data-a="del">빼기</button></div></div>
      <div class="goal">${h(x.goal)}</div>${ti(`sections.${i}.eyebrow`, x.eyebrow, 'eb', '작은 제목')}${ti(`sections.${i}.headline`, x.headline, 'hl', '제목 (강조할 말은 **별표**로)')}${ti(`sections.${i}.body`, x.body, '', '본문')}<textarea class="in" rows="1" data-items placeholder="항목 :: 설명 (한 줄에 하나)">${h(itemsText(x))}</textarea>${i < p.sections.length - 1 && !(wz() && Wadiz.TEXT.includes(x.type)) ? `<div class="lk"><span>다음으로 넘기는 말</span>${ti(`sections.${i}.link`, x.link, '', '다음 제목이 궁금해지는 한마디')}</div>` : ''}
      <div class="vis"><select class="in" data-vk aria-label="이미지 종류">${Object.entries(KINDS).filter(([k]) => !T[x.type].real || k === 'photo' || k === 'none').map(([k, t]) => `<option value="${k}" ${k === x.visual.kind ? 'selected' : ''}>${t}</option>`).join('')}</select>${ti(`sections.${i}.visual.desc`, x.visual.desc, '', '어떤 장면을 보여줄지')}</div>${n.length ? `<p style="margin-top:8px">${n.map(t => `<span class="tag warn">필요: ${h(t)}</span>`).join(' ')}</p>` : ''}</div></article>`; }).join('')}
    <button class="btn" id="addS">섹션 추가</button>
    <div class="sticky"><button class="btn pri big" id="ok">${p.approved ? '이미지 단계로' : '이 기획으로 확정'}</button><span class="note">확정 뒤에도 언제든 고칠 수 있어요</span></div>`;
    autoGrow(main);
    main.querySelectorAll('[data-p]').forEach(t => t.addEventListener('input', () => { const ks = t.dataset.p.split('.'), last = ks.pop(); ks.reduce((o, k) => o[k], p)[last] = t.value; touch(); }));
    main.querySelectorAll('[data-title]').forEach(b => b.onclick = () => { const x = p.sections.find(q => q.type === 'hero') || p.sections[0]; x.headline = s.titles[+b.dataset.title]; touch(); render(); toast('첫 화면 제목에 넣었어요'); });
    const hk = el('hk'); if (hk) hk.oninput = () => { s.hooks = hk.value.split(',').map(x => x.trim()).filter(Boolean); touch(); };
    main.querySelectorAll('[data-x]').forEach(b => b.onclick = () => { const [k, i] = b.dataset.x.split('.'); s[k].splice(+i, 1); touch(); render(); }); main.querySelectorAll('[data-new]').forEach(b => b.onclick = () => { const k = b.dataset.new; s[k].push(k === 'titles' ? '' : { small: '', big: '', photo: '' }); touch(); render(); }); main.querySelectorAll('[data-lw]').forEach(b => b.onclick = () => { s.launch.push({ when: b.dataset.lw, text: '' }); touch(); render(); });
    el('addU').onclick = () => { s.usps.push({ t: '', why: '', proof: '' }); touch(); render(); }; const b1 = el('back1'); if (b1) b1.onclick = () => go(0);
    el('md').onclick = () => downloadBlob(new Blob([Story.toMd(p, S.b, opt())], { type: 'text/markdown' }), `${fbase()}_기획안.md`);
    main.querySelectorAll('.sec').forEach(d => { const i = +d.dataset.s, x = p.sections[i];
      d.querySelector('[data-type]').onchange = e => { x.type = e.target.value; x.layout = T[x.type].lay[0]; x.goal = T[x.type].goal; if (T[x.type].real) { x.visual.kind = 'photo'; if (imgOf(x) && imgOf(x).src !== 'photo') x.img = null; } touch(); render(); };
      d.querySelector('[data-items]').addEventListener('input', e => { x.items = parseItems(e.target.value); touch(); }); d.querySelector('[data-vk]').onchange = e => { x.visual.kind = e.target.value; if (imgOf(x) && x.visual.kind !== imgOf(x).src) x.img = null; touch(); };
      d.querySelectorAll('[data-a]').forEach(b => b.onclick = () => secAct(i, b.dataset.a)); });
    el('addS').onclick = () => { p.sections.push(Story.section({ type: 'point' })); touch(); render(); main.querySelector('.sec:last-of-type').scrollIntoView({ block: 'center' }); };
    el('ok').onclick = () => { p.approved = true; go(2); };
  }
  async function secAct(i, a) {
    const p = plan(), L = p.sections, x = L[i];
    if (a === 'up' && i) [L[i - 1], L[i]] = [L[i], L[i - 1]]; else if (a === 'down' && i < L.length - 1) [L[i + 1], L[i]] = [L[i], L[i + 1]]; else if (a === 'del') { if (!await ask(`"${Story.plain(x.headline) || T[x.type].ko}" 섹션을 뺄까요?`)) return; L.splice(i, 1); } else if (a === 're') { const want = await ask('어떻게 고칠까요?', { text: '예: 더 짧고 담백하게. 비우면 더 구체적으로 써요', go: '다시 쓰기' }); if (want === null) return; return work('sec' + x.id, async () => {
      const P = photos(), r = await StudioAPI.askJson('section', Story.sectionPrompt(S.b, S.mode, p, i, want, roleText(P), opt()), [], '이 섹션을 다시 쓸까요?'); S.usd += r.usd || 0; const n = Story.section({ ...(r.data.section || r.data), type: x.type }, P.length), at = L.findIndex(q => q.id === x.id); if (at >= 0) L[at] = { ...n, id: x.id, layout: x.layout, tone: x.tone, img: x.img, out: x.out, items: x.type === 'reward' && S.rw.list.length ? x.items : n.items, visual: x.img ? { ...n.visual, kind: x.visual.kind } : n.visual };
    }); }
    touch(); render();
  }

  /* ---------------- 3. 이미지 ---------------- */
  const aspectOf = s => S.mode === 'wadiz' && s.type !== 'hero' ? '4:3' : s.layout === 'cover' ? '4:5' : s.layout === 'split' ? '4:5' : '1:1';
  const refsFor = s => Product.pick(photos().filter(p => !/메이커|대표/.test(p.note)), T[s.type].shot, 6);
  const imgItem = s => ({ t: 'image', model: StudioAPI.IMAGE_MODEL, size: s.visual.kind === 'gif' ? '1K' : '2K', refs: Math.max(1, refsFor(s).length) }), vidItem = { t: 'video', engine: 'omni', res: '720p', sec: 3 };
  const itemsOf = s => s.visual.kind === 'gif' ? [imgItem(s), vidItem] : [imgItem(s)], usdOf = s => Pricing.quote(itemsOf(s)).total;
  const TAG = { photo: ['real', '실제 사진'], gen: ['', 'AI 생성'], gif: ['real', 'GIF'] }, tagOf = p => p.src === 'gif' && isAi(p) ? ['', 'AI GIF'] : TAG[p.src];
  function v3() {
    const p = plan(), L = p.sections.filter(s => s.visual.kind !== 'none'), todo = L.filter(s => !imgOf(s) && s.visual.kind !== 'photo' && !busy.has('im' + s.id)), st = StudioAPI.status('image'), lock = !st.ok && st.code !== 'LOGIN', done = L.filter(imgOf).length;
    main.innerHTML = `<h1>기획에 필요한 이미지 ${L.length}장</h1><p class="lead">가진 사진이 있으면 그걸 먼저 쓰세요. 비용이 0이고 믿음도 더 가요. ${wz() ? '실험·시연은 꼭 직접 찍으세요. 휴대폰 영상을 올리면 GIF로 바꿔 드려요. ' : ''}없는 컷만 AI로 만들면 돼요. 지금 ${done}장 준비됐어요.</p>
    ${lock ? `<div class="box"><b>AI 이미지는 여기서 잠겨 있어요.</b> <span class="note">${h(st.reason)}</span></div>` : ''}
    <div class="cuts">${L.map(s => { const m = imgOf(s), b = busy.has('im' + s.id), gif = s.visual.kind === 'gif'; return `<div class="cut" data-id="${s.id}"><div class="im">${m ? `<img src="${m.url}" alt=""><span class="tag ${tagOf(m)[0]}">${tagOf(m)[1]}</span>` : ''}${b ? `<div style="position:relative;background:rgba(255,255,255,.9);padding:14px;border-radius:10px">${spin(gif ? 'GIF 만드는 중' : '만드는 중')}</div>` : m ? '' : h(s.visual.desc || '장면 설명이 없어요')}</div>
      <div class="bd"><b>${p.sections.indexOf(s) + 1}. ${T[s.type].ko} <span class="tag">${KINDS[s.visual.kind]}</span></b>${m && m.meta ? `<span class="note">${h(m.meta)}</span>` : ''}${s.err ? `<span class="err">${h(s.err)}</span>` : ''}<div class="row"><button class="btn s" data-a="pool">${m ? '바꾸기' : '사진 고르기'}</button>${T[s.type].real ? '' : '<button class="btn s" data-a="gif">GIF 만들기 무료</button>'}${T[s.type].real ? '<span class="note">실제 인물 사진만 돼요</span>' : `<button class="btn s" data-a="gen" ${b || lock ? 'disabled' : ''}>${m && m.src !== 'photo' ? '다시' : 'AI로'} ${gif ? 'GIF ' : ''}${U(usdOf(s))}</button>`}${m ? '<button class="btn s" data-a="dl">저장</button>' : ''}</div></div></div>`; }).join('') || '<div class="empty">이미지가 필요한 섹션이 없어요</div>'}</div>
    <div class="sticky"><button class="btn pri big" id="nx">디자인 보기</button>${todo.length ? `<button class="btn big" id="all" ${lock ? 'disabled' : ''}>남은 ${todo.length}장 AI로 만들기 · 약 ${U(Pricing.quote(todo.flatMap(itemsOf)).total)}</button>` : ''}<span class="note">이미지가 없어도 디자인을 먼저 볼 수 있어요</span></div>`;
    main.querySelectorAll('.cut').forEach(d => { const s = L.find(x => x.id === d.dataset.id); d.querySelectorAll('[data-a]').forEach(b => b.onclick = () => b.dataset.a === 'pool' ? choose(s) : b.dataset.a === 'gif' ? makeGif(s) : b.dataset.a === 'dl' ? VM.download(imgOf(s).url, `${fbase()}_${T[s.type].ko.replace(/[^가-힣A-Za-z]/g, '')}.${imgOf(s).src === 'gif' ? 'gif' : /png/.test(imgOf(s).url.slice(0, 20)) ? 'png' : 'jpg'}`) : gen([s])); });
    el('nx').onclick = () => go(3); const a = el('all'); if (a) a.onclick = () => gen(todo);
  }
  function choose(s) {
    const d = el('poolDlg'), ok = S.pool.filter(p => !T[s.type].real || p.src === 'photo');
    d.innerHTML = `<h2>${T[s.type].ko}에 넣을 이미지</h2><p class="note">${h(s.visual.desc)}</p><div class="gridp">${ok.map(p => `<button type="button" data-id="${p.id}"><img src="${p.url}" alt=""><span>${tagOf(p)[1]}</span></button>`).join('') || '<p class="note">아직 없어요</p>'}</div><div class="row"><button class="btn pri" data-up>새 파일 올리기 (사진·GIF)</button>${s.img ? '<button class="btn" data-rm>빼기</button>' : ''}<button class="btn" data-x>닫기</button></div>`;
    const put = p => { s.img = p.id; s.visual.kind = p.src; s.err = ''; d.close(); touch(); render(); };
    d.querySelectorAll('[data-id]').forEach(b => b.onclick = () => put(poolOf(b.dataset.id))); d.querySelector('[data-up]').onclick = () => pick(async fs => { try { put(await toPool(fs[0], { product: false })); } catch (e) { toast('열 수 없는 이미지예요'); } }, false);
    const r = d.querySelector('[data-rm]'); if (r) r.onclick = () => { s.img = null; d.close(); touch(); render(); }; d.querySelector('[data-x]').onclick = () => d.close(); d.showModal();
  }
  // 무료 GIF: 휴대폰 영상 자르기 · 숫자 올라가기 · 사진 넘기기
  function makeGif(s) {
    const d = el('poolDlg'); let mode = 'video', v = null, ph = [];
    const num1 = [...s.items.map(i => i.t), s.headline].map(Story.plain).map(t => (t.match(/[\d,.]*\d\s?[가-힣A-Za-z%℃]{0,3}/) || [''])[0]).find(Boolean) || '';
    const show = () => {
      d.innerHTML = `<h2>GIF 만들기 <span class="note">무료, 이 기기에서 처리</span></h2><p class="note">${h(s.visual.desc)}</p><div class="chips" style="margin:12px 0">${[['video', '내 영상으로'], ['num', '숫자 올라가기'], ['photo', '사진 넘기기']].map(([k, t]) => `<button type="button" data-m="${k}" aria-pressed="${k === mode}">${t}</button>`).join('')}</div>
        ${mode === 'video' ? `<button type="button" class="btn" data-file>${v ? '다른 영상 고르기' : '영상 고르기'}</button>${v ? '<div data-v class="gv"></div><div class="g2" style="margin-top:12px"><label class="f">시작 (초)<input type="range" data-st min="0" max="' + Math.max(0, v.duration - .5).toFixed(1) + '" step="0.1" value="0"></label><label class="f">길이<select data-sec><option value="2">2초</option><option value="3" selected>3초</option><option value="4">4초</option><option value="6">6초</option></select></label><label class="f">비율<select data-ra><option value="1">정사각형</option><option value="0.75">가로 4:3</option><option value="1.25">세로 4:5</option><option value="0">원본</option></select></label><label class="f">속도<select data-sp><option value="1">그대로</option><option value="1.5">1.5배 빠르게</option><option value="2">2배 빠르게</option><option value="0.5">절반 느리게</option></select></label></div>' : '<p class="note" style="margin-top:8px">손과 제품이 크게 나오게, 단색 배경에서 3초만 찍으면 충분해요.</p>'}`
        : mode === 'num' ? `<label class="f">숫자가 든 짧은 말<input data-nt value="${h(num1)}" placeholder="예: 12시간"></label><label class="f">아래 설명<input data-ns placeholder="예: 실내 24도, 얼음 200g 기준"></label><p class="note">입력한 자료에 있는 숫자만 쓰세요.</p>`
        : `<p class="note">2~6장을 순서대로 누르세요. 쓰기 전과 후, 색상 바꿔 보기에 좋아요.</p><div class="gridp">${S.pool.filter(p => p.src !== 'gif').map(p => `<button type="button" data-p="${p.id}" aria-pressed="${ph.includes(p.id)}"><img src="${p.url}" alt=""><span>${ph.includes(p.id) ? ph.indexOf(p.id) + 1 + '번째' : tagOf(p)[1]}</span></button>`).join('') || '<p class="note">사진이 아직 없어요</p>'}</div>`}
        <div class="row" style="margin-top:12px"><button class="btn pri" data-go ${mode === 'video' && !v || mode === 'photo' && ph.length < 2 ? 'disabled' : ''}>GIF 만들기</button><button class="btn" data-x>닫기</button><span class="note" data-pr></span></div>`;
      const q = x => d.querySelector(x); d.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { mode = b.dataset.m; show(); }); q('[data-x]').onclick = () => d.close();
      const f = q('[data-file]'); if (f) f.onclick = () => pick(async fs => { const n = q('[data-pr]'); n.textContent = '영상 여는 중…'; try { const o = await Giffy.open(fs[0]); if (v) v.close(); v = o; show(); } catch (e) { n.textContent = e.message; } }, false, 'video/*');
      const vb = q('[data-v]'); if (vb) { vb.appendChild(v); q('[data-st]').oninput = e => { v.currentTime = +e.target.value; }; }
      d.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { const k = b.dataset.p; ph = ph.includes(k) ? ph.filter(x => x !== k) : ph.length < 6 ? [...ph, k] : ph; show(); });
      q('[data-go]').onclick = async () => { const go = q('[data-go]'), n = q('[data-pr]'), st = p => { n.textContent = `만드는 중 ${Math.round(p * 100)}%`; }; go.disabled = true; n.textContent = '만드는 중…'; try {
        const bg = Layout.THEMES[S.theme].bg, dk = bg < '#5', r = mode === 'video' ? await Giffy.fromVideo(v, { start: +q('[data-st]').value, sec: +q('[data-sec]').value, ratio: +q('[data-ra]').value, speed: +q('[data-sp]').value }, st) : mode === 'photo' ? await Giffy.fromPhotos(await Promise.all(ph.map(k => im(poolOf(k)))), { ratio: 1 }, st) : (await Layout.fonts(q('[data-nt]').value + q('[data-ns]').value, S.theme), await Giffy.countUp(q('[data-nt]').value.trim(), q('[data-ns]').value.trim(), { bg, accent: Layout.legible(S.accent, bg, 4.5), ink: dk ? '#d5d9de' : '#444a52' }, st));
        const p = { id: pid(), src: 'gif', url: await fileToDataURL(new File([r.blob], 'a.gif', { type: 'image/gif' })), w: r.w, h: r.h, role: 'use', note: '', product: false, shot: mode === 'num' || !(mode === 'photo' && ph.some(k => isAi(poolOf(k)))), meta: `${mode === 'video' ? '직접 찍은 영상' : mode === 'num' ? '숫자 GIF' : `사진 ${ph.length}장`} · ${(r.blob.size / 1048576).toFixed(1)}MB · 무료` };
        S.pool.push(p); s.img = p.id; s.visual.kind = 'gif'; s.err = ''; d.close(); touch(); render(); } catch (e) { n.textContent = e.message || 'GIF를 만들지 못했어요'; go.disabled = false; } };
    }; show(); d.onclose = () => { if (v) v.close(); d.onclose = null; }; d.showModal();
  }
  async function gen(list) {
    if (!photos().length) return toast('1단계에서 제품 사진을 먼저 넣어 주세요');
    try { if (!await StudioAPI.confirmCost(list.flatMap(itemsOf), { title: `이미지 ${list.length}장을 만들까요?`, note: list.some(s => s.visual.kind === 'gif') ? 'GIF는 첫 장면 1장과 3초 영상 1개로 만들어요.' : '' })) return toast('만들지 않았어요. 비용은 없어요'); } catch (e) { return toast(e.message); }
    list.forEach(s => { busy.set('im' + s.id, 1); s.err = ''; }); render();
    const all = plan().sections, cp = CutPlan.make(all.map(s => ({ id: T[s.type].shot })), { c1: S.accent, c2: '#e9ecef' }, all.length), q = list.slice();
    await Promise.all([0, 1].map(async () => { while (q.length) { const s = q.shift(); try { await one(s, cp[all.indexOf(s)]); } catch (e) { s.err = e.message || String(e); } busy.delete('im' + s.id); touch(); if (S.step === 2) render(); } })); StudioAPI.dropApprovals(); render();
  }
  async function one(s, cp) {
    const R = refsFor(s), gif = s.visual.kind === 'gif', aspect = gif ? '9:16' : aspectOf(s), b = { ...S.b }; let m = null;
    const pr = Story.imagePrompt(s, b, { refText: Product.refText(R), facts: Product.facts(kindId(), b), plan: cp ? CutPlan.en(cp, { person: /^m_/.test(T[s.type].shot) }) : '', aspect, color: S.accent });
    const url = await StudioAPI.geminiImage(pr, await refs(R), { aspect, size: gif ? '1K' : '2K', model: StudioAPI.IMAGE_MODEL, onMeta: x => { m = x; } }); S.usd += m.usd || 0; const add = async (u, src, meta) => { const g = await loadImg(u), p = { id: pid(), src, url: u, w: g.width, h: g.height, role: 'use', note: '', product: false, meta }; S.pool.push(p); return p; };
    const still = await add(await refJpeg(url, 2400), 'gen', `${m.model} · ${(m.ms / 1000).toFixed(0)}초 · 약 ${U(m.usd)}`); if (!gif) { s.img = still.id; return; }
    const v = await StudioAPI.videoStart({ prompt: Story.motionPrompt(s), image: url, aspect: '9:16', duration: 3, engine: 'omni', resolution: '720p' }), d = await StudioAPI.videoWait(v.id, null, window.__vdPoll || 5000); S.usd += d.usd || 0;
    const a = await StudioAPI.assemble({ cuts: [{ jobId: v.id, start: 0, dur: 3, speed: 'real' }], joins: [], captions: [], aspect: '9:16', resolution: '720p', gif: true, gifCrop: '4:5' }), o = await StudioAPI.videoWait(a.id, null, window.__vdPoll || 2500), bl = await (await fetch(StudioAPI.fileUrl(o.out.gif))).blob();
    s.img = (await add(await fileToDataURL(new File([bl], 'a.gif', { type: 'image/gif' })), 'gif', `${d.model} · 3초 · ${(bl.size / 1048576).toFixed(1)}MB · 약 ${U((m.usd || 0) + (d.usd || 0))}`)).id;
  }

  /* ---------------- 4. 디자인 ---------------- */
  const asStory = () => wz() && S.wview === 'story', NOPAIR = ['hero', 'cta', 'notice', 'spec', 'faq'];
  // 와디즈: 장점마다 POINT 번호, 얇은 줄 + 굵은 줄 제목
  const extra = (s, i) => { if (!wz()) return {}; const P = plan().sections.filter(x => x.type === 'point'); return { pair: !NOPAIR.includes(s.type), label: s.type === 'point' && P.length > 1 ? 'POINT ' + String(P.indexOf(s) + 1).padStart(2, '0') : '' }; };
  async function ctx(s, i) { const p = imgOf(s); return { ...extra(s, i), last: i === plan().sections.length - 1, theme: S.theme, accent: S.accent, tone: Layout.toneOf(s, imgOnly().indexOf(s), imgOnly()), img: await im(p), gif: !!p && p.src === 'gif', hint: s.visual.desc }; }
  const imgOnly = () => plan().sections.filter(s => outOf(s) === 'img');
  const allText = () => plan().sections.map(s => [s.eyebrow, s.headline, s.body, s.link || '', ...s.items.flatMap(i => [i.t, i.d])].join('')).join('') + ((plan().strategy.thumbs || []).map(t => t.small + t.big).join('')) + 'Q0123456789기존 방식이 제품이미지 자리POINT할인%정가원개선착순,.';
  let drawN = 0;
  async function v4() {
    const p = plan(), n = ++drawN; if (!p.sections.some(s => s.id === S.sel)) S.sel = p.sections[0] ? p.sections[0].id : '';
    main.innerHTML = `<h1>디자인</h1><p class="lead">${asStory() ? '와디즈 편집기에 들어갈 모습이에요. 글을 눌러 바로 고칠 수 있어요.' : '페이지의 글자를 누르면 그 자리에서 고칠 수 있어요.'}</p><div class="des"><div id="pg" class="${asStory() ? 'story' : 'page'}"></div><div class="panel" id="pn"></div></div><div class="sticky"><button class="btn pri big" id="nx">검수하기</button><button class="btn big mob" id="sheet">고치기 · 분위기</button></div>`;
    el('nx').onclick = () => go(4); el('sheet').onclick = () => { const o = el('pn').classList.toggle('open'); el('sheet').textContent = o ? '닫기' : '고치기 · 분위기'; }; panel(); if (asStory()) return storyView();
    await Layout.fonts(allText(), S.theme); if (n !== drawN) return; const pg = el('pg');
    for (let i = 0; i < p.sections.length; i++) { const s = p.sections[i], d = document.createElement('div'); d.className = 'blk' + (s.id === S.sel ? ' on' : ''); d.dataset.id = s.id; pg.appendChild(d); if (outOf(s) === 'text') { d.className += ' txt story'; storyBlock(d, s); } else await paint(d, s, i); if (n !== drawN) return; }
  }
  async function paint(d, s, i) {
    const C = await ctx(s, i), L = Layout.build(s, C), k = Math.min(2, (devicePixelRatio || 1)) * Math.min(1, (d.clientWidth || 460) / Layout.W); d.querySelectorAll('canvas,.gifo').forEach(x => x.remove()); const cv = Layout.draw(L, C, k); d.prepend(cv); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', Story.plain(s.headline));
    if (C.gif) { const e = L.els.find(x => x.k === 'i'), g = document.createElement('img'); g.className = 'gifo'; g.src = imgOf(s).url; g.alt = ''; g.style.cssText = `position:absolute;left:${e.x / L.w * 100}%;top:${e.y / L.h * 100}%;width:${e.w / L.w * 100}%;height:${e.h / L.h * 100}%;object-fit:cover`; d.appendChild(g); }
    d.onclick = ev => { if (ev.target.closest('.edit')) return; const r = d.getBoundingClientRect(), q = Layout.W / r.width, x = (ev.clientX - r.left) * q, y = (ev.clientY - r.top) * q; if (S.sel !== s.id) { S.sel = s.id; document.querySelectorAll('.blk').forEach(b => b.classList.toggle('on', b === d)); panel(); } const hit = L.els.filter(e => e.k === 't' && e.ref && x >= e.x - 10 && x <= e.x + e.w + 10 && y >= e.y - 6 && y <= e.y + e.h + 6).pop(); if (hit) editAt(d, s, i, hit, L); };
  }
  function editAt(d, s, i, e, L) {
    document.querySelectorAll('.edit').forEach(x => x.blur()); const ks = e.ref.split('.'), last = ks.pop(), o = ks.reduce((a, k) => a[k], s), t = document.createElement('textarea'); t.className = 'edit'; t.value = o[last]; t.setAttribute('aria-label', '문구 고치기');
    t.style.left = '3%'; t.style.width = '94%'; t.style.top = e.y / L.h * 100 + '%'; d.appendChild(t); grow(t); t.focus(); let off = false;
    const end = keep => { if (off) return; off = true; const v = t.value.trim(); t.remove(); if (keep && v !== o[last]) { o[last] = v; touch(); paint(d, s, i); } }; t.onblur = () => end(true); t.oninput = () => grow(t); t.onkeydown = k => { if (k.key === 'Escape') end(false); };
  }
  function panel() {
    const p = plan(), i = p.sections.findIndex(s => s.id === S.sel), s = p.sections[i], pn = el('pn'); if (!pn) return;
    pn.innerHTML = `${S.mode === 'wadiz' ? `<div class="box"><h2>와디즈 보기</h2><div class="chips">${[['mix', '섞기 (추천)'], ['story', '글·사진 분리'], ['design', '전부 이미지']].map(([k, t]) => `<button type="button" data-wv="${k}" aria-pressed="${S.wview === k}">${t}</button>`).join('')}</div><p class="note" style="margin-top:8px">${{ mix: '많이 팔린 프로젝트는 설득 부분을 글자까지 디자인한 이미지와 GIF로, 메이커·발송 같은 약속은 글로 쓴 경우가 많았어요. 와디즈 공식 가이드는 본문을 글로 쓰라고 권해요.', story: '와디즈 공식 가이드 방식이에요. 이미지에는 글자를 넣지 않아요.', design: '메이커·발송 정보까지 이미지가 돼요. 검색과 화면 읽기에는 불리해요.' }[S.wview]}</p></div>` : ''}
    ${s ? `<div class="box"><h2>${i + 1}. ${T[s.type].ko}</h2>${wz() && S.wview === 'mix' ? `<div class="chips" style="margin-bottom:12px">${[['img', '이미지로'], ['text', '글로']].map(([k, t]) => `<button type="button" data-out="${k}" aria-pressed="${outOf(s) === k}">${t}</button>`).join('')}</div>` : ''}${outOf(s) === 'text' ? '' : `<div class="lab" style="margin-top:0">배치</div><div class="chips">${[...new Set([...T[s.type].lay, ...(s.visual.kind !== 'none' ? ['cover', 'top', 'under'] : ['statement']), ...(s.items.length > 1 && s.type !== 'reward' ? ['cards', 'steps', 'grid'] : [])])].map(k => `<button type="button" data-lay="${k}" aria-pressed="${s.layout === k}">${Layout.LAY[k]}</button>`).join('')}</div>${imgOf(s) && imgOf(s).src === 'gif' ? '<p class="note">GIF 섹션은 글자 아래에 GIF가 꽉 차게 들어가요</p>' : ''}<div class="lab">${s.layout === 'cover' ? '글자 위치·바탕' : '바탕'}</div><div class="chips">${Object.entries(Layout.TONE).map(([k, t]) => `<button type="button" data-tone="${k}" aria-pressed="${s.tone === k}">${s.layout === 'cover' && k === 'alt' ? '글자 위로' : t}</button>`).join('')}</div>`}<div class="lab">섹션</div><div class="row">${s.visual.kind !== 'none' || imgOf(s) ? '<button class="btn s" data-a="img">이미지 바꾸기</button>' : '<button class="btn s" data-a="img">이미지 넣기</button>'}<button class="btn s" data-a="up">위로</button><button class="btn s" data-a="down">아래로</button><button class="btn s" data-a="re" ${busy.has('sec' + s.id) ? 'disabled' : ''}>${busy.has('sec' + s.id) ? '쓰는 중…' : '다시 쓰기' + cost('section')}</button><button class="btn s" data-a="del">빼기</button></div></div>` : ''}
    ${asStory() ? '' : `<div class="box"><h2>전체 분위기</h2><div class="themes">${Object.entries(Layout.THEMES).map(([k, t]) => `<button type="button" class="pick" data-th="${k}" aria-pressed="${S.theme === k}"><b>${t.ko}</b><span>${t.d}</span></button>`).join('')}</div><label class="f" style="margin:14px 0 0">브랜드 색<input type="color" id="acc" value="${S.accent}" style="height:44px;padding:4px"></label></div>`}`;
    const R = () => { touch(); render(); }; pn.querySelectorAll('[data-wv]').forEach(b => b.onclick = () => { S.wview = b.dataset.wv; R(); }); pn.querySelectorAll('[data-out]').forEach(b => b.onclick = () => { s.out = b.dataset.out; R(); }); pn.querySelectorAll('[data-lay]').forEach(b => b.onclick = () => { s.layout = b.dataset.lay; redo(s, i); }); pn.querySelectorAll('[data-tone]').forEach(b => b.onclick = () => { s.tone = b.dataset.tone; redo(s, i); });
    pn.querySelectorAll('[data-th]').forEach(b => b.onclick = () => { S.theme = b.dataset.th; S.themeSet = true; R(); }); const ac = pn.querySelector('#acc'); if (ac) ac.onchange = () => { S.accent = ac.value; S.colorSet = true; R(); }; pn.querySelectorAll('[data-a]').forEach(b => b.onclick = () => b.dataset.a === 'img' ? choose(s) : secAct(i, b.dataset.a));
  }
  function redo(s, i) { touch(); panel(); const d = document.querySelector(`.blk[data-id="${s.id}"]`); if (d && outOf(s) === 'img') paint(d, s, i); }

  /* ---------------- 와디즈 스토리 (글과 사진 분리) ---------------- */
  const rich = t => h(t).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>'), GR = { table: 'table', price: 'table', myth: 'table', compare: 'cmp', faq: 'faq', steps: 'ol', notice: 'table' };
  function secHtml(s, o) {   // o.edit: 화면 편집용 · o.img(s): 이미지 태그
    const E = (tag, ref, v, c = '') => v ? `<${tag}${c ? ` class="${c}"` : ''}${o.edit ? ` contenteditable="plaintext-only" data-e="${ref}"` : ''}>${rich(v)}</${tag}>` : '', g = GR[T[s.type].lay[0]] || 'ul', I = s.type === 'reward' ? s.items.map(x => ({ t: x.t, d: x.d, say: Wadiz.say(x.d) })) : s.items; let L = '';
    if (I.length) L = g === 'table' ? `<table>${I.map((x, i) => `<tr>${E('td', `items.${i}.t`, x.t || ' ')}${x.say ? `<td>${rich(x.say)}</td>` : E('td', `items.${i}.d`, x.d || ' ')}</tr>`).join('')}</table>` : g === 'cmp' ? `<table><tr><th></th><th>기존 방식</th><th>이 제품</th></tr>${I.map(x => { const [a, b] = x.d.split('|'); return `<tr><td>${rich(x.t)}</td><td>${rich((a || '').trim())}</td><td><b>${rich((b || '').trim())}</b></td></tr>`; }).join('')}</table>` : g === 'faq' ? I.map((x, i) => E('p', `items.${i}.t`, x.t).replace(/^<p([^>]*)>([\s\S]*)<\/p>$/, o.edit ? '<p$1 style="font-weight:700;margin-bottom:4px">$2</p>' : '<p><b>Q. $2</b></p>') + E('p', `items.${i}.d`, x.d)).join('') : `<${g}>${I.map((x, i) => `<li>${E('b', `items.${i}.t`, x.t)}${x.t && x.d ? '<br>' : ''}${E('span', `items.${i}.d`, x.d)}</li>`).join('')}</${g}>`;
    const pic = s.visual.kind !== 'none' ? o.img(s) : '', hd = E('p', 'eyebrow', s.eyebrow, 'ey') + E('h3', 'headline', s.headline), lk = E('p', 'link', s.link, 'lkp'); return (s.type === 'hero' ? pic + hd + E('p', 'body', s.body) + L : hd + pic + E('p', 'body', s.body) + L) + lk;
  }
  function storyBlock(d, s) {
    d.innerHTML = secHtml(s, { edit: true, img: x => imgOf(x) ? `<img src="${imgOf(x).url}" alt="">` : `<div class="hole">이미지 자리 · ${h(x.visual.desc)}</div>` });
    d.onclick = () => { if (S.sel === s.id) return; S.sel = s.id; document.querySelectorAll('#pg [data-id]').forEach(x => x.classList.toggle('on', x === d)); panel(); };
    d.querySelectorAll('[data-e]').forEach(e => { const ks = e.dataset.e.split('.'), k = ks.pop(), o = ks.reduce((a, q) => a[q], s); e.onfocus = () => { e.textContent = o[k]; }; e.onblur = () => { const v = e.innerText.trim(); if (v !== o[k]) { o[k] = v; touch(); } e.innerHTML = rich(v || ' '); }; });
  }
  function storyView() { const pg = el('pg'); plan().sections.forEach(s => { const d = document.createElement('section'); d.dataset.id = s.id; if (s.id === S.sel) d.className = 'on'; pg.appendChild(d); storyBlock(d, s); }); }

  /* ---------------- 5. 검수·내보내기 ---------------- */
  const LV = { high: '꼭 고치기', mid: '고치면 좋음', low: '참고' }, WD = [[860, '스마트스토어 860'], [780, '쿠팡 780'], [1000, '자사몰 1000'], [1080, '토스쇼핑 1080']]; let X = { w: 860, f: 'jpg', x2: false };
  const issRow = a => `<div class="iss"><span class="lv ${LV[a.level] ? a.level : 'mid'}">${LV[a.level] || LV.mid}</span><div><p>${a.n ? `<b>${a.n}번</b> ` : ''}${h(a.what)}</p><p class="fix">${h(a.fix)}</p></div>${a.n ? `<button class="btn s" data-n="${a.n}">보기</button>` : '<span></span>'}</div>`;
  function v5() {
    const p = plan(), A = Story.audit(p, S.b, imgOf, opt()), hi = A.filter(a => a.level === 'high').length, ai = S.ai[S.mode], wz = S.mode === 'wadiz';
    main.innerHTML = `<h1>${hi ? `내보내기 전에 ${hi}가지를 고치세요` : A.length ? '꼭 고칠 건 없어요' : '걸리는 항목이 없어요'}</h1><p class="lead">과장 표현, 근거 없는 숫자, 빠진 항목을 규칙으로 잡아낸 거예요. 법률 검토는 아니니 식품·화장품·의료 쪽은 심의를 따로 받으세요.</p>
    <div class="box"><h2>자동 검수 <span class="note">무료 · ${A.length}건</span></h2>${A.map(issRow).join('') || '<p class="note">규칙에 걸리는 게 없어요.</p>'}</div>
    <div class="box"><div class="row" style="justify-content:space-between"><h2>AI 검수 <span class="note">소구점이 먹히는지 봐요</span></h2><button class="btn s" id="ai" ${busy.has('ai') || !StudioAPI.status('text').ok && StudioAPI.status('text').code !== 'LOGIN' ? 'disabled' : ''}>${busy.has('ai') ? '읽는 중…' : (ai ? '다시 검수' : '검수하기') + cost('check')}</button></div>${ai ? `<p style="margin:8px 0"><b>${ai.score}점</b> · ${h(ai.verdict)}</p>${ai.issues.map(issRow).join('')}` : ''}</div>
    ${wz ? `<div class="box"><h2>썸네일·광고 이미지 <span class="note">무료</span></h2>${TP().length ? `<div class="row" style="margin-bottom:12px"><button class="btn s" id="tp">사진 바꾸기</button><span class="note">2단계의 썸네일 문장을 얹어요. 글자 없는 사진도 같이 나와요. 와디즈 대표 이미지는 글자 없는 쪽을 먼저 올려보세요.</span></div><div class="ths" id="ths"></div><button class="btn" id="tz" style="margin-top:12px">썸네일 ZIP</button>` : '<p class="note">1단계나 3단계에 이미지를 넣으면 여기서 만들 수 있어요.</p>'}</div>` : ''}
    <div class="box"><h2>내보내기</h2>${wz ? `<p class="note" style="margin-bottom:12px">와디즈 편집기에 번호 순서대로 올리면 돼요. ZIP 안의 "올리는 순서"에 이미지와 글이 차례대로 적혀 있어요. 지금 방식: <b>${{ mix: '섞기', story: '글·사진 분리', design: '전부 이미지' }[S.wview]}</b> (4단계에서 바꿔요)</p><div class="row"><button class="btn pri" id="zipW">와디즈용 ZIP</button><button class="btn" id="copyW">글 전체 복사</button>${S.rw.list.length ? '<button class="btn" id="rwX">리워드표 (엑셀)</button>' : ''}</div><div class="lab">다른 쇼핑몰용 이미지도 필요하면</div>` : ''}
      <div class="chips" style="margin-bottom:10px">${WD.map(([w, t]) => `<button type="button" data-w="${w}" aria-pressed="${X.w === w}">${t}</button>`).join('')}<button type="button" data-f="jpg" aria-pressed="${X.f === 'jpg'}">JPG</button><button type="button" data-f="png" aria-pressed="${X.f === 'png'}">PNG</button><button type="button" id="x2" aria-pressed="${X.x2}">2배 화질</button></div>
      <div class="row"><button class="btn ${wz ? '' : 'pri'}" id="zipS" ${busy.has('ex') ? 'disabled' : ''}>${busy.has('ex') ? '만드는 중…' : '섹션별 이미지 ZIP'}</button><button class="btn" id="svg" ${busy.has('ex') ? 'disabled' : ''}>수정용 원본 (SVG)</button><button class="btn" id="md">기획안 (.md)</button></div><p class="note" style="margin-top:10px">SVG는 피그마·일러스트레이터에서 글자와 사진을 따로 고칠 수 있어요. 글꼴은 Noto Sans KR·Noto Serif KR(무료)을 설치하세요. GIF는 이미지 사이에 따로 나와요.</p></div>`;
    if (el('tz')) { thumbs().catch(e => toast(e.message)); el('tz').onclick = () => thumbZip().catch(e => toast(e.message)); el('tp').onclick = () => { const L = TP(), i = L.indexOf(tpic()); S.tpic = L[(i + 1) % L.length].id; touch(); thumbs(); }; }
    main.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { const s = p.sections[+b.dataset.n - 1]; if (!s) return; S.sel = s.id; go(1); const d = main.querySelector(`[data-s="${+b.dataset.n - 1}"]`); if (d) d.scrollIntoView({ block: 'start' }); });
    el('ai').onclick = () => work('ai', async () => { const r = await StudioAPI.askJson('check', Story.checkPrompt(S.b, S.mode, p, opt()), [], '원고를 검수할까요?'), d = r.data; S.usd += r.usd || 0; S.ai[S.mode] = { score: Math.max(0, Math.min(100, Math.round(+d.score) || 0)), verdict: String(d.verdict || ''), issues: (Array.isArray(d.issues) ? d.issues : []).slice(0, 8).map(x => ({ n: Math.min(p.sections.length, Math.max(0, Math.round(+x.n) || 0)), level: LV[x.level] ? x.level : 'mid', what: String(x.what || ''), fix: String(x.fix || '') })) }; });
    main.querySelectorAll('[data-w]').forEach(b => b.onclick = () => { X.w = +b.dataset.w; render(); }); main.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { X.f = b.dataset.f; render(); }); el('x2').onclick = () => { X.x2 = !X.x2; render(); };
    const gate = fn => async () => { if (hi && !await ask(`꼭 고칠 항목이 ${hi}개 남아 있어요. 그래도 내보낼까요?`)) return; return work('ex', fn); };
    el('zipS').onclick = gate(zipShop); el('svg').onclick = gate(saveSvg); el('md').onclick = () => downloadBlob(new Blob([Story.toMd(p, S.b, opt())], { type: 'text/markdown' }), `${fbase()}_기획안.md`); if (wz) { el('zipW').onclick = gate(zipWadiz); el('copyW').onclick = copyStory; const x = el('rwX'); if (x) x.onclick = () => downloadBlob(rwXlsx(), `${today()}_${name()}_리워드표.xlsx`); }
  }
  // 썸네일: 가로형(목록·대표)과 정사각(피드 광고)
  const TP = () => S.pool.filter(p => p.src !== 'gif'), TS = [['가로', 1200, 675, 'left'], ['정사각', 1080, 1080, 'bottom']], tpic = () => { const q = plan(), hr = q.sections.find(x => x.type === 'hero'), a = S.tpic && poolOf(S.tpic), b = hr && imgOf(hr); return a || (b && b.src !== 'gif' ? b : TP()[0]); }, tlist = () => [...(plan().strategy.thumbs || []).filter(t => t.small || t.big), { small: '', big: '' }];
  async function thumbs() { const box = el('ths'); if (!box) return; await Layout.fonts(allText(), S.theme); const g = await im(tpic()); if (!box.isConnected) return; box.replaceChildren(...tlist().flatMap(t => TS.map(([n, w, H, side]) => { const c = Layout.thumb(t, g, { w, h: H, side, accent: S.accent }); c.setAttribute('role', 'img'); c.setAttribute('aria-label', `${n} ${t.small} ${t.big}`.trim()); return c; }))); }
  async function thumbZip() { const cs = [...el('ths').querySelectorAll('canvas')], L = tlist(), files = []; for (let i = 0; i < cs.length; i++) files.push({ name: `${i / 2 >= L.length - 1 ? '글자없음' : '문장' + (Math.floor(i / 2) + 1)}_${TS[i % 2][0]}_${cs[i].width}x${cs[i].height}.jpg`, data: await bytes(await toBlob(cs[i], 'jpg')) }); await downloadBlob(makeZip(files), `${today()}_${name()}_썸네일.zip`); }
  const bytes = async b => new Uint8Array(await b.arrayBuffer()), enc = t => new TextEncoder().encode(t), clean = t => t.replace(/[^가-힣A-Za-z0-9]/g, ''), // canvas.toBlob 은 화면이 바쁘면 장당 1초 넘게 미뤄져서 바로 만드는 방식을 씀
    toBlob = async (cv, f) => { await new Promise(r => setTimeout(r)); const type = f === 'png' ? 'image/png' : 'image/jpeg', u = cv.toDataURL(type, .93); if (u.length < 100) throw new Error('이미지가 너무 커서 못 만들었어요. 2배 화질을 끄고 다시 해주세요'); return new Blob([dataURLBytes(u)], { type }); };
  // 섹션 하나 → 이미지 파일들 (GIF는 글자 이미지 사이에 따로)
  async function shots(s, i, k, f, nm) {
    const C = await ctx(s, i), L = Layout.build(s, C), out = [], put = async (cv, suf) => { let b = await toBlob(cv, f); if (wz() && b.size > 9.8 * 1048576) b = await toBlob(cv, 'jpg'); out.push({ name: `${nm}${suf}.${/png/.test(b.type) ? 'png' : 'jpg'}`, data: await bytes(b) }); };
    if (!C.gif) { await put(Layout.draw(L, C, k), ''); return out; }
    const e = L.els.find(x => x.k === 'i'); if (e.y > 1) await put(Layout.draw(L, C, k, { y0: 0, y1: e.y }), '_1'); out.push({ name: `${nm}_2.gif`, data: dataURLBytes(imgOf(s).url) }); if (L.h - e.y - e.h > 2) await put(Layout.draw(L, C, k, { y0: e.y + e.h, y1: L.h }), '_3'); return out;
  }
  const secName = i => `${String(i + 1).padStart(2, '0')}_${clean(T[plan().sections[i].type].ko)}`;
  async function zipShop() {
    await Layout.fonts(allText(), S.theme); const p = plan(), k = X.w / Layout.W * (X.x2 ? 2 : 1), files = [], names = [];
    for (let i = 0; i < p.sections.length; i++) for (const f of await shots(p.sections[i], i, k, X.f, secName(i))) { files.push(f); names.push(f.name); }
    files.push({ name: '미리보기.html', data: enc(`<!DOCTYPE html><html lang="ko"><meta charset="UTF-8"><meta name="viewport" content="width=device-width"><title>${h(S.b.name || '')}</title><body style="margin:0"><div style="max-width:${X.w}px;margin:0 auto">${names.map(n => `<img src="${n}" alt="" style="display:block;width:100%">`).join('')}</div></body></html>`) }, { name: '기획안.md', data: enc(Story.toMd(p, S.b, opt())) });
    await downloadBlob(makeZip(files), `${fbase()}_${X.w}px.zip`);
  }
  async function saveSvg() { await Layout.fonts(allText(), S.theme); const p = plan(), parts = []; for (let i = 0; i < p.sections.length; i++) { const s = p.sections[i], C = await ctx(s, i), m = imgOf(s); parts.push({ L: Layout.build(s, C), src: m ? m.url : '', name: `${i + 1} ${T[s.type].ko}` }); } await downloadBlob(new Blob([Layout.svg(parts, S.b.name || '상세페이지')], { type: 'image/svg+xml' }), `${fbase()}_수정용.svg`); }
  const storyHtml = img => plan().sections.filter(s => S.wview !== 'mix' || outOf(s) === 'text').map(s => secHtml(s, { img })).join('\n<p><br></p>\n');
  const picName = (s, m) => `${secName(plan().sections.indexOf(s))}.${m.src === 'gif' ? 'gif' : 'jpg'}`;
  async function zipWadiz() {
    const p = plan(), files = [], order = [], view = []; let n = 0; await Layout.fonts(allText(), S.theme); const up = nm => `${++n}. [이미지 올리기] ${nm}`;
    for (let i = 0; i < p.sections.length; i++) {
      const s = p.sections[i]; if (outOf(s) === 'img') { for (const f of await shots(s, i, 1480 / Layout.W, 'jpg', secName(i))) { files.push({ name: `이미지/${f.name}`, data: f.data }); order.push(up(f.name)); view.push(`<img src="이미지/${f.name}" alt="${h(Story.plain(s.headline))}" style="width:100%;display:block">`); } continue; }
      const m = s.visual.kind !== 'none' && imgOf(s); if (m) files.push({ name: `이미지/${picName(s, m)}`, data: dataURLBytes(m.src === 'gif' ? m.url : await refJpeg(m.url, m.h > m.w ? Math.round(1000 * m.h / m.w) : 1000)) });
      const html = tag => secHtml(s, { img: x => imgOf(x) ? tag(picName(x, imgOf(x))) : '' }); order.push(`${++n}. [글 붙여넣기] ${T[s.type].ko}\n\n${textOf(html(x => `<p>[이미지 ${x}]</p>`))}\n`); view.push(`<div style="padding:28px 20px">${html(x => `<img src="이미지/${x}" alt="" style="max-width:100%;display:block">`)}</div>`);
    }
    files.push({ name: '미리보기.html', data: enc(`<!DOCTYPE html><html lang="ko"><meta charset="UTF-8"><meta name="viewport" content="width=device-width"><title>${h(S.b.name || '')}</title><body style="max-width:740px;margin:0 auto;font:17px/1.8 'Noto Sans KR',sans-serif">${view.join('\n')}</body></html>`) }, { name: '올리는_순서.txt', data: enc(order.join('\n')) }, { name: '기획안.md', data: enc(Story.toMd(p, S.b, opt())) }); if (S.rw.list.length) files.push({ name: '리워드표.xlsx', data: await bytes(rwXlsx()) }); await downloadBlob(makeZip(files), `${fbase()}_스토리.zip`);
  }
  function textOf(html) { const d = document.createElement('div'); d.innerHTML = html.replace(/<\/(p|h3|li|tr|table|ul|ol)>/g, '$&\n').replace(/<\/td>|<\/th>/g, '$&\t').replace(/<br>/g, '\n'); return d.textContent.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim(); }
  async function copyStory() { const html = storyHtml(s => imgOf(s) ? `<p>[이미지 ${picName(s, imgOf(s))}]</p>` : ''), text = textOf(html); try { await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([text], { type: 'text/plain' }) })]); toast('제목·표 서식까지 복사했어요'); } catch (e) { try { await navigator.clipboard.writeText(text); toast('글만 복사했어요'); } catch (e2) { toast('복사가 막혀 있어요. ZIP 안의 스토리_글.txt를 쓰세요'); } } }

  /* ---------------- 시작 ---------------- */
  el('btnSave').onclick = () => downloadBlob(new Blob([JSON.stringify(S)], { type: 'application/json' }), `${fbase()}_작업파일.json`);
  el('btnOpen').onclick = () => { el('openInput').value = ''; el('openInput').click(); };
  el('openInput').onchange = async e => { try { const d = JSON.parse(await e.target.files[0].text()); if (d.v !== 1 || !Array.isArray(d.pool) || !d.plans || !d.b) throw 0; if (d.pool.some(p => !/^data:image\/(png|jpeg|webp|gif);base64,/.test(p.url) || !TAG[p.src] || !/^\w+$/.test(p.id))) throw 0; if (S.b.name && !await ask('지금 작업이 불러온 작업으로 바뀌어요. 계속할까요?')) return; S = { ...fresh(), ...d }; if (!S.rw || !Array.isArray(S.rw.list)) S.rw = fresh().rw; if (!Wadiz.CATS[S.cat]) S.cat = ''; if (!['mix', 'story', 'design'].includes(S.wview)) S.wview = 'mix'; for (const k of Object.keys(S.plans)) S.plans[k].sections.forEach(s => { if (!T[s.type]) s.type = 'point'; if (!/^\w+$/.test(s.id)) s.id = pid(); if (s.img && !/^\w+$/.test(s.img)) s.img = null; }); if (!/^#[0-9a-f]{6}$/i.test(S.accent)) S.accent = '#d9452b'; IM.clear(); touch(); render(); toast('불러왔어요'); } catch (x) { toast('이 사이트에서 저장한 작업 파일이 아니에요'); } };
  el('btnNew').onclick = async () => { if (!await ask('지금 작업을 지우고 새로 시작할까요? 필요하면 먼저 작업 파일로 저장하세요.')) return; S = fresh(); IM.clear(); touch(); render(); };
  StudioAPI.onChange(() => { conn(); if (!document.activeElement || !/TEXTAREA|INPUT|SELECT/.test(document.activeElement.tagName)) render(); });
  (async () => { try { const d = await DB.run('readonly', s => s.get('cur')); if (d && d.v === 1) { S = { ...fresh(), ...d }; el('saved').textContent = '지난 작업을 이어서 열었어요'; } } catch (e) { /* 저장소를 못 쓰는 화면 */ } render(); StudioAPI.init(); })();
  window.__pg = { get S() { return S; }, render, Layout };
})();
