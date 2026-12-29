/* Зачем этот ход. Каждая причина читается с доски или из линии движка, и каждую проверяет test/why.py независимо.
   reasons(fen, ход, линия движка) -> список причин по важности. w ниже 40 значит «слабая причина»: подсказка тогда ищет почти равный ход с понятным смыслом. */
(function (D) {
  'use strict';
  const { V, mv, other, pieces, flip, canFlip, loot, targets } = D, F = 'abcdefgh', CEN = ['d4', 'e4', 'd5', 'e5'];
  const X = s => F.indexOf(s[0]), Y = s => +s[1] - 1, S = (x, y) => x >= 0 && x < 8 && y >= 0 && y < 8 ? F[x] + (y + 1) : null;
  const N8 = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]], K8 = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]], DIRS = { b: K8.slice(4), r: K8.slice(0, 4), q: K8 };
  /* Поля, которые бьёт фигура */
  function hits(c, sq) {
    const p = c.get(sq), x = X(sq), y = Y(sq), out = []; if (!p) return out;
    if (p.type === 'p') { const d = p.color === 'w' ? 1 : -1; for (const k of [-1, 1]) { const s = S(x + k, y + d); if (s) out.push(s); } return out; }
    if (p.type === 'n' || p.type === 'k') { for (const [a, b] of p.type === 'n' ? N8 : K8) { const s = S(x + a, y + b); if (s) out.push(s); } return out; }
    for (const [a, b] of DIRS[p.type]) for (let i = 1; i < 8; i++) { const s = S(x + a * i, y + b * i); if (!s) break; out.push(s); if (c.get(s)) break; }
    return out;
  }
  const free = (c, sq) => { const p = c.get(sq); return hits(c, sq).filter(s => { const q = c.get(s); return !q || q.color !== p.color; }); };
  /* Связки: чья фигура стоит между дальнобойной фигурой side и королём или ферзём позади */
  function pins(c, side) {
    const out = [];
    for (const p of pieces(c)) if (p.color === side && DIRS[p.type]) for (const [a, b] of DIRS[p.type]) {
      let m = null; for (let i = 1; i < 8; i++) { const s = S(X(p.square) + a * i, Y(p.square) + b * i); if (!s) break; const q = c.get(s); if (!q) continue; if (q.color === side) break; if (!m) { m = { sq: s, type: q.type }; continue; } if (q.type === 'k' || (q.type === 'q' && p.type !== 'q')) out.push({ ...m, by: p.type, bySq: p.square, behind: q.type, bsq: s }); break; }
    }
    return out.filter(m => m.type !== 'k' && V[m.type] < (m.behind === 'k' ? 99 : 9));
  }
  const king = (c, side) => pieces(c).find(p => p.type === 'k' && p.color === side).square;
  const dist = (a, b) => Math.max(Math.abs(X(a) - X(b)), Math.abs(Y(a) - Y(b)));
  const legal = (fen, f) => { try { const c = new Chess(fen); return c.moves({ verbose: true }).filter(f); } catch (e) { return []; } };
  const passed = (c, sq) => { const p = c.get(sq), f = p.color === 'w' ? 1 : -1; return !pieces(c).some(q => q.type === 'p' && (q.color !== p.color ? Math.abs(X(q.square) - X(sq)) <= 1 : q.square[0] === sq[0]) && (Y(q.square) - Y(sq)) * f > 0); };
  const mates = fen => legal(fen, m => /#/.test(m.san));
  const sum = (c, side) => pieces(c).reduce((s, p) => s + (p.color === side ? V[p.type] : -V[p.type]), 0);

  function reasons(fen, u, pv = [], ctx = {}) {
    const c0 = new Chess(fen), me = c0.turn(), foe = other(me), c = new Chess(fen), m = mv(c, u), after = c.fen(), n = +fen.split(' ')[5], to = m.to, from = m.from, fwd = me === 'w' ? 1 : -1, out = [];
    const add = (k, w, o = {}) => out.push({ k, w, i: n, ...o });
    if (c.isCheckmate()) { add('mate', 200); return out; }
    const ps = pieces(c), nonp = ps.filter(p => 'nbrq'.includes(p.type)), queens = ps.some(p => p.type === 'q'), late = nonp.length <= 4 || (!queens && nonp.length <= 6), home = me === 'w' ? '1' : '8', cas = /^O-O/.test(m.san), my = me === 'w' ? s => +s[1] : s => 9 - s[1];
    const flipOk = !c0.isCheck(), f0 = flip(fen), was = flipOk ? loot(f0) : [], now = loot(after), f1 = canFlip(c) ? flip(after) : null, hang = now.find(x => x.sq === to), safe = !hang;
    const nx = pv[0] === u && pv[2] ? pv[2] : null, chk = /\+/.test(m.san);
    /* добыча и угрозы */
    if (m.promotion) add('promo', 100, { type: m.promotion });
    if (m.captured && !m.promotion) {
      const back = c.attackers(to, foe).length, gain = !back || V[m.captured] - V[m.piece] >= 2;
      if (ctx.prevTook === to) add('back', gain ? 96 : 91, { type: m.captured, sq: to });
      else if (gain) add('take', 95, { type: m.captured, free: !back, sq: to });
      else if (V[m.captured] === V[m.piece] || V[m.captured] === 3 && V[m.piece] === 3) {
        const r = pv[0] === u && pv[1] ? (() => { try { const x = new Chess(after), q = mv(x, pv[1]); return q.to === to && q.piece === 'p' && pieces(x).filter(p => p.type === 'p' && p.color === foe && p.square[0] === to[0]).length > 1 ? to[0] : null; } catch (e) { return null; } })() : null, bal = sum(c0, me);
        if (r && !late) add('dbl', 68, { type: m.captured, file: r }); else if (m.piece === 'p') { if (CEN.includes(to) || CEN.includes(from) || 'cdef'.includes(to[0])) add('pawntrade', 56, { sq: to, centre: CEN.includes(to) }); else add('pawntrade', 42, { sq: to }); } else add('trade', bal >= 2 ? 66 : 50, { type: m.captured, sq: to, up: bal >= 2 });
      }
    }
    const old = flipOk ? mates(f0) : [], threatM = f1 ? mates(f1)[0] : null;
    if (old.length && !mates(after).length) add('stopmate', 98, { m: D.desc(old[0]) });
    if (threatM && !old.some(x => 0)) add('matethreat', 93, { m: D.desc(threatM) });
    const saved = was.find(x => x.gain >= 1 && !now.some(y => y.sq === (x.sq === from ? to : x.sq)));
    if (saved && !(m.captured && out[0] && out[0].k === 'take')) { const at = x => (c0.attackers(saved.sq, foe)), moved = saved.sq === from, ate = m.captured && at().includes(to), guard = !moved && !ate && c.attackers(saved.sq, me).includes(to) && !c0.attackers(saved.sq, me).includes(from); add('save', saved.type === 'p' ? 79 : 92, { type: saved.type, sq: saved.sq, moved, how: moved ? 'go' : ate ? 'eat' : guard ? 'guard' : 'other', to }); }
    if (safe) { const t = targets(c, to); if (t.length > 1 && (!chk || t[0].type === 'k') && t.slice(0, 2).every(x => x.type === 'k' || V[x.type] >= 3)) add('fork', 88, { a: t[0], b: t[1] }); }
    const before = loot(fen), fresh = f1 ? loot(f1).filter(x => x.gain >= 1 && !before.some(y => y.sq === x.sq)) : [];
    if (fresh[0] && safe) add('threat', fresh[0].type === 'p' ? 62 : 84, { type: fresh[0].type, sq: fresh[0].sq, by: fresh[0].by });
    const pin0 = pins(c0, me), pn = pins(c, me).filter(p => p.type !== 'p' && !pin0.some(q => q.sq === p.sq && q.behind === p.behind) && c.attackers(p.bySq, foe).filter(s => c.get(s).type === 'p').length === 0 && !now.some(x => x.sq === p.bySq)); if (pn[0]) add('pin', pn[0].behind === 'k' ? 76 : 71, pn[0]);
    const un = pins(c0, foe).filter(p => !pins(c, foe).some(q => q.sq === (p.sq === from ? to : p.sq)) && p.sq !== from)[0]; if (un) add('unpin', 65, { type: un.type, sq: un.sq });
    /* король */
    if (cas) add('castle', 80, { side: m.san.startsWith('O-O-O') ? 'long' : 'short' });
    else if (f1 && n <= 20) { const can = f => legal(f, x => /^O-O/.test(x.san)).map(x => x.san.startsWith('O-O-O') ? 'long' : 'short'), a0 = can(fen), a1 = can(f1).filter(x => !a0.includes(x)); if (a1.length) add('room', a1.includes('short') ? 67 : 55, { side: a1.includes('short') ? 'short' : 'long' }); }
    if (chk && !out.some(x => ['take', 'fork', 'threat'].includes(x.k))) add('check', 49, { sq: king(c, foe) });
    const kf = king(c, foe), km = king(c, me);
    if (m.piece === 'p' && 'fgh'.includes(from[0]) === 'fgh'.includes(km[0]) && km[1] === home && dist(km, from) === 1) { const run = f => legal(f, x => x.piece === 'k' && !x.captured && x.to[1] !== home && !/^O-O/.test(x.san)).length; if (!run(fen) && f1 && run(f1) && nonp.some(p => p.color === foe && 'rq'.includes(p.type))) add('luft', n > 12 ? 58 : 34, { sq: km }); }
    if (m.piece === 'k' && !cas) {
      if (late) { const goal = ps.filter(p => p.type === 'p').map(p => ({ sq: p.square, mine: p.color === me, d: dist(to, p.square), d0: dist(from, p.square) })).filter(p => p.d < p.d0).sort((a, b) => a.d - b.d)[0], cen = s => Math.max(Math.abs(X(s) - 3.5), Math.abs(Y(s) - 3.5));
        if (ps.every(p => 'pk'.includes(p.type)) && dist(to, kf) === 2 && (to[0] === kf[0] || to[1] === kf[1]) && (X(to) - X(kf)) % 2 === 0 && (Y(to) - Y(kf)) % 2 === 0) add('oppo', 72, { sq: kf });
        if (goal && goal.d <= 3) add(goal.mine ? 'kguard' : 'khunt', goal.d <= 1 ? 62 : 54, goal); if (cen(to) < cen(from)) add('kingup', 52, { sq: to, q: queens }); }
      const line = nonp.find(p => p.color === foe && 'rqb'.includes(p.type) && (p.type === 'b' ? 0 : p.square[0] === from[0]) && to[0] !== from[0] && !ps.some(q => q.type === 'p' && q.color === me && q.square[0] === from[0])); if (line) add('kfile', 57, { type: line.type, sq: line.square, file: from[0] });
      if (c0.isCheck()) add('kout', 44, { sq: to, left: c0.moves().length });
    } else if (c0.isCheck() && !m.captured) add('block', 59, { type: m.piece, sq: to, left: c0.moves().length });
    /* пешки */
    if (m.piece === 'p' && !m.promotion) {
      const hit = hits(c, to).filter(s => { const q = c.get(s); return q && q.color === foe && q.type === 'p' && (CEN.includes(s) || 'cdef'.includes(s[0]) && 'cdef'.includes(to[0]) && [4, 5].includes(+s[1])); });
      if (hit[0] && !m.captured) add('break', 69, { sq: hit[0] });
      if (CEN.includes(to) && !m.captured && n <= 16) add('centre', 66, { sq: to });
      if (passed(c, to)) { const left = me === 'w' ? 8 - to[1] : to[1] - 1; if (left <= 4 || late) add('passed', left <= 2 ? 86 : late ? 73 : 53, { left, sq: to, was: passed(c0, from) }); }
      const kick = hits(c, to).map(s => ({ s, p: c.get(s) })).find(x => x.p && x.p.color === foe && 'nbrq'.includes(x.p.type)); if (kick && safe) add('kick', 70, { type: kick.p.type, sq: kick.s });
      if (!m.captured) { const mine0 = s => pieces(c0).some(p => p.type === 'p' && p.color === me && hits(c0, p.square).includes(s)); let best = null; for (const s of hits(c, to)) if (!c.get(s) && !mine0(s)) { const g = legal(after, x => 'nb'.includes(x.piece) && x.to === s)[0]; if (g && my(s) <= 5 && my(s) >= 3) { const w = 'gb'.includes(s[0]) || CEN.includes(s) ? 51 : 43; if (!best || w > best.w) best = { w, type: g.piece, at: g.from, sq: s }; } } if (best) add('deny', best.w, { type: best.type, at: best.at, sq: best.sq }); }
      if ('gb'.includes(to[0]) && my(to) === 3 && !m.captured) { const b = to[0] + (me === 'w' ? 2 : 7), h = (to[0] === 'g' ? 'f' : 'c') + home, q = c.get(h); if (q && q.type === 'b' && q.color === me && !c.get(b)) add('fian', pv.slice(2).includes(h + b) ? 68 : 45, { sq: b, from: h }); }
    }
    /* кому открылась дорога */
    if (!cas) { const op = []; for (const p of ps) if (p.color === me && 'bqr'.includes(p.type) && p.square !== to && c0.get(p.square) && c0.get(p.square).type === p.type) { const a = free(c0, p.square).length, b = free(c, p.square).length, line = b - a; if (line >= 2 && (a <= 2 || line >= 4)) op.push({ type: p.type, sq: p.square, a, b }); } op.sort((a, b) => 'bqr'.indexOf(a.type) - 'bqr'.indexOf(b.type) || b.b - b.a - a.b + a.a); if (op[0]) add('opens', (n <= 15 ? op[0].type === 'b' ? 65 : op[0].type === 'q' ? 41 : 44 : 47) + (op[0].a === 0 ? 2 : 0), { type: op[0].type, sq: op[0].sq, more: op[1] && op[1].type !== op[0].type && n <= 15 ? op[1].type : null }); }
    /* фигуры */
    if ('nb'.includes(m.piece) && from[1] === home && c0.get(from) && n <= 18 && !(m.piece === 'n' && 'ah'.includes(to[0]))) { const eyes = CEN.filter(s => hits(c, to).includes(s) && !hits(c0, from).includes(s)); add('develop', 63 + Math.min(1, eyes.length), { type: m.piece, sq: to, eyes: eyes.slice(0, 2) }); }
    if (safe && m.piece !== 'p' && m.piece !== 'k') {
      const t = targets(c, to).filter(x => x.type !== 'k')[0]; if (t && !out.some(x => x.k === 'threat' && x.sq === t.sq) && !out.some(x => x.k === 'fork')) add('attack', V[t.type] >= 5 ? 74 : 57, { type: t.type, sq: t.sq });
      const eyed = hits(c, to).find(s => { const q = c.get(s); return q && q.color === foe && q.type === 'p' && !hits(c0, from).includes(s); }); if (eyed) { const g = c.attackers(eyed, foe).length, a = c.attackers(eyed, me).length; add('press', a > g ? 58 : a > 1 ? 52 : 46, { sq: eyed, a, g }); }
      if (m.piece === 'n' && [4, 5, 6].includes(my(to)) && 'bcdefg'.includes(to[0]) && c.attackers(to, me).some(s => c.get(s).type === 'p') && !ps.some(q => q.type === 'p' && q.color === foe && Math.abs(X(q.square) - X(to)) === 1 && (Y(q.square) - Y(to)) * fwd > 0)) add('outpost', 67, { sq: to });
      const front = S(X(to), Y(to) - 0), bp = c.get(S(X(to), Y(to) + fwd) || 'a0'); if (bp && bp.type === 'p' && bp.color === foe && passed(c, S(X(to), Y(to) + fwd))) add('blockade', 66, { sq: S(X(to), Y(to) + fwd), type: m.piece });
      if (m.piece === 'r') {
        const mineP = ps.some(q => q.type === 'p' && q.color === me && q.square[0] === to[0]), hisP = ps.some(q => q.type === 'p' && q.color === foe && q.square[0] === to[0]);
        if (!mineP && to[0] !== from[0]) add('open', hisP ? 53 : 61, { full: !hisP, file: to[0] });
        if (my(to) === 7 && ps.some(q => q.color === foe && q.type === 'p' && q.square[1] === to[1])) add('seventh', 66, { sq: to });
        const mate = ps.find(q => q.type === 'r' && q.color === me && q.square !== to && q.square[0] === to[0]); if (mate && hits(c, to).includes(mate.square) && !(from[0] === to[0])) add('double', 60, { file: to[0] });
        if (late) { const pp = ps.find(q => q.type === 'p' && q.square[0] === to[0] && passed(c, q.square) && (Y(q.square) - Y(to)) * (q.color === 'w' ? 1 : -1) > 0 && hits(c, to).includes(q.square)); if (pp && from[0] !== to[0]) add('behind', 64, { sq: pp.square });
          for (const [ax, d] of [[1, 'row'], [0, 'col']]) { const a = ax ? Y(to) - Y(kf) : X(to) - X(kf); if (Math.abs(a) !== 1 || (ax ? Y(from) === Y(to) : X(from) === X(to))) continue; const line = K8.map(([x, y]) => S(X(kf) + x, Y(kf) + y)).filter(s => s && (ax ? Y(s) === Y(to) : X(s) === X(to))); if (line.length === 3 && line.every(s => s !== to && c.attackers(s, me).length && !legal(after, x => x.piece === 'k' && x.to === s).length)) { add('cut', 56, { row: ax, line: ax ? to[1] : to[0] }); break; } } }
      }
      const a = free(c0, from).length, b = free(c, to).length; if (b - a >= 3) add('wide', b - a >= 5 ? 50 : 45, { type: m.piece, sq: to, from, a, b });
      const ring = K8.map(([x, y]) => S(X(kf) + x, Y(kf) + y)).filter(Boolean), r1 = ring.filter(s => hits(c, to).includes(s)), r0 = ring.filter(s => hits(c0, from).includes(s)); if (!late && r1.length >= 2 && r1.length > r0.length) add('aim', 55, { type: m.piece, squares: r1.slice(0, 2) });
      const mid = s => Math.max(Math.abs(X(s) - 3.5), Math.abs(Y(s) - 3.5)); if (m.piece === 'n' && mid(to) < mid(from) && mid(to) <= 1.5 && !out.some(x => ['develop', 'outpost'].includes(x.k))) add('ncentre', 53, { sq: to, a: free(c0, from).length, b: free(c, to).length });
    }
    /* защита: под боем и сторожей мало */
    if (m.piece !== 'k' || late) for (const s of hits(c, to)) { const p = c.get(s); if (!p || p.color !== me || p.type === 'k' || (hits(c0, from).includes(s) && m.piece !== 'p')) continue; const at = c.attackers(s, foe).length, g = c.attackers(s, me).length; if (at && g - 1 <= at && !out.some(x => x.k === 'save' && x.sq === s)) { add('defend', g - 1 < at ? 60 : 52, { type: p.type, sq: s }); break; } }
    { const rk = x => pieces(x).filter(p => p.type === 'r' && p.color === me && p.square[1] === home).map(p => p.square), link = x => { const r = rk(x); return r.length === 2 && hits(x, r[0]).includes(r[1]); }; if (link(c) && !link(c0)) add('link', cas ? 40 : 54); }
    /* что дальше по линии движка */
    if (nx && !out.some(x => ['take', 'fork', 'matethreat', 'threat'].includes(x.k))) {
      try {
        const x = new Chess(after); mv(x, pv[1]); const at = x.fen(), g = mv(x, nx), d = D.desc(g), had = legal(fen, q => q.from === g.from && q.to === g.to).length;
        if (g.piece === 'p' && 'cdef'.includes(g.to[0]) && !g.captured && !d.promotion && c.attackers(g.to, me).includes(to) && [4, 5].includes(+g.to[1])) add('prep', 68, { m: d, sup: to });
        else if (/^O-O/.test(g.san) && !out.some(q => q.k === 'room')) add('thencastle', 62, { side: d.castle });
        else if (g.from === to && !g.captured && m.piece !== 'k' && m.piece !== 'p') add('route', 54, { type: m.piece, via: to, sq: g.to });
        else if (!had && g.from !== to && f1 && legal(f1, q => q.from === g.from && q.to === g.to).length && !out.some(q => q.k === 'opens' && q.sq === g.from)) add('makeway', 56, { type: g.piece, from: g.from, sq: g.to, cap: g.captured || null });
        if (!ctx.deep) { const r2 = reasons(at, nx, pv.slice(2), { deep: true })[0]; if (r2 && r2.w >= 60 && r2.k !== 'back') add('step', 42, { m: d, r: r2 }); }
      } catch (e) {}
    }
    /* запас: какие поля стали под боем */
    const ctl = hits(c, to).filter(s => !hits(c0, from).includes(s) && my(s) >= 4 && (!c.get(s) || c.get(s).color === foe)).sort((a, b) => CEN.includes(b) - CEN.includes(a)); if (ctl[0] && !cas) add('control', CEN.includes(ctl[0]) ? 38 : 20, { type: m.piece, sq: to, squares: ctl.slice(0, 2) });
    if (m.piece === 'p' && safe) { const h = hits(c, to).find(x => { const q = c.get(x); return q && q.type === 'p' && q.color === foe; }); if (h && !out.some(x => x.k === 'break')) add('hitpawn', dist(h, kf) <= 2 ? 50 : 44, { sq: h, king: dist(h, kf) <= 2 && !late }); }
    if (!now.length) add('solid', 15); if (c0.moves().length === 1) add('only', c0.isCheck() ? 90 : 45);
    if (hang && !['take', 'back', 'stopmate', 'promo'].includes((out[0] || {}).k) && !out.some(x => x.w >= 80)) out.forEach(x => { if (['attack', 'press', 'outpost', 'wide', 'aim'].includes(x.k)) x.w -= 20; });
    out.sort((a, b) => b.w - a.w); return out;
  }
  /* Две причины вместе: главная и ещё одна про другое */
  const GROUP = { castle: 'k', room: 'k', thencastle: 'k', luft: 'k', kfile: 'k', attack: 'a', threat: 'a', fork: 'a', kick: 'a', press: 'a', pin: 'a', matethreat: 'a', check: 'a', aim: 'a', centre: 'c', break: 'c', prep: 'c', pawntrade: 'c', develop: 'd', wide: 'd', ncentre: 'd', outpost: 'd', route: 'd', control: 'd', opens: 'o', makeway: 'o', fian: 'o', save: 's', defend: 's', unpin: 's', stopmate: 's', deny: 'p', open: 'r', double: 'r', seventh: 'r', link: 'r', behind: 'r', cut: 'r', passed: 'w', take: 't', back: 't', trade: 't', dbl: 't', promo: 't' };
  const pair = r => { const a = r[0]; if (!a) return []; const b = r.slice(1).find(x => x.w >= 52 && !['kingup', 'check', 'kout', 'only', 'solid'].includes(x.k) && (GROUP[x.k] || x.k) !== (GROUP[a.k] || a.k) && !(x.sq && x.sq === a.sq && a.k !== 'develop') && !(a.k === 'step' || x.k === 'step')); return b ? [a, b] : [a]; };
  const count = (fen, u, pv, ctx) => pair(reasons(fen, u, pv, ctx)); // D.keep: память разбора партии
  Object.assign(D, { reasons, pair, hits, pins, WEAK: 40, merits: (...a) => D.keep ? D.keep.mer(a, count) : count(...a) });
})(globalThis.D);
