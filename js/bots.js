/* Двенадцать жителей двора. Сила: глубина расчёта, разброс и «рассеянность». Уровень = место в порядке силы. */
(function (D) {
  'use strict';
  const { V, mv, loot, val } = D;
  /* depth: глубина, pv: сколько ходов рассматривает, t: разброс, blind: шанс сходить не глядя, see: шанс заметить фигуру, что стоит даром, book: первые ходы точнее, style: к чему тянет */
  const BOTS = [
    { id: 'gosha', name: 'Голубь Гоша', short: 'Гоша', group: 0, tag: 'Ходит как попало', about: 'Правила знает, смысл пока нет. Самое то, чтобы начать.', depth: 1, pv: 40, t: 28, blind: 0.72, see: 0.1, style: {} },
    { id: 'tonya', name: 'Тоня из второго подъезда', short: 'Тоня', group: 0, tag: 'Обожает давать шах', about: 'Ей восемь. Шахует при каждом удобном случае и при неудобном тоже.', depth: 2, pv: 34, t: 17, blind: 0.5, see: 0.3, style: { check: 9, cap: 4 } },
    { id: 'bublik', name: 'Пёс Бублик', short: 'Бублик', group: 0, tag: 'Ест всё, что дают', about: 'Берёт любую фигуру, до которой дотянется. На этом его и ловят.', depth: 2, pv: 32, t: 14.5, blind: 0.43, see: 0.5, style: { cap: 18 } },
    { id: 'zina', name: 'Зина из киоска', short: 'Зина', group: 0, tag: 'Копит пешки', about: 'Каждая пешка на учёте. За копейкой побежит, рубль проглядит.', depth: 3, pv: 28, t: 12, blind: 0.33, see: 0.55, style: { pawncap: 12, cap: 2 } },
    { id: 'vadik', name: 'Сосед Вадик', short: 'Вадик', group: 1, tag: 'Атакует, забывая про защиту', about: 'Всё вперёд, а там разберёмся. Выдержи атаку и забирай, что он бросил.', depth: 3, pv: 26, t: 11, blind: 0.26, see: 0.6, style: { check: 5, cap: 3, fwd: 3 } },
    { id: 'stepan', name: 'Дворник Степан', short: 'Степан', group: 1, tag: 'Метёт вперёд пешками', about: 'Пешки идут стеной и отнимают место. Ломай стену, пока не дошла.', depth: 4, pv: 24, t: 9, blind: 0.19, see: 0.7, style: { push: 7 } },
    { id: 'liza', name: 'Студентка Лиза', short: 'Лиза', group: 1, tag: 'Начало по книге, дальше сама', about: 'Первые ходы играет отлично. Когда конспект кончается, начинается самое интересное.', depth: 4, pv: 22, t: 9, blind: 0.19, see: 0.68, book: 8, style: {} },
    { id: 'raya', name: 'Почтальон Рая', short: 'Рая', group: 1, tag: 'Аккуратно меняет фигуры', about: 'Разменяет всё, что меняется, и спокойно доиграет. Не меняйся просто так.', depth: 5, pv: 20, t: 7, blind: 0.11, see: 0.8, style: { trade: 4 } },
    { id: 'lenya', name: 'Таксист Лёня', short: 'Лёня', group: 2, tag: 'Едет прямо к королю', about: 'Знает короткую дорогу к чужому королю. Держи его за забором из пешек.', depth: 6, pv: 18, t: 5.3, blind: 0.055, see: 0.9, style: { king: 5, check: 3 } },
    { id: 'boris', name: 'Физрук Борис Ильич', short: 'Борис Ильич', group: 2, tag: 'Наказывает за ошибки', about: 'Сам зевает редко, чужой зевок не прощает. Хочешь выиграть, считай каждый ход.', depth: 7, pv: 14, t: 5, blind: 0.05, see: 0.9, style: {} },
    { id: 'agata', name: 'Скрипачка Агата', short: 'Агата', group: 2, tag: 'Тихо отнимает все поля', about: 'Не нападает, а медленно закручивает. Заметишь, когда ходить станет некуда.', depth: 8, pv: 12, t: 4, blind: 0.025, see: 0.92, style: { quiet: 1.2 } },
    { id: 'nyura', name: 'Баба Нюра', short: 'Баба Нюра', group: 2, tag: 'Тихая. Сильнейшая во дворе', about: 'Вяжет, угощает пирожками и считает дальше всех. Никто не знает, где она научилась.', depth: 9, pv: 8, t: 3, blind: 0.005, see: 0.97, style: {} }
  ];
  /* Примерный Эло. Замер: сотни партий друг с другом, со случайными ходами и с движком, у которого рейтинг заявлен (test/elo.js) */
  const ELO = { gosha: 200, tonya: 400, bublik: 600, zina: 750, vadik: 900, stepan: 1050, liza: 1200, raya: 1400, lenya: 1600, boris: 1850, agata: 2150, nyura: 2500 };
  BOTS.forEach((b, i) => { b.lvl = i + 1; b.elo = ELO[b.id]; });
  /* Кем играет коуч на шести ступенях */
  const FORCE = ['gosha', 'bublik', 'stepan', 'raya', 'boris', 'nyura'];
  const rank = e => ['Первые шаги', 'Новичок', 'Начинающий', 'Любитель', 'Крепкий любитель', 'Сильный', 'Очень сильный', 'Почти мастер'][[300, 500, 800, 1150, 1500, 1900, 2300, 1e9].findIndex(x => e < x)];
  const GROUPS = ['Начинающие', 'Любители', 'Крепкие'];
  const KD = (a, b) => Math.max(Math.abs(a.charCodeAt(0) - b.charCodeAt(0)), Math.abs(a[1] - b[1]));

  async function botMove(bot, fen, engine, rnd = Math.random) {
    const c = new Chess(fen), legal = c.moves({ verbose: true });
    if (legal.length === 1) return D.uci(legal[0]);
    const n = +fen.split(' ')[5], book = bot.book && n <= bot.book, st = bot.style;
    const depth = !book && bot.blind && rnd() < bot.blind ? 1 : book ? 10 : bot.depth;
    const r = await engine.analyse(fen, { depth, multipv: Math.min(bot.pv, legal.length), prio: 9, cap: 300000 }); // cap: чтобы на телефоне сильные соседи не думали долго
    if (!r.lines.length) return D.uci(legal[Math.floor(rnd() * legal.length)]);
    const top = D.winp(r.lines[0]), t = book ? 1.5 : n <= 4 ? Math.max(bot.t, 2) : bot.t, me = c.turn();
    const king = st.king ? D.pieces(c).find(p => p.type === 'k' && p.color !== me).square : null;
    /* Фигура стоит даром или есть мат: сильный сосед такое почти всегда видит, слабый нет */
    const best = val(r.lines[0]), prize = r.lines[0].mate > 0 && r.lines[0].mate <= 2 || loot(fen).some(x => x.gain >= 2.5), seen = prize && rnd() < bot.see;
    const lines = seen ? r.lines.filter(l => best - val(l) <= 130) : r.lines;
    const list = lines.map(l => {
      const m = mv(c, l.pv[0]); c.undo(); let s = -(top - D.winp(l)) - (best - val(l)) / 100; // второе слагаемое важно, когда партия уже почти решена
      if (l.mate != null) s += l.mate > 0 ? 3 / l.mate : 0;
      if (/[+#]/.test(m.san)) s += st.check || 0;
      if (m.captured) s += (st.cap || 0) + (st.pawncap && m.captured === 'p' ? st.pawncap : 0) + (st.trade && V[m.captured] === V[m.piece] ? st.trade : 0);
      else if (st.quiet) s += st.quiet;
      if (st.push && m.piece === 'p') s += st.push;
      if (st.king && KD(m.to, king) < KD(m.from, king)) s += st.king * (KD(m.to, king) <= 3 ? 1 : .4);
      if (st.fwd && 'pnbq'.includes(m.piece) && (me === 'w' ? m.to[1] > m.from[1] : m.to[1] < m.from[1])) s += st.fwd;
      return { u: l.pv[0], w: Math.exp(s / t) };
    });
    let x = rnd() * list.reduce((s, l) => s + l.w, 0);
    for (const l of list) if ((x -= l.w) <= 0) return l.u;
    return list[0].u;
  }
  Object.assign(D, { BOTS, GROUPS, FORCE, rank, botMove });
})(globalThis.D);
