/* Подсказка в игре: сначала намёк, потом сам ход с причиной. Всё из линии движка. */
(function (D) {
  'use strict';
  const { V, mv, flip, canFlip, loot, run, desc, merits, P, COACHES, fix, plural } = D;
  async function hint(fen, engine) {
    const a = await engine.analyse(fen, { nodes: 250000, prio: 8 }), l = a.lines[0]; if (!l) return null;
    const c = new Chess(fen), best = desc(mv(new Chess(fen), l.pv[0])), h = { key: 'calm', best, u: l.pv[0], pv: l.pv, t: null, n: null, squares: [] };
    const mer = merits(fen, l.pv[0]); h.mer = mer;
    if (l.mate > 0 && l.mate <= 5) { h.n = l.mate; h.key = l.mate === 1 ? 'mate1' : best.check ? 'mate' : 'mateq'; return h; }
    if (c.isCheck()) { h.key = 'escape'; h.t = { type: best.piece, sq: best.from }; h.squares = [best.from]; return h; }
    const r = run(fen, l.pv), won = D.cancel(r.took, r.gave);
    if (r.diff >= 1 && won.lost.length && !r.promo.length) { h.win = won; h.far = run(fen, l.pv.slice(0, 5)).diff < 1; h.key = best.captured ? 'win' : best.check ? 'check' : 'combo'; return h; }
    if (mer[0] && mer[0].k === 'save') { h.key = 'danger'; h.t = { type: mer[0].type, sq: mer[0].sq }; h.squares = [mer[0].sq]; return h; }
    const danger = canFlip(c) ? loot(flip(fen)).find(x => x.gain >= 1) : null;
    if (danger && danger.type === 'p') { const x = new Chess(fen); mv(x, l.pv[0]); if (!loot(x.fen()).some(y => y.sq === danger.sq)) { h.key = 'danger'; h.t = danger; h.squares = [danger.sq]; return h; } }
    if (best.castle) h.key = 'castle';
    else if (mer.some(m => m.k === 'develop')) { h.key = 'develop'; h.t = { type: best.piece, sq: best.from }; h.squares = [best.from]; }
    else { h.t = { type: best.piece, sq: best.from }; h.squares = [best.from]; }
    return h;
  }
  const W = h => ({ t: h.t && P[h.t.type], sq: h.t && h.t.sq, n: h.n && h.n + ' ' + plural(h.n, 'ход', 'хода', 'ходов'), best: D.say(h.best), king: h.best.piece === 'k', took: !!h.best.captured });
  const hintText = (coach, h) => fix(COACHES[coach].v.hint[h.key](W(h)));
  function hintShow(coach, h) {
    const w = W(h);
    w.why = h.n === 1 ? '' : h.n ? `Это мат за ${w.n}.` : h.win ? `${h.far ? 'Через несколько ходов выходит' : 'В итоге'} плюс ${D.trade(h.win, 'n')}.` : h.key === 'escape' && !(h.mer && h.mer.length) ? '' : D.cap(D.merText(coach, { merits: h.mer }));
    return fix(COACHES[coach].v.hint.show(w)).trim();
  }
  Object.assign(D, { hint, hintText, hintShow });
})(globalThis.D);
