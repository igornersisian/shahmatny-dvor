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
        const r = p.el.getBoundingClientRect(), [x, y] = b.xy(p.s); if (Math.abs(r.left - R.left - x * k) > .6 || Math.abs(r.top - R.top - y * k) > .6 || Math.abs(r.width - k) > .6) fail(`фигура ${p.s} не на месте`); }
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
  setInterval(() => { if (busy || !D.U.board) return; const k = innerWidth + 'x' + innerHeight + D.U.view + D.S().theme + (root.dataset.theme || ''); if (q.has('hold')) return hold(q.get('hold')); if (k === was) return; was = k; busy = true; try { check(); } catch (e) { say('Проверка сломалась: ' + e.stack); } busy = false; }, 700);
})(globalThis.D);
/* ?coach#proba: кадры переходов обоих коучей, чтобы увидеть движение на неподвижной картинке. ?coach=shocked,warn: только эти */
(function (D) {
  const v = new URLSearchParams(location.search).get('coach'); if (v === null) return;
  const N = 9, STEP = 70, list = v ? v.split(',') : ['shocked', 'proud', 'warn', 'think', 'laugh', 'oops', 'sad'], box = document.createElement('div'); box.style.cssText = 'position:fixed;inset:0;z-index:99;background:#fff;overflow:auto;color:#111;font:12px monospace;padding:4px'; document.body.append(box);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  (async () => { await wait(300); for (const m of list) for (const id of ['zahar', 'baron']) { const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:3px;align-items:center;height:96px'; row.innerHTML = `<b style="width:62px">${m}</b><span style="width:92px;height:92px;flex:none">${D.liveFace(id)}</span>`; box.append(row); D.cast(id, 'calm'); await wait(900); const src = row.querySelector('svg'); D.cast(id, m); for (let i = 0; i < N; i++) { const c = document.createElement('span'); c.style.cssText = 'width:92px;height:92px;flex:none'; const k = src.cloneNode(true); k.classList.remove('act'); c.append(k); row.append(c); await wait(STEP * (i > 5 ? 3 : 1)); } src.classList.remove('act'); } document.title = 'кадры готовы'; })();
})(globalThis.D);
