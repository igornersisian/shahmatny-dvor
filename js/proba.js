/* ?frame=360x740&...#proba: та же игра в окошке настоящего телефонного размера, браузер уже 500 точек не сужается */
(function () {
  const q = new URLSearchParams(location.search), f = q.get('frame'); if (!f) return; const [w, h] = f.split('x'); q.delete('frame');
  document.body.innerHTML = ''; document.body.style.cssText = 'background:#888;margin:0'; const e = document.createElement('iframe'); e.src = location.pathname + '?' + q + '#proba'; e.style.cssText = `width:${w}px;height:${h}px;border:0;display:block;margin:0 auto`; document.body.append(e);
  throw new Error('дальше работает окошко');
})();
/* Проверка доски в настоящем браузере. На страницу попадает как js/proba.js и грузится только в пробном режиме:
   ?check#proba        во всех состояниях меряет место, размер и цвет каждой из 64 клеток и место фигур
   ?check&bad#proba    то же с нарочно вставленной старой ошибкой: проверка обязана её поймать
   ?hold=b7b5#proba    берёт фигуру и держит её над клеткой, чтобы посмотреть глазами (в чужой партии: после начала игры)
   При смене размера окна проверка идёт заново. */
(function (D) {
  'use strict';
  const F = 'abcdefgh', all = []; for (const f of F) for (let r = 1; r < 9; r++) all.push(f + r);
  const q = new URLSearchParams(location.search), css = getComputedStyle, root = document.documentElement;
  const note = document.createElement('pre'); note.id = 'probe'; note.style.cssText = 'position:fixed;left:4px;bottom:4px;z-index:99;margin:0;padding:6px 8px;max-width:96vw;white-space:pre-wrap;font:12px/1.35 monospace;background:#fff;color:#111;border-radius:6px;pointer-events:none';
  document.body.append(note); const say = t => { note.textContent = t; };
  const ev = (b, t, s, o = {}) => { const r = b.el.getBoundingClientRect(), k = r.width / 8, [x, y] = b.xy(s), cx = o.x ?? r.left + (x + .5) * k, cy = o.y ?? r.top + (y + .5 + (o.up || 0)) * k; b.el.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, clientX: cx, clientY: cy, button: t === 'pointermove' ? -1 : 0, pointerId: 77, pointerType: o.touch ? 'touch' : 'mouse' })); return [cx, cy]; };

  function check() {
    const bad = [], host = document.querySelector('.board'); let n = 0, st = 0;
    if (!host) return say('Проверка доски: открой партию');
    const box = host.parentNode, old = host.cloneNode(false), el = document.createElement('div'); // своя доска на том же месте и с тем же размером
    host.style.display = 'none'; box.append(el); let extra = null; if (q.has('bad')) { extra = document.createElement('style'); extra.textContent = '.wide .aim{order:-1}:root:not(.wide) .aim{position:relative;height:0;z-index:4}'; document.head.append(extra); }
    const b = new D.Board(el, { onMove() {}, dots: () => true });
    const see = (name, paint = {}, held = null) => { // paint: клетки, которым цвет менять положено
      st++; const R = el.getBoundingClientRect(), k = R.width / 8, lt = css(root).getPropertyValue('--lt').trim(), dk = css(root).getPropertyValue('--dk').trim(), hex = c => { const m = c.match(/\d+/g); return '#' + m.slice(0, 3).map(v => (+v).toString(16).padStart(2, '0')).join(''); };
      const fail = t => { if (bad.length < 12) bad.push(`${name}: ${t}`); else bad.n = (bad.n || 12) + 1; };
      const sq = b.sqs.children; if (sq.length !== 64) fail('клеток ' + sq.length);
      for (const s of all) {
        n++; const e = b.map[s], r = e.getBoundingClientRect(), [x, y] = b.xy(s), c = css(e), wl = (x + y) % 2 ? dk : lt;
        if (Math.abs(r.left - R.left - x * k) > .6 || Math.abs(r.top - R.top - y * k) > .6) fail(`${s} сдвинута`);
        if (Math.abs(r.width - k) > .6 || Math.abs(r.height - k) > .6) fail(`${s} размер ${r.width.toFixed(1)}x${r.height.toFixed(1)}`);
        if (c.opacity !== '1' || c.transform !== 'none' || c.visibility !== 'visible' || c.display !== 'block') fail(`${s} вид`);
        if (!paint[s]) { if (hex(c.backgroundColor) !== wl.toLowerCase() || c.backgroundImage !== 'none') fail(`${s} цвет ${c.backgroundColor}`); }
        else if (paint[s] === 'fill' && hex(c.backgroundColor) === wl.toLowerCase() && c.backgroundImage === 'none') fail(`${s} не подсвечена`);
        else if (paint[s] === 'ring' && c.boxShadow === 'none') fail(`${s} без рамки`);
      }
      for (const p of b.pcs) { if (p === (held && held.p)) { const r = p.el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2 + (held.up || 0) * k; if (Math.abs(cx - held.x) > 1 || Math.abs(cy - held.y) > 1) fail(`${p.s} в руке не под курсором`); continue; }
        const r = p.el.getBoundingClientRect(), [x, y] = b.xy(p.v || p.s); if (Math.abs(r.left - R.left - x * k) > .6 || Math.abs(r.top - R.top - y * k) > .6 || Math.abs(r.width - k) > .6) fail(`фигура ${p.s} не на месте`); }
    };
    const mv = document.createElement('style'); mv.textContent = '.pcw{transition:none!important}'; document.head.append(mv);
    const START = D.U.START, CHECK = 'rnb1kbnr/pppp1ppp/8/4p3/5PPq/8/PPPPP2P/RNBQKBNR w KQkq - 1 3';
    for (const fl of [false, true]) {
      const side = fl ? 'чёрные снизу' : 'белые снизу', me = fl ? 'b' : 'w', fen = fl ? START.replace(' w ', ' b ') : START; b.flip(fl);
      const set = (f, o = {}) => { b.pre = null; b.set(f, { still: true, ...o }); b.allow(f.split(' ')[1]); };
      set(fen); see(side + ', покой');
      const L = fl ? 'g2g4' : 'e7e5', last = { [L.slice(0, 2)]: 'fill', [L.slice(2)]: 'fill' };
      for (const touch of [false, true]) for (const from of fl ? ['b7', 'g8'] : ['e2', 'b1']) for (const to of all) {
        set(fen, { last: L }); ev(b, 'pointerdown', from, { touch }); const up = touch ? .4 : 0, [x, y] = ev(b, 'pointermove', to, { touch, up });
        if (from === to && !touch) { b.cancel(); continue; } const g = b.drag && b.drag.on ? { p: b.drag.p, x, y, up: touch ? .75 : 0 } : null;
        see(`${side}, ${touch ? 'палец' : 'мышь'}, ${from} над ${to}`, { [to]: 'ring', ...last, [from]: 'fill' }, g); b.cancel();
      }
      { set(fen, { last: L }); const r = el.getBoundingClientRect(); ev(b, 'pointerdown', fl ? 'b7' : 'e2'); const [x, y] = ev(b, 'pointermove', 'a1', { x: r.right + 30, y: r.top - 20 }); see(side + ', фигура за краем', { ...last, [fl ? 'b7' : 'e2']: 'fill' }, { p: b.drag.p, x, y }); b.cancel(); }
      for (const s of all) { set(fen, { last: L }); b.sel = s; b.paint(); see(`${side}, выбрана ${s}`, { ...last, [s]: 'fill' }); }
      set(fen); b.kb = true; for (const s of all) { b.cur = s; b.paint(); see(`${side}, клавиатура ${s}`, { [s]: 'ring' }); } b.kb = false;
      for (const k of ['hint', 'warn']) for (const s of all) { set(fen, { hl: { [s]: k } }); see(`${side}, ${k} ${s}`, { [s]: 'ring' }); }
      set(fen, { arrows: [['e2e4', 'hint'], ['b8c6', 'bad']], badges: { e4: 'blunder', a8: 'best', h1: 'good' } }); see(side + ', стрелки и значки');
      set(CHECK, { last: 'd8h4' }); see(side + ', шах', { e1: 'fill', d8: 'fill', h4: 'fill' }); ev(b, 'pointerdown', 'b1'); { const [x, y] = ev(b, 'pointermove', 'e1'); see(side + ', шах и фигура в руке', { b1: 'fill', e1: 'fill', d8: 'fill', h4: 'fill' }, b.drag && b.drag.on ? { p: b.drag.p, x, y } : null); b.cancel(); }
      b.set(fl ? START : START.replace(' w ', ' b '), { still: true }); b.allow(null, me); b.pre = fl ? 'b7b5' : 'e2e4'; b.paint(); see(side + ', ход заранее', { [b.pre.slice(0, 2)]: 'fill', [b.pre.slice(2)]: 'fill' });
    }
    mv.remove(); if (extra) extra.remove(); el.remove(); host.style.display = '';
    say(`Проверка доски ${innerWidth}x${innerHeight}, ${root.classList.contains('wide') ? 'рядом' : 'снизу'}, клетка ${(host.getBoundingClientRect().width / 8).toFixed(1)}: состояний ${st}, клеток ${n}, ошибок ${bad.n || bad.length}${bad.length ? '\n' + bad.join('\n') : ''}`);
    void old;
  }
  function hold(u) { const b = D.U.board; if (!b || !b.owned(u.slice(0, 2))) return say('Держу ' + u + ': жду партию и свой ход'); if (b.drag) return; ev(b, 'pointerdown', u.slice(0, 2)); const s = u.slice(2, 4), r = b.el.getBoundingClientRect(), k = r.width / 8, [x, y] = b.xy(s); ev(b, 'pointermove', s, { x: r.left + (x + .5) * k, y: r.top + (y + .5) * k }); say('Держу ' + u.slice(0, 2) + ' над ' + s); }
  let was = '', busy = false;
  setInterval(() => { if (busy || !D.U.board || (q.has('go') && !q.has('check'))) return; const k = innerWidth + 'x' + innerHeight + D.U.view + D.S().theme + (root.dataset.theme || ''); if (q.has('hold')) return hold(q.get('hold')); if (k === was) return; was = k; busy = true; try { check(); } catch (e) { say('Проверка сломалась: ' + e.stack); } busy = false; }, 700);
})(globalThis.D);
/* ?coach#proba: кадры переходов обоих коучей, чтобы увидеть движение на неподвижной картинке. ?coach=shocked,warn: только эти */
(function (D) {
  const v = new URLSearchParams(location.search).get('coach'); if (v === null) return;
  const N = 9, STEP = 70, list = v ? v.split(',') : ['shocked', 'proud', 'warn', 'think', 'laugh', 'oops', 'sad'], box = document.createElement('div'); box.style.cssText = 'position:fixed;inset:0;z-index:99;background:#fff;overflow:auto;color:#111;font:12px monospace;padding:4px'; document.body.append(box);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  (async () => { await wait(300); for (const m of list) for (const id of ['zahar', 'baron']) { const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:3px;align-items:center;height:96px'; row.innerHTML = `<b style="width:62px">${m}</b><span style="width:92px;height:92px;flex:none">${D.liveFace(id)}</span>`; box.append(row); D.cast(id, 'calm'); await wait(900); const src = row.querySelector('svg'); D.cast(id, m); for (let i = 0; i < N; i++) { const c = document.createElement('span'); c.style.cssText = 'width:92px;height:92px;flex:none'; const k = src.cloneNode(true); k.classList.remove('act'); c.append(k); row.append(c); await wait(STEP * (i > 5 ? 3 : 1)); } src.classList.remove('act'); } document.title = 'кадры готовы'; })();
})(globalThis.D);
/* ?play=zina,b,30,20#proba или ?play=zahar:2,w,30,15#proba: сам играет в настоящем браузере, нажимая на доску и кнопки, как человек.
   Поля: сосед или коуч:ступень, цвет, сколько своих ходов, доля нарочно плохих ходов в процентах. &fen=...&mv=h2h1q: с позиции и первым ходом, &promo: остановиться на выборе фигуры. ?play=...&hint: иногда берёт подсказку, &back: возвращается назад и играет оттуда.
   После каждого шага сверяет фигуры с позицией, клетки, пока фигура в руке, и не уехала ли разметка. */
(function (D) {
  'use strict';
  const q = new URLSearchParams(location.search), v = q.get('play'); if (!v) return;
  const U = D.U, $ = s => document.querySelector(s), [who, col, N, bad] = v.split(','), [co, lvl] = who.split(':'), err = [], said = [], log = $('#probe') || (() => { const p = document.createElement('pre'); p.id = 'probe'; p.style.cssText = 'position:fixed;left:4px;bottom:4px;z-index:99;margin:0;padding:4px 8px;max-width:60vw;white-space:pre-wrap;font:11px/1.3 monospace;background:#fff;color:#111;border-radius:6px;opacity:.92'; document.body.append(p); return p; })();
  const wait = ms => new Promise(r => setTimeout(r, ms)), until = async (f, ms, what) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) { err.push('не дождался: ' + what); return false; } await wait(40); } return true; };
  const G = () => U.game(), B = () => U.board, fail = t => { if (err.length < 14 && !err.includes(t)) err.push(t); }, press = s => { const e = $(s); if (!e) return fail('нет кнопки ' + s); const r = e.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!hit || !(e.contains(hit) || hit.contains(e))) fail('кнопка закрыта или за краем: ' + s); e.click(); return true; };
  const ev = (t, s) => { const b = B(), r = b.el.getBoundingClientRect(), k = r.width / 8, [x, y] = b.xy(s), cx = r.left + (x + .5) * k, cy = r.top + (y + .5) * k; (t === 'pointerdown' ? document.elementFromPoint(cx, cy) || b.el : b.el).dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 7, isPrimary: true, button: 0, buttons: t === 'pointerup' ? 0 : 1, clientX: cx, clientY: cy, pointerType: 'mouse' })); };
  function look(when) {
    const b = B(), el = b && b.el; if (!el) return; const R = el.getBoundingClientRect(), k = R.width / 8, c = G() && G().chess;
    for (const s in b.map) { const r = b.map[s].getBoundingClientRect(), [x, y] = b.xy(s); if (Math.abs(r.left - R.left - x * k) > .7 || Math.abs(r.top - R.top - y * k) > .7 || Math.abs(r.width - k) > .7) { fail(when + ': клетка ' + s); break; } }
    const doc = document.documentElement; if (doc.scrollWidth > innerWidth + 1) fail(when + ': страница шире окна'); if (R.right > innerWidth + 1 || R.bottom > innerHeight + 1 || R.left < -1) fail(when + ': доска за краем');
    { const at = [R.left, R.top, R.width].map(Math.round).join(); if (place && place !== at) fail(`${when}: доска сдвинулась ${place} -> ${at}`); place = at; }
    for (const x of document.querySelectorAll('.bubble')) { const a = x.getBoundingClientRect(), h = x.closest('.strip,.talker').getBoundingClientRect(); if (a.width && (a.bottom > h.bottom + 1 || a.top < h.top - 1 || a.right > innerWidth || x.scrollWidth > x.clientWidth + 1)) fail(`${when}: облачко не помещается: ${x.textContent}`); }
    for (const x of document.querySelectorAll('.strip')) { if (!x.offsetParent) continue; const h = x.getBoundingClientRect(); for (const y of x.children) { const a = y.getBoundingClientRect(); if (a.width && a.right > h.right + 1) fail(when + ': полоска игрока шире доски'); } }
    const p = $('#panel'), pr = p && p.getBoundingClientRect(); if (pr && pr.height && (pr.bottom > innerHeight + 1)) fail(`${when}: кнопки ниже экрана на ${Math.round(pr.bottom - innerHeight)}`);
    const t = $('#talk .say'), m = $('#moves'); if (t && !t.closest('.tipbox') && m && m.offsetParent) { const a = t.getBoundingClientRect(), z = m.getBoundingClientRect(); if (z.height && a.bottom > z.top + 1 && a.top < z.bottom - 1 && a.right > z.left && a.left < z.right) fail(when + ': реплика налезла на ходы'); }
    if (m && pr && pr.height && innerWidth < 900) { const z = m.getBoundingClientRect(); if (z.bottom > pr.top + 1) fail(`${when}: кнопки налезли на ходы на ${Math.round(z.bottom - pr.top)}`); }
    if (t) { const a = t.getBoundingClientRect(); if (a.bottom > innerHeight + 1) fail(when + ': реплика за краем'); if (t.scrollHeight > t.clientHeight + 2 && getComputedStyle(t).overflowY === 'hidden') fail(when + ': реплика обрезана'); }
    if (when === 'покой' && c && G().view == null) { const want = {}; for (const row of c.board()) for (const f of row) if (f) want[f.square] = f.color + f.type; for (const e of el.querySelectorAll('.pc,.piece')) { const r = e.getBoundingClientRect(); if (r.width && (Math.abs(((r.left + r.width / 2 - R.left) / k) % 1 - .5) > .08)) { fail('фигура не по центру клетки'); break; } } }
  }
  const words = () => { const t = ($('#talk .say') || $('#bsay') || {}).textContent; if (t && said.at(-1) !== t) said.push(t); const nm = ($('#opn') || {}).textContent; if (nm && nm !== named) said.push(`   [ход ${G().moves.length}: на экране «${named = nm}»]`); }; let named = '';
  let place = null; // доска обязана стоять на месте, что бы ни сказал сосед
  (async () => {
    await until(() => D.U.engine, 9000, 'движок'); const coach = lvl !== undefined; if (coach) D.S().coach = co; { const o = coach ? { mode: 'coach', coach: co, lvl: +lvl } : { mode: 'bot', bot: co, tc: q.get('tc') || '0' }; q.get('line') ? U.playAt(o, col, null, q.get('line').split(',')) : q.get('fen') ? U.playAt(o, col, q.get('fen'), []) : U.newGame(o, col); } const e = await U.engine(); let hints = 0, back = false;
    for (let i = 0; i < +N && !G().over; i++) {
      if (!await until(() => G().over || (G().chess.turn() === G().color && !G().think && !G().busy) || G().wait, 60000, 'ход соперника')) break; if (G().over) break; await wait(500); words(); look('покой');
      if (G().wait) { press(Math.random() < .6 ? '[data-act=undo]' : '[data-act=leave]'); await wait(700); i--; words(); continue; }
      if (q.has('hint') && i > 3 && i % 5 === 0) { hints++; press('[data-act=hint]'); await until(() => G().hint, 30000, 'подсказка'); await wait(500); words(); look('подсказка'); }
      if (q.has('back') && !back && i === 8) { back = true; const l = [...document.querySelectorAll('#moves [data-act^="at:"],#moves button')]; if (l[4]) { l[4].click(); await wait(400); look('история'); if ($('[data-act=from]')) { press('[data-act=from]'); await wait(600); look('отсюда'); continue; } fail('нет «Играть отсюда»'); } }
      const f = G().chess.fen(), legal = G().chess.moves({ verbose: true }); let u; if (q.get('mv') && !i) u = q.get('mv'); else if (Math.random() * 100 < +bad) { const m = legal[Math.random() * legal.length | 0]; u = m.from + m.to + (m.promotion || ''); } else u = (await e.analyse(f, { nodes: 60000, prio: 8 })).lines[0].pv[0];
      if (G().chess.fen() !== f) continue; const n = G().moves.length, a = u.slice(0, 2), z = u.slice(2, 4);
      ev('pointerdown', a); if (i % 2) { await wait(60); ev('pointermove', z); await wait(60); look('в руке'); ev('pointerup', z); } else { ev('pointerup', a); await wait(80); look('выбрана'); ev('pointerdown', z); ev('pointerup', z); }
      if (u.length === 5) { await wait(200); const pr = document.querySelector('.prow'); if (!pr) fail('нет выбора фигуры'); else { const r = pr.getBoundingClientRect(), R = B().el.getBoundingClientRect(); if (r.left < R.left - 1 || r.right > R.right + 1 || r.top < R.top - 1 || r.bottom > R.bottom + 1) fail('выбор фигуры за доской'); if (q.has('promo')) return void (log.textContent = 'выбор фигуры'); pr.firstElementChild.click(); } }
      if (!await until(() => G().moves.length !== n || G().over, 3000, `ход ${u} не сделался`)) break; log.textContent = `ходов ${i + 1}, ошибок ${err.length}`;
    }
    /* &hist: проходит все ходы списка и сверяет шкалу и слова коуча с показанной позицией */
    if (q.has('hist')) { await until(() => G().over || G().wait || (G().chess.turn() === G().color && !G().think && !G().busy), 30000, 'ход соперника'); await wait(900); const e2 = await U.engine(); for (let n = 0; n <= G().moves.length; n++) { U.playNav.ply(n); await wait(30); look('список'); if (!coach) continue; const lab = () => $('#ebar').getAttribute('aria-label'), txt = () => $('#talk .say').innerText.replace(/\n+/g, ' '); await until(() => !/Считаю/.test(lab()) && !/вспом/.test(txt()), 15000, 'слова к ходу ' + n); look('слова к ходу');
      const f = G().fens[n], end = D.terminal(f); let w = '—'; if (!end) { const a = (await e2.analyse(f, { nodes: 150000, prio: 8 })).lines[0], s = f.split(' ')[1] === 'w' ? 1 : -1; const m = a.mate == null ? Math.max(-9, Math.min(9, a.cp * s / 100)) : 9 * Math.sign(a.mate * s), g = /Мат/.test(lab()) ? (/белых/.test(lab()) ? 9 : -9) : Math.max(-9, Math.min(9, +(lab().match(/[+−]?\d+\.\d+/) || ['0'])[0].replace('−', '-'))); w = m.toFixed(1); if (Math.abs(m - g) > 1.2 + Math.abs(m) * .35) fail(`шкала на ходу ${n}: ${g}, а должно ${w}`); }
      said.push(`${n} ${n ? G().sans[n - 1] : ''} [${lab().replace('Оценка позиции: ', '')} | ${w}] ${txt()}`); } }
    await wait(1200); words(); look('конец'); log.textContent = `СЫГРАНО ${v} итог ${G().over || 'идёт'},${G().clk ? ` часы ${D.clockFmt(G().clk.at(G().clk.n)[col])} и ${D.clockFmt(G().clk.at(G().clk.n)[D.other(col)])},` : ''} полуходов ${G().moves.length}, подсказок ${hints}, ошибок ${err.length}\n${err.join('\n')}`; console.log(said.join('\n')); D.SAID = said; if (q.has('said')) { log.style.maxHeight = '95vh'; log.style.overflow = 'auto'; log.textContent += '\n' + said.join('\n'); } document.title = 'сыграно';
  })().catch(x => { log.textContent = 'СБОЙ ' + x.stack; document.title = 'сыграно'; });
})(globalThis.D);
/* ?sets#proba: все наборы фигур на всех досках сразу */
(function (D) {
  'use strict'; if (!new URLSearchParams(location.search).has('sets')) return;
  const box = document.createElement('div'); box.style.cssText = 'position:fixed;inset:0;z-index:99;background:#777;overflow:auto;padding:4px;display:grid;grid-template-columns:repeat(4,1fr);gap:4px'; document.body.append(box);
  const css = getComputedStyle, root = document.documentElement, was = root.dataset.board;
  for (const [id] of ['wood', 'green', 'walnut', 'dusk', 'slate', 'yard', 'brick', 'plum'].map(x => [x])) { root.dataset.board = id; const lt = css(root).getPropertyValue('--lt'), dk = css(root).getPropertyValue('--dk'); for (const set of (q => q ? q.split(',') : Object.keys(D.SETS))(new URLSearchParams(location.search).get('sets'))) { const g = document.createElement('div'); g.style.cssText = 'display:grid;grid-template-columns:repeat(12,1fr)'; g.innerHTML = [...'kqrbnp'].flatMap((t, i) => ['w', 'b'].flatMap((c, j) => [`<i style="display:block;aspect-ratio:1;background:${(i + j) % 2 ? dk : lt}">${D.piece(t, c, set)}</i>`])).join('') + [...'kqrbnp'].flatMap((t, i) => ['b', 'w'].map((c, j) => `<i style="display:block;aspect-ratio:1;background:${(i + j) % 2 ? lt : dk}">${D.piece(t, c, set)}</i>`)).join(''); box.append(g); } }
  root.dataset.board = was;
})(globalThis.D);
/* ?rmb#proba: правая кнопка сбрасывает фигуру из руки. Порядок событий как у настоящей мыши: пока зажата одна кнопка, вторая приходит движением */
(function (D) {
  const q = new URLSearchParams(location.search); if (!q.has('rmb')) return;
  const note = document.createElement('pre'); note.id = 'probe'; note.style.cssText = 'position:fixed;left:4px;bottom:4px;z-index:99;margin:0;padding:6px 8px;max-width:96vw;white-space:pre-wrap;font:12px/1.35 monospace;background:#fff;color:#111;border-radius:6px'; document.body.append(note);
  const START = D.U.START;
  function run() {
    const host = document.querySelector('.board'), el = document.createElement('div'); host.style.display = 'none'; host.parentNode.append(el); const bad = []; let moves = [], n = 0;
    const b = new D.Board(el, { onMove: u => moves.push(u), dots: () => true });
    const at = s => { const r = el.getBoundingClientRect(), k = r.width / 8, [x, y] = b.xy(s); return { clientX: r.left + (x + .5) * k, clientY: r.top + (y + .5) * k }; };
    const pe = (t, s, button, buttons, C = window.PointerEvent, out) => { const e = new C(t, { bubbles: true, cancelable: true, button, buttons, pointerId: 5, pointerType: 'mouse', ...(out || at(s)) }); (out ? document.body : el).dispatchEvent(e); return e; };
    const menu = out => (out ? document.body : el).dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 })) === false; // true: меню браузера не откроется
    const ok = (name, v) => { n++; if (!v) bad.push(name); };
    const home = s => { const p = b.pcs.find(x => x.s === s), [x, y] = b.xy(s); return p && p.el.style.transform.replace(' ', '') === `translate(${x * 100}%,${y * 100}%)` && !p.el.classList.contains('drag'); };
    const clean = (name, s) => { ok(name + ': фигура дома', home(s)); ok(name + ': выбор снят', !b.sel && !b.drag && !b.over); ok(name + ': хода нет', !moves.length && !b.pre); ok(name + ': стрелок нет', !b.mine_.length); ok(name + ': доска не в захвате', !el.classList.contains('dragging')); };
    for (const pre of [false, true]) for (const fl of [false, true]) for (const last of ['левую', 'правую']) for (const mouse of [false, true]) {
      const me = fl ? 'b' : 'w', a = fl ? 'e7' : 'e2', t = fl ? 'e5' : 'e4', name = `${pre ? 'заранее' : 'свой ход'}, ${fl ? 'чёрные' : 'белые'}, ${mouse ? 'mousedown' : 'движение'}, последней отпускает ${last}`;
      b.flip(fl); b.pre = null; b.set(START.replace(' w ', pre === fl ? ' w ' : ' b '), { still: true }); b.allow(pre ? null : me, me); moves = [];
      pe('pointerdown', a, 0, 1); pe('pointermove', t, -1, 1); ok(name + ': взял', b.drag && b.drag.on);
      if (mouse) pe('mousedown', t, 2, 3, MouseEvent); else pe('pointermove', t, 2, 3); clean(name + ', нажал', a); ok(name + ': меню', menu());
      pe('pointermove', 'd4', -1, 3); clean(name + ', повёл дальше', a);
      if (last === 'левую') { pe('pointermove', 'd4', 2, 1); pe('pointermove', 'c4', -1, 1); pe('pointerup', 'c4', 0, 0); } else { pe('pointermove', 'd4', 0, 2); pe('pointermove', 'c4', -1, 2); pe('pointerup', 'c4', 2, 0); }
      clean(name + ', отпустил', a); ok(name + ': меню мимо доски', menu(true));
      pe('pointerdown', a, 0, 1); pe('pointermove', t, -1, 1); pe('pointerup', t, 0, 0); ok(name + ': потом ходит как обычно', pre ? b.pre === a + t : moves[0] === a + t); ok(name + ': меню мимо доски снова обычное', !menu(true));
    }
    b.flip(false); b.pre = null; b.set(START, { still: true }); b.allow('w'); moves = [];
    pe('pointerdown', 'g1', 2, 2); pe('pointermove', 'f3', -1, 2); pe('pointerup', 'f3', 2, 0); ok('стрелка правой кнопкой', b.mine_.length === 1 && b.mine_[0][0] === 'g1f3'); pe('pointerdown', 'e4', 2, 2); pe('pointerup', 'e4', 2, 0); ok('кружок правой кнопкой', b.mine_.length === 2);
    pe('pointerdown', 'g1', 2, 2); pe('pointerup', 'f3', 2, 0); ok('та же стрелка стирается', b.mine_.length === 1); pe('pointerdown', 'a5', 0, 1); pe('pointerup', 'a5', 0, 0); ok('левая стирает всё', !b.mine_.length);
    pe('pointerdown', 'e2', 0, 1); pe('pointerup', 'e2', 0, 0); ok('выбрал щелчком', b.sel === 'e2'); pe('pointerdown', 'e4', 2, 2); pe('pointerup', 'e4', 2, 0); ok('правая снимает выбор без кружка', !b.sel && !b.mine_.length);
    b.set(START.replace(' w ', ' b '), { still: true }); b.allow(null, 'w'); b.pre = 'e2e4'; b.paint(); pe('pointerdown', 'a5', 2, 2); pe('pointerup', 'a5', 2, 0); ok('правая снимает ход заранее', !b.pre && !b.mine_.length); ok('ходов не было', !moves.length);
    el.remove(); host.style.display = ''; note.textContent = `Правая кнопка: проверок ${n}, ошибок ${bad.length}${bad.length ? '\n' + bad.slice(0, 12).join('\n') : ''}`;
  }
  const t = setInterval(() => { if (!D.U.board) return; clearInterval(t); try { run(); } catch (e) { note.textContent = 'Проверка сломалась: ' + e.stack; } }, 500);
})(globalThis.D);
/* ?walk=zahar|baron#proba: разбор целой партии ход за ходом. Меряет, что прыгает: портрет, облачко, ходы, график, кнопки. &g=0..2 партия, &at=12 остановиться на ходе, &game то же в партии с коучем */
(function (D) {
  'use strict'; const q = new URLSearchParams(location.search), co = q.get('walk'); if (!co) return;
  const U = D.U, $ = s => document.querySelector(s), wait = ms => new Promise(r => setTimeout(r, ms));
  const note = document.createElement('pre'); note.id = 'probe'; note.style.cssText = 'position:fixed;left:4px;top:4px;z-index:99;margin:0;padding:6px 8px;max-width:96vw;white-space:pre-wrap;font:11px/1.3 monospace;background:#fffe;color:#111;border-radius:6px;pointer-events:none'; document.body.append(note);
  const GAMES = [['w', 'e2e4 e7e5 g1f3 d7d6 f1c4 c8g4 b1c3 g7g6 f3e5 g4d1 c4f7 e8e7 c3d5'], ['w', 'b1c3 c7c5 c3b5 d8b6 c2c4 e7e5 d1c2 h7h5 b5c3 f8e7 h2h3 b6b4 d2d3 h5h4 a2a4 g7g6 h1h2 b4b6 c3b1 d7d6 c2d2 b6c7 a1a3 a7a6 b2b4 b8c6 b4b5 c6a7 g1f3 c8f5 b1c3 f5c8 d2g5 a7b5 c3d5 c7a5 g5d2 a5d2 e1d2 b5a3 d5b6 e5e4 f3e1 a8b8 e2e3 h8h5 d3e4 d6d5 f1d3 a3c4 d2c2 c4b6 d3c4 e7f6 c4f1 g8e7'], ['b', 'g2g4 d7d5 f1g2 c8g4 c2c4 d5c4 g2b7 b8d7 b7a8 d8a8 f2f3 g4f5 b1c3 e7e5 d2d3 c4d3 e2d3 f8b4 g1e2 g8f6 e1g1 e8g8 a2a3 b4c5 g1h1 f8d8 d1e1 f6d5 c3d5 a8d5 e2c3 d5d3 c1g5 f7f6 f1f2 d3f3 f2f3 f5e4 e1f1 e4f3 f1f3 f6g5 f3g4 c5e7 a1d1 d7f6 g4e6 g8f8 e6e5 e7d6 e5e2 h7h5 d1f1 f8g8 e2c4 g8h8 c3e4 d6e7 e4f2 d8f8']];
  const parts = { 'портрет': '.right .coach .mug', 'облачко': '.right .coach .say', 'ходы': '#moves', 'график': '.graph', 'кнопки хода': '.acts.pin', 'играть отсюда': '.right .link', 'нижний ряд': '.right .tools' };
  (async () => {
    while (!D.S || !U.engine) await wait(50); D.S().coach = co; const [col, mv] = GAMES[+(q.get('g') || 1)]; const moves = mv.split(' ');
    U.go('review', { rec: { moves, color: col, name: 'Проба', res: 'other', t: 1, bot: 'vadik' } }); while (!(U.rev() && U.rev().st === 'sum')) { note.textContent = 'считаю'; await wait(200); }
    const seen = {}, bad = []; let prev = null, tall = [0, 0]; const stop = q.has('at') ? +q.get('at') : null;
    for (let p = 0; p <= moves.length; p++) {
      U.revNav.ply(p); await wait(60); const now = {}; for (const k in parts) { const e = $(parts[k]), r = e && e.offsetParent && e.getBoundingClientRect(); if (r && r.height) now[k] = [r.left, r.top, k === 'облачко' ? r.right : r.width].map(x => Math.round(x * 2) / 2); }
      const s = $('.right .coach .say').getBoundingClientRect(), m = $('#moves').getBoundingClientRect(), a = $('.acts.pin'), z = a && a.getBoundingClientRect(), t = $('.right .tools').getBoundingClientRect(); if (s.height > tall[1]) tall = [p, Math.round(s.height)];
      const text = $('.right .coach .say'); if (s.bottom > Math.min(m.top, t.top) + 1) bad.push(`ход ${p}: облачко налезло на ходы на ${Math.round(s.bottom - m.top)}`); if (z && z.top < m.bottom && z.bottom > m.top) bad.push(`ход ${p}: кнопки на ходах`); if (z && s.bottom > z.top + 1 && z.bottom > s.top) bad.push(`ход ${p}: облачко на кнопках`); if (t.bottom > innerHeight + 1) bad.push(`ход ${p}: низ за краем на ${Math.round(t.bottom - innerHeight)}`);
      if (text.scrollHeight > text.clientHeight + 1) bad.push(`ход ${p}: текст не помещается`);
      for (const k in now) { const o = seen[k] = seen[k] || { set: new Set(), jump: 0, n: 0 }; o.set.add(now[k].join('/')); if (prev && prev[k]) { const d = Math.max(...now[k].map((x, i) => Math.abs(x - prev[k][i]))); if (d) o.n++; o.jump = Math.max(o.jump, d); } } prev = now; if (p === stop) break;
    }
    note.textContent = (stop == null ? `${innerWidth}x${innerHeight} ${co}, ходов ${moves.length}, самое высокое облачко ${tall[1]} (ход ${tall[0]})\n` + Object.entries(seen).map(([k, o]) => `${k}: мест ${o.set.size}, сдвигов ${o.n}, до ${o.jump}`).join('\n') + `\nошибок ${bad.length}\n` + bad.slice(0, 12).join('\n') : ''); if (!note.textContent) note.remove(); document.title = 'пройдено';
  })().catch(x => { note.textContent = 'СБОЙ ' + x.stack; });
})(globalThis.D);
/* ?go=drill:r|open_:ital|puz|learn&theme=light&who=baron&steps=N&wrong#proba: сразу на экран, сделать N верных ходов (wrong: сначала один неверный) и написать, что двигалось */
(function (D) {
  'use strict'; const q = new URLSearchParams(location.search), go = q.get('go'); if (!go || q.has('frame')) return;
  const U = D.U, wait = ms => new Promise(r => setTimeout(r, ms));
  (async () => {
    while (!U.app || !U.app.querySelector('.tiles')) await wait(20);
    if (q.has('theme')) { D.S().look = q.get('theme'); if (D.S().theme === 'light' || D.S().theme === 'dark') D.S().theme = 'dusk'; U.theme(); } if (q.has('who')) D.S().coach = q.get('who'); D.save();
    const [v, a] = go.split(':');
    if (v === 'back') { const G = () => U.game(), act = n => U.A[n](), till = async f => { for (let i = 0; i < 400 && !f(); i++) await wait(100); }, play = async u => { const k = G().moves.length; U.board.o.onMove(u); await till(() => G().over || G().wait || (G().chess.turn() === 'w' && !G().busy && G().moves.length >= k + 2)); await wait(300); };
      U.playAt({ mode: 'bot', bot: 'vadik' }, 'w', null, ['e2e4', 'e7e5', 'd1h5', 'b8c6']); await wait(800); await play('h5e5'); act('undo'); await wait(500); await play('f1c4'); await play('b1c3'); act('menu'); await wait(200); act('resign'); await wait(200); act('resign2'); await wait(1500); act('torev'); await till(() => U.rev() && U.rev().st === 'sum'); if (a) { U.revNav.ply(+a); } return; }
    if (v === 'puz') U.go('puz', a ? { theme: a } : {}); else U.go(v, a); const jumps = {}, was = {};
    const look = () => { for (const s of ['#board', '#talk', '#panel', '#moves', '.mug']) { const e = document.querySelector(s); if (!e) continue; const r = e.getBoundingClientRect(), k = Math.round(r.top) + '/' + Math.round(r.left); if (was[s] && was[s] !== k) jumps[s] = (jumps[s] || 0) + 1; was[s] = k; if (r.bottom > innerHeight + 1 || r.right > innerWidth + 1) jumps['край ' + s] = Math.round(Math.max(r.bottom - innerHeight, r.right - innerWidth)); } };
    const st = () => v === 'puz' ? U.puz() : U.lesson(), ready = async () => { for (let i = 0; i < 100 && !['play', 'done', 'win', 'fail'].includes(st().st); i++) await wait(100); await wait(250); look(); };
    const move = () => { const z = st(); if (v === 'puz') return z.p.sol[z.k]; if (v === 'open_') return z.u[z.k]; let b = null; for (const m of new Chess(z.fen).moves({ verbose: true })) { const c = new Chess(z.fen); c.move(m); const d = c.isCheckmate() ? -1 : m.promotion ? m.promotion === 'q' && !c.moves({ verbose: true }).some(x => x.captured) ? 0 : null : c.isStalemate() ? null : D.tb.look(c.fen()); if (d != null && (!b || d < b.d)) b = { d, u: D.uci(m) }; } return b.u; };
    if (v === 'learn' || v === 'train') return; if (v === 'drill' && st().st === 'demo') { if (!q.has('steps') && !q.has('wrong')) return; U.A.enew(); } await wait(1200); await ready(); if (q.has('wrong')) { const n = move(), l = new Chess(v === 'drill' ? st().fen : st().c.fen()).moves({ verbose: true }).map(D.uci).filter(u => u !== n); U.board.o.onMove(l[l.length / 2 | 0]); await wait(+q.get('wrong') || 1200); if (q.has('stay')) return; await wait(2500); await ready(); }
    for (let i = 0; i < +(q.get('steps') || 0) && st().st === 'play'; i++) { U.board.o.onMove(move()); await wait(300); await ready(); }
    const p = document.createElement('div'); p.id = 'golog'; p.textContent = `${st().st} ${JSON.stringify(jumps)}`; p.style.cssText = 'position:fixed;right:4px;top:4px;font:11px sans-serif;background:#000;color:#fff;padding:2px 5px;z-index:99;opacity:.8'; document.body.append(p);
  })();
})(globalThis.D);

