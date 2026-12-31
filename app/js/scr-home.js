/* Двор, выбор соперника, выбор партии с коучем, вставка своей партии */
(function (D) {
  'use strict';
  const { U, icon, face, COACHES, plural, BOTS, GROUPS } = D, { $, $$, esc, btn, round } = U, S = () => D.S();
  const RES = { win: 'Победа', loss: 'Поражение', draw: 'Ничья', other: 'Партия' };
  const LVL = D.FORCE.map(id => { const e = U.bot(id).elo; return [D.rank(e), e]; });
  U.LVL = LVL; U.elo = e => `<i class="elo" title="Примерный Эло">≈ ${e}</i>`; /* Кого предложить: проиграл соседу, значит снова он; выиграл, значит следующий по силе */
  U.next = () => { const g = S().games.find(x => x.bot), i = g ? BOTS.findIndex(b => b.id === g.bot) : -1; if (i >= 0 && g.res !== 'win') return BOTS[i]; return BOTS.slice(i + 1).find(b => !D.stars(b.id)[0]) || BOTS.find(b => !D.stars(b.id)[0]) || BOTS.at(-1); };
  U.oppOf = c => c.mode === 'coach' ? { face: c.coach || S().coach, name: COACHES[c.coach || S().coach].name } : { face: c.bot, name: U.bot(c.bot).name };

  /* Маленькая доска: только посмотреть */
  U.mini8 = (fen, flip) => { const b = new Chess(fen, { skipValidation: true }).board(), cells = []; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const p = b[flip ? 7 - y : y][flip ? 7 - x : x]; cells.push(`<i style="background:var(--${(x + y) % 2 ? 'dk' : 'lt'})">${p ? D.piece(p.type, p.color) : ''}</i>`); } return `<span class="mini8" aria-hidden="true">${cells.join('')}</span>`; };
  const days = n => `${n} ${plural(n, 'день', 'дня', 'дней')}`;
  /* Сегодня: задача дня и серия */
  function today() {
    const s = D.streak(), p = D.daily(), done = D.pzDone(); let pos = '', side = 'w'; if (p) { const c = new Chess(p.fen); D.mv(c, p.opp); side = c.turn(); pos = c.fen(); }
    const head = s.n === 1 ? 'Первый день' : s.n ? `${days(s.n)} подряд` : s.total ? 'Начни новую серию' : 'Серия дней', note = !s.n ? 'Сыграй партию или реши задачу, и день засчитан' : s.on ? (s.best > s.n ? `Сегодня отмечено. Лучшая серия: ${days(s.best)}` : s.total > s.n ? `Сегодня отмечено. Всего ${days(s.total)} в игре` : 'Сегодня отмечено') : s.saved ? 'Вчерашний пропуск прощён. Сегодня лучше заглянуть' : 'Сегодня ещё не отмечено';
    return `<section class="today">${p ? `<button type="button" class="daily" data-act="daily">${U.mini8(pos, side === 'b')}<span><small>Задача дня</small><b>${done ? 'Решена' : side === 'w' ? 'Ход белых' : 'Ход чёрных'}</b><small>${done ? 'Завтра будет новая' : 'Найди сильнейший ход'}</small></span>${icon(done ? 'check' : 'next')}</button>` : ''}
<div class="strk${s.n ? ' on' : ''}${s.on ? ' now' : ''}"><span class="fl">${icon('fire')}</span><span class="st"><b>${head}</b><small>${note}</small></span><span class="wk" aria-hidden="true">${D.week().map(d => `<i class="${d.on ? 'on' : ''}${d.now ? ' now' : ''}"><em>${d.on ? icon('check') : ''}</em>${d.n}</i>`).join('')}</span></div></section>`;
  }
  /* Вчерашнее упущенное: коуч зовёт найти его ещё раз */
  const remind = () => { const r = D.remind(); if (!r) return ''; const co = S().coach, [a, q] = D.remindSay(co, r); return `<button type="button" class="rmd" id="t-rmd" data-act="remind"><span class="mug">${face(co, 'think')}</span><span class="bubble"><span>${esc(a)}</span><b>${q}</b></span>${icon('next')}</button>`; };
  U.A.remind = () => { const r = D.remind(); if (r) U.go('train', { kind: 'day', list: r.list }); };
  const row = (id, act, ic, name, sub, num = '') => `<button type="button" class="tile rowt" id="${id}" data-act="${act}"><span class="ti">${num || icon(ic)}</span><span><b>${name}</b><small>${sub}</small></span>${icon('next')}</button>`;
  U.screens.home = () => {
    U.quiet(); const due = D.due().length, cur = U.lastSaved(), o = cur && U.oppOf(cur), n = cur && Math.ceil(cur.moves.length / 2), got = BOTS.reduce((s, b) => s + D.stars(b.id).filter(Boolean).length, 0), z = S().pz;
    U.app.innerHTML = `<main class="home"><header class="scene">${D.yard()}${D.yard(true)}<span class="sr">${U.mute()}${round('settings', 'Настройки', 'gear')}</span></header><div class="wrap"><h1>Шахматный двор</h1>
${cur ? `<button type="button" class="cont" data-act="cont"><span class="mug sm">${face(o.face)}</span><span><b>Продолжить партию</b><small>${esc(o.name)}, ${U.moves(n)}${cur.tc ? ', ' + D.tc(cur.tc).name : ''}</small></span>${icon('next')}</button>` : ''}
${U.payHome ? U.payHome() : ''}${remind()}${today()}
<div class="tiles"><button type="button" class="tile t-bots" id="t-bots" data-act="bots"><span class="faces">${['bublik', 'liza', 'nyura'].map(i => `<i class="mug">${face(i)}</i>`).join('')}</span><b>Играть с соседями</b><small>12 соперников, звёзд&nbsp;${got} из 36</small></button>
<button type="button" class="tile t-coach" id="t-coach" data-act="coachset"><span class="faces">${['zahar', 'baron'].map(i => `<i class="mug">${face(i, 'happy')}</i>`).join('')}</span><b>Играть с коучем</b><small>Подсказывает и останавливает на ошибке</small></button></div>
<div class="tiles rows">${row('t-puz', 'puz', 'puz', 'Задачи', z.n ? `Рейтинг ${z.r}, решено ${z.ok}` : 'Мат, вилка, жертва. Сложность подстроится')}
${row('t-duo', 'duoset', 'duo', 'Вдвоём за одной доской', S().duo ? `Партия не доиграна, ${U.moves(Math.ceil(S().duo.moves.length / 2))}` : 'С другом, на одном телефоне')}
${row('t-learn', 'learn', 'cap', 'Уроки', (k => k ? `Пройдено ${k} из ${D.OPENS.length + D.ENDS.length + 1}` : 'Правила, дебюты и окончания')(Object.keys(S().learn).length))}
${row('t-err', 'train', 'target', 'Работа над ошибками', due ? `${plural(due, 'Позиция ждёт', 'Позиции ждут', 'Позиций ждут')} второй попытки` : S().errs.length ? 'Всё исправлено' : S().games.some(g => g.acc != null) ? 'Пусто: понятных ошибок не нашлось' : 'Появится после первого разбора', due ? `<em>${due}</em>` : '')}
${row('t-rev', 'import', 'paste', 'Разобрать свою партию', 'Вставь запись с chess.com или другого сайта')}${U.payTile ? U.payTile() : ''}</div>
${S().games.length ? `<section><h2>Последние партии</h2><ul class="games">${S().games.slice(0, 10).map((g, i) => `<li><button type="button" data-act="open:${i}" id="game-${i}"><span class="mug sm">${g.bot ? face(g.bot) : g.coach ? face(g.coach) : `<span class="nof">${icon(g.duo ? 'duo' : 'paste')}</span>`}</span><span class="gn"><b class="r-${g.res}">${g.duo && g.duo !== 'd' ? `Победили ${g.duo === 'w' ? 'белые' : 'чёрные'}` : RES[g.res]}</b><small>${esc(g.name)}, ${U.moves(Math.ceil(g.moves.length / 2))}${D.tc(g.tc) ? ', ' + D.tc(g.tc).name : ''}</small></span><span class="ga">${g.acc != null ? `<b>${g.acc}%</b><small>точность</small>` : '<small>Разобрать</small>'}</span>${icon('next')}</button></li>`).join('')}</ul></section>` : ''}
</div></main><div id="sheet"></div>`; U.siftHome();
  };

  /* Старые ошибки перебираются по новым правилам, спорные досчитывает движок, пока игрок во дворе */
  U.siftHome = () => { if (!S().errs.some(e => e.w)) return; const n = D.due().length; U.engine().then(D.siftRest).then(() => { if (U.view === 'home' && D.due().length !== n && !$('#sheet').innerHTML) { const y = globalThis.scrollY || 0; U.screens.home(); globalThis.scrollTo && scrollTo(0, y); } }).catch(() => {}); };

  /* ---------- Соперники ---------- */
  let pickId = null, col = 'w';
  const rv = id => D.revMark(id) ? `<span class="rv">${icon('check')}Разобрано</span>` : '';
  const card = () => { const b = U.bot(pickId); return `<div class="talker"><span class="mug">${face(b.id)}</span><p class="bubble">${esc(D.LINES[b.id].hi[0])}</p></div><h2>${b.name}</h2><p class="lv">${D.rank(b.elo)}, примерно ${b.elo} Эло ${U.stars(b.id)}${rv(b.id)}</p><p class="ab">${b.about}</p>`; };
  const times = U.times = () => `<div class="tcs" role="radiogroup" aria-label="Время на партию">${D.TC.map(([k, n]) => `<button type="button" role="radio" aria-checked="${S().tc === k}" data-act="tc:${k}">${n}</button>`).join('')}</div>`;
  const colors = act => `<div class="cols" role="radiogroup" aria-label="Цвет">${[['w', 'Белые'], ['r', 'Случайно'], ['b', 'Чёрные']].map(([c, n]) => `<button type="button" role="radio" aria-checked="${col === c}" data-act="${act}:${c}" aria-label="${n}" title="${n}">${c === 'r' ? `<span class="half">${D.piece('k', 'w')}${D.piece('k', 'b')}</span>` : D.piece('k', c)}</button>`).join('')}</div>`;
  /* Партия с этим соперником уже идёт: сначала предлагаем её, новую начнёт вторая кнопка */
  const unfinished = (c, fresh) => { const n = Math.ceil(c.moves.length / 2);  return `<p class="unft"><b>Партия не доиграна</b><span>${U.moves(n)}, ты ${c.color === 'w' ? 'белыми' : 'чёрными'}${c.tc ? ', ' + D.tc(c.tc).name : ''}</span></p>${btn('cont:' + (c.mode === 'coach' ? 'coach' : c.bot), 'Продолжить', 'main')}${btn(fresh, 'Начать заново')}`; };
  let anew = false; const goBot = () => { const c = !anew && U.saved(pickId); return c ? unfinished(c, 'anew:bots') : times() + colors('col') + btn('playbot', `Играть<i class="whom">: ${U.bot(pickId).short}</i>`, 'main'); };
  U.screens.bots = () => {
    pickId = pickId || (S().cur && U.saved(S().cur.bot) ? S().cur.bot : U.next().id);
    U.app.innerHTML = `<main class="pickbot"><header class="bar">${round('home', 'Во двор', 'back')}<div class="ttl"><b>Соседи</b></div>${round('settings', 'Настройки', 'gear')}</header><div class="cols2"><aside><div id="card">${card()}</div><div class="go" id="go">${goBot()}</div></aside>
<div class="roster">${GROUPS.map((g, k) => `<section><h2>${g}</h2><div class="grid" role="radiogroup" aria-label="${g}">${BOTS.filter(b => b.group === k).map(b => `<button type="button" role="radio" aria-checked="${b.id === pickId}" class="bc" id="bot-${b.id}" data-act="pick:${b.id}"><span class="mug">${face(b.id)}</span><b>${b.short}</b><i class="elo">≈ ${b.elo} Эло</i><small>${U.saved(b.id) ? '<span class="unf">Не доиграна</span>' : b.tag}</small>${U.stars(b.id)}${rv(b.id)}</button>`).join('')}</div></section>`).join('')}
<p class="muted sm">Эло примерный: соседи много играли между собой и с движком, у которого рейтинг известен. У живых игроков на разных сайтах он немного другой.</p><p class="muted sm">Три звезды: победа, победа без возвратов хода, победа без подсказок. Разберёшь победу и исправишь ошибки, появится отметка «Разобрано».</p></div></div></main><div id="sheet"></div>`;
  };
  /* ---------- Партия с коучем ---------- */
  let more = false;
  U.screens.coachset = () => {
    const l = S().live;
    U.app.innerHTML = `<main class="pickbot one"><header class="bar">${round('home', 'Во двор', 'back')}<div class="ttl"><b>Партия с коучем</b></div>${round('settings', 'Настройки', 'gear')}</header><div class="wrap">
<div class="two" role="radiogroup" aria-label="Коуч">${Object.values(COACHES).map(c => `<button type="button" role="radio" aria-checked="${S().coach === c.id}" class="pick p-${c.id}" id="coach-${c.id}" data-act="coach:${c.id}">${face(c.id, S().coach === c.id ? 'happy' : '')}<b>${c.name}</b><small>${c.tag}</small></button>`).join('')}</div>
<section class="cfg${more ? ' open' : ''}"><button type="button" class="cfgb" data-act="cfg" aria-expanded="${more}"><span><b>Настроить</b><small>${LVL[l.lvl][0]}, ≈ ${LVL[l.lvl][1]} Эло. ${l.stop ? 'Останавливает на ошибке' : 'На ошибке не останавливает'}</small></span>${icon('next')}</button>${more ? `<h3>Как играет</h3><div class="lvls" role="radiogroup" aria-label="Сила">${LVL.map(([n, e], i) => `<button type="button" role="radio" aria-checked="${l.lvl === i}" data-act="lvl:${i}">${n}<small>≈ ${e} Эло</small></button>`).join('')}</div>
<h3>Как помогает</h3>${U.tog('ltog:stop', l.stop, 'Останавливать на ошибке', 'Скажет, что не так, и предложит вернуть ход')}${U.tog('ltog:warn', l.warn, 'Предупреждать об угрозах', 'Покажет стрелкой, на что нацелился')}${U.tog('ltog:bar', l.bar, 'Шкала, у кого перевес')}` : ''}</section>
<div class="go" id="go">${!anew && U.saved('coach') ? unfinished(U.saved('coach'), 'anew:coachset') : colors('ccol') + btn('playcoach', 'Начать партию', 'main')}</div></div></main><div id="sheet"></div>`;
  };
  const again = (f, id) => { const y = globalThis.scrollY || 0; U.screens[f](); globalThis.scrollTo && scrollTo(0, y); const e = id && $(id); e && e.focus({ preventScroll: true }); };

  /* ---------- Своя партия ---------- */
  const SAMPLE = '1. e4 e5 2. Nf3 Nc6 3. Bc4 Nd4 4. Nxe5 Qg5 5. Nxf7 Qxg2 6. Rf1 Qxe4+ 7. Be2 Nf3# 0-1'; let imp = 'w';
  const importSheet = () => { imp = 'w'; U.sheet(`<h2>Разобрать свою партию</h2><p class="muted">На chess.com открой партию, нажми «Поделиться», скопируй PGN и вставь сюда.</p><textarea id="pgn" rows="6" placeholder="1. e4 e5 2. Nf3 ..." aria-label="Запись партии"></textarea><p class="err" id="perr" hidden></p>${U.seg('side', [['w', 'Мои белые'], ['b', 'Мои чёрные']], 'w', 'За кого разбирать')}<div class="acts big">${btn('doimport', 'Разобрать', 'main')}${btn('sample', 'Вставить пример')}</div>`); };
  function doImport() {
    let g; try { g = D.fromPgn($('#pgn').value); } catch (e) { const p = $('#perr'); p.hidden = false; p.textContent = 'Не получилось прочитать запись. Нужен текст с ходами вида 1. e4 e5 2. Nf3 Nc6, целиком.'; return; }
    const r = (g.head && g.head.Result) || '', me = imp, end = new Chess(g.fens.at(-1)), res = r === '1-0' ? (me === 'w' ? 'win' : 'loss') : r === '0-1' ? (me === 'b' ? 'win' : 'loss') : r === '1/2-1/2' ? 'draw' : end.isCheckmate() ? (end.turn() === me ? 'loss' : 'win') : 'other';
    const op = g.head && g.head[me === 'w' ? 'Black' : 'White'], name = op && !/^\?*$/.test(op) ? op.slice(0, 40) : 'Своя партия';
    const same = S().games.find(x => !x.bot && !x.coach && x.color === me && x.moves.join() === g.moves.join()); if (same) return U.go('review', { rec: same }); // эту партию уже вставляли
    const rec = { t: Date.now(), bot: null, name, color: me, moves: g.moves, start: g.fens[0] === U.START ? null : g.fens[0], res }; D.addGame(rec); U.go('review', { rec });
  }
  Object.assign(U.A, {
    bots: () => { anew = false; U.go('bots'); }, coachset: () => { anew = more = false; U.go('coachset'); }, cfg: () => { more = !more; again('coachset', '.cfgb'); }, anew: f => { anew = true; again(f, f === 'bots' ? '[data-act=playbot]' : '[data-act=playcoach]'); }, import: importSheet, doimport: doImport, sample: () => { $('#pgn').value = SAMPLE; U.A.side('w'); },
    side: c => { imp = c; $$('.sheet .seg button').forEach(b => b.setAttribute('aria-checked', b.dataset.act === 'side:' + c)); },
    pick: id => { pickId = id; anew = false; $('#go').innerHTML = goBot(); $$('.bc').forEach(b => b.setAttribute('aria-checked', b.id === 'bot-' + id)); $('#card').innerHTML = card(); },
    col: c => { col = c; again('bots', `[data-act="col:${c}"]`); }, ccol: c => { col = c; again('coachset', `[data-act="ccol:${c}"]`); },
    coach: id => { S().coach = id; D.save(); again('coachset', '#coach-' + id); }, lvl: i => { S().live.lvl = +i; D.save(); again('coachset', `[data-act="lvl:${i}"]`); },
    ltog: k => { S().live[k] = !S().live[k]; D.save(); again('coachset', `[data-act="ltog:${k}"]`); },
    playbot: () => { const bot = pickId; pickId = null; anew = false; U.newGame({ mode: 'bot', bot, tc: S().tc }, col); }, tc: k => { S().tc = k; D.save(); $$('.tcs button').forEach(b => b.setAttribute('aria-checked', b.dataset.act === 'tc:' + k)); }, playcoach: () => U.newGame({ mode: 'coach', coach: S().coach, lvl: S().live.lvl }, col), open: i => { const r = S().games[+i]; if (r.duo) U.duoRev(r); else U.go('review', { rec: r }); }
  });
})(globalThis.D);
