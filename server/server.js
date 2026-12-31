'use strict';
/* Сервер оплаты на обычной машине. Слушает только сам себя (127.0.0.1), наружу его выпускает веб-сервер, который там уже стоит.
   Настройки: папка CONF (shop.env, sign.pem, rekvizity.txt), база и копии: папка DATA. */
const http = require('http'), fs = require('fs'), path = require('path');
const read = f => { try { return fs.readFileSync(f, 'utf8'); } catch (e) { if (e.code === 'ENOENT') return ''; throw e; } };
const lines = (t, sep) => Object.fromEntries(t.split(/\r?\n/).map(l => [l, l.indexOf(sep)]).filter(([l, i]) => i > 0 && l.trim()[0] !== '#').map(([l, i]) => [l.slice(0, i).trim(), l.slice(i + 1).trim()]));
const seller = t => { const v = Object.fromEntries(Object.entries(lines(t, ':')).map(([k, x]) => [k.toLowerCase(), x])), o = {}; for (const [k, n] of [['name', 'фио'], ['inn', 'инн'], ['ogrnip', 'огрнип'], ['city', 'город'], ['mail', 'почта'], ['phone', 'телефон']]) if (v[n]) o[k] = v[n]; return o; };

const start = async ({ conf = process.env.CONF || '/etc/dvor-pay', data = process.env.DATA || '/var/lib/dvor-pay', port = +process.env.PORT || 8787, over = {}, timers = true, log = console.log } = {}) => {
  const env = { ...lines(read(path.join(conf, 'shop.env')), '='), SIGN_KEY: read(path.join(conf, 'sign.pem')), OFFER_READY: '1' }, s = seller(read(path.join(conf, 'rekvizity.txt')));
  if (s.name) env.SELLER = JSON.stringify(s); if (!env.SIGN_KEY) throw new Error('нет ключа ' + conf + '/sign.pem');
  const ready = !!(env.RK_LOGIN && env.RK_PASS1 && env.RK_PASS2); if (!ready) env.SELL = '0'; // паролей ещё нет: сервер живёт, но не продаёт
  const now = over.now || Date.now, db = require('./db-file')(path.join(data, 'pay.db')), h = require('./index').make(env, { ...over, db }), hits = new Map(); let minute = 0;
  const busy = ip => { const m = Math.floor(Date.now() / 6e4); if (m !== minute) { minute = m; hits.clear(); } const n = (hits.get(ip) || 0) + 1; hits.set(ip, n); return n > (+env.LIMIT || 120); }; // запросов в минуту с одного адреса

  const srv = http.createServer((q, r) => {
    const out = (c, t, hd = {}) => { r.writeHead(c, { 'Content-Type': 'text/plain; charset=utf-8', ...hd }); r.end(q.method === 'HEAD' ? '' : t); };
    if (q.url === '/health') return out(200, ready ? env.RK_TEST === '1' ? 'ok test' : 'ok' : 'ok, no passwords');
    const ip = String(q.headers['x-forwarded-for'] || '').split(',').pop().trim() || q.socket.remoteAddress, p = q.url.split('?')[0]; if (p !== '/pay/notice' && busy(ip)) return out(429, 'too many');
    const b = []; let n = 0, over16 = false; q.on('data', x => { n += x.length; if (n > 16384) { over16 = true; b.length = 0; } else b.push(x); }); q.on('error', () => {});
    q.on('end', async () => {
      if (over16) return out(413, 'too big');
      try { const a = await h({ httpMethod: q.method === 'HEAD' ? 'GET' : q.method, url: q.url, headers: q.headers, queryStringParameters: Object.fromEntries(new URLSearchParams(q.url.split('?')[1] || '')), body: Buffer.concat(b).toString('utf8'), isBase64Encoded: false }); out(a.statusCode, a.body, a.headers); }
      catch (e) { log('ошибка', p, e.stack); out(500, 'error'); }
    });
  });
  srv.requestTimeout = 15e3; srv.headersTimeout = 10e3;
  await new Promise((ok, no) => { srv.once('error', no); srv.listen(port, '127.0.0.1', ok); });

  /* Раз в час продления, раз в сутки копия базы; живут 14 последних */
  const dir = path.join(data, 'copy'); let run = null;
  const copy = () => { fs.mkdirSync(dir, { recursive: true, mode: 0o700 }); const f = path.join(dir, `pay-${new Date(now()).toISOString().slice(0, 10)}.db`); if (!fs.existsSync(f)) { fs.rmSync(f + '.tmp', { force: true }); db.copy(f + '.tmp'); fs.renameSync(f + '.tmp', f); log('копия базы', path.basename(f)); } const all = fs.readdirSync(dir).filter(x => /^pay-\d{4}-\d\d-\d\d\.db$/.test(x)).sort(); for (const x of all.slice(0, -14)) fs.unlinkSync(path.join(dir, x)); };
  const hour = () => run = run || (async () => { try { copy(); } catch (e) { log('ошибка копии', e.message); } try { if (ready) await h({ messages: [{}] }); } catch (e) { log('ошибка продлений', e.stack); } })().finally(() => { run = null; });
  const T = timers ? [setTimeout(hour, 3e4), setInterval(hour, 36e5)] : [];
  const stop = async () => { T.forEach(clearTimeout); await new Promise(f => { srv.close(f); srv.closeIdleConnections(); setTimeout(() => srv.closeAllConnections(), 5e3).unref(); }); await run; db.close(); };
  log(`сервер оплаты: 127.0.0.1:${srv.address().port}, ${ready ? env.RK_TEST === '1' ? 'пробный режим' : 'настоящие платежи' : 'паролей магазина ещё нет, покупки закрыты'}`);
  return { srv, db, hour, stop, port: srv.address().port };
};
module.exports = { start, seller, lines };
if (require.main === module) start().then(s => { for (const x of ['SIGTERM', 'SIGINT']) process.once(x, () => s.stop().then(() => process.exit(0))); }).catch(e => { console.error('не запустился:', e.message); process.exit(1); });
