/* Комментарий к каждому ходу: в партии с коучем и в разборе. Факты только из правил и линий движка. */
(function (D) {
  'use strict';
  const { V, mv, winp, desc, explain, say, cap, fix, P, trade, flip, canFlip, loot, tell, COACHES, plural } = D, merits = (...a) => D.merits(...a);
  const gen = (t, m, f) => P[t].g === 'f' ? f : m;
  const CLS = {
    brill: ['Блестящий', '!!'], great: ['Находка', '!'], best: ['Лучший', 'ok'], fine: ['Отличный', 'fine'], good: ['Хороший', 'dot'], book: ['По дебюту', 'book'],
    inaccuracy: ['Неточность', '?!'], miss: ['Упущено', 'x'], mistake: ['Ошибка', '?'], blunder: ['Зевок', '??']
  };
  D.CLSTIP = {
    brill: 'Верная жертва фигуры: её могут забрать, а ход всё равно сильнейший или почти. Бывает редко.', great: 'Единственный хороший ход: все остальные заметно хуже.', best: 'Первый ход движка.', fine: 'Почти лучший, разница мизерная.',
    good: 'Крепкий ход, позиция почти не меняется.', book: 'Известный дебютный ход, в точность не идёт.', inaccuracy: 'Немного хуже лучшего.', miss: 'Был шанс получить больше, но он упущен.', mistake: 'Шансы заметно упали.', blunder: 'Отдал фигуру, мат или сильно испортил позицию.'
  };
  D.NODES = 200000; // сколько позиций движок смотрит на каждый ход в разборе
  const BAD = new Set(['inaccuracy', 'miss', 'mistake', 'blunder']);

  Object.assign(COACHES.zahar.v, {
    play: {
      hi: ['Садись. Я играю и подсказываю, такая у меня работа.', 'Ну, расставили. Ошибёшься, остановлю, не бойся.'],
      book: ['Так все начинают, и правильно.', 'По книжке идём.'], best: ['Точнее не бывает.', 'Точно в цель.', 'Сильнее тут и не было.', 'Вот это по делу.', 'И я бы так пошёл.', 'Ход что надо.', 'Рука не дрогнула.'], fine: ['Отлично. Чуть-чуть до самого точного.', 'Почти в яблочко.', 'Очень хороший ход, от лучшего на волосок.', 'Сильно. Спорить тут почти не о чем.', 'Отличный ход, позиция не теряет.'], good: ['Толково.', 'Крепко.', 'Годится.', 'Нормальный ход, рабочий.', 'Без суеты, хорошо.', 'Пойдёт.', 'Разумно.'],
      great: ['Глазастый ход! Остальные были заметно хуже.', 'Вот это находка. Другого хорошего не было.'], brill: ['Ого. Отдать фигуру и выиграть от этого, это надо уметь.', 'Красота. Жертва, и она работает.'],
      inaccuracy: ['Можно и так, но было чуть точнее.', 'Терпимо. Хотя есть ход получше.'], stop: ['Погоди.', 'Стой-ка.', 'Не спеши.'], again: 'Верни ход и попробуй иначе. Или оставь, доиграем так.',
      mate1: w => `Осторожно, грозит мат: ${w.m}.`, warn: w => `Смотри, я нацелился на ${w.a}, поле ${w.sq}.`, check: ['Шах тебе. Уйди, закройся или забери обидчика.', 'Шах. Спокойно, выход есть.'],
      free: w => `Мимо добычи: на ${w.sq} можно было забрать ${w.a}.`,
      near: ['А тут мат в один ход. Видишь?', 'Не спеши. Мат уже на доске, в один ход.'],
      gift: ['Кажется, я сам ошибся. Найдёшь, как наказать?', 'Зря я так. Посмотри внимательно.'], quiet: ['Твой ход.', 'Думай, не гоню.', 'Ну, что придумаешь?', 'Ходи.', 'Не торопись, время есть.', 'Осмотрись, прежде чем браться.', 'Я сходил, очередь твоя.'],
      back: ['Правильно, переиграем.', 'Вернули. Смотри ещё раз.'], leave: ['Ладно, играем дальше.', 'Как скажешь. Выкрутимся.'], ahead: 'У тебя перевес. Меняй фигуры, пешки береги.', behind: 'Мне сейчас легче. Ищи шахи и угрозы, усложняй.',
      win: ['Мат! Обыграть меня не каждый может. Садись, разберём.'], lose: ['Мат. Ничего, зато теперь есть что разобрать.'], draw: ['Ничья. Хорошая партия.']
    },
    rev: {
      book: n => n ? `Пока идём по теории: ${n}.` : 'Пока идём по теории.', end: n => `Тут книжка кончается: ${n}. Дальше играли сами.`, best: ['Так и надо.', 'Точно.', 'Сильнее не найти.', 'Именно так.', 'Ход что надо.', 'Отлично.'], fine: ['Почти лучший ход.', 'Отлично, разница с лучшим мизерная.', 'Сильный ход, хоть и не самый первый.', 'Совсем рядом с лучшим.'], good: ['Толково.', 'Крепко сыграно.', 'Нормально.', 'Рабочий ход.', 'Разумно.'],
      oBest: ['Соперник ответил сильнейшим.', 'Тут соперник точен.', 'Не придерёшься.'], oFine: ['Соперник сыграл почти лучшим.', 'Сильный ответ, рядом с лучшим.'], oGood: ['Обычный ход, крепкий.', 'Соперник играет ровно.', 'Соперник держится.', 'Соперник не ошибается.'], oInac: ['Соперник чуть отпустил.', 'Соперник сыграл неточно.', 'Не лучший ответ соперника.'], oBad: ['Соперник ошибся.', 'А вот это ошибка соперника.', 'Тут соперник просчитался.'], oMiss: ['Соперник прошёл мимо своего шанса.', 'Соперник не заметил.'],
      sBest: ['Тут я не оплошал.', 'Свой ход тоже хвалю.', 'Ответил как надо.'], sFine: ['Я сыграл почти лучшим.', 'Мой ход, рядом с лучшим.'], sGood: ['Мой ход, обычный.', 'Я держусь.', 'Сходил спокойно.'], sInac: ['Тут я сыграл неточно.', 'Чуть отпустил я тебя.'], sBad: ['Тут я ошибся.', 'А это уже моя ошибка.', 'Просчитался.'], sMiss: ['Я тут прошёл мимо.', 'Проглядел я своё.'],
      brill: w => `Красота. Отдать ${w.a}, ${w.end}.`, better: w => `Лучше так: ${w}.`, start: 'Начало партии. Листай вперёд, я буду рядом.', mate: ['Мат. Конец партии.'], oMate: ['И мат. Тут уже всё.']
    }
  });
  Object.assign(COACHES.baron.v, {
    play: {
      hi: ['Я буду играть и комментировать. Терпите.', 'Ваш ход. Ошибётесь, я вас остановлю.'],
      book: ['По книжке. Скучно, но верно.', 'Так ходят приличные люди.'], best: ['Я проверил дважды. Придраться не к чему.', 'Именно. Мне даже неприятно.', 'Кто вас учил? Привет ему.', 'Точно. Спорить не буду.', 'Это было точно. Считайте похвалой.', 'Так. Вы начинаете меня беспокоить.', 'Безупречно. Противно смотреть.', 'Я бы сыграл так же. Это комплимент.'], fine: ['Почти безупречно. Почти.', 'Отлично. До идеала один ус.', 'Очень неплохо. Я даже придираться устал.', 'Сильный ход. Лучший был совсем рядом.', 'Отличный ход. Только не зазнавайтесь.'], good: ['Прилично.', 'Сойдёт.', 'Неплохо. Для человека.', 'Крепкий ход. Спорить не о чем.', 'Ничего не испортили, уже хорошо.', 'Допустимо.', 'Ладно. Засчитываю.'],
      great: ['Единственный хороший ход, и вы его нашли. Подозрительно.', 'Остальные были заметно хуже. Как вы его разглядели?'], brill: ['Отдали фигуру и выиграли от этого. Я так делаю с вазами.', 'Жертва, и она работает. Редко говорю, но браво.'],
      inaccuracy: ['Можно точнее. Но я не настаиваю.', 'Ход так себе. Не страшно, я видел страшное.'], stop: ['Погодите.', 'Нет-нет-нет.', 'Подумайте ещё.'], again: 'Верните, пока я добрый. Или оставьте, мне же лучше.',
      mate1: w => `Я в одном прыжке от мата: ${w.m}. Это я вам по доброте.`, warn: w => `Я смотрю на ${w.a}, поле ${w.sq}. Просто смотрю. Пока.`, check: ['Шах вашему королю. Реагируйте.', 'Шах. Прячьте, закрывайте или кусайте в ответ.'],
      free: w => `На ${w.sq} можно было съесть ${w.a}. Я бы съел.`,
      near: ['Мат в один ход. Найдёте сами?', 'Тише. Мат в один ход.'],
      gift: ['Кажется, я ошибся. Найдёте где?', 'Так. Я сходил неудачно. Не смотрите. Ладно, смотрите.'], quiet: ['Ваш ход.', 'Я жду. Терпеливо.', 'Ходите, я не сплю. Почти.', 'Ну?', 'Я сходил. Теперь вы.', 'Думайте, я не тороплю.', 'Смелее, я почти не смеюсь.'],
      back: ['Вернули. Я никому не скажу. За сосиску.', 'Мудро. Ещё попытка.'], leave: ['Смело. Продолжаем.', 'Ваше право. Моя еда.'], ahead: 'Вам сейчас лучше. Меняйте фигуры и не мурлыкайте раньше времени.', behind: 'Мне сейчас уютнее. Шахи и угрозы, это ваш шанс.',
      win: ['Мат. Мне. Идёмте разбирать, пока я не обиделся.'], lose: ['Мат. Вам. Зато разбор будет с удовольствием. Моим.'], draw: ['Ничья. Никто не доволен, зато честно.']
    },
    rev: {
      book: n => n ? `Книжка: ${n}. Можно вздремнуть.` : 'Книжка. Можно вздремнуть.', end: n => `Книжка кончилась: ${n}. Дальше своим умом.`, best: ['Безупречно. Не привыкайте.', 'Точно. Даже мне нравится.', 'Точный ход. Бывает же.', 'Верно.', 'Одобряю.', 'Тут я бы и сам не спорил.'], fine: ['Почти лучший. Почти.', 'Отлично, до первого места один ус.', 'Сильно. Есть ход чуть точнее, но я молчу.', 'Рядом с лучшим. Засчитано.'], good: ['Прилично.', 'Сойдёт.', 'Ход как ход.', 'Терпимо и даже мило.', 'Допустимо.'],
      oBest: ['Соперник тоже умеет.', 'Неприятно точно.', 'Точно сыграно. Не вами.'], oFine: ['Соперник сыграл почти точно. Неприятно.', 'Сильный ответ. Почти лучший.'], oGood: ['Обычный ход, ничего страшного.', 'Соперник играет ровно. Скучно.', 'Соперник жив и не ошибается. Жаль.', 'Прилично. Не ваш, но прилично.'], oInac: ['Соперник слегка зевнул. Слегка.', 'Соперник сыграл неточно.', 'Неточно. Мелочь, а приятно.'], oBad: ['Соперник просчитался.', 'О, ошибка. Не ваша. Приятно.', 'А вот это ошибка соперника.'], oMiss: ['Соперник упустил своё.', 'Соперник прошёл мимо своего шанса.'],
      sBest: ['Мой ход. Безупречен, разумеется.', 'Мой ход. Точный, заметьте.', 'Это сыграл я. Заметно.'], sFine: ['Мой ход. Почти идеален, как и я.', 'Чуть-чуть не лучший. Никому не говорите.'], sGood: ['Мой ход. Без суеты.', 'Я берёг силы.', 'Мой ход, обычный.'], sInac: ['Тут я сыграл неточно. Бывает.', 'Мой ход. Вполглаза.'], sBad: ['Это моя ошибка. Забудьте, что видели.', 'Я зевнул. Буквально.', 'Просчитался. Молчите.'], sMiss: ['Я упустил своё. Не напоминайте.', 'Я не заметил своего шанса. Позор.'],
      brill: w => `Отдать ${w.a}, ${w.end}. Я так делаю с вазами.`, better: w => `Лучше так: ${w}.`, start: 'Начало. Листайте. Я буду вздыхать в нужных местах.', mate: ['Мат. Мышь поймана.'], oMate: ['Мат. Вам. Момент молчания. Всё, хватит.']
    }
  });
  const ln = (co, a, b) => { const v = COACHES[co].v[a][b]; return Array.isArray(v) ? D.pick(co, a + b, v) : v; };
  /* Чем кончается верная жертва: только то, что видно по оценкам */
  const gift = j => ({ a: P[j.sac.type].a, end: j.mateIn ? 'и мата уже не избежать' : j.wa < 60 ? 'чтобы не проиграть: остальные ходы были заметно хуже' : j.wa >= 85 ? 'и выиграть от этого' : 'и стоять лучше' });
  const merit = (co, m) => m && m.length ? cap(D.merText(co, { merits: m })) : '';

  /* Блестящий ход: верная жертва фигуры. Соперник может её забрать, и сразу своё не отыграть, но ход всё равно сильнейший или почти.
     alt: шансы, если жертву не заметить. Партия и без неё выиграна: это не блеск. Жертва только держит равенство: остальное должно быть заметно хуже */
  const net = (c, l, got) => { c.move({ from: l.from, to: l.sq, promotion: 'q' }); const v = l.v - got, f = c.fen(), mate = c.moves().some(x => /#/.test(x)), r = mate ? v : v - loot(f).reduce((m, x) => Math.max(m, x.gain), 0); c.undo(); return r; };
  function sacrifice(fen, u, b, wa, same, loss) {
    if (loss >= 2) return null; const c0 = new Chess(fen), c = new Chess(fen), m = mv(c, u); if (c.isGameOver()) return null;
    const wb = winp(b.lines[0]), alt = same ? (b.lines[1] ? winp(b.lines[1]) : wb) : wb, gap = wb - alt; if (alt > 88 || wa < 45 || wa < 60 && gap < 15) return null;
    const got = m.captured ? V[m.captured] : 0, ls = loot(c.fen()).map(x => ({ ...x, v: m.promotion && x.sq === m.to ? 1 : V[x.type] })).filter(x => x.v - got >= 2).map(x => ({ ...x, net: net(c, x, got) })).filter(x => x.net >= 2).sort((x, y) => y.net - x.net), l = ls[0]; if (!l || gap < 8 && l.net < 4.5) return null; if (c0.isCheck() && l.sq === m.to && !m.captured) return null; // закрылся от шаха фигурой: это не жертва, а нужда
    /* Фигура и так была под боем: жертва, только если её можно было спасти, а сильнейший ход этого не делает */
    const was = canFlip(c0) ? loot(flip(fen)).filter(x => x.type !== 'p' && x.gain >= l.gain - .5) : [];
    if (was.length) { if (!same || gap < 10) return null; const safe = c0.moves({ verbose: true }).some(x => { c0.move(x); const k = loot(c0.fen()).some(y => y.type !== 'p' && y.gain > l.gain - 2); c0.undo(); return !k; }); if (!safe) return null; }
    return { type: l.type, net: l.net, alt, gap };
  }
  /* Оценка одного хода. b: анализ до хода (multipv от 2), a: после. o.prevLoss: сколько перед этим отдал соперник, o.prevTo: куда он сходил */
  function judge(fen, u, b, a, o = {}) {
    const c = new Chess(fen), only = c.moves().length === 1; mv(c, u); const f2 = c.fen(), end = D.terminal(f2);
    const wb = winp(b.lines[0]), wa = end === 'mate' ? 100 : end === 'draw' ? 50 : 100 - winp(a.lines[0]), same = b.lines[0].pv[0] === u || end === 'mate', loss = same || o.book ? 0 : Math.max(0, wb - wa);
    let cls = end === 'mate' ? 'best' : D.cls(loss, same, b.lines[0], a && a.lines[0], end);
    const mate2 = !same && b.lines[0].mate > 0 && b.lines[0].mate <= 2 && !(a && a.lines[0].mate < 0 && -a.lines[0].mate <= b.lines[0].mate + 1);
    if (mate2 && !BAD.has(cls)) cls = 'inaccuracy';
    /* Партия и так хороша, но мимо прошла целая фигура: об этом коуч скажет прямо */
    let free = null, sac = null;
    if (!same && !end && !o.book && ['fine', 'good', 'inaccuracy'].includes(cls) && D.val(b.lines[0]) + D.val(a.lines[0]) >= 120) {
      const bm = desc(mv(new Chess(fen), b.lines[0].pv[0])), l = bm.captured && V[bm.captured] >= 3 && loot(fen).find(x => x.sq === bm.to && x.gain >= 2.5);
      if (l) { free = { type: l.type, sq: l.sq }; cls = 'inaccuracy'; }
    }
    if (o.book) cls = 'book';
    else if (!BAD.has(cls) && end !== 'mate' && !only) {
      const gap = b.lines[1] ? (same ? wb - winp(b.lines[1]) : 0) : 0, m = mv(new Chess(fen), u);
      if ((sac = sacrifice(fen, u, b, wa, same, loss))) cls = 'brill';
      else if (same && gap >= 15 && !(o.prevTo === m.to && o.prevTook) && wa > 25) cls = 'great';
    } else if ((cls === 'mistake' || cls === 'blunder') && o.prevLoss >= 10 && wa >= 40) cls = 'miss';
    const x = BAD.has(cls) ? explain(fen, u, b, a) : null;
    if (cls === 'mistake' && LOSES.has(x.kind) && x.net <= -5) cls = 'blunder'; // отдать ладью или ферзя: всегда зевок
    if ((cls === 'mistake' || cls === 'blunder') && !end && /^missed/.test(x.kind) && D.val(a.lines[0]) <= -150) cls = 'miss'; // мог взять больше, но перевес остался
    return { cls, free, sac, mateIn: !end && a.lines[0].mate < 0, loss, felt: same || o.book ? 0 : end ? loss : D.felt(loss, b.lines[0], a.lines[0]), same, wb, wa, end, x, mer: BAD.has(cls) || end || o.light ? [] : merits(fen, u, a && a.lines[0] ? [u, ...a.lines[0].pv] : [u], { prevTook: o.prevTook ? o.prevTo : null }) };
  }
  /* Угроза стороне, которая сейчас ходит: мат в один ход или выгодное взятие */
  function menace(fen) {
    const c = new Chess(fen); if (!canFlip(c)) return null; const f = flip(fen); let q; try { q = new Chess(f); } catch (e) { return null; }
    const m = q.moves({ verbose: true }).find(x => /#/.test(x.san)); if (m) return { k: 'mate', u: D.uci(m), m: desc(m) };
    const l = loot(f).filter(x => x.gain >= 2)[0]; return l ? { k: 'take', u: l.from + l.sq, type: l.type, sq: l.sq, gain: l.gain } : null;
  }
  const CALM = new Set(['drift', 'race', 'lost_castle']); // материал цел, дело в самой позиции
  const LOSES = new Set(['allow_mate1', 'allow_mate', 'moved_into', 'ignored_threat', 'undefended', 'opened_line', 'hanging', 'fork', 'check_then', 'lose_soon', 'promo', 'stalemate', 'draw']);

  /* Слова коуча о ходе игрока прямо в партии */
  /* Название дебюта, его идея и, если есть, чего остерегаться */
  const opened = {};
  function openSay(co, name, mer) {
    const i = D.ideaOf(name), k = co + name; if (opened[k]) return opened[k]; if (!i) return `${name}. ${mer && merit(co, mer) || (co === 'zahar' ? 'Редкая птица, но имя у неё есть.' : 'Редкость. Кто-то не поленился её назвать.')}`; const low = i.risk.charAt(0).toLowerCase() + i.risk.slice(1);
    return opened[k] = `${name}. ${i.idea}${i.risk ? ' ' + (co === 'zahar' ? 'Только помни: ' : 'Но учтите: ') + low : ''}`;
  }
  /* op: { name, fresh }, если этим ходом дебют получил новое имя */
  function onMove(co, j, op, o = {}) {
    if (j.cls === 'book') return op && op.fresh ? openSay(co, op.name, j.mer) : `${op && op.changed ? op.name + '. ' : ''}${merit(co, j.mer) || ln(co, 'play', 'book')}`;
    if (j.cls === 'mistake' || j.cls === 'blunder' || j.cls === 'miss') {
      const t = LOSES.has(j.x.kind) ? tell(co, j.x, { rule: false }).what : (w => w ? `${w} ${co === 'zahar' ? 'Поищи ход получше.' : 'Есть ход получше. Ищите.'}` : D.line(co, 'ask', D.FAMILY[j.x.kind]))(CALM.has(j.x.kind) && o.fen ? D.whyNot(co, j, o.fen, o.u, { hide: true }) || (j.x.merits && j.x.merits[0] ? D.nudge(co, j.x.merits[0], j.x.best.piece) : '') : '');
      return `${ln(co, 'play', 'stop')} ${t}`;
    }
    if (j.free && !/_mate/.test(j.x.kind)) return COACHES[co].v.play.free({ a: P[j.free.type].a, sq: j.free.sq });
    if (j.cls === 'inaccuracy' && o.fen) return CALM.has(j.x.kind) ? D.whyNot(co, j, o.fen, o.u) : tell(co, j.x, { rule: false }).what;
    return fix([ln(co, 'play', j.cls), j.cls === 'inaccuracy' || j.cls === 'brill' ? '' : merit(co, j.mer)].filter(Boolean).join(' '));
  }
  /* Что сказать после своего хода: угроза, шах, собственный промах, перевес */
  function onReply(co, fen, o) {
    const c = new Chess(fen), p = COACHES[co].v.play;
    if (c.isCheck()) return { t: ln(co, 'play', 'check'), mood: 'proud' };
    if (o.win === 1) return { t: ln(co, 'play', 'near'), mood: 'happy' };
    const m = o.warn ? menace(fen) : null;
    if (m && m.k === 'mate') return { t: p.mate1({ m: say(m.m) }), mood: 'warn', arrow: m.u };
    if (o.gave >= 12) return { t: ln(co, 'play', 'gift'), mood: 'oops' };
    if (m && !(o.known && o.known === m.sq)) return { t: p.warn({ a: P[m.type].a, sq: m.sq }), mood: 'warn', arrow: m.u, sq: m.sq };
    if (o.tip === 'ahead' || o.tip === 'behind') return { t: p[o.tip], mood: '' };
    return { t: ln(co, 'play', 'quiet'), mood: '', idle: true };
  }

  /* Разбор: слова к ходу i. j из judge, mine: ход игрока */
  function comment(co, j, o) {
    const r = COACHES[co].v.rev, L = k => ln(co, 'rev', o.self && /^o(B|F|G|I|Miss)/.test(k) ? 's' + k.slice(1) : k), him = o.self ? 'у меня' : 'у соперника';
    if (j.end === 'mate') return L(o.mine ? 'mate' : 'oMate');
    if (j.cls === 'book') return o.fresh === 'idea' ? openSay(co, o.opening, j.mer) : o.fresh && !o.lastBook ? `${o.opening}. ${merit(co, j.mer) || r.book('')}`.trim() : o.lastBook && o.opening ? `${r.end(o.opening)} ${merit(co, j.mer)}`.trim() : merit(co, j.mer) || r.book(o.opening);
    if (o.mine) {
      if (j.cls === 'brill') return r.brill(gift(j));
      if (j.cls === 'great') return D.praiseText(co, { me: desc(mv(new Chess(o.fen), o.u)), kind: 'only' });
      if (j.cls === 'best') return `${L('best')} ${merit(co, j.mer)}`.trim();
      if (j.cls === 'fine') return `${L('fine')} ${merit(co, j.mer)}`.trim();
      if (j.cls === 'good') return `${L('good')} ${merit(co, j.mer)}`.trim();
      if (j.free && !/^missed|_mate/.test(j.x.kind)) return COACHES[co].v.play.free({ a: P[j.free.type].a, sq: j.free.sq });
      if (j.cls === 'inaccuracy' && CALM.has(j.x.kind)) return D.whyNot(co, j, o.fen, o.u);
      return tell(co, j.x, { rule: false }).what;
    }
    if (!BAD.has(j.cls)) { if (j.cls === 'best' || j.cls === 'great' || j.cls === 'brill') return `${L('oBest')} ${j.cls === 'best' && !o.self ? merit(co, j.mer) : ''}`.trim(); return L(j.cls === 'fine' ? 'oFine' : 'oGood'); }
    const x = j.x; if (j.cls === 'inaccuracy') { return `${L('oInac')} ${x.best && x.best.san !== x.me.san ? `Сильнее было так: ${say(x.best)}.` : ''}`.trim(); }
    const n = x.n && x.n + ' ' + plural(x.n, 'ход', 'хода', 'ходов');
    if (x.kind === 'allow_mate1') return `${L('oBad')} ${cap(say(x.reply))}.`;
    if (x.kind === 'allow_mate') return `${L('oBad')} ${cap(say(x.reply))}, и мат не позже чем через ${n}.`;
    if (x.kind === 'stalemate' || x.kind === 'draw') return `${L('oBad')} Партия сразу ничья.`;
    if (LOSES.has(x.kind) && x.reply && x.loss && x.loss.lost.length) return `${L('oBad')} Теперь ${say(x.reply)}, и ${him} минус ${trade(x.loss, 'n')}.`;
    if (/^missed/.test(x.kind)) return `${L('oMiss')} Было так: ${say(x.best)}.`;
    return `${L('oBad')} Сильнее было так: ${say(x.best)}.`;
  }
  Object.assign(D, { CLS, BAD, LOSES, judge, sacrifice, menace, onMove, onReply, comment, openSay, playLine_: ln });
})(globalThis.D);
