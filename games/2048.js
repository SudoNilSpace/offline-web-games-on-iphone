'use strict';
{
  const COL = { 2: '#f3f4f7', 4: '#d5effa', 8: '#8fd9f5', 16: '#49c3ee', 32: '#2f9be0', 64: '#1260c4', 128: '#ffe37a', 256: '#ffd21f', 512: '#ffab2e', 1024: '#f4772e', 2048: '#e0342b' };
  const DARK = new Set([64, 2048]);
  Games.push({
    id: '2048', name: '2048', color: '#ffd21f', light: 1,
    icon: '<svg viewBox="0 0 120 78"><g font-family="ui-rounded,system-ui" font-weight="800" font-size="19" text-anchor="middle"><rect x="24" y="3" width="34" height="34" rx="7" fill="#fff"/><rect x="62" y="3" width="34" height="34" rx="7" fill="#49c3ee"/><rect x="24" y="41" width="34" height="34" rx="7" fill="#f4772e"/><rect x="62" y="41" width="34" height="34" rx="7" fill="#e0342b"/><g fill="#23262d"><text x="41" y="27">2</text><text x="79" y="27">0</text><text x="41" y="65">4</text></g><text x="79" y="65" fill="#fff">8</text></g></svg>',
    tag: () => { const b = Store.get('2048.best', 0); return b ? 'Best ' + b : 'Swipe and merge'; },
    help: ['Swipe to slide every tile. Two tiles with the same number join into one.', 'Reach 2048, then keep going for a high score. Undo takes back one move.'],
    mount(root, api) {
      let s, els = new Map(), uid = 1, settle = null;
      const score = stat('Score'), best = stat('Best');
      const board = h('div', { class: 'board g2048' });
      const undo = h('button', { class: 'btn', onclick() { if (!s.prev) return; finish(); s = { ...s.prev, prev: null }; redraw(); store(); } }, 'Undo');
      const area = h('div', { class: 'swipe' }, h('div', { class: 'row' }, score, best), board,
        h('div', { class: 'row' }, undo, h('button', { class: 'btn', onclick: () => s.over || !s.score ? fresh() : dialog({ title: 'Start over?', buttons: [{ label: 'New game', go: 1, run: fresh }, { label: 'Keep playing' }] }) }, 'New game')));
      root.append(area);
      const pos = i => 2.4 + i * 24.4 + '%';
      const place = (e, t) => { e.style.left = pos(t.i % 4); e.style.top = pos(t.i >> 2); };
      function draw(t, cls) {
        const e = h('div', { class: 'tile ' + (cls || '') }, String(t.v));
        e.style.background = COL[t.v] || '#7a2bc4'; e.style.color = DARK.has(t.v) || t.v > 2048 ? '#fff' : '#23262d';
        if (t.v > 999) e.style.fontSize = 'calc(var(--bw)*.07)'; if (t.v > 9999) e.style.fontSize = 'calc(var(--bw)*.055)';
        place(e, t); board.append(e); els.set(t.id, e);
      }
      function redraw() {
        board.replaceChildren(...Array.from({ length: 16 }, (_, i) => { const e = h('div', { class: 'cell' }); place(e, { i }); return e; }));
        els.clear(); s.tiles.forEach(t => draw(t)); info();
      }
      function info() { score.set(s.score); const b = Math.max(api.pref('best', 0), s.score); api.setPref('best', b); best.set(b); undo.disabled = !s.prev; }
      const store = () => api.save(s);
      function add() {
        const free = [...Array(16).keys()].filter(i => !s.tiles.some(t => t.i === i));
        const t = { id: uid++, v: Math.random() < .9 ? 2 : 4, i: free[rnd(free.length)] }; s.tiles.push(t); return t;
      }
      function fresh() { finish(); s = { tiles: [], score: 0, won: 0, over: 0, prev: null }; add(); add(); redraw(); store(); }
      function finish() { if (settle) { clearTimeout(settle.t); settle.f(); settle = null; } }
      const stuck = () => s.tiles.length === 16 && !s.tiles.some(t => s.tiles.some(u => u !== t && u.v === t.v && (u.i === t.i + 4 || (u.i === t.i + 1 && u.i % 4))));
      function move(d) {
        if (s.over || document.querySelector('.veil')) return;
        finish();
        const at = Array(16).fill(null); s.tiles.forEach(t => at[t.i] = t);
        const before = { tiles: s.tiles.map(t => ({ ...t })), score: s.score, won: s.won, over: 0 };
        const next = [], gone = [], born = []; let moved = false;
        for (let line = 0; line < 4; line++) {
          const idx = [0, 1, 2, 3].map(k => d === 'l' ? line * 4 + k : d === 'r' ? line * 4 + 3 - k : d === 'u' ? k * 4 + line : (3 - k) * 4 + line);
          let to = 0, last = null;
          for (const i of idx) {
            const t = at[i]; if (!t) continue;
            if (last && last.v === t.v) {
              t.i = last.i; gone.push(last, t); next.splice(next.indexOf(last), 1);
              const m = { id: uid++, v: t.v * 2, i: t.i }; next.push(m); born.push(m); s.score += m.v; last = null; moved = true;
            } else { if (t.i !== idx[to]) { t.i = idx[to]; moved = true; } next.push(t); last = t; to++; }
          }
        }
        if (!moved) return;
        [...next, ...gone].forEach(t => els.has(t.id) && place(els.get(t.id), t));
        s.tiles = next; s.prev = before; const extra = add();
        if (stuck()) s.over = 1;
        born.length ? Sound.play('merge', Math.log2(Math.max(...born.map(t => t.v)))) : Sound.play('slide');
        info(); store();
        const f = () => { gone.forEach(t => { els.get(t.id)?.remove(); els.delete(t.id); }); born.forEach(t => draw(t, 'new')); draw(extra, 'new'); };
        settle = { f, t: setTimeout(() => { settle = null; f(); after(); }, Motion ? 110 : 0) };
      }
      function after() {
        if (!s.won && s.tiles.some(t => t.v >= 2048)) { s.won = 1; store(); Sound.play('win'); dialog({ title: 'You made 2048!', buttons: [{ label: 'Keep going', go: 1 }, { label: 'New game', run: fresh }] }); }
        else if (s.over) { Sound.play('lose'); over(); }
      }
      const over = () => dialog({ title: 'No moves left', text: 'You scored ' + s.score + '.', buttons: [{ label: 'New game', go: 1, run: fresh }, { label: 'Undo last move', run: () => undo.click() }] });
      s = api.load();
      if (s) { uid = 1 + Math.max(...s.tiles.map(t => t.id), ...(s.prev ? s.prev.tiles.map(t => t.id) : [])); redraw(); if (s.over) over(); } else fresh();
      const off = onSwipe(area, move);
      return () => { finish(); off(); };
    }
  });
}
