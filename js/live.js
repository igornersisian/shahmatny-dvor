/* Комментарий к каждому ходу: в партии с коучем и в разборе. Факты только из правил и линий движка. */
(function (D) {
  'use strict';
  const { V, mv, winp, desc, explain, say, cap, fix, P, trade, flip, canFlip, loot, tell, COACHES, plural } = D, merits = (...a) => D.merits(...a);
  const gen = (t, m, f) => P[t].g === 'f' ? f : m;
  const CLS = {
    brill: ['Блеск', '!!'], great: ['Находка', '!'], best: ['Лучший', 'ok'], fine: ['Отличный', 'fine'], good: ['Хороший', 'dot'], book: ['По дебюту', 'book'],
    inaccuracy: ['Неточность', '?!'], miss: ['Упущено', 'x'], mistake: ['Ошибка', '?'], blunder: ['Зевок', '??']
  };
  D.NODES = 200000; // сколько позиций движок смотрит на каждый ход в разборе
  const BAD = new Set(['inaccuracy', 'miss', 'mistake', 'blunder']);

  Object.assign(COACHES.zahar.v, {
    play: {
      hi: ['Садись. Я играю и подсказываю, такая у меня работа.', 'Ну, расставили. Ошибёшься, остановлю, не бойся.'],
      book: ['Так все начинают, и правильно.', 'По книжке идём.'], best: ['Точнее не бывает.', 'Точно в цель.', 'Сильнее тут и не было.', 'Вот это по делу.', 'И я бы так пошёл.', 'Ход что надо.', 'Рука не дрогнула.'], fine: ['Отлично. Чуть-чуть до самого точного.', 'Почти в яблочко.', 'Очень хороший ход, от лучшего на волосок.', 'Сильно. Спорить тут почти не о чем.', 'Отличный ход, позиция не теряет.'], good: ['Толково.', 'Крепко.', 'Годится.', 'Нормальный ход, рабочий.', 'Без суеты, хорошо.', 'Пойдёт.', 'Разумно.'],
      great: ['Глазастый ход! Остальные были заметно хуже.', 'Вот это находка. Другого хорошего не было.'], brill: ['Ого. Отдать и не прогадать, это надо уметь.', 'Красота. Жертва, и она работает.'],
      inaccuracy: ['Можно и так, но было чуть точнее.', 'Терпимо. Хотя есть ход получше.'], stop: ['Погоди.', 'Стой-ка.', 'Не спеши.'], again: 'Верни ход и попробуй иначе. Или оставь, доиграем так.',
      mate1: w => `Осторожно, грозит мат: ${w.m}.`, warn: w => `Гляди, я нацелился на ${w.a}, поле ${w.sq}.`, check: ['Шах тебе. Уйди, закройся или забери обидчика.', 'Шах. Спокойно, выход есть.'],
      free: w => `Мимо добычи: на ${w.sq} можно было забрать ${w.a}.`,
      near: ['А тут мат в один ход. Видишь?', 'Не спеши. Мат уже на доске, в один ход.'],
      gift: ['Кажется, я сам ошибся. Найдёшь, как наказать?', 'Ох, зря я так. Посмотри внимательно.'], quiet: ['Твой ход.', 'Думай, не гоню.', 'Ну, что придумаешь?', 'Ходи.', 'Не торопись, время есть.', 'Осмотрись, прежде чем браться.', 'Я сходил, очередь твоя.'],
      back: ['Правильно, переиграем.', 'Вернули. Смотри ещё раз.'], leave: ['Ладно, играем дальше.', 'Как скажешь. Выкрутимся.'], ahead: 'У тебя перевес. Меняй фигуры, пешки береги.', behind: 'Мне сейчас легче. Ищи шахи и угрозы, усложняй.',
      win: ['Мат! Обыграть меня не каждый может. Садись, разберём.'], lose: ['Мат. Ничего, зато теперь есть что разобрать.'], draw: ['Ничья. Хорошо посидели.']
    },
    rev: {
      book: n => n ? `Пока идём по теории: ${n}.` : 'Пока идём по теории.', end: n => `Тут книжка кончается: ${n}. Дальше играли сами.`, best: ['Так и надо.', 'Точно.', 'Сильнее не найти.', 'Именно так.', 'Ход что надо.', 'Молодцом.'], fine: ['Почти лучший ход.', 'Отлично, разница с лучшим мизерная.', 'Сильный ход, хоть и не самый первый.', 'Совсем рядом с лучшим.'], good: ['Толково.', 'Крепко сыграно.', 'Нормально.', 'Рабочий ход.', 'Разумно.'],
      oBest: ['Соперник ответил сильнейшим.', 'Тут соперник точен.', 'Не придерёшься.'], oFine: ['Соперник сыграл почти лучшим.', 'Сильный ответ, рядом с лучшим.'], oGood: ['Обычный ход, крепкий.', 'Соперник играет ровно.', 'Соперник держится.', 'Соперник не ошибается.'], oInac: ['Соперник чуть отпустил.', 'Соперник сыграл неточно.', 'Не лучший ответ соперника.'], oBad: ['Соперник ошибся.', 'А вот это ошибка соперника.', 'Тут соперник просчитался.'], oMiss: ['Соперник прошёл мимо своего шанса.', 'Соперник не заметил.'],
      sBest: ['Тут я не оплошал.', 'Свой ход тоже хвалю.', 'Ответил как надо.'], sFine: ['Я сыграл почти лучшим.', 'Мой ход, рядом с лучшим.'], sGood: ['Мой ход, обычный.', 'Я держусь.', 'Сходил спокойно.'], sInac: ['Тут я сыграл неточно.', 'Чуть отпустил я тебя.'], sBad: ['Тут я ошибся.', 'А это уже моя ошибка.', 'Просчитался старый.'], sMiss: ['Я тут прошёл мимо.', 'Проглядел я своё.'],
      brill: 'Красота. Жертва, и она работает.', better: w => `Лучше так: ${w}.`, start: 'Начало партии. Листай вперёд, я буду рядом.', mate: ['Мат. Конец партии.'], oMate: ['И мат. Тут уже всё.']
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
      brill: 'Жертва, и она работает. Я так делаю с вазами.', better: w => `Лучше так: ${w}.`, start: 'Начало. Листайте. Я буду вздыхать в нужных местах.', mate: ['Мат. Мышь поймана.'], oMate: ['Мат. Вам. Момент молчания. Всё, хватит.']
    }
  });
  const ln = (co, a, b) => { const v = COACHES[co].v[a][b]; return Array.isArray(v) ? D.pick(co, a + b, v) : v; };
  const merit = (co, m) => m && m.length ? cap(D.merText(co, { merits: m })) : '';

  /* Жертва: после хода соперник может забрать лишнее, а ход всё равно лучший и позиция хорошая */
  function sacrifice(fen, u, wb, wa) {
    if (wa < 52 || wb > 97) return false; const c = new Chess(fen), m = mv(c, u); if (c.isGameOver() || c.isCheck() && c.moves().length < 2) return false;
    const got = m.captured ? V[m.captured] : 0, l = loot(c.fen()).filter(x => x.type !== 'p')[0]; if (!l || l.gain - got < 2) return false;
    const was = canFlip(new Chess(fen)) ? loot(flip(fen)) : []; return !was.some(x => x.gain >= l.gain - .5) && l.gain - got >= 2;
  }
  /* Оценка одного хода. b: анализ до хода (multipv от 2), a: после. o.prevLoss: сколько перед этим отдал соперник, o.prevTo: куда он сходил */
  function judge(fen, u, b, a, o = {}) {
    const c = new Chess(fen), only = c.moves().length === 1; mv(c, u); const f2 = c.fen(), end = D.terminal(f2);
    const wb = winp(b.lines[0]), wa = end === 'mate' ? 100 : end === 'draw' ? 50 : 100 - winp(a.lines[0]), same = b.lines[0].pv[0] === u || end === 'mate', loss = same || o.book ? 0 : Math.max(0, wb - wa);
    let cls = end === 'mate' ? 'best' : D.cls(loss, same, b.lines[0], a && a.lines[0], end);
    const mate2 = !same && b.lines[0].mate > 0 && b.lines[0].mate <= 2 && !(a && a.lines[0].mate < 0 && -a.lines[0].mate <= b.lines[0].mate + 1);
    if (mate2 && !BAD.has(cls)) cls = 'inaccuracy';
    /* Партия и так хороша, но мимо прошла целая фигура: об этом коуч скажет прямо */
    let free = null;
    if (!same && !end && !o.book && ['fine', 'good', 'inaccuracy'].includes(cls) && D.val(b.lines[0]) + D.val(a.lines[0]) >= 120) {
      const bm = desc(mv(new Chess(fen), b.lines[0].pv[0])), l = bm.captured && V[bm.captured] >= 3 && loot(fen).find(x => x.sq === bm.to && x.gain >= 2.5);
      if (l) { free = { type: l.type, sq: l.sq }; cls = 'inaccuracy'; }
    }
    if (o.book) cls = 'book';
    else if (!BAD.has(cls) && end !== 'mate' && !only) {
      const gap = b.lines[1] ? (same ? wb - winp(b.lines[1]) : 0) : 0, m = mv(new Chess(fen), u);
      if (sacrifice(fen, u, wb, wa) && loss < 2) cls = 'brill';
      else if (same && gap >= 15 && !(o.prevTo === m.to && o.prevTook) && wa > 25) cls = 'great';
    } else if ((cls === 'mistake' || cls === 'blunder') && o.prevLoss >= 10 && wa >= 40) cls = 'miss';
    const x = BAD.has(cls) ? explain(fen, u, b, a) : null;
    if (cls === 'mistake' && LOSES.has(x.kind) && x.net <= -5) cls = 'blunder'; // отдать ладью или ферзя: всегда зевок
    if ((cls === 'mistake' || cls === 'blunder') && !end && /^missed/.test(x.kind) && D.val(a.lines[0]) <= -150) cls = 'miss'; // мог взять больше, но перевес остался
    return { cls, free, loss, felt: same || o.book ? 0 : end ? loss : D.felt(loss, b.lines[0], a.lines[0]), same, wb, wa, end, x, mer: BAD.has(cls) || end ? [] : merits(fen, u, a && a.lines[0] ? [u, ...a.lines[0].pv] : [u], { prevTook: o.prevTook ? o.prevTo : null }) };
  }
  /* Угроза стороне, которая сейчас ходит: мат в один ход или выгодное взятие */
  function menace(fen) {
    const c = new Chess(fen); if (!canFlip(c)) return null; const f = flip(fen); let q; try { q = new Chess(f); } catch (e) { return null; }
    const m = q.moves({ verbose: true }).find(x => /#/.test(x.san)); if (m) return { k: 'mate', u: D.uci(m), m: desc(m) };
    const l = loot(f).filter(x => x.gain >= 2)[0]; return l ? { k: 'take', u: l.from + l.sq, type: l.type, sq: l.sq, gain: l.gain } : null;
  }
  const LOSES = new Set(['allow_mate1', 'allow_mate', 'moved_into', 'ignored_threat', 'undefended', 'opened_line', 'hanging', 'fork', 'check_then', 'lose_soon', 'promo', 'stalemate', 'draw']);

  /* Слова коуча о ходе игрока прямо в партии */
  /* Название дебюта, его идея и, если есть, чего остерегаться */
  const opened = {};
  function openSay(co, name, mer) {
    const i = D.ideaOf(name), k = co + name; if (opened[k]) return opened[k]; if (!i) return `${name}. ${mer && merit(co, mer) || (co === 'zahar' ? 'Редкая птица, но имя у неё есть.' : 'Редкость. Кто-то не поленился её назвать.')}`; const low = i.risk.charAt(0).toLowerCase() + i.risk.slice(1);
    return opened[k] = `${name}. ${i.idea}${i.risk ? ' ' + (co === 'zahar' ? 'Только помни: ' : 'Но учтите: ') + low : ''}`;
  }
  /* op: { name, fresh }, если этим ходом дебют получил новое имя */
  function onMove(co, j, op) {
    if (j.cls === 'book') return op && op.fresh ? openSay(co, op.name, j.mer) : `${op && op.changed ? op.name + '. ' : ''}${merit(co, j.mer) || ln(co, 'play', 'book')}`;
    if (j.cls === 'mistake' || j.cls === 'blunder' || j.cls === 'miss') {
      const t = LOSES.has(j.x.kind) ? tell(co, j.x, { rule: false }).what : D.line(co, 'ask', D.FAMILY[j.x.kind]);
      return `${ln(co, 'play', 'stop')} ${t}`;
    }
    if (j.free) return COACHES[co].v.play.free({ a: P[j.free.type].a, sq: j.free.sq });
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
      if (j.cls === 'brill') return r.brill;
      if (j.cls === 'great') return D.praiseText(co, { me: desc(mv(new Chess(o.fen), o.u)), kind: 'only' });
      if (j.cls === 'best') return `${L('best')} ${merit(co, j.mer)}`.trim();
      if (j.cls === 'fine') return `${L('fine')} ${merit(co, j.mer)}`.trim();
      if (j.cls === 'good') return `${L('good')} ${merit(co, j.mer)}`.trim();
      if (j.free && !/^missed/.test(j.x.kind)) return COACHES[co].v.play.free({ a: P[j.free.type].a, sq: j.free.sq });
      return tell(co, j.x, { rule: false }).what;
    }
    if (!BAD.has(j.cls)) { if (j.cls === 'best' || j.cls === 'great' || j.cls === 'brill') return `${L('oBest')} ${j.cls === 'best' && !o.self ? merit(co, j.mer) : ''}`.trim(); return L(j.cls === 'fine' ? 'oFine' : 'oGood'); }
    const x = j.x; if (j.cls === 'inaccuracy') return L('oInac');
    const n = x.n && x.n + ' ' + plural(x.n, 'ход', 'хода', 'ходов');
    if (x.kind === 'allow_mate1') return `${L('oBad')} ${cap(say(x.reply))}.`;
    if (x.kind === 'allow_mate') return `${L('oBad')} ${cap(say(x.reply))}, и мат не позже чем через ${n}.`;
    if (x.kind === 'stalemate' || x.kind === 'draw') return `${L('oBad')} Партия сразу ничья.`;
    if (LOSES.has(x.kind) && x.reply && x.loss && x.loss.lost.length) return `${L('oBad')} Теперь ${say(x.reply)}, и ${him} минус ${trade(x.loss, 'n')}.`;
    if (/^missed/.test(x.kind)) return `${L('oMiss')} Было ${say(x.best)}.`;
    return `${L('oBad')} Сильнее было ${say(x.best)}.`;
  }
  Object.assign(D, { CLS, BAD, LOSES, judge, menace, onMove, onReply, comment, openSay, playLine_: ln });
})(globalThis.D);
