/* Упущенные моменты: сразу после партии предлагаем найти то, мимо чего прошёл, а на следующий день коуч об этом напоминает.
   Берётся только то же, что идёт в «Работу над ошибками» (task.js): мат до 3 ходов, фигура, вилка. Нет таких мест, нет и предложения. */
(function (D) {
  'use strict';
  const S = () => D.S(), MAX = 3, KEEP = 3; // сколько моментов за раз и сколько дней о них напоминать
  /* g: партия (fens, moves, color, book), an: быстрый счёт всех позиций. Сначала отбор по нему, потом глубокая проверка. on(): ещё нужно */
  D.lost = async (g, an, engine, on, prio = 5) => {
    const seen = [], out = [];
    g.moves.forEach((u, i) => { if (g.fens[i].split(' ')[1] !== g.color || g.book[i] || !an[i]) return; const x = D.peek(g.fens[i], u, an[i], an[i + 1]); if (x) seen.push({ i, w: x.k === 'mate' ? 100 - x.n : x.diff }); });
    seen.sort((a, b) => b.w - a.w);
    for (const { i } of seen.slice(0, 7)) {
      if (out.length === MAX) break; const fen = g.fens[i], f2 = g.fens[i + 1];
      const b = await engine.analyse(fen, { nodes: 600000, multipv: 3, prio }), a = D.terminal(f2) ? null : await engine.analyse(f2, { nodes: 450000, multipv: 1, prio }); if (!on()) return null; if (!b.lines.length || a && !a.lines.length) continue;
      const m = { i, fen, u: g.moves[i], b, a }, T = D.peek(fen, m.u, b, a) && await D.task(m, engine, i ? { fen: g.fens[i - 1], u: g.moves[i - 1] } : null, prio); if (!on()) return null; if (!T || T.op) continue;
      /* Один и тот же шанс висит несколько ходов подряд: хватит одного раза */
      if (out.some(o => o.T.k === T.k && (Math.abs(o.i - i) <= 2 || o.T.line[0].slice(2, 4) === T.line[0].slice(2, 4) && Math.abs(o.i - i) <= 6))) continue; out.push({ ...m, T });
    }
    return out.sort((a, b) => a.i - b.i);
  };
  /* Запоминаем вместе с днём и партией. Возвращаем записи из работы над ошибками */
  D.keepLost = (list, rec) => { const d = D.today(); for (const m of list) { D.addErr(m, m.T, rec.bot); const e = S().errs.find(x => x.fen === m.fen); if (e) Object.assign(e, { d, g: rec.t, vs: rec.bot || rec.coach || null }); } D.save(); return list.map(m => S().errs.find(x => x.fen === m.fen)).filter(Boolean); };

  /* ---------- На следующий день ---------- */
  D.remind = () => {
    if (S().rem === D.today()) return null; const t = D.dayNo(), ago = e => t - D.dayNo(e.d), l = S().errs.filter(e => e.d && e.T && !e.r && ago(e) >= 1 && ago(e) <= KEEP); if (!l.length) return null;
    const g = Math.max(...l.map(e => e.g)), list = l.filter(e => e.g === g).slice(0, MAX); return { list, ago: ago(list[0]), vs: list[0].vs };
  };
  D.reminded = () => { S().rem = D.today(); D.save(); };

  /* ---------- Слова ---------- */
  const N = { 1: 'один ход', 2: 'два хода', 3: 'три хода' }, WHEN = ['', 'Вчера', 'Позавчера', 'Три дня назад'], many = n => `${n} ${D.plural(n, 'упущенный момент', 'упущенных момента', 'упущенных моментов')}`;
  const SAY = {
    zahar: { mate: T => [`мимо прошёл мат в ${N[T.n]}`, 'Найдёшь его сегодня?'], fork: () => ['мимо прошла вилка', 'Найдёшь её сегодня?'], free: () => ['осталась невзятая фигура', 'Найдёшь, какая?'], promo: () => ['пешка могла пройти в ферзи', 'Найдёшь, как?'], win: () => ['можно было выиграть фигуру', 'Найдёшь, как?'], many: n => [`осталось ${many(n)}`, 'Найдёшь их сегодня?'], our: 'в нашей партии',
      all: { game: ['Всё найдено. Завтра проверю ещё раз.', 'Нашлось. Завтра напомню, чтобы закрепилось.'], day: ['Помнишь. Значит, приём уже твой.', 'Нашлось и на другой день. Вот так и запоминается.'] }, part: { game: (a, b) => `Найдено ${a} из ${b}. Завтра напомню.`, day: (a, b) => `Найдено ${a} из ${b}. Остальное ждёт в работе над ошибками.` }, none: { game: 'Ничего, теперь понятно, что искать. Завтра напомню.', day: 'Пока не запомнилось. Подождёт в работе над ошибками.' } },
    baron: { mate: T => [`от вас сбежал мат в ${N[T.n]}`, 'Поймаете сегодня?'], fork: () => ['от вас сбежала вилка', 'Поймаете сегодня?'], free: () => ['осталась несъеденная фигура', 'Найдёте, какая?'], promo: () => ['пешка просилась в ферзи', 'Проведёте сегодня?'], win: () => ['можно было выиграть фигуру', 'Найдёте, как?'], many: n => [`осталось ${many(n)}`, 'Поймаете их сегодня?'], our: 'в нашей партии',
      all: { game: ['Всё поймано. Завтра проверю, не забыли ли.', 'Поймали. Завтра устрою проверку.'], day: ['Помните. Я почти горжусь.', 'Поймано и на другой день. Память у вас кошачья.'] }, part: { game: (a, b) => `Поймано ${a} из ${b}. Завтра продолжим охоту.`, day: (a, b) => `Поймано ${a} из ${b}. Остальное ждёт в работе над ошибками.` }, none: { game: 'Сегодня мимо. Завтра продолжим охоту.', day: 'Опять мимо. Подождёт в работе над ошибками.' } }
  };
  const WITH = { gosha: 'с Гошей', tonya: 'с Тоней', bublik: 'с Бубликом', zina: 'с Зиной', vadik: 'с Вадиком', stepan: 'со Степаном', liza: 'с Лизой', raya: 'с Раей', lenya: 'с Лёней', boris: 'с Борисом Ильичом', agata: 'с Агатой', nyura: 'с Бабой Нюрой', zahar: 'с Захаром Петровичем', baron: 'с Котом Бароном' };
  D.remindSay = (co, r) => { const w = SAY[co], [a, q] = r.list.length > 1 ? w.many(r.list.length) : w[r.list[0].T.k](r.list[0].T); return [`${WHEN[r.ago]} ${r.vs === co ? w.our : `в партии ${WITH[r.vs] || ''}`.trim()} ${a}.`, q]; };
  D.lostEnd = (co, kind, a, b) => a === b ? D.pick(co, 'lost' + kind, SAY[co].all[kind]) : a ? SAY[co].part[kind](a, b) : SAY[co].none[kind];
  D.lostBtn = l => l.length > 1 ? `Найти ${many(l.length)}` : { mate: 'Найти упущенный мат', fork: 'Найти упущенную вилку', free: 'Найти упущенную фигуру', promo: 'Найти упущенного ферзя', win: 'Найти упущенный выигрыш' }[l[0].T.k];
})(globalThis.D);
