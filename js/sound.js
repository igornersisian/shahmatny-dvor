/* Деревянные звуки. Записи сделаны своим синтезом (tools/sounds.py), лежат в snd/. */
(function (D) {
  'use strict';
  const FILES = { move: ['move1', 'move2', 'move3', 'move4'], take: ['take1', 'take2', 'take3'], castle: ['castle'], check: ['check'], promo: ['promo'], win: ['win'], lose: ['lose'], draw: ['draw'], good: ['good'], bad: ['bad'] };
  const VOL = [0, .45, 1], buf = {}; let ac = null, out, loading = null, last = {};
  function ready() {
    if (!globalThis.AudioContext) return null;
    if (!ac) { ac = new AudioContext(); out = ac.createGain(); out.connect(ac.destination); }
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    if (!loading) loading = Promise.all(Object.values(FILES).flat().map(f => fetch('snd/' + f + '.mp3').then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(b => { buf[f] = b; }).catch(() => {})));
    return ac;
  }
  /* Каждый раз чуть другой стук, без повторов подряд */
  D.play = kind => {
    const v = VOL[D.S().vol]; if (!v) return; const a = ready(); if (!a) return; const l = FILES[kind]; if (!l) return;
    let i = Math.random() * l.length | 0; if (l.length > 1 && i === last[kind]) i = (i + 1) % l.length; last[kind] = i;
    const go = () => { const b = buf[l[i]]; if (!b) return; const s = a.createBufferSource(); s.buffer = b; if (l.length > 1) s.playbackRate.value = .96 + Math.random() * .08; out.gain.value = v; s.connect(out); s.start(); };
    if (buf[l[i]]) go(); else { const t = Date.now(); loading.then(() => { if (Date.now() - t < 400) go(); }); }
  };
  D.warm = ready; // вызывается с первого нажатия, чтобы первый стук не опоздал
  D.soundOf = m => /#/.test(m.san) ? null : m.promotion ? 'promo' : /\+/.test(m.san) ? 'check' : /^O-O/.test(m.san) ? 'castle' : m.captured ? 'take' : 'move';
})(globalThis.D);
