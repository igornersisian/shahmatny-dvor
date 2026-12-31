'use strict';
/* ЮKassa, запасной вариант. Уведомлению на слово не верим: по его номеру спрашиваем сам платёж. yookassa.ru/developers */
module.exports = ({ shop, secret, back, host = 'https://api.yookassa.ru/v3' }) => {
  const call = async (path, body, idem) => { const r = await fetch(host + path, { method: body ? 'POST' : 'GET', headers: { Authorization: 'Basic ' + Buffer.from(shop + ':' + secret).toString('base64'), ...(body ? { 'Content-Type': 'application/json', 'Idempotence-Key': idem } : {}) }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(15000) }), j = await r.json().catch(() => ({})); if (!r.ok) throw new Error('ЮKassa: ' + r.status + ' ' + (j.description || '')); return j; };
  const base = ({ inv, sum, text }) => ({ amount: { value: sum.toFixed(2), currency: 'RUB' }, capture: true, description: text, metadata: { inv } }), st = p => p.status === 'succeeded' ? 'paid' : p.status === 'canceled' ? 'fail' : 'wait';
  return {
    name: 'yookassa',
    async create(o) { const p = await call('/payments', { ...base(o), confirmation: { type: 'redirect', return_url: back }, ...(o.rec ? { save_payment_method: true } : {}) }, 'n' + o.inv); return { url: p.confirmation.confirmation_url, id: p.id }; },
    async charge(o) { const p = await call('/payments', { ...base(o), payment_method_id: o.ref }, 'n' + o.inv); return { id: p.id, st: st(p) }; },
    async check({ ext }) { if (!ext) return null; const p = await call('/payments/' + ext); return { st: st(p), sum: +p.amount.value, card: p.payment_method && p.payment_method.saved ? p.payment_method.id : null }; },
    async notice({ json }) {
      const o = json && json.object, ev = json && json.event; if (!o || !/^[\w-]{10,64}$/.test(o.id || '')) return { bad: true };
      if (ev === 'refund.succeeded') { const f = await call('/refunds/' + o.id), p = await call('/payments/' + f.payment_id); return f.status === 'succeeded' && +p.refunded_amount.value >= +p.amount.value ? { ev: 'back', inv: p.metadata.inv, answer: 'ok' } : { answer: 'ok' }; }
      const p = await call('/payments/' + o.id), s = st(p); return s === 'wait' || !p.metadata || !p.metadata.inv ? { answer: 'ok' } : { ev: s, inv: p.metadata.inv, sum: +p.amount.value, card: p.payment_method && p.payment_method.saved ? p.payment_method.id : null, answer: 'ok' };
    }
  };
};
