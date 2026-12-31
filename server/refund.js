'use strict';
/* Деньги покупателю вернули в кабинете Робокассы: закрыть доступ по коду покупки. Запускает setup.sh refund КОД, сами деньги отсюда не возвращаются. */
const path = require('path'), { createHash } = require('crypto');
module.exports = async (db, code) => {
  const n = String(code || '').toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/[IL]/g, '1').replace(/O/g, '0'), c = n.length === 16 && await db.get('c:' + createHash('sha256').update(n).digest('base64url'));
  if (!c) return 'Такого кода нет.'; const a = await db.get('u:' + c.u), inv = a.life ? a.lifeInv : a.done, p = inv && await db.get('p:' + inv);
  if (!p || p.st !== 'paid') return 'По этому коду нет оплаченной покупки, закрывать нечего.';
  await require('./core')({ db, gate: {} }).refunded({ inv }); const b = await db.get(a.id);
  return `Счёт ${inv}, ${p.sum} ₽, ${p.plan === 'life' ? '«Навсегда»' : '«Месяц»'}: доступ закрыт.${b.until > Date.now() ? ` По прежним оплатам он ещё действует до ${new Date(b.until).toISOString().slice(0, 10)}.` : ''} Игра узнает об этом, когда выйдет в сеть.`;
};
if (require.main === module) { const db = require('./db-file')(path.join(process.env.DATA || '/var/lib/dvor-pay', 'pay.db')); module.exports(db, process.argv[2]).then(t => { console.log(t); db.close(); }).catch(e => { console.error(e.message); process.exit(1); }); }
