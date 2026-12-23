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
  U.say = (text, mood = '', extra = '', badge = '') => `<div class="coach c-${S().coach}"><button type="button" class="mug" data-act="swap" aria-label="Сменить коуча" title="Сменить коуча">${face(S().coach, mood)}</button><div class="say" aria-live="polite">${badge ? `<p class="lab">${D.badge(badge)}<b class="k-${badge}">${D.CLS[badge][0]}</b></p>` : ''}${[].concat(text).filter(Boolean).map(t => `<p>${esc(t)}</p>`).join('')}${extra}</div></div>`;
  U.line = (k, sub) => D.line(S().coach, k, sub);

  /* Игровой стол: доска слева, всё остальное справа (на телефоне под доской) */
  U.table = ({ title, sub = '', top = '', bottom = '', bar = false, acts = '' }) => `<main class="game"><header class="bar">${U.round('home', 'Во двор', 'back')}<div class="ttl"><b>${title}</b><small id="sub">${sub}</small></div>${acts}${U.mute()}${U.round('settings', 'Настройки', 'gear')}</header>
<div class="table"><div class="left">${top ? `<div class="strip" id="stop">${top}</div>` : ''}<div class="brow${bar ? ' hasbar' : ''}">${bar ? '<div class="ebar" id="ebar" role="img" aria-label="Оценка позиции"><i></i><b></b></div>' : ''}<div id="board"></div><div id="over"></div></div>${bottom ? `<div class="strip" id="sbot">${bottom}</div>` : ''}</div><div class="right" id="right"></div></div></main><div id="sheet"></div>`;
  U.mkBoard = o => { U.board = new D.Board($('#board'), { dots: () => S().dots, queen: () => S().queen, ...o }); U.fit(); return U.board; };
  /* Шкала: w от 0 до 100, доля белых */
  U.ebar = (w, l, turn) => {
    const e = $('#ebar'); if (!e) return; const flip = U.board && U.board.flipped; e.classList.toggle('fl', !!flip); e.style.setProperty('--w', (w <= 0 ? 0 : w >= 100 ? 100 : Math.max(3, Math.min(97, w))).toFixed(1) + '%');
    let t = ''; if (l) { const s = turn === 'w' ? 1 : -1; t = l.mate != null ? 'М' + Math.abs(l.mate) : (v => v.toFixed(v < 9.95 ? 1 : 0))(Math.abs(l.cp / 100)); e.setAttribute('aria-label', l.mate != null ? `Мат за ${U.moves(Math.abs(l.mate))} у ${l.mate * s > 0 ? 'белых' : 'чёрных'}` : `Оценка ${(l.cp * s / 100).toFixed(1)} в пользу белых`); }
    e.classList.toggle('bl', w < 50); $('b', e).textContent = t;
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
    sans.forEach((s, i) => { if (i % 2 === 0) h += `<span class="no">${i / 2 + 1}.</span>`; const k = cls && cls[i]; h += `<button type="button" class="mv${i === cur - 1 ? ' on' : ''}" data-act="ply:${i + 1}">${D.sanRu(s)}${k && !['good', 'book', 'best'].includes(k) ? D.badge(k) : ''}</button>`; });
    return h;
  };
  U.scrollList = () => { const l = $('#moves'), on = l && $('.mv.on', l); if (!on) return; if (l.scrollWidth > l.clientWidth + 2) l.scrollLeft = on.offsetLeft - l.clientWidth / 2; else l.scrollTop = on.offsetTop - l.clientHeight / 2; };

  /* ---------- Размер доски: берём раскладку, в которой она крупнее ---------- */
  U.fit = () => {
    const t = $('.table'); if (!t) return; const W = root.clientWidth || innerWidth, H = globalThis.innerHeight || root.clientHeight, eb = $('.hasbar') ? 26 : 0;
    const low = H < 520 && W > H * 1.3; root.classList.toggle('low', low); // телефон на боку: полоски игроков прячем, доска важнее
    const strips = low ? 0 : $$('.strip').length * 52, side = Math.min(W - 32 - 24 - eb - Math.max(290, Math.min(400, W * .3)), H - 60 - strips - 14), stack = Math.min(W - (W < 520 ? 0 : 32) - eb, H - 56 - strips - (t.dataset.need | 0 || 150));
    const wide = side >= (low ? 230 : 300) && side >= stack * .92, b = Math.max(256, Math.min(840, wide ? side : Math.max(stack, Math.min(W - eb, 300))));
    root.classList.toggle('wide', wide); const q = Math.floor(b / 8) * 8; root.style.setProperty('--b', q + 'px'); root.style.setProperty('--h', q + strips + 'px');
  };
  addEventListener('resize', () => U.fit());

  /* ---------- Окна ---------- */
  let back = null;
  U.sheet = (html, cls = '') => { back = document.activeElement; $('#sheet').innerHTML = `<div class="veil" data-act="close"></div><div class="sheet ${cls}" role="dialog" aria-modal="true">${U.round('close', 'Закрыть', 'close')}${html}</div>`; const f = $('.sheet textarea, .sheet .main'); f && f.focus({ preventScroll: true }); };
  U.close = () => { const s = $('#sheet'); if (s) s.innerHTML = ''; if (back && back.isConnected) back.focus({ preventScroll: true }); back = null; };
  U.go = (name, arg) => { U.token++; U.view = name; if (U.board) U.board.cancel(); U.board = null; root.classList.remove('wide'); U.screens[name](arg); app.dataset.view = name; globalThis.scrollTo && scrollTo(0, 0); };

  /* ---------- Настройки ---------- */
  const THEMES = [['wood', 'Дерево'], ['yard', 'Двор'], ['dusk', 'Вечер'], ['brick', 'Кирпич']];
  const seg = (act, list, cur, label) => `<div class="set"><b>${label}</b><div class="seg" role="radiogroup" aria-label="${label}">${list.map(([v, n]) => `<button type="button" role="radio" aria-checked="${v === cur}" data-act="${act}:${v}">${n}</button>`).join('')}</div></div>`;
  U.tog = (act, on, label, note = '') => `<button type="button" class="tog" role="switch" aria-checked="${!!on}" data-act="${act}"><span><b>${label}</b>${note ? `<small>${note}</small>` : ''}</span><i></i></button>`;
  U.seg = seg;
  let host; /* тему, которую задала сама страница, не теряем */
  U.theme = () => { root.dataset.board = S().theme; if (host === undefined) host = root.dataset.theme || ''; const v = S().look === 'auto' ? host : S().look; if (v) root.dataset.theme = v; else delete root.dataset.theme; };
  const settings = () => U.sheet(`<h2>Настройки</h2>${seg('vol', [[0, 'Выкл'], [1, 'Тише'], [2, 'Обычно']], S().vol, 'Звук')}${`<div class="set"><b>Доска</b><div class="themes" role="radiogroup" aria-label="Доска">${THEMES.map(([v, n]) => `<button type="button" role="radio" aria-checked="${v === S().theme}" data-act="theme:${v}" data-board="${v}"><span class="sw">${'<i></i><i></i><i></i><i></i>'}</span>${n}</button>`).join('')}</div></div>`}${seg('look', [['auto', 'Как в системе'], ['light', 'Светлое'], ['dark', 'Тёмное']], S().look, 'Оформление')}${U.tog('dots', S().dots, 'Показывать, куда можно ходить')}${U.tog('confirm', S().confirm, 'Подтверждать ход', 'Для телефона, если палец промахивается')}${U.tog('queen', S().queen, 'Сразу превращать пешку в ферзя')}${U.settingsExtra ? U.settingsExtra() : ''}`);
  Object.assign(U.A, {
    mute: () => { const v = S().vol; S().vol = v ? 0 : S().was || 2; if (v) S().was = v; D.save(); $$('[data-act=mute]').forEach(b => { b.outerHTML = U.mute(); }); D.play('move'); },
    confirm: () => { S().confirm = !S().confirm; D.save(); settings(); }, settings, close: U.close, home: () => U.go('home'),
    vol: v => { S().vol = +v; D.save(); $$('[data-act=mute]').forEach(b => { b.outerHTML = U.mute(); }); settings(); D.play('move'); }, look: v => { S().look = v; D.save(); U.theme(); settings(); }, theme: v => { S().theme = v; D.save(); U.theme(); settings(); },
    dots: () => { S().dots = !S().dots; D.save(); if (U.board) U.board.paint(); settings(); }, queen: () => { S().queen = !S().queen; D.save(); settings(); }
  });

  /* ---------- Нажатия ---------- */
  app.addEventListener('pointerdown', () => { D.warm(); }, { once: true, capture: true });
  app.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b || b.disabled || !app.contains(b)) return; const [a, ...x] = b.dataset.act.split(':'), f = U.A[a]; if (f) f(...x, e, b); });
  document.addEventListener('keydown', e => {
    const s = $('#sheet'), open = s && s.innerHTML; if (e.key === 'Escape' && open) { U.close(); return; } if (open || e.ctrlKey || e.metaKey || e.altKey || /TEXTAREA|INPUT/.test((e.target || {}).tagName || '')) return;
    const k = { ArrowLeft: 'prev', ArrowRight: 'nextp', ArrowUp: 'first', ArrowDown: 'last', f: 'flip', а: 'flip' }[e.key]; if (k && U.board && U.A[k]) { e.preventDefault(); U.A[k](); }
  });
  U.A.flip = () => { if (U.board) { U.board.flip(); U.onFlip && U.onFlip(); } };
  U.start = data => { D.load(data && data.S); U.theme(); U.go('home'); U.engine().catch(() => {}); };
})(globalThis.D);
