/* Итог партии сразу после конца: примерный счёт ходов и фраза коуча о том, как партия шла.
   Счёт грубый: берём то, что движок успел посчитать за игру, остальное досчитываем быстро. Полный разбор может его поправить. */
(function (D) {
  'use strict';
  const { winp } = D, ORDER = ['brill', 'great', 'best', 'fine', 'good', 'book', 'inaccuracy', 'miss', 'mistake', 'blunder'], HARD = new Set(['miss', 'mistake', 'blunder']);
  /* Остались короли, пешки и пара фигур: окончание */
  const few = f => [...f.split(' ')[0]].reduce((s, x) => s + ({ n: 3, b: 3, r: 5, q: 9 }[x.toLowerCase()] || 0), 0) <= 20;
  const settled = p => Promise.race([Promise.resolve(p), new Promise(r => setTimeout(r, 0, null))]).then(a => a && !a.dropped && a.lines.length ? a : null);

  /* g: партия (fens, moves, sans, an, color). alive: экран ещё нужен. cls: оценки, которые коуч уже дал по ходу игры */
  D.sketch = async (g, engine, alive) => {
    const n = g.moves.length, end = g.fens.map(D.terminal), an = await Promise.all(g.fens.map((f, i) => end[i] ? null : settled(g.an[i]))), miss = an.map((a, i) => !a && !end[i] ? i : -1).filter(i => i >= 0), nodes = miss.length > 20 ? 20000 : 40000;
    await Promise.all(miss.map(i => engine.analyse(g.fens[i], { nodes, multipv: 2, prio: 7 }).then(a => { an[i] = a; }))); if (!alive() || an.some((a, i) => !end[i] && !(a && a.lines.length))) return null;
    const op = D.openingOf(g.fens), gr = D.grade(g, an, op.known), count = {}, met = new Set(), mine = [];
    for (const m of gr) {
      const i = m.i; if (m.color !== g.color) continue; const prev = gr[i - 1];
      const j = D.judge(g.fens[i], m.u, an[i], an[i + 1], { light: true, book: op.known[i], prevLoss: prev ? prev.felt : 0, prevTo: i ? g.moves[i - 1].slice(2, 4) : null, prevTook: i && /x/.test(g.sans[i - 1]) });
      let k = (g.cls && g.cls[i]) || j.cls; if (k === 'great') { const p = g.fens[i].split(' ').slice(0, 2).join(' ') + m.u; if (met.has(p)) k = 'best'; met.add(p); }
      count[k] = (count[k] || 0) + 1; mine.push({ i, loss: m.felt, cls: k }); await new Promise(r => setTimeout(r, 0)); if (!alive()) return null;
    }
    const p = D.curve(g, an).map(x => g.color === 'w' ? x : 100 - x); return { n, p, an, book: op.known, mine, count, last: op.last, low: g.fens.findIndex(few) };
  };
  D.gistRows = c => ORDER.filter(k => c[k]).map(k => [k, c[k]]);

  /* ---------- Как шла партия ---------- */
  const PH = ['в дебюте', 'в середине партии', 'в окончании'], mv = i => Math.ceil(i / 2) || 1; // i: сколько полуходов сделано
  /* Из кривой шансов достаём сюжет: каким было начало, где всё повернулось и чьим ходом */
  D.plot = (s, res, how) => {
    const { n, p } = s; if (n < 12) return { k: 'short', at: mv(n), res }; const o = Math.min(n, Math.max(14, Math.min(24, s.last + 1))), low = s.low < 0 ? 1e9 : s.low, phase = i => i <= o ? 0 : i >= low ? 2 : 1;
    const start = p[o] >= 60 ? 'good' : p[o] >= 38 ? 'even' : 'bad', after = f => { let i = n; while (i > 0 && f(p[i - 1])) i--; return i; }, /* Перевес или беда считаются, только если продержались хотя бы три полухода: разменный всплеск не в счёт */
      held = (f, a, b) => { let v = f === Math.max ? 0 : 100; for (let i = a; i + 2 <= b; i++) v = f(v, f === Math.max ? Math.min(p[i], p[i + 1], p[i + 2]) : Math.max(p[i], p[i + 1], p[i + 2])); return v; }, top = held(Math.max, 4, n), bot = held(Math.min, 4, n), x = { start, res, how };
    if (res === 'loss') {
      if (how === 'flagme' && p[n] >= 45) return { ...x, k: p[n] >= 65 ? 'flagup' : 'flageven' }; if (how === 'resign' && p[n] >= 38) return { ...x, k: p[n] >= 65 ? 'gaveup' : 'early' };
      const i = after(v => v < 40) || 1, up = held(Math.max, 4, i); let j = i; if (up >= 65) while (j > 0 && p[j] < 65) j--; else j = 0; const big = s.mine.filter(m => m.i < i && m.i >= Math.max(j - 1, i - 12)).sort((a, b) => b.loss - a.loss)[0], at = big && big.loss >= 15 ? mv(big.i + 1) : 0, ph = phase(at ? big.i + 1 : i);
      return { ...x, ph: PH[ph], at, k: up >= 88 ? 'threw' : up >= 65 ? 'lead' : ph === 0 ? 'opening' : start === 'bad' && held(Math.max, o, n) < 50 ? 'heavy' : at && p[big.i] >= 40 && p[big.i + 1] <= 32 ? 'one' : 'slow' };
    }
    if (res === 'win') {
      if (how === 'flaghim' && p[n] < 45) return { ...x, k: 'clock' }; const i = after(v => v > 60) || 1, ph = PH[phase(i)], slip = s.mine.filter(m => m.loss >= 12 && p[m.i] >= 68 && held(Math.max, 4, m.i) >= 68 && Math.max(...p.slice(m.i + 1, m.i + 4)) <= 60).sort((a, b) => b.loss - a.loss)[0];
      if (bot < 25) return { ...x, ph, k: 'back' }; if (!s.mine.some(m => HARD.has(m.cls))) return { ...x, ph, k: 'clean' }; if (slip) return { ...x, at: mv(slip.i + 1), k: 'slip' }; return { ...x, ph, k: phase(i) ? 'win' : 'winop' };
    }
    if (top >= 80) { let j = n; while (j > 0 && p[j - 1] < 65) j--; return { ...x, ph: PH[phase(j)], k: how === 'pat' ? 'pat' : 'gone' }; }
    return { ...x, k: bot <= 25 ? 'saved' : 'level' };
  };
  const START = { zahar: { good: ['Хорошее начало', 'Начал хорошо'], even: ['Начало ровное', 'Начал ровно'], bad: ['Начало вышло тяжёлым', 'Из дебюта вышел похуже'] }, baron: { good: ['Хорошее начало', 'Начали вы неплохо'], even: ['Начало ровное', 'Начали ровно'], bad: ['Начало вышло тяжёлым', 'Из дебюта вы вышли похуже'] } };
  /* what: что случилось, go: приглашение в разбор. s: слова о начале, x: сюжет */
  const Z = {
    short: x => [`Партия короткая, всё решилось на ${x.at}-м ходу.`], flagup: () => ['Позиция была лучше, подвели часы.'], flageven: () => ['На доске держался, не хватило времени.'], early: () => ['Сдался рановато, шансы ещё были.'], gaveup: () => ['Сдался, хотя стоял лучше.'],
    threw: (x, s) => [`Партия была почти выиграна, но ${x.ph} ты отдал перевес.`, `${s}, перевес был большой, а ${x.ph} он ушёл.`], lead: (x, s) => x.start === 'good' ? [`${s}, но ${x.ph} ты отдал преимущество.`] : [`${s}, потом у тебя стало лучше, но ${x.ph} преимущество ушло.`],
    opening: x => [x.at ? `Партия сломалась ещё в дебюте, на ${x.at}-м ходу.` : 'Партия пошла тяжело с самого дебюта, выправить не вышло.'], one: (x, s) => [`${s}, ${x.start === 'good' ? 'но' : 'а'} ${x.ph} всё решил один ход, ${x.at}-й.`], slow: (x, s) => [`${s}, ${x.start === 'good' ? 'но' : 'а'} ${x.ph} перевес понемногу перешёл к сопернику.`],
    heavy: (x, s) => [`${s}, и выправить партию уже не вышло.`], clock: () => ['На доске было хуже, выручили часы соперника.'], back: x => [`Стоял плохо, но ${x.ph} соперник ошибся, и ты этим воспользовался.`], clean: x => [`Чистая партия. Перевес взял ${x.ph} и больше не отпустил.`], slip: x => [`Победа, хотя на ${x.at}-м ходу ты её чуть не упустил.`], winop: () => ['Перевес взял ещё в дебюте и довёл до победы.'], win: (x, s) => [`${s}, ${x.start === 'good' ? 'и' : x.start === 'bad' ? 'но' : 'а'} ${x.ph} перевес стал твоим.`],
    pat: () => ['Выигрыш был в руках, но случился пат.'], gone: x => [`Выигрыш был близко, но ${x.ph} он ушёл.`], saved: () => ['Стоял плохо, а ничью спас.'], level: () => ['Ровная партия, никто далеко не ушёл вперёд.']
  };
  const B = {
    short: x => [`Партия короткая, всё решилось на ${x.at}-м ходу.`], flagup: () => ['Позиция у вас была лучше, подвели часы.'], flageven: () => ['На доске вы держались, не хватило времени.'], early: () => ['Сдались вы рано, шансы ещё были.'], gaveup: () => ['Вы сдались, хотя стояли лучше.'],
    threw: (x, s) => [`Партия была почти выиграна, но ${x.ph} вы отдали перевес.`, `${s}, перевес был большой, а ${x.ph} он ушёл.`], lead: (x, s) => x.start === 'good' ? [`${s}, но ${x.ph} вы отдали преимущество.`] : [`${s}, потом у вас стало лучше, но ${x.ph} преимущество ушло.`],
    opening: x => [x.at ? `Партия сломалась ещё в дебюте, на ${x.at}-м ходу.` : 'Партия пошла тяжело с самого дебюта, выправить не вышло.'], one: (x, s) => [`${s}, ${x.start === 'good' ? 'но' : 'а'} ${x.ph} всё решил один ход, ${x.at}-й.`], slow: (x, s) => [`${s}, ${x.start === 'good' ? 'но' : 'а'} ${x.ph} перевес понемногу перешёл к сопернику.`],
    heavy: (x, s) => [`${s}, и выправить партию уже не вышло.`], clock: () => ['На доске было хуже, выручили часы соперника.'], back: x => [`Стояли вы плохо, но ${x.ph} соперник ошибся, и вы этим воспользовались.`], clean: x => [`Чистая партия. Перевес взяли ${x.ph} и больше не отпустили.`], slip: x => [`Победа, хотя на ${x.at}-м ходу вы её чуть не упустили.`], winop: () => ['Перевес взяли ещё в дебюте и довели до победы.'], win: (x, s) => [`${s}, ${x.start === 'good' ? 'и' : x.start === 'bad' ? 'но' : 'а'} ${x.ph} перевес стал вашим.`],
    pat: () => ['Выигрыш был в руках, но случился пат.'], gone: x => [`Выигрыш был близко, но ${x.ph} он ушёл.`], saved: () => ['Стояли вы плохо, а ничью спасли.'], level: () => ['Ровная партия, никто далеко не ушёл вперёд.']
  };
  const CALM = new Set(['clean', 'win', 'winop', 'level', 'saved']);
  D.gistSay = (co, x) => {
    const z = co === 'zahar', w = (z ? Z : B)[x.k](x, x.start ? D.pick(co, 'gst' + x.start, START[co][x.start]) : ''), what = D.pick(co, 'g' + x.k + (x.start || ''), w);
    return [what, x.k === 'clean' ? 'Посмотрим лучшие ходы?' : x.k === 'slip' || x.k === 'back' ? (z ? 'Давай посмотрим, где было опасно.' : 'Давайте посмотрим, где было опасно.') : CALM.has(x.k) || x.k === 'short' && x.res !== 'loss' ? (z ? 'Давай глянем, что можно было ещё лучше.' : 'Давайте посмотрим, что можно было ещё лучше.') : (z ? 'Давай разберём, что случилось.' : 'Давайте разберём, что случилось.')];
  };
})(globalThis.D);
