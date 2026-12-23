/* Запуск. Сохранённое на прошлых версиях остаётся. */
{
  const D = globalThis.D, hot = globalThis.claude && globalThis.claude.hot;
  if (D.TEST) document.documentElement.classList.add('proba');
  if (hot && hot.snapshot) hot.snapshot(() => ({ S: D.S() }));
  if (!D.manual) { if (hot && hot.ready) hot.ready(D.U.start); else D.U.start((hot && hot.data) || {}); }
}
