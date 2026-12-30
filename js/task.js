/* Работа над ошибками: берём только то, что человек может найти и понять. Мат в 1-3 хода, невзятая или отданная фигура, вилка, короткая тактика с одним верным решением.
   Тихие ходы движка сюда не попадают: первый ход решения всегда шах, взятие, превращение или вилка. */
(function (D) {
  'use strict';
  const { V, mv, uci, val, run, cancel, targets } = D, S = () => D.S(), N3 = n => n === 1 ? 'один ход' : `${n} хода`;
  const after = (fen, u) => { const c = new Chess(fen); mv(c, u); return c.fen(); };
  const slim = a => ({ lines: a.lines.slice(0, 2).map(l => ({ cp: l.cp, mate: l.mate, pv: l.pv.slice(0, 8) })) });
  /* Первый ход, который можно искать глазами */
  function plain(fen, u) { const c = new Chess(fen), m = mv(c, u); return m.captured || m.promotion || /[+#]/.test(m.san) ? m : targets(c, m.to).length > 1 && !taken(c, m.to) ? m : null; }
  /* Можно ли фигуру на этом поле забрать по правилам: связанная фигура или король, которому туда нельзя, её не возьмут */
  const taken = (c, sq) => c.attackers(sq, c.turn()).length > 0 && c.moves({ verbose: true }).some(x => x.to === sq);
  /* Короткий выигрыш: не больше трёх своих ходов. Из прибыли вычитаем то, что соперник тут же отыграет, и проверяем, что дальше по линии она не тает */
  function gain(fen, pv, min) {
    const all = run(fen, pv, 8), c = new Chess(fen), me = c.turn(), took = [], gave = []; let d = 0, pr = false, psq = '';
    for (let n = 1; n <= 5 && n <= pv.length; n++) {
      const prev = c.fen(), m = mv(c, pv[n - 1]), my = m.color === me; if (m.captured) { (my ? took : gave).push(m.captured); d += (my ? 1 : -1) * V[m.captured]; } if (m.promotion) { d += (my ? 1 : -1) * (V[m.promotion] - 1); if (my) { pr = true; psq = m.to; } }
      if (my && !plain(prev, pv[n - 1])) return null; // дальше тихий ход, глазами такое не найти
      if (!my || d < min) continue; const back = D.loot(c.fen())[0], net = d - (back ? back.gain : 0); if (back && back.sq === psq) pr = false; /* нового ферзя тут же берут */ if (net < min || all.diff < net - 1) continue;
      const won = cancel(took, gave), big = won.lost.filter(t => t !== 'p'); if (!pr && !big.length) return null;
      const f = mv(new Chess(fen), pv[0]), x = new Chess(fen); mv(x, pv[0]); const top = Math.max(0, ...big.map(t => V[t])), k = pr ? 'promo' : f.captured && V[f.captured] >= top ? 'free' : !f.captured && targets(x, f.to).length > 1 && pv[2] && pv[2].slice(0, 2) === f.to ? 'fork' : 'win';
      return { k, line: pv.slice(0, n), won, ...(k === 'free' ? { top: f.captured } : {}), first: f.captured ? 'x' : /\+/.test(f.san) ? '+' : f.promotion ? 'p' : 'f', diff: net };
    }
    return null;
  }
  const LONE = 100, alone = (L, by) => L.length > 1 && val(L[0]) - val(L[1]) >= by;

  /* Что игрок упустил своим ходом u. b: анализ до хода, a: после (нет, если партия на этом кончилась) */
  function missed(fen, u, b, a) {
    const L = b.lines, x = L[0]; if (!x || !x.pv.length || x.pv[0] === u) return null; const y = a && a.lines[0]; if (!plain(fen, x.pv[0])) return null;
    if (x.mate > 0) { if (x.mate > 3 || y && y.mate < 0 && -y.mate <= 3 || !y && new Chess(after(fen, u)).isCheckmate()) return null; return { k: 'mate', n: x.mate, line: x.pv.slice(0, x.mate * 2 - 1) }; }
    if (x.mate != null || x.cp < -700 || !alone(L, LONE) || y && val(x) + val(y) < 150) return null; const g = gain(fen, x.pv, 2); if (!g) return null;
    const m = mv(new Chess(fen), u); return m.captured && V[m.captured] >= g.diff ? null : g;
  }
  /* Чем соперник мог наказать за ход u. Решают за соперника. Просто поставленную под бой фигуру не берём: это и так видно сразу */
  function allowed(fen, u, b, a) {
    const y = a && a.lines[0], x = b.lines[0]; if (!y || !y.pv.length || !x || x.mate < 0) return null; const f2 = after(fen, u), m = mv(new Chess(fen), u); if (!plain(f2, y.pv[0])) return null; let g;
    if (y.mate > 0) { if (y.mate > 2) return null; g = { k: 'mate', n: y.mate, line: y.pv.slice(0, y.mate * 2 - 1) }; }
    else { if (y.mate != null || val(x) + val(y) < 200) return null; g = gain(f2, y.pv, 2); if (!g || g.diff - (m.captured ? V[m.captured] : 0) < 2 || g.k === 'free' && y.pv[0].slice(2, 4) === m.to) return null; if (a.lines.length < 2) return { ...g, w: 1 }; if (!alone(a.lines, LONE)) return null; }
    return { ...g, op: 1 };
  }
  /* Задание из хода игрока или null. m: { fen, u, b, a }, prev: ход соперника перед этим { fen, u } */
  D.task = async (m, engine, prev, prio = 2) => {
    const A = missed(m.fen, m.u, m.b, m.a); if (A) return { ...A, pos: m.fen, an: slim(m.b), was: m.u, prev: prev || null };
    let B = allowed(m.fen, m.u, m.b, m.a), a = m.a; if (!B) return null; const pos = after(m.fen, m.u);
    if (B.w) { if (!engine) return null; a = await engine.analyse(pos, { nodes: 300000, multipv: 2, prio }); if (a.dropped) throw new Error('dropped'); if (!a.lines.length) return null; B = allowed(m.fen, m.u, m.b, a); if (!B || B.w) return null; }
    return { ...B, pos, an: slim(a), was: m.u, prev: { fen: m.fen, u: m.u } };
  };
  D.quick = (fen, u, b, a) => !!missed(fen, u, b, a); D.peek = missed;

  /* Ход в ответ на задание. ok: решено, line: что показать дальше; late: мат есть, но позже */
  D.solve = async (T, u, engine) => {
    if (u === T.line[0]) return { ok: true, best: true, line: T.line }; const c = new Chess(T.pos); mv(c, u); if (c.isCheckmate()) return { ok: true, best: true, line: [u] }; if (c.isGameOver()) return { ok: false, draw: true };
    const a = await engine.analyse(c.fen(), { nodes: 300000, prio: 5 }), y = a.lines[0], x = T.an.lines[0], pv = [u, ...y.pv];
    if (T.k === 'mate') return y.mate < 0 ? -y.mate <= T.n - 1 ? { ok: true, line: pv.slice(0, T.n * 2 - 1) } : { ok: false, late: true } : { ok: false, reply: y.pv[0], x: loss(T.pos, u, y.pv) };
    const g = val(x) + val(y) < 90 && gain(T.pos, pv, 2); return g ? { ok: true, line: g.line, won: g.won } : { ok: false, reply: y.pv[0], x: loss(T.pos, u, y.pv) };
  };
  /* Что при этом теряется прямо сейчас: только если соперник забирает это первым же ходом */
  function loss(pos, u, pv) { const m = mv(new Chess(pos), u), r = run(after(pos, u), pv.slice(0, 1)); if (!r.took.length) return ''; const c = cancel(r.took, m.captured ? [m.captured] : []); return r.diff - (m.captured ? V[m.captured] : 0) >= 1 && c.lost.length ? D.trade(c, 'n') : ''; }

  /* ---------- Слова ---------- */
  const what = T => D.pile(T.won.lost.filter(t => t !== 'p').length ? T.won.lost.filter(t => t !== 'p') : T.won.lost, 'a');
  const START = { x: 'взятия', '+': 'шаха', p: 'превращения', f: 'нападения' };
  const W = {
    zahar: { me: { mate: T => `Тут был мат в ${N3(T.n)}. ${T.n === 1 ? 'Найди его.' : 'Найди первый ход, это шах или взятие.'}`, free: () => 'Тут можно было с выгодой забрать фигуру. Какую и чем?', fork: () => 'Тут была вилка: один ход бьёт сразу двоих. Найди его.', promo: () => 'Тут пешка проходила в ферзи. С чего начать?', win: T => `Тут можно было выиграть ${what(T)}. Начни с ${START[T.first]}.` },
      op: { mate: T => `Твой ход разрешал мат в ${N3(T.n)}. Сыграй за соперника: как он ставит мат?`, free: T => `Твой ход отдаёт ${D.P[T.top].a}. Сыграй за соперника: чем забрать?`, fork: () => 'После твоего хода у соперника есть вилка. Сыграй за него и найди её.', promo: () => 'Твой ход пропускает пешку в ферзи. Сыграй за соперника.', win: T => `Твой ход отдаёт ${what(T)}, только не сразу. Сыграй за соперника, начни с ${START[T.first]}.` },
      mate: ['Мат. Вот и всё.', 'И мат.'], plus: t => `В итоге плюс ${t}.`, minus: t => `Вот так и теряется: минус ${t}.`, opm: 'Вот такой мат ты разрешил.', tip: 'Смотри на подсвеченную фигуру.', late: 'Это тоже мат, но позже. Есть быстрее.', no: t => t ? `Соперник отвечает вот так, и минус ${t}.` : 'Соперник отвечает вот так, и ничего не вышло.', nomate: 'Соперник отвечает вот так, и мата нет.', draw: 'Так сразу ничья. Ищи выигрыш.', was: 'Красная стрелка: так было в партии.', wasop: 'Красная стрелка: твой ход в партии.', side: s => `Ход ${s}.` },
    baron: { me: { mate: T => `Тут был мат в ${N3(T.n)}. ${T.n === 1 ? 'Он сидел прямо перед вами. Найдите.' : 'Найдите первый ход. Это шах или взятие.'}`, free: () => 'Тут лежала добыча. Какую фигуру забрать и чем?', fork: () => 'Тут была вилка: одна лапа, две мыши. Найдите ход.', promo: () => 'Тут пешка бежала в ферзи. С чего начать?', win: T => `Тут можно было выиграть ${what(T)}. Начните с ${START[T.first]}.` },
      op: { mate: T => `Ваш ход разрешал мат в ${N3(T.n)}. Сыграйте за соперника. Да, против себя.`, free: T => `Ваш ход отдаёт ${D.P[T.top].a}. Сыграйте за соперника: чем забрать?`, fork: () => 'После вашего хода у соперника есть вилка. Сыграйте за него и найдите её.', promo: () => 'Ваш ход пропускает пешку в ферзи. Сыграйте за соперника.', win: T => `Ваш ход отдаёт ${what(T)}, просто счёт приносят не сразу. Сыграйте за соперника, начните с ${START[T.first]}.` },
      mate: ['Мат. Красиво и быстро.', 'И мат. Можно мурлыкать.'], plus: t => `В итоге плюс ${t}.`, minus: t => `Вот так это и уносят: минус ${t}.`, opm: 'Вот такой мат вы разрешили. Я бы зажмурился.', tip: 'Смотрите на подсвеченную фигуру.', late: 'Тоже мат, но с опозданием. Есть быстрее.', no: t => t ? `Соперник отвечает вот так, и минус ${t}.` : 'Соперник отвечает вот так, и добычи нет.', nomate: 'Соперник отвечает вот так, и мата нет.', draw: 'Так сразу ничья. Ищите выигрыш.', was: 'Красная стрелка: так было в партии.', wasop: 'Красная стрелка: ваш ход в партии.', side: s => `Ход ${s}.` }
  };
  const RULE = { mate: 'Перед каждым ходом полезно проверить все шахи: вдруг один из них мат.', free: 'Перед каждым ходом полезно посмотреть, что у соперника осталось без защиты.', fork: 'Вилка прячется там, откуда одна фигура бьёт сразу двоих.', promo: 'С проходной пешки стоит начинать: успеет ли её кто остановить.', win: 'Сначала шахи и взятия, и только потом спокойные ходы.' };
  const RULEOP = { mate: 'Перед ходом полезно проверить, не открылся ли свой король.', free: 'Перед ходом полезно посмотреть, что останется без защиты.', fork: 'Две свои фигуры без защиты часто попадают на вилку.', promo: 'Чужую проходную пешку лучше не упускать из виду.', win: 'Перед ходом полезно проверить шахи и взятия соперника.' };
  D.taskSay = (co, T, k, x) => { const w = W[co]; if (k === 'ask') return w[T.op ? 'op' : 'me'][T.k](T); if (k === 'rule') return (T.op ? RULEOP : RULE)[T.k]; if (k === 'end') return T.k === 'mate' ? T.op ? w.opm : D.pick(co, 'tmate', w.mate) : w[T.op ? 'minus' : 'plus'](D.trade(x || T.won, 'n')); const v = w[k]; return typeof v === 'function' ? v(x) : v; };

  /* ---------- Старые запасы ---------- */
  /* Раньше сюда попадало всё, что движку не понравилось. Перебираем один раз по новым правилам. Спорное (нужен движок) ждёт своей очереди и в счёт не идёт */
  D.sift = () => {
    const s = S(); if (s.ev === 2) return; s.ev = 2; let base = null; const before = fen => { if (!base) base = s.games.map(g => { try { return D.fromMoves(g.moves, g.start || undefined); } catch (e) { return null; } }).filter(Boolean); for (const g of base) { const i = g.fens.indexOf(fen); if (i > 0) return { fen: g.fens[i - 1], u: g.moves[i - 1] }; } return null; };
    s.errs = s.errs.map(e => { try { if (e.T) return e; if (!e.b || !e.b.lines) return null; const A = missed(e.fen, e.u, e.b, e.a); if (A) return { fen: e.fen, u: e.u, bot: e.bot, ok: e.ok, T: { ...A, pos: e.fen, an: slim(e.b), was: e.u, prev: before(e.fen) } }; const B = allowed(e.fen, e.u, e.b, e.a); return B && !e.ok ? { ...e, w: 1 } : null; } catch (x) { return null; } }).filter(Boolean); D.save();
  };
  let busy = null;
  /* Досчитать спорное в фоне */
  D.siftRest = engine => busy || (busy = (async () => { for (;;) { const e = S().errs.find(x => x.w); if (!e) break; let T = null; try { T = await D.task(e, engine, null, 0); } catch (x) { if (x.message === 'dropped') break; } const l = S().errs, i = l.indexOf(e); if (i < 0) continue; if (T) l[i] = { fen: e.fen, u: e.u, bot: e.bot, ok: 0, T }; else l.splice(i, 1); } D.save(); busy = null; })());
})(globalThis.D);
