/* Память: звёзды, партии, ошибки. Лежит только в браузере на этом устройстве. */
(function (D) {
  'use strict';
  /* Адрес с #proba открывает пробный режим: своя отдельная память, прогресс игрока не трогается */
  const TEST = globalThis.location && location.hash === '#proba', KEY = TEST ? 'shah-dvor-proba' : 'shah-dvor-1', fresh = () => ({ v: 1, sv: 2, coach: 'zahar', vol: 2, theme: 'wood', look: 'auto', pset: 'cburnett', pv: 1, snd: 'soft', tc: '0', dots: true, queen: false, confirm: false, bots: {}, cwins: {}, live: { bar: true, warn: true, stop: true, lvl: 1 }, games: [], errs: [], cur: null, days: { last: '', n: 0, best: 0, total: 0, skip: '', log: [] }, pz: { r: 700, n: 0, ok: 0, run: 0, top: 0, seen: [], day: {} }, learn: {} });
  let S = fresh();
  D.load = snap => { let s = snap; if (!s) try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) {} if (s && s.v === 1) { const f = fresh(); S = { ...f, sv: 1, ...s, live: { ...f.live, ...(s.live || {}) } }; if (s.sv === undefined) S.sv = 1; if (!s.pv && (!s.pset || !(D.SETS || {})[s.pset])) S.pset = 'cburnett'; S.pv = 1; /* старые «Дворовые» перерисованы, начинаем с «Классики» */ if (s.vol === undefined && s.sound === false) S.vol = 0; delete S.sound; stars2(); if (D.openingOf) S.errs = S.errs.filter(e => { try { const c = new Chess(e.fen); D.mv(c, e.u); return !D.openingOf([e.fen, c.fen()]).known[0]; } catch (x) { return true; } }); } return S; };
  /* Раньше звёзды были: победа, чистая победа, разбор. Теперь: победа, без возвратов, без подсказок, а разбор отмечается отдельно. Ни одна звезда не пропадает. */
  function stars2() { if (S.sv === 2) return; for (const b of Object.values(S.bots)) { const [w, clean, rev] = b.s; b.s = [w, clean || rev ? 1 : 0, clean ? 1 : 0]; if (rev) b.rev = 1; } S.sv = 2; }
  D.save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  D.S = () => S; D.TEST = TEST;
  D.stars = id => (S.bots[id] || { s: [0, 0, 0] }).s;
  D.revMark = id => !!(S.bots[id] || {}).rev;
  D.addRev = id => { const b = S.bots[id] = S.bots[id] || { s: [0, 0, 0] }, first = !b.rev; b.rev = 1; return first; };
  D.addStar = (id, k) => { const b = S.bots[id] = S.bots[id] || { s: [0, 0, 0] }, fresh = !b.s[k]; b.s[k] = 1; return fresh; };
  /* Сколько последних разобранных партий подряд содержат ошибку этой семьи (включая текущую) */
  D.habit = () => {
    const g = S.games.filter(x => x.fams); if (!g.length) return null; // новые в начале
    let best = null;
    for (const f of g[0].fams) { let n = 0; const ok = x => x.fams.includes(f) && (f !== 'plan' || x.fams.every(y => y === 'plan')); while (g[n] && ok(g[n])) n++; /* «без грубых потерь» говорим, только если их и правда не было */ if (n >= 2 && f !== 'draw' && (!best || n > best.n || (n === best.n && best.f === 'plan'))) best = { f, n }; }
    if (best) return best;
    if (g[1] && g[1].fams.includes('hang') && !g[0].fams.includes('hang')) return { f: 'better' };
    return null;
  };
  const slim = x => x && { lines: x.lines.map(l => ({ cp: l.cp, mate: l.mate, pv: l.pv.slice(0, 12) })) };
  D.addErr = (m, bot) => { if (S.errs.some(e => e.fen === m.fen)) return; S.errs.unshift({ fen: m.fen, u: m.u, b: slim(m.b), a: slim(m.a), bot: bot || null, ok: 0 }); S.errs = S.errs.slice(0, 60); };
  D.addGame = rec => { S.games.unshift(rec); S.games = S.games.slice(0, 40); D.save(); };
  D.due = () => S.errs.filter(e => !e.ok);
})(globalThis.D);
