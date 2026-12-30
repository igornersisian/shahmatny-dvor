/* Двое за одной доской: телефон передают друг другу или кладут на стол между собой */
(function (D) {
  'use strict';
  const { U, icon, uci, mv } = D, { $, btn, tool } = U, S = () => D.S(), stale = t => t !== U.token || !G;
  let G = null, anew = false, timer = null; U.duo = () => G;
  const WHO = { w: 'Белые', b: 'Чёрные' }, table = () => S().duoTurn === 'table', began = () => S().duo && S().duo.moves.length > 0;

  /* ---------- Перед игрой ---------- */
  U.screens.duoset = () => {
    const c = !anew && began() ? S().duo : null, kinds = [['pass', 'Передаём из рук в руки', 'Доска сама поворачивается к тому, чей ход', 'flip'], ['table', 'Лежит между нами', 'Чёрные фигуры и часы смотрят на второго игрока', 'board']];
    U.app.innerHTML = `<main class="pickbot one"><header class="bar">${U.round('home', 'Во двор', 'back')}<div class="ttl"><b>Вдвоём</b></div>${U.round('settings', 'Настройки', 'gear')}</header><div class="wrap duo"><h2>Как держите телефон</h2><div class="kinds" role="radiogroup" aria-label="Как держите телефон">${kinds.map(([k, n, s, ic]) => `<button type="button" role="radio" aria-checked="${(S().duoTurn || 'pass') === k}" class="kind" data-act="dkind:${k}"><span class="ti">${icon(ic)}</span><span><b>${n}</b><small>${s}</small></span></button>`).join('')}</div>
${c ? '' : `<h2>Время каждому</h2>${U.times()}`}<div class="go" id="go">${c ? `<p class="unft"><b>Партия не доиграна</b><span>${U.moves(Math.ceil(c.moves.length / 2))}, ходят ${c.moves.length % 2 ? 'чёрные' : 'белые'}${c.tc ? ', ' + D.tc(c.tc).name : ''}</span></p>${btn('dcont', 'Продолжить', 'main')}${btn('danew', 'Начать заново')}` : btn('dstart', 'Начать партию', 'main')}</div></div></main><div id="sheet"></div>`;
  };

  /* ---------- Партия ---------- */
  const setup = (o = {}) => { const g = { chess: new Chess(), moves: [], sans: [], caps: [], fens: [U.START], over: null, clk: D.tc(o.tc) ? new D.Clock(D.tc(o.tc), 'w', { ck: o.ck, used: o.used }) : null }; for (const u of o.moves || []) push(g, mv(g.chess, u)); return g; };
  const push = (g, m) => { g.moves.push(uci(m)); g.sans.push(m.san); g.caps.push(m.captured ? D.other(m.color) + m.captured : ''); g.fens.push(g.chess.fen()); };
  const keep = () => { S().duo = G.over || !G.moves.length ? null : { moves: G.moves, ...(G.clk ? { tc: G.clk.tc.key, ...G.clk.save() } : {}) }; D.save(); };
  const hold = () => { if (G && !G.over && U.view === 'duo' && G.clk) keep(); }; addEventListener('pagehide', hold); document.addEventListener('visibilitychange', () => { if (document.hidden) hold(); });
  const strip = c => `<span class="nm me"><b>${WHO[c]}</b><span class="tkk">${U.taken(G.fens.at(-1), c, G.caps)}</span></span><span class="turn"></span>${G.clk ? `<span class="clk d${c}" role="timer" aria-label="${WHO[c]}, время">${icon('clock')}<b></b></span>` : ''}`;
  U.screens.duo = () => {
    U.side = null; U.app.innerHTML = U.table({ title: 'Вдвоём', sub: G.clk ? G.clk.tc.name : 'Без часов', top: ' ', bottom: ' ' }); $('.table').dataset.need = 150; $('.table').classList.add('duot'); if (table()) $('.table').classList.add('flat');
    $('#right').innerHTML = `<div class="moves" id="moves" aria-label="Ходы партии"></div><div id="panel"></div>`;
    U.mkBoard({ flipped: !table() && G.chess.turn() === 'b', onMove: move }); show({ still: true }); run();
  };
  U.onDuoFlip = () => strips();
  function strips() { const low = U.board.flipped ? 'b' : 'w', t = G.chess.turn(); for (const [id, c] of [['#stop', D.other(low)], ['#sbot', low]]) { const e = $(id); e.innerHTML = strip(c); const on = !G.over && t === c; e.classList.toggle('on', on); $('.turn', e).textContent = on ? G.chess.isCheck() ? 'Шах, ваш ход' : 'Ваш ход' : ''; } tick(); }
  function show(o = {}) {
    const last = G.moves.at(-1) || null; U.board.set(G.fens.at(-1), { last, still: o.still }); U.board.allow(G.over ? null : G.chess.turn()); strips();
    $('#moves').innerHTML = U.list(G.sans, G.moves.length).replace(/data-act="ply:\d+"/g, 'tabindex="-1"'); U.scrollList();
    $('#panel').innerHTML = `<nav class="tools">${tool('dundo', 'Вернуть ход', 'undo', '', !G.moves.length || G.over)}${tool('ddraw', 'Ничья', 'hand', '', !!G.over)}${tool('dgive', 'Сдаться', 'flag', '', !!G.over)}${tool('dmenu', 'Ещё', 'more')}</nav>`; U.fit();
  }
  function run() { clearInterval(timer); if (!G.clk) return; if (!G.over) G.clk.go(); const g = G; timer = setInterval(() => { if (G !== g || U.view !== 'duo') { if (G === g && !g.over) { g.clk.stop(); keep(); } clearInterval(timer); return; } tick(); }, 100); tick(); }
  function tick() {
    const k = G.clk; if (!k) return; const on = !G.over && k.running ? k.side(k.n) : null;
    for (const c of ['w', 'b']) { const e = $('.clk.d' + c); if (!e) continue; const v = k.left(c); $('b', e).textContent = D.clockFmt(v); e.classList.toggle('on', on === c); e.classList.toggle('low', v < 20000 && !G.over); }
    if (on && k.left(on) <= 0) end(D.mates(G.chess, D.other(on)) ? D.other(on) : 'd', 'Время вышло' + (D.mates(G.chess, D.other(on)) ? '' : ', но поставить мат сопернику нечем'));
  }
  function move(u) {
    if (G.over || U.view !== 'duo') return; const t = ++U.token, m = mv(G.chess, u); push(G, m); if (G.clk) { G.clk.push(); G.clk.go(); } const s = D.soundOf(m); if (s) D.play(s); keep(); show(); const c = G.chess;
    if (c.isCheckmate()) return end(m.color, `Мат на ${Math.ceil(G.moves.length / 2)}-м ходу`); if (c.isGameOver()) return end('d', U.drawWhy(c));
    if (!table()) turn(t);
  }
  /* Сначала видно сам ход, потом доска поворачивается к другому игроку */
  async function turn(t) { const g = G; U.board.allow(null); await U.wait(650); if (stale(t) || G !== g || g.over || U.view !== 'duo') return; U.board.flip(g.chess.turn() === 'b'); U.board.allow(g.chess.turn()); strips(); }
  const word = r => r === 'd' ? 'Ничья' : `Победили ${r === 'w' ? 'белые' : 'чёрные'}`;
  function end(res, why) {
    if (G.over) return; U.token++; if (G.clk) G.clk.stop(); G.over = res; const rec = G.rec = { t: Date.now(), bot: null, name: 'Вдвоём', duo: res, color: 'w', moves: G.moves.slice(), start: null, res: res === 'd' ? 'draw' : 'other', ...(G.clk ? { tc: G.clk.tc.key, ck: G.clk.save().ck } : {}) };
    S().duo = null; if (G.moves.length > 1) D.addGame(rec); else D.save(); const day = G.moves.length >= 12 || G.chess.isCheckmate() ? D.markDay() : null; show(); D.play(res === 'd' ? 'draw' : 'win'); const g = G;
    const box = () => { if (G === g && U.view === 'duo') $('#over').innerHTML = `<div class="res" role="dialog" aria-label="Итог партии">${U.round('hideover', 'Скрыть', 'close')}<div class="rh"><span><h2>${word(res)}</h2><p class="muted">${why}</p></span></div>${U.dayLine(day)}<div class="acts big col">${btn('dagain', 'Ещё партию', 'main')}</div><div class="acts big">${G.moves.length > 1 ? btn('drev', 'Разобрать') : ''}${btn('home', 'Во двор')}</div></div>`; }; if (/^Мат/.test(why) && U.endPause) setTimeout(box, U.endPause); else box();
  }
  function undo() { if (G.over || !G.moves.length) return; U.token++; G.chess.undo(); for (const k of ['moves', 'sans', 'caps', 'fens']) G[k].pop(); if (G.clk) { G.clk.cut(G.moves.length); } D.play('move'); keep(); if (!table()) U.board.flip(G.chess.turn() === 'b'); show(); }
  /* Коуч говорит с одним игроком, поэтому сначала спрашиваем, с кем */
  let pend = null; U.duoRev = r => { if (r.acc != null) return U.go('review', { rec: r }); pend = r; U.sheet(`<h2>Чьи ходы разбираем?</h2><div class="acts big">${btn('dside:w', 'Белых', 'main')}${btn('dside:b', 'Чёрных', 'main')}</div>`); };
  const begin = o => { clearInterval(timer); G = setup(o); anew = false; U.go('duo'); };
  const ask = (h, p, act, yes) => U.sheet(`<h2>${h}</h2><p>${p}</p><div class="acts big">${btn(act, yes, 'main')}${btn('close', 'Играть дальше')}</div>`);
  Object.assign(U.A, {
    duoset: () => { anew = false; U.go('duoset'); }, dkind: k => { S().duoTurn = k; D.save(); const y = globalThis.scrollY || 0; U.screens.duoset(); globalThis.scrollTo && scrollTo(0, y); const e = $(`[data-act="dkind:${k}"]`); e && e.focus({ preventScroll: true }); },
    dstart: () => { S().duo = null; begin({ tc: S().tc }); }, dcont: () => begin(S().duo), danew: () => { anew = true; U.screens.duoset(); }, dagain: () => begin({ tc: G.clk && G.clk.tc.key }), drev: () => U.duoRev(G.rec), dside: c => { const r = pend; U.close(); r.color = c; D.save(); U.go('review', { rec: r }); }, dundo: undo,
    ddraw: () => ask('Ничья?', 'Согласны оба: партия закончится вничью.', 'ddraw2', 'Ничья'), ddraw2: () => { U.close(); end('d', 'По соглашению'); },
    dgive: () => ask(`${WHO[G.chess.turn()]} сдаются?`, `Победа достанется ${G.chess.turn() === 'w' ? 'чёрным' : 'белым'}.`, 'dgive2', 'Сдаться'), dgive2: () => { const c = G.chess.turn(); U.close(); end(D.other(c), `${WHO[c]} сдались`); },
    dmenu: () => U.sheet(`<h2>Партия</h2><div class="menu">${btn('dflip', 'Перевернуть доску', '', 'flip')}${btn('dagain', 'Начать заново', '', 'retry')}${btn('look2', 'Доска и фигуры', '', 'board')}${btn('settings', 'Настройки', '', 'gear')}${btn('home', 'Выйти во двор', '', 'back')}</div>${G.over ? '' : '<p class="muted sm">Если выйти во двор, партия сохранится.</p>'}`),
    dflip: () => { U.close(); U.A.flip(); }
  });
})(globalThis.D);
