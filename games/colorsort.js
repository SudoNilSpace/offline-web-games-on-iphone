'use strict';
{
  const CAP = 4, COL = ['#ef3f36', '#2f7de0', '#ffd21f', '#35b56a', '#a35be0', '#ff8b3d', '#5fd6ee', '#f79ac8', '#8a5a3c', '#e9ebf0'];
  // A different mark on each color, so the game works for color-blind players too.
  const MARK = ['<circle cx="10" cy="10" r="5"/>', '<path d="M10 4l6 11H4z"/>', '<path d="M5 5h10v10H5z"/>', '<path d="M10 3l6 7-6 7-6-7z"/>', '<path d="M8 4h4v4h4v4h-4v4H8v-4H4V8h4z"/>', '<path d="M4 8h12v4H4z"/>', '<path d="M8 4h4v12H8z"/>', '<path d="M10 16C2 10 5 4 10 8c5-4 8 2 0 8z"/>', '<path d="M4 5h12l-6 11z"/>', '<path fill-rule="evenodd" d="M10 4a6 6 0 1 1 0 12 6 6 0 0 1 0-12zm0 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"/>'];
  const top = t => { const c = t.at(-1); let n = 0; while (n < t.length && t[t.length - 1 - n] === c) n++; return n; };
  const can = (a, b) => a !== b && a.length && b.length < CAP && (!b.length || b.at(-1) === a.at(-1));
  const pour = (T, i, j) => { const t = T.map(x => x.slice()); while (can(t[i], t[j]) ) { const c = t[i].pop(); t[j].push(c); if (t[i].at(-1) !== c) break; } return t; };
  const solved = T => T.every(t => !t.length || t.length === CAP && top(t) === CAP);
  // Depth-first search; returns the list of pours, or null if none was found within the limit.
  function solve(T, limit = 30000) {
    const seen = new Set(); let n = 0;
    const go = (T, path) => {
      if (solved(T)) return path; const k = T.map(t => t.join()).sort().join('|'); if (seen.has(k) || ++n > limit) return null; seen.add(k);
      const mv = []; let spare = false;
      for (let j = 0; j < T.length; j++) { if (!T[j].length) { if (spare) continue; spare = true; } for (let i = 0; i < T.length; i++) if (can(T[i], T[j]) && top(T[i]) !== (T[j].length ? CAP : T[i].length)) mv.push([T[j].length ? 1 : 0, i, j]); }
      for (const [, i, j] of mv.sort((a, b) => b[0] - a[0])) { const r = go(pour(T, i, j), [...path, [i, j]]); if (r) return r; } return null;
    };
    return go(T, []);
  }
  const colors = lv => Math.min(10, 3 + Math.floor((lv + 1) / 3));
  function make(lv) { const n = colors(lv); for (; ;) { const b = shuffle(Array.from({ length: n * CAP }, (_, i) => i % n)), T = Array.from({ length: n }, (_, i) => b.slice(i * CAP, i * CAP + CAP)); T.push([], []); if (!solved(T) && solve(T)) return T; } }
  window.ColorSort = { make, solve, pour, can, solved, colors };
  Games.push({
    id: 'colors', name: 'Color Sort', color: '#c2307a',
    icon: '<svg viewBox="0 0 120 78"><g fill="none" stroke="#fff" stroke-width="4"><path fill="#ffd21f" stroke="none" d="M19 40h18v24a9 9 0 0 1-18 0z"/><path fill="#49c3ee" stroke="none" d="M19 22h18v18H19z"/><path fill="#ff8b3d" stroke="none" d="M51 40h18v24a9 9 0 0 1-18 0z"/><path fill="#7ee29f" stroke="none" d="M83 22h18v42a9 9 0 0 1-18 0z"/><path d="M19 6v58a9 9 0 0 0 18 0V6M51 6v58a9 9 0 0 0 18 0V6M83 6v58a9 9 0 0 0 18 0V6M14 6h28M46 6h28M78 6h28" stroke-linecap="round"/></g></svg>',
    tag: () => 'Level ' + (Store.get('colors')?.lv || 1),
    help: ['Sort the colors so every tube holds just one color.', 'Tap a tube to pick it up, then tap another to pour. You can only pour onto the same color or into an empty tube, and only if there is room.', 'Stuck? Undo as much as you like, start the level over, or add one extra tube.'],
    mount(root, api) {
      let s, sel = -1, timer = null, lock = false;
      const lv = stat('Level'), mv = stat('Pours'), rack = h('div', { class: 'rack' });
      const ub = h('button', { class: 'btn', onclick() { if (lock || !s.undo.length) return; s.T = s.undo.pop(); sel = -1; s.n++; save(); draw(); } }, 'Undo');
      const xb = h('button', { class: 'btn', onclick() { if (lock || s.extra) return; s.extra = 1; s.T.push([]); s.undo.forEach(t => t.push([])); save(); draw(); } }, 'Extra tube');
      root.append(h('div', { class: 'row' }, lv, mv), rack, h('div', { class: 'row' }, ub, xb, h('button', { class: 'btn', onclick() { if (lock) return; s.T = s.first.map(t => t.slice()); s.undo = []; s.n = 0; s.extra = 0; sel = -1; save(); draw(); } }, 'Start over')));
      const save = () => api.save(s);
      function level(n) { const T = make(n); s = { lv: n, T, first: T.map(t => t.slice()), undo: [], n: 0, extra: 0 }; sel = -1; lock = false; save(); draw(); }
      function draw(got, count) {
        rack.style.setProperty('--cols', Math.ceil(s.T.length / 2));
        rack.replaceChildren(...s.T.map((t, i) => h('button', { class: 'tube' + (i === sel ? ' up' : '') + (t.length === CAP && top(t) === CAP ? ' full' : ''), 'data-q': i, 'aria-label': `Tube ${i + 1}, ${t.length} of ${CAP} full`, onclick: () => tap(i) },
          t.map((c, k) => h('i', { class: i === got && k >= t.length - count ? 'in' : '', style: 'background:' + COL[c], html: `<svg viewBox="0 0 20 20" fill="rgba(20,22,28,.38)">${MARK[c]}</svg>` })))));
        lv.set(s.lv); mv.set(s.n); ub.disabled = !s.undo.length; xb.disabled = !!s.extra;
      }
      function tap(i) {
        if (lock) return;
        if (sel < 0) { if (s.T[i].length) { sel = i; Sound.play('pick'); draw(); } return; }
        if (sel === i) { sel = -1; return draw(); }
        if (!can(s.T[sel], s.T[i])) { sel = s.T[i].length ? i : -1; return draw(); }
        const before = s.T[i].length; s.undo.push(s.T); s.T = pour(s.T, sel, i); s.n++; sel = -1; save(); Sound.play('pour'); if (top(s.T[i]) === CAP) Sound.play(solved(s.T) ? 'win' : 'great', 0, .25); draw(i, s.T[i].length - before);
        if (solved(s.T)) { lock = true; timer = setTimeout(done, 600); }
      }
      function done() { const n = s.lv; dialog({ title: 'Level ' + n + ' done!', text: s.n + ' pours.', buttons: [{ label: 'Level ' + (n + 1), go: 1, run: () => level(n + 1) }] }); }
      s = api.load(); if (!s) level(1); else { draw(); if (solved(s.T)) { lock = true; done(); } }
      return () => clearTimeout(timer);
    }
  });
}
