/* Память: звёзды, партии, ошибки. Лежит только в браузере на этом устройстве. */
(function (D) {
  'use strict';
  /* Адрес с #proba открывает пробный режим: своя отдельная память, прогресс игрока не трогается */
  const TEST = globalThis.location && location.hash === '#proba', KEY = TEST ? 'shah-dvor-proba' : 'shah-dvor-1', fresh = () => ({ v: 1, sv: 2, coach: 'zahar', vol: 2, theme: 'wood', look: 'auto', pset: 'cburnett', pv: 1, snd: 'soft', tc: '0', dots: true, queen: false, confirm: false, bots: {}, cwins: {}, live: { bar: true, warn: true, stop: true, lvl: 1 }, games: [], errs: [], cur: null, park: {}, days: { last: '', n: 0, best: 0, total: 0, skip: '', log: [] }, pz: { r: 700, n: 0, ok: 0, run: 0, top: 0, seen: [], day: {} }, learn: {}, duo: null });
  /* В приложении для Android прогресс лежит ещё и в файле: он пишется сразу и не пропадёт, если систему выключат на середине партии */
  const APP = TEST ? null : globalThis.DvorApp;
  let S = fresh();
  D.load = snap => { let s = snap; if (!s) for (const read of [() => APP && APP.load(), () => localStorage.getItem(KEY)]) { try { s = JSON.parse(read()); } catch (e) {} if (s && s.v === 1) break; } if (s && s.v === 1) { const f = fresh(); S = { ...f, sv: 1, ...s, live: { ...f.live, ...(s.live || {}) } }; if (s.sv === undefined) S.sv = 1; if (!s.pv && (!s.pset || !(D.SETS || {})[s.pset])) S.pset = 'cburnett'; S.pv = 1; /* старые «Дворовые» перерисованы, начинаем с «Классики» */ if (s.vol === undefined && s.sound === false) S.vol = 0; delete S.sound; stars2(); if (D.openingOf) S.errs = S.errs.filter(e => { try { const c = new Chess(e.fen); D.mv(c, e.u); return !D.openingOf([e.fen, c.fen()]).known[0]; } catch (x) { return true; } }); } if (D.sift) D.sift(); return S; };
  /* Раньше звёзды были: победа, чистая победа, разбор. Теперь: победа, без возвратов, без подсказок, а разбор отмечается отдельно. Ни одна звезда не пропадает. */
  function stars2() { if (S.sv === 2) return; for (const b of Object.values(S.bots)) { const [w, clean, rev] = b.s; b.s = [w, clean || rev ? 1 : 0, clean ? 1 : 0]; if (rev) b.rev = 1; } S.sv = 2; }
  /* Не хватило места: прогресс важнее готовых разборов, начинаем с самых старых */
  D.save = () => { const v = JSON.stringify(S); if (APP) try { APP.save(v); } catch (e) {} for (const g of [null, ...S.games.slice().reverse()]) { if (g) D.dropMemo(g.t); try { localStorage.setItem(KEY, v); return; } catch (e) {} } };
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
  /* T: задание из task.js. Без него ошибка в работу не идёт */
  D.addErr = (m, T, bot) => { if (!T || S.errs.some(e => e.fen === m.fen)) return; S.errs.unshift({ fen: m.fen, u: m.u, bot: bot || null, ok: 0, T }); S.errs = S.errs.slice(0, 60); };
  D.addGame = rec => { S.games.unshift(rec); S.games.slice(40).forEach(g => D.dropMemo(g.t)); S.games = S.games.slice(0, 40); D.save(); };
  D.due = () => S.errs.filter(e => !e.ok && !e.w);

  /* ---------- Готовый разбор ---------- */
  /* Счёт движка по партии лежит отдельной записью: общая память сохраняется каждый ход и должна оставаться маленькой. Повторный вход берёт всё отсюда, движок не нужен.
     Хранится сам счёт, а не слова: когда меняются правила оценок, старые партии пересчитываются сами. */
  const hash = f => { let h = 2166136261; for (let i = 0; i < f.length; i++) h = Math.imul(h ^ f.charCodeAt(i), 16777619); return (h >>> 0).toString(36); }, live = new Map(), MV = 1, JV = 1, mk = t => KEY + '-r' + t, PV = 10;
  const pack = a => a.lines.map(l => (l.mate != null ? 'm' + l.mate : l.cp) + ' ' + l.pv.slice(0, PV).join(' ')).join('|'), open = s => ({ depth: 1, lines: s.split('|').map(x => { const [v, ...pv] = x.split(' '); return v[0] === 'm' ? { depth: 1, cp: null, mate: +v.slice(1), pv } : { depth: 1, cp: +v, mate: null, pv }; }) });
  D.dropMemo = t => { live.delete(t); try { localStorage.removeItem(mk(t)); } catch (e) {} };
  /* Движок с памятью для одной партии. seed: счёт, который уже сделан во время игры */
  D.memo = rec => {
    let m = live.get(rec.t); if (!m) { try { m = JSON.parse(localStorage.getItem(mk(rec.t))); } catch (e) {} if (!m || typeof m !== 'object') m = {}; live.set(rec.t, m); } let fresh = 0; const id = (f, n, k) => hash(f) + '.' + (n / 1000 | 0).toString(36) + k;
    return {
      get: (f, n, k) => { const s = m[id(f, n, k)]; return s ? open(s) : null; }, seed: (f, n, k, a) => { if (!a || a.dropped || !a.lines.length) return a; const s = pack(a); m[id(f, n, k)] = s; fresh++; return open(s); },
      analyse(f, o) { const n = o.nodes || 120000, k = o.multipv || 1, was = this.get(f, n, k); return was ? Promise.resolve(was) : this.engine().then(e => e.analyse(f, o)).then(a => this.seed(f, n, k, a)); },
      /* Смысл хода словами считается дольше всего, поэтому он тоже хранится. MV поднять, если меняются правила в why.js */
      mer(a, f) { const k = 'W' + MV + hash(JSON.stringify(a)); if (!m[k]) { m[k] = JSON.stringify(f(...a)); fresh++; } return JSON.parse(m[k]); },
      /* Готовые оценки ходов. JV поднять, если меняются правила в live.js, facts.js или review.js: старые партии один раз пересчитаются из сохранённого счёта */
      val(v) { if (v === undefined) return m.J && m.J[0] === JV ? JSON.parse(m.J[1]) : null; m.J = [JV, JSON.stringify(v)]; for (const k in m) if (k[0] === 'W') delete m[k]; fresh++; },
      save() { if (!fresh) return; fresh = 0; const s = JSON.stringify(m), keep = new Set(S.games.map(g => mk(g.t))); try { for (let i = localStorage.length - 1; i >= 0; i--) { const k = localStorage.key(i); if (k.startsWith(KEY + '-r') && !keep.has(k)) localStorage.removeItem(k); } } catch (e) {}
        for (const g of [null, ...S.games.slice().reverse()]) { if (g && g.t === rec.t) continue; if (g) try { localStorage.removeItem(mk(g.t)); } catch (e) {} try { localStorage.setItem(mk(rec.t), s); return; } catch (e) {} } }
    };
  };
})(globalThis.D);
