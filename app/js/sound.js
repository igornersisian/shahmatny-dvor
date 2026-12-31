/* Звуки: записи настоящих деревянных фигур, маримбы и арфы. Обрезка и громкость: tools/sounds.py, источники: licenses/sounds.txt. */
(function (D) {
  'use strict';
  const row = (k, n) => Array.from({ length: n }, (_, i) => k + (i + 1)), KIT = { soft: [5, 4], board: [1, 1], crisp: [5, 4] }, OWN = new Set(['move', 'take', 'castle', 'check', 'promo']);
  const list = (kind, set) => !OWN.has(kind) ? [kind] : (kind === 'move' ? row('move', KIT[set][0]) : kind === 'take' ? row('take', KIT[set][1]) : [kind]).map(f => set + '/' + f);
  const VOL = [0, .5, 1], buf = {}, want = {}, last = {}; let ac = null, out;
  const kit = () => KIT[D.S().snd] ? D.S().snd : 'soft';
  function audio() {
    if (!globalThis.AudioContext) return null;
    if (!ac) { ac = new AudioContext({ latencyHint: 'interactive' }); out = ac.createGain(); out.connect(ac.destination); }
    if (ac.state === 'suspended') ac.resume().catch(() => {}); return ac;
  }
  const load = f => want[f] = want[f] || fetch('snd/' + f + '.mp3').then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(b => { buf[f] = b; }).catch(() => { delete want[f]; });
  function ready() { if (!audio()) return; for (const k of [...OWN, 'win', 'lose', 'draw', 'good', 'bad']) list(k, kit()).forEach(load); }
  /* Каждый раз чуть другой стук, без повторов подряд. set: послушать другой набор */
  D.play = (kind, set) => {
    const v = VOL[D.S().vol] || (set ? .5 : 0); if (!v) return; const a = audio(); if (!a) return; const l = list(kind, set || kit()); let i = Math.random() * l.length | 0; if (l.length > 1 && l[i] === last[kind]) i = (i + 1) % l.length; last[kind] = l[i];
    const go = () => { const b = buf[l[i]]; if (!b) return; const s = a.createBufferSource(); s.buffer = b; if (kind === 'move' || kind === 'take') s.playbackRate.value = .96 + Math.random() * .08; out.gain.value = v; s.connect(out); s.start(); };
    if (buf[l[i]]) go(); else { const t = Date.now(); load(l[i]).then(() => { if (Date.now() - t < (set ? 1500 : 400)) go(); }); }
  };
  D.warm = ready; // вызывается с первого нажатия, чтобы первый стук не опоздал
  D.soundOf = m => /#/.test(m.san) ? null : m.promotion ? 'promo' : /\+/.test(m.san) ? 'check' : /^O-O/.test(m.san) ? 'castle' : m.captured ? 'take' : 'move';
})(globalThis.D);
