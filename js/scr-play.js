/* Партия: обычная с соседом и партия с коучем, который подсказывает по ходу */
(function (D) {
  'use strict';
  const { U, icon, star, face, COACHES, cap, say } = D, { $, esc, btn, tool, line } = U, S = () => D.S();
  const FORCE = ['gosha', 'tonya', 'vadik', 'raya', 'boris', 'nyura']; // сила коуча по ступеням
  let G = null; U.game = () => G; U.endPause = 1100;
  const live = () => G.mode === 'coach', stale = t => t !== U.token || !G;
  const setup = o => { const c = o.mode === 'coach'; return { mode: c ? 'coach' : 'bot', id: c ? null : o.bot, coach: c ? o.coach : null, lvl: o.lvl || 0, bot: c ? { ...U.bot(FORCE[o.lvl || 0]), style: {} } : U.bot(o.bot), color: 'w', chess: new Chess(), moves: [], sans: [], caps: [], fens: [U.START], an: [], hints: 0, backs: 0, over: null, view: null, hint: null, cls: [], gave: 0, busy: false, wait: false }; };

  U.newGame = (o, color) => {
    if (color === 'r') color = Math.random() < .5 ? 'w' : 'b';
    G = setup(o); G.color = color; S().cur = null; D.save(); U.go('play');
    if (live()) talk(D.playLine_(S().coach, 'play', 'hi')); else botSay('hi');
    if (color === 'b') reply(); else warm();
  };
  U.resume = () => {
    const c = S().cur; if (!c) return; G = setup(c); G.color = c.color; G.hints = c.hints; G.backs = c.backs; for (const u of c.moves) push(D.mv(G.chess, u)); if (live()) S().coach = c.coach || S().coach;
    U.go('play'); if (live()) talk(D.playLine_(S().coach, 'play', 'quiet')); else botSay('mid'); if (G.chess.turn() !== G.color) reply(); else { warm(); if (live()) seed(); }
  };
  const seed = () => { const g = G, t = U.token, k = G.fens.length - 1; U.engine().then(() => flush(G.an[k])).then(a => { if (g === G && !stale(t) && G.fens.length - 1 === k) bar(a, k); }).catch(() => {}); }; // шкала сразу после возвращения к партии
  const push = m => { G.moves.push(D.uci(m)); G.sans.push(m.san); G.caps.push(m.captured ? D.other(m.color) + m.captured : ''); G.fens.push(G.chess.fen()); };
  const keep = () => { S().cur = G.over || !G.moves.length ? null : { mode: G.mode, bot: G.id, coach: G.coach, lvl: G.lvl, color: G.color, moves: G.moves, hints: G.hints, backs: G.backs }; D.save(); };
  const myTurn = () => !G.over && !G.wait && !G.busy && G.view == null && G.chess.turn() === G.color;

  /* ---------- Экран ---------- */
  const oppFace = m => live() ? face(S().coach, m) : face(G.id);
  U.screens.play = () => {
    const name = live() ? COACHES[S().coach].name : G.bot.short;
    U.app.innerHTML = U.table({ title: live() ? 'Партия с коучем' : 'Партия', sub: live() ? U.LVL[G.lvl] : `Уровень ${G.bot.lvl} из 12`, bar: live() && S().live.bar,
      top: `<span class="mug sm">${oppFace()}</span><span class="nm"><b>${name}</b><span id="tk1"></span></span>${live() ? '' : '<p class="bubble" id="bsay" aria-live="polite" hidden></p>'}`,
      bottom: '<span class="nm me"><b>Ты</b><span id="tk0"></span></span><span class="turn" id="turn"></span>' });
    $('.table').dataset.need = live() ? 236 : 128;
    $('#right').innerHTML = `${live() ? '<div id="talk"></div>' : ''}<div class="moves" id="moves" aria-label="Ходы партии"></div>${live() ? '' : '<div class="tipbox"><div id="talk" class="b"></div></div>'}<div id="panel"></div>`;
    U.mkBoard({ flipped: G.color === 'b', onMove: myMove, onTouch: () => { if (G.view != null) { G.view = null; show({ still: true }); return true; } } });
    show({ still: true }); if (live() && S().live.bar) U.ebar(50);
  };
  U.onFlip = () => { if (U.view === 'play' && G.ev) U.ebar(...G.ev); };
  /* Обновляет доску, полоски игроков, список и кнопки. Доска при этом не сдвигается с места. */
  function show(o = {}) {
    const n = G.view == null ? G.moves.length : G.view, last = n ? G.moves[n - 1] : null, b = U.board, at = last && last.slice(2, 4), k = live() && G.view == null ? G.cls[n - 1] : null;
    b.set(G.fens[n], { last, keep: true, still: o.still, badges: k && at ? { [at]: k } : {} });
    const mine = myTurn(); b.allow(mine ? G.color : null, !G.over && !G.wait && G.view == null && !live() ? G.color : null);
    for (const [id, c] of [['#tk0', G.color], ['#tk1', D.other(G.color)]]) $(id).innerHTML = U.taken(G.fens[n], c, G.caps.slice(0, n));
    $('#moves').innerHTML = U.list(G.sans, n, live() ? G.cls : null); U.scrollList();
    $('#turn').textContent = G.over ? '' : G.view != null ? `Ход ${n} из ${G.moves.length}` : mine ? 'Твой ход' : ''; $('#turn').classList.toggle('on', mine);
    panel();
  }
  function panel() {
    const n = G.view == null ? G.moves.length : G.view, can = !G.over && !G.wait && G.view == null && G.moves.length > (G.color === 'b' ? 1 : 0);
    /* Подтверждение встаёт на место кнопок, чтобы ничего не прыгало */
    if (G.ask && !G.over) { $('#panel').innerHTML = `<nav class="tools ask">${btn('yes', 'Походить', 'main', 'check')}${btn('no', 'Отмена')}</nav>`; return; }
    if (G.wait && !G.over) { $('#panel').innerHTML = `<nav class="tools ask">${btn('undo', 'Вернуть ход', 'main', 'undo')}${btn('leave', 'Оставить')}</nav>`; return; }
    $('#panel').innerHTML = (G.over ? `<div class="acts big">${btn('torev', 'Разобрать партию', 'main')}${btn('again', 'Реванш')}</div>` : G.view != null ? `<div class="acts big">${btn('tolive', 'К партии', 'main')}</div>` : '')
      + `<nav class="tools">${tool('hint', G.hint ? 'Показать' : 'Подсказка', 'bulb', G.hint ? 'hot' : '', !myTurn())}${tool('undo', 'Вернуть', 'undo', '', !can && !G.wait)}${tool('prev', 'Назад', 'back', '', n < 1)}${tool('nextp', 'Вперёд', 'next', '', G.view == null)}${tool('menu', 'Ещё', 'more')}</nav>`;
  }
  const talk = (t, mood = '', extra = '', badge = '') => { if (!G) return; $('#talk').innerHTML = U.say(t, mood, extra, badge); G.talk = [t, mood, extra, badge]; };
  function botSay(k, p = 1) { if (live() || Math.random() > p) return false; const e = $('#bsay'), t = D.botLine(G.bot, k); if (!e || !t) return false; e.hidden = false; e.textContent = t; G.saidAt = G.moves.length; e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); return true; }

  /* ---------- Ходы ---------- */
  function apply(u) {
    const m = D.mv(G.chess, u); push(m); G.hint = null; G.view = null; const s = D.soundOf(m); if (s) D.play(s); keep(); return m;
  }
  function warm() { // пока игрок думает, готовим анализ
    if (!G || G.over) return; const i = G.fens.length - 1, t = U.token;
    U.engine().then(e => { if (stale(t)) return; if (live()) { if (!G.an[i]) G.an[i] = e.analyse(G.fens[i], { nodes: 180000, multipv: 3, prio: 3 }); } else G.fens.forEach((f, j) => { if (!G.an[j]) G.an[j] = D.terminal(f) ? Promise.resolve(null) : e.analyse(f, { nodes: 60000, multipv: 2, prio: 0 }); }); }).catch(() => {});
  }
  const flush = l => l && (async a => { a = await a; return a && !a.dropped && a.lines.length ? a : null; })(l);
  function myMove(u, sure) {
    if (!myTurn()) return;
    if (S().confirm && !sure) { // показываем ход на доске и ждём подтверждения
      const c = new Chess(G.fens.at(-1)); D.mv(c, u); G.ask = u; U.board.set(c.fen(), { last: u }); U.board.allow(null); panel(); return;
    }
    G.ask = null; const at = Date.now(), m = apply(u); if (live()) { const over = finish(); if (!over) { show(); coachMove(m, at); } return; }
    if (finish()) return; show(); if (G.moves.length - (G.saidAt || 0) > 3) $('#bsay').hidden = true; if (/\+/.test(m.san)) botSay('checked', .8); else if (m.captured && D.V[m.captured] >= 3) botSay('lost', .75); if ($('#talk').innerHTML) $('#talk').innerHTML = ''; reply(m);
  }
  async function reply(prev) {
    const t = U.token, n = G.moves.length, t0 = Date.now(); let e; try { e = await U.engine(); } catch (x) { if (!stale(t)) talk(U.ENGERR, 'shocked'); return; }
    if (stale(t) || n !== G.moves.length || G.over) return; G.think = true; if (!live()) warm();
    const u = await D.botMove(G.bot, G.fens[n], e), nx = new Chess(G.fens[n]), mm = D.mv(nx, u), quick = prev && prev.captured && mm.to === prev.to;
    await U.wait((quick ? 260 : 380 + Math.random() * 420) - (Date.now() - t0)); if (stale(t) || n !== G.moves.length || G.over) return; G.think = false;
    if (G.view != null) G.view = null; const m = apply(u); if (finish()) return; show();
    if (live()) { warm(); return after(n); } warm(); chatter(m, n);
    const p = U.board.takePre(); if (p) { await U.wait(90); if (!stale(t) && myTurn()) myMove(p); }
  }
  /* Реплика соседа зависит от того, что случилось на доске */
  async function chatter(m, n) {
    const t = U.token; if (/\+/.test(m.san)) return void botSay('check', .85); if (/^O-O/.test(m.san)) return void botSay('castle', .8); if (m.captured && D.V[m.captured] >= 3) return void botSay('take', .75);
    const a = await flush(G.an[n]), b = n > 1 ? await flush(G.an[n - 2]) : null; if (stale(t) || G.moves.length !== n + 1) return; // n: позиция перед ходом соседа
    if (a && b && !G.over) { const now = D.winp(a.lines[0]), was = D.winp(b.lines[0]); if (now - was > 18) return void botSay('luck', .8); if (was - now > 18) return void botSay('bad', .7); }
    const q = n - (G.saidAt || 0); if (n > 3) botSay('mid', q >= 10 ? .7 : q >= 6 ? .35 : .08); // чем дольше сосед молчал, тем скорее заговорит
  }

  /* ---------- Коуч по ходу партии ---------- */
  async function coachMove(m, at) {
    const t = U.token, i = G.moves.length - 1, co = S().coach; G.busy = true; G.fb = null; let e; try { e = await U.engine(); } catch (x) { G.busy = false; talk(U.ENGERR, 'shocked'); return; }
    const look = nd => Promise.all([nd ? e.analyse(G.fens[i], { nodes: nd, multipv: 3, prio: 6 }) : flush(G.an[i]), e.analyse(G.fens[i + 1], { nodes: nd ? nd * .75 | 0 : 120000, multipv: 2, prio: 6 })]);
    let [b, a] = await look(0); if (stale(t)) return; if (!b) [b, a] = await look(150000); if (stale(t) || !b || !b.lines.length || !a.lines.length) { G.busy = false; if (!stale(t)) reply(m); return; }
    const op = D.opening(G.moves), o = { book: op.ply > i, prevLoss: G.gave, prevTo: i ? G.moves[i - 1].slice(2, 4) : null, prevTook: i && /x/.test(G.sans[i - 1]) }; let j = D.judge(G.fens[i], G.moves[i], b, a, o);
    if (['mistake', 'blunder', 'miss'].includes(j.cls)) { [b, a] = await look(420000); if (stale(t)) return; j = D.judge(G.fens[i], G.moves[i], b, a, o); } // прежде чем ругать, считаем глубже
    G.busy = false; G.cls[i] = j.cls; bar(a, i + 1); G.mood = j.cls === 'great' || j.cls === 'brill' ? 'happy' : '';
    if (['mistake', 'blunder', 'miss'].includes(j.cls) && S().live.stop) {
      G.wait = true; G.j = j; D.play('bad'); show(); talk([D.onMove(co, j), COACHES[co].v.play.again], 'shocked', '', j.cls);
      if (D.LOSES.has(j.x.kind) && j.x.replyPv[0]) U.board.marks({}, [[j.x.replyPv[0], 'bad']]); return;
    }
    G.fb = { t: D.onMove(co, j), cls: j.cls }; show(); talk(G.fb.t, G.mood, '', j.cls); await U.wait(450); if (!stale(t) && G.moves.length === i + 1) reply(m);
  }
  function bar(a, i) { if (!a || !a.lines.length) return; const w = G.fens[i].split(' ')[1], p = D.winp(a.lines[0]); G.ev = [w === 'w' ? p : 100 - p, a.lines[0], w]; if (S().live.bar) U.ebar(...G.ev); }
  /* После ответа коуча: угроза, промах, шах или просто «твой ход» */
  async function after(n) {
    const t = U.token, i = G.moves.length, co = S().coach, was = G.ev && (G.color === 'w' ? G.ev[0] : 100 - G.ev[0]); let a = await flush(G.an[i]); if (stale(t) || G.moves.length !== i || G.view != null) return;
    if (!a) { G.an[i] = U.eng().analyse(G.fens[i], { nodes: 180000, multipv: 3, prio: 6 }); a = await G.an[i]; if (stale(t) || G.moves.length !== i || !a.lines.length) return; }
    bar(a, i); const now = D.winp(a.lines[0]); G.gave = was == null ? 0 : Math.max(0, now - was);
    const full = Math.ceil(i / 2), tip = full >= 12 && full - (G.tipAt || 0) >= 8 ? (now > 80 ? 'ahead' : now < 22 ? 'behind' : null) : null, r = D.onReply(co, G.fens[i], { warn: S().live.warn, gave: G.gave, win: a.lines[0].mate, tip, known: G.warned });
    if (tip && r.t === COACHES[co].v.play[tip]) G.tipAt = full; G.warned = r.sq || null;
    const fb = G.fb; talk(r.idle && fb ? [fb.t] : [fb && fb.t, r.t], r.mood || G.mood, '', fb ? fb.cls : ''); if (r.arrow) U.board.marks(r.sq ? { [r.sq]: 'warn' } : {}, [[r.arrow, 'bad']]);
  }

  /* ---------- Конец ---------- */
  function finish(resigned) {
    const c = G.chess; let res = null; if (resigned) res = 'loss'; else if (c.isCheckmate()) res = c.turn() === G.color ? 'loss' : 'win'; else if (c.isGameOver()) res = 'draw'; if (!res) return false;
    G.over = res; G.wait = false; G.hint = G.ask = null; const got = [];
    if (!live()) { const b = S().bots[G.id] = S().bots[G.id] || { s: [0, 0, 0] }; b[res] = (b[res] || 0) + 1; if (res === 'win') { if (D.addStar(G.id, 0)) got.push('за победу'); if (!G.hints && !G.backs && D.addStar(G.id, 1)) got.push('за игру без подсказок и возвратов'); } }
    else if (res === 'win') S().cwins[G.lvl] = (S().cwins[G.lvl] || 0) + 1;
    G.rec = { t: Date.now(), bot: G.id, coach: G.coach && S().coach, name: live() ? COACHES[S().coach].name : G.bot.name, color: G.color, moves: G.moves.slice(), start: null, res }; S().cur = null; D.addGame(G.rec);
    if (live() && c.isCheckmate()) G.cls[G.moves.length - 1] = res === 'win' ? 'best' : undefined;
    show(); D.play(res === 'win' ? 'win' : res === 'loss' ? 'lose' : 'draw');
    const co = S().coach, say1 = live() ? D.playLine_(co, 'play', res === 'loss' ? 'lose' : res) : D.botLine(G.bot, res === 'win' ? 'lose' : res === 'loss' ? 'win' : 'draw'); if (!live()) $('#bsay').hidden = true;
    const why = resigned ? 'Партия сдана' : res === 'draw' ? drawWhy(c) : `Мат на ${Math.ceil(G.moves.length / 2)}-м ходу`; if (live()) { talk(resigned ? 'Бывает. Разберём, где повернулось.' : say1, res === 'loss' ? 'happy' : 'shocked'); const e = $('#ebar b'); if (e) e.textContent = ''; } else $('#talk').innerHTML = '';
    const g = G, box = () => { if (G === g && U.view === 'play' && G.view == null) $('#over').innerHTML = `<div class="res" role="dialog" aria-label="Итог партии">${U.round('hideover', 'Скрыть', 'close')}<span class="mug big">${live() ? face(co, res === 'loss' ? 'happy' : 'shocked') : face(G.id)}</span><h2>${{ win: 'Победа!', loss: 'Поражение', draw: 'Ничья' }[res]}</h2><p class="muted">${why}</p><p class="q">${esc(live() && resigned ? COACHES[co].v.play.leave[0] && 'Бывает. Разберём, где повернулось.' : say1)}</p>${got.length ? `<p class="got">${star(1).repeat(got.length)}<span>${got.length > 1 ? 'Две звезды: ' : 'Звезда '}${got.join(' и ')}</span></p>` : ''}<div class="acts big col">${btn('torev', 'Разобрать партию', 'main')}</div><div class="acts big">${btn('again', 'Реванш')}${btn(live() ? 'coachset' : 'bots', live() ? 'Другая сила' : 'Другой сосед')}</div></div>`; }; if (resigned || !U.endPause) box(); else setTimeout(box, U.endPause); // сначала видно сам мат, потом итог
    return true;
  }
  const drawWhy = c => c.isStalemate() ? 'Пат: ходить некуда, но и шаха нет' : c.isThreefoldRepetition() ? 'Позиция повторилась в третий раз' : c.isInsufficientMaterial() ? 'Поставить мат больше нечем' : 'Пятьдесят ходов без взятий и ходов пешками';

  /* ---------- Кнопки ---------- */
  async function hintAct() {
    if (!myTurn()) return; const co = S().coach;
    unask(); if (G.hint) { const h = G.hint; talk(D.hintShow(co, h), 'happy'); U.board.marks({}, [[h.u, 'hint']]); G.hint = null; panel(); return; }
    const t = U.token, n = G.moves.length; G.busy = true; panel(); talk('Секунду, смотрю.');
    try { const h = await D.hint(G.fens[n], await U.engine()); if (stale(t)) return; G.busy = false; if (n !== G.moves.length || !h) return panel(); G.hint = h; G.hints++; keep(); talk(D.hintText(co, h), h.key === 'danger' ? 'shocked' : ''); const q = {}; h.squares.forEach(s => q[s] = 'hint'); U.board.marks(q, []); panel(); }
    catch (e) { if (!stale(t)) { G.busy = false; talk(U.ENGERR, 'shocked'); panel(); } }
  }
  function undo() {
    if (unask()) return;
    if (G.over || !G.moves.length) return; const w = G.wait, mine = G.chess.turn() === G.color, k = w ? 1 : mine ? 2 : 1; if (mine && !w && G.moves.length < 2) return;
    U.token++; G.wait = G.busy = G.think = false; for (let i = 0; i < k; i++) { G.chess.undo(); G.moves.pop(); G.sans.pop(); G.caps.pop(); G.fens.pop(); }
    G.an.length = Math.min(G.an.length, G.fens.length); G.cls.length = Math.min(G.cls.length, G.moves.length); G.backs++; G.hint = G.fb = null; G.view = null; U.board.pre = null; D.play('move'); keep(); show();
    if (live()) { talk(D.playLine_(S().coach, 'play', 'back')); const g = G, k2 = G.fens.length - 1; if (G.an[k2]) flush(G.an[k2]).then(a => { if (g === G && G.fens.length - 1 === k2) bar(a, k2); }); } else $('#talk').innerHTML = '';
    warm();
  }
  const unask = () => { if (G.ask) { G.ask = null; show({ still: true }); return true; } };
  function step(d) { if (U.view !== 'play') return; const n = G.view == null ? G.moves.length : G.view; look(n + d); }
  function look(n) { G.ask = null; n = Math.max(0, Math.min(G.moves.length, n)); G.view = n === G.moves.length ? null : n; show(); if (G.view == null && G.wait) U.board.marks({}, G.j && D.LOSES.has(G.j.x.kind) && G.j.x.replyPv[0] ? [[G.j.x.replyPv[0], 'bad']] : []); }
  U.playNav = { prev: () => step(-1), nextp: () => step(1), first: () => look(0), last: () => look(1e4), ply: i => look(+i) };
  U.settingsExtra = () => U.view === 'play' && G && live() ? U.tog('stog:stop', S().live.stop, 'Останавливать на ошибке') + U.tog('stog:warn', S().live.warn, 'Предупреждать об угрозах') : '';
  const menu = () => U.sheet(`<h2>Партия</h2><div class="menu">${btn('mflip', 'Перевернуть доску', '', 'flip')}${G.over ? '' : btn('resign', 'Сдаться', '', 'flag')}${btn('mnew', 'Начать заново', '', 'retry')}${btn('settings', 'Настройки', '', 'gear')}${btn('home', 'Выйти во двор', '', 'back')}</div>${G.over ? '' : '<p class="muted sm">Если выйти во двор, партия сохранится.</p>'}`);
  Object.assign(U.A, {
    cont: U.resume, hint: hintAct, undo, menu, mflip: () => { U.close(); U.A.flip(); }, tolive: () => look(1e4), hideover: () => { $('#over').innerHTML = ''; },
    yes: () => { const u = G.ask; if (u) { G.ask = null; myMove(u, true); } }, no: unask,
    stog: k => { S().live[k] = !S().live[k]; D.save(); U.A.settings(); },
    leave: () => { if (!G.wait) return; G.wait = false; G.view = null; G.fb = null; show(); talk(D.playLine_(S().coach, 'play', 'leave')); reply(); },
    resign: () => { U.sheet(`<h2>Сдаёшься?</h2><div class="acts big">${btn('resign2', 'Сдаться', 'danger')}${btn('close', 'Играть дальше')}</div>`); },
    resign2: () => { U.close(); if (G.over) return; U.token++; G.busy = false; G.view = null; if (G.moves.length < 2) { S().cur = null; D.save(); U.go('home'); } else finish(true); },
    mnew: () => { const c = G.color; U.newGame(live() ? { mode: 'coach', coach: S().coach, lvl: G.lvl } : { mode: 'bot', bot: G.id }, c); },
    again: () => { const r = U.view === 'review' ? U.rev().rec : null; if (r) U.newGame(r.coach ? { mode: 'coach', coach: S().coach, lvl: S().live.lvl } : { mode: 'bot', bot: r.bot }, r.color === 'w' ? 'b' : 'w'); else U.newGame(live() ? { mode: 'coach', coach: S().coach, lvl: G.lvl } : { mode: 'bot', bot: G.id }, D.other(G.color)); },
    torev: () => { const g = G; if (!live()) warm(); U.go('review', { rec: g.rec, an: live() ? [] : g.an }); },
    swap: () => { S().coach = S().coach === 'zahar' ? 'baron' : 'zahar'; D.save(); if (U.view === 'play') { if (live()) { G.coach = S().coach; keep(); $('#stop .mug').innerHTML = face(S().coach); $('#stop .nm b').textContent = COACHES[S().coach].name; talk(G.wait ? [D.onMove(S().coach, G.j), COACHES[S().coach].v.play.again] : D.playLine_(S().coach, 'play', 'quiet'), G.wait ? 'shocked' : '', '', G.wait ? G.j.cls : ''); } else if (G.hint) talk(D.hintText(S().coach, G.hint)); else if ($('#talk').innerHTML) $('#talk').innerHTML = ''; } else if (U.revSwap) U.revSwap(); }
  });
  for (const k of ['prev', 'nextp', 'first', 'last', 'ply']) U.A[k] = (...a) => { const n = U.view === 'play' ? U.playNav : U.view === 'review' ? U.revNav : null; if (n && n[k]) n[k](...a); };
})(globalThis.D);
