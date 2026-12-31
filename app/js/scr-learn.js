/* Уроки: дебюты ход за ходом и окончания против точной защиты */
(function (D) {
  'use strict';
  const { U, icon, plural, say, cap, mv, desc, uci } = D, { $, esc, btn, tool } = U, S = () => D.S(), stale = t => t !== U.token;
  /* Тексты уроков написаны на «ты». Барон говорит на «вы» */
  const VERBS = 'Займи|Выведи|Поставь|Подготовь|Защити|Спрячь|Напади|Отойди|Сделай|Ударь|Забери|Разменяй|Прикрой|Предложи|Добавь|Свяжи|Открой|Строй|Подопри|Начни|Ответь|Борись|Пускай|Бей|Отведи|Уведи|Дай|Останови|Укрепи|Перекрой|Прогони|Отдай|Играй|Затягивай|Готовь|Оставь|Встань|Держи|Проведи|Подведи|Отрежь|Двигай|Посмотри|Попробуй|Вспомни|Верни|Возьми|Подойди|Доведи|Веди|Двинь|Спаси|Заметь|Проверяй'.split('|');
  const RX = new RegExp('(^|[^а-яё])(' + VERBS.map(v => `[${v[0]}${v[0].toLowerCase()}]${v.slice(1)}`).join('|') + ')(?![а-яё])', 'g');
  const polite = D.polite = (s, co = S().coach) => co === 'zahar' ? s : s.replace(RX, (x, a, b) => a + (/сь$/.test(b) ? b.slice(0, -1) + 'есь' : b + 'те')).replace(/борисьте|боритесьте/gi, 'боритесь').replace(/([Мм])еняйся/g, '$1еняйтесь').replace(/([Зз])акройся/g, '$1акройтесь').replace(/ за тобой/g, ' за вами').replace(/ тебя /g, ' вас ').replace(/(^|[ .])твой /g, '$1ваш ').replace(/Твой /g, 'Ваш ').replace(/ тебе/g, ' вам').replace(/ тебя/g, ' вас').replace(/ твоего /g, ' вашего ');
  const done = id => S().learn[id] || 0;

  /* ---------- Список ---------- */
  const sample = { rr: '8/8/8/3k4/8/8/R7/1R2K3 w - - 0 1', q: '8/8/8/3k4/8/8/8/3QK3 w - - 0 1', r: '8/8/8/3k4/8/8/8/R3K3 w - - 0 1', p: '8/8/8/3k4/8/3K4/4P3/8 w - - 0 1' };
  const endFen = o => { const c = new Chess(); for (const [s] of o.m) c.move(s); return c.fen(); };
  const row = (act, fen, flip, n, s, mark) => `<button type="button" class="les${mark && !/^Шаг/.test(mark) ? ' ok' : ''}" data-act="${act}">${U.mini8(fen, flip)}<span><b>${n}</b><small>${s}</small>${mark ? `<small class="mk">${/^Шаг/.test(mark) ? '' : icon('check')}${mark}</small>` : ''}</span>${icon('next')}</button>`;
  U.screens.learn = () => {
    const op = c => D.OPENS.filter(o => o.c === c).map(o => row('open_:' + o.id, endFen(o), c === 'b', o.n, o.s, done(o.id) === 2 ? 'Пройден по памяти' : done(o.id) ? 'Пройден с коучем' : '')).join('');
    U.app.innerHTML = `<main class="learn"><header class="bar">${U.round('home', 'Во двор', 'back')}<div class="ttl"><b>Уроки</b></div>${U.round('settings', 'Настройки', 'gear')}</header><div class="wrap"><section><h2>С нуля</h2><div class="lss">${row('basics', '8/8/8/3N4/8/8/8/8 w - - 0 1', false, 'Как ходят фигуры', 'Ладья, конь, пешка, шах, мат и рокировка', done('basics') ? 'Пройдено' : S().basics ? `Шаг ${S().basics + 1} из ${D.BASICS.length}` : '')}</div></section><section><h2>Окончания</h2><p class="muted sm">Играешь против точной защиты, коуч подсказывает.</p><div class="lss">${D.ENDS.map(e => row('drill:' + e.id, sample[e.id], false, e.n, e.s, done(e.id) ? `Лучший результат: ${U.moves(done(e.id))}` : '')).join('')}</div></section><section><h2>Дебюты за белых</h2><div class="lss">${op('w')}</div></section><section><h2>Дебюты за чёрных</h2><div class="lss">${op('b')}</div></section></div></main><div id="sheet"></div>`;
  };

  /* ---------- Дебют ---------- */
  let O = null, E = null; U.lesson = () => U.view === 'drill' ? E : O;
  const V = () => S().coach === 'zahar' ? { hi: 'Пройдём по ходам. Я говорю, зачем, ты ходишь.', no: 'В этом дебюте сейчас другой ход.', look: 'Смотри на подсвеченную фигуру.', mem: 'Теперь по памяти, без моих слов. Твой ход.', yes: ['Верно.', 'Так.', 'Помнишь, хорошо.', 'Правильно.'], end: 'Урок пройден.', clean: 'По памяти и без ошибок. Дебют твой.', slip: n => `Дошли до конца, ошибок: ${n}. Ещё разок, и запомнится.` }
    : { hi: 'Пройдём по ходам. Я объясняю, вы ходите. Удобно.', no: 'Нет. Здесь ходят иначе.', look: 'Подсказываю: фигура подсвечена.', mem: 'А теперь сами. Я закрою глаза. Почти.', yes: ['Верно.', 'Так.', 'Помните. Надо же.', 'Правильно.'], end: 'Урок окончен. Вы ещё здесь, это похвально.', clean: 'По памяти, без единой ошибки. Я мурлыкнул. Один раз.', slip: n => `Дошли. Ошибок: ${n}. Ещё круг, и будет чисто.` };
  U.screens.open_ = id => {
    const l = D.OPENS.find(x => x.id === id) || D.OPENS[0], c = new Chess(), sans = l.m.map(([s]) => c.move(s)), last = O && O.l === l ? O.mem : false; O = { l, u: sans.map(uci), san: sans.map(m => m.san), k: 0, bad: 0, mem: last, st: 'wait', c: new Chess() };
    U.app.innerHTML = U.table({ title: l.n, sub: O.mem ? 'По памяти' : 'Урок с коучем', back: 'learn' }); $('.table').dataset.need = 250; $('.table').classList.add('lesn'); U.mkBoard({ flipped: l.c === 'b', onMove: openMove }); U.board.set(O.c.fen(), { still: true }); U.board.allow(null);
    paintO([O.mem ? V().mem : V().hi]); stepO(true);
  };
  function paintO(text, mood = '', extra = '', badge = '') {
    O.said = [text, mood, extra, badge]; $('#right').innerHTML = `<div id="talk">${U.say(text, mood, extra, badge)}</div><div class="moves" id="moves" aria-label="Ходы урока">${U.list(O.san.slice(0, O.k), O.k).replace(/data-act="ply:\d+"/g, 'disabled')}</div><div id="panel">${O.st === 'done' ? `<div class="acts big">${btn('omem', O.mem ? 'Ещё раз' : 'По памяти', 'main', 'retry')}${btn('oplay', 'Сыграть партию')}</div>` : `<nav class="tools">${tool('otip', 'Показать ход', 'bulb', '', O.st !== 'play')}${tool('oback', 'Сначала', 'first', '', O.k < 1)}${tool('omem', 'По памяти', 'eye', O.mem ? 'hot' : '')}</nav>`}</div>`; U.scrollList();
  }
  const own = () => O.c.turn() === O.l.c;
  /* Чужие ходы делаются сами, перед своим коуч говорит, что и зачем */
  async function stepO(first) {
    const o = O, t = U.token; let said = first ? [V()[o.mem ? 'mem' : 'hi']] : []; if (first && !own()) await U.wait(900); if (stale(t) || O !== o) return;
    if (o.k < o.u.length && !own()) { const w = o.l.m[o.k][1]; if (!first) await U.wait(520); if (stale(t) || O !== o) return; const m = mv(o.c, o.u[o.k]); o.k++; U.board.set(o.c.fen(), { last: o.u[o.k - 1] }); const s = D.soundOf(m); if (s) D.play(s); if (!o.mem) said = [polite(w)]; }
    if (o.k >= o.u.length) return endO(); o.st = 'play'; U.board.allow(o.l.c); o.now = o.mem ? (first ? said : [D.pick(S().coach, 'oyes', V().yes)]) : [...said, polite(o.l.m[o.k][1])]; paintO(o.now, o.mem && !first ? 'happy' : '');
  }
  async function openMove(u) {
    const o = O; if (o.st !== 'play') return; const t = ++U.token, c = new Chess(o.c.fen()), m = mv(c, u); U.board.allow(null); U.board.marks({}, []); U.board.set(c.fen(), { last: u });
    if (u === o.u[o.k]) { const s = D.soundOf(m); if (s) D.play(s); mv(o.c, u); o.k++; o.st = 'wait'; U.board.marks({}, [], { [u.slice(2, 4)]: 'best' }); if (o.k >= o.u.length) { await U.wait(500); if (stale(t) || O !== o) return; return endO(); } return stepO(); }
    o.bad++; D.play('bad'); o.st = 'wait'; paintO([V().no, o.mem ? V().look : polite(o.l.m[o.k][1])], 'think'); await U.wait(850); if (stale(t) || O !== o) return; U.board.set(o.c.fen(), { last: o.k ? o.u[o.k - 1] : null }); U.board.marks({ [o.u[o.k].slice(0, 2)]: 'hint' }, []); o.st = 'play'; U.board.allow(o.l.c); paintO([V().no, o.mem ? V().look : polite(o.l.m[o.k][1])], 'think');
  }
  function endO() {
    const o = O, clean = o.mem && !o.bad; o.st = 'done'; U.board.allow(null); S().learn[o.l.id] = Math.max(done(o.l.id), clean ? 2 : 1); D.save(); const day = D.markDay(); D.play('good'); paintO([o.mem ? clean ? V().clean : V().slip(o.bad) : V().end, polite(o.l.e)], clean ? 'proud' : 'happy', U.dayLine(day));
  }
  function playO() {
    const o = O, b = U.next(), go = () => U.playAt({ mode: 'bot', bot: b.id, tc: '0', fresh: 1 }, o.l.c, null, o.u.slice());
    if (U.saved(b.id)) { O.go = go; U.sheet(`<h2>Начать новую партию?</h2><p>${esc(b.name)}: прошлая партия не доиграна. Новая её заменит.</p><div class="acts big">${btn('oplay2', 'Играть', 'main')}${btn('close', 'Отмена')}</div>`); } else go();
  }

  /* ---------- Окончания ---------- */
  const R = n => Math.random() * n | 0, SQ = i => 'abcdefgh'[i & 7] + ((i >> 3) + 1), far = (a, b) => Math.max(Math.abs((a & 7) - (b & 7)), Math.abs((a >> 3) - (b >> 3)));
  const fenOf = (list, side = 'w') => { const b = Array(64).fill(''); for (const [p, s] of list) b[s] = p; let f = ''; for (let y = 7; y >= 0; y--) { let n = 0; for (let x = 0; x < 8; x++) { const p = b[y * 8 + x]; if (p) { f += (n || '') + p; n = 0; } else n++; } f += (n || '') + (y ? '/' : ''); } return `${f} ${side} - - 0 1`; };
  const RANGE = { q: [13, 19], r: [21, 31], p: [11, 27] };
  /* Новая позиция: выигранная, но не в пару ходов */
  function deal(id) {
    for (;;) {
      const bk = id === 'p' ? R(64) : [18, 19, 20, 21, 26, 27, 28, 29, 34, 35, 36, 37, 42, 43, 44, 45][R(16)], wk = R(64); if (far(bk, wk) < 2) continue;
      if (id === 'rr') { const a = R(64), b = R(64); if (new Set([a, b, wk, bk]).size < 4 || far(a, bk) < 3 || far(b, bk) < 3 || a >> 3 === bk >> 3 || b >> 3 === bk >> 3 || (a & 7) === (bk & 7) || (b & 7) === (bk & 7) || far(bk, wk) < 3) continue; return fenOf([['K', wk], ['R', a], ['R', b], ['k', bk]]); }
      const x = id === 'p' ? 8 + R(32) : R(64); if (x === wk || x === bk) continue; const v = D.tb.solve(id).W[wk << 12 | x << 6 | bk]; if (!v || v - 1 < RANGE[id][0] || v - 1 > RANGE[id][1]) continue; const f = fenOf([['K', wk], [id.toUpperCase(), x], ['k', bk]]);
      if (id === 'p' && new Chess(f).moves({ verbose: true }).filter(m => dist(after(f, uci(m))) != null).length > 3) continue; // пешка, которую можно просто толкать, ничему не учит
      return f;
    }
  }
  const after = (f, u) => { const c = new Chess(f); mv(c, u); return c.fen(); }, dist = f => D.tb.look(f), full = d => Math.ceil(d / 2);
  const engine = async (f, n) => (await (await U.engine()).analyse(f, { nodes: n, multipv: 1, prio: 6 })).lines[0];
  /* Сильнейший ход за белых и самая упорная защита за чёрных */
  function best(f) { let b = null; for (const m of new Chess(f).moves({ verbose: true })) { if (m.promotion && m.promotion !== 'q') continue; const u = uci(m), g = after(f, u); const d = m.promotion ? safeQueen(g) ? 0 : null : new Chess(g).isStalemate() ? null : dist(g); if (d != null && (!b || d < b.d)) b = { u, d }; } return b; }
  function defend(f) { const l = new Chess(f).moves({ verbose: true }).map(m => ({ u: uci(m), d: dist(after(f, uci(m))) })), top = Math.max(...l.map(x => x.d == null ? 999 : x.d)), z = l.filter(x => (x.d == null ? 999 : x.d) === top); return z[R(z.length)].u; }
  const safeQueen = f => !new Chess(f).moves({ verbose: true }).some(m => m.captured) && !new Chess(f).isStalemate();

  /* Смысл хода белых словами: только то, что видно на доске */
  function why(f, u) {
    const c = new Chess(f), m = mv(c, u), l = D.pieces(c), bk = l.find(p => p.type === 'k' && p.color === 'b').square, wk = l.find(p => p.type === 'k' && p.color === 'w').square, kn = new Chess(f), i = s => 'abcdefgh'.indexOf(s[0]) + (+s[1] - 1) * 8, room = x => x.moves().length; if (c.isCheckmate()) return 'Это мат.';
    const hit = kn.attackers && kn.attackers(m.from, 'b').length > 0 && m.piece !== 'k', dx = Math.abs(i(wk) % 8 - i(bk) % 8), dy = Math.abs((i(wk) >> 3) - (i(bk) >> 3)), opp = dx === 0 && dy === 2 || dy === 0 && dx === 2;
    if (E.e.id === 'p') { if (m.promotion) return 'Пешка дошла.'; if (m.piece === 'p') return 'Теперь можно двинуть пешку: король соперника не успевает.'; const pw = l.find(p => p.type === 'p').square; return opp ? 'Короли друг против друга, и ходить чужому: ему придётся уступить дорогу.' : +wk[1] > +pw[1] ? 'Король идёт впереди пешки и расчищает ей дорогу.' : 'Король спешит к своей пешке.'; }
    if (hit) return `${m.piece === 'q' ? 'Ферзь' : 'Ладья'} под боем, поэтому уходит подальше.`;
    if (m.piece === 'k') return opp ? 'Короли встали друг против друга. Теперь шах отгонит чужого к краю.' : 'Король подходит ближе: без него мата не поставить.';
    if (m.piece === 'q') return `Ферзь отнимает поля: у чужого короля осталось ходов: ${room(c)}.`;
    if (/\+/.test(m.san)) return E.e.id === 'rr' ? 'Шах на соседней линии, вторая ладья не пускает назад.' : (o => o ? 'Короли друг против друга, и шах сбоку отгоняет чужого на линию дальше.' : 'Шах, и королю приходится уйти с этой линии.')(opp);
    return E.e.id === 'rr' ? 'Ладья занимает линию, и королю её не перейти.' : `Ладья на ${m.to} держит линию, король соперника её не перейдёт.`;
  }
  const W = () => S().coach === 'zahar' ? { hi: e => `${e.goal}. ${e.t[0]}`, pat: 'Пат: королю некуда ходить, а шаха нет. Это ничья. Оставляй ему хотя бы одно поле.', hang: (p, k) => `${p} рядом с чужим королём, и ${k === 'q' ? 'его' : 'её'} никто не защищает.`, bare: 'Забрали. Остались одни короли, это ничья.', lost1: 'Забрали. С одной ладьёй лесенки не построить.', lostq: 'Новый ферзь стоит под боем, и его сразу заберут. Сначала подведи короля.',
      pawnopp: 'Пешка пошла раньше времени. Теперь короли друг против друга, и уступать дорогу придётся тебе.', pawnfront: 'Пешка ушла вперёд, а король отстал. Чужой король встаёт прямо перед ней.', pawn: 'Пешка ушла вперёд, а король отстал. Чужой король успевает.', far: 'Король ушёл от пешки, и чужой король до неё добирается.', opp: 'Не то поле. Соперник встаёт напротив твоего короля, и уступать дорогу приходится тебе.', front: 'Король пошёл не туда, и чужой король успел встать перед пешкой.', late2: 'Король пошёл не туда. Теперь чужой король успевает к пешке.',
      epat: 'Ходить чёрному королю некуда, а шаха нет. Это пат, ничья.', etaken: 'Пешку забрали. Остались одни короли, это ничья.', estuck: 'Чужой король стоит на дороге, и прогнать его нечем. Ничья.', hpawn: 'Ещё раз. Пешка подождёт: сначала король выходит вперёд.', hking: 'Ещё раз. Найди поле, где короли встанут друг против друга, а ходить будет чёрным.', hpat: 'Ещё раз. Следи, чтобы у чужого короля оставалось поле.', hhang: 'Ещё раз. Держи фигуру подальше от чужого короля или рядом со своим.', hnear: 'Ещё раз. Король держится рядом с пешкой и идёт впереди неё.', hgo: 'Ещё раз. Здесь пешка уже успевает сама.', late: 'Ходы вышли.', win: n => `Готово, на это ушло ${U.moves(n)}.`, exact: 'Точнее не бывает.', bestn: n => `При точной игре хватало ${n}.`, slow: ['Можно было быстрее.', 'Ход не портит, но время теряет.'], ok: ['Так.', 'Хорошо.', 'Верно.', 'Правильно.'] }
    : { hi: e => polite(`${e.goal}. ${e.t[0]}`), pat: 'Пат. Мышь жива, вы без ужина. Оставляйте ей хотя бы одно поле.', hang: (p, k) => `${p} под самой лапой чужого короля, и ${k === 'q' ? 'его' : 'её'} никто не защищает.`, bare: 'Съели. Остались одни короли, это ничья.', lost1: 'Съели. С одной ладьёй лесенки не построить.', lostq: 'Новый ферзь стоит под боем, его сразу съедят. Сначала подведите короля.',
      pawnopp: 'Пешка поспешила. Теперь короли друг против друга, и уступать дорогу придётся вам.', pawnfront: 'Пешка убежала, король отстал. Чужой король ложится прямо перед ней.', pawn: 'Пешка убежала, король отстал. Чужой король успевает.', far: 'Король ушёл от пешки, и чужой король до неё добирается.', opp: 'Не то поле. Соперник встаёт напротив вашего короля, и уступать дорогу приходится вам.', front: 'Король пошёл не туда, и чужой король успел лечь перед пешкой.', late2: 'Король пошёл не туда. Теперь чужой король успевает к пешке.',
      epat: 'Ходить чёрному королю некуда, а шаха нет. Это пат, ничья.', etaken: 'Пешку съели. Остались одни короли, это ничья.', estuck: 'Чужой король лежит на дороге, и согнать его нечем. Ничья.', hpawn: 'Ещё раз. Пешка подождёт: сначала король выходит вперёд.', hking: 'Ещё раз. Найдите поле, где короли встанут друг против друга, а ходить будет чёрным.', hpat: 'Ещё раз. Следите, чтобы у чужого короля оставалось поле.', hhang: 'Ещё раз. Держите фигуру подальше от чужого короля или рядом со своим.', hnear: 'Ещё раз. Король держится рядом с пешкой и идёт впереди неё.', hgo: 'Ещё раз. Здесь пешка уже успевает сама.', late: 'Ходы кончились. Я успел поспать.', win: n => `Поймали за ${U.moves(n)}.`, exact: 'Безупречно. Мне нечего добавить, и это обидно.', bestn: n => `При точной игре хватало ${n}.`, slow: ['Можно было быстрее. Я не тороплю. Почти.', 'Круг почёта. Можно короче.'], ok: ['Так.', 'Верно.', 'Хорошо.', 'Продолжайте.'] };

  U.screens.drill = id => {
    const e = D.ENDS.find(x => x.id === id) || D.ENDS[0]; E = { e, st: 'wait' };
    U.app.innerHTML = U.table({ title: e.n, sub: `Не больше ${e.lim} ходов`, back: 'learn' }); $('.table').dataset.need = 236; $('.table').classList.add('lesn'); U.mkBoard({ onMove: drillMove }); done(e.id) && (S().demo || {})[e.id] ? fresh() : demo(); // показ нужен и тем, кто выигрывал ещё до него
  };
  async function fresh() {
    U.token++; const f = deal(E.e.id), d = E.e.id === 'rr' ? null : dist(f); Object.assign(E, { fen: f, d0: d, n: 0, hist: [], slip: null, told: [], st: 'play', from: f, again: null, hint: null }); U.board.set(f, { still: true }); U.board.marks({}, []); U.board.allow('w'); paintE([W().hi(E.e), D.pick(S().coach, 'etip', [polite(E.e.t[1]), ''])]);
    if (E.e.id === 'rr') { const x = E, l = await engine(f, 300000).catch(() => null); if (E === x && x.from === f && l && l.mate > 0) x.d0 = l.mate * 2 - 1; }
  }
  function paintE(text, mood = '', extra = '', badge = '') {
    E.said = [text, mood, extra, badge]; const left = E.e.id === 'rr' || E.st !== 'play' ? null : dist(E.fen);
    $('#right').innerHTML = `<div class="pzh"><span>${icon('clock')}<b>${E.n}</b><small>из ${E.e.lim} ходов</small></span>${left ? `<span>${icon('target')}<small>при точной игре ещё</small><b>${full(left)}</b></span>` : ''}</div><div id="talk">${U.say(text, mood, extra, badge)}</div><div id="panel">${E.st === 'win' ? `<div class="acts big">${btn('enew', 'Новая позиция', 'main', 'play')}${btn('learn', 'К урокам')}</div>` : E.st === 'fail' ? `<div class="acts big">${btn('eback', 'Вернуть ход', 'main', 'undo')}${E.again ? btn('eagain', 'Ещё раз') : ''}${btn('enew', E.again ? 'Другая' : 'Новая позиция')}</div>` : `<nav class="tools">${tool('etip', 'Подсказка', 'bulb', '', E.st !== 'play')}${tool('eback', 'Вернуть', 'undo', '', !E.hist.length || E.st !== 'play')}${tool('edemo', 'Показ', 'eye')}${tool('enew', 'Другая', 'retry')}</nav>`}</div>`;
  }
  /* ---------- Показ перед игрой ---------- */
  /* Шаги показа: сцена ставит позицию и говорит, что будет, дальше каждый ход сам. Время шага зависит от длины слов */
  const steps = e => e.demo.flatMap(z => { const c = new Chess(z.f), l = [{ z, f: z.f, t: z.t }]; for (const [san, t] of z.m) { const m = c.move(san); l.push({ z, f: c.fen(), u: uci(m), s: D.soundOf(m), t, w: m.color === 'w', end: c.isStalemate() ? 'pat' : '' }); } l.at(-1).last = 1; return l; });
  const pace = (x, nx) => x.last ? 2200 + (x.t || '').length * 45 : x.t ? 1300 + x.t.length * 48 : 950;
  async function demo(at = 0, pause = false) {
    const x = E, t = ++U.token, l = x.steps || (x.steps = steps(x.e)); (S().demo ||= {})[x.e.id] = 1; D.save(); x.st = 'demo'; x.pause = pause; x.again = null; U.board.allow(null);
    for (x.k = at; x.k < l.length; x.k++) {
      const p = l[x.k]; stepAt(p); x.skip = false; for (let left = pace(p); left > 0 && !x.skip; left -= x.pause ? 0 : 100) { await U.wait(100); if (stale(t) || E !== x) return; }
    }
    x.k = l.length - 1; x.over = true; paintD();
  }
  function stepAt(p) {
    if (!p.u) U.board.set(p.f, { still: true }); else { U.board.set(p.f, { last: p.u, arrows: [[p.u, p.z.bad ? (p.w ? 'bad' : 'warn') : p.w ? 'good' : 'warn']] }); if (p.s) D.play(p.s); if (p.end === 'pat') pat(p.f); }
    E.over = false; if (p.t) E.cap = polite(p.t); paintD();
  }
  function paintD() {
    const p = E.steps[E.k], bad = p.z.bad, end = E.over; $('#right').innerHTML = `<div class="pzh dmo${bad ? ' bad' : ''}"><span>${icon(bad ? 'close' : 'check')}<b>${p.z.h}</b></span><span class="dots" aria-hidden="true">${E.e.demo.map(z => `<i class="${z === p.z ? 'on' : ''}"></i>`).join('')}</span></div><div id="talk">${U.say([E.cap], bad ? p.last ? 'shocked' : 'worry' : p.last ? 'proud' : '')}</div><div id="panel"><nav class="tools mix">${tool('dfirst', 'Сначала', 'first', '', E.k < 1)}${tool('dprev', 'Назад', 'back', '', E.k < 1)}${tool('dpause', E.pause ? 'Дальше' : 'Пауза', E.pause ? 'play' : 'pause', '', end)}${tool('dnext', 'Вперёд', 'next', '', end)}<button type="button" class="btn main" data-act="enew">${end ? 'Играть' : 'К игре'}</button></nav></div>`;
  }
  /* Пат: показать отнятые поля вокруг короля */
  function pat(f) { const c = new Chess(f), k = D.pieces(c).find(p => p.type === 'k' && p.color === c.turn()).square, hl = {}; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const x = 'abcdefgh'[k.charCodeAt(0) - 97 + a], y = +k[1] + b; if ((a || b) && x && y > 0 && y < 9) hl[x + y] = 'warn'; } U.board.marks(hl, []); }
  /* Перемотка: слова берём от ближайшего шага, где они были */
  const demoAt = (k, pause) => { let q = k = Math.max(0, k); while (q > 0 && !E.steps[q].t && E.steps[q].u) q--; E.cap = polite(E.steps[q].t || ''); demo(k, pause); };

  /* ---------- Ход упустил выигрыш ---------- */
  const fail = (txt, m) => { E.st = 'fail'; D.play('bad'); U.board.allow(null); if (m) U.board.marks({}, m.reply ? [[m.reply, 'bad']] : [], { [m.to]: 'blunder' }); paintE([].concat(txt), 'shocked'); };
  /* Показать на доске, почему теперь не выиграть. show: { t: что сломалось, l: [ходы], end: чем кончилось, hint: что скажем после возврата } */
  async function punish(show, m) {
    const x = E, t = ++U.token, no = () => stale(t) || E !== x; x.st = 'show'; x.again = { show, m }; U.board.allow(null); const c = new Chess(x.bad); U.board.set(x.bad, { last: m, badges: { [m.slice(2, 4)]: 'blunder' } }); if (show.pat) pat(x.bad); paintE(show.pat ? [show.end] : [show.t], 'shocked'); if (show.pat) { x.st = 'fail'; return paintE([show.end], 'shocked'); }
    await U.wait(900 + show.t.length * 40); if (no()) return;
    for (const u of show.l) { const q = mv(c, u), s = D.soundOf(q); U.board.set(c.fen(), { last: u, arrows: [[u, q.color === 'b' ? 'bad' : 'warn']] }); if (s) D.play(s); await U.wait(show.l.length > 2 ? 850 : 1000); if (no()) return; }
    if (c.isStalemate()) pat(c.fen()); x.st = 'fail'; paintE([show.t, show.end], 'shocked');
  }
  const slip_ = (f, u, show) => { E.bad = after(f, u); E.hint = show.hint; D.play('bad'); punish(show, u); };
  const ij = s => ['abcdefgh'.indexOf(s[0]), +s[1]], king = (l, c) => l.find(p => p.type === 'k' && p.color === c).square;
  /* Пешку больше не провести: играем за обоих до ясного конца. Чёрные держат ничью и охотнее всего встают перед пешкой или напротив короля */
  function draws(g) {
    const c = new Chess(g), out = [], seen = new Set(); let end = '';
    for (let n = 0; n < 14; n++) {
      const l = D.pieces(c), pw = l.find(p => p.type === 'p'); if (!pw) { end = 'taken'; break; } if (c.isStalemate()) { end = 'pat'; break; } const black = c.turn() === 'b', legal = c.moves({ verbose: true }); if (!legal.length) break; { const [bx, by] = ij(king(l, 'b')), [px, py] = ij(pw.square), [wx, wy] = ij(king(l, 'w')); if (n > 3 && !black && bx === px && by - py === 1 && Math.abs(wx - px) < 2 && Math.abs(wy - py) < 2) { end = 'stuck'; break; } } let b = null; // король уже стоит вплотную перед пешкой, дальше ничего не изменится
      for (const m of legal) {
        const x = new Chess(c.fen()); x.move(m); const y = D.pieces(x), p2 = y.find(p => p.type === 'p'); let v = 0; if (black) { if (m.captured) v = 100; else { if (dist(x.fen()) != null) continue; const [bx, by] = ij(m.to), [px, py] = ij(p2.square), [wx, wy] = ij(king(y, 'w')); v = (bx === px && by > py ? 20 - (by - py) * 2 : 0) + (bx === wx && Math.abs(by - wy) === 2 ? 12 : 0) - Math.abs(bx - px) - Math.abs(by - py - 1) * .5; } }
        else { if (m.promotion && m.promotion !== 'q') continue; const eat = x.moves({ verbose: true }).some(q => q.captured), [wx, wy] = ij(king(y, 'w')), [px, py] = p2 ? ij(p2.square) : [wx, 8]; const [kx, ky] = ij(king(y, 'b')), bare = m.piece === 'p' && Math.max(Math.abs(wx - px), Math.abs(wy - py)) > 1 && Math.max(Math.abs(kx - px), Math.abs(ky - py)) < 4; v = (eat ? -60 : 0) + (bare ? -40 : 0) + (m.piece === 'p' ? 6 : 0) - Math.abs(wx - px) - Math.abs(wy - py) * .7 + (wy > py ? 2 : 0) + (seen.has(x.fen().split(' ')[0]) ? -15 : 0) + (x.isStalemate() ? 30 : 0); }
        if (!b || v > b.v) b = { m, v };
      }
      if (!b) break; c.move(b.m); out.push(uci(b.m)); seen.add(c.fen().split(' ')[0]);
    }
    const l = D.pieces(c), pw = l.find(p => p.type === 'p'); if (!pw) end = 'taken'; else if (c.isStalemate()) end = 'pat'; return { l: out, end: end || 'stuck' };
  }
  function whyDraw(f, u) {
    const g = after(f, u), m = mv(new Chess(f), u), d = draws(g), c = new Chess(g); if (d.l[0]) mv(c, d.l[0]); const y = D.pieces(c), pw = y.find(p => p.type === 'p'), [bx, by] = ij(king(y, 'b')), [wx, wy] = ij(king(y, 'w')), opp = bx === wx && Math.abs(by - wy) === 2 || by === wy && Math.abs(bx - wx) === 2, front = pw && bx === ij(pw.square)[0] && by > ij(pw.square)[1], z = W();
    const t = m.promotion ? z.lostq : m.piece === 'p' ? opp ? z.pawnopp : front ? z.pawnfront : z.pawn : !pw || d.end === 'taken' && d.l.length < 6 ? z.far : opp ? z.opp : front ? z.front : z.late2;
    return { t, l: d.l.slice(0, d.end === 'stuck' ? 8 : 14), end: d.end === 'pat' ? z.epat : d.end === 'taken' ? z.etaken : z.estuck, hint: aim(f, m) };
  }
  /* Что посоветовать после возврата: от того, какой ход здесь верный */
  const aim = (f, m) => { const z = W(), u = best(f).u, q = mv(new Chess(f), u), y = D.pieces(new Chess(after(f, u))), [bx, by] = ij(king(y, 'b')), [wx, wy] = ij(king(y, 'w')); return q.piece === 'p' ? z.hgo : bx === wx && Math.abs(by - wy) === 2 || by === wy && Math.abs(bx - wx) === 2 ? z.hking : m.piece === 'p' ? z.hpawn : z.hnear; };
  async function drillMove(u) {
    if (E.st !== 'play') return; const x = E, t = ++U.token, f = E.fen, c = new Chess(f), m = mv(c, u), g = c.fen(), s = D.soundOf(m); U.board.allow(null); U.board.marks({}, []); U.board.set(g, { last: u }); if (s) D.play(s); E.hist.push(f); E.n++;
    if (c.isCheckmate() || m.promotion && safeQueen(g)) return win(m);
    if (c.isStalemate()) return slip_(f, u, { t: '', end: W().pat, pat: 1, hint: W().hpat });
    const eat = c.moves({ verbose: true }).find(q => q.captured); if (eat) { const nm = m.promotion ? 'q' : eat.captured; return slip_(f, u, { t: m.promotion ? W().lostq : W().hang({ q: 'Ферзь', r: 'Ладья', p: 'Пешка' }[nm], nm), l: [uci(eat)], end: E.e.id === 'rr' ? W().lost1 : W().bare, hint: E.e.id === 'p' ? aim(f, m) : W().hhang }); }
    let note = '', lag = 0;
    if (E.e.id !== 'rr') { const b = best(f), d = dist(g); if (d == null) return slip_(f, u, whyDraw(f, u)); lag = d - b.d; if (lag >= 4) { note = `${D.pick(S().coach, 'eslow', W().slow)} Точнее так: ${say(desc(mv(new Chess(f), b.u)))}. ${polite(why(f, b.u))}`; if (!E.slip || lag > E.slip.lag) E.slip = { lag, n: E.n, san: m.san, note: `${say(desc(mv(new Chess(f), b.u)))}` }; } }
    E.st = 'wait'; let r; if (E.e.id === 'rr') { const l = await engine(g, 200000).catch(() => null); r = l ? l.pv[0] : uci(c.moves({ verbose: true })[0]); } else r = defend(g); await U.wait(420); if (stale(t) || E !== x) return;
    const q = mv(c, r), s2 = D.soundOf(q); E.fen = c.fen(); U.board.set(E.fen, { last: r }); if (s2) D.play(s2);
    if (E.n >= E.e.lim) return fail([W().late, over()]); E.st = 'play'; U.board.allow('w'); const y = polite(why(f, u)), again = E.told && E.told.includes(y); E.told = [y, ...(E.told || [])].slice(0, 3); paintE([note || `${D.pick(S().coach, 'eok', W().ok)} ${again ? '' : y}`.trim()], note ? 'think' : '');
  }
  const over = () => E.slip ? `Больше всего времени ушло на ${E.slip.n}-м ходу: ${D.sanRu(E.slip.san)}. Точнее так: ${E.slip.note}.` : polite(E.e.t[1]);
  function win(m) {
    const n = E.n, id = E.e.id, b = E.d0 != null ? full(E.d0) : null, rec = done(id); E.st = 'win'; U.board.allow(null); U.board.marks({}, [], { [m.to]: 'best' }); S().learn[id] = rec ? Math.min(rec, n) : n; D.save(); const day = D.markDay(); D.play('good');
    paintE([`${W().win(n)} ${b == null ? '' : n <= b ? W().exact : W().bestn(b)}`.trim(), E.slip && n > b + 1 ? over() : ''], 'proud', U.dayLine(day));
  }
  async function hintE() {
    if (E.st !== 'play') return; const x = E, f = E.fen; let u; if (E.e.id === 'rr') { E.st = 'wait'; const l = await engine(f, 300000).catch(() => null); if (E !== x || E.fen !== f) return; E.st = 'play'; if (!l) return; u = l.pv[0]; } else u = best(f).u;
    paintE([`${cap(say(desc(mv(new Chess(f), u))))}. ${polite(why(f, u))}`], 'happy'); U.board.marks({}, [[u, 'hint']]);
  }
  const backE = () => { if (!E.hist.length || E.st === 'wait') return; const h = E.st === 'fail' && E.hint; E.again = E.hint = null; U.token++; E.fen = E.hist.pop(); E.n = Math.max(0, E.n - 1); E.st = 'play'; U.board.marks({}, []); U.board.set(E.fen); U.board.allow('w'); paintE([h || polite(E.e.t[1])]); };
  U.learnSwap = () => { if (U.view === 'open_' && O) { if (O.st === 'done') endO(); else paintO(O.mem ? [V().mem] : [polite(O.l.m[Math.min(O.k, O.l.m.length - 1)][1])]); } else if (E && E.st === 'demo') { demoAt(E.k, E.pause); } else if (E) paintE(E.st === 'play' ? [W().hi(E.e)] : E.said[0], E.said[1], E.said[2], E.said[3]); };
  Object.assign(U.A, { learn: () => U.go('learn'), open_: id => { O = null; U.go('open_', id); }, drill: id => U.go('drill', id), otip: () => { if (O.st === 'play') U.board.marks({}, [[O.u[O.k], 'hint']]); }, oback: () => U.go('open_', O.l.id), omem: () => { O.mem = O.st === 'done' || !O.mem; U.go('open_', O.l.id); }, oplay: playO, oplay2: () => { const g = O.go; U.close(); g && g(); }, etip: hintE, eback: backE, enew: fresh, eagain: () => { const a = E.again; if (a && E.st === 'fail') punish(a.show, a.m); }, edemo: () => { E.cap = ''; demo(); }, dfirst: () => { E.cap = ''; demo(); }, dprev: () => { if (E.st === 'demo') demoAt(E.k - 1, E.pause); }, dnext: () => { E.skip = true; }, dpause: () => { if (E.st !== 'demo') return; E.pause = !E.pause; paintD(); } });
})(globalThis.D);
