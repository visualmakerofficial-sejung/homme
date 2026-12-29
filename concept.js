/* ============================================================
   concept.js — 개념어(문제 재정의) · 애칭 · 시안 패키지 · 자료 체크리스트 (서버 테스트·화면 공용, 무료)
   · 개념어 후보는 고객이 쓴 낱말에서만 고름. 근거가 된 답변을 같이 보여주고, 모자라면 [자료 필요: …]
   · 고른 값은 b.concept = { word, line, nick }. 첫 화면·개념 단락·챕터 작은 제목·제목 후보·썸네일은 planner.js 가 이 값으로 만듦
   · 자료 체크리스트는 b.kit = { 키: { has: 'o'|'x', fill } }. 증거가 되는 자료는 AI·스톡으로 메울 수 없음
   ============================================================ */
(function (root, make) { const node = typeof module === 'object' && module.exports, m = node ? make(require('./market.js')) : make(root.Market); if (node) module.exports = m; else root.Concept = m; })(typeof self !== 'undefined' ? self : this, MK => {
  const S = v => String(v == null ? '' : v).trim(), N = t => `[자료 필요: ${t}]`, L = v => S(v).split('\n').map(S).filter(Boolean), W = v => S(v).split(/[,\n]/).map(S).filter(Boolean), plain = t => S(t).replace(/\*\*/g, ''), uniq = a => [...new Set(a)];
  const two = l => { const m = /^(.+?)\s+[-–—→]\s+(.+)$/.exec(l) || /^([^:]{1,30}):\s+(.+)$/.exec(l); return m ? { t: S(m[1]), d: S(m[2]) } : { t: S(l), d: '' }; };
  const feats = b => (L(b.features).length > 1 ? L(b.features) : MK.feats(b)).map(two), len = t => [...plain(t).replace(/\n/g, ' ')].length, noDot = t => S(t).replace(/[.!]+$/, '');
  const josa = (w, a, b) => { const c = plain(w).charCodeAt(plain(w).length - 1) - 0xAC00; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); };
  // 값이 이상하면 버림
  const get = b => { const c = b && b.concept; return c && typeof c === 'object' && !Array.isArray(c) ? { word: S(c.word).slice(0, 24), line: S(c.line).slice(0, 80), nick: S(c.nick).slice(0, 24) } : { word: '', line: '', nick: '' }; };
  // 개념어로 쓸 수 있는 낱말: 고객이 직접 쓴 짧은 말
  const pool = b => uniq([...W(b.bkw), ...feats(b).map(f => f.t), ...L(b.fix).map(l => two(l).d), ...W(b.keyword)].map(noDot).filter(t => t.length > 1 && t.length <= 14 && !/니다$|다$|요$/.test(t)));
  const toks = t => S(t).split(/[\s,.·]+/).map(x => x.replace(/(?:에서|으로|이|가|을|를|은|는|에|의|로|도)$/, '')).filter(x => x.length > 1);
  const from = (b, w) => (feats(b).find(f => noDot(f.t) === w) ? '기능·특징' : W(b.bkw).map(noDot).includes(w) ? '브랜드 키워드' : W(b.keyword).map(noDot).includes(w) ? '검색어' : L(b.fix).some(l => noDot(two(l).d) === w) ? '단점→개선' : '');
  /* 문제 재정의 후보 3개: { k, word, line, why, ev } */
  function suggest(b) {
    const used = [], P = pool(b), FN = feats(b).map(f => noDot(f.t)), pick = (src, own) => { const T = toks(src), sc = w => T.filter(x => w.includes(x)).length; const f = own ? FN : [], w = P.filter(x => !used.includes(x)).sort((a, c) => sc(c) - sc(a) || f.includes(c) - f.includes(a))[0] || ''; if (w) used.push(w); return w || N('개념어로 쓸 짧은 낱말'); };
    const pain = L(b.pain), fix = L(b.fix).map(two).filter(x => x.d), rival = L(b.rival).map(two), diff = L(b.diff), out = [], q = t => noDot(t).length > 30 ? noDot(t).slice(0, 30).replace(/\s\S*$/, '') + '…' : noDot(t);
    { const src = [diff[0], pain[0]].filter(Boolean).join(' '), w = pick(src); out.push({ k: 'name', ko: '문제에 이름 붙이기', word: w, line: `필요한 건\n**${w}**`, why: '고객이 막연하게 느끼던 불편에 이름을 붙여, 그 이름으로 제품을 기억하게 해요', ev: pain[0] || N('고객이 겪는 불편') }); }
    { const o = fix[0] ? fix[0].t : rival[0] ? rival[0].d || rival[0].t : '', w = pick(fix[0] ? fix[0].d : diff[0] || '', 1); out.push({ k: 'swap', ko: '탓할 대상 바꾸기', word: w, line: o ? `문제는 ‘${q(o)}’\n답은 **${w}**` : `${N('기존 제품의 아쉬운 점')}\n답은 **${w}**`, why: '고객 탓이 아니라 기존 방식 탓이었다고 알려 줘서 다시 고를 이유를 만들어요', ev: fix[0] ? `${fix[0].t} → ${fix[0].d}` : rival.length ? L(b.rival)[0] : N('기존 제품의 단점과 개선한 점') }); }
    { const w = pick(diff[1] || diff[0] || '', 1); out.push({ k: 'rule', ko: '고르는 기준 세우기', word: w, line: `고를 때 볼 것\n**${w}**`, why: '비교 기준을 우리가 잘하는 쪽으로 먼저 정해요', ev: diff[1] || diff[0] || N('다른 제품과 확실히 다른 점') }); }
    out.forEach(o => { o.from = from(b, o.word); }); return out;
  }
  // 애칭: 고객이 쓴 말끼리만 붙여 봄. 상표로 쓸 수 있는지는 따로 확인해야 함
  function nicks(b, word) {
    const need = S(b.nickq); if (/필요\s*(?:없|하지\s*않)|안\s*(?:필요|써)|^(?:없음|아니)/.test(need)) return []; const noun = S(b.type).split(/\s+/).pop() || '', nm = S(b.name).split(/\s+/)[0] || '', w = S(word) && !MK.NEED.test(word) ? S(word) : '', own = /필요|네|예|있/.test(need) ? (/["'“‘「](.{2,20}?)["'”’」]/.exec(need) || [])[1] : need;
    return uniq([own, ...W(b.keyword).filter(k => noun && k.endsWith(noun)), w && noun && !w.includes(noun) && `${w} ${noun}`, w && nm && !w.includes(nm) && `${nm} ${w}`].map(S).filter(t => t.length > 1 && t.length <= 18)).slice(0, 3);
  }
  /* ---------- 제목 후보 3개 · 썸네일 방향 ---------- */
  const MAX = 40, fit = parts => { const P = parts.map(plain).map(noDot).filter(Boolean).map(t => t.replace(/\n/g, ' ')); while (P.length > 1 && len(P.join(' ')) > MAX) P.pop(); return P.join(' '); };
  function titles(b) {
    const c = get(b), type = c.nick || S(b.type) || S(b.name), F = feats(b), D = L(b.diff), P = L(b.pain), T = [fit([c.word && c.word + ',', c.nick || S(b.name) || type, c.nick || !S(b.type) || S(b.name).includes(S(b.type)) ? '' : S(b.type)]), fit([S(b.core) || D[0] || F[0] && F[0].t, !type || S(b.core || D[0] || F[0] && F[0].t).includes(type) ? '' : '| ' + type]), fit([P[0] && `“${noDot(P[0])}”`, type]), fit([D[0], '| ' + type]), fit([F[0] && F[0].t, F[1] && '+ ' + F[1].t, type])];
    const u = uniq(T.map(t => S(t).replace(/^[|+]\s*/, '')).filter(Boolean)); while (u.length < 3) u.push(N(['제품명과 종류', '한 문장 소개', '고객이 겪는 불편'][u.length])); return u.slice(0, 3);
  }
  const len40 = t => ({ t: plain(t), n: len(t), ok: len(t) <= MAX && !MK.NEED.test(t) });
  function thumbs(b) {
    const c = get(b), cut = (t, n) => { t = noDot(plain(t)); if (MK.NEED.test(t)) return t; return t.length <= n ? t : t.slice(0, n).replace(/\s\S*$/, ''); }, F = feats(b), big = cut(c.word || F[0] && F[0].t || S(b.type) || S(b.name) || N('개념어'), 24), P = L(b.pain)[0], ev = [...L(b.certs && [].concat(b.certs).map(x => S(x && x.kind)).join('\n')), ...L(b.proof)][0];
    const out = [{ small: cut(c.nick || b.type || b.name || '', 20), big, photo: '제품 크게: 제품 하나를 화면에 꽉 차게, 배경은 한 색으로' }, { small: P ? cut(P, 20) : cut(b.target || '', 20), big, photo: '문제 장면: 고객이 불편한 순간과 제품이 한 화면에 보이게' }]; if (ev) out.push({ small: cut(b.type || b.name || '', 20), big: cut(ev, 14), photo: '증거 자산: 성적서·인증서 원본이나 실제 사용 장면 위에 근거 한 줄' }); return out;
  }
  /* ---------- 슈퍼포인트 요약 ---------- */
  function superpoints(p) {
    if (!p) return []; const C = {}; p.sections.forEach((s, i) => { if (!s.ch) return; const o = C[s.ch] = C[s.ch] || { n: s.ch, no: i + 1, t: '', d: '', ev: '', ok: false }; if (s.slot) { const t = [s.headline, s.body, ...(s.items || []).flatMap(x => [x.t, x.d])].map(plain).filter(Boolean); o.ev = t[0] || ''; o.ok = t.length > 0 && !t.some(x => MK.NEED.test(x)) || !!s.img && !MK.NEED.test(t[0] || ''); o.kind = s.slot; } else if (!o.t) { o.t = plain(s.headline).replace(/\n/g, ' '); o.d = plain(s.body); } });
    const A = Object.values(C).sort((a, b) => a.n - b.n); return A.length ? A : (p.strategy && p.strategy.usps || []).slice(0, 5).map((u, i) => ({ n: i + 1, no: 0, t: plain(u.t), d: plain(u.why), ev: plain(u.proof) || N('근거 자료'), ok: !!S(u.proof) }));
  }
  const SLOT = { test: '시험·인증 자료', use: '사용 증빙 영상·GIF', review: '실제 후기', compare: '같은 조건 비교' };
  // 도입부만 읽어도 이야기가 끝나는지, 챕터마다 근거 자리가 있는지. 개수는 보지 않음
  function audit(p, b, add) {
    if (!MK.is2(p)) return; const T = p.sections, has = k => T.some(s => s.lay3 === 'intro' && s.role === k), KO = { pain: '문제', concept: '개념', answer: '해결', evsum: '증거 요약', fit: '추천 대상' };
    Object.keys(KO).filter(k => !has(k)).forEach(k => add(0, 'mid', `도입부에 "${KO[k]}" 단락이 없어요`, '앞부분만 읽고 나가는 사람이 많아요. 도입부에서 문제부터 추천 대상까지 한 번 끝나야 해요'));
    uniq(T.map(s => s.ch).filter(Boolean)).forEach(n => { if (!T.some(s => s.ch === n && s.slot)) add(T.findIndex(s => s.ch === n) + 1, 'high', `챕터 ${n}에 근거 자산 자리가 없어요`, '2단계에서 "근거 자리 넣기"를 누르세요'); });
    if (!get(b).word) add(0, 'mid', '개념어를 아직 안 정했어요', '2단계 맨 위에서 후보 하나를 고르면 첫 화면·챕터 제목·썸네일이 같이 바뀌어요');
    p.strategy.titles.slice(0, 3).forEach((t, i) => { if (p.mode !== 'wadiz' && len(t) > MAX) add(0, 'low', `제목 후보 ${i + 1}이 ${len(t)}자예요`, `${MAX}자 안으로 줄이세요`); });
    T.forEach((s, i) => { if (s.lay3 === 'intro' && plain(s.body).length > 90) add(i + 1, 'low', `도입부 본문이 길어요 (${plain(s.body).length}자)`, '한 화면에 한 가지만. 자세한 말은 챕터로 옮기세요'); });
  }
  /* ---------- 시안 패키지 (제목 3 · 썸네일 방향 · 슈퍼포인트 요약) ---------- */
  function pack(p, b) { const c = get(b), q = p.strategy || {}; return { name: S(b.name) || '제품 이름 없음', c, titles: (q.titles || []).slice(0, 3).map(len40), thumbs: (q.thumbs || []).slice(0, 3), points: superpoints(p).slice(0, 5) }; }
  const E = t => S(t).replace(/[&<>"]/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x])), n40 = t => MK.NEED.test(t.t) ? '자료 필요' : t.ok ? `${t.n}/${MAX}자` : `${t.n}자, ${t.n - MAX}자 줄이기`;
  function packMd(p, b, o = {}) { const k = pack(p, b), l = t => plain(t).replace(/\s*\n\s*/g, ' '); return [`# ${k.name} 시안 패키지`, '', `- 개념어: ${k.c.word || '아직 안 정함'}`, k.c.line && `- 한 문장: ${l(k.c.line)}`, k.c.nick && `- 애칭: ${k.c.nick} (상표 확인 전)`, '', '## 프로젝트 제목 후보', '', ...k.titles.map((t, i) => `${i + 1}. ${t.t} (${n40(t)})`), '', '## 대표 이미지 방향', '', ...k.thumbs.map((t, i) => `${i + 1}. ${l(t.photo) || '사진 방향 없음'}\n   - 작은 글: ${l(t.small) || '없음'}\n   - 큰 글: ${l(t.big)}`), '', '## 슈퍼포인트 요약', '', ...k.points.map(o => `${o.n}. ${o.t}${o.d ? `\n   - ${l(o.d)}` : ''}\n   - 근거: ${o.ok ? l(o.ev) : '아직 없음. ' + l(o.ev)}`), ...((o.certs || []).length ? ['', '## 첨부한 인증서 파일', '', ...o.certs.map(c => `- ${l(c.name)}: ${l(c.state)}`)] : []), ''].filter(x => x !== false && x !== undefined && x !== '' || x === '').join('\n').replace(/\n{3,}/g, '\n\n'); }
  function packHtml(p, b, o = {}) {
    const k = pack(p, b), ac = /^#[0-9a-f]{6}$/i.test(o.accent || '') ? o.accent : '#d9452b', br = t => E(plain(t)).replace(/\n/g, '<br>');
    return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${E(k.name)} 시안 패키지</title><style>*{box-sizing:border-box}body{margin:0;background:#f4f4f2;color:#141414;font:16px/1.6 Pretendard,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;word-break:keep-all}main{max-width:1000px;margin:0 auto;padding:56px 28px;background:#fff}h1{font-size:clamp(38px,7vw,72px);line-height:1.12;margin:8px 0 20px;letter-spacing:-.03em}h2{font-size:26px;margin:52px 0 16px}.k{color:${ac};font-weight:800}ol{list-style:none;margin:0;padding:0}.t li{display:flex;justify-content:space-between;gap:16px;padding:16px 0;border-top:1px solid #ddd;font-size:20px;font-weight:700}.t small{font-weight:500;color:#666;white-space:nowrap}.t .no{color:#c0261a}.th{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px}.th div{border:1px solid #ddd;padding:20px;min-height:220px;display:flex;flex-direction:column;gap:8px}.th b{font-size:30px;line-height:1.2}.th p{margin:auto 0 0;color:#555;font-size:14px}.p li{display:grid;grid-template-columns:64px 1fr;padding:18px 0;border-top:2px solid #141414}.p i{font:800 34px/1 inherit;font-style:normal;font-size:34px;color:${ac}}.p b{font-size:22px}.p p{margin:4px 0;color:#444}.p .no{color:#c0261a}footer{margin-top:48px;color:#777;font-size:13px}@media print{body{background:#fff}main{padding:0}}</style></head><body><main><span class="k">${E(k.name)}${k.c.nick ? ` · ${E(k.c.nick)}` : ''}</span><h1>${br(k.c.line || k.c.word || '개념어를 아직 안 정했어요')}</h1><h2>프로젝트 제목 후보</h2><ol class="t">${k.titles.map(t => `<li>${E(t.t)}<small class="${t.ok ? '' : 'no'}">${n40(t)}</small></li>`).join('')}</ol><h2>대표 이미지 방향</h2><div class="th">${k.thumbs.map((t, i) => `<div><span class="k">${i + 1}안</span><span>${br(t.small)}</span><b>${br(t.big)}</b><p>${br(t.photo)}</p></div>`).join('')}</div><h2>슈퍼포인트 요약</h2><ol class="p">${k.points.map(o => `<li><i>${o.n}</i><div><b>${E(o.t)}</b>${o.d ? `<p>${br(o.d)}</p>` : ''}<p class="${o.ok ? '' : 'no'}">근거: ${o.ok ? br(o.ev) : '아직 없음. ' + br(o.ev)}</p></div></li>`).join('')}</ol>${(o.certs || []).length ? `<h2>첨부한 인증서 파일</h2><ol class="t">${o.certs.map(c => `<li>${E(c.name)}<small class="${c.ok ? '' : 'no'}">${E(c.state)}</small></li>`).join('')}</ol>` : ''}<footer>시안이에요. 빈 근거는 자료를 받은 뒤 채워요.${k.c.nick ? ' 애칭은 상표로 쓸 수 있는지 확인하기 전이에요.' : ''}</footer></main></body></html>`;
  }
  /* ---------- 자료 체크리스트 ----------  [키, 이름, 무엇을, 메울 수 있는 방법] */
  const FILL = { shoot: '새로 촬영', ai: 'AI로 만들기', stock: '스톡 사진', ask: '업체에 요청', drop: '이번에는 빼기' };
  const KIT = [['photo', '제품 이미지', '흰 배경, 여러 각도. 원본 파일', ['shoot', 'ask', 'ai']], ['pack', '패키지·구성품', '상자와 구성품을 모두 펼친 사진', ['shoot', 'ask']], ['logo', '로고', 'AI·SVG·PNG(투명) 원본', ['ask']], ['cert', '인증서', '번호와 기관이 보이는 원본', ['ask', 'drop'], 1], ['test', '임상·시험 성적서', '시험 조건과 기관이 보이는 원본', ['ask', 'drop'], 1], ['video', '영상', '사용 영상, 시연 영상', ['shoot', 'ask', 'drop'], 1], ['scene', '사용 장면', '실제로 쓰는 곳에서', ['shoot', 'ai', 'stock']], ['dev', '개발·제작 과정', '도면, 시제품, 작업 사진', ['ask', 'shoot', 'drop'], 1], ['maker', '메이커 사진', '대표나 팀의 실제 사진', ['shoot', 'ask'], 1], ['review', '체험단·후기', '받은 원문과 캡처, 사용 허락', ['ask', 'drop'], 1], ['guide', '브랜드 가이드', '색, 글꼴, 로고 규칙', ['ask', 'drop']]].map(([k, ko, d, fill, real]) => ({ k, ko, d, fill, real: !!real }));
  // 1단계 인증·시험 카드에 파일을 붙이면 받은 자료로 셈. 성적서·시험은 test, 나머지는 cert
  const certs = (b, k) => !['cert', 'test'].includes(k) || !b || MK.na(b, 'cert') || !Array.isArray(b.certs) ? [] : b.certs.filter(c => c && S(c.fid) && (/성적|시험|임상|테스트/.test(S(c.kind)) ? 'test' : 'cert') === k);
  const kit = b => { const o = b && b.kit && typeof b.kit === 'object' && !Array.isArray(b.kit) ? b.kit : {}; return KIT.map(x => { const v = o[x.k] && typeof o[x.k] === 'object' ? o[x.k] : {}; return { ...x, has: ['o', 'x'].includes(v.has) ? v.has : '', way: v.has === 'x' && x.fill.includes(v.fill) ? v.fill : '' }; }).map(x => { const F = certs(b, x.k); return F.length ? { ...x, has: 'o', way: '', files: F.length, check: F.filter(c => !S(c.kind) || !S(c.no) || !S(c.org)).length } : x; }); };
  const kitOn = b => kit(b).some(x => x.has);
  // 촬영기획서에 들어갈 준비물
  const prep = b => { const K = kit(b); return [...K.filter(x => x.way === 'shoot').map(x => `${x.ko} 촬영: ${x.d}`), ...K.filter(x => x.way === 'ask').map(x => `촬영 전에 업체에서 받기: ${x.ko}`), ...(b.parts || []).filter(p => S(p && p.name)).slice(0, 12).map(p => `구성품 챙기기: ${[p.name, p.qty].map(S).filter(Boolean).join(' ')}`), ...MK.names(b.props).map(p => `연출 소품 챙기기: ${p}`)]; };
  const kitMd = b => ['## 자료 체크리스트', '', '| 자료 | 받았나요 | 메울 방법 |', '|---|---|---|', ...kit(b).map(x => `| ${x.ko} | ${{ o: 'O', x: 'X' }[x.has] || '확인 전'}${x.files ? ` (첨부 ${x.files}개${x.check ? ', 번호·기관 확인 필요' : ''})` : ''} | ${x.has === 'x' ? FILL[x.way] || '아직 안 정함' : ''} |`), ''].join('\n');
  return { get, pool, suggest, nicks, titles, len40, len, thumbs, superpoints, audit, pack, packMd, packHtml, SLOT, KIT, FILL, kit, kitOn, kitMd, prep, two, feats, josa, MAX };
});
