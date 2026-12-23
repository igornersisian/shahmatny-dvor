/* Разбор партии: оценка каждого хода, выбор главных моментов, похвала. */
(function (D) {
  'use strict';
  const { winp, explain, uci, mv, V } = D;
  const CLASSES = [['fine', 2], ['good', 5], ['inaccuracy', 10], ['mistake', 20], ['blunder', 101]];
  /* Когда партия уже решена, шансы почти не меняются. Чтобы отданный ферзь не звался лучшим ходом, смотрим ещё и на саму оценку. */
  const val = l => l.mate != null ? (l.mate > 0 ? 1 : -1) * (Math.abs(l.mate) <= 2 ? 1800 : 1200) : Math.max(-1200, Math.min(1200, l.cp));
  /* Ощутимая цена хода: у того, кто уже без коня, шансы от отданного ферзя почти не падают, а ошибка всё равно грубая */
  const felt = (loss, b, a) => { if (!b || !a) return loss; const x = val(b), y = -val(a), d = x - y; return x > -900 && y < 900 && d >= 300 ? Math.max(loss, d >= 500 ? 22 : 12) : loss; };
  /* Цена хода для точности. В выигранной позиции шансы почти не меняются, поэтому берём и пешки: чем ближе к равенству, тем дороже каждая */
  const price = (loss, b, a) => { if (!b || !a) return loss; const w = l => l.mate != null ? Math.sign(l.mate || -1) * 2000 : Math.max(-2000, Math.min(2000, l.cp)), x = w(b), y = -w(a), m = Math.min(Math.abs(x), Math.abs(y)); return Math.max(felt(loss, b, a), Math.max(0, x - y) / (11 + m / 35)); };
  /* Партия уже решена, оценки за краем шкалы: отпустил мат, затянул его или заметно убавил перевес, значит ход не отличный */
  const slack = (b, a) => b.mate > 0 ? !(a.mate < 0) || -a.mate > b.mate + 1 : b.cp > 600 && a.mate == null && b.cp + a.cp > 40 + b.cp * .06 || a.mate > 0 && b.mate < 0 && a.mate < -b.mate - 2;
  /* «Лучший» только первый ход движка или мат той же длины. Близкий к нему «Отличный»: теряет меньше двух процентов шансов и меньше полпешки */
  const cls = (loss, same, b, a, end) => {
    if (same || (b && a && !end && b.mate > 0 && a.mate < 0 && -a.mate <= b.mate - 1)) return 'best'; if (!end) loss = felt(loss, b, a); const k = CLASSES.find(x => loss < x[1])[0]; if (!b || !a || end || !['fine', 'good'].includes(k)) return k;
    const drop = val(b) + val(a); return drop >= 300 ? 'inaccuracy' : drop >= 50 || slack(b, a) ? 'good' : k;
  };
  const accOf = loss => Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * loss) - 3.1669));

  /* fens[i] — позиция перед i-м ходом, fens[n] — финал. an[i] — анализ (или null для финала). */
  function terminal(fen) { const c = new Chess(fen); return c.isCheckmate() ? 'mate' : c.isGameOver() ? 'draw' : null; }

  /* book[i]: ход по дебюту, в счёт ошибок и точности не идёт */
  function grade(game, an, book = []) {
    const out = [];
    for (let i = 0; i < game.moves.length; i++) {
      const b = an[i], a = an[i + 1], end = terminal(game.fens[i + 1]);
      const wb = winp(b.lines[0]), wa = end === 'mate' ? 100 : end === 'draw' ? 50 : 100 - winp(a.lines[0]);
      const u = game.moves[i], same = b.lines[0] && b.lines[0].pv[0] === u, loss = same || book[i] ? 0 : Math.max(0, wb - wa);
      out.push({ i, u, color: game.fens[i].split(' ')[1], loss, wb, wa, cls: end === 'mate' ? 'best' : book[i] ? 'book' : cls(loss, same, b.lines[0], a && a.lines[0], end), same, book: !!book[i], cost: same || book[i] ? 0 : end ? loss : price(loss, b.lines[0], a && a.lines[0]), felt: same || book[i] ? 0 : end ? loss : felt(loss, b.lines[0], a && a.lines[0]) });
    }
    return out;
  }
  /* Оценка для графика, всегда со стороны белых, 0..100 */
  function curve(game, an) {
    return game.fens.map((f, i) => { const t = terminal(f), w = f.split(' ')[1] === 'w'; if (t === 'mate') return w ? 0 : 100; if (t === 'draw') return 50; const p = winp(an[i].lines[0]); return w ? p : 100 - p; });
  }
  const accuracy = (g, color) => { const x = g.filter(m => m.color === color && !m.book); return x.length ? Math.round(x.reduce((s, m) => s + accOf(m.cost), 0) / x.length) : g.some(m => m.color === color) ? 100 : null; };

  /* Похвала: ход совпал с лучшим, остальные заметно хуже, и это не простой обратный размен. */
  function praise(game, an, m) {
    const b = an[m.i], c = new Chess(game.fens[m.i]), x = mv(c, m.u), d = { me: D.desc(x) };
    if (c.isCheckmate()) return { ...d, kind: 'mate', score: 1000 };
    if (!m.same || b.lines.length < 2) return null;
    const gap = winp(b.lines[0]) - winp(b.lines[1]);
    const prev = m.i ? D.desc(mv(new Chess(game.fens[m.i - 1]), game.moves[m.i - 1])) : null;
    if (gap < 12 || new Chess(game.fens[m.i]).moves().length < 4) return null;
    if (prev && prev.captured && x.to === prev.to) return null;
    const r = D.run(game.fens[m.i], b.lines[0].pv), f = null;
    const was = prev && r.diff > 0 && x.captured ? 'win' : 'only';
    return { ...d, kind: was, gap, target: x.captured ? { type: x.captured, sq: x.to } : null, net: r.diff, score: gap };
  }

  /* Главные моменты стороны color. engine нужен, чтобы перепроверить их глубже. */
  async function moments(game, an, g, color, engine, prio, max = 5, tick) {
    const mine = g.filter(m => m.color === color);
    let cand = mine.filter(m => !m.book).filter(m => m.felt >= 8 || (m.loss > .5 && an[m.i].lines[0].mate > 0 && an[m.i].lines[0].mate <= 2));
    cand.sort((a, b) => (b.felt + (an[b.i].lines[0].mate === 1 ? 15 : 0)) - (a.felt + (an[a.i].lines[0].mate === 1 ? 15 : 0)));
    const out = [], fixed = {}; // fixed: ходы, которые при глубокой проверке оказались не так плохи
    for (const m of cand.slice(0, 7)) {
      if (out.length === max) break;
      const fen = game.fens[m.i], next = game.fens[m.i + 1], end = terminal(next);
      const b = await engine.analyse(fen, { nodes: 600000, multipv: 3, prio });
      const a = end ? null : await engine.analyse(next, { nodes: 450000, multipv: 1, prio });
      if (b.dropped || (a && a.dropped)) return null;
      const wa = end === 'mate' ? 100 : end === 'draw' ? 50 : 100 - winp(a.lines[0]), loss = end ? winp(b.lines[0]) - wa : felt(winp(b.lines[0]) - wa, b.lines[0], a.lines[0]);
      if (tick) tick();
      const same = b.lines[0].pv[0] === m.u, redo = () => { fixed[m.i] = { b, a }; };
      Object.assign(m, { loss: same ? 0 : Math.max(0, winp(b.lines[0]) - wa), felt: same ? 0 : Math.max(0, loss), cost: same ? 0 : end ? Math.max(0, loss) : price(Math.max(0, winp(b.lines[0]) - wa), b.lines[0], a.lines[0]) }); // точность считаем уже по глубокой проверке
      if (same) { redo(); continue; }
      if (loss < 7 && !(b.lines[0].mate > 0 && b.lines[0].mate <= 2)) { redo(); continue; }
      const x = explain(fen, m.u, b, a);
      out.push({ i: m.i, fen, u: m.u, loss, b, a, x });
    }
    out.sort((p, q) => p.i - q.i); out.fixed = fixed; return out;
  }
  function bestPraise(game, an, g, color) {
    let r = null; for (const m of g) if (m.color === color) { const p = praise(game, an, m); if (p && (!r || p.score > r.score)) r = { i: m.i, u: m.u, fen: game.fens[m.i], ...p }; } return r;
  }
  /* Попытка игрока найти ход лучше */
  async function tryMove(fen, u, b, engine) {
    if (b.lines[0].pv[0] === u) return { ok: true, best: true };
    const c = new Chess(fen); mv(c, u);
    const end = terminal(c.fen()); let a = null, wa;
    if (end) wa = end === 'mate' ? 100 : 50; else { a = await engine.analyse(c.fen(), { nodes: 300000, prio: 5 }); wa = 100 - winp(a.lines[0]); }
    const loss = end ? winp(b.lines[0]) - wa : felt(winp(b.lines[0]) - wa, b.lines[0], a.lines[0]);
    const lostMate = b.lines[0].mate > 0 && b.lines[0].mate <= 2 && end !== 'mate' && !(a && a.lines[0].mate < 0);
    if (loss <= 4 && !lostMate) return { ok: true, best: false };
    return { ok: false, close: loss < 9 && !lostMate, x: explain(fen, u, b, a), loss };
  }
  function fromMoves(ucis, start) {
    const c = start ? new Chess(start) : new Chess(), fens = [c.fen()], moves = [], sans = [];
    for (const u of ucis) { const m = mv(c, u); moves.push(uci(m)); sans.push(m.san); fens.push(c.fen()); }
    return { fens, moves, sans };
  }
  function fromPgn(text) {
    const c = new Chess(); c.loadPgn(text.replace(/\u00a0/g, ' ').trim());
    const h = c.history({ verbose: true }); if (!h.length) throw new Error('empty');
    const head = c.getHeaders ? c.getHeaders() : {};
    return { ...fromMoves(h.map(uci), head.FEN || null), head };
  }
  Object.assign(D, { val, felt, price, grade, curve, accuracy, moments, bestPraise, tryMove, fromMoves, fromPgn, terminal, cls });
})(globalThis.D);
