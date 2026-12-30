/* Часы партии. Хранится только то, сколько осталось у ходившего после каждого хода, поэтому возврат к любому ходу возвращает и время.
   ck[i]: миллисекунды у того, кто сделал ход i. used: сколько уже ушло на текущий ход до паузы. t0: когда пошёл текущий ход, null значит часы стоят. */
(function (D) {
  'use strict';
  const TC = [['0', 'Без часов', 0, 0], ['1', '1 мин', 60, 0], ['3+2', '3 + 2', 180, 2], ['5', '5 мин', 300, 0], ['10', '10 мин', 600, 0], ['15+10', '15 + 10', 900, 10]];
  const tc = k => { const x = TC.find(t => t[0] === k); return x && x[2] ? { key: x[0], name: x[1], base: x[2] * 1000, inc: x[3] * 1000 } : null; };
  const now = () => Date.now();
  class Clock {
    constructor(t, first, o = {}) { this.tc = t; this.first = first; this.ck = (o.ck || []).slice(); this.used = o.used || 0; this.t0 = null; this.cap = null; }
    /* Кто ходит после n ходов */
    side(n) { return n % 2 ? D.other(this.first) : this.first; }
    /* Время обеих сторон в позиции после n ходов */
    at(n) { const r = { w: this.tc.base, b: this.tc.base }; for (let i = 0; i < n && i < this.ck.length; i++) r[this.side(i)] = this.ck[i]; return r; }
    get n() { return this.ck.length; }
    spent() { const s = this.used + (this.t0 == null ? 0 : Math.max(0, now() - this.t0)); return this.cap == null ? s : Math.min(s, this.cap); }
    /* Первый ход партии часов не трогает: они пускаются после него */
    left(c) { const v = this.at(this.n)[c]; return this.n && c === this.side(this.n) ? Math.max(0, v - this.spent()) : v; }
    go() { if (this.t0 == null) this.t0 = now(); }
    stop() { if (this.t0 != null) { this.used = this.spent(); this.t0 = null; } }
    get running() { return this.t0 != null && this.n > 0; }
    /* Ход сделан. exact: сколько сосед решил потратить, медленный телефон ему в вину не ставим */
    push(exact) { const c = this.side(this.n), l = this.at(this.n)[c], s = exact == null ? this.spent() : exact; this.ck.push(this.n ? Math.max(0, l - s) + this.tc.inc : l); this.fresh(); }
    fresh() { this.used = 0; this.cap = null; if (this.t0 != null) this.t0 = now(); }
    cut(n) { this.ck.length = Math.min(this.ck.length, n); this.fresh(); }
    save() { return { ck: this.ck.map(Math.round), used: Math.round(this.spent()) }; }
  }
  const fmt = ms => { if (ms < 20000) { const t = Math.ceil(ms / 100); return `0:${String(Math.floor(t / 10)).padStart(2, '0')}.${t % 10}`; } const s = Math.ceil(ms / 1000), m = Math.floor(s / 60); return `${m}:${String(s % 60).padStart(2, '0')}`; };
  /* Время вышло: может ли соперник поставить мат хоть при какой-то игре (правила ФИДЕ, 6.9). Один король не может никогда. Одному коню или слонам одного цвета нужны чужие фигуры, которые запрут короля */
  const mates = (c, color) => {
    const all = D.pieces(c), my = all.filter(x => x.color === color && x.type !== 'k'), foe = all.filter(x => x.color !== color && x.type !== 'k'), has = (l, t) => l.some(x => t.includes(x.type)), tone = s => ('abcdefgh'.indexOf(s[0]) + +s[1]) % 2;
    if (!my.length) return false; if (has(my, 'pqr')) return true; if (has(my, 'n')) return my.length > 1 || has(foe, 'pnbr');
    return has(foe, 'pn') || new Set(all.filter(x => x.type === 'b').map(x => tone(x.square))).size > 1;
  };
  /* Сколько сосед думает над ходом: у каждого свой темп, на простое отвечает быстрее, в цейтноте торопится */
  const PACE = { gosha: .5, tonya: .6, bublik: .7, zina: 1, vadik: .55, stepan: 1.25, liza: 1, raya: 1, lenya: .8, boris: 1, agata: 1.25, nyura: 1.15 };
  const think = (id, t, left, o = {}, rnd = Math.random) => {
    const mean = Math.min(3600, t.base / 55 + t.inc * .5, left / 26 + t.inc * .6) * (PACE[id] || 1) * (o.quick ? .35 : o.early ? .55 : 1), r = Math.exp((rnd() + rnd() + rnd() - 1.5) * 1.1);
    return Math.round(Math.max(250, Math.min(8000, mean * r)));
  };
  Object.assign(D, { TC, tc, Clock, clockFmt: fmt, mates, think });
})(globalThis.D);
