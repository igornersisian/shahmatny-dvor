/* Основа интерфейса: общие куски разметки, размеры, окна, настройки, нажатия. Экраны лежат в scr-*.js */
(function (D) {
  'use strict';
  const { icon, star, face, COACHES, plural } = D;
  const app = document.getElementById('app'), root = document.documentElement;
  const U = D.U = { app, screens: {}, A: {}, token: 0, view: '', board: null };
  U.$ = (s, r = app) => r.querySelector(s); U.$$ = (s, r = app) => [...r.querySelectorAll(s)];
  U.esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  U.wait = ms => new Promise(r => setTimeout(r, D.fast ? 0 : ms));
  U.bot = id => D.BOTS.find(b => b.id === id);
  U.START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const { $, $$, esc } = U, S = () => D.S();

  /* ---------- Движок ---------- */
  let eng = null, engP = null;
  U.engine = () => engP || (engP = D.loadEngine().then(e => (eng = e), e => { engP = null; throw e; }));
  U.eng = () => eng; U.quiet = () => { if (eng) [0, 1, 2, 3].forEach(p => eng.drop(p)); };
  U.ENGERR = 'Движок в этом браузере не запустился, поэтому соперник и разбор не работают. Обнови страницу или открой её в Chrome.';

  /* ---------- Куски разметки ---------- */
  U.btn = (act, label, cls = '', ic = '') => `<button type="button" class="btn ${cls}" data-act="${act}">${ic ? icon(ic) : ''}<span>${label}</span></button>`;
  U.round = (act, label, ic) => `<button type="button" class="round" data-act="${act}" aria-label="${label}" title="${label}">${icon(ic)}</button>`;
  U.mute = () => `<button type="button" class="round" data-act="mute" aria-pressed="${!S().vol}" aria-label="Звук" title="Звук">${icon(S().vol ? 'sound' : 'mute')}</button>`;
  U.tool = (act, label, ic, cls = '', off) => `<button type="button" class="tool ${cls}" data-act="${act}"${off ? ' disabled' : ''}>${icon(ic)}<span>${label}</span></button>`;
  U.stars = id => { const s = D.stars(id), n = s.filter(Boolean).length; return `<span class="stars" role="img" aria-label="Звёзд: ${n} из 3">${s.map(star).join('')}</span>`; };
  U.moves = n => n + ' ' + plural(n, 'ход', 'хода', 'ходов');
  /* text: строка или массив абзацев */
  U.say = (text, mood = '', extra = '', badge = '') => { const id = S().coach, said = [].concat(text).filter(Boolean).join(' '); queueMicrotask(() => D.cast(id, mood, said)); return `<div class="coach c-${S().coach}"><button type="button" class="mug" data-act="swap" aria-label="Сменить коуча" title="Сменить коуча">${D.liveFace(id)}</button><div class="say" aria-live="polite">${U.sayIn(text, extra, badge)}</div></div>`; };
  U.sayIn = (text, extra = '', badge = '') => `${badge ? `<p class="lab">${D.badge(badge)}<b class="k-${badge}">${D.CLS[badge][0]}</b></p>` : ''}${[].concat(text).filter(Boolean).map(t => `<p>${esc(t)}</p>`).join('')}${extra}`;
  /* Длинная реплика на узком телефоне: сначала чуть мельче, потом ещё, лишь бы кнопки не закрывали ходы */
  U.tuck = () => {
    const c = $('#talk .coach'), t = $('#right .tools'); if (!c || !t || !t.getBoundingClientRect || root.classList.contains('wide')) return; const low = t.closest('#panel') || t; c.classList.remove('t1', 't2');
    const over = () => { let p = low.previousElementSibling; while (p && !p.getBoundingClientRect().height) p = p.previousElementSibling; return p && p.getBoundingClientRect().bottom > low.getBoundingClientRect().top + 1; };
    for (const k of ['t1', 't2']) if (over()) c.classList.add(k); else break;
  };
  U.line = (k, sub) => D.line(S().coach, k, sub);

  /* Игровой стол: доска слева, всё остальное справа (на телефоне под доской) */
  U.table = ({ title, sub = '', top = '', bottom = '', bar = false, acts = '', back = 'home' }) => `<main class="game"><header class="bar">${U.round(back, back === 'home' ? 'Во двор' : 'К урокам', 'back')}<div class="ttl"><b>${title}</b><small id="sub">${sub}</small></div>${acts}${U.mute()}${U.round('settings', 'Настройки', 'gear')}</header>
<div class="table"><div class="left">${top ? `<div class="strip" id="stop">${top}</div>` : ''}<div class="brow${bar ? ' hasbar' : ''}">${bar ? '<button type="button" class="ebar" id="ebar" data-act="evtip" aria-label="Оценка позиции"><i></i><b></b></button><div class="evtip" id="evtip" aria-hidden="true"></div>' : ''}<div id="board"></div><div id="over"></div></div>${bottom ? `<div class="strip" id="sbot">${bottom}</div>` : ''}</div><div class="right" id="right"></div></div></main><div id="sheet"></div>`;
  U.mkBoard = o => { U.board = new D.Board($('#board'), { dots: () => S().dots, queen: () => S().queen, ...o }); U.fit(); return U.board; };
  /* Шкала: w от 0 до 100, доля белых. Число со знаком, как принято: плюс у белых, минус у чёрных. При наведении или нажатии рядом точное число словами */
  const SIZE = [[30, 'Почти поровну'], [80, 'Чуть лучше у '], [200, 'Лучше у '], [500, 'Большой перевес у '], [1e9, 'Решающий перевес у ']];
  U.ebar = (w, l, turn, done) => {
    const e = $('#ebar'); if (!e) return; const flip = U.board && U.board.flipped, tip = $('#evtip'); e.classList.toggle('fl', !!flip); const h = w <= 0 ? 0 : w >= 100 ? 100 : Math.max(3, Math.min(97, w)); e.style.setProperty('--w', h.toFixed(1) + '%');
    let t = '', big = '', say = done || 'Считаю…';
    if (l) {
      const s = turn === 'w' ? 1 : -1, who = v => (v > 0 ? 'белых' : 'чёрных') + (U.side ? (v > 0) === (U.side === 'w') ? ', это ты' : ', это соперник' : '');
      if (l.mate != null) { const v = l.mate * s; t = (v > 0 ? '+' : '−') + 'М' + Math.abs(l.mate); big = 'Мат за ' + U.moves(Math.abs(l.mate)); say = 'У ' + who(v); }
      else { const v = Math.round(l.cp * s) || 0, a = Math.abs(v), sg = v > 0 ? '+' : v < 0 ? '−' : ''; t = (a < 5 ? '' : sg) + (a / 100).toFixed(a < 995 ? 1 : 0); big = sg + (a / 100).toFixed(2); const k = a ? SIZE.find(x => a < x[0]) : ['', 'Поровну']; say = k[1].endsWith(' ') ? k[1] + who(v) : k[1]; }
    }
    e.classList.toggle('bl', w < 50); $('b', e).textContent = t; e.setAttribute('aria-label', `Оценка позиции: ${big ? big + '. ' : ''}${say}`);
    if (tip) { tip.style.top = `clamp(0px, calc(${flip ? h : 100 - h}% - 28px), calc(100% - 58px))`; tip.innerHTML = `${big ? `<b>${big}</b>` : ''}<span>${say}</span>`; }
  };
  /* Снятые фигуры и перевес */
  const ORDER = 'pnbrq', FULL = { p: 8, n: 2, b: 2, r: 2, q: 1 };
  /* caps: взятые фигуры по ходам. По одной позиции превращённая пешка выглядела бы съеденной. */
  U.taken = (fen, by, caps) => {
    const c = { w: { p: 0, n: 0, b: 0, r: 0, q: 0 }, b: { p: 0, n: 0, b: 0, r: 0, q: 0 } }; for (const x of fen.split(' ')[0]) { const t = x.toLowerCase(); if (ORDER.includes(t)) c[x === t ? 'b' : 'w'][t]++; }
    const foe = D.other(by), sum = k => [...ORDER].reduce((s, t) => s + c[k][t] * D.V[t], 0), d = sum(by) - sum(foe);
    const h = [...ORDER].map(t => { const n = caps ? caps.filter(x => x === foe + t).length : Math.max(0, FULL[t] - c[foe][t]); return n ? `<span class="tk">${D.piece(t, foe).repeat(n)}</span>` : ''; }).join('');
    return `<span class="taken" aria-hidden="true">${h}${d > 0 ? `<b>+${d}</b>` : ''}</span>`;
  };
  U.list = (sans, cur, cls) => {
    if (!sans.length) return '<p class="muted empty">Ходы появятся здесь</p>'; let h = '';
    sans.forEach((s, i) => { if (i % 2 === 0) h += `<span class="no">${i / 2 + 1}.</span>`; const k = cls && cls[i]; h += `<button type="button" class="mv${i === cur - 1 ? ' on' : ''}" data-act="ply:${i + 1}">${D.sanRu(s)}${k && !['good', 'fine', 'book', 'best'].includes(k) ? D.badge(k) : ''}</button>`; });
    return h;
  };
  U.scrollList = () => { const l = $('#moves'), on = l && $('.mv.on', l); if (!on) return; if (l.scrollWidth > l.clientWidth + 2) l.scrollLeft = on.offsetLeft - l.clientWidth / 2; else l.scrollTop = on.offsetTop - l.clientHeight / 2; };

  /* ---------- Размер доски: берём раскладку, в которой она крупнее ---------- */
  U.fit = () => {
    const t = $('.table'); if (!t) return; const W = root.clientWidth || innerWidth, H = globalThis.innerHeight || root.clientHeight, eb = $('.hasbar') ? 32 : 0;
    const low = H < 520 && W > H * 1.3; root.classList.toggle('low', low); // телефон на боку: полоски игроков прячем, доска важнее
    const strips = low ? 0 : $$('.strip').length * 52, thin = low ? 0 : t.classList.contains('slim') ? $$('.strip').length * 34 : t.classList.contains('vs') ? 116 : strips, side = Math.min(W - 32 - 24 - eb - Math.max(290, Math.min(400, W * .3)), H - 60 - strips - 14), stack = Math.min(W - (W < 520 ? 0 : 32) - eb, H - 56 - thin - (t.dataset.need | 0 || 150) - 6);
    const wide = side >= (low ? 230 : 300) && side >= stack * .92, b = Math.max(256, Math.min(840, wide ? side : Math.max(stack, Math.min(W - eb, 300))));
    root.classList.toggle('wide', wide); const q = Math.floor(b / 8) * 8; root.style.setProperty('--b', q + 'px'); root.style.setProperty('--h', q + strips + 'px'); root.style.setProperty('--rest', Math.max(0, H - 58 - thin - q) + 'px'); // на телефоне кнопки стоят внизу экрана и не прыгают от длины реплики
  };
  addEventListener('resize', () => U.fit());

  /* ---------- Окна ---------- */
  let back = null;
  U.sheet = (html, cls = '') => { back = document.activeElement; $('#sheet').innerHTML = `<div class="veil" data-act="close"></div><div class="sheet ${cls}" role="dialog" aria-modal="true">${U.round('close', 'Закрыть', 'close')}${html}</div>`; const f = $('.sheet textarea, .sheet .main'); f && f.focus({ preventScroll: true }); U.sync(); };
  U.close = () => { const s = $('#sheet'); if (s) s.innerHTML = ''; if (back && back.isConnected) back.focus({ preventScroll: true }); back = null; U.sync(); };
  const seen = {}; // из урока возвращаемся на то же место списка
  U.go = (name, arg) => { const y = U.up(U.view || 'home') === name ? seen[name] || 0 : 0; if (U.view) seen[U.view] = globalThis.scrollY || 0; U.token++; D.keep = null; U.view = name; if (U.board) U.board.cancel(); U.board = null; root.classList.remove('wide'); U.screens[name](arg); app.dataset.view = name; globalThis.scrollTo && scrollTo(0, y); U.sync(); };

  /* ---------- Настройки ---------- */
  const THEMES = [['wood', 'Дерево'], ['green', 'Турнир'], ['walnut', 'Орех'], ['dusk', 'Вечер'], ['slate', 'Графит'], ['yard', 'Двор'], ['brick', 'Кирпич'], ['plum', 'Сирень']];
  const PSETS = [['cburnett', 'Классика'], ['wood', 'Дворовые'], ['flat', 'Простые'], ['gzhel', 'Гжель'], ['bylina', 'Былинные'], ['merida', 'Книжные'], ['celtic', 'Стальные']];
  const SNDS = [['soft', 'Мягкое дерево', 'Тихо и глухо'], ['board', 'Настоящая доска', 'Живая запись партии'], ['crisp', 'Лёгкий стук', 'Звонче и короче']];
  const sqs = (list, w) => list.map((p, i) => `<i style="background:var(--${(i + (i / w | 0)) % 2 ? 'dk' : 'lt'})">${p ? D.piece(p[1], p[0]) : ''}</i>`).join('');
  const seg = (act, list, cur, label) => `<div class="set"><b>${label}</b><div class="seg" role="radiogroup" aria-label="${label}">${list.map(([v, n]) => `<button type="button" role="radio" aria-checked="${v === cur}" data-act="${act}:${v}">${n}</button>`).join('')}</div></div>`;
  U.tog = (act, on, label, note = '') => `<button type="button" class="tog" role="switch" aria-checked="${!!on}" data-act="${act}"><span><b>${label}</b>${note ? `<small>${note}</small>` : ''}</span><i></i></button>`;
  U.seg = seg;
  const LIC = { sf: 'engine/LICENSE-stockfish.txt', chess: 'licenses/chess.js.txt', pc: 'licenses/pieces.txt', snd: 'licenses/sounds.txt', golos: 'fonts/LICENSE-golos.txt', unb: 'fonts/LICENSE-unbounded.txt' };
  U.about = () => { const l = (k, n, t) => `<div class="lic"><b>${n}</b><p class="muted sm">${t}</p>${U.btn('lic:' + k, 'Текст лицензии')}</div>`, src = u => `<a href="https://${u}" target="_blank" rel="noopener">${u}</a>`;
    U.sheet(`<h2>О приложении</h2><p>${U.payAbout && U.payAbout() || 'Игра работает без интернета. Партии и прогресс лежат на этом устройстве, разработчику ничего не отправляется.'}</p>${l('sf', 'Шахматный движок', `Stockfish.js 19, лицензия GPL 3, без изменений. Исходный код: ${src('github.com/nmrugg/stockfish.js')}`)}${l('chess', 'Правила шахмат', `chess.js 1.4.0, Jeff Hlywa, лицензия BSD. ${src('github.com/jhlywa/chess.js')}`)}${l('pc', 'Фигуры', `«Классика»: Colin M.L. Burnett, «Книжные»: Armando Hernandez Marroquin, обе GPL 2 или новее. «Стальные»: Maurizio Monge, MIT. Исходные файлы: ${src('github.com/lichess-org/lila')}. Остальные нарисованы для этой игры.`)}${l('snd', 'Звуки', 'Записи под лицензией CC0.')}${l('golos', 'Шрифт Golos Text', 'SIL Open Font License.')}${l('unb', 'Шрифт Unbounded', 'SIL Open Font License.')}`, 'abt'); };
  U.lic = k => fetch(LIC[k]).then(r => { if (!r.ok) throw 0; return r.text(); }).catch(() => 'Текст не открылся.').then(t => U.sheet(`<h2>Лицензия</h2><pre class="lictx">${U.esc(t)}</pre><div class="acts big">${U.btn('about', 'Назад')}</div>`, 'abt'));
  let host; /* тему, которую задала сама страница, не теряем */
  U.theme = () => { root.dataset.board = S().theme; if (host === undefined) host = root.dataset.theme || ''; const app = globalThis.DvorApp, v = S().look === 'auto' ? app ? app.dark() ? 'dark' : 'light' : host : S().look; if (v) root.dataset.theme = v; else delete root.dataset.theme; if (app) app.bars(v === 'dark'); };
  const mini = () => `<button type="button" class="lookgo" data-act="look2"><span class="mini">${sqs(['wn', 'bq', 'wp', 'bb', 'wk', 'br'], 3)}</span><span><b>Доска и фигуры</b><small>Цвета и вид, ${THEMES.length} ${plural(THEMES.length, 'доска', 'доски', 'досок')} и ${PSETS.length} ${plural(PSETS.length, 'набор', 'набора', 'наборов')}</small></span>${icon('next')}</button>`;
  /* Вид доски и фигур: образец сверху меняется сразу, доска в партии тоже */
  const looks = () => { const e = $('.sheet'), y = e && e.classList.contains('lk') ? e.scrollTop : 0; U.sheet(`<h2>Доска и фигуры</h2><div class="look" aria-hidden="true">${sqs(['br', 'bn', 'bb', 'bq', 'bk', '', 'bn', 'br', 'bp', 'bp', '', 'wp', 'bp', 'bp', 'wb', 'bp', 'wp', 'wp', 'wp', 'bp', '', 'wp', 'wp', 'wp', 'wr', 'wn', '', 'wq', 'wk', 'bp', 'wn', 'wr'], 8)}</div>
<div class="set"><b>Цвет доски</b><div class="themes" role="radiogroup" aria-label="Цвет доски">${THEMES.map(([v, n]) => `<button type="button" role="radio" aria-checked="${v === S().theme}" data-act="theme:${v}" data-board="${v}"><span class="sw">${'<i></i><i></i><i></i><i></i>'}</span>${n}</button>`).join('')}</div></div>
<div class="set"><b>Фигуры</b><div class="themes" role="radiogroup" aria-label="Фигуры">${PSETS.map(([v, n]) => `<button type="button" role="radio" aria-checked="${v === S().pset}" data-act="pset:${v}"><span class="psw">${D.piece('n', 'w', v)}${D.piece('q', 'b', v)}</span>${n}</button>`).join('')}</div></div><div class="acts big">${U.btn('close', 'Готово', 'main')}</div>`, 'lk'); const n = $('.sheet'); if (y) n.scrollTop = y; };
  const settings = () => U.sheet(`<h2>Настройки</h2>${mini()}${seg('vol', [[0, 'Выкл'], [1, 'Тише'], [2, 'Обычно']], S().vol, 'Звук')}${S().vol ? `<div class="set"><b>Чем стучим</b><div class="snds" role="radiogroup" aria-label="Набор звуков">${SNDS.map(([v, n, t]) => `<div><button type="button" role="radio" aria-checked="${v === S().snd}" data-act="snd:${v}"><b>${n}</b><small>${t}</small></button>${U.btn('hear:' + v, 'Послушать', '', 'play')}</div>`).join('')}</div></div>` : ''}${seg('look', [['auto', 'Как в системе'], ['light', 'Светлое'], ['dark', 'Тёмное']], S().look, 'Оформление')}${U.tog('dots', S().dots, 'Показывать, куда можно ходить')}${U.tog('confirm', S().confirm, 'Подтверждать ход', 'Для телефона, если палец промахивается')}${U.tog('queen', S().queen, 'Сразу превращать пешку в ферзя')}${U.settingsExtra ? U.settingsExtra() : ''}${U.payRow ? U.payRow() : ''}<button type="button" class="lookgo about" data-act="about"><span><b>О приложении</b><small>Кто что сделал и лицензии</small></span>${icon('next')}</button>`);
  Object.assign(U.A, {
    mute: () => { const v = S().vol; S().vol = v ? 0 : S().was || 2; if (v) S().was = v; D.save(); $$('[data-act=mute]').forEach(b => { b.outerHTML = U.mute(); }); D.play('move'); },
    confirm: () => { S().confirm = !S().confirm; D.save(); settings(); }, settings, about: U.about, lic: U.lic, close: U.close, home: () => U.go('home'),
    vol: v => { S().vol = +v; D.save(); $$('[data-act=mute]').forEach(b => { b.outerHTML = U.mute(); }); settings(); D.play('move'); }, look: v => { S().look = v; D.save(); U.theme(); settings(); }, theme: v => { S().theme = v; D.save(); U.theme(); looks(); }, pset: v => { S().pset = v; D.save(); if (U.board) U.board.redress(); looks(); }, look2: looks,
    snd: v => { S().snd = v; D.save(); settings(); D.play('move'); }, hear: v => { ['move', 'take', 'check'].forEach((k, i) => setTimeout(() => D.play(k, v), i * 620)); },
    dots: () => { S().dots = !S().dots; D.save(); if (U.board) U.board.paint(); settings(); }, queen: () => { S().queen = !S().queen; D.save(); settings(); }
  });

  /* ---------- Нажатия ---------- */
  app.addEventListener('pointerdown', () => { D.warm(); }, { once: true, capture: true });
  app.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b || b.disabled || !app.contains(b)) return; const [a, ...x] = b.dataset.act.split(':'), f = U.A[a]; if (f) f(...x, e, b); });
  document.addEventListener('keydown', e => {
    const s = $('#sheet'), open = s && s.innerHTML; if (e.key === 'Escape' && open) { U.close(); return; } if (open || e.ctrlKey || e.metaKey || e.altKey || /TEXTAREA|INPUT/.test((e.target || {}).tagName || '')) return;
    const k = { ArrowLeft: 'prev', ArrowRight: 'nextp', ArrowUp: 'first', ArrowDown: 'last', f: 'flip', а: 'flip' }[e.key]; if (k && U.board && U.A[k]) { e.preventDefault(); U.A[k](); }
  });
  let tipT; U.A.evtip = () => { const t = $('#evtip'); clearTimeout(tipT); t.classList.toggle('on'); tipT = setTimeout(() => t.classList.remove('on'), 4000); };
  U.A.flip = () => { if (U.board) { U.board.flip(); U.onFlip && U.onFlip(); } };
  U.start = data => { D.load(data && data.S); U.theme(); U.go(U.isNew() ? 'hello' : 'home'); U.nav(); U.engine().catch(() => {}); };
})(globalThis.D);
