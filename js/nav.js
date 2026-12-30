/* Системная «Назад» (кнопка, жест, браузер): на экран выше, а не прочь из игры. Глубина истории повторяет глубину экрана */
(function (D) {
  'use strict';
  const { U } = D, UP = { open_: 'learn', drill: 'learn', basics: 'learn', duo: 'duoset' }, h = globalThis.history; U.up = v => v === 'home' || v === 'hello' ? null : UP[v] || 'home';
  const depth = v => { let n = 0; for (let x = v; (x = U.up(x)); ) n++; return n; }, sheet = () => { const s = U.$('#sheet'); return !!(s && s.innerHTML); };
  const want = () => depth(U.view || 'home') + (sheet() ? 1 : 0), have = () => (h.state && h.state.d) | 0; let own = false, wait = 0, on = false;
  /* История меняется не сразу, поэтому сверяем, когда экран уже встал */
  U.sync = () => { if (!on || own || wait) return; wait = setTimeout(() => { wait = 0; if (own) return; const w = want(), n = have(); if (n < w) for (let i = n + 1; i <= w; i++) h.pushState({ d: i }, ''); else if (n > w) { own = true; h.go(w - n); } }, 0); };
  const pop = () => { if (own) { own = false; U.sync(); return; } clearTimeout(wait); wait = 0; const n = have(); for (let i = 0; i < 9 && want() > n; i++) sheet() ? U.close() : U.go(U.up(U.view)); U.sync(); };
  /* То же для приложения: кнопку «Назад» ловит Android и спрашивает, было ли куда идти. false: игру пора свернуть */
  U.back = () => { if (sheet()) { U.close(); return true; } const v = U.up(U.view || 'home'); if (!v) return false; U.go(v); return true; };
  U.nav = () => { if (globalThis.DvorApp) return; // во встроенном окне история общая с чужой страницей, её не трогаем
    let top = false; try { top = globalThis.top === globalThis.self; } catch (e) {} if (!top || !h || !h.pushState) return; try { h.replaceState({ d: have() }, ''); } catch (e) { return; }
    h.scrollRestoration = 'manual'; on = true; addEventListener('popstate', pop); U.sync();
  };
})(globalThis.D);
