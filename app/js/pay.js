/* Полная версия: дневные лимиты, экран покупки, подписка, перенос на другой телефон.
   Покупку подтверждает подпись сервера, поэтому без сети игра проверяет её сама. Партии сюда не попадают: на сервер уходит только случайный ключ. */
(function (D) {
  'use strict';
  const { U, icon, COACHES, plural } = D, { $, $$, esc, btn } = U, S = () => D.S(), DAY = 864e5, now = () => D.now().getTime();
  const on = D.payOn = () => !!(D.PAY && D.PAY.api), P = () => S().pay || (S().pay = {}), rub = n => `${n}&nbsp;₽`;
  const DEF = { plans: [{ id: 'life', price: 299 }, { id: 'month', price: 99, days: 30, auto: false }], free: { rev: 1, pz: 5 }, ads: { on: false }, sell: true }; // пока сети ещё не было
  const shop = D.shop = () => ({ ...DEF, ...(P().shop || {}) }), plan = id => shop().plans.find(p => p.id === id);
  const date = t => new Date(t).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', ...(Math.abs(t - now()) > 300 * DAY ? { year: 'numeric' } : {}) });

  /* ---------- Доступ ---------- */
  const b64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), url64 = u => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const sha = async s => url64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))));
  let V = null; // то, что подписал сервер и что прошло проверку
  async function check(pass) { if (D.PAY.demo) return D.PAY.demo.check(pass); try { const [b, s] = pass.split('.'), k = await crypto.subtle.importKey('spki', b64(D.PAY.pub), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']); if (!await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, k, b64(s), new TextEncoder().encode(b))) return null; const v = JSON.parse(new TextDecoder().decode(b64(b))); return v.k === await sha(P().key) ? v : null; } catch (e) { return null; } }
  /* Часы телефона можно перевести назад. Верим самому позднему времени, которое видели, а сервер при связи ставит его правильно */
  const time = () => { const p = P(), t = now() + (p.off || 0); if (t > (p.top || 0)) p.top = t; return Math.max(t, p.top || 0, V ? V.at : 0); };
  D.full = () => !on() || !!V && (!!V.life || V.until + V.grace * DAY > time());

  /* ---------- Дневные лимиты ---------- */
  const use = () => { const d = D.today(), u = S().use; return u && u.day === d ? u : (S().use = { day: d, rev: [], pz: 0 }); };
  D.leftPz = () => Math.max(0, shop().free.pz - use().pz); D.leftRev = () => Math.max(0, shop().free.rev - use().rev.length);
  const why = (name, a) => D.full() ? '' : name === 'review' ? a.rec.acc != null || use().rev.includes(a.rec.t) || D.leftRev() ? '' : 'rev' : name === 'train' ? !(a && a.list) && D.due().length ? 'train' : '' : name === 'puz' && !(a && a.day) && !D.leftPz() ? 'pz' : '';
  const go = U.go; U.go = (name, a) => { const w = on() && why(name, a); if (w) wall(w); else go(name, a); };
  D.usedRev = t => { if (on() && !D.full() && !use().rev.includes(t)) { use().rev.push(t); D.save(); } };
  const score = D.pzScore; D.pzScore = (p, ok) => { const z = U.puz && U.puz(); if (on() && !D.full() && !(z && z.day)) use().pz++; return score(p, ok); };

  /* ---------- Связь ---------- */
  const call = async (a, body) => { if (D.PAY.demo) return D.PAY.demo.call(a, body); const r = await fetch(D.PAY.api + '/v1/' + a, { ...(body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(12000) }), j = await r.json(); if (j.err) throw Object.assign(new Error(j.err), { code: j.err }); if (!r.ok) throw new Error('сеть'); return j; };
  const key = () => { const p = P(); if (!p.key) { p.key = url64(crypto.getRandomValues(new Uint8Array(24))); D.save(); } return p.key; };
  const take = async s => { const p = P(), v = s.plan ? await check(s.pass) : null; if (s.plan && !v) throw new Error('подпись'); Object.assign(p, { pass: s.pass || null, plan: s.plan, until: s.until || 0, auto: !!s.auto, price: s.price, code: s.code || null, soon: s.soon || null, fail: s.fail || 0, at: now(), off: v && Math.abs(v.at - now()) > 36e5 ? v.at - now() : 0, top: v ? v.at : now() }); V = v; D.save(); return s; };
  let busy = null; const sync = D.paySync = o => busy ? o ? busy.catch(() => {}).then(() => sync(o)) : busy : (busy = call('state', { key: P().key, ...(P().pend ? { inv: P().pend.inv } : {}), ...o }).then(take).finally(() => { busy = null; }));
  /* Пришло ли то, за что платили */
  const got = q => P().plan === 'life' || q.plan !== 'life' && P().plan === 'month' && P().until > (q.was || 0);
  async function refresh() { // раз в день узнаём цены, раз в шесть часов подписку
    const p = P(); if (!on()) return; if (!p.shop || Math.abs(now() - p.shopAt) > DAY) try { p.shop = await call('shop'); p.shopAt = now(); D.save(); } catch (e) {}
    if (p.key && (p.pend || p.plan && (Math.abs(now() - p.at) > DAY / 4 || p.auto && p.until - now() < 4 * DAY))) try { await sync(); const q = p.pend, y = q && got(q); if (y || q && now() - q.t > 3 * DAY) { p.pend = null; D.save(); } if (y && $('#sheet') && !$('#sheet').innerHTML && U.view === 'home') { U.screens.home(); return thanks(); } } catch (e) {} home();
  }
  const home = () => { if (U.view === 'home' && !$('#sheet').innerHTML) { const y = globalThis.scrollY || 0; U.screens.home(); globalThis.scrollTo && scrollTo(0, y); } };

  /* ---------- Экран покупки ---------- */
  let sel = 'life', agree = false, from = '', note = '';
  const HEAD = { rev: ['Разбор на сегодня уже был', 'Завтра будет новый бесплатный. С полной версией разбирай сколько хочешь.'], pz: ['Задачи на сегодня закончились', 'Завтра будут новые. Задача дня и партии открыты всегда.'], train: ['Тренировка на своих ошибках', 'Коуч собирает из твоих партий места, где был мат, вилка или лишняя фигура, и даёт найти ход ещё раз.'], '': ['Полная версия', 'Играть можно и бесплатно. Полная версия для тех, кто хочет расти быстрее.'] };
  const WAIT = { offline: 'Нет связи. Для оплаты нужен интернет, играть можно и без него.', server: 'Сервер оплаты не отвечает. Деньги не списаны, попробуй чуть позже.', price: 'Цена только что изменилась. Проверь её и нажми ещё раз.', agree: 'Включи разрешение на списания, без него подписку не оформить.', closed: 'Покупки сейчас закрыты, загляни позже.' };
  const errs = e => e && WAIT[e.code] ? e.code : e && e.code ? 'server' : 'offline';
  const link = (p, t) => `<a href="${esc((D.PAY.site || D.PAY.api) + p)}" target="_blank" rel="noopener">${t}</a>`;
  function wall(w) {
    if (typeof w !== 'string') w = ''; from = w; const s = shop(), free = s.free, co = S().coach, m = plan('month'), auto = m && m.auto, [h, t] = HEAD[w], p = plan(sel) || s.plans[0]; sel = p.id;
    const rows = [['target', `Разборы без ограничений`, `Бесплатно ${free.rev} в день`], ['puz', 'Задачи без ограничений', `Бесплатно ${free.pz} в день`], ['retry', 'Тренировка на своих ошибках', ''], ...(s.ads.on ? [['close', 'Без рекламы', '']] : [])];
    U.sheet(`<h2>${h}</h2><div class="pwh"><span class="mug">${D.face(co, 'happy')}</span><p>${t}</p></div>
<ul class="pwl">${rows.map(([i, n, x]) => `<li>${icon(i)}<span><b>${n}</b>${x ? `<small>${x}</small>` : ''}</span></li>`).join('')}</ul>
<div class="pws" role="radiogroup" aria-label="Вариант">${s.plans.map(x => `<button type="button" role="radio" aria-checked="${x.id === sel}" data-act="paysel:${x.id}"><i></i><span><b>${x.id === 'life' ? 'Навсегда' : 'Месяц'}</b><small>${x.id === 'life' ? 'Один платёж, без продлений' : x.auto ? 'Продлевается сам, отключить можно всегда' : `${x.days} дней, сам не продлевается`}</small></span><b class="pr">${rub(x.price)}</b></button>`).join('')}</div>
${sel === 'month' && auto ? `<button type="button" class="tog agr" role="switch" aria-checked="${agree}" data-act="payagree"><span><b>Разрешаю списывать ${rub(p.price)} каждые ${p.days} дней</b><small>Первое списание сегодня, следующее ${date(now() + p.days * DAY)}, игра предупредит заранее. Отключить: Настройки, «Полная версия»</small></span><i></i></button>` : ''}
${note ? `<p class="err" role="alert">${WAIT[note]}</p>` : ''}<div class="acts big">${btn('paybuy', p.auto ? `Оформить за ${rub(p.price)} в месяц` : `Купить за ${rub(p.price)}`, 'main')}${btn('close', 'Не сейчас')}</div>
<p class="muted sm pwf"><span>Покупая, ты принимаешь ${link('/offer', 'оферту')}</span><button type="button" class="lnk" data-act="paycode">Уже покупал</button></p>`, 'pw'); note = '';
  }
  const open = u => { if (D.PAY.demo) return D.PAY.demo.open(u); const a = globalThis.DvorApp; if (a && a.open) a.open(u); else globalThis.open(u, '_blank', 'noopener'); };
  async function buy() {
    const p = plan(sel); if (p.auto && !agree) { note = 'agree'; return wall(from); } $$('.pw .acts .btn')[0].disabled = true;
    try { const r = await call('buy', { key: key(), plan: sel, agree: 1, was: p.price, rec: p.auto ? 1 : 0 }); P().pend = { inv: r.inv, url: r.url, t: now(), plan: sel, was: P().until || 0 }; D.save(); open(r.url); waiting(); }
    catch (e) { if (e.code === 'have') { try { await sync(); return D.full() ? mine() : wall(from); } catch (x) {} } if (e.code === 'price') try { P().shop = await call('shop'); P().shopAt = now(); } catch (x) {} note = errs(e); if ($('.pw')) wall(from); }
  }
  let turn = 0;
  function waiting(slow) { U.sheet(`<h2>${slow ? 'Оплата пока не пришла' : 'Ждём оплату'}</h2><p>${slow ? 'Банк иногда думает несколько минут. Можно закрыть окно и играть: как только деньги дойдут, полная версия откроется сама.' : 'Страница оплаты открылась в браузере. Заплати там и вернись сюда, игра всё увидит сама.'}</p>${slow ? '' : '<div class="prog wt" role="progressbar" aria-label="Ждём"><i></i></div>'}<div class="acts big">${btn('paycheck', 'Проверить', 'main')}${btn('payagain', 'Открыть оплату ещё раз')}</div>`, 'pw'); if (!slow) poll(); }
  async function poll(n = 40) {
    const t = ++turn, pend = P().pend; for (let i = 0; i < n && t === turn && pend && P().pend === pend; i++) { await U.wait(i < 10 ? 3000 : 6000); if (t !== turn || !$('.pw')) return; if (document.hidden) { i--; continue; } if (await arrived()) return; } if (t === turn && $('.pw') && P().pend === pend) waiting(true);
  }
  async function arrived() { const p = P(), pend = p.pend; if (!pend) return D.full(); try { await sync(); } catch (e) { return false; } if (!got(pend)) return false; p.pend = null; turn++; D.save(); thanks(); return true; }
  const codeBox = () => `<div class="code"><span><small>Код покупки</small><b>${P().code}</b></span>${btn('paycopy', 'Копировать')}</div>`;
  function thanks() { D.play('win'); const p = P(); U.sheet(`<h2>${S().coach === 'zahar' ? 'Спасибо. Теперь работаем всерьёз' : 'Благодарю. Теперь без ограничений'}</h2><div class="pwh"><span class="mug">${D.face(S().coach, 'proud')}</span><p>${p.plan === 'life' ? 'Полная версия открыта навсегда.' : `Полная версия открыта до ${date(p.until)}.${p.auto ? ' Дальше продлится сама.' : ''}`}</p></div>${codeBox()}<p class="muted sm">Сохрани его: по этому коду покупка вернётся на новом телефоне.</p><div class="acts big">${btn('payok', 'Играть дальше', 'main')}</div>`, 'pw'); }
  /* Моя покупка */
  function mine(msg = '') {
    const p = P(); if (!p.plan) return wall(''); const act = D.full(); U.sheet(`<h2 class="pwm">Полная версия</h2>${msg ? `<p class="okm" role="status">${msg}</p>` : ''}<p>${p.plan === 'life' ? 'Открыта навсегда.' : !act ? `Закончилась ${date(p.until)}.` : p.auto ? `Открыта до ${date(p.until)}. Потом спишется ${rub(p.price)} за следующие 30 дней.` : `Открыта до ${date(p.until)}. Сама не продлится, деньги больше не спишутся.`}</p>
${p.auto ? `<div class="acts big">${btn('paystop', 'Отключить продление')}</div>` : ''}${p.plan !== 'life' ? `<div class="acts big">${btn('paywall', p.auto ? 'Купить навсегда' : 'Продлить или купить навсегда', p.auto ? '' : 'main')}</div>` : ''}${codeBox()}<p class="muted sm">По коду покупка открывается на новом телефоне. Одна покупка работает на пяти.</p><p class="muted sm pwf">${link('/offer', 'Оферта')} ${link('/privacy', 'Какие данные хранятся')}</p>`, 'pw');
  }
  async function stop() { const b = $('[data-act=paystop]'); if (b) b.disabled = true; try { await take(await call('cancel', { key: P().key })); mine('Готово. Продление отключено, карта отвязана.'); } catch (e) { mine('Не получилось: нет связи. Подписка пока включена, попробуй ещё раз.'); } }
  const codeSheet = (bad = '', v = '') => { U.sheet(`<h2>Вернуть покупку</h2><p>Введи код, который игра показала после оплаты. Он есть и на старом телефоне: Настройки, «Полная версия».</p><input id="pcode" class="inp" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX" aria-label="Код покупки" value="${esc(v)}">${bad ? `<p class="err" role="alert">${bad}</p>` : ''}<div class="acts big">${btn('payrestore', 'Вернуть', 'main')}${btn('paywall', 'Назад')}</div>`, 'pw'); };
  async function restore() { const v = $('#pcode').value; try { await take(await call('restore', { key: key(), code: v })); if (D.full()) thanks(); else mine(); } catch (e) { codeSheet(e.code === 'code' ? 'Такого кода нет. Проверь буквы и цифры.' : e.code === 'have' ? 'На этом телефоне уже есть своя покупка.' : WAIT.offline, v); } }

  /* ---------- Двор и настройки ---------- */
  U.payRow = () => { if (!on()) return ''; const p = P(); return `<button type="button" class="lookgo about" data-act="paymine"><span><b>Полная версия</b><small>${D.full() ? p.plan === 'life' ? 'Открыта навсегда' : `До ${date(p.until)}${p.auto ? ', продлится сама' : ''}` : `Навсегда за ${rub(plan('life').price)} или на месяц`}</small></span>${icon('next')}</button>`; };
  let ack; U.payHome = () => {
    if (!on()) return ''; const p = P(), left = p.until - time();
    if (p.soon && p.auto) { if (!p.soon.ack) { clearTimeout(ack); ack = setTimeout(() => { if (U.view === 'home' && p.soon && !document.hidden) sync({ seen: p.soon.id }).catch(() => {}); }, 1500); } return `<section class="pban"><p><b>${date(p.soon.at)} спишется ${rub(p.soon.price)}</b><small>Полная версия продлится на 30 дней</small></p>${btn('paystop', 'Отключить')}</section>`; }
    if (p.plan === 'month' && !p.auto && p.hide !== p.until && left < 3 * DAY && left > -7 * DAY) return `<section class="pban"><p><b>${p.fail ? 'Не получилось списать оплату' : left > 0 ? `Полная версия до ${date(p.until)}` : 'Полная версия закончилась'}</b><small>${p.fail ? 'Подписка выключена, денег мы не взяли' : 'Сама она не продлится'}</small></p>${btn('paywall', 'Продлить', 'main')}${U.round('payhide', 'Скрыть', 'close')}</section>`; return '';
  };
  U.payTile = () => !on() || D.full() ? '' : `<button type="button" class="tile rowt" id="t-pay" data-act="paywall"><span class="ti">${icon('plus')}</span><span><b>Полная версия</b><small>Разборы и задачи без ограничений, ${rub(plan('life').price)} навсегда</small></span>${icon('next')}</button>`;
  U.payAbout = () => !on() ? '' : `Партии и прогресс лежат на этом устройстве. В интернет игра ходит за ценами и проверкой покупки${shop().ads.on ? ', а в бесплатной версии ещё и за рекламой' : ''}. Играть можно и без него.`;
  U.freeLeft = () => { if (!on() || D.full()) return ''; const n = D.leftPz(); return `Сегодня бесплатно ещё ${n}`; };

  Object.assign(U.A, {
    paywall: () => wall(''), paysel: id => { sel = id; wall(from); const b = $(`[data-act="paysel:${id}"]`); b && b.focus({ preventScroll: true }); }, payagree: () => { agree = !agree; wall(from); }, paybuy: buy, paymine: () => { if (!P().plan) return wall(''); mine(); if (now() - P().at > 6e4) sync().then(() => { const b = $('.pwm'); if (b) P().plan ? mine() : wall(''); }).catch(() => {}); }, paystop: stop, paycode: () => codeSheet(), payrestore: restore,
    paycheck: async () => { if (!await arrived()) waiting(true); }, payagain: () => { const q = P().pend; if (q) { open(q.url); poll(); } }, payok: () => { U.close(); if (U.view === 'home') U.screens.home(); }, payhide: () => { P().hide = P().until; D.save(); U.screens.home(); },
    paycopy: async () => { const c = P().code, a = globalThis.DvorApp; try { if (a && a.copy) a.copy(c); else await navigator.clipboard.writeText(c); $('[data-act=paycopy]').textContent = 'Скопировано'; } catch (e) {} }
  });
  const start = U.start; U.start = d => { start(d); if (!on()) return; if (!D.PAY.demo && !P().real) { S().pay = { real: 1 }; D.save(); if (U.view === 'home') U.screens.home(); } /* от пробной сборки осталась покупка понарошку */ (P().pass ? check(P().pass) : Promise.resolve(null)).then(v => { V = v; time(); home(); return refresh(); }).catch(() => {}); };
  document.addEventListener('visibilitychange', () => { if (document.hidden || !on()) return; if (P().pend && $('.pw')) arrived(); else refresh(); });
})(globalThis.D);
