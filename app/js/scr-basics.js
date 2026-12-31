/* Первый запуск и урок «Как ходят фигуры» */
(function (D) {
  'use strict';
  const { U, icon, face, mv, uci, polite } = D, { $, btn, tool } = U, S = () => D.S(), stale = t => t !== U.token, L = D.BASICS;

  /* ---------- Первый запуск ---------- */
  /* Вопрос видит только тот, кто ещё ничего здесь не делал */
  U.isNew = () => { const s = S(); return !s.met && !s.games.length && !s.cur && !s.duo && !Object.keys(s.park).length && !Object.keys(s.learn).length && !Object.keys(s.bots).length && !s.pz.n; };
  U.screens.hello = () => {
    U.app.innerHTML = `<main class="hello"><header class="scene">${D.yard()}${D.yard(true)}<span class="sr">${U.mute()}${U.round('settings', 'Настройки', 'gear')}</span></header><div class="wrap"><h1>Шахматный двор</h1><div class="hq"><span class="mug">${face(S().coach, 'happy')}</span><p class="bubble">Привет! Умеешь играть в шахматы?</p></div>
<button type="button" class="ans yes" data-act="can"><b>Умею</b><small>Сразу за доску. Первый соперник нетрудный</small>${icon('next')}</button>
<button type="button" class="ans" data-act="cannot"><b>Пока нет</b><small>Покажу, как ходят фигуры, и сыграем вместе</small>${icon('next')}</button>
<button type="button" class="link" data-act="lookin">Сначала осмотрюсь</button></div></main><div id="sheet"></div>`;
  };
  const met = () => { S().met = 1; D.save(); };

  /* ---------- Урок ---------- */
  let B = null; U.basics = () => B;
  const back = f => f.replace(' b ', ' w ').replace(/ (?:-|[a-h][36]) (\d+ \d+)$/, ' - $1'), left = f => (f.split(' ')[0].match(/[a-z]/g) || []).length, load = f => new Chess(f, { skipValidation: true });
  const YES = { zahar: ['Верно.', 'Так.', 'Правильно.', 'Хорошо.'], baron: ['Верно.', 'Так.', 'Надо же, верно.', 'Правильно.'] }, yes = () => D.pick(S().coach, 'byes', YES[S().coach]);
  U.screens.basics = k => {
    const n = k === undefined || k === '' ? Math.min(S().basics || 0, L.length - 1) : Math.max(0, Math.min(L.length - 1, +k)); B = { k: n, s: L[n] }; S().basics = n; D.save();
    U.app.innerHTML = U.table({ title: 'Как ходят фигуры', sub: `${n + 1} из ${L.length}`, back: 'learn' }); $('.table').dataset.need = 250; $('.table').classList.add('lesn'); U.mkBoard({ onMove: move, onBad: bad, dots: () => true, queen: () => false }); start();
  };
  function start(text, mood) {
    U.token++; Object.assign(B, { f: B.s.f, at: B.s.me, st: 'play', got: false }); U.board.set(B.f, { still: true, last: B.s.last || null, hl: B.s.mark ? { [B.s.mark]: 'warn' } : {} }); U.board.allow('w'); paint(text || [polite(B.s.t)], mood);
  }
  function paint(text, mood = '', extra = '') {
    B.said = [text, mood, extra]; const end = B.st === 'end', ok = B.st === 'ok', last = B.k === L.length - 1;
    $('#right').innerHTML = `<div class="pzh dmo"><span><b>${end ? 'Урок пройден' : B.s.n}</b></span><span class="dots" aria-hidden="true">${L.map((_, i) => `<i class="${i === B.k ? 'on' : i < B.k ? 'was' : ''}"></i>`).join('')}</span></div><div id="talk">${U.say(text, mood, extra)}</div><div id="panel">${end ? `<div class="acts big">${btn('bplay', 'Сыграть первую партию', 'main')}${btn('learn', 'К урокам')}</div>` : `<nav class="tools mix">${tool('bprev', 'Назад', 'back', '', !B.k)}${tool('bagain', 'Сначала', 'retry')}${tool('btip', 'Подсказка', 'bulb', '', B.st !== 'play')}<button type="button" class="btn ${ok ? 'main' : ''}" data-act="bnext">${ok ? last ? 'Готово' : 'Дальше' : 'Пропустить'}</button></nav>`}</div>`;
  }
  /* Ближайший ход к цели: перебор вширь ходами своей фигуры */
  function hint() {
    const s = B.s; if (s.hint) return s.hint; let q = [[B.f, B.at, null]]; const seen = new Set();
    for (let d = 0; d < 5 && q.length; d++) { const nx = []; for (const [f, a, u0] of q) for (const m of load(f).moves({ square: a, verbose: true })) { const u = u0 || uci(m); if (m.captured || (s.go === 'queen' && (m.promotion || B.got && !m.captured))) return u; const c = load(f); mv(c, uci(m)); const g = back(c.fen()); if (seen.has(g)) continue; seen.add(g); nx.push([g, m.to, u]); } q = nx; }
    return null;
  }
  const no = text => { const t = U.token; D.play('bad'); B.st = 'wait'; U.board.allow(null); paint([polite(text)], 'think'); return U.wait(1500).then(() => { if (!stale(t) && B.st === 'wait') start([polite(text)], 'think'); }); };
  function move(u) {
    const s = B.s; if (B.st !== 'play') return; const a = u.slice(0, 2); if (s.me && a !== B.at) { U.board.set(B.f, { still: true }); U.board.allow('w'); return paint([`Сейчас ходит ${s.n.toLowerCase()}.`], 'think'); }
    const c = load(B.f), m = mv(c, u), snd = D.soundOf(m); if (snd) D.play(snd); U.board.marks({}, []); const show = f => U.board.set(f, { last: u });
    if (s.go === 'take' || s.go === 'queen') {
      B.f = back(c.fen()); B.at = m.to; show(B.f); if (m.captured) B.got = true;
      if (s.go === 'take' ? !left(B.f) : m.promotion && B.got) return good(s.ok, m.to); if (s.go === 'queen' && !B.got && +m.to[1] > 4) return no(s.late);
      U.board.allow('w'); if (m.captured) paint([yes(), polite(s.part)], 'happy'); return;
    }
    show(c.fen()); const pat = c.isStalemate(), ok = s.go === 'any' || (s.go === 'mate' && c.isCheckmate()) || (s.go === 'castle' && /^O/.test(m.san)) || (s.go === 'ep' && m.isEnPassant()); if (!ok) return no(pat ? s.pat : s.no); good(typeof s.ok === 'string' ? s.ok : s.ok[m.piece], m.to);
  }
  /* Ход, который правила не пускают. Королю показываем, кто бьёт это поле, а при шахе напоминаем о короле */
  function bad(a, b) {
    if (B.st !== 'play') return; const c = load(B.f), p = c.get(a); if (!p || p.color !== 'w') return; const near = Math.max(Math.abs(a.charCodeAt(0) - b.charCodeAt(0)), Math.abs(a[1] - b[1])) === 1, own = c.get(b);
    if (p.type === 'k') { if (!near || own && own.color === 'w') return; c.remove(a); const by = c.attackers(b, 'b')[0]; if (!by) return; const w = D.P[c.get(by).type].n, how = by[1] === b[1] ? 'бьёт по этому ряду' : by[0] === b[0] ? 'бьёт по этой вертикали' : 'бьёт эту клетку'; D.play('bad'); U.board.marks({ [b]: 'warn' }, [[by + b, 'bad']]); return paint([`Сюда нельзя: ${w} ${how}.`], 'think'); }
    if (c.isCheck() && c.attackers(b, 'w').includes(a)) { D.play('bad'); paint(['Королю шах, и этот ход его не спасает.'], 'think'); }
  }
  function good(text, to) { B.st = 'ok'; U.board.allow(null); U.board.marks({}, [], { [to]: 'best' }); D.play('good'); paint([yes(), polite(text)], 'happy'); }
  function next() {
    if (B.k < L.length - 1) return U.go('basics', B.k + 1); if (B.st !== 'ok') return U.go('learn');
    B.st = 'end'; S().learn.basics = 1; S().basics = 0; D.save(); const day = D.markDay(); U.board.marks({}, []); U.board.set(U.START, { still: true }); paint([S().coach === 'baron' ? 'Теперь вы знаете основы.' : 'Теперь ты знаешь основы.', S().coach === 'baron' ? 'Сыграем? Я поддамся и предупрежу, если вашу фигуру могут забрать.' : 'Сыграем вместе? Я поддамся и подскажу, если твою фигуру могут забрать.'], 'proud', U.dayLine(day));
  }
  U.basicsSwap = () => { if (!B) return; if (B.st === 'play' && !B.got) paint([polite(B.s.t)]); else paint(...B.said); };
  Object.assign(U.A, {
    can: () => { met(); U.newGame({ mode: 'bot', bot: 'bublik', tc: '0' }, 'w'); }, cannot: () => { met(); U.go('basics', 0); }, lookin: () => { met(); U.go('home'); },
    basics: k => U.go('basics', typeof k === 'string' ? k : undefined), bprev: () => { if (B.k) U.go('basics', B.k - 1); }, bagain: () => start(), bnext: next, btip: () => { const u = B.st === 'play' && hint(); if (u) U.board.marks({}, [[u, 'hint']]); },
    bplay: () => { if (!S().games.length) { S().live.lvl = 0; D.save(); } U.newGame({ mode: 'coach', coach: S().coach, lvl: 0 }, 'w'); }
  });
})(globalThis.D);
