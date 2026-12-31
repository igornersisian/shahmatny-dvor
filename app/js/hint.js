/* Подсказка в игре: сначала намёк, потом сам ход и его смысл. Ход берём из лучших по движку; если у лучшего нет понятной причины, а рядом почти равный с причиной, советуем его. */
(function (D) {
  'use strict';
  const { mv, run, desc, P, COACHES, fix, plural, winp, val } = D, head = n => (n || '').replace(/^(Принятый|Отказанный) /, '').split(',')[0].toLowerCase();
  /* o: { prev: последний ход, took: было ли это взятие, opening: название дебюта } */
  async function hint(fen, engine, o = {}) {
    const a = await engine.analyse(fen, { nodes: 380000, multipv: 5, prio: 8 }), L = a.lines; if (!L[0]) return null; let l = L[0];
    const c = new Chess(fen), ctx = { prevTook: o.took ? o.prev.slice(2, 4) : null }, set = (l, h = {}) => { const best = desc(mv(new Chess(fen), l.pv[0])), R = D.reasons(fen, l.pv[0], l.pv, ctx); return { key: 'plan', best, u: l.pv[0], pv: l.pv, t: null, n: null, squares: [best.from], R, mer: D.pair(R), ...h }; };
    let h = set(l);
    if (l.mate > 0 && l.mate <= 5) return { ...h, n: l.mate, squares: [], key: l.mate === 1 ? 'mate1' : h.best.check ? 'mate' : 'mateq' };
    const near = (x, d, cp) => x.mate == null && l.mate == null && winp(l) - winp(x) <= d && val(l) - val(x) <= cp;
    if (c.isCheck()) { const alt = L.filter(x => near(x, 3, 40)).map(x => set(x)).find(x => x.R[0] && x.R[0].w >= D.WEAK); if (!(h.R[0] && h.R[0].w >= D.WEAK) && alt) h = alt; return { ...h, key: 'escape', t: { type: h.best.piece, sq: h.best.from } }; }
    const r = run(fen, l.pv), won = D.cancel(r.took, r.gave), book = D.bookMoves ? D.bookMoves(fen) : [];
    if (r.diff >= 1 && won.lost.length && !r.promo.length && !(book.some(b => b.u === l.pv[0]))) return { ...h, win: won, squares: [], far: run(fen, l.pv.slice(0, 5)).diff < 1, key: h.best.captured ? 'win' : h.best.check ? 'check' : 'combo' };
    /* в дебюте держимся дебюта игрока, если продолжение здоровое */
    if (book.length) {
      const me = D.openFlex(o.opening) ? '' : head(o.opening), same = b => !b.name || !me || head(b.name) === me || head(b.name).includes(me) || me.includes(head(b.name)), ok = L.filter(x => near(x, 5, 55) && book.some(b => b.u === x.pv[0])), fit = ok.filter(x => same(book.find(b => b.u === x.pv[0]))); let pick = fit[0] || null;
      if (!pick) { const b = book.filter(same)[0]; if (b) { const x = new Chess(fen); mv(x, b.u); const y = await engine.analyse(x.fen(), { nodes: 160000, prio: 8 }), z = y.lines[0]; if (z && z.mate == null) { const t = { cp: -z.cp, mate: null, pv: [b.u, ...z.pv] }; if (near(t, 5, 55)) pick = t; } } }
      if (!pick) pick = ok[0]; if (pick) { const x = new Chess(fen); mv(x, pick.pv[0]); const g = set(pick); if (g.R[0] && g.R[0].w >= D.WEAK) { h = g; h.book = (D.bookAt(x.fen()) || {}).name || o.opening || ''; l = pick; } }
    }
    const strong = x => x.R[0] && x.R[0].w >= D.WEAK;
    if (!strong(h)) { const alt = L.slice(1).filter(x => near(x, 4, 45)).map(x => set(x)).find(strong); if (alt) h = alt; }
    const top = h.R[0] || {}; if (top.k === 'save') { h.key = 'danger'; h.t = { type: top.type, sq: top.sq }; h.squares = [top.sq]; } else if (h.best.castle) { h.key = 'castle'; h.squares = []; } else { h.t = { type: h.best.piece, sq: h.best.from }; if (top.k === 'develop') h.key = 'develop'; }
    return h;
  }
  const W = h => ({ t: h.t && P[h.t.type], sq: h.t && h.t.sq, n: h.n && h.n + ' ' + plural(h.n, 'ход', 'хода', 'ходов'), best: D.say(h.best), king: h.best.piece === 'k', took: !!h.best.captured });
  const hintText = (co, h) => fix((h.key === 'plan' && D.nudge(co, h.R[0], h.best.piece)) || COACHES[co].v.hint[h.key === 'plan' ? 'calm' : h.key](W(h)));
  /* Выигрыш: сначала почему, потом что получится. Если просто взяли бесплатную фигуру, итог уже сказан */
  function gain(co, h) {
    const r = h.R[0] && h.R[0].w >= D.WEAK ? h.R[0] : null, what = D.trade(h.win, 'n'), why = r ? D.cap(D.whyText(co, [r])) : ''; if (r && r.k === 'take' && r.free && what === P[r.type].n) return why;
    return `${why} ${h.far ? 'Через несколько ходов выходит' : 'В итоге'} плюс ${what}.`.trim();
  }
  function hintShow(co, h) {
    const w = W(h); h.said = h.said || {};
    w.why = h.said[co] = h.said[co] || (h.n === 1 ? 'Это мат.' : h.n ? `Это мат за ${w.n}.` : h.win ? gain(co, h) : D.cap(D.whyText(co, h.mer)));
    return fix(COACHES[co].v.hint.show(w)).trim();
  }
  Object.assign(D, { hint, hintText, hintShow });
})(globalThis.D);
