/* Серия дней и рейтинг задач. День засчитывается за сыгранную партию, решённую задачу или урок. Один пропуск в неделю серию не рвёт. */
(function (D) {
  'use strict';
  const S = () => D.S(), pad = n => String(n).padStart(2, '0');
  D.now = () => new Date();
  D.today = (d = D.now()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const no = s => { const [y, m, d] = s.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
  D.dayNo = (s = D.today()) => no(s);
  const spare = (d, t) => !d.skip || t - no(d.skip) >= 7; // есть ли запасной день
  /* Что сейчас с серией: n дней, отмечен ли сегодняшний, держится ли серия на запасном дне */
  D.streak = () => {
    const d = S().days, t = D.dayNo(); if (!d.last) return { n: 0, on: false, spare: true, best: 0, total: 0 }; const gap = t - no(d.last), alive = gap <= 1 || gap === 2 && spare(d, t);
    return { n: alive ? d.n : 0, on: gap <= 0, saved: gap === 2 && alive, spare: spare(d, t), best: d.best, total: d.total };
  };
  /* Отметить сегодняшний день. Возвращает серию, если день засчитан только что */
  D.markDay = () => {
    const d = S().days, t = D.today(), k = no(t); if (d.last && no(d.last) >= k) return null; const gap = d.last ? k - no(d.last) : 0;
    if (gap === 1) d.n++; else if (gap === 2 && spare(d, k)) { d.n++; d.skip = t; } else d.n = 1;
    d.last = t; d.total++; d.best = Math.max(d.best, d.n); d.log = [...(d.log || []), t].slice(-14); D.save(); return D.streak();
  };
  D.week = () => { const t = D.dayNo(), log = new Set((S().days.log || []).map(no)), mon = t - (t + 3) % 7; return ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'].map((n, i) => ({ n, on: log.has(mon + i), now: mon + i === t, past: mon + i < t })); };

  /* ---------- Задачи ---------- */
  let all = null;
  const key = f => { let h = 5381; for (const x of f) h = (h * 33 ^ x.charCodeAt(0)) >>> 0; return h.toString(36); };
  D.puzzles = () => all || (all = (D.PUZ || '').split('\n').filter(Boolean).map(l => { const [f, m, r, t, n] = l.split('|'), p = f.split(' '); return { id: key(f + m), fen: `${p[0]} ${p[1]} ${p[2]} ${p[3] || '-'} 0 20`, opp: m.split(' ')[0], sol: m.split(' ').slice(1), r: +r, t: t.split(' '), cont: n ? n.split(' ') : [] }; }));
  /* Задача дня: одна для всех, средней сложности. Не мат в один ход: либо решение из нескольких ходов, либо после хода есть что досмотреть. Порядок не зависит от телефона */
  let ring = null;
  D.daily = (n = D.dayNo()) => { if (!ring) { const a = D.puzzles(), ok = a.filter(p => p.r >= 400 && p.r <= 1700 && (p.sol.length >= 3 || p.sol.length === 1 && p.cont.length >= 2)); ring = (ok.length >= 30 ? ok : a.filter(p => p.r <= 1500)).slice().sort((x, y) => key(x.id + 'дн') < key(y.id + 'дн') ? -1 : 1); } return ring[((n % ring.length) + ring.length) % ring.length]; };
  D.pzDone = (day = D.today()) => S().pz.day[day];
  /* Следующая задача: рядом с рейтингом игрока, ещё не виденная; когда всё пройдено, давно виденная */
  D.nextPuz = (theme, last) => {
    const z = S().pz, seen = new Map(z.seen.map((id, i) => [id, i])), day = D.daily(), pool = D.puzzles().filter(p => (!theme || p.t.includes(theme)) && p.id !== last && p.id !== (day && day.id)); if (!pool.length) return null;
    const fresh = pool.filter(p => !seen.has(p.id)); if (!fresh.length) return pool.slice().sort((a, b) => seen.get(a.id) - seen.get(b.id))[0];
    const want = z.r + (Math.random() - .4) * 160, near = fresh.sort((a, b) => Math.abs(a.r - want) - Math.abs(b.r - want)).slice(0, 5); return near[Math.random() * near.length | 0];
  };
  /* Рейтинг задач: как Эло, в начале меняется быстрее */
  D.pzScore = (p, ok) => { const z = S().pz, e = 1 / (1 + 10 ** ((p.r - z.r) / 400)), k = z.n < 12 ? 40 : 20, was = z.r; z.r = Math.max(100, Math.round(z.r + k * ((ok ? 1 : 0) - e))); z.n++; if (ok) { z.ok++; z.run++; z.top = Math.max(z.top || 0, z.run); } else z.run = 0; z.seen = [...z.seen.filter(x => x !== p.id), p.id].slice(-3000); D.save(); return z.r - was; };
  /* Сколько рейтинга стоит подсказка в этой задаче */
  D.pzCost = p => { const z = S().pz; return Math.round((z.n < 12 ? 40 : 20) / (1 + 10 ** ((p.r - z.r) / 400))); };
  /* Попытка задачи дня. Хранится по дню и задаче: вышел и вернулся, попытка та же, рейтинг за неё меняется один раз */
  D.dayTry = (p, day, v) => { const z = S().pz, t = z.try && z.try.day === day && z.try.id === p.id ? z.try : null; if (!v) return t; z.try = { day, id: p.id, ...(t || {}), ...v }; D.save(); return z.try; };
  D.THEMES = { m1: ['Мат в 1 ход', 'Один ход, и партия окончена'], m2: ['Мат в 2 хода', 'Сначала шах или тихий ход, потом мат'], m3: ['Мат в 3 хода и больше', 'Посчитать подальше'], fork: ['Вилка', 'Одна фигура бьёт двоих сразу'], pin: ['Связка', 'Фигура не может уйти: за ней король или ферзь'], disc: ['Открытый шах', 'Одна фигура отходит, бьёт другая'], sac: ['Жертва', 'Отдать фигуру, чтобы получить больше'], free: ['Выгодное взятие', 'Заметить фигуру, которую можно забрать с прибылью'], promo: ['Пешка в ферзи', 'Провести пешку до края'], end: ['Мало фигур', 'Окончания: каждый ход на счету'], combo: ['Комбинация', 'Несколько точных ходов подряд'] };
})(globalThis.D);
