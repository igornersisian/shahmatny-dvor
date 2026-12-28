/* Что именно не так с неточным ходом. Факты читаются с доски и из ответа движка, слова отдельно у каждого коуча.
   faults(fen, ход, ответ соперника) -> список причин по важности. Если своей вины у хода нет, коуч говорит, что упущено: чем лучше сильнейший ход. */
(function (D) {
  'use strict';
  const { V, mv, other, pieces, canFlip, flip, loot, hits, P, say, cap, fix, plural, gen: g } = D, F = 'abcdefgh', CORE = ['d4', 'e4', 'd5', 'e5'];
  const START = { w: { n: ['b1', 'g1'], b: ['c1', 'f1'], q: ['d1'] }, b: { n: ['b8', 'g8'], b: ['c8', 'f8'], q: ['d8'] } };
  const asleep = (c, side) => ['n', 'b'].flatMap(t => START[side][t].filter(s => { const p = c.get(s); return p && p.type === t && p.color === side; }).map(s => ({ type: t, sq: s })));
  const reach = (c, sq) => { const p = c.get(sq); return hits(c, sq).filter(s => { const q = c.get(s); return !q || q.color !== p.color; }).length; };
  const up = (sq, k) => { const r = +sq[1] + k; return r >= 1 && r <= 8 ? sq[0] + r : null; };

  function faults(fen, u, pv = []) {
    const c0 = new Chess(fen), me = c0.turn(), foe = other(me), c = new Chess(fen), m = mv(c, u), n = +fen.split(' ')[5], out = [], add = (k, w, o) => out.push({ k, w, ...o }); if (c.isGameOver()) return out;
    const my = s => me === 'w' ? +s[1] : 9 - s[1], fw = me === 'w' ? 1 : -1, home = me === 'w' ? '1' : '8', idle = asleep(c, me), was = canFlip(c0) ? loot(flip(fen)) : [], hit = was.some(x => x.sq === m.from), wasCheck = c0.isCheck(), king = pieces(c).find(p => p.type === 'k' && p.color === me).square, all = pieces(c), heavy = all.some(p => p.color === foe && p.type === 'q'), cas = /^O-O/.test(m.san);
    let r = null, x = null; if (pv[0]) { x = new Chess(c.fen()); try { r = mv(x, pv[0]); } catch (e) { r = null; } }
    const pt = m.promotion || m.piece, chased = r && !r.captured && pt !== 'k' && x.get(m.to) && x.attackers(m.to, foe).includes(r.to) && !c.attackers(m.to, foe).includes(r.from) && (V[pt] > V[r.piece] || !x.attackers(m.to, me).length) ? D.desc(r) : null;
    const early = n <= 12 && !wasCheck;
    if (START[me].q[0] === m.from && m.piece === 'q' && early && idle.length >= 2 && !m.captured) add('earlyq', 95, { idle, by: chased, sq: m.to });
    else if (chased) add('chased', 90, { type: pt, sq: m.to, by: chased });
    if (m.captured && r && r.captured && r.to === m.to && 'nbq'.includes(r.piece) && START[foe][r.piece].includes(r.from) && !hit) add('helped', 80, { type: r.piece, from: r.from, sq: r.to });
    if ('nbq'.includes(m.piece) && early && !m.captured && !hit && !START[me][m.piece].includes(m.from) && idle.length >= 2 && !/\+/.test(m.san)) add('twice', 78, { type: m.piece, from: m.from, idle });
    if (m.piece === 'p' && heavy && !m.captured && !wasCheck) {
      const cover = me === 'w' ? '2' : '7', near = Math.abs(F.indexOf(king[0]) - F.indexOf(m.from[0])) <= 1;
      if (m.from[1] === cover && king[1] === home && near && 'abcfgh'.includes(m.from[0]) && !'de'.includes(king[0])) { const holes = [-1, 1].map(k => F[F.indexOf(m.from[0]) + k]).filter(Boolean).map(f => f + (me === 'w' ? 3 : 6)).filter(s => !all.some(p => p.type === 'p' && p.color === me && hits(c, p.square).includes(s))); if (holes.length) add('shield', 76, { sq: m.from, king, holes }); }
      else if (m.from === 'f' + cover && king === 'e' + home && n <= 15) add('fpawn', 74, { sq: m.from, king });
      if ('ah'.includes(m.from[0]) && early && idle.length >= 3 && !hits(c, m.to).some(s => { const q = c.get(s); return q && q.color === foe; })) add('edge', 72, { idle, sq: m.to });
    }
    if (early && m.piece !== 'p' && m.piece !== 'k') { const b = up(m.to, -fw), p = b && c.get(b); if (p && p.type === 'p' && p.color === me && 'cde'.includes(b[0]) && my(b) === 2 && my(m.to) === 3) { const shut = START[me].b.find(s => { const q = c.get(s); return q && q.type === 'b' && q.color === me && hits(c, s).includes(b) && !reach(c, s); }); add('stuck', 'de'.includes(b[0]) ? 73 : 50, { type: m.piece, sq: m.to, pawn: b, shut }); } }
    if (m.piece === 'p' && early) { const shut = START[me].b.find(s => { const q = c.get(s); return q && q.type === 'b' && q.color === me && reach(c0, s) >= 2 && !reach(c, s); }); if (shut) add('shutin', 64, { sq: m.to, shut }); }
    if (m.piece === 'n' && 'ah'.includes(m.to[0]) && !m.captured && n <= 30) { const cnt = hits(c, m.to).length; if (cnt <= 4) add('rim', 70, { sq: m.to, cnt }); }
    if ('nbrq'.includes(m.piece) && !m.captured && !hit && !cas) { const a = reach(c0, m.from), b = reach(c, m.to); if (a - b >= 3 && b <= 5) add(my(m.to) < my(m.from) ? 'back' : 'narrow', my(m.to) < my(m.from) ? 71 : 62, { type: m.piece, sq: m.to, a, b }); }
    /* Что получает соперник ответным ходом */
    if (r) { const t = D.reasons(c.fen(), pv[0], pv, { prevTook: m.captured ? m.to : null }).find(q => ['matethreat', 'fork', 'threat', 'attack', 'pin', 'break', 'outpost', 'passed', 'seventh', 'open'].includes(q.k) && q.w >= 55); if (t && !out.some(q => q.by)) add('gives', t.w >= 80 ? 82 : 66, { r: t, by: D.desc(r) }); }
    return out.sort((a, b) => b.w - a.w);
  }

  const at = x => P[x.type].n + ' ' + x.sq, atA = x => P[x.type].a + ' ' + x.sq, sleepers = l => l.length === 1 ? `${at(l[0])} ещё дома` : `${l.length} ${plural(l.length, 'фигура', 'фигуры', 'фигур')} ещё дома`, him = t => g(t, 'его', 'её'), cells = k => `${k} ${plural(k, 'поле', 'поля', 'полей')}`, sqs = l => l.join(' и ');
  const got = q => ({ matethreat: () => 'и грозит мат', fork: () => `и бьёт двоих: ${P[q.a.type].a} и ${P[q.b.type].a}`, threat: () => `и грозит забрать ${atA(q)}`, attack: () => `и нападает на ${atA(q)}`, pin: () => `и связывает ${atA(q)}`, break: () => `и бьёт по пешке ${q.sq}`, outpost: () => 'и пешкой оттуда не прогнать', passed: () => 'и его пешка становится проходной', seventh: () => 'и врывается к пешкам', open: () => 'и занимает открытую линию' })[q.k]();
  const Z = {
    earlyq: f => f.by ? `Ферзь вышел рано: ${say(f.by)}, и его уже гонят, а ${sleepers(f.idle)}.` : `Ферзь вышел рано: ${sleepers(f.idle)}, а его теперь будут гонять.`,
    chased: f => `${cap(at(f))} ${g(f.type, 'встал', 'встала')} неудобно: ${say(f.by)}, и ${him(f.type)} гонят.`,
    helped: f => `Размен помог сопернику: он забирает и заодно выводит ${P[f.type].a} с ${f.from}.`,
    twice: f => `${cap(P[f.type].n)} ходит снова, а ${sleepers(f.idle)}.`,
    shield: f => `Пешка ${f.sq} прикрывала короля. Теперь рядом с ним слабое поле: ${sqs(f.holes)}.`,
    fpawn: f => `Пешка ${f.sq} прикрывала короля ${f.king}, теперь к нему ближе и шахи, и угрозы.`,
    edge: f => `Крайняя пешка могла подождать: ${sleepers(f.idle)}.`,
    stuck: f => `${cap(at(f))} ${g(f.type, 'загородил', 'загородила')} дорогу своей пешке ${f.pawn}${f.shut ? `, и слону ${f.shut} не выйти` : ''}.`,
    shutin: f => `Своя же пешка закрыла слона ${f.shut}, теперь ему некуда идти.`,
    rim: f => `Конь на краю доски бьёт только ${cells(f.cnt)}, в центре их было бы восемь.`,
    back: f => `${cap(P[f.type].n)} ${g(f.type, 'ушёл', 'ушла')} назад и теперь видит ${cells(f.b)}, а раньше ${f.a}.`,
    narrow: f => `На ${f.sq} ${P[f.type].d} тесно: было ${cells(f.a)}, стало ${f.b}.`,
    gives: f => `Соперник отвечает: ${say(f.by)}, ${got(f.r)}.`,
    castle: 'После этого рокировки больше не будет, король остаётся в центре.',
    best: ['Точнее так:', 'Сильнее было так:'], plain: 'Ничего плохого, но упущен ход посильнее.'
  };
  const B = {
    earlyq: f => f.by ? `Ферзь вышел гулять рано: ${say(f.by)}, и на него уже шипят. А ${sleepers(f.idle)}.` : `Ферзь вышел гулять рано. ${cap(sleepers(f.idle))}, и гонять будут именно его.`,
    chased: f => `${cap(at(f))} ${g(f.type, 'лёг', 'легла')} не туда: ${say(f.by)}, и ${him(f.type)} сгоняют.`,
    helped: f => `Спасибо от соперника: он забирает и заодно выводит ${P[f.type].a} с ${f.from}.`,
    twice: f => `${cap(P[f.type].n)} снова гуляет, а ${sleepers(f.idle)}. Они обиделись.`,
    shield: f => `Пешка ${f.sq} была дверью короля. Теперь там сквозняк: ${sqs(f.holes)}.`,
    fpawn: f => `Пешка ${f.sq} прикрывала короля ${f.king}. Теперь ему дует.`,
    edge: f => `Крайняя пешка могла поспать, а ${sleepers(f.idle)}.`,
    stuck: f => `${cap(at(f))} ${g(f.type, 'улёгся', 'улеглась')} на дороге у своей пешки ${f.pawn}${f.shut ? `, слон ${f.shut} заперт` : ''}. Узнаю себя.`,
    shutin: f => `Слона ${f.shut} закрыли своей же пешкой. Он царапает дверь.`,
    rim: f => `Конь на краю достаёт только до ${f.cnt} ${plural(f.cnt, 'поля', 'полей', 'полей')}. В центре их восемь.`,
    back: f => `${cap(P[f.type].n)} ${g(f.type, 'попятился', 'попятилась')}: раньше ${cells(f.a)}, теперь ${f.b}. Так ходят от пылесоса.`,
    narrow: f => `На ${f.sq} ${P[f.type].d} тесно: было ${cells(f.a)}, стало ${f.b}. Тесно хорошо только в коробке.`,
    gives: f => `Соперник отвечает: ${say(f.by)}, ${got(f.r)}.`,
    castle: 'Рокировки больше не будет, король остаётся жить в коридоре.',
    best: ['Точнее так:', 'Лучше было так:'], plain: 'Не ошибка. Но рядом лежал ход вкуснее.'
  };
  /* Полный ответ коуча на неточность: вина хода и чем лучше сильнейший. o.hide: не называть лучший ход */
  function whyNot(co, j, fen, u, o = {}) {
    const v = co === 'zahar' ? Z : B, x = j.x, f = faults(fen, u, x.replyPv)[0], a = x.kind === 'lost_castle' && !(f && f.by) ? v.castle : f ? v[f.k](f) : ''; if (o.hide) return a ? fix(a) : '';
    if (!x.best || x.best.san === x.me.san) return fix(a || v.plain);
    const m = x.merits || [], why = D.whyText(co, a ? m.slice(0, 1) : m), head = `${D.pick(co, 'wnbest', v.best)} ${say(x.best)}`;
    return fix([a, why && a.length + why.length + head.length < 190 ? `${head}. ${why}` : head + '.'].filter(Boolean).join(' '));
  }
  Object.assign(D, { faults, whyNot });
})(globalThis.D);
