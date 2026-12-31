/* Доска: щелчок, перетаскивание, ходы заранее, клавиатура, стрелки, значки оценок, превращение пешки.
   Место фигуры живёт в одном свойстве transform: сначала сдвиг, потом увеличение. Отдельное scale в CSS использовать нельзя: оно умножает и сдвиг. */
(function (D) {
  'use strict';
  const F = 'abcdefgh';
  const NAMES = { p: 'пешка', n: 'конь', b: 'слон', r: 'ладья', q: 'ферзь', k: 'король' };
  /* Правая кнопка сбросила фигуру: меню браузера не нужно, даже если мышь ушла с доски */
  let quiet = false;
  if (typeof addEventListener === 'function') { addEventListener('contextmenu', e => { if (quiet) e.preventDefault(); }, true); addEventListener('pointerdown', () => { quiet = false; }, true); }
  class Board {
    constructor(root, o = {}) {
      this.o = o; this.flipped = !!o.flipped; this.fen = null; this.can = null; this.preOk = false; this.q = []; this.sel = null; this.pcs = []; this.hl = {}; this.arrows = []; this.mine_ = []; this.badges = {}; this.cur = 'e4'; this.kb = false;
      this.el = root; root.classList.add('board'); root.tabIndex = 0; root.setAttribute('role', 'application');
      root.setAttribute('aria-label', 'Шахматная доска. Стрелки двигают выделение, Enter берёт и ставит фигуру.');
      root.innerHTML = '<div class="sqs"></div><div class="pcs"></div><svg class="arr" viewBox="0 0 8 8" aria-hidden="true"></svg><div class="bgs"></div><div class="promo" hidden></div><div class="vh" aria-live="polite"></div>';
      [this.sqs, this.layer, this.arr, this.bgs, this.promo, this.live] = root.children;
      this.grid();
      root.addEventListener('pointerdown', e => this.down(e)); root.addEventListener('pointermove', e => this.move(e));
      root.addEventListener('pointerup', e => this.up(e)); root.addEventListener('pointercancel', () => this.cancel()); root.addEventListener('lostpointercapture', () => this.cancel());
      root.addEventListener('mousedown', e => { e.preventDefault(); if (e.button === 2) this.drop(); }); // мышь не забирает фокус: стрелки клавиатуры остаются листать ходы
      root.addEventListener('keydown', e => this.key(e)); root.addEventListener('contextmenu', e => e.preventDefault());
      root.addEventListener('blur', () => { if (this.kb) { this.kb = false; this.paint(); } });
    }
    grid() {
      let h = ''; for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const s = this.at(c, r); h += `<div class="sq ${(c + r) % 2 ? 'dk' : 'lt'}" data-s="${s}" role="button" aria-label="${s}">${c === 0 ? `<i class="cr">${s[1]}</i>` : ''}${r === 7 ? `<i class="cf">${s[0]}</i>` : ''}</div>`; }
      this.sqs.innerHTML = h; this.map = {}; for (const x of this.sqs.children) this.map[x.dataset.s] = x;
    }
    at(c, r) { return this.flipped ? F[7 - c] + (r + 1) : F[c] + (8 - r); }
    xy(s) { const c = F.indexOf(s[0]), r = 8 - +s[1]; return this.flipped ? [7 - c, 7 - r] : [c, r]; }
    flip(v) { this.cancel(); this.flipped = v === undefined ? !this.flipped : v; this.grid(); for (const p of this.pcs) this.place(p, true); this.paint(); this.draw(); }
    /* now: сразу на место, без проезда */
    place(p, now) {
      const sq = p.v || p.s, [x, y] = this.xy(sq), e = p.el;
      p.at = sq; if (now) e.classList.add('now');
      e.style.transform = `translate(${x * 100}%,${y * 100}%)`;
      if (now) { void e.offsetWidth; e.classList.remove('now'); }
    }
    /* Перерисовывает позицию, по возможности двигая те же фигуры */
    set(fen, o = {}) {
      const keep = o.keep && this.sel; this.fen = fen; this.c = new Chess(fen, { skipValidation: true }); /* в уроке для новичков на доске бывает одна ладья без королей */
      const want = D.pieces(this.c), old = this.pcs.slice(), out = [], left = [], held = this.drag && this.drag.p, landed = this.landed; this.landed = null;
      for (const w of want) { const k = old.findIndex(p => p.t === w.type && p.c === w.color && p.s === w.square); if (k > -1) out.push(old.splice(k, 1)[0]); else left.push(w); }
      for (const w of left) {
        let k = o.last && o.last.slice(2, 4) === w.square ? old.findIndex(p => p.t === w.type && p.c === w.color && p.s === o.last.slice(0, 2)) : -1;
        if (k < 0) k = old.findIndex(p => p.t === w.type && p.c === w.color);
        if (k < 0 && o.last && o.last.slice(2, 4) === w.square) { const j = old.findIndex(p => p.t === 'p' && p.c === w.color && p.s === o.last.slice(0, 2)); if (j > -1) { const p = old[j]; p.t = w.type; p.el.innerHTML = D.piece(p.t, p.c); k = j; } }
        let p, fresh = false;
        if (k > -1) p = old.splice(k, 1)[0];
        else { const el = document.createElement('div'); el.className = 'pcw p' + w.color; el.innerHTML = D.piece(w.type, w.color); this.layer.append(el); p = { t: w.type, c: w.color, el }; fresh = true; }
        p.s = w.square; p.new = true; p.fast = fresh || p === landed || o.still; out.push(p);
      }
      for (const p of old) { if (p === held) this.cancel(true); p.el.classList.add('gone'); const el = p.el; setTimeout(() => el.remove(), o.still ? 0 : 130); }
      this.pcs = out; this.ghost(); this.sel = keep && this.owned(keep) ? keep : null; this.last = o.last || null; this.hl = o.hl || {}; this.arrows = o.arrows || []; this.badges = o.badges || {}; this.mine_ = []; this.settle(held); this.closePromo(); this.paint(); this.draw();
    }
    /* Сменили набор фигур */
    redress() { for (const p of this.pcs) { p.el.innerHTML = D.piece(p.t, p.c); p.up = false; } this.ghost(); }
    marks(hl, arrows, badges) { this.hl = hl || {}; this.arrows = arrows || []; if (badges) this.badges = badges; this.paint(); this.draw(); }
    /* color: чей ход принимаем; pre: можно ли заготовить ход, пока думает соперник */
    allow(color, me) { this.can = color; this.me = me || color; this.preOk = !color && !!me; if (!color && !me) { this.sel = null; this.pre = null; this.cancel(); } this.el.classList.toggle('live', !!(color || me)); this.paint(); }

    /* ---------- Ходы заранее ---------- */
    /* q: очередь ходов, сделанных, пока думает соперник. Фигуры сразу стоят там, куда их поставили (p.v), а позиция партии прежняя */
    get ahead() { return this.q.length > 0 || (this.preOk && !this.can); }
    get pre() { return this.q.length ? this.q.join(' ') : null; }
    set pre(v) { if (!v && !this.q.length) return; this.q = v ? v.split(' ') : []; this.ghost(); this.settle(); if (this.map) this.paint(); if (this.o.onPre) this.o.onPre(); }
    /* Первый ход очереди. Если после ответа соперника он невозможен, вся очередь снимается */
    takePre() { const p = this.q[0]; if (!p) return null; const m = this.c.moves({ square: p.slice(0, 2), verbose: true }).find(x => x.to === p.slice(2, 4)); if (!m) { this.pre = null; return null; } this.q.shift(); return p + (m.promotion ? 'q' : ''); }
    ghost() {
      for (const p of this.pcs) p.v = p.s; const on = s => this.pcs.find(p => p.v === s), up = new Set(); let k = 0;
      for (const u of this.q) {
        const a = u.slice(0, 2), b = u.slice(2, 4), p = on(a), x = on(b); if (!p || p.c !== this.me) break; k++; if (x) x.v = null; p.v = b;
        if (p.t === 'k' && a[0] === 'e' && 'gc'.includes(b[0])) { const r = on((b[0] === 'g' ? 'h' : 'a') + a[1]); if (r && r.t === 'r' && r.c === p.c) r.v = (b[0] === 'g' ? 'f' : 'd') + a[1]; }
        if (p.t === 'p' && '18'.includes(b[1])) up.add(p);
      }
      this.q.length = k; // фигуру успели забрать: дальше очередь не имеет смысла
      for (const p of this.pcs) { p.el.classList.toggle('off', !p.v); if (up.has(p) !== !!p.up) { p.up = up.has(p); p.el.innerHTML = D.piece(p.up ? 'q' : p.t, p.c); } }
    }
    /* Ставит по местам всё, что стоит не там */
    settle(held = this.drag && this.drag.p) { for (const p of this.pcs) { if (p !== held && p.v && (p.new || p.at !== p.v)) this.place(p, p.fast || p === this.landed); p.new = p.fast = false; } }
    /* Куда фигура может пойти заранее: занятые поля не мешают, ведь к тому времени всё изменится. Своё поле тоже можно, это ответное взятие */
    far(s) {
      const p = this.pcs.find(p => p.v === s), out = []; if (!p) return out; const x = F.indexOf(s[0]), y = +s[1], t = p.up ? 'q' : p.t, w = p.c === 'w' ? 1 : -1;
      const add = (i, j) => { if (i < 0 || i > 7 || j < 1 || j > 8) return false; const to = F[i] + j; out.push({ to, captured: this.pcs.some(q => q.v === to) }); return true; }, ray = (i, j) => { for (let k = 1; add(x + i * k, y + j * k); k++); };
      if (t === 'p') { add(x, y + w); if (y === (w > 0 ? 2 : 7)) add(x, y + 2 * w); add(x - 1, y + w); add(x + 1, y + w); }
      if (t === 'n') for (const [i, j] of [[1, 2], [2, 1]]) for (const a of [1, -1]) for (const b of [1, -1]) add(x + i * a, y + j * b);
      if ('rq'.includes(t)) { ray(1, 0); ray(-1, 0); ray(0, 1); ray(0, -1); } if ('bq'.includes(t)) { ray(1, 1); ray(1, -1); ray(-1, 1); ray(-1, -1); }
      if (t === 'k') { for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) if (i || j) add(x + i, y + j); const r = this.fen.split(' ')[2]; if (p.v === p.s) { if (r.includes(w > 0 ? 'K' : 'k')) add(6, y); if (r.includes(w > 0 ? 'Q' : 'q')) add(2, y); } }
      return out;
    }
    /* Подписи клеток для чтения с экрана: «e2», белая пешка */
    names() {
      if (!this.c) return; const who = { w: ['белая', 'белый'], b: ['чёрная', 'чёрный'] };
      for (const s in this.map) { const p = this.c.get(s), e = this.map[s], t = p ? `${who[p.color]['pr'.includes(p.type) ? 0 : 1]} ${NAMES[p.type]}` : ''; if (e.what !== t) { e.what = t; e.setAttribute('aria-description', t); } }
    }
    paint() {
      this.names();
      const chk = this.c && this.c.isCheck() ? D.pieces(this.c).find(p => p.type === 'k' && p.color === this.c.turn()).square : null;
      const to = this.sel ? this.legal(this.sel) : [], dots = this.o.dots ? this.o.dots() : true;
      for (const s in this.map) {
        const e = this.map[s], l = this.last && (this.last.slice(0, 2) === s || this.last.slice(2, 4) === s), pr = this.q.some(u => u.slice(0, 2) === s || u.slice(2, 4) === s);
        e.className = `sq ${e.classList.contains('lt') ? 'lt' : 'dk'}${l ? ' last' : ''}${pr ? ' pre' : ''}${s === chk ? ' chk' : ''}${s === this.sel ? ' sel' : ''}${dots && to.some(m => m.to === s) ? (to.some(m => m.to === s && m.captured) ? ' cap' : ' dot') : ''}${this.hl[s] ? ' h-' + this.hl[s] : ''}${this.over === s ? ' aim' : ''}${this.kb && s === this.cur ? ' cur' : ''}`;
      }
      this.el.classList.toggle('picked', !!this.sel);
    }
    draw() {
      const col = { good: 'var(--teal)', bad: 'var(--bad)', hint: 'var(--teal)', warn: '#e07b12', own: '#e07b12' }, f = n => n.toFixed(3);
      this.arr.innerHTML = [...this.arrows, ...this.mine_].map(([u, k]) => {
        const a = u.slice(0, 2), b = u.slice(2, 4), [x1, y1] = this.xy(a).map(v => v + .5), [x2, y2] = this.xy(b).map(v => v + .5);
        if (a === b) return `<circle cx="${x1}" cy="${y1}" r=".45" fill="none" stroke="${col[k]}" stroke-width=".07"/>`;
        const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L, s = L < 1.5 ? .16 : .32, e = L < 1.5 ? .34 : .12, ex = x2 - ux * e, ey = y2 - uy * e, /* на соседнюю клетку: стрелка не должна закрыть фигуру */ bx = ex - ux * .4, by = ey - uy * .4;
        return `<g><path d="M${f(x1 + ux * s)} ${f(y1 + uy * s)}L${f(bx)} ${f(by)}" fill="none" stroke="${col[k]}" stroke-width=".17" stroke-linecap="round"/><path d="M${f(ex)} ${f(ey)}L${f(bx - uy * .25)} ${f(by + ux * .25)}L${f(bx + uy * .25)} ${f(by - ux * .25)}z" fill="${col[k]}" stroke="${col[k]}" stroke-width=".05" stroke-linejoin="round"/></g>`;
      }).join('');
      this.bgs.innerHTML = Object.entries(this.badges).map(([s, k]) => { const [x, y] = this.xy(s); return `<span class="bg" style="left:${x * 12.5 + (x === 7 ? 7.6 : 9)}%;top:${y * 12.5 - (y === 0 ? 0 : 3)}%">${D.badge(k)}</span>`; }).join('');
    }
    legal(s) {
      return this.ahead ? this.far(s) : this.c.moves({ square: s, verbose: true });
    }
    owned(s) { if (this.ahead) return this.pcs.some(p => p.v === s && p.c === this.me); const p = this.c && this.c.get(s); return !!(p && this.can === p.color && this.c.turn() === this.can); }
    hit(e, up) { const b = this.box, q = b.width / 8, x = Math.floor((e.clientX - b.left) / q), y = Math.floor((e.clientY - b.top) / q - (up || 0)); return x < 0 || y < 0 || x > 7 || y > 7 ? null : this.at(x, y); }
    down(e) {
      this.box = this.el.getBoundingClientRect(); const s = this.hit(e);
      if (e.button === 2 && this.drag) return this.drop();
      if (e.button === 2) { this.rb = s; this.off = null; if (this.sel || this.pre) { this.off = s; this.sel = this.pre = null; this.paint(); } return; } // выбранную фигуру и ходы заранее правая кнопка снимает
      if (e.button > 0 || !this.promo.hidden || !s || this.drag) return; this.kb = false;
      if (this.mine_.length) { this.mine_ = []; this.draw(); }
      if (this.o.onTouch && this.o.onTouch()) return; // листали старые ходы: возвращаемся к игре
      if (!this.can && !this.preOk) return;
      if (this.ahead && this.sel && this.sel !== s && this.legal(this.sel).some(m => m.to === s)) return void this.go(this.sel, s);
      if (this.owned(s)) {
        this.drag = { s, was: this.sel === s, x: e.clientX, y: e.clientY, p: this.pcs.find(p => p.v === s), on: false, touch: e.pointerType === 'touch', id: e.pointerId };
        try { this.el.setPointerCapture(e.pointerId); } catch (_) {} this.sel = s; this.paint();
      } else if (this.sel) this.go(this.sel, s); else this.pre = null; // щелчок по пустому месту снимает ходы заранее: на телефоне правой кнопки нет
    }
    /* Центр фигуры под курсором. Под пальцем фигура выше и крупнее, чтобы её было видно. */
    lift(e) {
      const d = this.drag, b = this.box, q = b.width / 8, up = d.touch ? .75 : 0, k = d.touch ? 1.7 : 1.12;
      const x = (e.clientX - b.left) / q - .5, y = (e.clientY - b.top) / q - .5 - up;
      d.p.el.style.transform = `translate(${(x * 100).toFixed(2)}%,${(y * 100).toFixed(2)}%) scale(${k})`;
    }
    /* Пока зажата левая, нажатие правой приходит не отдельным событием, а движением с новым набором кнопок */
    drop() { if (!this.drag) return; quiet = true; this.rb = null; this.cancel(); }
    move(e) {
      if (this.drag && e.pointerType !== 'touch' && e.buttons & 2) return this.drop();
      const d = this.drag; if (!d || (d.id !== undefined && e.pointerId !== undefined && e.pointerId !== d.id)) return;
      if (!d.on && Math.hypot(e.clientX - d.x, e.clientY - d.y) < (d.touch ? 7 : 3)) return;
      if (!d.on) { d.on = true; d.p.el.classList.add('drag'); this.el.classList.add('dragging'); }
      this.lift(e); const o = this.hit(e, d.touch ? .4 : 0); if (o !== this.over) { this.over = o; this.paint(); }
    }
    release() { const d = this.drag; this.drag = null; this.over = null; this.el.classList.remove('dragging'); return d; }
    up(e) {
      if (e.button === 2) { const s = this.hit(e); if (this.rb && s && !(s === this.rb && s === this.off)) { const u = this.rb + s, k = this.mine_.findIndex(a => a[0] === u); if (k > -1) this.mine_.splice(k, 1); else this.mine_.push([u, 'own']); this.draw(); } this.rb = this.off = null; return; }
      const d = this.release(); if (!d) return;
      if (d.on) {
        const s = this.hit(e, d.touch ? .4 : 0); this.landed = d.p; const ok = s && s !== d.s && this.go(d.s, s, true); this.landed = null;
        d.p.el.classList.remove('drag'); if (this.asked) return; if (!ok || !this.placed(d.p)) this.place(d.p, ok); if (!ok) { if (s === d.s) this.sel = d.s; this.paint(); }
      } else if (d.was) { this.sel = null; this.paint(); }
    }
    placed(p) { const [x, y] = this.xy(p.v || p.s); return p.el.style.transform === `translate(${x * 100}%,${y * 100}%)`; }
    cancel(lost) { const d = this.release(); if (d) { d.p.el.classList.remove('drag'); if (!lost) this.place(d.p); this.sel = null; if (this.map) this.paint(); } }
    go(a, b, dropped) {
      const m = this.legal(a).filter(x => x.to === b);
      if (!m.length) { if (this.o.onBad && a !== b) this.o.onBad(a, b); if (!dropped) { this.sel = null; this.paint(); } return false; }
      if (this.ahead) { this.sel = null; this.pre = [...this.q, a + b].join(' '); return true; }
      if (m[0].promotion) { if (this.o.queen && this.o.queen()) { this.sel = null; this.o.onMove(a + b + 'q'); return true; } this.ask(a, b); return false; }
      this.sel = null; this.o.onMove(a + b); return true;
    }
    /* Выбор фигуры открывается столбиком от самой клетки превращения, ферзь прямо на ней. Нажатие мимо возвращает пешку. */
    ask(a, b) {
      const c = this.can, [x, y] = this.xy(b), p = this.pcs.find(q => q.s === a), up = y > 3; let armed = false;
      for (const q of this.pcs) if (q.s === b) q.el.style.visibility = 'hidden';
      if (p) { const e = p.el; e.classList.add('now'); e.style.transform = `translate(${x * 100}%,${y * 100}%)`; }
      this.asked = { p, b }; this.sel = null; this.paint();
      this.promo.innerHTML = `<div class="prow${up ? ' up' : ''}" style="left:${x * 12.5}%">${[['q', 'Ферзь'], ['n', 'Конь'], ['r', 'Ладья'], ['b', 'Слон']].map(([t, n]) => `<button type="button" data-t="${t}" aria-label="${n}" title="${n}">${D.piece(t, c)}</button>`).join('')}</div>`;
      this.promo.hidden = false;
      this.promo.onpointerdown = e => { e.stopPropagation(); armed = true; if (e.button === 2 || !e.target.closest('button')) { e.preventDefault(); this.closePromo(true); } };
      this.promo.onclick = e => { const t = e.target.closest('button'); if (!t || (!armed && e.detail)) return; this.closePromo(); this.o.onMove(a + b + t.dataset.t); };
      this.promo.querySelector('button').focus({ preventScroll: true });
    }
    closePromo(back) {
      const k = this.asked; this.asked = null; this.promo.hidden = true; this.promo.innerHTML = ''; if (!k) return;
      for (const q of this.pcs) if (q.s === k.b) q.el.style.visibility = ''; if (k.p) { k.p.el.classList.remove('now'); if (back) this.place(k.p); } if (back) this.paint();
    }
    key(e) {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!this.promo.hidden) { if (e.key === 'Escape') { this.closePromo(true); this.el.focus({ preventScroll: true }); } return; }
      if (d) { e.preventDefault(); e.stopPropagation(); this.kb = true; const [x, y] = this.xy(this.cur); this.cur = this.at(Math.max(0, Math.min(7, x + d[0])), Math.max(0, Math.min(7, y + d[1]))); const p = this.c.get(this.cur); this.live.textContent = this.cur + (p ? ', ' + NAMES[p.type] + (p.color === 'w' ? ' белых' : ' чёрных') : ''); this.paint(); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.kb = true; if (this.owned(this.cur)) { this.sel = this.sel === this.cur ? null : this.cur; this.paint(); } else if (this.sel) this.go(this.sel, this.cur); }
      else if (e.key === 'Escape') { this.cancel(); this.sel = this.pre = null; this.paint(); }
    }
    say(t) { this.live.textContent = t; }
  }
  D.Board = Board;
})(globalThis.D);
