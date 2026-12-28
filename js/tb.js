/* Точные таблицы для трёх фигур: ферзь, ладья или пешка с королём против короля. Считаются на месте за доли секунды.
   Поля 0..63: a1 = 0, h8 = 63. Значение: за сколько полуходов сильная сторона (белые) добивается своего при лучшей защите, 0 = не выигрывает.
   Для ферзя и ладьи цель мат, для пешки цель ферзь, которого не забрать. */
(function (D) {
  'use strict';
  const KM = [], NOPE = 255; for (let s = 0; s < 64; s++) { const l = [], x = s & 7, y = s >> 3; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if ((a || b) && x + a >= 0 && x + a < 8 && y + b >= 0 && y + b < 8) l.push(s + a + b * 8); KM.push(l); }
  const near = (a, b) => Math.abs((a & 7) - (b & 7)) < 2 && Math.abs((a >> 3) - (b >> 3)) < 2, R4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], Q8 = [...R4, [1, 1], [1, -1], [-1, 1], [-1, -1]];
  /* Поля, куда дальнобойная фигура идёт с p, если на доске ещё стоят a и b; каменная преграда не проходится */
  function slide(dirs, p, a, b) { const l = [], x0 = p & 7, y0 = p >> 3; for (const [dx, dy] of dirs) for (let x = x0 + dx, y = y0 + dy; x >= 0 && x < 8 && y >= 0 && y < 8; x += dx, y += dy) { const s = x + y * 8; if (s === a || s === b) break; l.push(s); } return l; }
  function sees(dirs, p, k, w) { const dx = Math.sign((k & 7) - (p & 7)), dy = Math.sign((k >> 3) - (p >> 3)); if (p === k) return false; const ax = Math.abs((k & 7) - (p & 7)), ay = Math.abs((k >> 3) - (p >> 3)); if (ax && ay && (ax !== ay || dirs.length < 8)) return false; for (let s = p + dx + dy * 8; s !== k; s += dx + dy * 8) if (s === w) return false; return true; }
  const id = (w, p, b) => w << 12 | p << 6 | b, made = {};
  /* W[id]: ход белых, B[id]: ход чёрных. Идём от конца: сначала маты, потом позиции на ход раньше */
  function solve(t) {
    if (made[t]) return made[t]; const N = 1 << 18, W = new Uint8Array(N), B = new Uint8Array(N), left = new Uint8Array(N), pawn = t === 'p', dirs = t === 'r' ? R4 : Q8, qt = pawn ? solve('q') : null;
    const chk = (w, p, b) => pawn ? (b >> 3) === (p >> 3) + 1 && Math.abs((b & 7) - (p & 7)) === 1 : sees(dirs, p, b, w);
    let next = []; const lost = []; // lost[d]: чёрные проиграли через d полуходов
    const put = (i, d) => { if (!B[i]) { B[i] = d; (lost[d] = lost[d] || []).push(i); } };
    for (let w = 0; w < 64; w++) for (let p = 0; p < 64; p++) { if (w === p || pawn && (p < 8 || p > 55)) continue; for (let b = 0; b < 64; b++) { const i = id(w, p, b); if (b === w || b === p || near(w, b)) { left[i] = NOPE; continue; }
      let n = 0; for (const s of KM[b]) { if (s === w || near(s, w)) continue; if (s === p) { n = NOPE; break; } if (pawn ? !chk(w, p, s) : !sees(dirs, p, s, w)) n++; }
      left[i] = n; if (n === 0 && chk(w, p, b)) put(i, 1); } } // 1 = мат уже стоит
    const win = (w, p, b, d) => { if (w === p || near(w, b) || w === b || p === b || chk(w, p, b)) return; const i = id(w, p, b); if (W[i]) return; W[i] = d; next.push(i); };
    if (pawn) for (let w = 0; w < 64; w++) for (let p = 48; p < 56; p++) for (let b = 0; b < 64; b++) { const q = p + 8; if (w === q || b === q || w === p || b === p || near(w, b) || w === b) continue; const v = qt.B[id(w, q, b)]; if (v) win(w, p, b, 2); }
    for (let d = 1; d < 120; d++) { // d: значение позиций с ходом чёрных
      for (const i of lost[d] || []) { const w = i >> 12, p = i >> 6 & 63, b = i & 63; for (const s of KM[w]) if (s !== p && s !== b) win(s, p, b, d + 1); if (pawn) { if (p > 15 && p - 8 !== w && p - 8 !== b) { win(w, p - 8, b, d + 1); if (p >> 3 === 3 && p - 16 !== w && p - 16 !== b) win(w, p - 16, b, d + 1); } } else for (const s of slide(dirs, p, w, b)) win(w, s, b, d + 1); }
      const now = next.filter(i => W[i] === d + 1); next = next.filter(i => W[i] !== d + 1);
      for (const i of now) { const w = i >> 12, p = i >> 6 & 63, b = i & 63; for (const s of KM[b]) { if (s === w || s === p || near(s, w)) continue; const j = id(w, p, s); if (left[j] === NOPE || B[j]) continue; if (--left[j] === 0) put(j, d + 2); } }
    }
    return made[t] = { W, B };
  }
  const sq = s => 'abcdefgh'.indexOf(s[0]) + (+s[1] - 1) * 8;
  /* Сколько полуходов осталось в позиции с белым королём, одной белой фигурой и чёрным королём; null, если выигрыша нет */
  function look(fen) {
    const c = new Chess(fen), l = D.pieces(c), x = l.find(p => p.type !== 'k'); if (!x || l.length !== 3 || x.color !== 'w') return null; const t = solve(x.type), i = id(sq(l.find(p => p.type === 'k' && p.color === 'w').square), sq(x.square), sq(l.find(p => p.type === 'k' && p.color === 'b').square)), v = (c.turn() === 'w' ? t.W : t.B)[i];
    return v ? v - 1 : null;
  }
  D.tb = { solve, look };
})(globalThis.D);
