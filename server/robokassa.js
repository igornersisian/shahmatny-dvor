'use strict';
/* Робокасса: страница оплаты, уведомление ResultURL, повторные списания. docs.robokassa.ru */
const { createHash, timingSafeEqual } = require('crypto');
module.exports = ({ login, pass1, pass2, algo = 'sha256', test = false, host = 'https://auth.robokassa.ru' }) => {
  const h = s => createHash(algo).update(s, 'utf8').digest('hex'), sum = x => x.toFixed(2), same = (a, b) => { a = Buffer.from(String(a).toLowerCase()); b = Buffer.from(b); return a.length === b.length && timingSafeEqual(a, b); };
  return {
    name: 'robokassa',
    async create({ inv, sum: s, text, rec }) { const q = new URLSearchParams({ MerchantLogin: login, OutSum: sum(s), InvId: inv, Description: text, SignatureValue: h(`${login}:${sum(s)}:${inv}:${pass1}`), Culture: 'ru', Encoding: 'utf-8', ...(rec ? { Recurring: 'true' } : {}), ...(test ? { IsTest: '1' } : {}) }); return { url: `${host}/Merchant/Index.aspx?${q}` }; },
    /* ref: номер первого счёта, с которого человек разрешил списания */
    async charge({ inv, ref, sum: s, text }) {
      const r = await fetch(`${host}/Merchant/Recurring`, { method: 'POST', body: new URLSearchParams({ MerchantLogin: login, InvoiceID: inv, PreviousInvoiceID: ref, Description: text, OutSum: sum(s), SignatureValue: h(`${login}:${sum(s)}:${inv}:${pass1}`), ...(test ? { IsTest: '1' } : {}) }), signal: AbortSignal.timeout(15000) }), t = await r.text();
      if (!r.ok || !/^\s*OK/i.test(t)) throw new Error('Робокасса: ' + r.status + ' ' + t.slice(0, 120)); return { st: 'wait' }; // «OK» значит только «принято», деньги подтвердит уведомление
    },
    /* Уведомление могло потеряться: спрашиваем сам счёт. В пробном режиме Робокасса на это не отвечает */
    async check({ inv }) { if (test) return null; const r = await fetch(`${host}/Merchant/WebService/Service.asmx/OpStateExt?${new URLSearchParams({ MerchantLogin: login, InvoiceID: inv, Signature: h(`${login}:${inv}:${pass2}`) })}`, { signal: AbortSignal.timeout(8000) }), t = await r.text(), num = (box, tag) => (t.match(new RegExp(`<${box}>[\\s\\S]*?<${tag}>([\\d.]+)</${tag}>`)) || [])[1]; if (!r.ok || num('Result', 'Code') !== '0') return null; const st = num('State', 'Code'); return { st: st === '100' ? 'paid' : st === '10' || st === '60' ? 'fail' : 'wait', sum: +num('Info', 'OutSum') }; },
    async notice({ q }) { if (!q.SignatureValue || !q.InvId || !same(q.SignatureValue, h(`${q.OutSum}:${q.InvId}:${pass2}`))) return { bad: true }; return { ev: 'paid', inv: String(q.InvId), sum: +q.OutSum, answer: 'OK' + q.InvId }; }
  };
};
