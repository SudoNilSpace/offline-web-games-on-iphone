'use strict';
{
  // Board: 64 squares from a8 (0) to h1 (63). Pieces 1-6 = pawn, knight, bishop, rook, queen, king; black is negative.
  const KN = [], KG = [], RAY = [];
  for (let i = 0; i < 64; i++) {
    const x = i % 8, y = i >> 3, at = (a, b) => a >= 0 && a < 8 && b >= 0 && b < 8 ? b * 8 + a : -1;
    KN[i] = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]].map(d => at(x + d[0], y + d[1])).filter(q => q >= 0);
    const dirs = [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]]; // first four straight, last four diagonal
    KG[i] = dirs.map(d => at(x + d[0], y + d[1])).filter(q => q >= 0);
    RAY[i] = dirs.map(d => { const r = []; for (let k = 1; k < 8; k++) { const q = at(x + d[0] * k, y + d[1] * k); if (q < 0) break; r.push(q); } return r; });
  }
  const CR = Array(64).fill(15); CR[56] = 13; CR[60] = 12; CR[63] = 14; CR[0] = 7; CR[4] = 3; CR[7] = 11;
  const pawnHits = (sq, side) => { const x = sq % 8, y = (sq >> 3) + (side ? 1 : -1), r = []; if (y < 0 || y > 7) return r; if (x) r.push(y * 8 + x - 1); if (x < 7) r.push(y * 8 + x + 1); return r; };
  const PH = [0, 1].map(s => Array.from({ length: 64 }, (_, i) => pawnHits(i, s)));
  function hit(b, sq, by) {
    const g = by ? -1 : 1;
    for (const q of PH[1 - by][sq]) if (b[q] === g) return true;
    for (const q of KN[sq]) if (b[q] === 2 * g) return true;
    for (const q of KG[sq]) if (b[q] === 6 * g) return true;
    for (let d = 0; d < 8; d++) for (const q of RAY[sq][d]) { const p = b[q]; if (p) { if (p === 5 * g || p === (d < 4 ? 4 : 3) * g) return true; break; } }
    return false;
  }
  const inCheck = (p, side) => hit(p.b, p.b.indexOf(side ? -6 : 6), 1 - side);
  // Move = from | to<<6 | promotion<<12
  function pseudo(p, caps) {
    const b = p.b, w = p.t === 0, out = [], mine = v => w ? v > 0 : v < 0;
    for (let f = 0; f < 64; f++) {
      const v = b[f]; if (!v || !mine(v)) continue; const k = Math.abs(v);
      const add = q => { if (b[q] ? !mine(b[q]) : !caps) out.push(f | q << 6); };
      if (k === 1) {
        const up = w ? -8 : 8, last = w ? 0 : 7, push = q => { if (q >> 3 === last) for (const z of caps ? [5] : [5, 4, 3, 2]) out.push(f | q << 6 | z << 12); else out.push(f | q << 6); };
        if (!b[f + up]) { if (!caps || (f + up) >> 3 === last) push(f + up); if (!caps && f >> 3 === (w ? 6 : 1) && !b[f + 2 * up]) out.push(f | (f + 2 * up) << 6); }
        for (const q of PH[p.t][f]) if (b[q] ? !mine(b[q]) : q === p.ep) push(q);
      } else if (k === 2) KN[f].forEach(add);
      else if (k === 6) {
        KG[f].forEach(add);
        if (!caps) {
          const [ks, qs] = w ? [1, 2] : [4, 8], o = 1 - p.t;
          if (p.c & ks && !b[f + 1] && !b[f + 2] && !hit(b, f, o) && !hit(b, f + 1, o)) out.push(f | (f + 2) << 6);
          if (p.c & qs && !b[f - 1] && !b[f - 2] && !b[f - 3] && !hit(b, f, o) && !hit(b, f - 1, o)) out.push(f | (f - 2) << 6);
        }
      } else for (let d = k === 3 ? 4 : 0; d < (k === 4 ? 4 : 8); d++) for (const q of RAY[f][d]) { add(q); if (b[q]) break; }
    }
    return out;
  }
  function make(p, m) {
    const f = m & 63, t = m >> 6 & 63, z = m >> 12, b = p.b, v = b[f], side = p.t, u = { v, cap: b[t], cs: t, c: p.c, ep: p.ep, n: p.n };
    if (Math.abs(v) === 1 && t === p.ep && !b[t] && (t - f) % 8) { u.cs = t + (side ? -8 : 8); u.cap = b[u.cs]; b[u.cs] = 0; }
    b[t] = z ? (side ? -z : z) : v; b[f] = 0;
    if (Math.abs(v) === 6 && Math.abs(t - f) === 2) { if (t > f) { b[t - 1] = b[t + 1]; b[t + 1] = 0; } else { b[t + 1] = b[t - 2]; b[t - 2] = 0; } }
    p.c &= CR[f] & CR[t]; p.ep = -1;
    if (Math.abs(v) === 1 && Math.abs(t - f) === 16) {
      const x = t % 8, foe = side ? 1 : -1; if (x && b[t - 1] === foe || x < 7 && b[t + 1] === foe) p.ep = (f + t) >> 1;
    }
    p.n = Math.abs(v) === 1 || u.cap ? 0 : p.n + 1; p.t = 1 - side; return u;
  }
  function undo(p, m, u) {
    const f = m & 63, t = m >> 6 & 63, b = p.b; p.t = 1 - p.t;
    if (Math.abs(u.v) === 6 && Math.abs(t - f) === 2) { if (t > f) { b[t + 1] = b[t - 1]; b[t - 1] = 0; } else { b[t - 2] = b[t + 1]; b[t + 1] = 0; } }
    b[t] = 0; b[f] = u.v; b[u.cs] = u.cap; p.c = u.c; p.ep = u.ep; p.n = u.n;
  }
  const copy = s => ({ b: s.b.slice(), t: s.t, c: s.c, ep: s.ep, n: s.n });
  function legal(s) { const p = copy(s); return pseudo(p).filter(m => { const u = make(p, m), ok = !inCheck(p, 1 - p.t); undo(p, m, u); return ok; }); }
  function perft(s, d) { if (!d) return 1; const p = copy(s); let n = 0; const go = d => { let n = 0; for (const m of pseudo(p)) { const u = make(p, m); if (!inCheck(p, 1 - p.t)) n += d > 1 ? go(d - 1) : 1; undo(p, m, u); } return n; }; n = go(d); return n; }
  function fromFEN(f) {
    const [a, t, c, e] = f.split(' '), b = []; for (const ch of a.replace(/\//g, '')) { if (ch > '0' && ch < '9') for (let i = 0; i < +ch; i++) b.push(0); else { const k = 'pnbrqk'.indexOf(ch.toLowerCase()) + 1; b.push(ch === ch.toLowerCase() ? -k : k); } }
    return { b, t: t === 'w' ? 0 : 1, c: (c.includes('K') ? 1 : 0) | (c.includes('Q') ? 2 : 0) | (c.includes('k') ? 4 : 0) | (c.includes('q') ? 8 : 0), ep: e === '-' ? -1 : (8 - e[1]) * 8 + 'abcdefgh'.indexOf(e[0]), n: 0 };
  }
  const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -';

  // ---- strength ----
  const VAL = [0, 100, 320, 330, 500, 900, 0], P = {
    1: '0 0 0 0 0 0 0 0 50 50 50 50 50 50 50 50 10 10 20 30 30 20 10 10 5 5 10 25 25 10 5 5 0 0 0 20 20 0 0 0 5 -5 -10 0 0 -10 -5 5 5 10 10 -20 -20 10 10 5 0 0 0 0 0 0 0 0',
    2: '-50 -40 -30 -30 -30 -30 -40 -50 -40 -20 0 0 0 0 -20 -40 -30 0 10 15 15 10 0 -30 -30 5 15 20 20 15 5 -30 -30 0 15 20 20 15 0 -30 -30 5 10 15 15 10 5 -30 -40 -20 0 5 5 0 -20 -40 -50 -40 -30 -30 -30 -30 -40 -50',
    3: '-20 -10 -10 -10 -10 -10 -10 -20 -10 0 0 0 0 0 0 -10 -10 0 5 10 10 5 0 -10 -10 5 5 10 10 5 5 -10 -10 0 10 10 10 10 0 -10 -10 10 10 10 10 10 10 -10 -10 5 0 0 0 0 5 -10 -20 -10 -10 -10 -10 -10 -10 -20',
    4: '0 0 0 0 0 0 0 0 5 10 10 10 10 10 10 5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 0 0 0 5 5 0 0 0',
    5: '-20 -10 -10 -5 -5 -10 -10 -20 -10 0 0 0 0 0 0 -10 -10 0 5 5 5 5 0 -10 -5 0 5 5 5 5 0 -5 0 0 5 5 5 5 0 -5 -10 5 5 5 5 5 0 -10 -10 0 5 0 0 0 0 -10 -20 -10 -10 -5 -5 -10 -10 -20',
    6: '-30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -20 -30 -30 -40 -40 -30 -30 -20 -10 -20 -20 -20 -20 -20 -20 -10 20 20 0 0 0 0 20 20 20 30 10 0 0 10 30 20',
  }; for (const k in P) P[k] = P[k].split(' ').map(Number);
  const mid = i => Math.abs(i % 8 - 3.5) + Math.abs((i >> 3) - 3.5);
  function rate(p) {
    let v = 0, mw = 0, mb = 0, kw = 0, kb = 0; const b = p.b;
    for (let i = 0; i < 64; i++) { const q = b[i]; if (!q) continue; if (q === 6) kw = i; else if (q === -6) kb = i; else if (q > 0) { v += VAL[q] + P[q][i]; mw += VAL[q]; } else { v -= VAL[-q] + P[-q][i ^ 56]; mb += VAL[-q]; } }
    const late = mw + mb < 2700;
    v += late ? (mid(kb) - mid(kw)) * 6 : P[6][kw] - P[6][kb ^ 56];
    if (late && Math.abs(mw - mb) > 350) { const near = 14 - Math.abs(kw % 8 - kb % 8) - Math.abs((kw >> 3) - (kb >> 3)); v += mw > mb ? near * 5 + mid(kb) * 12 : -near * 5 - mid(kw) * 12; } // herd the lone king to the edge
    return p.t ? -v : v;
  }
  const key = s => s.b.join() + s.t + '/' + s.c + '/' + s.ep;
  function pick(s, lv, hist) {
    const p = copy(s), end = performance.now() + (lv === 'hard' ? 1100 : 500), top = { easy: 1, medium: 2, hard: 30 }[lv], K = [], H = new Int32Array(4096); let nodes = 0;
    const LATE = {}, order = (ms, d) => { const w = new Map(ms.map(m => { const t = p.b[m >> 6 & 63]; return [m, t ? 1e7 + VAL[Math.abs(t)] * 10 - Math.abs(p.b[m & 63]) : m >> 12 ? 9e6 : K[d] === m ? 8e6 : H[m & 4095]]; })); return ms.sort((x, y) => w.get(y) - w.get(x)); };
    const tick = () => { if (!(++nodes & 511) && performance.now() > end) throw LATE; };
    const quiet = (a, b) => { tick(); const e = rate(p); if (e >= b) return e; if (e > a) a = e; for (const m of order(pseudo(p, true), 99)) { const u = make(p, m); if (inCheck(p, 1 - p.t)) { undo(p, m, u); continue; } const v = -quiet(-b, -a); undo(p, m, u); if (v >= b) return v; if (v > a) a = v; } return a; };
    const go = (d, a, b, ply) => {
      tick(); if (p.n >= 100) return 0; const chk = inCheck(p, p.t); if (chk && ply < 24) d++; if (d <= 0) return quiet(a, b);
      let any = false;
      for (const m of order(pseudo(p), ply)) {
        const cap = p.b[m >> 6 & 63], u = make(p, m); if (inCheck(p, 1 - p.t)) { undo(p, m, u); continue; } any = true;
        const v = -go(d - 1, -b, -a, ply + 1); undo(p, m, u);
        if (v >= b) { if (!cap) { K[ply] = m; H[m & 4095] += d * d; } return v; } if (v > a) a = v;
      }
      return any ? a : chk ? -1e6 + ply : 0;
    };
    let list = shuffle(legal(s)).map(m => ({ m, v: 0 }));
    if (lv === 'easy' && Math.random() < .25) return list[0].m;
    const seen = new Map(); hist.forEach(x => seen.set(key(x), (seen.get(key(x)) || 0) + 1));
    try {
      for (let d = 1; d <= top; d++) {
        let a = -1e9; const done = [];
        for (const { m } of list) {
          const u = make(p, m), noise = lv === 'easy' ? rnd(120) : lv === 'medium' ? rnd(16) : 0;
          const v = (seen.get(key(p)) || 0) >= 1 ? -5 : -go(d - 1, -1e9, -(a - noise), 1) + noise; undo(p, m, u); done.push({ m, v }); if (v > a) a = v;
        }
        list = done.sort((x, y) => y.v - x.v); if (a > 9e5) break;
      }
    } catch (e) { if (e !== LATE) throw e; }
    return list[0].m;
  }
  window.Chess = { perft, fromFEN, legal, pick, play: (s, m) => { const p = copy(s); make(p, m); p.last = m; return p; }, START, key };

  // ---- pieces ----
  const BASE = '<path d="M9 36v-3.500c0-1.500 1-2.500 2.500-2.500h17c1.500 0 2.500 1 2.500 2.500V36z"/>';
  const ART = ['',
    '<path d="M14 30c0-5 3-6 3.500-11h5c.5 5 3.500 6 3.500 11z"/><path d="M14.500 20.500a1.500 1.500 0 0 1 0-3h11a1.500 1.500 0 0 1 0 3z"/><circle cx="20" cy="13" r="5.500"/>',
    '<path d="M12 30c0-7 6.500-8.500 7-14-2.500 2-4.500 2.500-7 4.500l-3.500-3L13 9.500 13.500 4l4 3C26 7 30 14 30 22c0 3-.5 5.500-1 8z"/><circle cx="16.500" cy="11.500" r="1.300" class="e"/>',
    '<path d="M13.500 30c1-3 3-4.500 3-7h7c0 2.500 2 4 3 7z"/><path d="M20 7c4.500 4 7 7.500 7 11 0 3-2 5-3.500 5.500h-7C15 23 13 21 13 18c0-3.500 2.500-7 7-11z"/><circle cx="20" cy="5.500" r="2.300"/><path d="m20.500 17 3-5" class="l"/>',
    '<path d="M13 30l1.500-3V17L11 14V6h4.500v3h2.500V6h4v3h2.500V6H29v8l-3.500 3v10l1.500 3z"/>',
    '<path d="M12.500 30 8 13l6 6.500 1.500-10L20 18l4.500-8.500 1.500 10L32 13l-4.500 17z"/><circle cx="7.500" cy="11.500" r="2.200"/><circle cx="15" cy="8" r="2.200"/><circle cx="25" cy="8" r="2.200"/><circle cx="32.500" cy="11.500" r="2.200"/>',
    '<path d="M18.500 13V9.500H15v-3h3.500V3h3v3.500H25v3h-3.500V13z"/><path d="M13 30c-3-4-6-7-6-11 0-5 8-8 13-1.500C25 11 33 14 33 19c0 4-3 7-6 11z"/>'];
  const pic = v => { const w = v > 0, k = Math.abs(v); return `<svg class="pc" viewBox="0 0 40 40" fill="${w ? '#fff' : '#23262d'}" stroke="${w ? '#23262d' : '#fff'}" stroke-width="1.500" stroke-linejoin="round" stroke-linecap="round">${ART[k].replace('class="e"', `fill="${w ? '#23262d' : '#fff'}" stroke="none"`).replace('class="l"', 'fill="none"')}${BASE}</svg>`; };
  const NAME = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];
  let sel = -1, selFor = null;
  duelGame({
    id: 'chess', name: 'Chess', color: '#7a4a2b', flips: 1, sides: ['White', 'Black'], colors: ['#fff', '#23262d'], blurb: 'Full rules',
    icon: `<svg viewBox="0 0 120 78"><g transform="translate(-6 -2) scale(2)" fill="#fff" stroke="#23262d" stroke-width="1.500" stroke-linejoin="round">${ART[2].replace('class="e"', 'fill="#23262d" stroke="none"')}${BASE}</g><g transform="translate(50 -2) scale(2)" fill="#23262d" stroke="#fff" stroke-width="1.500" stroke-linejoin="round">${ART[4]}${BASE}</g></svg>`,
    help: ['Tap a piece to see where it can go, then tap a marked square. Trap the other king to win.', 'Castling (move the king two squares), en passant and pawn promotion all work. Repeating a position three times is a draw.', 'If you sit across from each other, use Flip board.'],
    sound: (n, s) => { const k = x => x.b.filter(Boolean).length; Sound.play(inCheck(n, n.t) ? 'check' : k(n) < k(s) ? 'capture' : 'place'); },
    init: () => fromFEN(START), pick, play: Chess.play,
    note: (s, name) => inCheck(s, s.t) ? 'Check! ' + (name(s.t) === 'You' ? 'Your turn' : name(s.t) + "'s turn") : '',
    result(s, hist) {
      if (!legal(s).length) return inCheck(s, s.t) ? { win: 1 - s.t, text: 'Checkmate' } : { win: -1, text: 'Stalemate: no legal move' };
      const left = s.b.map((v, i) => [Math.abs(v), i]).filter(v => v[0] && v[0] !== 6);
      if (!left.length || left.length === 1 && (left[0][0] === 2 || left[0][0] === 3) || left.every(v => v[0] === 3) && new Set(left.map(v => (v[1] + (v[1] >> 3)) % 2)).size === 1) return { win: -1, text: 'Not enough pieces left to win' };
      if (s.n >= 100) return { win: -1, text: '50 moves with no capture or pawn move' };
      const k = key(s); if (hist.filter(x => key(x) === k).length >= 3) return { win: -1, text: 'Same position three times' };
      return null;
    },
    board(s, o) {
      if (selFor !== key(s)) { sel = -1; selFor = key(s); }
      const ms = o.can ? legal(s) : [], to = new Set(ms.filter(m => (m & 63) === sel).map(m => m >> 6 & 63)), g = h('div', { class: 'grid8' }), king = inCheck(s, s.t) ? s.b.indexOf(s.t ? -6 : 6) : -1;
      for (let n = 0; n < 64; n++) {
        const i = o.flip ? 63 - n : n, v = s.b[i], f = s.last & 63, t = s.last >> 6 & 63;
        const c = [(i + (i >> 3)) % 2 ? 'dk' : '', i === sel ? 'sel' : i === king ? 'chk' : s.last != null && (i === f || i === t) ? 'last' : '', to.has(i) ? 'to' + (v ? ' hit' : '') : ''].join(' ');
        const b = h('button', { class: c, 'data-q': i, 'aria-label': 'abcdefgh'[i % 8] + (8 - (i >> 3)) + (v ? (v > 0 ? ' white ' : ' black ') + NAME[Math.abs(v)] : ''), html: v ? pic(v) : '', onclick() {
          if (!o.can) return;
          if (to.has(i)) {
            const opts = ms.filter(m => (m & 4095) === (sel | i << 6));
            if (opts.length === 1) return o.play(opts[0]);
            return dialog({ title: 'Promote to', buttons: opts.map((m, k) => ({ label: NAME[m >> 12][0].toUpperCase() + NAME[m >> 12].slice(1), go: !k, run: () => o.play(m) })) });
          }
          sel = v && (v > 0) === (s.t === 0) && i !== sel ? i : -1; o.redraw();
        } });
        g.append(b);
        if (o.fresh && s.last != null && i === t) { const k = o.flip ? -1 : 1; slideFrom(b.firstChild, (f % 8 - t % 8) * k, ((f >> 3) - (t >> 3)) * k); }
      }
      return g;
    }
  });
}
