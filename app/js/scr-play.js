/* Партия: обычная с соседом и партия с коучем, который подсказывает по ходу */
(function (D) {
  'use strict';
  const { U, icon, star, face, COACHES, cap, say } = D, { $, $$, esc, btn, tool, line } = U, S = () => D.S();
  // сила коуча по ступеням
  let G = null; U.game = () => G; U.endPause = 1100;
  const live = () => G.mode === 'coach', stale = t => t !== U.token || !G;
  const setup = o => { const c = o.mode === 'coach'; return { mode: c ? 'coach' : 'bot', id: c ? null : o.bot, coach: c ? o.coach : null, lvl: o.lvl || 0, bot: c ? { ...U.bot(D.FORCE[o.lvl || 0]), style: {} } : U.bot(o.bot), color: 'w', start: o.start || null, chess: new Chess(o.start || U.START), moves: [], sans: [], caps: [], fens: [o.start || U.START], cut: null, an: [], evs: [], notes: {}, talk: null, mk: null, hints: 0, backs: 0, over: null, view: null, hint: null, cls: [], gave: 0, busy: false, wait: false, clk: !c && D.tc(o.tc) ? new D.Clock(D.tc(o.tc), (o.start || U.START).split(' ')[1], { ck: o.ck, used: o.used }) : null }; };

  U.newGame = (o, color) => {
    if (color === 'r') color = Math.random() < .5 ? 'w' : 'b';
    stash(keyOf(o)); delete S().park[keyOf(o)]; G = setup(o); G.color = color; S().cur = null; D.save(); U.go('play');
    if (live()) talk(D.playLine_(S().coach, 'play', 'hi')); else { startClock(); D.newTalk(); const last = S().games[0]; botSay(last && last.bot === G.bot.id ? 'again' : 'hi'); }
    if (G.chess.turn() !== color) reply(); else warm();
  };
  /* Новая партия с позиции, до которой дошли в старой: из разбора и после конца партии */
  U.playAt = (o, color, start, moves) => {
    stash(keyOf(o)); delete S().park[keyOf(o)]; G = setup({ ...o, start }); G.color = color; G.backs = o.fresh ? 0 : 1; for (const u of moves) push(D.mv(G.chess, u)); if (G.chess.isGameOver()) return; if (live()) S().coach = o.coach || S().coach; keep(); U.go('play');
    startClock(); if (live()) { talk(D.playLine_(S().coach, 'play', 'back')); seed(); } else { if (o.fresh) D.newTalk(); botSay(o.fresh ? 'hi' : 'back'); } if (G.chess.turn() !== color) reply(); else warm();
  };
  /* Недоигранная партия с каждым соперником своя: начал с другим, прежняя ждёт. S().cur: последняя, S().park: остальные */
  const keyOf = c => c.mode === 'coach' ? 'coach' : c.bot, began = c => c && c.moves.length > (c.color === 'b' ? 1 : 0);
  const stash = key => { const c = S().cur; if (began(c) && keyOf(c) !== key) S().park[keyOf(c)] = { ...c, t: Date.now() }; };
  U.saved = key => { const c = S().cur; return c && keyOf(c) === key ? began(c) ? c : null : S().park[key] || null; };
  U.lastSaved = () => began(S().cur) ? S().cur : Object.values(S().park).sort((a, b) => b.t - a.t)[0] || null;
  U.resume = key => {
    const c = key ? U.saved(key) : U.lastSaved(); if (!c) return; stash(keyOf(c)); delete S().park[keyOf(c)]; S().cur = c; D.save(); G = setup(c); G.color = c.color; G.hints = c.hints; G.backs = c.backs; G.back = c.back || []; for (const u of c.moves) push(D.mv(G.chess, u)); if (live()) S().coach = c.coach || S().coach;
    U.go('play'); startClock(); if (live()) talk(D.playLine_(S().coach, 'play', 'quiet')); else botSay('mid'); if (G.chess.turn() !== G.color) reply(); else { warm(); if (live()) seed(); }
  };
  const seed = () => { const g = G, t = U.token, k = G.fens.length - 1; U.engine().then(() => flush(G.an[k])).then(a => { if (g === G && !stale(t) && G.fens.length - 1 === k) bar(a, k); }).catch(() => {}); }; // шкала сразу после возвращения к партии
  const push = m => { G.moves.push(D.uci(m)); G.sans.push(m.san); G.caps.push(m.captured ? D.other(m.color) + m.captured : ''); G.fens.push(G.chess.fen()); };
  const keep = () => { S().cur = G.over || !G.moves.length ? null : { mode: G.mode, bot: G.id, coach: G.coach, lvl: G.lvl, color: G.color, start: G.start, moves: G.moves, hints: G.hints, backs: G.backs, back: G.back, ...(G.clk ? { tc: G.clk.tc.key, ...G.clk.save() } : {}) }; D.save(); };
  U.keepGame = () => { if (G && G.clk && U.view === 'play' && !G.over) keep(); };
  const myTurn = () => !G.over && !G.wait && !G.busy && G.view == null && G.chess.turn() === G.color;
  const sideAt = n => G.fens[n].split(' ')[1], canFrom = () => !G.over && G.view != null && sideAt(G.view) === G.color; // листаем, и в этой позиции был мой ход: можно сразу пойти иначе

  /* ---------- Экран ---------- */
  const oppFace = m => live() ? face(S().coach, m) : face(G.id);
  U.screens.play = () => {
    const name = live() ? COACHES[S().coach].name : G.bot.short;
    G.sub = `${D.rank(G.bot.elo)}, ≈ ${G.bot.elo} Эло`; U.side = G.color; U.app.innerHTML = U.table({ title: live() ? 'Партия с коучем' : 'Партия', sub: G.sub, bar: live() && S().live.bar,
      top: `${live() ? '' : `<span class="mug sm">${oppFace()}</span>`}<span class="nm"><b>${name} ${U.elo(G.bot.elo)}</b><span id="tk1"></span></span>${clock(1)}${live() ? '' : '<p class="bubble" aria-live="polite"></p>'}`,
      bottom: `<span class="nm me"><b>Ты</b>${live() ? '' : '<span class="gst" id="gst"></span>'}<span id="tk0"></span></span><span class="turn" id="turn"></span>${clock(0)}` });
    $('.table').dataset.need = live() ? 270 : 128; $('.table').classList.toggle('vs', !live()); $('.table').classList.toggle('slim', live()); // с коучем на телефоне полоски игроков тоньше: место нужнее словам
    /* Кто говорит, должно быть видно сразу: на широком экране портрет с облачком справа, на телефоне то же самое над доской */
    $('#right').innerHTML = `${live() ? '<div id="talk"></div>' : `<div class="talker"><span class="mug">${oppFace()}</span><p class="bubble" id="bsay" aria-live="polite"></p><p class="who"><b>${G.bot.name}</b><span>${G.sub}</span></p></div>`}${G.clk ? `<div class="lclk">${clock(1)}${clock(0)}</div>` : ''}<p class="opn" id="opn" hidden></p><div class="moves" id="moves" aria-label="Ходы партии"></div>${live() ? '' : '<div class="tipbox"><div id="talk" class="b"></div></div>'}<div id="panel"></div>`;
    U.mkBoard({ flipped: G.color === 'b', onMove: myMove, onTouch: () => G.view != null && !canFrom(), onPre: panel });
    show({ still: true }); if (live() && S().live.bar) U.ebar(50);
  };
  U.onFlip = () => { if (U.view === 'play') gauge(); else if (U.view === 'duo') U.onDuoFlip(); };
  /* Обновляет доску, полоски игроков, список и кнопки. Доска при этом не сдвигается с места. */
  function show(o = {}) {
    const n = G.view == null ? G.moves.length : G.view, last = n ? G.moves[n - 1] : null, b = U.board, at = last && last.slice(2, 4), k = live() ? G.cls[n - 1] : null;
    b.set(G.fens[n], { last, keep: true, still: o.still, badges: k && at ? { [at]: k } : {} });
    const mine = myTurn(); if (G.view != null) b.pre = null; b.allow(mine || canFrom() ? G.color : null, !G.over && !G.wait && G.view == null && G.chess.turn() !== G.color ? G.color : null);
    for (const [id, c] of [['#tk0', G.color], ['#tk1', D.other(G.color)]]) { const e = $(id); e.innerHTML = U.taken(G.fens[n], c, G.caps.slice(0, n)); e.parentNode.classList.toggle('many', e.querySelectorAll('.pc').length > 7); }
    $('#moves').innerHTML = U.list(G.sans, n, live() ? G.cls : null); U.scrollList();
    $('#turn').textContent = G.over ? '' : G.view != null ? `Ход ${n} из ${G.moves.length}` : mine && !G.clk ? 'Твой ход' : ''; $('#turn').classList.toggle('on', mine);
    { const nm = D.openingOf(G.fens.slice(0, n + 1)).name, s = $('#sub'), e = $('#opn'); if (e) { e.textContent = nm; e.hidden = !nm; } s.innerHTML = `<span class="s-w">${G.sub}</span><span class="s-n">${nm || G.sub}</span>`; s.classList.toggle('on', !!nm); }
    lamps(); panel(); tick();
  }

  /* ---------- Часы ---------- */
  const clock = i => G.clk ? `<span class="clk c${i}" role="timer" aria-label="${i ? 'Время соперника' : 'Твоё время'}">${icon('clock')}<b></b></span>` : '';
  let timer = null; const save = () => U.keepGame(); addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  function startClock() { clearInterval(timer); if (!G.clk) return; G.clk.go(); const g = G; timer = setInterval(() => { if (G !== g || U.view !== 'play') { if (!g.over && G === g) { g.clk.stop(); keep(); } clearInterval(timer); return; } tick(); }, 100); tick(); }
  /* Показ часов и падение флажка */
  function tick() {
    const k = G && G.clk; if (!k || U.view !== 'play') return; const on = !G.over && k.running ? k.side(k.n) : null, old = G.view == null ? null : k.at(G.view);
    for (const [i, c] of [[0, G.color], [1, D.other(G.color)]]) {
      const l = old ? old[c] : k.left(c), t = D.clockFmt(l); for (const e of $$('.clk.c' + i)) { const b = $('b', e); if (b.textContent !== t) b.textContent = t; e.classList.toggle('on', c === on && !old); e.classList.toggle('low', l < Math.min(20000, k.tc.base * .17)); }
    }
    if (!on) return; const l = k.left(on), few = Math.min(12000, k.tc.base * .12);
    if (l <= 0 && on === G.color) return flag(on); if (l < few) once(on === G.color ? 'lowyou' : 'lowme', 1);
    if (Date.now() - (G.kept || 0) > 2000) { G.kept = Date.now(); keep(); }
  }
  /* Время вышло: поражение, а если сопернику нечем поставить мат, ничья */
  function flag(c) { const o = D.other(c); if (G.over) return; U.token++; G.busy = G.think = false; G.view = null; U.close(); U.board.cancel(); finish(!D.mates(G.chess, o) ? 'flag0' : c === G.color ? 'flagme' : 'flaghim'); }
  /* Звёзды этой партии: горят все три, гаснут сразу, как только взял подсказку или вернул ход */
  const lit = () => G.over ? (G.over === 'win' ? [1, !G.backs, !G.hints] : [0, 0, 0]) : [1, !G.backs, !G.hints];
  function lamps() {
    const e = $('#gst'); if (!e) return; const l = lit(), was = G.lamps || l, why = ['', 'Звезда за игру без возвратов погасла', 'Звезда за игру без подсказок погасла'], k = G.over ? -1 : l.findIndex((x, i) => !x && was[i]); G.lamps = l;
    e.innerHTML = l.map((x, i) => star(x).replace('class="star', `class="star${i === k ? ' out' : ''}`)).join('') + (k > 0 ? `<span class="stnote" role="status">${why[k]}</span>` : ''); e.title = 'Победа, без возвратов, без подсказок'; e.setAttribute('role', 'img'); e.setAttribute('aria-label', `Горит звёзд: ${l.filter(Boolean).length} из 3`);
    if (k > 0) { const n = $('.stnote', e); setTimeout(() => n.remove(), D.fast ? 0 : 3200); }
  }
  const cost = k => live() || G.over || !lit()[k] ? '' : `<em class="cost" title="Погаснет звезда">−${star(1)}</em>`;
  function panel() {
    const n = G.view == null ? G.moves.length : G.view, can = !G.over && !G.wait && G.view == null && G.moves.length > (G.color === 'b' ? 1 : 0);
    /* Подтверждение встаёт на место кнопок, чтобы ничего не прыгало */
    if (G.ask && !G.over) { $('#panel').innerHTML = `<nav class="tools ask">${btn('yes', 'Походить', 'main', 'check')}${btn('no', 'Отмена')}</nav>`; return; }
    if (G.wait && !G.over) { $('#panel').innerHTML = `<nav class="tools ask">${btn('undo', 'Вернуть ход', 'main', 'undo')}${btn('leave', 'Оставить')}</nav>`; return; }
    /* Одна строка кнопок во всех состояниях: так под доской ничего не наезжает на ходы */
    const go = (a, t, c = '', ic = '') => btn(a, t, 'fit ' + c, ic), prev = tool('prev', 'Назад', 'back', '', n < 1), next = tool('nextp', 'Вперёд', 'next', '', G.view == null);
    $('#panel').innerHTML = `<nav class="tools${G.view != null || G.over ? ' mix' : ''}">${G.view != null ? prev + next + go('from', 'Играть отсюда' + cost(1), 'main') + go('tolive', G.over ? 'К концу' : 'К партии')
      : G.over ? prev + go('torev', 'Разобрать партию', 'main') + go('again', 'Реванш') + tool('menu', 'Ещё', 'more')
      : tool('hint', (G.hint ? 'Показать' : 'Подсказка') + cost(2), 'bulb', G.hint ? 'hot' : '', !myTurn()) + (U.board && U.board.q.length ? tool('unpre', 'Отменить', 'close', 'hot') : tool('undo', 'Вернуть' + cost(1), 'undo', '', !can && !G.wait)) + prev + (G.cut ? tool('uncut', 'Как было', 'retry', 'hot') : next) + tool('menu', 'Ещё', 'more')}</nav>`;
  }
  const paint = x => { const e = $('#talk'); if (e) e.innerHTML = x ? U.say(...x) : ''; if (!x || !live()) return; U.tuck(); if (document.documentElement.classList.contains('wide')) { G.tall = Math.max(G.tall || 0, Math.min(e.offsetHeight || 0, 220)); e.style.minHeight = G.tall + 'px'; } }; // место под реплику только растёт, список ходов не скачет назад
  /* Реплика принадлежит текущей позиции: если сейчас открыт старый ход, она подождёт возвращения */
  const talk = (t, mood = '', extra = '', badge = '') => { if (!G) return; G.talk = [t, mood, extra, badge]; if (G.view == null) paint(G.talk); };
  const hush = () => { G.talk = null; paint(); }, unsay = () => { hush(); $$('.bubble').forEach(e => { e.textContent = ''; e.classList.add('nil'); }); };
  const shown = () => G.view == null ? G.moves.length : G.view;
  /* Слова и шкала для того хода, который сейчас на доске */
  function recall() { gauge(); if (G.view == null) { if (live() || G.talk) paint(G.talk); return; } if (live()) note(G.view); else { paint(); $$('.bubble').forEach(e => e.classList.add('old')); } }
  function gauge() {
    if (!live() || !S().live.bar) return; const n = shown(), end = D.terminal(G.fens[n]), last = G.view == null; if (end || (G.over && last)) return U.ebar(end === 'mate' ? G.fens[n].split(' ')[1] === 'w' ? 0 : 100 : end ? 50 : G.ev ? G.ev[0] : 50, null, 'w', 'Партия окончена');
    const ev = G.evs[n]; if (ev) { G.ev = last ? ev : G.ev; U.ebar(...ev); return; } U.ebar(50); const g = G, t = U.token; anAt(n).then(a => { if (g === G && !stale(t)) bar(a, n); }).catch(() => {});
  }
  async function anAt(i) { if (D.terminal(G.fens[i])) return null; const g = G, f = G.fens[i], a = await flush(G.an[i]); if (a || g !== G || G.fens[i] !== f) return a; const e = await U.engine(); if (g !== G || G.fens[i] !== f) return null; G.an[i] = e.analyse(f, { nodes: 250000, multipv: 3, prio: 4 }); return flush(G.an[i]); }
  async function note(n) {
    const co = S().coach, i = n - 1, me = m => paint(m); if (!n) return me([co === 'zahar' ? 'Самое начало, ещё никто не ходил.' : 'Начало партии. Все на своих местах, скука.']);
    const key = co + i, mine = sideAt(i) === G.color, old = G.notes[key]; if (old) return me(old); me([`${mine ? 'Ты пошёл' : 'Я пошёл'} ${D.sanRu(G.sans[i])}. ${co === 'zahar' ? 'Сейчас вспомню, что тут было.' : 'Дайте вспомнить.'}`, 'think']);
    const g = G, t = U.token; let b, a; try { [b, a] = await Promise.all([anAt(i), anAt(n)]); } catch (e) { return; } if (g !== G || stale(t) || !b) return;
    const op = D.openingOf(G.fens), j = D.judge(G.fens[i], G.moves[i], b, a, { book: op.known[i], prevTo: i ? G.moves[i - 1].slice(2, 4) : null, prevTook: i && /x/.test(G.sans[i - 1]) }), bad = D.BAD.has(j.cls);
    G.notes[key] = [D.comment(co, j, { mine, self: true, fen: G.fens[i], u: G.moves[i], opening: op.names[n], fresh: op.names[n] && op.names[n] !== op.names[i] ? 'name' : '', lastBook: false }), mine ? bad ? 'worry' : j.cls === 'best' ? 'happy' : '' : bad ? 'oops' : '', '', j.cls];
    if (mine && !G.cls[i]) G.cls[i] = j.cls; if (G.view === n && S().coach === co) me(G.notes[key]);
  }
  function botSay(k, p = 1, o = '') { if (live() || Math.random() > p) return false; const t = $('#bsay') && D.botLine(G.bot, k, o); if (!t) return false; speak(t); return true; }
  /* Фраза остаётся в облачке до следующей, старая бледнеет. Место под облачко занято всегда, поэтому доска не прыгает */
  const speak = t => { G.saidAt = G.moves.length; $$('.bubble').forEach(e => { e.textContent = t; e.classList.toggle('sm', t.length > 42); e.classList.remove('pop', 'old', 'nil'); void e.offsetWidth; e.classList.add('pop'); }); };

  /* ---------- Ходы ---------- */
  function apply(u, spent) {
    const m = D.mv(G.chess, u); push(m); if (G.clk) { G.clk.push(spent); G.kept = Date.now(); } G.hint = null; G.view = null; const s = D.soundOf(m); if (s) D.play(s); keep(); return m;
  }
  function warm() { // пока игрок думает, готовим анализ
    if (!G || G.over) return; const i = G.fens.length - 1, t = U.token;
    U.engine().then(e => { if (stale(t)) return; if (live()) { if (!G.an[i]) G.an[i] = e.analyse(G.fens[i], { nodes: 300000, multipv: 3, prio: 3 }); } else G.fens.forEach((f, j) => { if (!G.an[j]) G.an[j] = D.terminal(f) ? Promise.resolve(null) : e.analyse(f, { nodes: D.NODES, multipv: 2, prio: 0 }); }); }).catch(() => {});
  }
  const flush = l => l && (async a => { a = await a; return a && !a.dropped && a.lines.length ? a : null; })(l);
  function myMove(u, sure, spent) {
    const from = canFrom(); if (!from && !myTurn()) return;
    if (S().confirm && !sure) { // показываем ход на доске и ждём подтверждения
      const c = new Chess(from ? G.fens[G.view] : G.fens.at(-1)); D.mv(c, u); G.ask = u; U.board.set(c.fen(), { last: u }); U.board.allow(null); panel(); return;
    }
    G.ask = null; if (from) trim(G.view); else G.cut = null; const at = Date.now(), m = apply(u, spent); if (live()) { const over = finish(); if (!over) { show(); coachMove(m, at); } return; }
    if (finish()) return; show(); if (G.moves.length - (G.saidAt || 0) > 3) $$('.bubble').forEach(e => e.classList.add('old')); seen(m); if (G.talk) hush(); reply(m);
  }
  async function reply(prev) {
    const t = U.token, n = G.moves.length, t0 = Date.now(); let e; try { e = await U.engine(); } catch (x) { if (!stale(t)) talk(U.ENGERR, 'shocked'); return; }
    if (stale(t) || n !== G.moves.length || G.over) return; G.think = true; if (!live()) warm(); const quick = G.chess.isCheck() || G.chess.moves().length < 3 || !!(prev && prev.captured), k = G.clk, left = k ? k.left(G.chess.turn()) : 0, plan = k ? n ? D.think(G.id, k.tc, left, { quick, early: n < 12 }) : 900 : 0;
    if (k) k.cap = Math.min(plan, left); // сколько сосед решил думать; если телефон считает дольше, часы соседа ждут
    const u = await D.botMove(G.bot, G.fens[n], e), nx = new Chess(G.fens[n]), mm = D.mv(nx, u), back = prev && prev.captured && mm.to === prev.to;
    await U.wait((k ? plan : back ? 260 : 380 + Math.random() * 420) - (Date.now() - t0)); if (stale(t) || n !== G.moves.length || G.over) return; G.think = false; if (k && k.running && plan >= left) return flag(G.chess.turn());
    const was = G.view != null, m = apply(u, k ? plan : null); if (finish()) return; show(); if (was) recall();
    warm(); if (live()) { if (await ahead(t)) G.gave = 0; else if (!stale(t)) after(n); return; } chatter(m, n); ahead(t);
  }
  /* Ход, сделанный заранее: соперник ответил, и он играется сам. С часов снимает ровно десятую секунды */
  async function ahead(t) {
    const b = U.board; if (!b.q.length) return false; await U.wait(100); if (stale(t) || !myTurn()) { b.pre = null; return false; }
    const u = b.takePre(); if (!u) { panel(); return false; } myMove(u, true, 100); return true;
  }
  /* Реплика соседа зависит от того, что случилось на доске. Сначала редкие события, потом обычные, просто так говорит реже всего */
  const once = (k, p, o) => { G.did = G.did || {}; return !G.did[k] && (G.did[k] = 1) && botSay(k, p, o); };
  const seen = m => m.promotion ? botSay('promo2') : m.captured === 'q' ? botSay('lostq') : /\+/.test(m.san) ? botSay('checked', .7) : m.captured && D.V[m.captured] >= 3 ? botSay('lost', .7) : /^O-O/.test(m.san) && once('cas2', .5);
  const few = f => [...f.split(' ')[0]].reduce((s, x) => s + ({ n: 3, b: 3, r: 5, q: 9 }[x.toLowerCase()] || 0), 0) <= 20;
  async function chatter(m, n) {
    waitSay(); const t = U.token;
    if (m.promotion) return void botSay('promo'); if (m.captured === 'q') return void botSay('takeq'); if (/\+/.test(m.san)) return void botSay('check', .75); if (/^O-O/.test(m.san)) return void botSay('castle', .75); if (m.captured && D.V[m.captured] >= 3) return void botSay('take', .7);
    const op = n >= 5 && n <= 18 && !(G.did || {}).open && D.openingSettled(D.openingOf(G.fens)); if (op && once('open', .85, op.length > 28 ? op.split(',')[0] : op)) return; // называет дебют, только когда он определился
    const [now, mine, was] = (await Promise.all([n, n - 1, n - 2].map(i => i >= 0 ? flush(G.an[i]) : null))); if (stale(t) || G.moves.length !== n + 1 || G.over) return; // n: позиция перед ходом соседа, n - 1: перед твоим
    const p = now ? D.winp(now.lines[0]) : 50; if (now && mine) {
      const y = D.winp(mine.lines[0]), l2 = mine.lines[1], hit = mine.lines[0].pv[0] === G.moves[n - 1];
      if (p - (100 - y) > 16) return void botSay('luck', .8); if (was && D.winp(was.lines[0]) - (100 - y) > 16 && p < 60) return void botSay('bad', .75);
      if (hit && l2 && y - D.winp(l2) > 14 && !D.mv(new Chess(G.fens[n - 1]), G.moves[n - 1]).captured) return void botSay('good', .8);
    }
    if (few(G.fens.at(-1)) && once('end', .9)) return; const q = n - (G.saidAt || 0); if (n > 12 && q > 4) { if (p > 80 && once('up', .8)) return; if (p < 20 && once('down', .8)) return; }
    if (n > 3) botSay('mid', q >= 10 ? .7 : q >= 6 ? .35 : .08); // чем дольше сосед молчал, тем скорее заговорит
  }
  let slowT; function waitSay() { clearTimeout(slowT); if (live() || (G.slow || 0) >= 2) return; const t = U.token, n = G.moves.length; slowT = setTimeout(() => { if (stale(t) || G.over || n !== G.moves.length || document.hidden || $('#sheet').innerHTML) return; G.slow = (G.slow || 0) + 1; botSay('slow'); }, 40000 + Math.random() * 25000); }

  /* ---------- Коуч по ходу партии ---------- */
  /* О дебюте говорим один раз: когда появилось название с новой идеей */
  const fresh = name => { if (!name) return null; const i = D.ideaOf(name), k = i ? i.key : name; G.ops = G.ops || new Set(); const changed = name !== G.opn; G.opn = name; if (G.ops.has(k)) return { name, fresh: false, changed }; G.ops.add(k); return { name, fresh: true, changed }; };
  async function coachMove(m, at) {
    const t = U.token, i = G.moves.length - 1, co = S().coach; G.busy = true; G.fb = null; let e; try { e = await U.engine(); } catch (x) { G.busy = false; talk(U.ENGERR, 'shocked'); return; }
    const look = nd => Promise.all([nd ? e.analyse(G.fens[i], { nodes: nd, multipv: 3, prio: 6 }) : flush(G.an[i]), e.analyse(G.fens[i + 1], { nodes: nd ? nd * .75 | 0 : 250000, multipv: 2, prio: 6 })]);
    let [b, a] = await look(0); if (stale(t)) return; if (!b) [b, a] = await look(250000); if (stale(t) || !b || !b.lines.length || !a.lines.length) { G.busy = false; if (!stale(t)) reply(m); return; }
    const op = D.openingOf(G.fens), o = { book: op.known[i], prevLoss: G.gave, prevTo: i ? G.moves[i - 1].slice(2, 4) : null, prevTook: i && /x/.test(G.sans[i - 1]) }; let j = D.judge(G.fens[i], G.moves[i], b, a, o);
    if (['mistake', 'blunder', 'miss'].includes(j.cls)) { [b, a] = await look(600000); if (stale(t)) return; j = D.judge(G.fens[i], G.moves[i], b, a, o); } // прежде чем ругать, считаем глубже
    G.busy = false; G.cls[i] = j.cls; bar(a, i + 1); if (!G.an[i + 1] && !D.terminal(G.fens[i + 1])) G.an[i + 1] = Promise.resolve(a); G.mood = j.cls === 'great' || j.cls === 'brill' ? 'proud' : j.cls === 'best' ? 'happy' : j.cls === 'inaccuracy' ? 'think' : '';
    if (['mistake', 'blunder', 'miss'].includes(j.cls) && S().live.stop) {
      G.wait = true; G.j = j; G.ja = [b, a]; G.view = null; D.play('bad'); show(); gauge(); talk([D.onMove(co, j, null, { fen: G.fens[i], u: G.moves[i] }), COACHES[co].v.play.again], j.cls === 'blunder' ? 'shocked' : 'warn', '', j.cls);
      if (D.LOSES.has(j.x.kind) && j.x.replyPv[0]) U.board.marks({}, [[j.x.replyPv[0], 'bad']]); return;
    }
    G.fb = { t: D.onMove(co, j, fresh(op.names[i + 1]), { fen: G.fens[i], u: G.moves[i] }), cls: j.cls }; G.notes[co + i] = [G.fb.t, G.mood, '', j.cls]; show(); talk(G.fb.t, G.mood, '', j.cls); await U.wait(450); if (!stale(t) && G.moves.length === i + 1) reply(m);
  }
  function bar(a, i) { if (!a || !a.lines.length || !G.fens[i]) return; const w = G.fens[i].split(' ')[1], p = D.winp(a.lines[0]), ev = G.evs[i] = [w === 'w' ? p : 100 - p, a.lines[0], w]; if (i === G.fens.length - 1) G.ev = ev; if (S().live.bar && i === shown()) U.ebar(...ev); }
  /* После ответа коуча: угроза, промах, шах или просто «твой ход» */
  async function after(n) {
    const t = U.token, i = G.moves.length, co = S().coach, was = G.ev && (G.color === 'w' ? G.ev[0] : 100 - G.ev[0]); let a = await flush(G.an[i]); if (stale(t) || G.moves.length !== i) return;
    if (!a) { G.an[i] = U.eng().analyse(G.fens[i], { nodes: 300000, multipv: 3, prio: 6 }); a = await G.an[i]; if (stale(t) || G.moves.length !== i || !a.lines.length) return; }
    bar(a, i); const now = D.winp(a.lines[0]); const op = D.openingOf(G.fens); G.gave = was == null || op.known[i - 1] ? 0 : Math.max(0, now - was);
    const full = Math.ceil(i / 2), tip = full >= 12 && full - (G.tipAt || 0) >= 8 ? (now > 80 ? 'ahead' : now < 22 ? 'behind' : null) : null, r = D.onReply(co, G.fens[i], { warn: S().live.warn, gave: G.gave, win: a.lines[0].mate, tip, known: G.warned });
    if (tip && r.t === COACHES[co].v.play[tip]) G.tipAt = full; G.warned = r.sq || null;
    const nm = r.idle && op.known[i - 1] && op.names[i] !== op.names[i - 1] ? fresh(op.names[i]) : null; if (nm && nm.fresh) { r.t = D.openSay(co, nm.name); r.idle = false; }
    const fb = G.fb; talk(r.idle && fb ? [fb.t] : [fb && fb.t, r.t], r.mood || G.mood, '', fb ? fb.cls : ''); G.mk = r.arrow ? [r.sq ? { [r.sq]: 'warn' } : {}, [[r.arrow, 'bad']]] : null; if (r.arrow && G.view == null) U.board.marks(r.sq ? { [r.sq]: 'warn' } : {}, [[r.arrow, 'bad']]);
  }

  /* ---------- Конец ---------- */
  function finish(how) {
    const c = G.chess, resigned = how === 'resign', flag = /^flag/.test(how || ''); let res = null; if (resigned || how === 'flagme') res = 'loss'; else if (how === 'flaghim') res = 'win'; else if (how === 'flag0') res = 'draw'; else if (c.isCheckmate()) res = c.turn() === G.color ? 'loss' : 'win'; else if (c.isGameOver()) res = 'draw'; if (!res) return false;
    if (G.clk) G.clk.stop(); G.over = res; G.wait = false; G.hint = G.ask = G.cut = null;
    if (!live()) { const b = S().bots[G.id] = S().bots[G.id] || { s: [0, 0, 0] }; b[res] = (b[res] || 0) + 1; if (res === 'win') { const had = D.stars(G.id).slice(); lit().forEach((x, i) => { if (x) D.addStar(G.id, i); }); G.had = had; } }
    else if (res === 'win') S().cwins[G.lvl] = (S().cwins[G.lvl] || 0) + 1;
    G.rec = { t: Date.now(), bot: G.id, coach: G.coach && S().coach, name: live() ? COACHES[S().coach].name : G.bot.name, color: G.color, moves: G.moves.slice(), start: G.start, res, ...(resigned ? { how: 'resign' } : {}), ...(G.back && G.back.length ? { back: G.back } : {}), ...(G.clk ? { tc: G.clk.tc.key, ck: G.clk.save().ck } : {}) }; S().cur = null; D.addGame(G.rec); G.dayl = G.moves.length >= 12 || res === 'win' ? D.markDay() : null;
    if (live() && c.isCheckmate()) G.cls[G.moves.length - 1] = res === 'win' ? 'best' : undefined;
    show(); D.play(res === 'win' ? 'win' : res === 'loss' ? 'lose' : 'draw');
    const co = S().coach; let say1 = live() ? D.playLine_(co, 'play', res === 'loss' ? 'lose' : res) : D.botLine(G.bot, res === 'draw' ? 'draw' : (res === 'win' ? 'lose' : 'win') + (flag ? 'T' : '')) || D.botLine(G.bot, res === 'win' ? 'lose' : 'win'); for (let i = 0; i < 12 && !live() && how && /мат(?![а-яё])|мата/i.test(say1); i++) say1 = D.botLine(G.bot, res === 'win' ? 'lose' : 'win'); if (!live() && say1) speak(say1);
    const why = resigned ? 'Партия сдана' : how === 'flagme' ? 'У тебя вышло время' : how === 'flaghim' ? 'У соперника вышло время' : how === 'flag0' ? 'Время вышло, но поставить мат сопернику нечем' : res === 'draw' ? drawWhy(c) : `Мат на ${Math.ceil(G.moves.length / 2)}-м ходу`; if (live()) { talk(resigned ? 'Бывает. Разберём, где повернулось.' : say1, res === 'loss' ? resigned ? 'sad' : 'happy' : res === 'win' ? 'shocked' : 'calm'); gauge(); } else hush();
    const g = G, t = U.token; g.gist = null; U.engine().then(e => D.sketch({ fens: g.fens, moves: g.moves, sans: g.sans, an: g.an, cls: live() ? g.cls : null, color: g.color }, e, () => !stale(t) && G === g)).then(s => { if (!s || G !== g) return; g.gist = { rows: D.gistRows(s.count), x: D.plot(s, res, how || (c.isStalemate() ? 'pat' : '')) }; grow('#gist', gist()); offer(g, s); }).catch(() => { const e = $('#gist'); if (e) e.remove(); });
    const box = () => { if (G === g && U.view === 'play' && G.view == null) $('#over').innerHTML = `<div class="res" role="dialog" aria-label="Итог партии">${U.round('hideover', 'Скрыть', 'close')}<div class="rh">${live() ? '' : `<span class="mug">${face(G.id)}</span>`}<span><h2>${{ win: 'Победа!', loss: 'Поражение', draw: 'Ничья' }[res]}</h2><p class="muted">${why}</p></span></div><div id="gist" aria-live="polite">${gist()}</div><div id="lost">${lostRow()}</div>${U.dayLine(G.dayl)}${live() ? '' : starRows()}<div class="acts big col">${btn('torev', 'Разобрать партию', 'main')}</div><div class="acts big">${btn('again', 'Реванш')}${btn(live() ? 'coachset' : 'bots', live() ? 'Другая сила' : 'Другой сосед')}</div></div>`; }; if (resigned || flag || !U.endPause) box(); else setTimeout(box, U.endPause); // сначала видно сам мат, потом итог
    return true;
  }
  /* Упущенное в этой партии. Проверка идёт, даже если игрок уже ушёл во двор: завтра коуч об этом напомнит. Новая партия её прекращает */
  async function offer(g, s) {
    const e = await U.engine(), l = await D.lost({ fens: g.fens, moves: g.moves, color: g.color, book: s.book }, s.an, e, () => G === g).catch(() => null); if (!l || !l.length || G !== g) return;
    g.lost = D.keepLost(l, g.rec); if (U.view === 'play') grow('#lost', lostRow());
  }
  /* Окошко итога подрастает, когда приходит счёт ходов и упущенное: нижние кнопки остаются под пальцем, растёт верх */
  const grow = (id, html) => { const x = $(id), r = x && x.closest('.res'); if (!x) return; const k = r && $('.acts', r), top = () => k ? k.getBoundingClientRect().top : 0, was = top(); x.innerHTML = html; const d = top() - was; if (d > 1) { const o = $('#over').getBoundingClientRect(), at = +(r.dataset.up || 0), up = at + Math.min(d, Math.max(0, r.getBoundingClientRect().top - o.top - 4)); r.dataset.up = up; r.style.translate = `0 ${-up}px`; } };
  const lostRow = () => G.lost && G.lost.length ? btn('lost', D.lostBtn(G.lost), 'teal', 'target') : '';
  /* Коуч сразу говорит, как шла партия, и прикидывает оценки ходов */
  const gist = () => { const co = S().coach, s = G.gist, ph = s && D.gistSay(co, s.x); return `<div class="gs g-${co}"><span class="mug sm">${face(co, s ? G.over === 'loss' ? 'calm' : 'happy' : 'think')}</span><p class="gsay">${s ? ph.map(esc).join(' ') : 'Прикидываю, как прошла партия.'}</p></div>${s ? `<ul class="gn10">${s.rows.map(([k, n]) => `<li title="${D.CLS[k][0]}">${D.badge(k)}<b>${n}</b><small>${D.CLS[k][0]}</small></li>`).join('')}</ul><p class="muted sm">Твои ходы, примерно. После разбора числа могут измениться.</p>` : ''}`; };
  /* Каждая звезда со своим условием: получена, была раньше или нет */
  const starRows = () => { const l = lit(), had = G.had || D.stars(G.id); return `<div class="sts">${['Победа', 'Без возвратов', 'Без подсказок'].map((t, i) => { const on = l[i], old = !on && had[i]; return `<p class="${on ? 'y' : ''}">${star(on || old)}<span>${t}</span>${old ? '<small>уже есть</small>' : on ? '' : G.over !== 'win' && i ? '<small>нужна победа</small>' : ''}</p>`; }).join('')}</div>`; };
  const drawWhy = U.drawWhy = c => c.isStalemate() ? 'Пат: ходить некуда, но и шаха нет' : c.isThreefoldRepetition() ? 'Позиция повторилась в третий раз' : c.isInsufficientMaterial() ? 'Поставить мат больше нечем' : 'Пятьдесят ходов без взятий и ходов пешками';

  /* ---------- Кнопки ---------- */
  async function hintAct() {
    if (!myTurn()) return; const co = S().coach;
    unask(); if (G.hint) { const h = G.hint; talk(D.hintShow(co, h), 'happy'); U.board.marks({}, [[h.u, 'hint']]); G.hint = null; panel(); return; }
    const t = U.token, n = G.moves.length; G.busy = true; panel(); talk('Секунду, смотрю.', 'think');
    try { const h = await D.hint(G.fens[n], await U.engine(), { prev: G.moves.at(-1), took: !!G.caps.at(-1), opening: D.openingOf(G.fens).name }); if (stale(t)) return; G.busy = false; if (n !== G.moves.length || !h) return panel(); G.hint = h; G.hints++; keep(); lamps(); talk(D.hintText(co, h), h.key === 'danger' ? 'warn' : 'think'); const q = {}; h.squares.forEach(s => q[s] = 'hint'); U.board.marks(q, []); panel(); }
    catch (e) { if (!stale(t)) { G.busy = false; talk(U.ENGERR, 'shocked'); panel(); } }
  }
  /* Возврат к позиции после n-го хода: всё, что было дальше, стирается, но до следующего своего хода это можно вернуть одной кнопкой */
  /* Возвращённые ходы не пропадают: их потом разберёт коуч */
  const taken = from => { G.back = G.back || []; for (let i = from; i < G.moves.length; i++) if (sideAt(i) === G.color && !G.back.some(x => x.fen === G.fens[i] && x.u === G.moves[i])) G.back.push({ i, fen: G.fens[i], u: G.moves[i] }); G.back = G.back.slice(-10); };
  const cutTo = () => { if (G.clk) G.clk.cut(G.moves.length); const f = G.fens.length, m = G.moves.length; for (const k of ['an', 'evs']) G[k].length = Math.min(G[k].length, f); G.cls.length = Math.min(G.cls.length, m); G.notes = Object.fromEntries(Object.entries(G.notes).filter(([k]) => +k.replace(/\D/g, '') < m)); G.ev = G.evs[f - 1] || null; G.mk = null; };
  function trim(n) {
    U.token++; if (n < G.moves.length) G.cut = { clk: G.clk && G.clk.save(), moves: G.moves.slice(), cls: G.cls.slice(), an: G.an.slice(), evs: G.evs.slice(), notes: G.notes, hints: G.hints, backs: G.backs, wait: G.wait, j: G.j, talk: G.talk, back: (G.back || []).slice() }; taken(n); G.wait = G.busy = G.think = false; G.view = null;
    while (G.moves.length > n) { G.chess.undo(); G.moves.pop(); G.sans.pop(); G.caps.pop(); G.fens.pop(); }
    cutTo(); G.backs++; G.hint = G.fb = G.warned = null; U.board.pre = null;
  }
  const evalNow = () => { if (live()) gauge(); };
  function fromHere() {
    if (G.view == null) return; const n = G.view;
    if (G.over) return U.playAt({ mode: G.mode, bot: G.id, coach: G.coach, lvl: G.lvl, ...(G.clk ? { tc: G.clk.tc.key, ck: G.clk.ck.slice(0, n) } : {}) }, G.color, G.start, G.moves.slice(0, n));
    trim(n); D.play('move'); keep(); show(); if (live()) talk(D.playLine_(S().coach, 'play', 'back')); else botSay('back') ? hush() : unsay(); evalNow(); if (G.chess.turn() !== G.color) reply(); else warm();
  }
  function uncut() {
    const c = G.cut; if (!c || G.over) return; U.token++; G.cut = null; while (G.moves.length) { G.chess.undo(); G.moves.pop(); } G.sans = []; G.caps = []; G.fens.length = 1; for (const u of c.moves) push(D.mv(G.chess, u)); if (c.clk) { G.clk.ck = c.clk.ck.slice(); G.clk.fresh(); G.clk.used = c.clk.used; }
    Object.assign(G, { cls: c.cls, an: c.an, evs: c.evs, notes: c.notes, hints: Math.max(c.hints, G.hints), backs: c.backs, back: c.back, wait: c.wait, j: c.j, busy: false, think: false, view: null, hint: null, fb: null }); keep(); show({ still: true });
    if (live()) { if (c.talk) talk(...c.talk); evalNow(); } else hush(); if (!G.wait) { if (G.chess.turn() !== G.color) reply(); else warm(); }
  }
  function undo() {
    if (unask()) return; if (U.board.q.length) { U.board.pre = null; return; }
    if (G.over || !G.moves.length) return; const w = G.wait, mine = G.chess.turn() === G.color, k = w ? 1 : mine ? 2 : 1; if (mine && !w && G.moves.length < 2) return;
    if (w && G.j && G.ja) { const m = { fen: G.fens.at(-2), u: G.moves.at(-1), b: G.ja[0], a: G.ja[1] }, i = G.moves.length - 2; D.task(m, U.eng && U.eng(), i >= 0 ? { fen: G.fens[i], u: G.moves[i] } : null).then(T => { D.addErr(m, T, null); D.save(); }).catch(() => {}); } taken(G.moves.length - k);
    U.token++; G.cut = null; G.wait = G.busy = G.think = false; for (let i = 0; i < k; i++) { G.chess.undo(); G.moves.pop(); G.sans.pop(); G.caps.pop(); G.fens.pop(); }
    cutTo(); G.backs++; G.hint = G.fb = null; G.view = null; U.board.pre = null; D.play('move'); keep(); show();
    if (live()) { talk(D.playLine_(S().coach, 'play', 'back')); evalNow(); } else botSay('back') ? hush() : unsay();
    warm();
  }
  const unask = () => { if (G.ask) { G.ask = null; show({ still: true }); return true; } };
  function step(d) { if (U.view !== 'play') return; const n = G.view == null ? G.moves.length : G.view; look(n + d); }
  function look(n) { G.ask = null; n = Math.max(0, Math.min(G.moves.length, n)); G.view = n === G.moves.length ? null : n; show(); recall(); if (G.view != null) return; if (G.wait) U.board.marks({}, G.j && D.LOSES.has(G.j.x.kind) && G.j.x.replyPv[0] ? [[G.j.x.replyPv[0], 'bad']] : []); else if (G.mk && myTurn()) U.board.marks(...G.mk); }
  U.playNav = { prev: () => step(-1), nextp: () => step(1), first: () => look(0), last: () => look(1e4), ply: i => look(+i) };
  U.settingsExtra = () => U.view === 'play' && G && live() ? U.tog('stog:stop', S().live.stop, 'Останавливать на ошибке') + U.tog('stog:warn', S().live.warn, 'Предупреждать об угрозах') : '';
  const menu = () => U.sheet(`<h2>Партия</h2><div class="menu">${btn('mflip', 'Перевернуть доску', '', 'flip')}${G.over ? '' : btn('resign', 'Сдаться', '', 'flag')}${btn('mnew', 'Начать заново', '', 'retry')}${btn('look2', 'Доска и фигуры', '', 'board')}${btn('settings', 'Настройки', '', 'gear')}${btn('home', 'Выйти во двор', '', 'back')}</div>${G.over ? '' : '<p class="muted sm">Если выйти во двор, партия сохранится.</p>'}`);
  Object.assign(U.A, {
    lost: () => { if (G && G.lost) U.go('train', { kind: 'game', list: G.lost }); },
    cont: k => U.resume(typeof k === 'string' ? k : ''), unpre: () => { U.board.pre = null; }, hint: hintAct, undo, menu, from: fromHere, uncut, mflip: () => { U.close(); U.A.flip(); }, tolive: () => look(1e4), hideover: () => { $('#over').innerHTML = ''; },
    yes: () => { const u = G.ask; if (u) { G.ask = null; myMove(u, true); } }, no: unask,
    stog: k => { S().live[k] = !S().live[k]; D.save(); U.A.settings(); },
    leave: () => { if (!G.wait) return; G.wait = false; G.view = null; G.fb = null; show(); talk(D.playLine_(S().coach, 'play', 'leave')); reply(); },
    resign: () => { U.sheet(`<h2>Сдаёшься?</h2><div class="acts big">${btn('resign2', 'Сдаться', 'danger')}${btn('close', 'Играть дальше')}</div>`); },
    resign2: () => { U.close(); if (G.over) return; U.token++; G.busy = false; G.view = null; if (G.moves.length < 2) { S().cur = null; D.save(); U.go('home'); } else finish('resign'); },
    mnew: () => { const c = G.color; U.newGame(live() ? { mode: 'coach', coach: S().coach, lvl: G.lvl } : { mode: 'bot', bot: G.id, tc: G.clk && G.clk.tc.key }, c); },
    again: () => { const r = U.view === 'review' ? U.rev().rec : null; if (r) U.newGame(r.coach ? { mode: 'coach', coach: S().coach, lvl: S().live.lvl } : { mode: 'bot', bot: r.bot, tc: r.tc }, r.color === 'w' ? 'b' : 'w'); else U.newGame(live() ? { mode: 'coach', coach: S().coach, lvl: G.lvl } : { mode: 'bot', bot: G.id, tc: G.clk && G.clk.tc.key }, D.other(G.color)); },
    torev: () => { const g = G; if (!live()) warm(); U.go('review', { rec: g.rec, an: live() ? [] : g.an }); },
    swap: () => { S().coach = S().coach === 'zahar' ? 'baron' : 'zahar'; D.save(); if (U.view === 'play') { if (live()) { G.coach = S().coach; keep(); $('#stop .nm b').textContent = COACHES[S().coach].name; talk(G.wait ? [D.onMove(S().coach, G.j, null, { fen: G.fens.at(-2), u: G.moves.at(-1) }), COACHES[S().coach].v.play.again] : D.playLine_(S().coach, 'play', 'quiet'), G.wait ? 'warn' : '', '', G.wait ? G.j.cls : ''); if (G.view != null) recall(); } else if (G.hint) talk(D.hintText(S().coach, G.hint)); else if (G.talk) hush(); } else if (U.view === 'puz') U.puzSwap(); else if (U.view === 'open_' || U.view === 'drill') U.learnSwap(); else if (U.view === 'basics') U.basicsSwap(); else if (U.revSwap) U.revSwap(); }
  });
  for (const k of ['prev', 'nextp', 'first', 'last', 'ply']) U.A[k] = (...a) => { const n = U.view === 'play' ? U.playNav : U.view === 'review' ? U.revNav : null; if (n && n[k]) n[k](...a); };
})(globalThis.D);
