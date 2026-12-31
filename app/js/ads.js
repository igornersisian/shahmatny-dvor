/* Реклама между партиями. Показывает её телефон (DvorApp), здесь только решение, когда можно: после нескольких доигранных партий, перед началом новой.
   Не во время игры, разбора и уроков. Нет сети, нет готовой рекламы или куплена полная версия: сразу новая партия. */
(function (D) {
  'use strict';
  const { U } = D, S = () => D.S(), A = () => S().ad || (S().ad = { n: 0, t: 0 }), app = () => globalThis.DvorApp, cfg = () => D.shop().ads, can = () => D.payOn() && cfg().on && !D.full() && !!(app() && app().adReady);
  const add = D.addGame; D.addGame = rec => { if (rec.bot || rec.coach || rec.duo) { A().n++; if (can() && A().n >= cfg().every - 1) app().adLoad(cfg().unit || ''); } add(rec); };
  let go = null; D.adDone = () => { const f = go; go = null; if (f) f(); };
  const pause = f => { const a = A(), t = Date.now(); if (go || !can() || a.n < cfg().every || Math.abs(t - a.t) < cfg().gap * 1000 || !app().adReady()) return f(); a.n = 0; a.t = t; D.save(); go = f; if (app().adShow() === false) D.adDone(); };
  const fresh = U.newGame; U.newGame = (...x) => pause(() => fresh(...x));
  /* Реклама закрыта, а телефон об этом не сказал: не оставляем игрока на пустом экране */
  document.addEventListener('visibilitychange', () => { if (!document.hidden && go) setTimeout(D.adDone, 1500); });
})(globalThis.D);
