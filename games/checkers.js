'use strict';
{
  // 1 = piece, 2 = king; the second side is negative. Side 0 starts at the bottom and moves up.
  const DIR = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
  const step = (i, d, k) => { const x = i % 8 + d[0] * k, y = (i >> 3) + d[1] * k; return x < 0 || y < 0 || x > 7 || y > 7 ? -1 : y * 8 + x; };
  function moves(s) {
    const b = s.b, sg = s.t ? -1 : 1, jumps = [], slides = [];
    for (let i = 0; i < 64; i++) {
      const v = b[i] * sg; if (v <= 0) continue; const dirs = v === 2 ? DIR : DIR.filter(d => d[1] === -sg);
      const jump = (at, path, eaten) => {
        let more = false;
        for (const d of dirs) { const o = step(at, d, 1), t = step(at, d, 2); if (t < 0 || b[o] * sg >= 0 || eaten.includes(o) || b[t] && t !== i) continue; more = true; jump(t, [...path, t], [...eaten, o]); }
        if (!more && eaten.length) jumps.push(path);
      };
      jump(i, [i], []);
      if (!jumps.length) for (const d of dirs) { const t = step(i, d, 1); if (t >= 0 && !b[t]) slides.push([i, t]); }
    }
    return jumps.length ? jumps : slides;
  }
  function play(s, m) {
    const b = s.b.slice(), f = m[0], t = m.at(-1); let v = b[f], hit = 0; b[f] = 0;
    for (let k = 1; k < m.length; k++) { const a = m[k - 1], c = m[k]; if (Math.abs(a % 8 - c % 8) === 2) { b[(a + c) / 2] = 0; hit++; } }
    const man = Math.abs(v) === 1; if (v === 1 && t < 8) v = 2; if (v === -1 && t > 55) v = -2; b[t] = v;
    return { b, t: 1 - s.t, n: hit || man ? 0 : s.n + 1, last: m };
  }
  const G = {
    moves, play, done: s => moves(s).length ? s.n >= 80 ? 0 : null : -1e6,
    rate(s) { let v = 0, a = 0, z = 0; for (let i = 0; i < 64; i++) { const p = s.b[i]; if (!p) continue; const y = i >> 3, c = Math.abs(i % 8 - 3.5) < 2 ? 3 : 0; if (p > 0) { a++; v += p === 2 ? 165 + c * 2 : 100 + (7 - y) * 3 + c + (y === 7 ? 9 : 0); } else { z++; v -= p === -2 ? 165 + c * 2 : 100 + y * 3 + c + (y === 0 ? 9 : 0); } } v += (a - z) * 60 / (a + z); return s.t ? -v : v; }
  };
  const init = () => ({ b: Array.from({ length: 64 }, (_, i) => (i + (i >> 3)) % 2 ? i < 24 ? -1 : i > 39 ? 1 : 0 : 0), t: 0, n: 0 });
  window.Checkers = { ...G, init };
  const CROWN = '<svg viewBox="0 0 24 24"><path fill="#ffd21f" d="M3 19 1.500 6l6 5L12 3l4.500 8 6-5L21 19z"/></svg>';
  let path = [], pf = null;
  duelGame({
    id: 'checkers', name: 'Checkers', color: '#23262d', flips: 1, sides: ['Black', 'Red'], colors: ['#23262d', '#e0342b'], blurb: 'Jump and get kinged', sound: (n, s) => { const k = x => x.b.filter(Boolean).length; Sound.play(k(n) < k(s) ? 'capture' : 'place'); }, init, play, pick: (s, lv) => think(G, s, LEVELS[lv]),
    icon: '<svg viewBox="0 0 120 78"><ellipse cx="44" cy="55" rx="30" ry="15" fill="#a81f18"/><ellipse cx="44" cy="46" rx="30" ry="15" fill="#e0342b"/><ellipse cx="44" cy="46" rx="19" ry="9" fill="none" stroke="#fff" stroke-width="2.500"/><ellipse cx="80" cy="36" rx="30" ry="15" fill="#6b7080"/><ellipse cx="80" cy="27" rx="30" ry="15" fill="#fff"/><path d="M69 32l-3-10 7 4 7-7 7 7 7-4-3 10z" fill="#ffd21f" stroke="#23262d" stroke-width="1.500"/></svg>',
    help: ['Pieces move diagonally forward. Jump over a rival piece to take it.', 'If you can jump, you must, and you keep jumping while you can. Squares that can move are outlined.', 'Reach the far side to become a king, which can also move backward.'],
    note: s => moves(s)[0]?.length > 2 || Math.abs((moves(s)[0]?.[0] ?? 0) - (moves(s)[0]?.[1] ?? 0)) > 9 ? 'You must jump' : '',
    result: s => { const d = G.done(s); return d == null ? null : d ? { win: 1 - s.t, text: 'No moves left for the other side' } : { win: -1, text: '40 moves each with no capture' }; },
    board(s, o) {
      const id = s.b.join() + s.t; if (pf !== id) { pf = id; path = []; }
      const ms = o.can ? moves(s) : [], cand = ms.filter(m => path.length && path.every((q, k) => m[k] === q)), next = new Set(cand.map(m => m[path.length])), from = new Set(ms.map(m => m[0]));
      const b = s.b.slice(); if (path.length > 1) { const v = b[path[0]]; b[path[0]] = 0; for (let k = 1; k < path.length; k++) b[(path[k - 1] + path[k]) / 2] = 0; b[path.at(-1)] = v; }
      const g = h('div', { class: 'grid8' });
      for (let n = 0; n < 64; n++) {
        const i = o.flip ? 63 - n : n, v = b[i], dk = (i + (i >> 3)) % 2;
        const e = h('button', { class: (dk ? 'dk ' : '') + (i === path.at(-1) ? 'sel' : next.has(i) ? 'to' : !path.length && from.has(i) ? 'can' : s.last?.includes(i) ? 'last' : ''), 'data-q': i,
          'aria-label': `Row ${(i >> 3) + 1} column ${i % 8 + 1}` + (v ? (v > 0 ? ' black' : ' red') + (Math.abs(v) === 2 ? ' king' : '') : ''), onclick() {
            if (!o.can) return;
            if (next.has(i)) { path.push(i); const c = ms.filter(m => path.every((q, k) => m[k] === q)); if (c.length === 1) { path = []; return o.play(c[0]); } }
            else if (path.length < 2) { const fin = cand.filter(m => m.at(-1) === i); if (fin.length === 1) { path = []; return o.play(fin[0]); } path = from.has(i) && i !== path[0] ? [i] : []; }
            else path = [];
            o.redraw();
          } }, v ? h('div', { class: 'disc', style: 'background:' + (v > 0 ? '#23262d' : '#e0342b'), html: Math.abs(v) === 2 ? CROWN : '' }) : null);
        g.append(e);
        if (o.fresh && s.last && i === s.last.at(-1)) { const f = s.last[0], k = o.flip ? -1 : 1; slideFrom(e.firstChild, (f % 8 - i % 8) * k * 1.18, ((f >> 3) - (i >> 3)) * k * 1.18); }
      }
      return g;
    }
  });
}
