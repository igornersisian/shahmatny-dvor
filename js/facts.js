/* Факты о позиции. Всё, что говорит коуч, берётся отсюда: либо из правил, либо из линии движка. */
(function (D) {
  'use strict';
  const V = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
  const FILES = 'abcdefgh';
  const other = c => c === 'w' ? 'b' : 'w';
  const uci = m => m.from + m.to + (m.promotion || '');
  const mv = (c, u) => c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
  const winp = l => !l ? 50 : l.mate != null ? (l.mate > 0 ? 100 : 0) : 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * l.cp)) - 1);
  const pieces = c => c.board().flat().filter(Boolean); // {square,type,color}
  function flip(fen) { const p = fen.split(' '); p[1] = other(p[1]); p[3] = '-'; return p.join(' '); }
  function canFlip(c) { return !c.isCheck() && !c.isGameOver(); }

  /* Сколько выигрывает сторона с ходом, если бьёт на поле to самым дешёвым способом (размены до конца). */
  function see(c, to) {
    let best = null;
    for (const m of c.moves({ verbose: true })) if (m.to === to && m.captured) {
      const v = V[m.piece] || 100; if (!best || v < best.v) best = { m, v };
    }
    if (!best) return 0;
    c.move(best.m); const g = V[best.m.captured] - see(c, to); c.undo();
    return Math.max(0, g);
  }
  /* Что сторона с ходом может выгодно забрать прямо сейчас. */
  function loot(fen) {
    const c = new Chess(fen), seen = {}, out = [];
    for (const m of c.moves({ verbose: true })) {
      if (!m.captured) continue;
      c.move(m); const g = V[m.captured] - see(c, m.to); c.undo();
      const cap = m.isEnPassant && m.isEnPassant() ? m.to[0] + m.from[1] : m.to;
      if (g > 0 && (!seen[cap] || seen[cap].gain < g)) seen[cap] = { sq: cap, type: m.captured, gain: g, by: m.piece, from: m.from };
    }
    for (const k in seen) out.push(seen[k]);
    return out.sort((a, b) => b.gain - a.gain);
  }
  /* Прогоняет линию движка и считает, кто что отдал до спокойного места. */
  function run(fen, pv, max = 8) {
    const c = new Chess(fen), me = c.turn(), ev = [], snaps = []; let diff = 0;
    for (let i = 0; i < pv.length && i < max; i++) {
      let m; try { m = mv(c, pv[i]); } catch (e) { break; }
      const s = m.color === me ? 1 : -1;
      if (m.captured) diff += s * V[m.captured];
      if (m.promotion) diff += s * (V[m.promotion] - 1);
      ev.push({ i, m, mine: s === 1 });
      snaps.push(diff);
    }
    let cut = -1; // последнее место, после которого никто сразу не бьёт
    for (let i = 0; i < ev.length; i++) {
      const nx = ev[i + 1];
      if (nx ? !(nx.m.captured || nx.m.promotion) : quiet(c)) cut = i;
    }
    const took = [], gave = [], promo = [];
    ev.slice(0, cut + 1).forEach(e => {
      if (e.m.captured) (e.mine ? took : gave).push(e.m.captured);
      if (e.m.promotion) promo.push({ mine: e.mine, type: e.m.promotion });
    });
    return { me, ev: ev.slice(0, cut + 1), all: ev, diff: cut < 0 ? 0 : snaps[cut], took, gave, promo };
  }
  function quiet(c) { return c.isGameOver() || !c.moves({ verbose: true }).some(m => { if (!m.captured) return !!m.promotion; c.move(m); const g = V[m.captured] - see(c, m.to); c.undo(); return g > 0; }); }
  /* Сокращает равный размен: ладья+пешка против ладьи = пешка. */
  function cancel(lost, won) {
    const L = lost.slice().sort((a, b) => V[b] - V[a]), W = won.slice();
    for (let i = 0; i < L.length;) { const k = W.findIndex(x => V[x] === V[L[i]]); if (k > -1) { L.splice(i, 1); W.splice(k, 1); } else i++; }
    return { lost: L, won: W.sort((a, b) => V[b] - V[a]) };
  }
  /* Кого атакует фигура на поле sq: только то, что реально стоит внимания (король, дороже или без защиты). */
  function targets(c, sq) {
    const p = c.get(sq); if (!p) return [];
    const foe = other(p.color), out = [];
    for (const q of pieces(c)) if (q.color === foe && c.attackers(q.square, p.color).includes(sq)) {
      const guarded = c.attackers(q.square, foe).length > 0;
      if (q.type === 'k' || V[q.type] > V[p.type] || (!guarded && q.type !== 'p')) out.push({ sq: q.square, type: q.type, guarded });
    }
    return out.sort((a, b) => (b.type === 'k') - (a.type === 'k') || V[b.type] - V[a.type]);
  }
  function between(a, b) {
    const x1 = FILES.indexOf(a[0]), y1 = +a[1], x2 = FILES.indexOf(b[0]), y2 = +b[1], dx = Math.sign(x2 - x1), dy = Math.sign(y2 - y1);
    if (!(x1 === x2 || y1 === y2 || Math.abs(x1 - x2) === Math.abs(y1 - y2))) return [];
    const out = []; let x = x1 + dx, y = y1 + dy; while (x !== x2 || y !== y2) { out.push(FILES[x] + y); x += dx; y += dy; } return out;
  }

  /* Ход словами-данными */
  const desc = m => ({ piece: m.piece, from: m.from, to: m.to, captured: m.captured || null, promotion: m.promotion || null, castle: /^O-O/.test(m.san) ? (m.san.startsWith('O-O-O') ? 'long' : 'short') : null, check: /\+/.test(m.san), mate: /#/.test(m.san), san: m.san, color: m.color, ep: !!(m.isEnPassant && m.isEnPassant()) });

  /* Вилка ходом pv[0]: фигура напала на двоих и потом одного из них забрала. */
  function forkIn(fen, r) {
    const f = r.ev[0]; if (!f) return null;
    const c = new Chess(fen); c.move(f.m); const t = targets(c, f.m.to);
    if (t.length < 2) return null;
    const g = r.ev.find((e, i) => i > 0 && e.mine && e.m.captured && e.m.from === f.m.to);
    if (!g || !t.some(x => x.sq === g.m.to)) return null;
    return { by: f.m.promotion || f.m.piece, sq: f.m.to, targets: t.slice(0, 2), won: g.m.captured };
  }

  /* Чем полезен ход: только проверяемое. */
  function merits(fen, u) {
    const c = new Chess(fen), side = c.turn(), out = [], m = mv(c, u), n = +fen.split(' ')[5];
    if (/^O-O/.test(m.san)) out.push({ k: 'castle' });
    if (/\+/.test(m.san)) out.push({ k: 'check' });
    const home = side === 'w' ? '1' : '8';
    if ('nb'.includes(m.piece) && m.from[1] === home && n <= 15) out.push({ k: 'develop', type: m.piece });
    if (m.piece === 'p' && /^[de][45]$/.test(m.to) && n <= 12) out.push({ k: 'centre' });
    const ps = pieces(c), file = sq => sq[0], fwd = side === 'w' ? 1 : -1;
    if (m.piece === 'p' && !m.captured && !m.promotion) {
      const clear = !ps.some(q => q.type === 'p' && q.color !== side && Math.abs(FILES.indexOf(q.square[0]) - FILES.indexOf(m.to[0])) <= 1 && (+q.square[1] - +m.to[1]) * fwd > 0);
      const own = ps.some(q => q.type === 'p' && q.color === side && file(q.square) === file(m.to) && (+q.square[1] - +m.to[1]) * fwd > 0);
      if (clear && !own && (side === 'w' ? +m.to[1] >= 4 : +m.to[1] <= 5)) out.push({ k: 'passed' });
    }
    if (m.piece === 'r' && !m.captured && file(m.from) !== file(m.to)) {
      const mineP = ps.some(q => q.type === 'p' && q.color === side && file(q.square) === file(m.to)), hisP = ps.some(q => q.type === 'p' && q.color !== side && file(q.square) === file(m.to));
      if (!mineP) out.push({ k: 'open', full: !hisP });
    }
    const mid = sq => Math.max(Math.abs(FILES.indexOf(sq[0]) - 3.5), Math.abs(+sq[1] - 4.5));
    if (m.piece === 'k' && !/^O-O/.test(m.san) && !ps.some(q => q.type === 'q') && mid(m.to) < mid(m.from) && ps.filter(q => 'nbr'.includes(q.type)).length <= 4) out.push({ k: 'kingup' });
    const t = targets(c, m.to).filter(x => x.type !== 'k');
    if (t[0]) { // нападение стоящее, только если саму фигуру нельзя выгодно забрать
      const l = loot(c.fen()).find(x => x.sq === m.to);
      if (!l) { const at = { k: 'attack', type: t[0].type, sq: t[0].sq }, d = out.findIndex(x => x.k === 'develop'); if (d >= 0 && V[at.type] >= 3) out.splice(d, 0, at); else out.push(at); }
    }
    const was = canFlip(new Chess(fen)) ? loot(flip(fen)) : [];
    const now = loot(c.fen());
    /* Взяли фигуру, и взяли с выгодой: это главная причина, остальное потом */
    if (m.captured && !m.promotion) { const back = c.attackers(m.to, c.turn()).length; if (!back || V[m.captured] - V[m.piece] >= 2) out.unshift({ k: 'take', type: m.captured, free: !back, sq: m.to }); }
    const saved = was.find(x => x.gain >= 1 && x.type !== 'p' && !now.some(y => y.sq === (x.sq === m.from ? m.to : x.sq)));
    if (m.captured && V[m.captured] === V[m.piece] && V[m.piece] >= 3) out.push({ k: 'trade', type: m.captured });
    if (saved && !(out[0] && out[0].k === 'take')) out.unshift({ k: 'save', type: saved.type, sq: saved.sq, moved: saved.sq === m.from });
    if (m.promotion) out.unshift({ k: 'promo', type: m.promotion });
    out.forEach(x => { x.i = n; });
    return out;
  }

  /* Почему ход плох. b = анализ до хода (лучшая линия), a = анализ после хода (линия соперника). */
  function explain(fen, played, b, a) {
    const c0 = new Chess(fen), me = c0.turn(), best = b.lines[0];
    const c = new Chess(fen), m = mv(c, played), after = c.fen();
    const bm = best ? (() => { const x = new Chess(fen); return desc(mv(x, best.pv[0])); })() : null;
    const d = { kind: 'drift', me: desc(m), best: bm, bestPv: best ? best.pv : [], replyPv: [], reply: null };
    if (best) d.merits = merits(fen, best.pv[0]);
    if (c.isStalemate()) return { ...d, kind: 'stalemate' };
    if (c.isDraw()) return { ...d, kind: 'draw' };
    const op = a && a.lines[0]; if (!op) return d;
    d.replyPv = op.pv; { const x = new Chess(after); d.reply = desc(mv(x, op.pv[0])); }
    if (op.mate > 0) return { ...d, kind: op.mate === 1 ? 'allow_mate1' : 'allow_mate', n: op.mate };
    if (best && best.mate > 0) return { ...d, kind: best.mate === 1 ? 'missed_mate1' : 'missed_mate', n: best.mate };

    const r = run(after, op.pv), mineNow = m.captured ? [m.captured] : [];
    const start = (m.captured ? V[m.captured] : 0) + (m.promotion ? V[m.promotion] - 1 : 0);
    const net = start - r.diff; // мой итог по материалу
    const rb = best ? run(fen, best.pv) : null;
    const bal = cancel(r.took, r.gave.concat(mineNow));
    d.loss = bal; d.net = net;
    const myPromo = rb && rb.promo.some(p => p.mine), hisPromo = r.promo.some(p => p.mine);
    if (hisPromo && net <= -5 && !(rb && rb.diff <= net + 2)) return { ...d, kind: 'promo' };
    if (myPromo && rb.diff >= 5 && net < rb.diff - 2) return { ...d, kind: 'missed_promo' };
    if (hisPromo || myPromo || r.promo.length) return { ...d, kind: 'race' };
    if (net <= -1 && bal.lost.length && !(rb && rb.diff <= net)) {
      const hit = r.ev.find(e => e.mine && e.m.captured && V[e.m.captured] >= Math.min(3, V[bal.lost[0]])) || r.ev.find(e => e.mine && e.m.captured);
      d.lossSq = hit.m.to; const first = r.ev[0].m;
      if (first.captured && first === hit.m) {
        const t = first.isEnPassant && first.isEnPassant() ? first.to[0] + first.from[1] : first.to;
        d.target = { type: first.captured, sq: t }; d.att = { type: first.piece, sq: first.from };
        const guard = sq => c.attackers(sq, me).length;
        d.guarded = guard(t) > 0;
        if (t === m.to) return { ...d, kind: 'moved_into' };
        const was = c0.get(t);
        if (was && was.color === me && canFlip(c0) && loot(flip(fen)).some(x => x.sq === t)) return { ...d, kind: 'ignored_threat' };
        const g0 = c0.attackers(t, me).includes(m.from), g1 = c.attackers(t, me).includes(m.to);
        if (was && g0 && !g1) return { ...d, kind: 'undefended' };
        if (was && between(first.from, t).includes(m.from)) return { ...d, kind: 'opened_line' };
        return { ...d, kind: 'hanging' };
      }
      const f = forkIn(after, r); if (f) return { ...d, kind: 'fork', fork: f };
      if (/\+/.test(first.san)) return { ...d, kind: 'check_then', target: { type: hit.m.captured, sq: hit.m.to } };
      return { ...d, kind: 'lose_soon', target: { type: hit.m.captured, sq: hit.m.to } };
    }
    if (rb && rb.diff - net >= 1 && rb.diff >= 1) {
      const bb = cancel(rb.took, rb.gave); d.win = bb; d.winNet = rb.diff;
      if (bb.lost.length) {
        const first = rb.ev[0].m; if (m.captured && net >= 1) return { ...d, kind: 'missed_more' }; // своё взял, но рядом лежало больше
        if (first.captured) {
          const t = first.isEnPassant && first.isEnPassant() ? first.to[0] + first.from[1] : first.to;
          d.target = { type: first.captured, sq: t }; d.guarded = c0.attackers(t, other(me)).length > 0;
          const l = loot(fen).find(x => x.sq === t);
          if (l && l.gain >= rb.diff - 1 && V[first.captured] >= rb.diff - 1) return { ...d, kind: 'missed_free' };
        }
        const f = forkIn(fen, rb); if (f) return { ...d, kind: 'missed_fork', fork: f };
        return { ...d, kind: 'missed_combo' };
      }
    }
    const rights = x => { const p = x.fen().split(' ')[2]; return me === 'w' ? /[KQ]/.test(p) : /[kq]/.test(p); };
    if (!d.me.castle && rights(c0) && !rights(c)) return { ...d, kind: 'lost_castle' };
    return net <= -1 ? { ...d, kind: 'lesser' } : d;
  }

  const FAMILY = { allow_mate1: 'mate', allow_mate: 'mate', missed_mate1: 'mate', missed_mate: 'mate', moved_into: 'hang', ignored_threat: 'hang', undefended: 'hang', opened_line: 'hang', hanging: 'hang', fork: 'tactic', check_then: 'tactic', lose_soon: 'tactic', promo: 'tactic', missed_free: 'miss', missed_fork: 'miss', missed_combo: 'miss', missed_more: 'miss', missed_promo: 'miss', stalemate: 'draw', draw: 'draw', lost_castle: 'plan', drift: 'plan', race: 'plan', lesser: 'plan' };

  Object.assign(D, { V, other, uci, mv, winp, pieces, flip, canFlip, see, loot, run, cancel, targets, between, desc, merits, explain, FAMILY });
})(globalThis.D = globalThis.D || {});
