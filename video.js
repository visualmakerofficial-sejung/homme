/* ============================================================
   video.js — 제품 영상 (사진 → 2~4초 컷 → 이어 붙인 광고 영상 + GIF)
   흐름: ① 컷별 첫 장면(이미지) 생성·검수 → ② 승인한 장면만 영상화
        → 컷마다 쓸 구간 고르기 → 서버(ffmpeg)에서 MP4·GIF로 편집
   ============================================================ */
(() => {
  const el = id => document.getElementById(id);
  const { today, safeName, fileToDataURL, toast, prepCutout, removeWhiteBg, pickColors, shade, composite, makeZip, dataURLBytes, escapeHtml, loadImg } = VM;
  const v = id => { const e = el(id); return e ? e.value.trim() : ''; };

  /* ---------------- 샷 라이브러리 (AI로 되는 컷만) ---------------- */
  const SHOTS = [
    { id: 'sweep', name: '빛 스윕', tag: '오프닝', dur: 2.5, demo: 'sweep',
      desc: '어두운 스튜디오, 빛줄기가 제품을 훑으며 등장',
      key: () => 'Dark seamless studio. The product stands centered on a matte black surface, mostly in shadow, with a thin rim light tracing its silhouette.',
      motion: () => 'A narrow bar of soft white light slowly sweeps across the product from left to right, revealing its form and finish. Camera locked off with a very slight push-in.' },
    { id: 'orbit', name: '히어로 회전', tag: '메인', dur: 3, demo: 'orbit',
      desc: '받침대 위 제품을 카메라가 30도 돌아감',
      key: () => 'The product stands alone on a low round pedestal in a clean studio set that matches the mood, three-point lighting, product centered with generous space around it.',
      motion: () => 'The camera slowly orbits about 30 degrees around the product at product height, a steady gimbal move. The product stays centered and still on the pedestal.' },
    { id: 'macro', name: '디테일 접근', tag: '질감', dur: 2.5, demo: 'push',
      desc: '로고·질감으로 천천히 다가가는 매크로',
      key: () => "Extreme close-up of the product's most distinctive detail (logo area, texture or finish), shallow depth of field, crisp focus on the detail, soft bokeh background.",
      motion: () => 'A very slow push-in toward the detail with a gentle rack focus, soft light glints travelling across the surface.' },
    { id: 'material', name: '소재 흩날림', tag: '슬로모션', dur: 3, demo: 'float', material: true,
      desc: '원두·파우더·물방울이 제품 주위로 슬로모션',
      key: m => `The product stands centered with ${m} suspended in the air around it, frozen mid-motion, backlit so the particles glow, gradient background in the mood colors.`,
      motion: m => `A gentle burst of ${m} rises and falls around the product in slow motion with a high-frame-rate look; every particle tumbles with realistic gravity. The product itself stays perfectly still and unchanged. Camera static.` },
    { id: 'float', name: '공중 부양', tag: '임팩트', dur: 3, demo: 'float', material: true,
      desc: '제품이 떠서 천천히 돌아감',
      key: m => `The product floats in mid-air at a slight angle above a reflective surface, a soft shadow below, a few small pieces of ${m} floating nearby.`,
      motion: () => 'The product floats and slowly rotates about 20 degrees around its vertical axis, bobbing gently; the small elements around it drift slowly. Camera static.' },
    { id: 'drop', name: '낙하 착지', tag: '임팩트', dur: 2, demo: 'drop', material: true,
      desc: '제품이 떨어져 착지, 소재가 튀어오름',
      key: m => `The product hangs just above a bed of ${m}, a moment before landing, crisp studio light, low camera angle.`,
      motion: m => `The product drops the last few centimetres and lands softly in slow motion; ${m} splashes up and settles around its base. Camera low and static.` },
    { id: 'topdown', name: '탑뷰 라인업', tag: '구성', dur: 3, demo: 'slide',
      desc: '위에서 본 구성품·소품 배치, 옆으로 슬라이드',
      key: () => 'Top-down flat lay: the product lies in the center on a textured surface in the brand tones, a few tasteful props related to its use arranged around it with negative space.',
      motion: () => 'The overhead camera slides slowly sideways across the arrangement while rotating slightly. Props stay still; soft daylight shadows.' },
    { id: 'mood', name: '무드 엔딩', tag: '라이프', dur: 3, demo: 'out',
      desc: '실제 쓰는 공간 속 제품, 천천히 빠지며 마무리',
      key: () => 'The product in a real lifestyle setting where its customer would use it, matching the mood, placed slightly off-center, natural window light, clear space on one side.',
      motion: () => 'Slow dolly-out revealing the setting, gentle natural light movement such as curtain shadows, steam or floating dust. The product stays still.' },
  ];
  const PRESETS = {
    '15': { end: true, shots: [['sweep', 2.5], ['orbit', 3], ['macro', 2.5], ['material', 3], ['mood', 2]] },
    '10': { end: true, shots: [['orbit', 3], ['macro', 2.5], ['material', 2.5]] },
    'gif': { end: false, shots: [['float', 3], ['macro', 3], ['topdown', 3]] },
  };
  const MOOD_EN = {
    '미니멀 프리미엄': 'minimal premium, clean neutral tones, soft diffused light',
    '따뜻한 내추럴': 'warm natural, wood and linen textures, golden soft light',
    '모던 시크': 'modern chic, concrete and metal, cool contrasty light',
    '밝고 경쾌한': 'bright and playful, saturated pastel colors, high-key light',
    '럭셔리 하이엔드': 'luxury high-end, deep tones, marble and brass, dramatic low-key light',
    '테크·미래적': 'futuristic tech, dark set with cool rim lights and subtle haze',
    '귀엽고 친근한': 'cute and friendly, rounded soft shapes, candy colors, soft light',
  };
  const QUALITY = {
    draft:    { label: '초안 720p', res: '720p', q: 'draft', img: '2K', perSec: null, note: 'Gemini Omni Flash · 720p. 구도·움직임 확인용으로 빠르고 저렴해요.' },
    standard: { label: '표준 1080p', res: '1080p', q: 'standard', img: '2K', perSec: null, note: 'Gemini Omni Flash · 1080p(구글 쪽 업스케일). 상세페이지·SNS용 기본값.' },
    best:     { label: '최고 1080p', res: '1080p', q: 'best', img: '2K', perSec: 1.164, note: 'Seedance 2.5 · 1080p 고비트레이트. fal 요금 약 $1.16/초. FAL_KEY가 없으면 표준과 같게 만들어요.' },
    '4k':     { label: '4K', res: '4k', q: 'best', img: '4K', perSec: 1.84, note: 'Seedance 2.5 4K(약 $1.84/초). FAL_KEY가 없으면 Omni 4K(업스케일). 첫 장면도 4K로 만들어요.' },
  };
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  /* ---------------- 상태 ---------------- */
  const S = { photos: [], sb: [], quality: 'standard', aspect: '16:9', gifCrop: '1:1', logo: null, music: null, musicName: '', demo: true, server: null, uid: 1, finalId: null, gifIds: [] };

  function brief() {
    return {
      name: v('bName') || '제품', type: v('bType') || 'product', material: v('bMaterial'),
      mood: el('bMood').value, c1: el('bColor1').value, c2: el('bColor2').value, endLine: v('bEndLine'),
    };
  }
  const MAT_EN = [[/커피\s*원두|원두/, 'roasted coffee beans'], [/찻잎|녹차잎/, 'dried tea leaves'], [/파우더|가루|분말/, 'fine powder'], [/물방울|물\b|워터/, 'water droplets'],
    [/모래/, 'fine sand'], [/꽃잎|꽃/, 'flower petals'], [/얼음/, 'ice cubes'], [/연기|스모크/, 'soft smoke'], [/우유|밀크/, 'a milk splash'], [/글리터|반짝이|펄/, 'shimmering glitter'],
    [/거품|버블/, 'foam bubbles'], [/과일/, 'fresh fruit pieces'], [/곡물|쌀/, 'grains'], [/허브|잎/, 'fresh green leaves'], [/초콜릿|카카오/, 'cocoa nibs and chocolate shavings']];
  function materialEn(b) {
    if (!b.material) return 'small elements that naturally suit this product';
    const hit = MAT_EN.find(([re]) => re.test(b.material));
    return hit ? hit[1] : b.material;
  }

  function keyPrompt(row) {
    const b = brief(), shot = SHOTS.find(s => s.id === row.id), m = materialEn(b);
    return [
      'ROLE: You are a commercial product cinematographer composing the FIRST FRAME of a short premium product film.',
      `PRODUCT: ${b.type}${b.name ? ` called "${b.name}"` : ''}. The attached photo(s) show the exact product.`,
      'IDENTITY LOCK: Keep the exact shape, proportions, colors, materials, logo and every printed letter identical to the reference. Do not redesign, add, translate or remove any text. One product only.',
      `SHOT: ${shot.key(m)}${row.note ? ` Extra direction: ${row.note}.` : ''}`,
      `MOOD: ${MOOD_EN[b.mood] || b.mood}. Use the brand colors ${b.c1} and ${b.c2} subtly in the set and light, never repaint the product.`,
      `FRAME: ${S.aspect} cinematic frame, product sharp with clean edges, realistic contact shadows, physically plausible light, full-frame camera look with a fitting prime or macro lens.`,
      'PHOTOGRAPHY & RETOUCH: like a top-tier Korean commercial product studio — medium-format look, studio strobes with softboxes and strip lights, clean specular highlights along the edges, spotless retouching, label perfectly straight, colors matched to the reference, polished commercial grade.',
      'AVOID: hands, people, extra logos, watermarks, captions, text overlays, CGI look, plastic sheen, warped label, cluttered background.',
    ].join('\n');
  }
  function motionPrompt(row) {
    const b = brief(), shot = SHOTS.find(s => s.id === row.id), m = materialEn(b);
    return [
      `Premium commercial product film, one continuous shot, no cuts. ${shot.motion(m)}${row.note ? ` ${row.note}.` : ''}`,
      'The product must stay exactly as in the first frame: same shape, label, logo, printed text and colors. It does not morph, bend, melt, duplicate or change.',
      'No new text, no hands, no people, no camera shake, no flicker, no sudden lighting change. Smooth, slow, cinematic, realistic physics.',
    ].join(' ');
  }

  /* ---------------- 화면: 연결 상태 ---------------- */
  async function initConn() {
    S.server = await StudioAPI.init();
    const sv = StudioAPI.getServer();
    const img = StudioAPI.hasGemini(), vid = StudioAPI.hasVideo2();
    S.demo = !vid;
    const b = el('connBanner');
    const parts = [];
    parts.push(img ? '첫 장면: <b>연결됨</b>' : '첫 장면: <b>데모</b>');
    parts.push(vid ? `영상: <b>연결됨</b> (${sv.video2.omni ? 'Omni' : ''}${sv.video2.omni && sv.video2.seedance ? ' + ' : ''}${sv.video2.seedance ? 'Seedance' : ''})` : '영상: <b>데모</b>');
    parts.push(sv.available && sv.video2.ffmpeg ? '편집: <b>MP4·GIF 가능</b>' : '편집: <b>ZIP만</b> (서버에 ffmpeg 필요)');
    b.innerHTML = parts.join(' · ') + (vid ? '' : '<br><span class="vd-tip">서버에 GEMINI_API_KEY(또는 FAL_KEY)를 넣으면 실제 영상이 만들어져요. 지금은 화면 흐름만 확인할 수 있어요.</span>');
    b.classList.toggle('demo', !vid);
    b.style.display = 'block';
    renderQNote();
  }

  /* ---------------- 1. 사진 업로드 ---------------- */
  async function addFiles(files) {
    for (const f of [...files].filter(f => /^image\//.test(f.type)).slice(0, 5 - S.photos.length)) {
      if (f.size > 15 * 1024 * 1024) { toast('15MB 이하 사진만 넣을 수 있어요'); continue; }
      let url = await fileToDataURL(f);
      let p = await prepCutout(url);
      if (!p.transparent) { try { p = await prepCutout(await VM.cutout(url, m => toast(m.step === 'load' ? `누끼 AI 불러오는 중 ${m.p}%` : '배경 지우는 중…'))); toast('배경을 지웠어요'); } catch (e) { toast('배경 지우기 실패: ' + (e.message || e)); } }
      S.photos.push(p);
      if (S.photos.length === 1) { try { const [c1] = await pickColors(p.src); el('bColor2').value = c1; } catch (e) { /* 무시 */ } }
    }
    renderPhotos();
  }
  function renderPhotos() {
    el('cutouts').innerHTML = S.photos.map((p, i) => `
      <div class="nk-cut">
        <div class="nk-cut-img nk-checker"><img src="${p.src}" alt=""></div>
        ${i === 0 ? '<span class="nk-cut-tag">대표</span>' : ''}<button type="button" class="nk-cut-x" data-i="${i}" title="삭제">×</button>
        <div class="nk-cut-meta"><b>${p.w}×${p.h}px</b><br>${p.transparent ? '<span class="ok">배경 없음 ✓</span>' : '<span class="warn">배경 있음 (AI가 정리)</span>'}${Math.max(p.w, p.h) < 1200 ? '<br><span class="warn">해상도 낮음</span>' : ''}</div>
      </div>`).join('');
    el('cutouts').querySelectorAll('.nk-cut-x').forEach(b => b.onclick = () => { S.photos.splice(+b.dataset.i, 1); renderPhotos(); });
  }

  /* ---------------- 3. 스토리보드 ---------------- */
  function renderLib() {
    el('shotLib').innerHTML = SHOTS.map(s => `
      <button type="button" class="vd-shot" data-id="${s.id}">
        <div class="vd-shot-t">${s.name}<span>${s.tag} · ${s.dur}초</span></div>
        <div class="vd-shot-d">${s.desc}</div>
      </button>`).join('');
    el('shotLib').querySelectorAll('.vd-shot').forEach(b => b.onclick = () => { addShot(b.dataset.id); });
  }
  function addShot(id, dur) {
    const s = SHOTS.find(x => x.id === id);
    S.sb.push({ uid: S.uid++, id, dur: dur || s.dur, note: '', cut: null });
    renderSB();
  }
  function applyPreset(k) {
    const p = PRESETS[k]; S.sb = [];
    p.shots.forEach(([id, d]) => addShot(id, d));
    el('useEnd').checked = p.end;
    renderSB();
  }
  function totalSec() { return S.sb.reduce((t, r) => t + r.dur, 0) + (el('useEnd').checked ? 2 : 0); }
  function renderSB() {
    el('storyboard').innerHTML = S.sb.map((r, i) => {
      const s = SHOTS.find(x => x.id === r.id);
      return `<div class="vd-row" data-uid="${r.uid}">
        <div class="vd-row-n">${i + 1}</div>
        <div><div class="vd-row-t">${s.name} <span class="vd-row-s">${s.desc}</span></div>
          <input type="text" class="vd-note-in" placeholder="추가 연출 (선택, 예: 왼쪽에서 오른쪽으로)" value="${escapeHtml(r.note)}"></div>
        <label class="vd-dur"><input type="range" min="2" max="4" step="0.5" value="${r.dur}"><b>${r.dur}초</b></label>
        <div class="vd-row-acts">
          <button type="button" class="vd-ib" data-a="up" title="위로">↑</button>
          <button type="button" class="vd-ib" data-a="down" title="아래로">↓</button>
          <button type="button" class="vd-ib" data-a="del" title="빼기">×</button>
        </div></div>`;
    }).join('');
    el('storyboard').querySelectorAll('.vd-row').forEach(rowEl => {
      const r = S.sb.find(x => x.uid === +rowEl.dataset.uid);
      rowEl.querySelector('input[type=range]').oninput = e => { r.dur = +e.target.value; rowEl.querySelector('.vd-dur b').textContent = `${r.dur}초`; renderTotals(); renderCuts(); };
      rowEl.querySelector('.vd-note-in').onchange = e => { r.note = e.target.value.trim(); };
      rowEl.querySelectorAll('.vd-ib').forEach(b => b.onclick = () => {
        const i = S.sb.indexOf(r);
        if (b.dataset.a === 'del') S.sb.splice(i, 1);
        if (b.dataset.a === 'up' && i > 0) [S.sb[i - 1], S.sb[i]] = [S.sb[i], S.sb[i - 1]];
        if (b.dataset.a === 'down' && i < S.sb.length - 1) [S.sb[i + 1], S.sb[i]] = [S.sb[i], S.sb[i + 1]];
        renderSB(); renderCuts();
      });
    });
    renderTotals();
  }
  function genDur(r) { return Math.max(4, Math.ceil(r.dur + 1)); } // 앞뒤 여유를 두고 생성 → 좋은 구간만 씀
  function renderTotals() {
    el('sbTotal').textContent = S.sb.length ? `${S.sb.length}컷 · 총 ${totalSec()}초` : '';
    renderQNote();
  }
  function renderQNote() {
    const q = QUALITY[S.quality];
    const sec = S.sb.reduce((t, r) => t + genDur(r), 0);
    let cost = '';
    const sv = StudioAPI.getServer();
    if (q.perSec && sv.video2 && sv.video2.seedance) cost = ` · 이 스토리보드 예상 약 $${(q.perSec * sec).toFixed(2)} (생성 ${sec}초 기준)`;
    else if (!q.perSec) cost = ' · 요금은 Google AI Studio 요금표를 따라요';
    el('qNote').textContent = q.note + cost;
  }

  /* ---------------- 결과 컷 ---------------- */
  function cutFor(r) { return r.cut || (r.cut = { key: null, keyStatus: 'idle', jobId: null, vStatus: 'idle', err: '', start: 0.3, provider: '' }); }
  function renderCuts() {
    const box = el('cuts');
    el('results').hidden = !S.sb.some(r => r.cut && r.cut.keyStatus !== 'idle');
    el('resCount').textContent = `${S.sb.length}개 · 영상 완료 ${S.sb.filter(r => r.cut && r.cut.vStatus === 'done').length}`;
    box.innerHTML = S.sb.map((r, i) => {
      const s = SHOTS.find(x => x.id === r.id), c = cutFor(r);
      let media = '';
      if (c.vStatus === 'done' && c.videoUrl) media = `<video src="${c.videoUrl}" muted playsinline autoplay loop data-uid="${r.uid}"></video><span class="vd-badge">영상 · ${escapeHtml(c.provider)}</span>`;
      else if (c.vStatus === 'demo') media = `<img src="${c.key}" alt=""><span class="vd-badge demo">데모 움직임</span>`;
      else if (c.key) media = `<img src="${c.key}" alt=""><span class="vd-badge ${c.keyDemo ? 'demo' : ''}">${c.keyDemo ? '데모 첫 장면' : '첫 장면'}</span>`;
      if (c.keyStatus === 'run') media += '<div class="nk-ph"><div class="spin"></div>첫 장면 만드는 중</div>';
      if (c.vStatus === 'run') media += '<div class="nk-ph" style="background:rgba(0,0,0,.45)"><div class="spin"></div>영상 만드는 중<br><small>컷당 1~3분 걸려요</small></div>';
      const demoCls = c.vStatus === 'demo' ? ` vd-demo m-${s.demo}` : '';
      const maxStart = Math.max(0, genDur(r) - r.dur);
      return `<div class="vd-cut ${c.vStatus === 'done' || c.vStatus === 'demo' ? 'ok' : ''}" data-uid="${r.uid}">
        <div class="vd-media${demoCls}" style="--d:${r.dur}s">${media}</div>
        <div class="vd-cut-body">
          <div class="vd-cut-t">${i + 1}. ${s.name}<span>${r.dur}초</span></div>
          ${c.vStatus === 'done' ? `<label class="vd-trim">쓸 구간 <input type="range" min="0" max="${maxStart}" step="0.1" value="${Math.min(c.start, maxStart)}"><b>${Math.min(c.start, maxStart).toFixed(1)}~${(Math.min(c.start, maxStart) + r.dur).toFixed(1)}초</b></label>` : ''}
          ${c.err ? `<div class="vd-err">${escapeHtml(c.err)}</div>` : ''}
          <div class="vd-acts">
            <button type="button" data-a="key">${c.key ? '↻ 첫 장면 다시' : '첫 장면 만들기'}</button>
            ${c.key ? `<button type="button" class="pri" data-a="anim">${c.vStatus === 'done' || c.vStatus === 'demo' ? '↻ 영상 다시' : '▶ 이 컷 영상으로'}</button>` : ''}
            ${c.key ? '<button type="button" data-a="dl">⬇ 장면 PNG</button>' : ''}
            <button type="button" data-a="prompt">프롬프트 복사</button>
          </div>
        </div></div>`;
    }).join('');
    box.querySelectorAll('.vd-cut').forEach(cEl => {
      const r = S.sb.find(x => x.uid === +cEl.dataset.uid); if (!r) return;
      const c = cutFor(r);
      cEl.querySelectorAll('.vd-acts button').forEach(b => b.onclick = () => {
        if (b.dataset.a === 'key') makeKey(r);
        if (b.dataset.a === 'anim') animate(r);
        if (b.dataset.a === 'dl') VM.download(c.key, `${today()}_${safeName(brief().name)}_${SHOTS.find(x => x.id === r.id).name}_첫장면.png`);
        if (b.dataset.a === 'prompt') { navigator.clipboard && navigator.clipboard.writeText(`[첫 장면]\n${keyPrompt(r)}\n\n[움직임]\n${motionPrompt(r)}`); toast('프롬프트를 복사했어요'); }
      });
      const tr = cEl.querySelector('.vd-trim input');
      if (tr) tr.oninput = e => { c.start = +e.target.value; cEl.querySelector('.vd-trim b').textContent = `${c.start.toFixed(1)}~${(c.start + r.dur).toFixed(1)}초`; };
      const vid = cEl.querySelector('video');
      if (vid) vid.ontimeupdate = () => { if (vid.currentTime < c.start || vid.currentTime > c.start + r.dur) vid.currentTime = c.start; };
    });
    el('btnAnimate').disabled = !S.sb.some(r => r.cut && r.cut.key);
  }

  /* ---------------- ① 첫 장면 ---------------- */
  async function demoKey(r) {
    const b = brief(); const [W, H] = S.aspect === '9:16' ? [1080, 1920] : [1920, 1080];
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d');
    const dark = ['sweep', 'material', 'float'].includes(r.id);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, dark ? '#1a1614' : shade(b.c2, 0.85)); g.addColorStop(1, dark ? '#000' : shade(b.c2, 0.55));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (r.id === 'orbit') { ctx.fillStyle = shade(b.c1, 0.75); ctx.beginPath(); ctx.ellipse(W / 2, H * 0.8, W * 0.16, H * 0.05, 0, 0, Math.PI * 2); ctx.fill(); }
    const plate = cv.toDataURL('image/png');
    const anchor = { macro: { cx: 0.5, by: 1.15, h: 1.3 }, topdown: { cx: 0.5, cy: 0.5, h: 0.6 }, float: { cx: 0.5, by: 0.68, h: 0.55 }, drop: { cx: 0.5, by: 0.6, h: 0.5 }, mood: { cx: 0.62, by: 0.85, h: 0.55 } }[r.id] || { cx: 0.5, by: 0.8, h: 0.6 };
    return composite(plate, S.photos[0].src, anchor, r.id === 'topdown');
  }
  async function makeKey(r) {
    if (!S.photos.length) { toast('제품 사진을 먼저 넣어 주세요'); return; }
    const c = cutFor(r); c.keyStatus = 'run'; c.err = ''; c.vStatus = 'idle'; c.jobId = null; c.videoUrl = null; renderCuts();
    try {
      const q = QUALITY[S.quality];
      const out = await StudioAPI.geminiImage(keyPrompt(r), S.photos.map(p => p.ref), { aspect: S.aspect, size: q.img, model: 'gemini-nano-banana-3' });
      if (out) { c.key = out; c.keyDemo = false; } else { c.key = await demoKey(r); c.keyDemo = true; }
      c.keyStatus = 'done';
    } catch (e) { c.keyStatus = 'error'; c.err = '첫 장면 실패: ' + (e.message || e); }
    renderCuts();
  }
  async function runPool(items, fn, n) {
    const q = [...items]; const workers = Array.from({ length: Math.min(n, q.length) }, async () => { while (q.length) await fn(q.shift()); });
    await Promise.all(workers);
  }

  /* ---------------- ② 영상화 ---------------- */
  async function animate(r) {
    const c = cutFor(r); if (!c.key) return;
    c.err = '';
    if (S.demo) { c.vStatus = 'demo'; renderCuts(); return; }
    c.vStatus = 'run'; renderCuts();
    try {
      const q = QUALITY[S.quality];
      const image = await VM.shrink(c.key, q.res === '4k' ? 3840 : 2048);
      const j = await StudioAPI.video2Start({ prompt: motionPrompt(r), image, aspect: S.aspect, duration: genDur(r), quality: q.q, resolution: q.res });
      c.jobId = j.id; c.provider = `${j.provider === 'seedance' ? 'Seedance' : 'Omni'} ${j.resolution}`;
      for (let i = 0; i < 200; i++) {
        await new Promise(ok => setTimeout(ok, 6000));
        const st = await StudioAPI.video2Status(c.jobId);
        if (st.status === 'done') { c.vStatus = 'done'; c.videoUrl = StudioAPI.video2FileUrl(c.jobId); break; }
        if (st.status === 'error') throw new Error(st.error || '생성 실패');
      }
      if (c.vStatus !== 'done') throw new Error('시간 초과 (20분)');
    } catch (e) { c.vStatus = 'error'; c.err = '영상 실패: ' + (e.message || e); }
    renderCuts();
  }

  /* ---------------- 엔딩 카드 ---------------- */
  async function endCard() {
    const b = brief(); const [W, H] = S.aspect === '9:16' ? [1080, 1920] : [1920, 1080];
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d');
    ctx.fillStyle = b.c1; ctx.fillRect(0, 0, W, H);
    const light = parseInt(b.c1.slice(1), 16); const lum = ((light >> 16) * 0.3 + ((light >> 8) & 255) * 0.59 + (light & 255) * 0.11);
    const ink = lum > 150 ? '#221c19' : '#ffffff';
    let y = H * 0.5;
    if (S.logo) {
      const lg = await loadImg(S.logo); const lw = Math.min(W * 0.4, lg.width), lh = lw * lg.height / lg.width;
      ctx.drawImage(lg, (W - lw) / 2, H * 0.46 - lh, lw, lh); y = H * 0.46 + 40;
    } else {
      ctx.fillStyle = ink; ctx.font = `900 ${Math.round(W * 0.06)}px 'Noto Sans KR', sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(b.name, W / 2, H * 0.44); y = H * 0.44 + W * 0.06;
    }
    if (b.endLine) { ctx.fillStyle = ink; ctx.globalAlpha = 0.85; ctx.font = `500 ${Math.round(W * 0.026)}px 'Noto Sans KR', sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillText(b.endLine, W / 2, y); ctx.globalAlpha = 1; }
    return cv.toDataURL('image/png');
  }

  /* ---------------- 편집 · 내보내기 ---------------- */
  function fileBase() { return `${today()}_${safeName(brief().name)}_제품영상`; }
  async function assemble() {
    const sv = StudioAPI.getServer();
    if (S.demo || !sv.video2 || !sv.video2.ffmpeg) { toast('완성 영상은 서버(키·ffmpeg)가 있어야 만들어져요. 지금은 컷 ZIP으로 받아 주세요'); return; }
    const notReady = S.sb.findIndex(r => !(r.cut && r.cut.vStatus === 'done'));
    if (notReady >= 0) { toast(`${notReady + 1}번 컷 영상이 아직 없어요`); return; }
    const btn = el('btnAssemble'); btn.disabled = true; btn.textContent = '편집 중…';
    try {
      const body = {
        cuts: S.sb.map(r => ({ jobId: r.cut.jobId, start: r.cut.start, dur: r.dur })),
        aspect: S.aspect, resolution: QUALITY[S.quality].res, gifWidth: 860, gifCrop: S.gifCrop,
        endCard: el('useEnd').checked ? await endCard() : null, endCardSec: 2, music: S.music,
      };
      const j = await StudioAPI.assemble(body);
      S.finalId = j.id; S.gifIds = j.gifs || [];
      const box = el('finalBox'); box.hidden = false;
      box.innerHTML = `<div class="result-label">🎬 완성 영상 · ${j.width}×${j.height}</div>
        <video src="${StudioAPI.video2FileUrl(j.id)}" controls playsinline></video>
        <div class="vd-final-acts"><button class="tbtn" id="dlMp4">⬇ MP4</button><button class="tbtn" id="dlGifs">⬇ GIF ${S.gifIds.length}개</button></div>
        <div class="vd-gifs">${S.gifIds.map(g => `<img src="${StudioAPI.video2FileUrl(g)}" alt="">`).join('')}</div>`;
      el('dlMp4').onclick = () => fetchDownload(StudioAPI.video2FileUrl(j.id), `${fileBase()}_${totalSec()}초_${QUALITY[S.quality].res}.mp4`);
      el('dlGifs').onclick = async () => { for (let i = 0; i < S.gifIds.length; i++) await fetchDownload(StudioAPI.video2FileUrl(S.gifIds[i]), `${fileBase()}_GIF${i + 1}_${SHOTS.find(x => x.id === S.sb[i].id).name}.gif`); };
      box.scrollIntoView({ behavior: 'smooth' });
    } catch (e) { toast('편집 실패: ' + (e.message || e)); }
    btn.disabled = false; btn.textContent = '🎬 완성 영상 + GIF';
  }
  async function fetchDownload(url, name) { const r = await fetch(url); VM.downloadBlob(await r.blob(), name); }

  async function zipAll() {
    const files = []; const enc = new TextEncoder(); const base = fileBase();
    const edl = { 만든날: today(), 제품: brief(), 화질: QUALITY[S.quality].label, 비율: S.aspect, 총길이초: totalSec(), 컷: [] };
    for (let i = 0; i < S.sb.length; i++) {
      const r = S.sb[i], c = cutFor(r), s = SHOTS.find(x => x.id === r.id), n = String(i + 1).padStart(2, '0');
      if (c.key) files.push({ name: `${n}_${s.name}_첫장면.png`, data: dataURLBytes(await VM.shrink(c.key, 4096)) });
      if (c.vStatus === 'done' && c.videoUrl) {
        try { const b = await (await fetch(c.videoUrl)).arrayBuffer(); files.push({ name: `${n}_${s.name}_원본클립.mp4`, data: new Uint8Array(b) }); } catch (e) { /* 건너뜀 */ }
      }
      edl.컷.push({ 순서: i + 1, 컷: s.name, 길이초: r.dur, 사용구간: c.vStatus === 'done' ? [c.start, +(c.start + r.dur).toFixed(2)] : null, 생성길이초: genDur(r), 엔진: c.provider || (c.vStatus === 'demo' ? '데모' : ''), 첫장면프롬프트: keyPrompt(r), 움직임프롬프트: motionPrompt(r) });
    }
    if (el('useEnd').checked) files.push({ name: `${String(S.sb.length + 1).padStart(2, '0')}_엔딩카드.png`, data: dataURLBytes(await endCard()) });
    if (S.photos[0]) files.push({ name: '00_원본_제품사진.png', data: dataURLBytes(S.photos[0].src) });
    files.push({ name: '스토리보드_편집표.json', data: enc.encode(JSON.stringify(edl, null, 2)) });
    files.push({ name: '편집_안내.txt', data: enc.encode([
      '캡컷·프리미어에서 이렇게 이어 붙이면 됩니다.',
      '1. 번호 순서대로 클립을 타임라인에 놓기',
      '2. 스토리보드_편집표.json 의 "사용구간"(초)만 남기고 자르기',
      '3. 마지막에 엔딩카드.png 2초',
      '4. 컷 사이 전환은 넣지 않고 바로 붙이기(음악 박자에 맞춰 컷)',
      '5. 와디즈 업로드 시 AI 생성 콘텐츠 표기 정책을 확인해 주세요',
    ].join('\n')) });
    VM.downloadBlob(makeZip(files), `${base}_컷.zip`);
  }

  /* ---------------- 이벤트 ---------------- */
  function bindSeg(id, attr, fn) {
    el(id).querySelectorAll('.seg-btn').forEach(b => b.onclick = () => { el(id).querySelectorAll('.seg-btn').forEach(x => x.classList.remove('on')); b.classList.add('on'); fn(b.dataset[attr]); });
  }
  function bind() {
    const dz = el('dropZone'), fi = el('fileInput');
    dz.onclick = () => fi.click(); fi.onchange = () => { addFiles(fi.files); fi.value = ''; };
    dz.ondragover = e => { e.preventDefault(); dz.classList.add('over'); }; dz.ondragleave = () => dz.classList.remove('over');
    dz.ondrop = e => { e.preventDefault(); dz.classList.remove('over'); addFiles(e.dataTransfer.files); };
    document.addEventListener('paste', e => { const fs = [...(e.clipboardData || {}).files || []]; if (fs.length) addFiles(fs); });
    el('btnPickColor').onclick = async () => { if (!S.photos[0]) return toast('사진을 먼저 넣어 주세요'); const [a] = await pickColors(S.photos[0].src); el('bColor2').value = a; };
    el('logoInput').onchange = async e => { const f = e.target.files[0]; S.logo = f ? await fileToDataURL(f) : null; };
    el('musicInput').onchange = async e => { const f = e.target.files[0]; S.music = f ? await fileToDataURL(f) : null; S.musicName = f ? f.name : ''; };
    document.querySelectorAll('[data-preset]').forEach(b => b.onclick = () => applyPreset(b.dataset.preset));
    el('useEnd').onchange = renderTotals;
    bindSeg('qSeg', 'q', q => { S.quality = q; renderQNote(); });
    bindSeg('arSeg', 'ar', a => { S.aspect = a; document.querySelector('.vd').classList.toggle('v916', a === '9:16'); S.sb.forEach(r => { r.cut = null; }); renderCuts(); });
    bindSeg('gifSeg', 'g', g => { S.gifCrop = g; });
    el('btnKey').onclick = async () => {
      if (!S.photos.length) return toast('제품 사진을 먼저 넣어 주세요');
      if (!S.sb.length) return toast('스토리보드에 컷을 넣어 주세요');
      el('results').hidden = false;
      const todo = S.sb.filter(r => !(r.cut && r.cut.key));
      const list = todo.length ? todo : S.sb;
      el('genInfo').textContent = `첫 장면 ${list.length}장 생성 중 · ${QUALITY[S.quality].img}${StudioAPI.hasGemini() ? '' : ' · 데모'}`;
      list.forEach(r => { cutFor(r).keyStatus = 'run'; }); renderCuts();
      await runPool(list, makeKey, 2);
      el('genInfo').textContent = '첫 장면을 확인하고, 괜찮으면 ② 영상으로 움직이기를 누르세요';
    };
    el('btnAnimate').onclick = async () => {
      const list = S.sb.filter(r => r.cut && r.cut.key && r.cut.vStatus !== 'done' && r.cut.vStatus !== 'run');
      if (!list.length) return toast('움직일 컷이 없어요 (이미 다 만들었어요)');
      el('genInfo').textContent = `영상 ${list.length}컷 생성 중 · ${QUALITY[S.quality].label}${S.demo ? ' · 데모' : ''}`;
      await runPool(list, animate, 2);
      el('genInfo').textContent = '컷마다 쓸 구간을 고른 뒤 🎬 완성 영상을 누르세요';
    };
    el('btnAssemble').onclick = assemble;
    el('btnZip').onclick = zipAll;
  }

  renderLib(); bind(); applyPreset('15'); initConn();
  window.__vd = { S, SHOTS, keyPrompt, motionPrompt, endCard };
})();
