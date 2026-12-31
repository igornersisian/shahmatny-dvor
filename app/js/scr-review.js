/* Разбор партии ход за ходом, переигрывание ошибок и работа над ошибками */
(function (D) {
  'use strict';
  const { U, icon, star, face, COACHES, plural, say, desc, mv, cap } = D, { $, esc, btn, tool, line } = U, S = () => D.S();
  let R = null, X = null, N = null; // R: разбор, X: текущая попытка найти ход получше
  U.rev = () => R; U.tryState = () => X;
  const ORDER = ['brill', 'great', 'best', 'fine', 'good', 'book', 'inaccuracy', 'miss', 'mistake', 'blunder'], HARD = new Set(['mistake', 'blunder', 'miss']), SHOW = new Set(['brill', 'great']);
  const stale = t => t !== U.token, right = h => { $('#right').innerHTML = h; U.scrollList(); };

  U.screens.review = ({ rec, an }) => {
    N = null;
    const base = D.fromMoves(rec.moves, rec.start || undefined); R = { rec, ...base, an: an || [], color: rec.color, ply: base.moves.length, st: 'load', fixed: {} }; X = null;
    U.side = rec.color; U.app.innerHTML = U.table({ title: 'Разбор', sub: esc(rec.name), bar: true }); $('.table').dataset.need = innerHeight > 700 ? 290 : 250; $('.table').classList.add('revt');
    U.mkBoard({ flipped: R.color === 'b', onMove: tryIt }); U.board.set(R.fens.at(-1), { last: R.moves.at(-1), still: true }); U.ebar(50); prepare();
  };
  U.onFlipR = () => { if (R && R.st !== 'load') evalAt(R.ply); };
  async function prepare() {
    const t = U.token, n = R.fens.length, e = D.memo(R.rec), r0 = R; e.engine = U.engine; D.keep = e; // разбор уже считали: движок не понадобится, экран загрузки не нужен
    const wait = () => right(U.say(S().coach === 'zahar' ? 'Расставляю партию заново. Сейчас посмотрим.' : 'Смотрю запись. Не шумите.', 'think') + '<div class="prog" role="progressbar" aria-label="Разбор партии"><i id="pb"></i></div>'); if (R.fens.every(f => D.terminal(f) || e.get(f, D.NODES, 2))) setTimeout(() => { if (!stale(t) && r0.st === 'load') wait(); }, 700); else wait();
    try {
      let done = 0; const an = new Array(n), again = f => e.analyse(f, { nodes: D.NODES, multipv: 2, prio: 1 }), bar = p => { const b = $('#pb'); if (b) b.style.width = p + '%'; };
      R.fens.forEach((f, i) => { if (!R.an[i] || e.get(f, D.NODES, 2)) R.an[i] = D.terminal(f) ? Promise.resolve(null) : again(f); });
      await Promise.all(R.an.slice(0, n).map((p, i) => Promise.resolve(p).then(async a => { for (let k = 0; k < 3 && !stale(t) && a && (a.dropped || !a.lines.length); k++) a = await again(R.fens[i]); an[i] = a && e.seed(R.fens[i], D.NODES, 2, a); bar(++done / n * 70); })));
      if (stale(t)) return; R.a = an; const g = { fens: R.fens, moves: R.moves, sans: R.sans }, op = D.openingOf(R.fens); op.ply = op.last + 1;
      R.op = op; R.g = D.grade(g, an, op.known); R.curve = D.curve(g, an);
      let k = 0; const ms = await D.moments(g, an, R.g, R.color, e, 2, 5, () => bar(70 + Math.min(26, ++k * 4))); if (stale(t) || !ms) return; R.acc = D.accuracy(R.g, R.color); R.accO = D.accuracy(R.g, D.other(R.color));
      R.deep = {}; ms.forEach(m => { R.deep[m.i] = m; m.done = null; }); R.ms = ms;
      R.j = e.val() || []; const met = new Set(); for (let i = R.j.length; i < R.moves.length; i++) {
        const d = R.deep[i], f = ms.fixed[i], prev = R.g[i - 1], o = { book: op.known[i], prevLoss: prev ? prev.felt : 0, prevTo: i ? R.moves[i - 1].slice(2, 4) : null, prevTook: i && /x/.test(R.sans[i - 1]) };
        const j = D.judge(R.fens[i], R.moves[i], (d || f || {}).b || an[i], d ? d.a : f ? f.a : an[i + 1], d ? { ...o, book: false } : o); // проверенное глубже важнее
        if (d) j.x = d.x; if (j.cls === 'great') { const f = R.fens[i].split(' ').slice(0, 2).join(' ') + R.moves[i]; if (met.has(f)) j.cls = 'best'; met.add(f); } R.j.push(j); /* повтор той же позиции второй раз не находка */ if (i % 12 === 11) { await U.wait(0); if (stale(t)) return; }
      }
      R.back = await takenBack(e, t); if (stale(t)) return; const prev = i => i > 0 ? { fen: R.fens[i - 1], u: R.moves[i - 1] } : null;
      for (const m of [...ms, ...R.back]) { m.T = await D.task(m, e, R.fens[m.i] === m.fen ? prev(m.i) : null); if (stale(t)) return; }
      const more = await missedMore(e, t, prev); if (stale(t)) return;
      R.keys = []; R.j.forEach((j, i) => { const mine = R.g[i].color === R.color; if (R.deep[i] || (mine && (j.cls === 'brill' || j.cls === 'great' || j.free)) || (!mine && (j.cls === 'blunder' || j.cls === 'miss')) || (op.ply > 1 && i === op.ply - 1)) R.keys.push(i); });
      R.rec.acc = R.acc; if (!R.rec.duo) R.rec.fams = [...new Set(ms.map(m => D.FAMILY[m.x.kind]))]; R.old = S().games.findIndex(x => x.t === R.rec.t) > 0; if (!R.rec.duo) [...ms, ...R.back, ...more].forEach(m => D.addErr(m, m.T, R.rec.bot)); /* вдвоём ошибался не обязательно хозяин телефона */ D.save(); if (D.usedRev) D.usedRev(R.rec.t); D.keep = null; if (!e.val()) e.val(R.j.map(j => D.BAD.has(j.cls) || !j.x ? j : { ...j, x: { kind: j.x.kind } })); e.save(); bar(100); summary();
    } catch (x) { if (!stale(t)) right(U.say(U.ENGERR, 'shocked')); if (D.debug) throw x; }
  }
  /* Мат в 2-3 хода или фигура, мимо которых прошли в уже выигранной партии: на оценку это почти не влияет, а найти полезно */
  async function missedMore(e, t, prev) {
    const out = []; for (const g of R.g) {
      const i = g.i; if (out.length === 3) break; if (g.color !== R.color || g.book || R.deep[i] || !R.a[i] || !D.quick(R.fens[i], R.moves[i], R.a[i], R.a[i + 1])) continue;
      const b = await e.analyse(R.fens[i], { nodes: 600000, multipv: 3, prio: 2 }), a = D.terminal(R.fens[i + 1]) ? null : await e.analyse(R.fens[i + 1], { nodes: 450000, multipv: 1, prio: 2 }); if (stale(t)) return out; if (!b.lines.length || a && !a.lines.length) continue;
      const m = { i, fen: R.fens[i], u: R.moves[i], b, a }; if (D.quick(m.fen, m.u, b, a) && (m.T = await D.task(m, e, prev(i)))) out.push(m);
    }
    return out;
  }
  /* Ходы, которые игрок вернул во время партии: в списке ходов их нет, а урок в них главный */
  async function takenBack(e, t) {
    const out = [], list = (R.rec.back || []).filter((x, k, l) => !(R.fens[x.i] === x.fen && R.moves[x.i] === x.u) && l.findIndex(y => y.fen === x.fen && y.u === x.u) === k);
    for (const x of list) {
      const c = new Chess(x.fen); try { mv(c, x.u); } catch (y) { continue; } const f2 = c.fen(), end = D.terminal(f2), quick = R.fens[x.i] === x.fen ? R.a[x.i] : null;
      let b = quick || await e.analyse(x.fen, { nodes: D.NODES, multipv: 2, prio: 2 }), a = end ? null : await e.analyse(f2, { nodes: D.NODES, multipv: 1, prio: 2 }); if (stale(t)) return out; if (!b.lines.length || a && !a.lines.length) continue;
      if (!HARD.has(D.judge(x.fen, x.u, b, a, {}).cls) || end === 'mate') continue;
      b = await e.analyse(x.fen, { nodes: 600000, multipv: 3, prio: 2 }); a = end ? null : await e.analyse(f2, { nodes: 450000, multipv: 1, prio: 2 }); if (stale(t)) return out; if (!b.lines.length || a && !a.lines.length) continue;
      const j = D.judge(x.fen, x.u, b, a, {}); if (HARD.has(j.cls)) out.push({ i: x.i, fen: x.fen, u: x.u, b, a, x: j.x, loss: j.loss, cls: j.cls, done: null });
    }
    return out.sort((p, q) => q.loss - p.loss).slice(0, 5).sort((p, q) => p.i - q.i);
  }
  const evalAt = p => { const a = R.a[p]; U.ebar(R.curve[p], a && a.lines[0], R.fens[p].split(' ')[1], D.terminal(R.fens[p]) ? 'Партия окончена' : ''); };
  function graph(i) {
    const c = R.curve, n = c.length - 1 || 1, W = 320, H = 72, x = k => k / n * W, y = v => H - v / 100 * H, pts = c.map((v, k) => `${x(k).toFixed(1)} ${y(v).toFixed(1)}`).join('L');
    return `<button type="button" class="graph${i != null ? ' walk' : ''}" data-act="graph" aria-label="График партии. Нажми, чтобы перейти к ходу"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><rect class="gb" width="${W}" height="${H}"/><path class="gw" d="M0 ${H}L${pts}L${W} ${H}z"/><path class="gm" d="M0 ${H / 2}H${W}"/>${i != null ? `<path class="gc" d="M${x(i).toFixed(1)} 0V${H}"/>` : ''}</svg>${R.keys.filter(k => R.j[k].cls !== 'book').map(k => `<i class="gd k-${R.j[k].cls}" style="left:clamp(6px,${(k + 1) / n * 100}%,calc(100% - 6px));top:clamp(6px,${100 - c[k + 1]}%,calc(100% - 6px))"></i>`).join('')}</button>`;
  }

  /* ---------- Итог ---------- */
  function summary() {
    R.st = 'sum'; X = null; const r = R.rec.res, key = r === 'win' ? 'win' : r === 'loss' ? 'lose' : r === 'draw' ? 'draw' : 'other', n = R.ms.length, h = D.habit(), v = COACHES[S().coach].v;
    R.hab = R.old ? null : h && !(h.f === 'better' && r === 'loss') && (h.f === 'better' ? v.better : v.habit[h.f](h.n)); const cnt = c => k => R.j.filter((j, i) => j.cls === k && R.g[i].color === c).length, me = cnt(R.color), op = cnt(D.other(R.color)), foe = R.rec.bot ? U.bot(R.rec.bot).short : R.rec.coach ? COACHES[R.rec.coach].name.split(' ')[R.rec.coach === 'baron' ? 1 : 0] : 'Соперник';
    const bq = R.back.filter(m => m.T), fx = R.ms.filter(m => m.T), bk = bq.length, sur = r === 'loss' && R.rec.how === 'resign' && gaveUp(), ok = fx.filter(m => m.done === 'ok').length, txt = sur ? sur + (n ? ' ' + COACHES[S().coach].v.found(n) : '') : !n && bk && !R.seen ? line('sum', key) + ' ' + line('backs')(bk) : R.seen && fx.length ? `Исправлено ${ok} из ${fx.length}.` + (ok < fx.length ? ' Остальное ждёт в работе над ошибками.' : '') : line('sum', key) + ' ' + (n ? COACHES[S().coach].v.found(n) : line('clean'));
    if (n && bk && !R.seen) R.hab = line('backs')(bk);
    U.board.set(R.fens.at(-1), { last: R.moves.at(-1) }); U.board.allow(null); R.ply = R.moves.length; evalAt(R.ply);
    right(U.say([txt, R.seen ? null : R.hab], r === 'win' ? 'laugh' : r === 'loss' ? 'sad' : '', R.star ? `<p class="got rv">${icon('check')}<span>Отметка «Разобрано» у соседа</span></p>` : '') + graph()
      + `<div class="acts big">${btn('walk', R.seen ? 'Пройти ещё раз' : 'Смотреть разбор', 'main')}${R.rec.bot || R.rec.coach ? btn('again', 'Реванш') : btn('home', 'Во двор')}</div>${bk ? `<div class="acts">${btn('backs', `Повторить возвращённые ходы: ${bk}`, '', 'retry')}</div>` : ''}`
      + `<table class="tally"><thead><tr><th></th><th>Ты</th><th></th><th>${esc(foe)}</th></tr></thead><tbody><tr class="ac"><td>Точность</td><td><b>${R.acc == null ? '' : R.acc + '%'}</b></td><td></td><td><b>${R.accO == null ? '' : R.accO + '%'}</b></td></tr>${ORDER.map(k => [k, me(k), op(k)]).filter(x => x[1] || x[2] || HARD.has(x[0]) || SHOW.has(x[0])).map(([k, a, b]) => `<tr><td><button type="button" class="tq" data-tip="${esc(D.CLSTIP[k])}" aria-label="${D.CLS[k][0]}. ${esc(D.CLSTIP[k])}">${D.CLS[k][0]}</button></td><td>${a}</td><td>${D.badge(k)}</td><td>${b}</td></tr>`).join('')}</tbody></table>`);
  }

  /* Партия сдана, а позиция была не хуже: об этом надо сказать первым делом */
  function gaveUp() {
    const a = R.a.at(-1), c = R.curve.at(-1), w = R.color === 'w' ? c : 100 - c; if (!a || w < 45) return ''; const s = (R.fens.at(-1).split(' ')[1] === R.color ? 1 : -1), l = a.lines[0], v = l.mate != null ? `мат за ${U.moves(Math.abs(l.mate))}` : '+' + (Math.abs(l.cp) / 100).toFixed(1), z = S().coach === 'zahar';
    return (l.mate != null ? l.mate * s > 0 : l.cp * s >= 100) ? (z ? `Партия сдана, а перевес был твой: ${v}. Такое надо доигрывать.` : `Партия сдана с перевесом ${v}. Вашим перевесом. Я перечитал дважды.`) : z ? 'Партия сдана рано: позиция была примерно равная.' : 'Сдаваться было рано, силы были равны. Я бы ещё пошипел.';
  }

  /* ---------- Ход за ходом ---------- */
  const ikey = n => (D.ideaOf(n) || { key: n }).key, seenIdea = p => R.op.names.slice(1, p).some(n => n && ikey(n) === ikey(R.op.names[p])); // идею дебюта рассказываем один раз
  function show(p) {
    if (!R || !R.j) return; U.token++; X = null; R.st = 'walk'; R.ply = p = Math.max(0, Math.min(R.moves.length, p)); const i = p - 1, j = p ? R.j[i] : null, mine = p && R.g[i].color === R.color, m = R.deep[i], co = S().coach, b = U.board;
    const best = j && R.a[i].lines[0].pv[0], bad = j && D.BAD.has(j.cls), arrows = []; if (bad) arrows.push([m ? m.x.bestPv[0] : best, 'good']);
    b.set(R.fens[p], { last: p ? R.moves[i] : null, badges: j ? { [R.moves[i].slice(2, 4)]: j.cls } : {} }); b.allow(null); b.marks({}, arrows); evalAt(p); { const nm = R.op.names[p], s = $('#sub'); s.innerHTML = `<span class="s-w">${U.esc(R.rec.name)}</span><span class="s-n">${U.esc(nm || R.rec.name)}</span>`; s.classList.toggle('on', !!nm); }
    const { txt, extra } = speech(p);
    const acts = bad && mine ? `<div class="acts pin">${m && m.T ? btn('retry', m.done === 'ok' ? 'Исправлено' : 'Переиграть', m.done === 'ok' ? 'done' : 'teal', 'retry') : ''}${j.x && j.x.replyPv.length ? btn('line:bad', 'Что дальше', '', 'play') : ''}${btn('line:good', 'Как лучше', '', 'play')}</div>` : '';
    draw(U.say(txt, !j ? '' : mine && j.end === 'mate' ? 'laugh' : mine && (j.cls === 'great' || j.cls === 'brill') ? 'proud' : mine && j.cls === 'blunder' ? 'shocked' : bad && mine && HARD.has(j.cls) ? 'worry' : mine && j.cls === 'best' ? 'happy' : !mine && j.cls === 'blunder' ? 'oops' : '', extra, j ? j.cls : ''), acts);
  }
  /* Что коуч говорит о ходе p */
  function speech(p) {
    const i = p - 1, j = p ? R.j[i] : null, mine = p && R.g[i].color === R.color, m = R.deep[i], co = S().coach, best = j && R.a[i].lines[0].pv[0], bad = j && D.BAD.has(j.cls);
    const txt = !p ? COACHES[co].v.rev.start : (j['t' + co] = j['t' + co] || D.comment(co, j, { mine, self: R.rec.coach === co, fen: R.fens[i], u: R.moves[i], opening: R.op.names[p], fresh: R.op.names[p] !== R.op.names[p - 1] && R.op.names[p] ? (seenIdea(p) ? 'name' : 'idea') : '', lastBook: p === R.op.ply }));
    const rule = m ? (m['r' + co] = m['r' + co] || D.tell(co, m.x).rule) : '', bt = bad && (m ? m.x.best : desc(mv(new Chess(R.fens[i]), best)));
    const named = bt && JSON.stringify(txt).toLowerCase().includes(say(bt).toLowerCase()); // лучший ход уже назван в самой реплике
    const extra = (bad && mine && !named ? `<p class="bet">${esc(COACHES[co].v.rev.better(say(bt)))}</p>` : '') + (rule ? `<p class="rule">${esc(rule)}</p>` : '');
    const bk = p ? R.back.find(x => x.i === i && x.fen === R.fens[i]) : null; // тут сначала был другой ход
    return { txt, extra: extra + (bk ? `<p class="was">Сначала здесь был ${D.sanRu(sanOf(bk.fen, bk.u))}, ${D.CLS[bk.cls][0].toLowerCase()}. ${co === 'zahar' ? 'Хорошо, что вернули.' : 'Вернули вовремя.'}</p>` : '') };
  }
  /* Место под реплику одно на весь разбор: по самой длинной фразе партии и одним размером букв. Тогда при листании не двигается ни портрет, ни облачко, ни список ходов */
  const SIZES = ['', 't1', 't2'];
  function slot() {
    const box = $('#right'), wide = document.documentElement.classList.contains('wide'), W = box.clientWidth, H = wide ? box.clientHeight : parseFloat(getComputedStyle(box).minHeight) || 0, key = [S().coach, wide, W, H].join(); if (!box.getBoundingClientRect || !W) return null; if (R.slot && R.slot.key === key) return R.slot;
    const probe = document.createElement('div'); probe.style.cssText = 'position:absolute;visibility:hidden;left:0;top:0;width:' + (W - (wide ? 0 : 16)) + 'px'; box.append(probe); probe.innerHTML = '<div class="coach"><i class="mug"></i><div class="say"></div></div>'; const c = $('.coach', probe), say = $('.say', probe), html = [];
    for (let p = 0; p <= R.moves.length; p++) { const t = speech(p); html.push(U.sayIn(t.txt, t.extra, p ? R.j[p - 1].cls : '')); }
    const need = k => { c.className = `coach c-${S().coach} ${SIZES[k]}`; let h = 0; for (const t of html) { say.innerHTML = t; h = Math.max(h, c.offsetHeight + 16); } return h; };
    /* сколько высоты остаётся, если вычесть список ходов, график и кнопки */
    const room = wide ? Math.max(170, Math.min(H * .31, H - 420)) : H - 4 - 44 - 66 - 60, two = room - 44; let k = 0, h = need(0); if (h > room) h = need(k = 1); if (h > room) h = need(k = 2); probe.remove();
    return R.slot = { key, size: SIZES[k], h: Math.ceil(wide ? h : Math.min(h, Math.max(room, 84))), tight: !wide && h > two };
  }
  const here = () => D.terminal(R.fens[R.ply]) ? '' : `<button type="button" class="link" data-act="playhere">${icon('play')}Играть отсюда ${R.rec.bot ? 'с соседом' : 'с коучем'}</button>`, nextKey = () => R.keys.find(k => k + 1 > R.ply), foot = () => { const k = nextKey(), end = R.ply === R.moves.length; return `<nav class="tools">${tool('first', 'Начало', 'first', '', R.ply < 1)}${tool('prev', 'Назад', 'back', '', R.ply < 1)}${tool('nextp', 'Вперёд', 'next', '', end)}<button type="button" class="btn main" data-act="key">${k == null || end ? 'К итогу' : 'Дальше'}</button></nav>`; };
  function draw(talk, acts) { right(`<div id="talk" class="fx">${talk}</div><p class="opn" id="opn">${R.op.names[R.ply] || '&nbsp;'}</p><div class="moves" id="moves" aria-label="Ходы партии">${U.list(R.sans, R.ply, R.j.map(j => j.cls))}</div>${acts}${graph(R.ply)}${here()}${foot()}`); place(); U.scrollList(); }
  function place() { const z = slot(), t = $('#talk'); if (!z || !t) return; t.style.height = z.h + 'px'; if (z.size) $('.coach', t).classList.add(z.size); $('#right').classList.toggle('tight', z.tight); }
  addEventListener('resize', () => { if (U.view === 'review' && R && R.st === 'walk' && $('#talk.fx')) place(); });
  async function playLine(good) {
    const i = R.ply - 1, m = R.deep[i], j = R.j[i], x = m ? m.x : j.x, t = ++U.token, b = U.board, c = new Chess(R.fens[i]), pv = good ? x.bestPv.slice(0, 5) : [R.moves[i], ...x.replyPv.slice(0, 5)];
    b.allow(null); b.set(R.fens[i], { last: i ? R.moves[i - 1] : null }); await U.wait(420);
    for (const u of pv) { if (stale(t)) return; let q; try { q = mv(c, u); } catch (e) { break; } b.set(c.fen(), { last: u }); const s = D.soundOf(q); if (s) D.play(s); b.say(cap(say(desc(q)))); await U.wait(900); }
  }
  function finale() {
    const fx = R.ms.filter(m => m.T), n = fx.length, ok = fx.filter(m => m.done === 'ok').length, id = R.rec.bot; R.seen = true; if (id && R.rec.res === 'win' && ok === n && D.addRev(id)) { R.star = true; D.save(); D.play('good'); } summary();
  }

  /* ---------- Найти ход получше ---------- */
  const sanOf = (fen, u) => mv(new Chess(fen), u).san, tsay = (k, x) => D.taskSay(S().coach, X.m.T, k, x), left = () => N ? N.list.length > 1 ? `<p class="step">${N.i + 1} из ${N.list.length}</p>` : '' : `<p class="step">${D.due().length ? 'Осталось: ' + D.due().length : 'Больше ошибок не осталось'}</p>`;
  const play1 = (c, u, k) => { const m = mv(c, u); U.board.set(c.fen(), { last: u, arrows: k ? [[u, k]] : [] }); const s = D.soundOf(m); if (s) D.play(s); return m; };
  /* m.T: задание. Сначала на доске показываем, как было в партии, потом просим найти ход */
  function ask(m, from) {
    U.token++; X = { m, from, st: 'show' }; panel([tsay('ask')]); if (from !== 'train' && R && m.i != null && R.fens[m.i] === m.fen) evalAt(m.T.op ? m.i + 1 : m.i); shown();
  }
  async function shown() {
    const x = X, T = x.m.T, t = U.token, b = U.board, no = () => stale(t) || X !== x; b.allow(null); x.st = 'show';
    if (T.prev) { const c = new Chess(T.prev.fen); b.set(c.fen(), { still: true }); await U.wait(550); if (no()) return; play1(c, T.prev.u, T.op ? 'bad' : ''); await U.wait(T.op ? 500 : 750); if (no()) return; } else b.set(T.pos, { still: true });
    if (!T.op) { const c = new Chess(T.pos); if (!T.prev) await U.wait(500); if (no()) return; play1(c, T.was, 'bad'); await U.wait(1000); if (no()) return; }
    ready();
  }
  /* Позиция задания, последний ход подсвечен, ход из партии остаётся стрелкой */
  function ready() { const T = X.m.T; U.board.set(T.pos, { last: T.prev && T.prev.u, arrows: [[T.was, 'bad']] }); X.st = 'ask'; U.board.allow(T.pos.split(' ')[1]); }
  function panel(t, mood, extra = '', badge = '') {
    const tr = X.from === 'train', T = X.m.T; X.said = [t, mood]; right(`${tr ? left() : ''}<div id="talk">${U.say(t, mood, extra || `<p class="was">${tsay(T.op ? 'wasop' : 'was')} ${tsay('side', T.pos.split(' ')[1] === 'w' ? 'белых' : 'чёрных')}</p>`, badge)}</div><div class="acts">${btn('tip', 'Подсказка', 'teal', 'bulb')}${btn('reveal', 'Показать ответ', '', 'eye')}</div>${tr ? '' : `<div class="acts">${btn('stopx', X.from === 'back' ? 'К итогу' : 'Назад к разбору', '', 'back')}</div>`}`);
  }
  async function tryIt(u) {
    if (!X || X.st !== 'ask') return; const x = X, { m } = X, T = m.T, t = ++U.token, b = U.board, no = () => stale(t) || X !== x; b.allow(null); X.st = 'think'; const c = new Chess(T.pos); play1(c, u);
    let r; try { r = await D.solve(T, u, await U.engine()); } catch (e) { return right(U.say(U.ENGERR, 'shocked')); } if (no()) return; const at = u.slice(2, 4);
    if (r.ok) { D.play('good'); m.done = m.done || 'ok'; m.got = r.best ? 'best' : 'good'; b.marks({}, [], { [at]: m.got }); await U.wait(650); if (no()) return; return finish(r.line, 1, r.won, [line(r.best ? 'hit' : 'near')]); }
    D.play('bad'); b.marks({}, [], { [at]: 'mistake' }); panel([r.late ? tsay('late') : r.draw ? tsay('draw') : T.k === 'mate' && !r.x ? tsay('nomate') : tsay('no', r.x)], r.late ? 'think' : 'worry'); await U.wait(600); if (no()) return;
    if (r.reply) { play1(c, r.reply, 'bad'); await U.wait(1500); if (no()) return; } else { await U.wait(900); if (no()) return; } ready();
  }
  /* Доигрываем решение на доске: выгода должна быть видна, а не названа */
  async function finish(pv, from, won, lead) {
    const x = X, t = U.token, T = X.m.T, c = new Chess(T.pos), no = () => stale(t) || X !== x; X.st = 'told'; for (let i = 0; i < from; i++) mv(c, pv[i]);
    if (pv.length > from) panel(lead.length ? lead : [tsay('ask')], lead.length ? 'happy' : '', ' ');
    for (let i = from; i < pv.length; i++) { await U.wait(i ? 800 : 300); if (no()) return; play1(c, pv[i], i % 2 ? '' : 'good'); }
    if (pv.length > from) await U.wait(500); if (no()) return; X.won = won || T.won; solved(lead);
  }
  function solved(lead) {
    const { m, from } = X, T = m.T; X.st = 'told'; X.lead = lead; if (N && !X.cnt) { X.cnt = 1; if (m.done === 'ok') { N.ok++; if (N.kind === 'day') m.e.r = 1; } else if (N.kind === 'day') { m.e.ok = 0; D.save(); } } if (m.done === 'ok') { const e = S().errs.find(x => x.fen === m.fen); if (e) e.ok = 1; D.save(); } U.board.allow(null);
    right(`${from === 'train' ? left() : ''}<div id="talk">${U.say([...lead, tsay('end', X.won)], m.done === 'ok' ? 'proud' : '', `<p class="rule${from === 'train' ? ' keep' : ''}">${esc(tsay('rule'))}</p>`, m.done === 'ok' ? m.got || 'best' : '')}</div><div class="acts big">${from === 'train' ? btn('nextx', (N ? N.i + 1 < N.list.length : D.due().length) ? 'Следующая' : 'Готово', 'main') + btn('xagain', 'Ещё раз') : btn('nextx', from === 'back' && !R.bq.length ? 'К итогу' : 'Дальше', 'main') + (from === 'back' ? '' : btn('stopx', 'К ходу'))}</div>`);
  }

  /* ---------- Работа над ошибками ---------- */
  /* N: короткий заход по моментам одной партии, сразу после неё (kind game) или на следующий день (kind day). Без него идёт вся очередь ошибок */
  let skip = 0;
  U.screens.train = o => { R = null; N = o && o.list ? { ...o, i: 0, ok: 0 } : null; U.app.innerHTML = U.table({ title: N ? 'Упущенные моменты' : 'Работа над ошибками', sub: N ? N.kind === 'game' ? 'Из этой партии' : 'Из прошлой партии' : 'Позиции из твоих партий' }); $('.table').dataset.need = 230; U.mkBoard({ onMove: tryIt }); skip = 0; X = null; trainNext(); };
  function sessNext() {
    const e = N.list[N.i], co = S().coach; if (e) { U.board.flip(e.T.pos.split(' ')[1] === 'b'); return ask({ fen: e.fen, u: e.u, T: e.T, done: null, e }, 'train'); }
    X = null; U.token++; const day = N.kind === 'day'; if (day) D.reminded(); const d = day && N.ok ? D.markDay() : null; U.board.allow(null);
    N.said = [D.lostEnd(co, N.kind, N.ok, N.list.length), N.ok === N.list.length ? 'proud' : 'happy', U.dayLine(d)]; right(`<div id="talk">${U.say(...N.said)}</div><div class="acts big">${day ? btn('home', 'Во двор', 'main') + (D.due().length ? btn('train', 'Другие ошибки') : btn('puz', 'Решать задачи')) : btn('again', 'Реванш', 'main') + btn('torev', 'Разобрать партию')}</div>`);
  }
  async function trainNext() {
    if (N) return sessNext();
    if (!D.due().length && S().errs.some(e => e.w)) { const t = U.token; U.board.set(U.START, { still: true }); U.board.allow(null); right(U.say(S().coach === 'zahar' ? 'Перебираю старые ошибки, оставляю только понятные.' : 'Перебираю старые царапины. Лишнее выбрасываю.', 'think')); try { await D.siftRest(await U.engine()); } catch (e) {} if (stale(t)) return; }
    const d = D.due(); if (!d.length) { X = null; U.board.set(U.START, { still: true }); U.board.allow(null); right(U.say(S().errs.length ? line('train', 'done') : line('train', 'none'), 'happy') + `<div class="acts big">${btn('puz', 'Решать задачи', 'main')}${btn('home', 'Во двор')}</div>`); return; }
    const e = d[skip % d.length]; U.board.flip(e.fen.split(' ')[1] === 'b'); ask({ fen: e.fen, u: e.u, T: e.T, done: null }, 'train');
  }
  const of = U.onFlip; U.onFlip = () => { of && of(); U.view === 'review' && U.onFlipR(); };
  const walking = f => (...a) => { if (R && R.j && !(X && X.st === 'ask' && f !== show)) f(...a); };
  U.revNav = { prev: walking(() => show(R.st === 'sum' ? R.moves.length - 1 : R.ply - 1)), nextp: walking(() => R.ply < R.moves.length && show(R.ply + 1)), first: walking(() => show(0)), last: walking(() => show(1e4)), ply: walking(i => show(+i)) };
  U.revSwap = () => { if (X) { if (X.st === 'told' && X.lead) solved(X.lead); else panel([tsay('ask')]); } else if (N && N.said && U.view === 'train') { N.said[0] = D.lostEnd(S().coach, N.kind, N.ok, N.list.length); $('#talk').innerHTML = U.say(...N.said); } else if (R && R.j) R.st === 'sum' ? summary() : show(R.ply); };
  Object.assign(U.A, {
    open: i => U.go('review', { rec: S().games[+i] }), train: () => U.go('train', null), walk: () => { R.ply = 0; const k = R.keys[0]; show(k == null ? 1 : k + 1); },
    key: () => { const k = nextKey(); if (k == null || R.ply === R.moves.length) finale(); else { show(k + 1); D.play('move'); } }, playhere: () => { if (!R || !R.j || R.ply >= R.moves.length && D.terminal(R.fens[R.ply])) return; const r = R.rec, had = U.saved(r.bot || 'coach'); const go = () => U.playAt(r.bot ? { mode: 'bot', bot: r.bot, tc: r.tc, ck: (r.ck || []).slice(0, R.ply) } : { mode: 'coach', coach: r.coach || S().coach, lvl: S().live.lvl }, R.color, r.start || null, R.moves.slice(0, R.ply)); if (had) { R.go = go; U.sheet(`<h2>Начать отсюда?</h2><p>${r.bot ? esc(U.bot(r.bot).name) : 'Коуч'}: прошлая партия не доиграна. Новая её заменит.</p><div class="acts big">${btn('playhere2', 'Играть отсюда', 'main')}${btn('close', 'Отмена')}</div>`); } else go(); }, playhere2: () => { const g = R && R.go; U.close(); if (g) g(); }, retry: () => { const m = R.deep[R.ply - 1]; if (m) ask(m, 'review'); }, line: k => playLine(k === 'good'),
    graph: (e, b) => { if (!R || !R.j) return; const r = b.getBoundingClientRect(); show(Math.round((e.clientX - r.left) / r.width * R.moves.length)); },
    tip: () => { if (!X || X.st !== 'ask') return; panel([tsay('ask'), tsay('tip')], ''); U.board.marks({ [X.m.T.line[0].slice(0, 2)]: 'hint' }, []); }, xagain: () => { if (!X || !X.m) return; U.token++; U.board.set(X.m.T.pos, { still: true }); finish(X.m.T.line, 0, null, X.lead || []); },
    reveal: () => { if (!X || X.st === 'told') return; U.token++; X.m.done = X.m.done || 'seen'; if (X.from === 'train' && !N) skip++; U.board.allow(null); U.board.set(X.m.T.pos, {}); finish(X.m.T.line, 0, null, []); }, stopx: () => { if (X && X.from === 'back') { U.token++; X = null; summary(); } else show(R.ply); }, backs: () => { R.bq = R ? R.back.filter(m => m.T) : []; if (!R.bq.length) return; ask(R.bq.shift(), 'back'); }, nextx: () => { U.token++; if (X.from === 'train') { if (N) N.i++; return trainNext(); } if (X.from === 'back') { const m = R.bq.shift(); if (m) return ask(m, 'back'); X = null; return summary(); } X = null; U.A.key(); }
  });
})(globalThis.D);
