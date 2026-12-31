/* Запуск. Сохранённое на прошлых версиях остаётся. */
{
  const D = globalThis.D, hot = globalThis.claude && globalThis.claude.hot;
  if (D.TEST) document.documentElement.classList.add('proba');
  if (D.TEST && /[?&](check|hold|rmb|coach|play|sets|frame|walk|go|script|day|pz|duo)\b/.test(location.search)) { const e = document.createElement('script'); e.src = 'js/proba.js?' + Date.now(); document.head.append(e); } // проверка доски, только в пробном режиме
  if (hot && hot.snapshot) hot.snapshot(() => ({ S: D.S() }));
  if (!D.manual) { if (hot && hot.ready) hot.ready(D.U.start); else D.U.start((hot && hot.data) || {}); }
}
