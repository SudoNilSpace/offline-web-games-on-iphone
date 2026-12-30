'use strict';
{
  const N = 5, E = 2 * N * (N + 1); // N×N boxes. Lines 0..29 run across, 30..59 run down.
  const across = (x, y) => y * N + x, down = (x, y) => N * (N + 1) + y * (N + 1) + x;
  const BOX = [], OF = Array.from({ length: E }, () => []);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const l = [across(x, y), across(x, y + 1), down(x, y), down(x + 1, y)]; l.forEach(e => OF[e].push(BOX.length)); BOX.push(l); }
  const sides = (s, k) => BOX[k].reduce((a, e) => a + (s.e[e] ? 1 : 0), 0);
  const G = {
    // Finishing moves first; once safe lines exist, giving a box away early is not worth searching.
    moves(s) { const take = [], safe = [], give = []; for (let e = 0; e < E; e++) if (!s.e[e]) { const n = OF[e].map(k => sides(s, k)); (n.includes(3) ? take : n.includes(2) ? give : safe).push(e); } return take.length ? [...take, ...(safe.length ? safe.slice(0, 6) : give)] : safe.length ? safe : give; },
    play(s, e) { const n = { e: s.e.slice(), o: s.o.slice(), t: s.t, last: e }; n.e[e] = s.t + 1; let got = 0; for (const k of OF[e]) if (sides(n, k) === 4) { n.o[k] = s.t + 1; got++; } if (!got) n.t = 1 - s.t; n.got = got; return n; },
    diff(s) { let v = 0; for (const o of s.o) v += o === 1 ? 1 : o === 2 ? -1 : 0; return s.t ? -v : v; },
    done(s) { if (s.e.includes(0)) return null; const v = G.diff(s); return v > 0 ? 1e6 + v : v < 0 ? -1e6 + v : 0; },
    rate(s) { let open = 0; for (let k = 0; k < BOX.length; k++) if (sides(s, k) === 3) open++; return G.diff(s) * 10 + open * 8; }
  };
  const init = () => ({ e: Array(E).fill(0), o: Array(N * N).fill(0), t: 0 }); window.Dots = { ...G, init };
  const COL = ['', '#49c3ee', '#ff8b3d'], pts = s => [s.o.filter(v => v === 1).length, s.o.filter(v => v === 2).length];
  duelGame({
    id: 'dots', name: 'Dots and Boxes', color: '#b3246b', sides: ['Blue', 'Orange'], colors: COL.slice(1), blurb: 'Close the most boxes', sound: n => Sound.play(n.got ? 'good' : 'draw'), init, play: G.play, points: pts, pick: (s, lv) => think(G, s, LEVELS[lv]),
    icon: '<svg viewBox="0 0 120 78"><path d="M28 7h32v32H28z" fill="#49c3ee"/><path d="M60 39h32v32H60z" fill="#ff8b3d"/><path d="M28 7h32v32H28zm32 32h32v32H60zM28 39v32" fill="none" stroke="#fff" stroke-width="4"/><g fill="#fff"><circle cx="28" cy="7" r="6"/><circle cx="60" cy="7" r="6"/><circle cx="92" cy="7" r="6"/><circle cx="28" cy="39" r="6"/><circle cx="60" cy="39" r="6"/><circle cx="92" cy="39" r="6"/><circle cx="28" cy="71" r="6"/><circle cx="60" cy="71" r="6"/><circle cx="92" cy="71" r="6"/></g></svg>',
    art: '<svg viewBox="0 0 300 108"><path d="M100 16H40V76H100" fill="none" stroke="#1260c4" stroke-width="6" stroke-linecap="round"/><path d="M100 16v60" stroke="#9aa0ae" stroke-width="4" stroke-dasharray="6 7"/><circle cx="40" cy="16" r="7" fill="#23262d"/><circle cx="40" cy="76" r="7" fill="#23262d"/><circle cx="100" cy="16" r="7" fill="#23262d"/><circle cx="100" cy="76" r="7" fill="#23262d"/><rect x="200" y="16" width="60" height="60" fill="#49c3ee"/><path d="M260 16H200V76H260" fill="none" stroke="#1260c4" stroke-width="6" stroke-linecap="round"/><path d="M260 16v60" stroke="#1260c4" stroke-width="6" /><circle cx="200" cy="16" r="7" fill="#23262d"/><circle cx="200" cy="76" r="7" fill="#23262d"/><circle cx="260" cy="16" r="7" fill="#23262d"/><circle cx="260" cy="76" r="7" fill="#23262d"/><path d="M132 46h36m-9-8 9 8-9 8" fill="none" stroke="#23262d" stroke-width="3" stroke-linecap="round"/><text x="70" y="102" text-anchor="middle" font-family="ui-rounded,system-ui" font-weight="700" font-size="13" fill="#23262d">Three sides drawn</text><text x="230" y="102" text-anchor="middle" font-family="ui-rounded,system-ui" font-weight="700" font-size="13" fill="#23262d">Blue gets the box</text></svg>',
    help: ['Goal: win more boxes than the other player.', 'On your turn, tap between two neighboring dots to draw one line. It does not matter who drew the other lines: whoever draws the fourth side of a box wins that box.', 'When you win a box, you go again right away, so you can win several in one turn.', 'Tip: do not draw the third side of a box if you can help it, because the other player can then finish it.'],
    note: (s, name) => s.got ? (name(s.t) === 'You' ? 'You got a box. Go again' : name(s.t) + ' got a box and goes again') : '',
    result(s) { if (s.e.includes(0)) return null; const [a, b] = pts(s); return { win: a > b ? 0 : 1, text: `${Math.max(a, b)} boxes to ${Math.min(a, b)}` }; },
    board(s, o) {
      const U = 60, M = 20, S = N * U + 2 * M; let z = '';
      s.o.forEach((v, k) => { if (v) z += `<rect x="${M + k % N * U + 3}" y="${M + (k / N | 0) * U + 3}" width="${U - 6}" height="${U - 6}" rx="6" fill="${COL[v]}"/>`; });
      const ends = e => e < N * (N + 1) ? [e % N, e / N | 0, 1, 0] : [(e -= N * (N + 1)) % (N + 1), e / (N + 1) | 0, 0, 1];
      for (let e = 0; e < E; e++) { const [x, y, a, b] = ends(e), v = s.e[e]; z += `<path d="M${M + x * U} ${M + y * U}l${a * U} ${b * U}" stroke="${v ? e === s.last ? '#fff' : COL[v] : '#4a4f5d'}" stroke-width="${v ? 8 : 4}" stroke-linecap="round"/>`; }
      for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) z += `<circle cx="${M + x * U}" cy="${M + y * U}" r="7" fill="#fff"/>`;
      const svg = h('div', { html: `<svg class="dots" viewBox="0 0 ${S} ${S}" role="img" aria-label="Dots and boxes board">${z}</svg>`, onclick(ev) {
        if (!o.can) return; const r = svg.getBoundingClientRect(), px = (ev.clientX - r.left) / r.width * S - M, py = (ev.clientY - r.top) / r.height * S - M;
        // Nearest line to the tap wins, so small misses still count.
        let best = -1, bd = 26; for (let e = 0; e < E; e++) { const [x, y, a, b] = ends(e), d = Math.hypot(px - (x + a / 2) * U, py - (y + b / 2) * U); const near = Math.max(0, Math.abs(a ? px - (x + .5) * U : py - (y + .5) * U) - U / 2), off = Math.abs(a ? py - y * U : px - x * U), q = Math.hypot(near, off) + d * .1; if (q < bd) { bd = q; best = e; } }
        if (best >= 0 && !s.e[best]) o.play(best);
      } });
      return svg;
    }
  });
}
