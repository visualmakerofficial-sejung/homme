/* ============================================================
   sound.js — 3~5초 영상용 효과음을 브라우저에서 직접 합성 (외부 음원·API 안 씀 → 비용·저작권 문제 없음)
   컷이 바뀌는 순간에 타격음을 맞추고, 스타일별 소재 소리를 얹음. 전문 사운드 디자인을 대신하지는 못함
   ============================================================ */
const VMSound = (() => {
  const SR = 44100;
  async function make({ total, cuts, style }) {
    const A = window.OfflineAudioContext || window.webkitOfflineAudioContext, ctx = new A(2, Math.ceil(SR * total), SR);
    const out = ctx.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 4; out.connect(ctx.destination);
    let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const nb = ctx.createBuffer(1, SR * 2, SR), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = R() * 2 - 1;
    const env = (g, t, a, v, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
    const pan = p => { const n = ctx.createStereoPanner(); n.pan.value = p; n.connect(out); return n; };
    function tone(t, f0, f1, v, d, type = 'sine', p = 0) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); env(g, t, 0.004, v, d); o.connect(g).connect(pan(p)); o.start(t); o.stop(t + d + 0.1); }
    function noise(t, f0, f1, q, v, a, d, p = 0, type = 'bandpass') { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = nb; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + a + d); env(g, t, a, v, d); s.connect(b).connect(g).connect(pan(p)); s.start(t, R() * 1.5); s.stop(t + a + d + 0.05); }
    const hit = (t, v) => { tone(t, 120, 36, v, 0.42); noise(t, 900, 160, 0.6, v * 0.7, 0.003, 0.16, 0, 'lowpass'); };
    const last = cuts[cuts.length - 1] || 0;
    // 바닥에 깔리는 낮은 톤 → 마지막 컷에서 열리는 화음
    [55, 82.4].forEach((f, i) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, 0); g.gain.linearRampToValueAtTime(0.05, 0.4); g.gain.linearRampToValueAtTime(0.03, total); o.connect(g).connect(pan(i ? 0.3 : -0.3)); o.start(0); o.stop(total); });
    [220, 277.2, 329.6, 440].forEach((f, i) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = f; env(g, last + 0.03, 0.18, 0.045, Math.max(0.6, total - last)); o.connect(g).connect(pan((i - 1.5) / 2.5)); o.start(last); o.stop(total); });
    [0.02, ...cuts.filter(c => c > 0.05)].forEach((t, i) => hit(t, i === 0 ? 0.75 : t === last ? 0.6 : 0.45));
    if (last > 0.6) noise(last - 0.55, 400, 6000, 1.2, 0.16, 0.5, 0.05);                        // 마지막 컷 직전에 차오르는 소리
    const mat = { powder: () => { for (let i = 0; i < 46; i++) { const t = 0.03 + R() * R() * 1.3; noise(t, 2500 + R() * 5000, 1500, 3, 0.05 + R() * 0.09, 0.001, 0.02 + R() * 0.04, R() * 1.4 - 0.7); } noise(0.02, 5000, 900, 0.5, 0.2, 0.01, 0.7); },
      glint: () => { [0.12, 0.42, last + 0.08].forEach((t, i) => [2093, 3136, 4699].forEach((f, k) => tone(t + k * 0.012, f * (1 + i * 0.06), f * (1 + i * 0.06), 0.06 / (k + 1), 0.9, 'sine', (k - 1) * 0.5))); },
      fall: () => { for (let i = 0; i < 15; i++) { const t = 0.03 + i * 0.05 + R() * 0.06, f = 500 + R() * 700; tone(t, f * 1.6, f, 0.16 * (1 - i / 20), 0.05, 'triangle', R() * 1.2 - 0.6); noise(t, 2600, 1400, 2, 0.08, 0.001, 0.03, R() - 0.5); } },
      liquid: () => { noise(0.02, 3000, 500, 0.7, 0.22, 0.02, 0.6); for (let i = 0; i < 7; i++) { const t = 0.35 + R() * 1.4; tone(t, 700 + R() * 500, 1500 + R() * 900, 0.07, 0.06, 'sine', R() - 0.5); } } }[style];
    if (mat) mat();
    return wav(await ctx.startRendering());
  }
  function wav(b) {
    const n = b.length, L = b.getChannelData(0), Rr = b.getChannelData(1), v = new DataView(new ArrayBuffer(44 + n * 4)); let pk = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(L[i]), Math.abs(Rr[i])); const k = pk ? 0.89 / pk : 1;
    const s = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
    s(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, SR, true); v.setUint32(28, SR * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, n * 4, true);
    for (let i = 0; i < n; i++) { v.setInt16(44 + i * 4, L[i] * k * 32767, true); v.setInt16(46 + i * 4, Rr[i] * k * 32767, true); }
    return new Blob([v.buffer], { type: 'audio/wav' });
  }
  return { make };
})();