/* ?script=e2e4,e7e5,...&as=w&bot=bublik&day=1&pz=ID#proba: доиграть готовую партию с соседом до конца; day: перевести часы на столько дней; pz: какая задача сегодня; wipe: начать пробную память с чистого листа */
(function () {
  'use strict'; const q = new URLSearchParams(location.search), D = globalThis.D; if (q.has('frame') || !D || location.hash !== '#proba') return; const wait = ms => new Promise(r => setTimeout(r, ms));
  if (q.has('day')) { const t = +q.get('day') * 864e5; D.now = () => new Date(Date.now() + t); }
  if (q.has('pz')) { const o = D.daily; D.daily = n => D.puzzles().find(p => p.id === q.get('pz')) || o(n); }
  if ((q.has('day') || q.has('pz')) && !q.has('go') && !q.has('script')) (async () => { while (!document.querySelector('.tiles')) await wait(50); D.U.go('home'); })();
  if (q.has('duo')) (async () => { while (!D.U.engine || !document.querySelector('.tiles')) await wait(100); await wait(400); if (q.has('theme')) { D.S().look = q.get('theme'); D.U.theme(); } D.S().tc = '0'; D.U.A.dstart(); for (const u of q.get('duo').split(',')) { await wait(1500); D.U.board.o.onMove(u); } })();
  if (q.has('script')) (async () => {
    while (!D.U.engine || !document.querySelector('.tiles')) await wait(100); await wait(400); const U = D.U, l = q.get('script').split(','), as = q.get('as') || 'w', bm = D.botMove; if (q.has('who')) D.S().coach = q.get('who'); if (q.has('theme')) { D.S().look = q.get('theme'); U.theme(); } D.S().met = 1; D.botMove = async () => l[U.game().moves.length];
    U.newGame({ mode: 'bot', bot: q.get('bot') || 'bublik', tc: '0' }, as); while (U.game().moves.length < l.length) { const g = U.game(), n = g.moves.length; if (g.chess.turn() === as && U.board.can === as) U.board.o.onMove(l[n]); while (g.moves.length === n && !(g.chess.turn() === as && U.board.can === as)) await wait(60); await wait(120); } D.botMove = bm; if (q.has('resign') && !U.game().over) U.A.resign2();
  })();
})();
