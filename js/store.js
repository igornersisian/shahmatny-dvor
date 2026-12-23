/* Память: звёзды, партии, ошибки. Лежит только в браузере на этом устройстве. */
(function (D) {
  'use strict';
  /* Адрес с #proba открывает пробный режим: своя отдельная память, прогресс игрока не трогается */
  const TEST = globalThis.location && location.hash === '#proba', KEY = TEST ? 'shah-dvor-proba' : 'shah-dvor-1', fresh = () => ({ v: 1, coach: 'zahar', vol: 2, theme: 'wood', look: 'auto', dots: true, queen: false, confirm: false, bots: {}, cwins: {}, live: { bar: true, warn: true, stop: true, lvl: 1 }, games: [], errs: [], cur: null });
  let S = fresh();
  D.load = snap => { let s = snap; if (!s) try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) {} if (s && s.v === 1) { const f = fresh(); S = { ...f, ...s, live: { ...f.live, ...(s.live || {}) } }; if (s.vol === undefined && s.sound === false) S.vol = 0; delete S.sound; } return S; };
  D.save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  D.S = () => S; D.TEST = TEST;
  D.stars = id => (S.bots[id] || { s: [0, 0, 0] }).s;
  D.addStar = (id, k) => { const b = S.bots[id] = S.bots[id] || { s: [0, 0, 0] }, fresh = !b.s[k]; b.s[k] = 1; return fresh; };
  /* Сколько последних разобранных партий подряд содержат ошибку этой семьи (включая текущую) */
  D.habit = () => {
    const g = S.games.filter(x => x.fams); if (!g.length) return null; // новые в начале
    let best = null;
    for (const f of g[0].fams) { let n = 0; while (g[n] && g[n].fams.includes(f)) n++; if (n >= 2 && f !== 'draw' && (!best || n > best.n || (n === best.n && best.f === 'plan'))) best = { f, n }; }
    if (best) return best;
    if (g[1] && g[1].fams.includes('hang') && !g[0].fams.includes('hang')) return { f: 'better' };
    return null;
  };
  const slim = x => x && { lines: x.lines.map(l => ({ cp: l.cp, mate: l.mate, pv: l.pv.slice(0, 12) })) };
  D.addErr = (m, bot) => { if (S.errs.some(e => e.fen === m.fen)) return; S.errs.unshift({ fen: m.fen, u: m.u, b: slim(m.b), a: slim(m.a), bot: bot || null, ok: 0 }); S.errs = S.errs.slice(0, 60); };
  D.addGame = rec => { S.games.unshift(rec); S.games = S.games.slice(0, 40); D.save(); };
  D.due = () => S.errs.filter(e => !e.ok);
})(globalThis.D);
