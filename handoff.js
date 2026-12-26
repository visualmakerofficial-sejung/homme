/* ============================================================
   handoff.js — GPT → 클로드 → Muse 공통 전달 양식 (서버 테스트·화면 공용)
   · 받은 원본은 글자 그대로 보관하고, 클로드가 더한 내용은 claude: 아래에만 적음
   · 모르는 값은 "확인 필요". 출처 없는 주장은 프롬프트에 넣지 않고 확인 목록으로 보냄
   · YAML 은 양식에 필요한 만큼만 읽음 (key: 값, 목록, 목록 속 key: 값, 한 단계 묶음, | 여러 줄). JSON 도 읽음
   ============================================================ */
(function (root, make) { const m = make(); if (typeof module === 'object' && module.exports) module.exports = m; else root.Handoff = m; })(typeof self !== 'undefined' ? self : this, () => {
  const UNKNOWN = '확인 필요';
  // [키, 이름, 필수, 양식에 보일 예]
  const FIELDS = [
    ['product_name', '제품명', 1], ['category', '제품 종류', 1], ['product_group', '제품군 (뷰티·식품·테크가전·리빙·패션잡화·생활용품)', 0], ['channel', '판매처 (shop | wadiz)', 1], ['campaign_goal', '이번 목표', 1], ['target_customer', '쓰는 사람과 상황', 1],
    ['main_benefit', '가장 큰 장점 하나', 1], ['size', '실제 크기', 1], ['colors', '브랜드 색 (#000000, 2개까지)', 0], ['fixed_parts', '바뀌면 안 되는 구조', 1], ['label_text', '라벨·로고 글자 원문', 1], ['mood', '분위기', 0], ['avoid', '피할 것', 0], ['headline', '첫 문장', 0], ['cta', '마지막 문구', 0], ['video_material', '영상에서 함께 움직일 소재', 0],
  ];
  const KEYS = FIELDS.map(f => f[0]);
  const TEMPLATE = `schema: vm-brief/1
${FIELDS.map(([k, t]) => `${k}: ${UNKNOWN}   # ${t}`).join('\n')}
claims:   # 규격·성능·시험·후기는 출처까지. 없으면 지우지 말고 확인 필요
  - text: ${UNKNOWN}
    source: ${UNKNOWN}
cuts:   # purpose: hero life detail use size texture mood end
  - purpose: hero
    message: ${UNKNOWN}
rights:   # 확인함 | 확인 필요
  photo: ${UNKNOWN}
  logo: ${UNKNOWN}
  person: ${UNKNOWN}
assumptions:   # 추측해서 쓴 내용
  - 없음
`;
  /* ---------- 읽기 ---------- */
  function scalar(t) {
    t = t.trim(); const q = /^(["'])([\s\S]*?)\1\s*(#.*)?$/.exec(t); if (q) return q[2]; t = t.replace(/\s+#(?![0-9a-f]{6}\b).*$/i, '').replace(/^#(?![0-9a-f]{6}\b).*$/i, '').trim(); if (/^\[.*\]$/.test(t)) return t.slice(1, -1).split(',').map(scalar).filter(x => x !== ''); return t === 'null' || t === '~' ? '' : t;
  }
  const PAIR = /^([A-Za-z_][\w-]*)\s*:(?:\s+(.*)|)$/;
  function yaml(src) {
    const L = src.replace(/\r/g, '').replace(/\t/g, '  ').split('\n').map(t => ({ n: /^ */.exec(t)[0].length, t: t.trim(), raw: t })); let i = 0; const skip = () => { while (i < L.length && (!L[i].t || L[i].t[0] === '#' || L[i].t === '---')) i++; };
    const bad = () => { throw new Error(`${i + 1}번째 줄을 읽지 못했어요: ${L[i].t.slice(0, 40)}`); };
    function value(rest, n) {   // key: 뒤의 값
      const v = (rest || '').trim(); if (/^[|>][-+]?\s*(#.*)?$/.test(v)) { const out = []; let m = null; while (i < L.length && (!L[i].t || L[i].n > n)) { if (m == null && L[i].t) m = L[i].n; out.push(L[i].raw.slice(m || 0)); i++; } return out.join(v[0] === '>' ? ' ' : '\n').trim(); }
      if (v && (v[0] !== '#' || /^#[0-9a-f]{6}\b/i.test(v))) return scalar(v); skip(); if (i < L.length && (L[i].n > n || L[i].n === n && /^-(\s|$)/.test(L[i].t))) return block(L[i].n); return '';
    }
    function block(n) {
      if (/^-(\s|$)/.test(L[i].t)) { const a = []; for (skip(); i < L.length && L[i].n === n && /^-(\s|$)/.test(L[i].t); skip()) { const r = L[i].t.slice(1).trim(), m = PAIR.exec(r); if (m) { const off = L[i].raw.indexOf('-'), c = off + 1 + /^\s*/.exec(L[i].raw.slice(off + 1))[0].length; L[i] = { n: c, t: r, raw: ' '.repeat(c) + r }; a.push(block(c)); } else { i++; a.push(scalar(r)); } } return a; }
      const o = {}; for (skip(); i < L.length && L[i].n === n; skip()) { const m = PAIR.exec(L[i].t); if (!m) bad(); if (['__proto__', 'constructor', 'prototype'].includes(m[1])) bad(); i++; o[m[1]] = value(m[2], n); } if (i < L.length && L[i].n > n) bad(); return o;
    }
    skip(); if (i >= L.length) return {}; const o = block(L[i].n); skip(); if (i < L.length) bad(); return o;
  }
  const str = v => (Array.isArray(v) ? v.map(str).filter(Boolean).join(', ') : v && typeof v === 'object' ? Object.values(v).map(str).filter(Boolean).join(', ') : String(v == null ? '' : v)).trim().slice(0, 1200), known = v => { const t = str(v); return !!t && !/^\[?\s*(확인\s*필요|자료\s*필요|미정|모름|없음|unknown|tbd|n\/a|-)/i.test(t); };
  function parse(text) {
    const raw = String(text || ''), f = /```(?:ya?ml|json)?\s*\n([\s\S]*?)```/i.exec(raw), t = (f ? f[1] : raw).trim(); if (!t) throw new Error('붙여넣은 내용이 없어요'); if (t.length > 60000) throw new Error('내용이 너무 길어요');
    let d; if (t[0] === '{') { try { d = JSON.parse(t); } catch (e) { throw new Error('JSON 모양이 깨졌어요'); } } else d = yaml(t);
    if (!d || typeof d !== 'object' || Array.isArray(d) || !KEYS.some(k => k in d)) throw new Error('양식의 항목을 찾지 못했어요. "빈 양식 복사"로 받은 틀에 채워주세요'); return { raw: t, data: d, ...check(d) };
  }
  // 쓸 수 있는 값 / 확인할 것 나누기
  function check(d) {
    const ok = {}, ask = []; FIELDS.forEach(([k, t, must]) => { if (known(d[k])) ok[k] = str(d[k]); else if (must) ask.push(`${t.replace(/\s*\(.*$/, '')}: ${UNKNOWN}`); });
    const list = v => (Array.isArray(v) ? v : v && typeof v === 'object' ? [v] : known(v) ? [v] : []).slice(0, 30), claims = []; list(d.claims).forEach(c => { const x = c && typeof c === 'object' ? c : { text: c }; if (!known(x.text)) return; if (known(x.source)) claims.push({ text: str(x.text), source: str(x.source) }); else ask.push(`출처가 없는 주장이라 쓰지 않음: ${str(x.text).slice(0, 60)}`); });
    // 장점 문장의 숫자는 크기나 출처 있는 주장에 있어야 함
    const nums = t => String(t || '').replace(/(\d),(?=\d{3})/g, '$1').match(/\d+(?:\.\d+)?/g) || [], base = [ok.size, ok.product_name, ok.fixed_parts, ok.label_text, ...claims.map(c => c.text)].join(' '), K0 = new Set(nums(base));
    ['main_benefit', 'headline', 'cta'].forEach(k => { const odd = nums(ok[k]).filter(n => !K0.has(n)); if (odd.length) { ask.push(`근거에 없는 숫자(${odd.join(', ')})가 있어 칸에 넣지 않음: ${ok[k].slice(0, 60)}`); delete ok[k]; } });
    const cuts = {}, prompts = {}, long = t => String(t == null ? '' : t).trim().slice(0, 8000); list(d.cuts).forEach(c => { if (c && typeof c === 'object' && known(c.purpose)) { const k = str(c.purpose).toLowerCase(); cuts[k] = known(c.message) ? str(c.message).slice(0, 160) : ''; if (known(c.final_prompt)) prompts[k] = { final: long(c.final_prompt), neg: known(c.negative_prompt) ? long(c.negative_prompt) : '' }; } });
    const R = d.rights && typeof d.rights === 'object' ? d.rights : {}, yes = v => /^(확인함|확인 완료|보유|직접 촬영|ok|yes|true)/i.test(str(v)), rights = { photo: yes(R.photo), logo: yes(R.logo), person: yes(R.person) }; if (!rights.photo) ask.push('사진 사용 권리: ' + UNKNOWN); if (!rights.logo) ask.push('상표·로고 사용 권리: ' + UNKNOWN);
    list(d.assumptions).forEach(a => { if (known(a)) ask.push(`추측으로 적은 내용: ${str(a).slice(0, 80)}`); }); return { ok, claims, cuts, prompts, rights, ask };
  }
  /* ---------- 쓰기 ---------- */
  const q = v => typeof v === 'number' || typeof v === 'boolean' ? String(v) : JSON.stringify(String(v == null ? '' : v));
  function dump(v, n = 0) { const p = ' '.repeat(n); if (Array.isArray(v)) return v.length ? v.map(x => x && typeof x === 'object' ? `${p}- ${dump(x, n + 2).trimStart()}` : `${p}- ${q(x)}`).join('\n') : `${p}[]`; return Object.entries(v).map(([k, x]) => { if (x && typeof x === 'object') { const e = Array.isArray(x) ? !x.length : !Object.keys(x).length; return e ? `${p}${k}: []` : `${p}${k}:\n${dump(x, n + 2)}`; } const t = String(x == null ? '' : x); return t.includes('\n') ? `${p}${k}: |\n${t.split('\n').map(l => ' '.repeat(n + 2) + l).join('\n')}` : `${p}${k}: ${q(x)}`; }).join('\n'); }
  // 원본은 그대로, 그 아래에 클로드가 더한 것만
  const attach = (raw, add) => `${raw ? '# ===== 받은 원본 (고치지 않음) =====\n' + raw.trim() + '\n' : ''}\n# ===== 클로드가 더한 내용 =====\n---\nclaude:\n${dump(add, 2)}\n`;
  // 양식의 6개 제품군 → 스튜디오 제품군
  const GROUP = [[/뷰티|화장품|beauty/i, 'beauty'], [/식품|푸드|food/i, 'food'], [/테크|가전|전자|tech|electronic/i, 'device'], [/패션|잡화|fashion/i, 'fashion'], [/생활용품/i, 'living']];
  const kind = (o, guess) => { const g = o.product_group || '', hit = GROUP.find(([re]) => re.test(g)), by = guess(`${o.category || ''} ${o.product_name || ''}`); return ['bike', 'furniture', 'camp'].includes(by) ? by : hit ? hit[1] : by; };

  /* ---------- 화면 ---------- */
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function open(done, now) {
    const d = document.createElement('dialog'); d.className = 'ho-dlg'; d.innerHTML = `<h3>기획 양식 붙여넣기</h3><p>GPT가 채운 양식을 붙여넣으세요. 원본은 그대로 보관하고, 모르는 값은 "${UNKNOWN}"으로 남겨요. 비용은 없어요.</p><textarea rows="12" aria-label="기획 양식" placeholder="schema: vm-brief/1 …"></textarea><div class="ho-r" role="status"></div><div class="ho-b"><button type="button" data-c>빈 양식 복사</button><button type="button" data-x>닫기</button><button type="button" class="ok" data-ok>칸에 넣기</button></div>`; document.body.appendChild(d);
    const t = d.querySelector('textarea'), r = d.querySelector('.ho-r'); t.value = now || ''; const look = () => { if (!t.value.trim()) { r.innerHTML = ''; return null; } try { const h = parse(t.value); r.innerHTML = `<b>${Object.keys(h.ok).length}개 항목을 읽었어요.</b>${h.ask.length ? `<br>확인할 것 ${h.ask.length}개<ul>${h.ask.map(a => `<li>${esc(a)}</li>`).join('')}</ul>` : ''}`; return h; } catch (e) { r.innerHTML = `<b class="e">${esc(e.message)}</b>`; return null; } };
    t.oninput = look; look(); d.querySelector('[data-x]').onclick = () => d.close(); d.onclose = () => d.remove(); d.querySelector('[data-c]').onclick = async e => { try { await navigator.clipboard.writeText(TEMPLATE); e.target.textContent = '복사했어요'; } catch (x) { t.value = TEMPLATE; look(); e.target.textContent = '아래 칸에 넣었어요'; } }; d.querySelector('[data-ok]').onclick = () => { const h = look(); if (h) { d.close(); done(h); } }; d.showModal();
  }
  const CSS = 'dialog.ho-dlg{margin:auto;border:0;border-radius:16px;padding:22px;width:min(620px,94vw);max-height:90vh;color:#221c19;background:#fff;font:14px/1.55 "Noto Sans KR",sans-serif}.ho-dlg::backdrop{background:rgba(20,14,12,.55)}.ho-dlg h3{margin:0 0 6px;font-size:17px}.ho-dlg p{margin:0 0 10px;color:#6b5e58;font-size:13px}.ho-dlg textarea{width:100%;box-sizing:border-box;font:13px/1.5 ui-monospace,Consolas,monospace;padding:10px;border:1px solid #d9cbc4;border-radius:10px;color:inherit;background:#fff}.ho-r{font-size:13px;margin-top:8px;max-height:180px;overflow:auto}.ho-r ul{margin:4px 0 0;padding-left:18px}.ho-r .e{color:#b3261e}.ho-b{display:flex;gap:8px;margin-top:12px}.ho-b button{flex:1;font:inherit;font-weight:700;padding:11px;border-radius:10px;border:1px solid #d9cbc4;background:#fff;color:#221c19;cursor:pointer}.ho-b .ok{background:#c8432b;border-color:#c8432b;color:#fff}';
  if (typeof document !== 'undefined') { const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); }
  return { UNKNOWN, FIELDS, TEMPLATE, parse, check, dump, attach, kind, open };
});
