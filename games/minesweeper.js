'use strict';
{
  const LV = { easy: [8, 10, 10], medium: [9, 13, 19], hard: [10, 15, 30] };
  const FLAG = '<svg viewBox="0 0 20 20"><path d="M5 2v16" stroke="#23262d" stroke-width="2.5" stroke-linecap="round"/><path d="M6 2.5 17 7 6 11.500z" fill="#d3261b"/></svg>';
  const MINE = '<svg viewBox="0 0 20 20"><path d="M10 1v18M1 10h18M3.700 3.700l12.600 12.600M16.300 3.700 3.700 16.300" stroke="#23262d" stroke-width="2"/><circle cx="10" cy="10" r="6" fill="#23262d"/><circle cx="8" cy="8" r="1.600" fill="#fff"/></svg>';
  const NUM = ['', '#1260c4', '#16794c', '#d3261b', '#5b2a9d', '#8a3a12', '#0b6f7d', '#23262d', '#5a6070'];
  Games.push({
    id: 'mines', name: 'Minesweeper', color: '#c62f26',
    icon: '<svg viewBox="0 0 120 78"><path d="M60 5v68M26 39h68M36 15l48 48M84 15 36 63" stroke="#23262d" stroke-width="7" stroke-linecap="round"/><circle cx="60" cy="39" r="23" fill="#23262d"/><circle cx="52" cy="31" r="6" fill="#fff"/></svg>',
    tag: () => { const b = Store.get('mines.best', {}); return b.easy ? 'Best easy ' + clock(b.easy) : 'Your first tap is safe'; },
    help: ['A number tells you how many mines touch that square. Open every square that has no mine.', 'Hold a square to put a flag on it, or tap the Flag button and then tap squares.', 'Tap a number that already has all its flags to open the squares around it.'],
    mount(root, api) {
      let s, flagging = false, hold = null, held = false, cells = [];
      const mines = stat('Mines left'), time = stat('Time'), best = stat('Best');
      const board = h('div', { class: 'mines' });
      const fb = h('button', { class: 'btn', onclick() { flagging = !flagging; mode(); } });
      const mode = () => { fb.classList.toggle('on', flagging); fb.textContent = flagging ? 'Placing flags' : 'Flag'; };
      const sg = seg([['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']], api.load()?.lv || 'easy', l => fresh(l));
      root.append(h('div', { class: 'row' }, mines, time, best), board, h('div', { class: 'row' }, fb, h('button', { class: 'btn', onclick: () => fresh(s.lv) }, 'New game')), h('div', { class: 'row' }, sg));
      const near = i => { const r = []; for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) { const c = i % s.w + x, q = (i / s.w | 0) + y; if ((x || y) && c >= 0 && c < s.w && q >= 0 && q < s.h) r.push(q * s.w + c); } return r; };
      const count = i => near(i).filter(j => s.mine[j]).length;
      const store = () => api.save(s);
      function fresh(lv) { const [w, hh, m] = LV[lv]; const z = () => Array(w * hh).fill(0); s = { lv, w, h: hh, m, mine: z(), open: z(), flag: z(), on: 0, over: 0, t: 0, hit: -1 }; build(); store(); }
      function build() { board.style.gridTemplateColumns = `repeat(${s.w},1fr)`; cells = s.mine.map((_, i) => h('button', { 'data-i': i })); board.replaceChildren(...cells); draw(); }
      function draw() {
        cells.forEach((c, i) => {
          const o = s.open[i], bare = s.over && s.mine[i], n = o && !s.mine[i] ? count(i) : 0;
          c.className = (o || bare ? 'open' : '') + (s.hit === i ? ' boom' : '');
          c.innerHTML = bare && s.over !== 2 ? MINE : s.flag[i] ? FLAG : n || ''; c.style.color = NUM[n];
          c.setAttribute('aria-label', `Row ${(i / s.w | 0) + 1} column ${i % s.w + 1}, ` + (o ? n || 'clear' : s.flag[i] ? 'flag' : 'covered'));
        });
        mines.set(s.m - s.flag.filter(Boolean).length); time.set(clock(s.t)); const b = api.pref('best', {})[s.lv]; best.set(b ? clock(b) : '–');
      }
      function reveal(i) {
        const todo = [i];
        while (todo.length) { const j = todo.pop(); if (s.open[j] || s.flag[j]) continue; s.open[j] = 1; if (s.mine[j]) { s.over = 1; s.hit = j; return; } if (!count(j)) todo.push(...near(j)); }
      }
      function flag(i) { if (s.over || s.open[i]) return; s.flag[i] ^= 1; Sound.play('pick'); draw(); store(); }
      function tap(i) {
        if (s.over) return;
        if (s.open[i]) { if (count(i) && near(i).filter(j => s.flag[j]).length === count(i)) near(i).forEach(j => s.over || reveal(j)); }
        else if (flagging) return flag(i);
        else if (s.flag[i]) return;
        else {
          if (!s.on) { const safe = new Set([i, ...near(i)]); shuffle([...s.mine.keys()].filter(j => !safe.has(j))).slice(0, s.m).forEach(j => s.mine[j] = 1); s.on = 1; }
          reveal(i);
        }
        if (!s.over && s.open.filter(Boolean).length === s.w * s.h - s.m) {
          s.over = 2; s.flag = s.mine.slice(); s.t = Math.max(1, s.t);
          const b = api.pref('best', {}); if (!b[s.lv] || s.t < b[s.lv]) { b[s.lv] = s.t; api.setPref('best', b); }
        }
        draw(); store();
        s.over ? Sound.play(s.over === 2 ? 'win' : 'boom') : Sound.play('place');
        if (s.over) end();
      }
      function end() { const lv = s; setTimeout(() => { if (s !== lv || !board.isConnected) return; dialog({ title: s.over === 2 ? 'All clear!' : 'Boom!', text: s.over === 2 ? 'Finished in ' + clock(s.t) + '.' : 'That was a mine.', buttons: [{ label: 'New game', go: 1, run: () => fresh(s.lv) }, { label: 'Look at the board' }] }); }, 500); }
      const idx = e => { const b = e.target.closest('[data-i]'); return b ? +b.dataset.i : -1; };
      let from = null;
      board.addEventListener('pointerdown', e => { const i = idx(e); held = false; clearTimeout(hold); from = [e.clientX, e.clientY]; if (i >= 0) hold = setTimeout(() => { held = true; flag(i); }, 380); });
      board.addEventListener('pointermove', e => { if (from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 14) clearTimeout(hold); });
      for (const t of ['pointerup', 'pointercancel', 'pointerleave']) board.addEventListener(t, () => clearTimeout(hold));
      board.addEventListener('click', e => { const i = idx(e); if (held) held = false; else if (i >= 0) tap(i); });
      board.addEventListener('contextmenu', e => e.preventDefault());
      mode(); s = api.load(); s ? build() : fresh('easy');
      const tick = setInterval(() => { if (!s.on || s.over || document.hidden || document.querySelector('.veil')) return; s.t++; time.set(clock(s.t)); if (s.t % 5 === 0) store(); }, 1000);
      return () => { clearInterval(tick); clearTimeout(hold); store(); };
    }
  });
}
