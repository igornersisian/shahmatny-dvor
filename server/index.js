'use strict';
/* Вход: запросы игры, уведомления об оплате, страницы сайта и ежечасная проверка продлений. Работает за server.js на обычном сервере или как функция в Яндекс Облаке. Библиотеки не нужны. */
const obj = s => JSON.parse(s.trim()[0] === '{' ? s : Buffer.from(s, 'base64').toString('utf8')); // в настройках функции запятые мешают, поэтому можно в base64
const PUB = { '/': '/', '/offer': '/offer.html', '/privacy': '/privacy.html' }; // эти страницы может держать отдельный сайт (PAGES)
const make = (env = process.env, over = {}) => {
  const cfg = { ...require('./config'), ...(env.CONFIG ? obj(env.CONFIG) : {}) }, auto = env.AUTO === '1', log = (...a) => console.log(...a);
  let token = null; const auth = over.auth || (async () => 'Bearer ' + token);
  const db = over.db || require('./db')({ url: env.YDB_URL, auth, head: over.head }), site = (env.SITE || '').replace(/\/$/, '');
  const gate = over.gate || (env.GATE === 'yookassa' ? require('./yookassa')({ shop: env.YK_SHOP, secret: env.YK_SECRET, back: site + '/done' }) : require('./robokassa')({ login: env.RK_LOGIN, pass1: env.RK_PASS1, pass2: env.RK_PASS2, algo: env.RK_ALGO || 'sha256', test: env.RK_TEST === '1', ...(env.RK_HOST ? { host: env.RK_HOST } : {}) }));
  const core = require('./core')({ db, gate, cfg, auto, sell: env.SELL !== '0', secret: env.SIGN_KEY, log, ...(over.now ? { now: over.now } : {}) });
  const pages = require('./pages')({ seller: env.SELLER ? obj(env.SELLER) : {}, cfg, auto, ready: env.OFFER_READY === '1', store: env.STORE || '' });
  const html = (b, s = 200) => ({ statusCode: s, headers: { 'Content-Type': 'text/html; charset=utf-8', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' }, body: b }), text = (b, s = 200) => ({ statusCode: s, headers: { 'Content-Type': 'text/plain; charset=utf-8' }, body: b });
  const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Max-Age': '86400' }, json = (o, s = 200) => ({ statusCode: s, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...CORS }, body: JSON.stringify(o) });

  return async (ev, ctx) => {
    if (ctx && ctx.token) token = ctx.token.access_token;
    if (ev.messages) { let r; try { r = await core.renew(); } catch (e) { if (!/ResourceNotFound|not found|exist/i.test(e.message)) throw e; await db.make(); r = 'таблицы созданы'; } log('продления', JSON.stringify(r)); return { statusCode: 200, body: '' }; }
    const raw = ev.version === '1.0' ? ev.path : ev.url || ev.path || '/', path = ('/' + String(raw).split('?')[0].replace(/^\/+/, '')).replace(/(.)\/$/, '$1'), q = { ...(ev.queryStringParameters || {}) }, post = ev.httpMethod === 'POST', body = ev.body ? ev.isBase64Encoded ? Buffer.from(ev.body, 'base64').toString('utf8') : ev.body : '';
    try {
      if (path.startsWith('/v1/')) {
        if (ev.httpMethod === 'OPTIONS') return { statusCode: 204, headers: CORS, body: '' }; if (path === '/v1/shop') return json(core.shop()); if (!post || body.length > 4000) return json({ err: 'post' }, 405);
        let o; try { o = JSON.parse(body); } catch (e) { return json({ err: 'json' }, 400); } const act = { '/v1/buy': 'buy', '/v1/state': 'state', '/v1/cancel': 'cancel', '/v1/restore': 'restore' }[path]; return act ? json(await core[act](o || {})) : json({ err: 'path' }, 404);
      }
      if (path === '/pay/notice') {
        let j = null; if (post) { if (/json/i.test((ev.headers || {})['Content-Type'] || (ev.headers || {})['content-type'] || '')) { try { j = JSON.parse(body); } catch (e) {} } else Object.assign(q, Object.fromEntries(new URLSearchParams(body))); }
        const n = await gate.notice({ q, json: j }); if (n.bad) return text('bad sign', 400); if (n.ev === 'paid') await core.paid(n); else if (n.ev === 'fail') await core.failed(n); else if (n.ev === 'back') await core.refunded(n); return text(n.answer);
      }
      if (path === '/cancel' && post) { const code = new URLSearchParams(body).get('code'); try { return html(pages['/cancel']({ ok: 1, ...(await core.cancel({ code })) })); } catch (e) { if (e.code !== 'user') throw e; return html(pages['/cancel']({ bad: 1 }), 404); } }
      if (env.PAGES && PUB[path]) return { statusCode: 302, headers: { Location: env.PAGES.replace(/\/$/, '') + PUB[path] }, body: '' };
      return pages[path] ? html(pages[path]()) : html(pages['/'](), 404);
    } catch (e) { if (e instanceof core.Err) return path.startsWith('/v1/') ? json({ err: e.code }, e.status) : text(e.code, e.status); log('ошибка', path, e.stack); return path.startsWith('/v1/') ? json({ err: 'server' }, 500) : text('error', 500); }
  };
};
let h; module.exports.make = make; module.exports.handler = (ev, ctx) => (h = h || make())(ev, ctx);
