/* Живые коучи. Лицо собрано из частей, у каждой свои движения; эмоция задаётся позой, а между позами всё едет на пружинах.
   Захар Петрович двигает бровями, кепкой, усами и рукой, кот Барон ушами, хвостом, зрачками и лапой. */
(function (D) {
  'use strict';
  const n1 = v => Math.round(v * 100) / 100, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  /* Поза: brow вверх/вниз, tilt наклон бровей, lid веки (1 обычно, 0 закрыто, 1.4 распахнуто), joy глаза-дужки, px py взгляд, pup размер зрачка, mo рот открыт, sm улыбка, rot hx hy голова, top кепка или уши, tail хвост, puff хвост трубой, hand рука или лапа */
  const ZERO = { brow: 0, tilt: 0, lid: 1, joy: 0, px: 0, py: 0, pup: 0, mo: 0, sm: 0, rot: 0, hx: 0, hy: 0, top: 0, tail: 0, puff: 0, hand: 0 };
  const POSE = {
    zahar: {
      calm: { sm: .25 }, happy: { joy: 1, brow: -2.5, sm: 1, mo: .12, top: -1 }, proud: { brow: -4, joy: .85, sm: 1, mo: .28, hy: -2.5, rot: -4, top: -2 }, laugh: { joy: 1, brow: -4, sm: 1, mo: .62, hy: -1, rot: 5, top: -4 },
      shocked: { brow: -9, lid: 1.45, pup: -.35, mo: 1, hy: -4, top: -9, sm: -.2 }, worry: { brow: -3, tilt: -9, lid: 1.02, mo: .14, sm: -.5, hy: 1 }, warn: { brow: 2.6, tilt: 10, lid: .82, px: -1.6, py: .6, mo: .1, sm: -.3, rot: -5, hx: -2, hand: 1 },
      think: { brow: -2, tilt: -4, lid: .9, px: 1.8, py: -2, rot: 6, sm: 0 }, oops: { brow: -6, tilt: -8, lid: 1.2, px: 1.4, mo: .5, sm: -.3, top: -4, rot: 6 }, sad: { brow: -1, tilt: -12, lid: .72, py: 1.6, sm: -.8, hy: 3, rot: 3 }, doze: { lid: .5, hy: 2.5, rot: 3, brow: 1 }
    },
    baron: {
      calm: { lid: .72, sm: .1, tail: 0 }, happy: { joy: 1, sm: 1, top: .3, tail: .6 }, proud: { lid: .6, sm: .9, hy: -3, rot: -5, top: .5, tail: 1, pup: .1 }, laugh: { joy: 1, sm: 1, mo: .6, rot: -4, top: -.3, tail: .9 },
      shocked: { lid: 1.25, pup: 1, mo: 1, hy: -4, top: 1, tail: 1.1, puff: 1 }, worry: { lid: 1, pup: .5, sm: -.4, top: -.8, tail: -.4, mo: .1 }, warn: { lid: .55, pup: -.2, sm: -.2, top: -1, rot: 5, hx: -1, tail: .4, hand: 1 },
      think: { lid: .5, px: 2.5, py: -2, rot: -5, top: .2, tail: .3 }, oops: { lid: 1.1, pup: .7, px: 3, mo: .25, top: -.9, tail: -.3, rot: 6 }, sad: { lid: .45, py: 2, sm: -.6, top: -1.2, tail: -.8, hy: 4 }, doze: { lid: .16, hy: 4, rot: 4, top: -.3, tail: -.5 }
    }
  };
  const NEXT = { shocked: 'worry', oops: 'worry', laugh: 'happy', proud: 'happy' }; // сильная эмоция живёт пару секунд, потом мягче

  /* ---------- Части: имя -> атрибуты для позы ---------- */
  const PARTS = {
    zahar(p) {
      const eye = x => ({ w: { rx: n1(3 + 4.4 * cl((p.lid - .95) / .4, 0, 1)), ry: n1(7.4 * cl(p.lid / 1.4, 0, 1)), opacity: n1(cl((p.lid - 1.03) / .2, 0, 1) * (1 - p.joy)) }, d: { cx: n1(x + p.px), cy: n1(62 + p.py), rx: n1(3.6 * (1 + p.pup * .6) * (1 - p.joy * .4)), ry: n1(Math.max(.7, 3.6 * (1 + p.pup * .6) * cl(p.lid, 0, 1))), opacity: n1(1 - cl(p.joy * 1.6 - .3, 0, 1)) }, j: { d: `M${x - 5} 64q5 ${n1(-8.5 * p.joy)} 10 0`, opacity: n1(cl(p.joy * 1.6 - .5, 0, 1)) } });
      const L = eye(48), R = eye(72), w = 8 - 2.5 * p.mo + 1.2 * cl(p.sm, 0, 1), y = 84, a = 5.5 * p.sm * (1 - p.mo * .6), b = a + 15 * p.mo;
      return { head: { transform: `translate(${n1(p.hx)} ${n1(p.hy)}) rotate(${n1(p.rot)} 60 94)` }, body: { transform: `translate(0 ${n1(p.hy * .25)})` }, hat: { transform: `translate(0 ${n1(p.top)}) rotate(${n1(p.top * -.5)} 60 40)` },
        bl: { transform: `translate(0 ${n1(p.brow)}) rotate(${n1(p.tilt)} 47 52)` }, br: { transform: `translate(0 ${n1(p.brow)}) rotate(${n1(-p.tilt)} 73 52)` }, lw: L.w, ld: L.d, lj: L.j, rw: R.w, rd: R.d, rj: R.j,
        mouth: { d: `M${n1(60 - w)} ${y}Q60 ${n1(y + a * 2)} ${n1(60 + w)} ${y}Q60 ${n1(y + b * 2 * .62)} ${n1(60 - w)} ${y}z`, opacity: n1(cl(Math.abs(p.sm) * 1.4 - .3 + p.mo * 4, 0, 1)) }, must: { transform: `translate(0 ${n1(-p.mo * 2.2 - cl(p.sm, 0, 1) * 1.2)}) rotate(${n1(p.rot * .15)} 60 78)` }, hand: { transform: `translate(${n1(4 - 5 * p.hand)} ${n1(62 - 62 * p.hand)}) rotate(${n1(16 - 20 * p.hand)} 98 110)` } };
    },
    baron(p) {
      const lid = cl(1 - p.lid / 1.12, 0, 1), eye = x => ({ y: { ry: n1(10 + 1.6 * cl(p.lid - 1, 0, 1) * 4), rx: n1(10 + cl(p.lid - 1, 0, 1) * 4), opacity: n1(1 - cl(p.joy * 1.8 - .5, 0, 1)) }, d: { cx: n1(x + p.px), cy: n1(58 + p.py), rx: n1(cl(2.8 + 4 * p.pup, 1.6, 7)), ry: n1(6.6 + .8 * p.pup), opacity: n1(1 - cl(p.joy * 1.8 - .5, 0, 1)) }, l: { height: n1(24 * lid), opacity: n1(1 - cl(p.joy * 2 - .5, 0, 1)) }, j: { d: `M${x - 9} 60q9 ${n1(-10 * p.joy)} 18 0`, opacity: n1(cl(p.joy * 1.8 - .6, 0, 1)) } });
      const L = eye(45), R = eye(75), s = p.sm, t = p.tail, m = p.mo;
      return { head: { transform: `translate(${n1(p.hx)} ${n1(p.hy)}) rotate(${n1(p.rot)} 60 96)` }, tail: { d: `M92 122C${n1(116 + 4 * t)} ${n1(116 - 4 * t)} ${n1(117 - 3 * t)} ${n1(94 - 12 * t)} ${n1(107 + 5 * t)} ${n1(84 - 20 * t)}`, 'stroke-width': n1(8 + 7 * p.puff) },
        el: { transform: `rotate(${n1(p.top < 0 ? p.top * 26 : -p.top * 7)} 34 44)` }, er: { transform: `rotate(${n1(p.top < 0 ? -p.top * 26 : p.top * 7)} 86 44)` }, ly: L.y, ld: L.d, ll: L.l, lj: L.j, ry: R.y, rd: R.d, rl: R.l, rj: R.j,
        mouth: { d: `M${n1(50 - 2 * s)} ${n1(79.5 - 2.5 * s)}q${n1(5 + s)} ${n1(4.5 + 4 * s)} ${n1(10 + 2 * s)} ${n1(-2.500 + 1.2 * s)}q${n1(5 + s)} ${n1(6.500 + 2.6 * s)} ${n1(10 + 2 * s)} ${n1(2.500 - 1.2 * s)}` }, open: { ry: n1(7 * m), rx: n1(3.4 + 2.2 * m), cy: n1(80.500 + 5 * m), opacity: n1(cl(m * 5, 0, 1)) }, wh: { transform: `rotate(0) translate(0 ${n1(-p.top * 1.6)})` }, paw: { transform: `translate(0 ${n1(44 - 44 * p.hand)})` } };
    }
  };
  let uid = 0;
  const DRAW = {
    zahar: a => `<g ${a('body')}><path d="M14 124c2-26 18-34 46-34s44 8 46 34z" fill="#F4EDE2"/><path d="M36 93l-14 31h24l14-24 14 24h24L84 93l-24 9z" fill="#2F4858"/><path d="M50 92l10 11 10-11z" fill="#EDB58F"/></g><g ${a('head')}><rect x="49" y="78" width="22" height="18" rx="8" fill="#EDB58F"/><ellipse cx="33" cy="61" rx="7" ry="9" fill="#EDB58F"/><ellipse cx="87" cy="61" rx="7" ry="9" fill="#EDB58F"/>
<path d="M34 50c0-14 10-20 26-20s26 6 26 20v14c0 18-11 31-26 31S34 82 34 64z" fill="#F6C6A2"/><path d="M33 60c-4-3-4-10-1-15l6 2v11zM87 60c4-3 4-10 1-15l-6 2v11z" fill="#E9E6E1"/><path d="M36 48c2-14 10-19 24-19s22 5 24 19c-14-5-34-5-48 0z" fill="#E9E6E1"/>
<g fill="#fff" stroke="#1d1b2a" stroke-width="2.2"><ellipse cx="48" cy="62" ${a('lw')}/><ellipse cx="72" cy="62" ${a('rw')}/></g><g fill="#1d1b2a"><ellipse ${a('ld')}/><ellipse ${a('rd')}/></g><g fill="none" stroke="#1d1b2a" stroke-width="3.6" stroke-linecap="round"><path ${a('lj')}/><path ${a('rj')}/></g>
<path ${a('mouth')} fill="#7A2F28" stroke="#8d4033" stroke-width="2.4" stroke-linejoin="round"/><path d="M57 63c-3 7-4 11 3 11s6-4 3-11z" fill="#E59F78"/><path ${a('must')} d="M60 74c-5-4-19-3-24 8 8 4 18 3 24-2 6 5 16 6 24 2-5-11-19-12-24-8z" fill="#F4F1EC"/>
<g fill="none" stroke="#F1EEE9" stroke-width="5" stroke-linecap="round"><path ${a('bl')} d="M41 53q6-4 12 0"/><path ${a('br')} d="M67 53q6-4 12 0"/></g>
<g ${a('hat')}><path d="M24 46c-3-20 14-31 37-31 22 0 38 10 35 28-12-6-22-7-36-6-14 0-24 3-36 9z" fill="#5C4B3C"/><path d="M22 47c16-10 44-13 64-7 6 2 9 5 8 7-22-5-48-4-68 4-3 1-6-2-4-4z" fill="#46382C" stroke="#46382C" stroke-width="3" stroke-linejoin="round"/><circle cx="61" cy="16" r="3.400" fill="#46382C"/></g></g>
<g ${a('hand')}><path d="M82 128c2-13 6-20 13-25l17 5c0 8-2 14-5 20z" fill="#F4EDE2"/><path d="M93 104c-3-4-3-10-1-14l-1-17c0-5 7-5.500 7.500-.5l1 12c4-2 13-1 15 3 2 5 1 12-3 16-5 5-14 5-18.500.5z" fill="#F6C6A2"/><path d="M101 86v7M106 86v7M110.500 88v6" stroke="#DB9A74" stroke-width="1.600" stroke-linecap="round"/><path d="M93 95c4 3 9 3 12 1" fill="none" stroke="#DB9A74" stroke-width="4.600" stroke-linecap="round"/><path d="M93 95c4 3 9 3 12 1" fill="none" stroke="#FBD3B2" stroke-width="3" stroke-linecap="round"/></g>`,
    baron: (a, id) => `<defs><clipPath id="bl${id}"><circle cx="45" cy="58" r="12.500"/></clipPath><clipPath id="br${id}"><circle cx="75" cy="58" r="12.500"/></clipPath></defs><path ${a('tail')} fill="none" stroke="#4a4463" stroke-linecap="round"/><path d="M16 124c0-26 16-40 44-40s44 14 44 40z" fill="#3B3650"/><path d="M48 96c4 12 20 12 24 0l5 28H43z" fill="#EFE9F2"/>
<g ${a('head')}><g ${a('el')}><path d="M24 58C17 40 20 22 25 12c10 4 20 13 26 25z" fill="#3B3650"/><path d="M29 24c6 3 10 7 13 11l-12 9c-2-7-2-14-1-20z" fill="#E08FA0"/></g><g ${a('er')}><path d="M96 58c6-18 4-33-2-46l-8 9-2-7c-6 3-11 9-15 23z" fill="#3B3650"/><path d="M92 26c-5 2-9 6-12 9l11 9c2-6 2-12 1-18z" fill="#E08FA0"/></g>
<path d="M20 60c0-19 17-31 40-31s40 12 40 31c0 21-17 34-40 34S20 81 20 60z" fill="#3B3650"/><path d="M42 80c-3-9 7-14 18-14s21 5 18 14c-3 9-11 13-18 13s-15-4-18-13z" fill="#EFE9F2"/><g fill="#565070"><path d="M57 30h6l-1 13h-4zM46 32l6-1 1 9h-4zM74 32l-6-1-1 9h4z"/></g>
<g fill="#FFC93C"><ellipse cx="45" cy="58" ${a('ly')}/><ellipse cx="75" cy="58" ${a('ry')}/></g><g fill="#1d1b2a"><ellipse ${a('ld')}/><ellipse ${a('rd')}/></g><g fill="#4c4664"><rect clip-path="url(#bl${id})" x="31" y="45" width="28" ${a('ll')}/><rect clip-path="url(#br${id})" x="61" y="45" width="28" ${a('rl')}/></g><g fill="none" stroke="#FFC93C" stroke-width="4.400" stroke-linecap="round"><path ${a('lj')}/><path ${a('rj')}/></g>
<ellipse cx="60" ${a('open')} fill="#7A2F3E"/><path d="M54 68h12c1 4-3 7-6 7s-7-3-6-7z" fill="#E08FA0"/><path ${a('mouth')} fill="none" stroke="#1d1b2a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><g ${a('wh')} stroke="#CFC7DA" stroke-width="2" stroke-linecap="round"><path d="M35 77L12 72M35 82l-22 4M85 77l23-5M85 82l22 4"/></g></g>
<path d="M60 103l-17-8c-3 6-3 12 0 17zM60 103l17-8c3 6 3 12 0 17z" fill="#E4572E"/><circle cx="60" cy="103" r="5" fill="#B93F1C"/><g ${a('paw')}><path d="M12 126c-2-18 0-28 8-31 9-3 16 4 16 13l-2 18z" fill="#4a4463"/><path d="M17 104c1-4 5-5 7-2M25 103c2-3 6-2 6 2" fill="none" stroke="#2c2840" stroke-width="2" stroke-linecap="round"/><ellipse cx="24" cy="112" rx="5" ry="4" fill="#E08FA0"/></g>`
  };
  const BG = { zahar: '#0B7A75', baron: '#D9C9E3' }, full = (id, m) => ({ ...ZERO, ...(POSE[id][m || 'calm'] || POSE[id].calm) });
  const attrs = o => Object.entries(o).map(([k, v]) => `${k}="${v}"`).join(' ');
  /* Рисунок лица в позе. live: такое лицо оживает */
  const draw = (id, pose, live) => { const P = PARTS[id](pose), k = ++uid; return `<svg class="face${live ? ' act' : ''}" viewBox="0 0 120 120" aria-hidden="true"${live ? ` data-act-id="${id}"` : ''}><rect width="120" height="120" fill="${BG[id]}"/>${DRAW[id](n => `data-p="${n}" ${attrs(P[n])}`, k)}</svg>`; };

  /* ---------- Движение ---------- */
  const calmly = () => !!(globalThis.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches) || D.fast, now = () => (globalThis.performance || Date).now();
  const A = {}, actor = id => A[id] = A[id] || { id, x: full(id), v: {}, mood: 'calm', to: full(id), fast: 1, talk: 0, blink: 0, nextBlink: 0, nextIdle: 0, relax: 0, since: 0, idle: null, idleEnd: 0, els: [] };
  let run = 0, timer = 0, prev = 0;
  const bind = a => { a.els = [...document.querySelectorAll(`svg.act[data-act-id=${a.id}]`)].map(s => { const m = {}; s.querySelectorAll('[data-p]').forEach(e => { m[e.dataset.p] = e; }); return m; }); a.last = {}; };
  function put(a, p) { const P = PARTS[a.id](p); for (const n in P) for (const k in P[n]) { const v = P[n][k], key = n + k; if (a.last[key] === v) continue; a.last[key] = v; for (const m of a.els) if (m[n]) m[n].setAttribute(k, v); } }
  const LIVELY = { zahar: [{ px: 2 }, { px: -2 }, { brow: -3 }, { rot: 3 }, { sm: .7 }], baron: [{ top: -.7 }, { tail: .9 }, { tail: -.4 }, { px: 3 }, { px: -3 }, { rot: -3 }] };
  function step(a, t, dt) {
    if (a.relax && t > a.relax) { a.relax = 0; mood(a, NEXT[a.mood] || 'calm', 0); }
    if (t > a.nextIdle && !a.talk) { if (a.nextIdle) { const l = LIVELY[a.id]; a.idle = l[Math.random() * l.length | 0]; a.idleEnd = t + 700 + Math.random() * 900; } a.nextIdle = t + 7000 + Math.random() * 8000; if (t - a.since > 45000 && a.mood === 'calm') mood(a, 'doze', 0); }
    if (a.idle && t > a.idleEnd) a.idle = null;
    if (t > a.nextBlink) { if (a.nextBlink) a.blink = t; a.nextBlink = t + (a.id === 'baron' ? 4200 : 2800) + Math.random() * 3600; }
    let busy = !!a.talk || !!a.idle; const k = a.fast ? 210 : 70, c = a.fast ? 19 : 15;
    for (const n in ZERO) {
      let g = a.to[n]; if (a.idle && a.idle[n] !== undefined) g += a.idle[n];
      const f = (g - a.x[n]) * k - (a.v[n] || 0) * c; a.v[n] = (a.v[n] || 0) + f * dt; a.x[n] += a.v[n] * dt; if (Math.abs(g - a.x[n]) > .004 || Math.abs(a.v[n]) > .02) busy = true; else { a.x[n] = g; a.v[n] = 0; }
    }
    const p = { ...a.x };
    if (a.talk) { if (t > a.talk) a.talk = 0; else { const s = (t - a.said) / 1000, e = Math.min(1, (a.talk - t) / 250); p.mo = Math.max(p.mo * .4, (.18 + .34 * Math.abs(Math.sin(s * 9.3)) * (.6 + .4 * Math.sin(s * 3.1 + 1))) * e); p.hy += Math.sin(s * 5.2) * .5 * e; p.rot += Math.sin(s * 2.3) * .9 * e; } }
    if (a.blink) { const b = (t - a.blink) / (a.id === 'baron' ? 260 : 150); if (b >= 1) a.blink = 0; else { p.lid *= Math.abs(1 - 2 * Math.min(1, b)) ** .8; busy = true; } }
    if (a.id === 'baron' && (a.mood === 'warn' || a.mood === 'think') && t - a.since < 6000) { p.tail += Math.sin((t - a.since) / 260) * .28; busy = true; }
    put(a, p); return busy;
  }
  function loop(t) {
    run = 0; t = now(); const dt = Math.min(.034, (t - prev) / 1000 || .016); prev = t; let busy = false, wake = 1e9;
    for (const id in A) { const a = A[id]; if (!a.els.length || !document.contains(Object.values(a.els[0])[0])) { a.els = []; continue; } if (dt > .02) step(a, t, dt / 2); if (step(a, t, dt > .02 ? dt / 2 : dt)) busy = true; wake = Math.min(wake, a.nextBlink - t, a.nextIdle - t, a.relax ? a.relax - t : 1e9); }
    if (busy) go(); else if (wake < 1e9) timer = setTimeout(go, Math.max(30, wake + 5)); // ничего не движется: спим до следующего моргания
  }
  function go() { clearTimeout(timer); if (!run) { if (now() - prev > 100) prev = now() - 16; run = requestAnimationFrame(loop); } }
  function mood(a, m, strong) { if (a.mood !== m) a.since = now(); a.mood = POSE[a.id][m] ? m : 'calm'; a.to = full(a.id, a.mood); a.fast = strong; }
  /* Коуч id говорит text в настроении m. Лицо начинает с того, каким было, и доезжает до новой эмоции. */
  D.cast = (id, m, text = '') => {
    const a = actor(id); bind(a); a.idle = null; a.since = now(); mood(a, m || 'calm', 1);
    if (calmly()) { a.x = { ...a.to }; a.v = {}; put(a, a.x); return; }
    const t = now(); a.relax = m && m !== 'calm' && m !== 'think' ? t + (NEXT[m] ? 2300 : 6500) : 0; if (text) { a.said = t; a.talk = t + Math.min(3600, 350 + text.length * 34); } a.nextBlink = t + 1200 + Math.random() * 1500; a.nextIdle = t + 7000; go();
  };
  D.liveFace = id => draw(id, actor(id).x, true);
  D.coachFace = (id, m) => draw(id, full(id, m));
  D.actors = A; D.POSES = POSE;
})(globalThis.D);
