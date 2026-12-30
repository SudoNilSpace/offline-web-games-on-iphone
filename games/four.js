'use strict';
{
  const L = []; for (let y = 0; y < 6; y++) for (let x = 0; x < 7; x++) for (const [a, b] of [[1, 0], [0, 1], [1, 1], [-1, 1]]) { const l = [0, 1, 2, 3].map(k => [x + a * k, y + b * k]); if (l.every(([c, r]) => c >= 0 && c < 7 && r < 6)) L.push(l.map(([c, r]) => r * 7 + c)); }
  const THRU = Array.from({ length: 42 }, (_, i) => L.filter(l => l.includes(i)));
  const line = s => s.last == null ? null : THRU[s.last].find(l => l.every(i => s.b[i] && s.b[i] === s.b[s.last])) || null;
  const G = {
    moves: s => [3, 2, 4, 1, 5, 0, 6].filter(c => !s.b[c]),
    play(s, c) { const b = s.b.slice(); let r = 5; while (b[r * 7 + c]) r--; b[r * 7 + c] = s.t ? -1 : 1; return { b, t: 1 - s.t, last: r * 7 + c }; },
    done: s => line(s) ? -1e6 : s.b.every(Boolean) ? 0 : null,
    rate(s) { let v = 0; for (const l of L) { let a = 0, z = 0; for (const i of l) { if (s.b[i] > 0) a++; else if (s.b[i] < 0) z++; } if (a && !z) v += [0, 1, 6, 30][a]; else if (z && !a) v -= [0, 1, 6, 30][z]; } return s.t ? -v : v; }
  };
  const init = () => ({ b: Array(42).fill(0), t: 0 }); window.Four = { ...G, init };
  duelGame({
    id: 'four', name: 'Four in a Row', color: '#1260c4', sides: ['Yellow', 'Red'], colors: ['#ffd21f', '#ef3f36'], blurb: 'Quick to learn', sound: n => Sound.play('place', 0, .13 + (n.last / 7 | 0) * .045), init, play: G.play, pick: (s, lv) => think(G, s, LEVELS[lv]),
    icon: '<svg viewBox="0 0 120 78"><rect x="18" y="3" width="84" height="72" rx="10" fill="#fff"/><g fill="#23262d"><circle cx="35" cy="20" r="8.500"/><circle cx="60" cy="20" r="8.500"/><circle cx="85" cy="20" r="8.500" fill="#e8b800"/><circle cx="35" cy="39" r="8.500"/><circle cx="60" cy="39" r="8.500" fill="#e8b800"/><circle cx="85" cy="39" r="8.500" fill="#e0342b"/><circle cx="35" cy="58" r="8.500" fill="#e8b800"/><circle cx="60" cy="58" r="8.500" fill="#e0342b"/><circle cx="85" cy="58" r="8.500" fill="#e0342b"/></g></svg>',
    help: ['Tap a column to drop your disc. Get four in a row across, down or diagonally to win.'],
    result: s => line(s) ? { win: 1 - s.t, text: 'Four in a row' } : s.b.every(Boolean) ? { win: -1, text: 'The board is full' } : null,
    board(s, o) {
      const w = line(s) || [];
      return h('div', { class: 'four' }, [0, 1, 2, 3, 4, 5, 6].map(c => h('button', { 'data-q': c, 'aria-label': 'Column ' + (c + 1), onclick: () => o.can && !s.b[c] && o.play(c) }, [0, 1, 2, 3, 4, 5].map(r => {
        const i = r * 7 + c, v = s.b[i], e = h('i', { class: w.includes(i) ? 'win' : '', style: v ? 'background:' + (v > 0 ? '#ffd21f' : '#ef3f36') : '' });
        if (o.fresh && i === s.last) e.animate([{ transform: `translateY(${-(r + 1) * 115}%)` }, { transform: 'none' }], { duration: 130 + r * 45, easing: 'ease-in' });
        return e;
      }))));
    }
  });
}
