'use strict';
{
  const PEERS = Array.from({ length: 81 }, (_, i) => [...Array(81).keys()].filter(j => j !== i &&
    ((i / 9 | 0) === (j / 9 | 0) || i % 9 === j % 9 || ((i / 27 | 0) === (j / 27 | 0) && (i % 9 / 3 | 0) === (j % 9 / 3 | 0)))));
  // Counts solutions up to `limit`, always filling the cell with the fewest choices. Leaves one solution in `out`.
  function solve(b, limit, out) {
    let best = -1, opts = null;
    for (let i = 0; i < 81; i++) if (!b[i]) {
      let used = 0; for (const j of PEERS[i]) used |= 1 << b[j];
      const o = []; for (let v = 1; v < 10; v++) if (!(used >> v & 1)) o.push(v);
      if (!opts || o.length < opts.length) { best = i; opts = o; if (o.length < 2) break; }
    }
    if (best < 0) { if (out) b.forEach((v, i) => out[i] = v); return 1; }
    let n = 0;
    for (const v of shuffle(opts)) { b[best] = v; n += solve(b, limit - n, out); if (n >= limit) break; }
    b[best] = 0; return n;
  }
  function makeSudoku(clues) {
    const sol = []; solve(Array(81).fill(0), 1, sol);
    const p = sol.slice(); let left = 81;
    for (const i of shuffle([...Array(81).keys()])) {
      if (left <= clues) break;
      const v = p[i]; p[i] = 0;
      if (solve(p.slice(), 2) > 1) p[i] = v; else left--;
    }
    return { p, sol };
  }
  window.Sudoku = { makeSudoku, solve };
  const LV = { easy: 42, medium: 34, hard: 27 };
  Games.push({
    id: 'sudoku', name: 'Sudoku', color: '#1260c4',
    icon: '<svg viewBox="0 0 120 78"><rect x="24" y="3" width="72" height="72" rx="6" fill="#fff"/><path d="M48 3v72m24-72v72M24 27h72M24 51h72" stroke="#23262d" stroke-width="2.5"/><g fill="#23262d" font-family="ui-rounded,system-ui" font-weight="800" font-size="18" text-anchor="middle"><text x="36" y="21">5</text><text x="84" y="21">9</text><text x="60" y="46" fill="#1260c4">3</text><text x="36" y="70">7</text><text x="84" y="70" fill="#1260c4">1</text></g></svg>',
    tag: () => { const s = Store.get('sudoku'); return s && !s.done ? 'Continue puzzle' : 'New puzzles every time'; },
    help: ['Fill every row, column and 3×3 box with the numbers 1 to 9, each used once.', 'Tap a square, then a number. Turn on Notes to pencil in small guesses. Wrong numbers turn red.'],
    mount(root, api) {
      let s, sel = -1, notes = false;
      const time = stat('Time'), left = stat('Left'), slip = stat('Mistakes');
      const board = h('div', { class: 'board sudoku' }), keys = h('div', { class: 'keys' });
      const cells = Array.from({ length: 81 }, (_, i) => h('button', { onclick() { sel = i; draw(); } }));
      board.append(...cells);
      const nb = h('button', { class: 'btn', onclick() { notes = !notes; draw(); } }, 'Notes');
      const ub = h('button', { class: 'btn', onclick() { const u = s.undo.pop(); if (u) { s.v = u.v; s.n = u.n; draw(); store(); } } }, 'Undo');
      root.append(h('div', { class: 'row' }, time, left, slip), board, keys, h('div', { class: 'row' }, ub, nb,
        h('button', { class: 'btn', onclick: hint }, 'Hint'), h('button', { class: 'btn', onclick: () => choose(true) }, 'New')));
      const store = () => api.save(s);
      const snap = () => { s.undo.push({ v: s.v.slice(), n: s.n.slice() }); if (s.undo.length > 60) s.undo.shift(); };
      const open = i => i >= 0 && !s.p[i] && s.v[i] !== s.sol[i];
      function put(k) {
        if (s.done) return;
        if (sel < 0) return toast('Tap a square first');
        if (!open(sel)) return;
        snap();
        if (k === 0) { Sound.play('card'); s.v[sel] = 0; s.n[sel] = 0; }
        else if (notes) { Sound.play('pick'); s.v[sel] = 0; s.n[sel] ^= 1 << k; }
        else if (s.v[sel] === k) s.v[sel] = 0;
        else fill(sel, k);
        draw(); store(); check();
      }
      function fill(i, k) { Sound.play(k === s.sol[i] ? 'good' : 'bad'); s.v[i] = k; s.n[i] = 0; if (k !== s.sol[i]) s.slip++; else PEERS[i].forEach(j => s.n[j] &= ~(1 << k)); }
      function hint() {
        if (s.done) return;
        const o = open(sel) ? sel : shuffle([...Array(81).keys()].filter(open))[0];
        if (o == null) return; snap(); sel = o; fill(o, s.sol[o]); draw(); store(); check();
      }
      function check() {
        if (!s.v.every((v, i) => v === s.sol[i])) return;
        s.done = 1; store(); Sound.play('win', 0, .2);
        dialog({ title: 'Solved!', text: `${clock(s.t)} on ${s.lv}, with ${s.slip} mistake${s.slip === 1 ? '' : 's'}.`, buttons: [{ label: 'New puzzle', go: 1, run: () => choose() }, { label: 'Look at it' }] });
      }
      function draw() {
        const cur = sel >= 0 ? s.v[sel] : 0;
        cells.forEach((c, i) => {
          const v = s.v[i], cls = [];
          if (s.p[i]) cls.push('fix'); if (i % 9 === 2 || i % 9 === 5) cls.push('c3'); if ((i / 9 | 0) === 2 || (i / 9 | 0) === 5) cls.push('r3');
          if (i === sel) cls.push('sel'); else if (cur && v === cur) cls.push('same'); else if (sel >= 0 && PEERS[sel].includes(i)) cls.push('near');
          if (v && v !== s.sol[i]) cls.push('bad');
          c.className = cls.join(' ');
          c.setAttribute('aria-label', `Row ${(i / 9 | 0) + 1} column ${i % 9 + 1}, ${v || 'empty'}`);
          if (!v && s.n[i]) c.replaceChildren(h('span', { class: 'notes' }, [1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => h('span', {}, s.n[i] >> k & 1 ? String(k) : ''))));
          else c.textContent = v || '';
        });
        keys.replaceChildren(...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => {
          const n = 9 - s.v.filter((v, i) => v === k && v === s.sol[i]).length;
          return h('button', { class: 'btn', disabled: n === 0, onclick: () => put(k) }, String(k), h('small', {}, n + ' left'));
        }), h('button', { class: 'btn', style: 'font-size:16px', onclick: () => put(0) }, 'Erase'));
        nb.classList.toggle('on', notes); ub.disabled = !s.undo.length;
        left.set(s.v.filter((v, i) => v !== s.sol[i]).length); slip.set(s.slip); time.set(clock(s.t));
      }
      function choose(cancel) {
        dialog({ title: 'New puzzle', buttons: [...Object.keys(LV).map(l => ({ label: l[0].toUpperCase() + l.slice(1), go: l === 'easy', run: () => fresh(l) })), ...(cancel ? [{ label: 'Keep this one' }] : [])] });
      }
      function fresh(lv) { const g = makeSudoku(LV[lv]); s = { lv, p: g.p, sol: g.sol, v: g.p.slice(), n: Array(81).fill(0), undo: [], t: 0, slip: 0, done: 0 }; sel = -1; draw(); store(); }
      s = api.load(); if (!s) { fresh('easy'); } else { draw(); if (s.done) choose(true); }
      const tick = setInterval(() => { if (s.done || document.hidden || document.querySelector('.veil')) return; s.t++; time.set(clock(s.t)); if (s.t % 5 === 0) store(); }, 1000);
      const key = e => { if (/^[1-9]$/.test(e.key)) put(+e.key); else if (e.key === 'Backspace') put(0); };
      addEventListener('keydown', key);
      return () => { clearInterval(tick); store(); removeEventListener('keydown', key); };
    }
  });
}
