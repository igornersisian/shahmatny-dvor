/* Задачи: лента, задача дня, объяснение, почему ход не сработал */
(function (D) {
  'use strict';
  const { U, icon, COACHES, plural, say, cap, mv, desc } = D, { $, $$, esc, btn, tool } = U, S = () => D.S();
  let Z = null; U.puz = () => Z;
  const SIDE = { w: 'Ход белых', b: 'Ход чёрных' }, stale = t => t !== U.token, pick = (k, l) => D.pick(S().coach, 'pz' + k, l);
  const T = {
    zahar: { find: ['Найди сильнейший ход.', 'Тут есть ход, который всё решает.', 'Соперник ошибся. Как наказать?'], mate: n => n === 1 ? 'Мат в один ход.' : `Мат в ${n} хода.`, go: ['Верно. Дальше.', 'Так. Теперь следующий ход.', 'Правильно, продолжай.'], ok: ['Решено.', 'Точно в цель.', 'Вот так и надо.', 'Отлично, задача взята.'], late: ['Решено, хоть и не с первого раза.', 'Дошли до ответа, это главное.'], nomate: w => `Так мата не будет. Соперник отвечает: ${w}.`, weak: w => `Не то. Соперник отвечает: ${w}. Решающего перевеса нет.`, same: 'Ход хороший, но в этой задаче есть ещё сильнее.', free: 'Ход не помогает. Посмотри на шахи и взятия.', tip: w => `Начни с хода ${w.i}.`, show: 'Смотри, как решается.', day: 'Задача дня взята. Завтра будет новая.', off: 'Задачу дня уже решили. Можно повторить или пойти в ленту.', study: 'Рейтинг за эту задачу уже изменился, дальше можно пробовать спокойно.' },
    baron: { find: ['Найдите лучший ход. Я подожду.', 'Соперник ошибся. Воспользуйтесь.', 'Здесь лежит добыча. Где?'], mate: n => n === 1 ? 'Мат в один ход. Уши торчком.' : `Мат в ${n} хода. Без суеты.`, go: ['Верно. Не расслабляйтесь.', 'Так. И дальше?', 'Правильно. Ещё прыжок.'], ok: ['Поймали.', 'Верно. Я почти впечатлён.', 'Чисто сработано.', 'Да. Именно этот ход.'], late: ['Поймали. С нескольких прыжков, но поймали.', 'Ладно, засчитаю. Себе.'], nomate: w => `Мимо, мата не будет. Соперник отвечает: ${w}.`, weak: w => `Мимо. Соперник отвечает: ${w}. И добычи нет.`, same: 'Неплохо. Но здесь есть вкуснее.', free: 'Мимо миски. Сначала шахи, потом взятия.', tip: w => `Пошевелите ${w.i}.`, show: 'Показываю. Один раз.', day: 'Задача дня поймана. Завтра принесут новую.', off: 'Сегодняшнюю вы уже съели. Повторить можно, вкус тот же.', study: 'Рейтинг за неё уже изменился. Дальше пробуйте без страха.' }
  };
  const t = () => T[S().coach], days = n => `${n} ${plural(n, 'день', 'дня', 'дней')}`;
  U.dayLine = s => !s ? '' : `<p class="dayl">${icon('fire')}<span>${s.n === 1 ? 'Первый день серии. Завтра будет второй.' : `${days(s.n)} подряд`}</span></p>`;

  U.screens.puz = (o = {}) => {
    const theme = o.theme === undefined ? (Z && Z.theme) || '' : o.theme, p = o.day ? D.daily() : D.nextPuz(theme, Z && Z.p && Z.p.id); if (!p) { U.go('home'); return; }
    const c = new Chess(p.fen); mv(c, p.opp); Z = { p, theme, day: !!o.day, dk: D.today(), was: !!(o.day && D.pzDone()), k: 0, c: new Chess(p.fen), side: c.turn(), st: 'wait', miss: 0, base: null, line: [] };
    if (Z.day) { const a = D.dayTry(p, Z.dk); if (a) { Z.scored = !!a.scored; Z.d = a.d; Z.miss = a.miss ? 1 : 0; Z.helped = a.helped ? 1 : 0; Z.study = Z.scored && !Z.was; } }
    U.app.innerHTML = U.table({ title: Z.day ? 'Задача дня' : 'Задачи', sub: Z.day ? D.now().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }) : (U.freeLeft && U.freeLeft()) || (theme ? D.THEMES[theme][0] : 'Любые темы') }); $('.table').dataset.need = 236;
    U.mkBoard({ flipped: Z.side === 'b', onMove: tryIt }); U.board.set(p.fen, { still: true }); U.board.allow(null); draw(intro(), Z.was ? 'happy' : ''); start();
  };
  const mates = () => /^m\d/.test(Z.p.t[0]) ? (Z.p.sol.length + 1) / 2 : 0;
  const intro = () => [Z.was ? t().off : Z.study ? t().study : '', `${SIDE[Z.side]}. ${mates() ? t().mate(mates()) : pick('find', t().find)}`];
  async function start() {
    const z = Z, k = U.token; U.engine().then(e => { if (Z === z && !stale(k)) base(); }).catch(() => {}); await U.wait(650); if (stale(k) || Z !== z) return;
    const m = mv(Z.c, Z.p.opp); U.board.set(Z.c.fen(), { last: Z.p.opp }); const s = D.soundOf(m); if (s) D.play(s); Z.st = 'play'; U.board.allow(Z.side); tools();
  }
  /* Анализ позиции нужен только для объяснений, поэтому считается в фоне */
  const at = () => { const c = new Chess(Z.p.fen); mv(c, Z.p.opp); for (let i = 0; i < Z.k; i++) mv(c, Z.p.sol[i]); return c.fen(); };
  const base = () => { const f = at(); if (!Z.base || Z.base.f !== f) Z.base = { f, a: U.engine().then(e => e.analyse(f, { nodes: 300000, multipv: 2, prio: 4 })) }; return Z.base.a; };

  function draw(text, mood = '', extra = '', badge = '') {
    const z = S().pz; Z.said = [text, mood, extra, badge];
    $('#right').innerHTML = `<div class="pzh"><span title="Рейтинг задач">${icon('target')}<b id="pzr">${z.r}</b>${Z.d ? `<i class="${Z.d > 0 ? 'up' : ''}">${Z.d > 0 ? '+' : '−'}${Math.abs(Z.d)}</i>` : ''}</span><span title="Решено подряд">${icon('check')}<b>${z.run}</b><small>подряд</small></span>${Z.day ? '' : `<button type="button" class="pzt" data-act="pzthemes">${esc(Z.theme ? D.THEMES[Z.theme][0] : 'Все темы')}${icon('next')}</button>`}</div><div id="talk">${U.say(text, mood, extra, badge)}</div><div id="panel"></div>`; tools();
  }
  /* Подсказка стоит рейтинга, и это видно до нажатия */
  const cost = () => Z.scored || Z.was ? '' : `<em class="cost" title="Столько снимут с рейтинга">−${D.pzCost(Z.p)}</em>`;
  const tools = () => { const p = $('#panel'); if (!p) return; const on = Z.st === 'play';
    p.innerHTML = Z.st === 'done' ? `<nav class="tools ask">${Z.day ? btn('puz', 'Ещё задачи', 'main') + (rest() ? btn('pzrest', 'Чем кончится') : '') + btn('home', 'Во двор') : btn('puz', 'Следующая', 'main') + (rest() ? btn('pzrest', 'Чем кончится') : '') + btn('pzagain', 'Повторить')}</nav>` : `<nav class="tools">${tool('pztip', 'Подсказка' + cost(), 'bulb', Z.tip ? 'hot' : '', !on)}${tool('pzshow', 'Решение' + cost(), 'eye', '', !on)}${tool('home', 'Во двор', 'back')}</nav>`; };
  /* Первая ошибка, подсказка или показанное решение: задача уже не засчитана как решённая сразу */
  const spoil = () => { if (Z.scored || Z.was) return; Z.scored = true; Z.d = D.pzScore(Z.p, false); if (Z.day) D.dayTry(Z.p, Z.dk, { scored: 1, d: Z.d }); }, mark = o => { if (Z.day && !Z.was) D.dayTry(Z.p, Z.dk, o); };

  async function tryIt(u) {
    if (!Z || Z.st !== 'play') return; const z = Z, k = ++U.token, need = Z.p.sol[Z.k], fen = Z.c.fen(), c = new Chess(fen), m = mv(c, u), at2 = u.slice(2, 4), s = D.soundOf(m); U.board.allow(null); U.board.set(c.fen(), { last: u }); if (s) D.play(s); U.board.marks({}, []);
    if (u === need || c.isCheckmate()) { Z.tip = 0; mv(Z.c, u); Z.k++; Z.line.push(u); U.board.marks({}, [], { [at2]: 'best' }); if (c.isCheckmate() || Z.k >= Z.p.sol.length) return done(c, m); return answer(pick('go', t().go)); }
    Z.st = 'think'; tools(); let r = null, dead = c.isGameOver(); if (!dead) try { r = await D.tryMove(fen, u, await base(), await U.engine()); } catch (e) {} if (stale(k) || Z !== z) return;
    if (r && r.ok) { draw(t().same, 'think'); await U.wait(1100); if (stale(k) || Z !== z) return; return back(fen); }
    spoil(); Z.miss++; mark({ miss: 1 }); D.play('bad'); const x = r && r.x, w = x && x.reply ? say(x.reply) : '', txt = D.puzNo(S().coach, x, mates());
    draw(txt, 'worry'); U.board.marks({}, w ? [[x.replyPv[0], 'bad']] : [], { [at2]: 'mistake' }); await U.wait(2300); if (stale(k) || Z !== z) return; back(fen);
  }
  /* Почему ход не подошёл */
  D.puzNo = (co, x, mate) => x && D.LOSES.has(x.kind) ? D.tell(co, x, { rule: false }).what : x && x.reply ? T[co][mate ? 'nomate' : 'weak'](say(x.reply)) : T[co].free;
  const back = fen => { U.board.set(fen, { last: Z.k ? Z.p.sol[Z.k - 1] : Z.p.opp }); Z.st = 'play'; U.board.allow(Z.side); tools(); };
  async function answer(txt, show) { // ответ соперника по решению
    const z = Z, k = U.token, u = Z.p.sol[Z.k]; Z.st = 'wait'; if (txt) draw(txt, 'happy'); await U.wait(show ? 750 : 620); if (stale(k) || Z !== z) return; const m = mv(Z.c, u); Z.k++; Z.line.push(u); U.board.set(Z.c.fen(), { last: u }); const s = D.soundOf(m); if (s) D.play(s); if (show) return; Z.st = 'play'; U.board.allow(Z.side); tools(); base();
  }
  /* Почему решение работает. Мат: весь путь словами. Выигрыш: причина первого хода, если она видна, и что в итоге */
  const SOFT = new Set(['center', 'develop', 'check', 'plan', 'save', 'guard', 'space', 'tempo', 'dbl', 'opens', 'hitpawn', 'pawntrade', 'solid', 'step', 'centre', 'ncentre', 'route', 'makeway']);
  /* played: что игрок сыграл на самом деле. Мат бывает не тот, что записан в решении, и рассказывать надо о сыгранном */
  D.puzWhy = (co, p, played) => {
    if (played && played.join() !== p.sol.join()) { const c = new Chess(p.fen); mv(c, p.opp); const l = played.map(u => say(desc(mv(c, u)))); if (c.isCheckmate()) return { rule: '', txt: `${cap(l.join(', '))}.` }; }
    const c = new Chess(p.fen); mv(c, p.opp); const f = c.fen(), th = p.t.find(x => !/^(combo|end|m\d)$/.test(x)), n = p.sol.length, line = p.sol.map(u => say(desc(mv(c, u)))), rule = th ? `${D.THEMES[th][0]}: ${D.THEMES[th][1].charAt(0).toLowerCase() + D.THEMES[th][1].slice(1)}.` : '';
    if (/^m\d/.test(p.t[0])) return { rule, txt: `${cap(line.join(', '))}.` };
    const all = [...p.sol, ...p.cont]; let end = n; p.cont.forEach(u => { const m = mv(c, u); if (m.captured || m.promotion) end = line.length + 1; line.push(say(desc(m))); }); if (c.isCheckmate()) return { rule, txt: `${cap(line.join(', '))}.` };
    const c1 = new Chess(f), t2 = (mv(c1, p.sol[0]), th === 'fork' ? D.targets(c1, p.sol[0].slice(2, 4)) : []), both = t2.length > 1 ? `под ударом сразу ${t2.slice(0, 2).map(x => D.P[x.type].n + ' ' + x.sq).join(' и ')}.` : '';
    const r = D.run(f, all), q = queen(r), w = D.cancel(r.took, q ? q.gave : r.gave), later = end >= 7, l = D.merits(f, all[0], all)[0], why = l && l.w >= D.WEAK && !SOFT.has(l.k) ? D.whyText(co, [l]) : both, won = q && q.live ? 'новый ферзь' : r.diff >= 1 && w.lost.length ? `плюс ${D.trade(w, 'n')}` : '', plus = !won ? '' : later ? `Через ${U.moves(Math.ceil(end / 2) - 1)} будет ${won}.` : `В итоге ${won}.`;
    return { rule, txt: `${cap(line[0])}${why ? ': ' + why : '.'}${end > 1 && end < 7 && !(l && l.free) ? ` Дальше ${line.slice(1, end).join(', ')}.` : ''}${plus && !(l && l.free && all.length === 1) ? ' ' + plus : ''}`.replace('..', '.') };
  };
  /* Новый ферзь считается, только если дожил до конца размена. Забрали его, значит потеряна одна пешка */
  const queen = r => { let sq = null, live = false, n = 0; const gave = []; for (const { m, mine } of r.ev) { if (mine) { if (m.promotion) { sq = m.to; live = true; n++; } else if (sq === m.from) sq = m.to; continue; } if (m.captured) { if (live && m.to === sq) { gave.push('p'); live = false; sq = null; } else gave.push(m.captured); } } return n ? { live, gave } : null; };
  const reason = () => D.puzWhy(S().coach, Z.p, Z.shown ? null : Z.line), rule = r => r.rule ? `<p class="rule">${r.rule}</p>` : '';
  function done(c, m) {
    const clean = !Z.miss && !Z.helped; if (!Z.scored && !Z.was) { Z.scored = true; Z.d = D.pzScore(Z.p, true); } mark({ scored: 1, d: Z.d, done: 1 }); const first = Z.day && !D.pzDone(Z.dk); if (first) { S().pz.day[Z.dk] = clean ? 1 : 2; const ks = Object.keys(S().pz.day).sort(); while (ks.length > 40) delete S().pz.day[ks.shift()]; D.save(); } const day = D.markDay(); end(clean ? 'ok' : 'late', day, first); D.play('good');
  }
  function end(k, day, first) {
    const r = reason(); Z.st = 'done'; Z.end = [k, null, first]; U.board.allow(null);
    draw([[pick(k, t()[k]), r.txt].filter(Boolean).join(' '), first && r.txt.length < 60 ? t().day : ''], k === 'ok' ? 'proud' : 'happy', rule(r) + U.dayLine(day), k === 'ok' ? 'best' : '');
  }
  async function show() {
    if (Z.st !== 'play') return; spoil(); Z.helped = Z.shown = 1; mark({ helped: 1 }); const z = Z, k = ++U.token; Z.st = 'wait'; U.board.allow(null); draw(t().show, 'think');
    while (Z.k < Z.p.sol.length) { await U.wait(800); if (stale(k) || Z !== z) return; const u = Z.p.sol[Z.k], m = mv(Z.c, u); Z.k++; U.board.set(Z.c.fen(), { last: u }); const s = D.soundOf(m); if (s) D.play(s); }
    await U.wait(500); if (stale(k) || Z !== z) return; const r = reason(); Z.st = 'done'; draw([r.txt || t().show], '', rule(r));
  }
  /* Засчитали после первого хода, а выигрыш виден только потом: доигрываем до него на доске */
  const rest = () => { const p = Z.p; return p.cont.length > 0 && !Z.c.isCheckmate() && Z.c.fen().split(' ')[0] === endOf(p); };
  const endOf = p => { const c = new Chess(p.fen); mv(c, p.opp); p.sol.forEach(u => mv(c, u)); return c.fen().split(' ')[0]; };
  async function restPlay() {
    if (!Z || Z.st !== 'done' || Z.run) return; const z = Z, k = ++U.token, c = new Chess(Z.c.fen()), r = reason(), won = r.txt.match(/(?:В итоге|будет) ([^.]+)\.$/); Z.run = 1; $$('#panel button').forEach(b => { b.disabled = true; }); U.board.set(c.fen(), { last: Z.p.sol.at(-1) });
    for (const u of z.p.cont) { await U.wait(900); if (stale(k) || Z !== z) return; const m = mv(c, u); U.board.set(c.fen(), { last: u }); const s = D.soundOf(m); if (s) D.play(s); const e = $('#talk'); if (e) e.innerHTML = U.say(`${cap(say(desc(m)))}.`, m.color === z.side ? 'happy' : ''); }
    await U.wait(700); if (stale(k) || Z !== z) return; z.run = 0; draw([c.isCheckmate() ? 'И это мат.' : won ? `Вот и ${won[1]}.` : r.txt], 'happy', rule(r));
  }
  function tip() {
    if (Z.st !== 'play') return; spoil(); Z.helped = 1; mark({ helped: 1 }); const u = Z.p.sol[Z.k], pc = Z.c.get(u.slice(0, 2)); Z.tip = 1; draw(t().tip({ i: D.P[pc.type].i }), 'think'); U.board.marks({ [u.slice(0, 2)]: 'hint' }, []);
  }
  function sheet() {
    const all = D.puzzles(), seen = new Set(S().pz.seen), due = D.due().length, row = (k, n, sub, a, b) => `<button type="button" role="radio" aria-checked="${(Z ? Z.theme : '') === k}" data-act="pztheme:${k}"><span><b>${n}</b><small>${sub}</small></span><i>${a} из ${b}</i></button>`;
    U.sheet(`<h2>Темы</h2><div class="ths" role="radiogroup" aria-label="Тема">${row('', 'Все темы', 'Сложность подстраивается под тебя', all.filter(p => seen.has(p.id)).length, all.length)}${Object.entries(D.THEMES).map(([k, [n, s]]) => { const l = all.filter(p => p.t.includes(k)); return l.length > 4 ? row(k, n, s, l.filter(p => seen.has(p.id)).length, l.length) : ''; }).join('')}</div>${due ? `<div class="acts big">${btn('train', `Свои ошибки: ${due}`, '', 'target')}</div>` : ''}`);
  }
  U.puzSwap = () => { if (!Z || !Z.said) return; if (Z.st === 'done' && Z.end) { end(...Z.end); } else draw(Z.k || Z.miss ? pick('find', t().find) : intro()); };
  Object.assign(U.A, { puz: () => U.go('puz', {}), daily: () => U.go('puz', { day: 1 }), pztip: tip, pzshow: show, pzrest: restPlay, pzthemes: sheet, pztheme: k => { U.close(); U.go('puz', { theme: k === undefined || typeof k !== 'string' ? '' : k }); },
    pzagain: () => { const p = Z.p, z = Z; U.token++; Z = { ...z, k: 0, c: new Chess(p.fen), st: 'wait', miss: 0, scored: true, helped: 0, shown: 0, tip: 0, d: 0, end: null, line: [], run: 0 }; U.board.set(p.fen, { still: true }); U.board.allow(null); draw(intro()); start(); } });
})(globalThis.D);
