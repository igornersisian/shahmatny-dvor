'use strict';
/* Счета, доступ, продление, отмена, восстановление. Про хранилище, платёжный сервис и часы знает только через db, gate, now. */
const { createHash, randomBytes, randomInt, sign, createPrivateKey } = require('crypto');
const DAY = 864e5, ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const sha = s => createHash('sha256').update(s).digest('base64url');
const okKey = k => typeof k === 'string' && /^[\w-]{32,64}$/.test(k);
class Err extends Error { constructor(code, status = 400) { super(code); this.code = code; this.status = status; } }

module.exports = ({ db, gate, now = Date.now, cfg = require('./config'), secret, auto = false, sell = true, log = () => {} }) => {
  const key = secret && createPrivateKey(/^-/.test(secret) ? secret : { key: Buffer.from(secret, 'base64'), format: 'der', type: 'pkcs8' }), plan = id => cfg.plans.find(p => p.id === id);
  /* Код, по которому покупка переезжает на новый телефон: 80 случайных бит */
  const newCode = () => [...randomBytes(16)].map(b => ABC[b & 31]).join('').replace(/(.{4})(?=.)/g, '$1-');
  const normCode = s => String(s || '').toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/[IL]/g, '1').replace(/O/g, '0');
  const inv = async () => { for (;;) { const n = String(now()) + String(randomInt(1000)).padStart(3, '0'); if (!await db.get('p:' + n)) return n; } }; // номер счёта обязан быть числом и не повторяться

  const user = async k => { if (!okKey(k)) throw new Err('key'); const d = await db.get('k:' + sha(k)); return d ? await db.get('u:' + d.u) : null; };
  const has = a => !!a && (!!a.life || (a.until || 0) + (a.auto ? cfg.grace * DAY : 0) > now());

  /* Пропуск: игра проверяет подпись сама и поэтому работает без сети */
  const pass = (a, k) => { const body = Buffer.from(JSON.stringify({ k: sha(k), life: a.life ? 1 : 0, until: a.life ? 0 : a.until || 0, grace: a.auto ? cfg.grace : 0, at: now() })).toString('base64url'); return body + '.' + sign('sha256', Buffer.from(body), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url'); };
  const soon = a => a.auto && !a.life && a.until - now() <= cfg.notice * DAY ? { at: Math.max(a.until, (a.seen === a.until ? a.seenAt : now()) + DAY), price: a.price, id: a.until, ack: a.seen === a.until } : null;
  const view = (a, k) => !a || !(a.life || a.until) ? { plan: null } : { plan: a.life ? 'life' : 'month', on: has(a), until: a.life ? 0 : a.until, auto: !!a.auto && !a.life, price: a.price || 0, soon: soon(a), fail: a.fail || 0, code: a.code, pass: pass(a, k) };

  const shop = () => ({ plans: cfg.plans.map(p => ({ ...p, auto: p.days ? auto : false })), free: cfg.free, ads: cfg.ads, sell, now: now() });

  async function buy({ key: k, plan: id, agree, was, rec: saw }) {
    const p = plan(id); if (!sell) throw new Err('closed', 503); if (!p) throw new Err('plan'); if (!okKey(k)) throw new Err('key'); if (!agree) throw new Err('agree');
    if (was != null && +was !== p.price) throw new Err('price', 409); // цена поменялась, пока игрок смотрел на экран: пусть увидит новую
    if (p.days && auto && !saw) throw new Err('price', 409); // игра не знала, что оплата регулярная, и не спросила разрешения
    let a = await user(k); if (a && a.life) throw new Err('have', 409); if (a && a.auto && p.days) throw new Err('have', 409);
    if (!a) { a = { id: 'u:' + randomBytes(12).toString('base64url'), code: newCode(), keys: [sha(k)], made: now() }; await db.put(a); await db.put({ id: 'k:' + sha(k), u: a.id.slice(2) }); await db.put({ id: 'c:' + sha(normCode(a.code)), u: a.id.slice(2) }); }
    const n = await inv(), rec = !!p.days && auto; await db.put({ id: 'p:' + n, u: a.id.slice(2), plan: id, sum: p.price, st: 'new', at: now(), doc: cfg.doc, ...(rec ? { rec: 1 } : {}) });
    const r = await gate.create({ inv: n, sum: p.price, rec, text: id === 'life' ? 'Шахматный двор: полная версия навсегда' : 'Шахматный двор: полная версия на 30 дней' });
    if (r.id) await db.set('p:' + n, { ext: r.id }); return { url: r.url, inv: n };
  }

  /* Деньги пришли. Сервис может прислать уведомление дважды: второй раз ничего не добавляет */
  async function paid({ inv: n, sum, card }) {
    const p = await db.get('p:' + n); if (!p) throw new Err('inv', 404); if (Math.abs(p.sum - sum) > 0.001) { log('сумма не та', n); throw new Err('sum'); }
    if (p.st === 'paid' || p.st === 'back') return false; const a = await db.get('u:' + p.u); if (!a) throw new Err('user', 404);
    /* Сначала доступ, потом отметка: если упадём посередине, сервис повторит уведомление, а срок зависит от done и дважды не прибавится */
    if (a.done !== n && !(a.log || []).includes(n)) { const s = { done: n, log: [...(a.log || []), n].slice(-60), fail: 0 };
      if (p.plan === 'life') { Object.assign(s, { life: 1, lifeInv: n, auto: 0, ref: null }); await db.del('d:' + p.u, 'due'); }
      else { s.until = (p.child && now() - a.until < cfg.grace * DAY ? a.until : Math.max(a.until || 0, now())) + plan0(p) * DAY; s.price = p.sum; if (p.rec) Object.assign(s, { auto: 1, ref: card || n }); s.seen = s.seenAt = 0; s.try = 0; s.wait = null; if (p.rec || p.child && a.auto) await db.put({ id: 'd:' + p.u, at: s.until }, 'due'); }
      if (!await db.set(a.id, s, { done: a.done || null })) throw new Err('busy', 503); }
    await db.set('p:' + n, { st: 'paid', paidAt: now() }); return true;
  }
  const plan0 = p => (plan(p.plan) || {}).days || 30;

  async function failed({ inv: n }) { const p = await db.get('p:' + n); if (!p || p.st !== 'new') return; await db.set('p:' + n, { st: 'fail' }); if (p.child) { const a = await db.get('u:' + p.u); if (a && a.wait === n) await db.set(a.id, { wait: null }); } }
  /* Вернули деньги: доступ, который дал этот счёт, снимается */
  async function refunded({ inv: n }) { const p = await db.get('p:' + n); if (!p || p.st !== 'paid') return; const a = await db.get('u:' + p.u); if (a) { if (p.plan === 'life') await db.set(a.id, { life: 0 }); else { await db.set(a.id, { until: Math.max(0, a.until - plan0(p) * DAY), auto: 0, ref: null }); await db.del('d:' + p.u, 'due'); } } await db.set('p:' + n, { st: 'back' }); }

  /* Счёт висит без ответа: узнаём его судьбу у платёжного сервиса. true: ещё неизвестна */
  async function ask(n) { const p = await db.get('p:' + n); if (!p || p.st !== 'new') return false; let r = null; try { r = gate.check && await gate.check({ inv: n, ext: p.ext }); } catch (e) { log('проверка', n, e.message); return true; } if (r && r.st === 'paid') { await paid({ inv: n, sum: r.sum, card: r.card }); return false; } if (r && r.st === 'fail') { await failed({ inv: n }); return false; } return r ? true : null; }
  const asked = new Map(); // не чаще раза в 15 секунд на счёт

  /* seen: до какого числа действует срок, о конце которого игра уже предупредила */
  async function state({ key: k, seen, inv: n }) { let a = await user(k); if (a && /^\d{10,19}$/.test(n || '') && now() - (asked.get(n) || 0) > 15e3) { const p = await db.get('p:' + n); if (p && p.u === a.id.slice(2) && p.st === 'new' && now() - p.at > 15e3) { if (asked.size > 500) asked.clear(); asked.set(n, now()); await ask(n); a = await user(k); } } if (a && seen && a.auto && +seen === a.until && a.seen !== a.until && soon(a)) { await db.set(a.id, { seen: a.until, seenAt: now() }); a = await user(k); } return view(a, k); }

  /* Одно нажатие: списаний больше нет, ссылка на карту стёрта, оплаченный срок остаётся */
  async function stop(a) { if (!a) throw new Err('user', 404); await db.set(a.id, { auto: 0, ref: null, wait: null }); await db.del('d:' + a.id.slice(2), 'due'); }
  const byCode = async c => { const n = normCode(c); if (n.length !== 16) return null; const r = await db.get('c:' + sha(n)); return r ? db.get('u:' + r.u) : null; };
  async function cancel({ key: k, code }) { const a = code ? await byCode(code) : await user(k); await stop(a); return code ? { until: a.life ? 0 : a.until || 0 } : view(await user(k), k); }

  async function restore({ key: k, code }) {
    if (!okKey(k)) throw new Err('key'); const a = await byCode(code); if (!a || !(a.life || a.until)) throw new Err('code', 404);
    const h = sha(k), old = await db.get('k:' + h); if (old && old.u !== a.id.slice(2)) { const o = await db.get('u:' + old.u); if (o && (o.life || has(o))) throw new Err('have', 409); }
    const keys = [...(a.keys || []).filter(x => x !== h), h], out = keys.splice(0, Math.max(0, keys.length - cfg.phones)); for (const x of out) await db.del('k:' + x); await db.put({ id: 'k:' + h, u: a.id.slice(2) }); await db.set(a.id, { keys }); return state({ key: k });
  }

  /* Раз в час по таймеру. Списываем, только если срок вышел и игрок не меньше суток назад видел в игре предупреждение с датой и суммой */
  async function renew() {
    const out = { charged: 0, off: 0, wait: 0 }; for (const d of await db.scan('due')) {
      if (d.at > now()) continue; const a = await db.get('u:' + d.id.slice(2)); if (!a || !a.auto || a.life || !a.ref) { await db.del(d.id, 'due'); continue; }
      if (a.until > now()) { await db.put({ id: d.id, at: a.until }, 'due'); continue; } const late = (now() - a.until) / DAY;
      if (a.wait) { const p = await db.get('p:' + a.wait); if (p && p.st === 'new' && now() - p.at < DAY) { out.wait++; continue; } if (p && p.st === 'new') { const x = await ask(a.wait); if (x && now() - p.at < 4 * DAY) { out.wait++; continue; } const q = await db.get(p.id); if (q.st === 'paid') { out.charged++; continue; } if (q.st === 'new') await failed({ inv: a.wait }); } await db.set(a.id, { wait: null }); a.wait = null; }
      if (a.seen !== a.until) { if (late > cfg.grace) { await stop(a); out.off++; } else out.wait++; continue; } if (now() - a.seenAt < DAY) { out.wait++; continue; }
      const t = a.try || 0; if (t >= cfg.tries.length) { await stop(a); await db.set(a.id, { fail: 1 }); out.off++; continue; }
      if (t && now() - a.tried < (cfg.tries[t] - cfg.tries[t - 1]) * DAY) { out.wait++; continue; }
      const n = await inv(); await db.put({ id: 'p:' + n, u: d.id.slice(2), plan: 'month', sum: a.price, st: 'new', at: now(), child: 1 });
      if (!await db.set(a.id, { wait: n, try: t + 1, tried: now() }, { try: t })) { await db.del('p:' + n); continue; } // этот же час уже обрабатывает другой запуск
      try { const r = await gate.charge({ inv: n, ref: a.ref, sum: a.price, text: 'Шахматный двор: полная версия на 30 дней' }); if (r && r.id) await db.set('p:' + n, { ext: r.id }); if (r && r.st === 'paid') await paid({ inv: n, sum: a.price }); else if (r && r.st === 'fail') await failed({ inv: n }); out.charged++; } catch (e) { log('списание', n, e.message); await failed({ inv: n }); }
    } return out;
  }
  return { shop, buy, paid, failed, refunded, state, cancel, restore, renew, Err, has };
};
module.exports.sha = sha;
