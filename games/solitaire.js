'use strict';
{
  const SUIT = ['M50 4C40 24 8 40 8 62c0 20 24 26 36 12-1 10-5 16-12 22h36c-7-6-11-12-12-22 12 14 36 8 36-12C92 40 60 24 50 4z', 'M50 94C20 68 6 50 6 31 6 6 38 0 50 24 62 0 94 6 94 31c0 19-14 37-44 63z',
    'M50 4a21 21 0 0 0-17 33C10 32 2 72 26 78c9 2 15-3 19-9-1 13-6 20-13 27h36c-7-7-12-14-13-27 4 6 10 11 19 9 24-6 16-46-7-41A21 21 0 0 0 50 4z', 'M50 2 88 50 50 98 12 50z'];
  const suit = (i, c) => `<svg class="${c || ''}" viewBox="0 0 100 100"><path fill="currentColor" d="${SUIT[i]}"/></svg>`;
  const RANK = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const r = c => c % 13, su = c => c / 13 | 0, red = c => su(c) % 2;
  Games.push({
    id: 'solitaire', name: 'Solitaire', color: '#16794c',
    icon: `<svg viewBox="0 0 120 78"><g transform="rotate(-9 45 40)"><rect x="25" y="8" width="42" height="60" rx="6" fill="#fff" stroke="#23262d" stroke-width="2"/><path transform="translate(33 24) scale(.27)" fill="#23262d" d="${SUIT[0]}"/></g><g transform="rotate(9 76 40)"><rect x="55" y="8" width="42" height="60" rx="6" fill="#fff" stroke="#23262d" stroke-width="2"/><path transform="translate(62 24) scale(.28)" fill="#d3261b" d="${SUIT[1]}"/></g></svg>`,
    tag: () => { const w = Store.get('solitaire.wins', 0); return w ? w + (w === 1 ? ' win' : ' wins') : 'Tap a card to move it'; },
    help: ['Build the four suits at the top from Ace up to King.', 'In the columns, stack cards downward in alternating colors. Only a King can go in an empty column.', 'Tap a card and it moves to a good spot by itself, or drag it where you want. Tap the deck to draw.'],
    mount(root, api) {
      let s, W, G, H, drag = null, busy = null;
      const felt = h('div', { class: 'felt' }), els = [];
      const slots = Array.from({ length: 13 }, (_, i) => h('div', { class: 'slot' }));
      for (let i = 0; i < 4; i++) slots[i].innerHTML = suit(i);
      slots[5].innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"><path d="M19 12a7 7 0 1 1-2-5l2 2m0-5v5h-5"/></svg>';
      for (let c = 0; c < 52; c++) els.push(h('div', { class: 'card' + (red(c) ? ' red' : ''), 'data-c': c, html: `<b>${RANK[r(c)]}</b>${suit(su(c), 's1')}${suit(su(c), 's2')}` }));
      felt.append(...slots, ...els);
      const moves = stat('Moves'), wins = stat('Wins');
      const ub = h('button', { class: 'btn', onclick() { if (busy) return; const u = s.undo.pop(); if (u) { Object.assign(s, JSON.parse(u)); s.moves++; draw(); store(); } } }, 'Undo');
      const auto = h('button', { class: 'btn go', onclick: finish }, 'Finish it');
      root.append(h('div', { class: 'row' }, moves, wins), felt, h('div', { class: 'row' }, ub, auto,
        h('button', { class: 'btn', onclick: () => dialog({ title: 'New game', text: 'How many cards should each draw turn over?', buttons: [{ label: 'Draw 1 (easier)', go: 1, run: () => fresh(1) }, { label: 'Draw 3 (harder)', run: () => fresh(3) }, { label: 'Keep playing' }] }) }, 'New game')));
      const core = () => JSON.stringify({ stock: s.stock, waste: s.waste, found: s.found, tab: s.tab });
      const store = () => api.save(s);
      function fresh(n) {
        clearInterval(busy); busy = null;
        const d = shuffle([...Array(52).keys()]);
        s = { draw: n, stock: [], waste: [], found: [[], [], [], []], tab: [], moves: 0, undo: [], won: 0 };
        for (let i = 0; i < 7; i++) { const t = d.splice(0, i + 1); s.tab.push({ up: [t.pop()], down: t }); }
        s.stock = d; draw(); store();
      }
      const colX = i => i * (W + G);
      function draw() {
        const w = felt.clientWidth; if (!w) return;
        G = Math.max(4, w * .014); W = (w - 6 * G) / 7; H = W * 1.42;
        felt.style.setProperty('--rk', W * .42 + 'px');
        const top = H + 14, room = Math.max(250, innerHeight - 300);
        slots.forEach((e, i) => { e.style.width = W + 'px'; e.style.height = H + 'px'; e.style.left = colX(i < 4 ? i : i === 4 ? 4 : i === 5 ? 6 : i - 6) + 'px'; e.style.top = (i < 6 ? 0 : top) + 'px'; });
        slots[4].style.display = 'none';
        let z = 1, tall = 0;
        const put = (c, x, y, up) => { const e = els[c]; e.style.width = W + 'px'; e.style.height = H + 'px'; e._x = x; e._y = y; e.style.transform = `translate(${x}px,${y}px)`; e.style.zIndex = z++; e.classList.toggle('back', !up); };
        s.found.forEach((f, i) => f.forEach(c => put(c, colX(i), 0, 1)));
        s.stock.forEach(c => put(c, colX(6), 0, 0));
        const shown = Math.min(3, s.waste.length);
        s.waste.forEach((c, i) => { const k = Math.max(0, i - (s.waste.length - shown)); put(c, colX(5) - (shown - 1 - k) * W * .38, 0, 1); });
        s.tab.forEach((t, i) => {
          const n = t.up.length - 1, d = Math.min(H * .15, 12), u = n ? Math.min(H * .43, (room - H - t.down.length * d) / n) : 0; let y = top;
          t.down.forEach(c => { put(c, colX(i), y, 0); y += d; });
          t.up.forEach((c, k) => { put(c, colX(i), y, 1); if (k < n) y += u; });
          tall = Math.max(tall, y + H);
        });
        felt.style.height = Math.max(tall, top + H * 2.6) + 4 + 'px';
        moves.set(s.moves); wins.set(api.pref('wins', 0)); ub.disabled = !s.undo.length;
        auto.style.display = !s.won && s.tab.every(t => !t.down.length) && !s.stock.length && s.waste.length < 2 && !busy ? '' : 'none';
      }
      const step = f => { s.undo.push(core()); if (s.undo.length > 80) s.undo.shift(); f(); s.moves++; s.tab.forEach(t => { if (!t.up.length && t.down.length) t.up.push(t.down.pop()); }); draw(); store(); };
      const okF = (c, i) => su(c) === i && s.found[i].length === r(c);
      const okT = (c, i) => { const t = s.tab[i]; return t.up.length ? red(t.up.at(-1)) !== red(c) && r(t.up.at(-1)) === r(c) + 1 : !t.down.length && r(c) === 12; };
      function find(c) {
        if (s.stock.includes(c)) return { k: 's' };
        if (s.waste.at(-1) === c) return { k: 'w', run: [c] };
        for (let i = 0; i < 4; i++) if (s.found[i].at(-1) === c) return { k: 'f', i, run: [c] };
        for (let i = 0; i < 7; i++) { const j = s.tab[i].up.indexOf(c); if (j >= 0) return { k: 't', i, j, run: s.tab[i].up.slice(j) }; }
        return null;
      }
      const cut = o => o.k === 'w' ? s.waste.pop() : o.k === 'f' ? s.found[o.i].pop() : s.tab[o.i].up.splice(o.j);
      const toF = (o, i) => (Sound.play('good'), step)(() => { cut(o); s.found[i].push(o.run[0]); }), toT = (o, i) => (Sound.play('card'), step)(() => { cut(o); s.tab[i].up.push(...o.run); });
      function deal() {
        if (!s.stock.length && !s.waste.length) return; Sound.play('card');
        step(() => { if (s.stock.length) for (let i = 0; i < s.draw && s.stock.length; i++) s.waste.push(s.stock.pop()); else { s.stock = s.waste.reverse(); s.waste = []; } });
      }
      function tap(c, o) {
        const f = su(c);
        if (o.k !== 'f' && o.run.length === 1 && okF(c, f)) { toF(o, f); return won(); }
        // Joining cards beats using up an empty column; moving a King between empty columns does nothing.
        const t = [0, 1, 2, 3, 4, 5, 6].filter(i => !(o.k === 't' && o.i === i) && okT(c, i) && !(r(c) === 12 && o.k === 't' && !o.j && !s.tab[o.i].down.length));
        if (t.length) return toT(o, t[0]);
        Sound.play('bad'); o.run.forEach(x => { const e = els[x]; e.classList.remove('shake'); void e.offsetWidth; e.classList.add('shake'); });
      }
      function won() {
        if (s.won || s.found.some(f => f.length < 13)) return;
        s.won = 1; api.setPref('wins', api.pref('wins', 0) + 1); draw(); store(); Sound.play('win', 0, .15);
        dialog({ title: 'You won!', text: 'It took ' + s.moves + ' moves.', buttons: [{ label: 'New game', go: 1, run: () => fresh(s.draw) }] });
      }
      function finish() {
        busy = setInterval(() => {
          const c = [...s.tab.map(t => t.up.at(-1)), s.waste.at(-1)].find(c => c != null && okF(c, su(c)));
          if (c == null) { clearInterval(busy); busy = null; draw(); return won(); }
          toF(find(c), su(c));
        }, 70);
        draw();
      }
      felt.addEventListener('pointerdown', e => {
        if (busy || drag || s.won) return;
        const b = felt.getBoundingClientRect(), el = e.target.closest('.card');
        const c = el ? +el.dataset.c : -1, o = el && find(c);
        if (!el && e.clientX - b.left > colX(6) - G && e.clientY - b.top < H || o && o.k === 's') return deal();
        if (!o) return;
        drag = { id: e.pointerId, c, o, x: e.clientX, y: e.clientY, on: false }; try { felt.setPointerCapture(e.pointerId); } catch { }
      });
      felt.addEventListener('pointermove', e => {
        if (!drag || e.pointerId !== drag.id) return;
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (!drag.on && Math.hypot(dx, dy) < 9) return;
        drag.on = true;
        drag.o.run.forEach((c, k) => { const q = els[c]; q.classList.add('drag'); q.style.zIndex = 200 + k; q.style.transform = `translate(${q._x + dx}px,${q._y + dy}px)`; });
        drag.dx = dx; drag.dy = dy;
      });
      felt.addEventListener('pointerup', e => {
        if (!drag || e.pointerId !== drag.id) return;
        const d = drag; drag = null;
        if (!d.on) return tap(d.c, d.o);
        d.o.run.forEach(c => els[c].classList.remove('drag'));
        const q = els[d.c], col = Math.round((q._x + d.dx) / (W + G)), y = q._y + d.dy;
        if (y < H * .7) { const f = su(d.c); if (col < 5 && d.o.k !== 'f' && d.o.run.length === 1 && okF(d.c, f)) { toF(d.o, f); return won(); } }
        else {
          const near = [col, (q._x + d.dx) / (W + G) > col ? col + 1 : col - 1].find(i => i >= 0 && i < 7 && !(d.o.k === 't' && d.o.i === i) && okT(d.c, i));
          if (near != null) return toT(d.o, near);
        }
        draw();
      });
      felt.addEventListener('pointercancel', () => { if (drag) { drag.o.run.forEach(c => els[c].classList.remove('drag')); drag = null; draw(); } });
      addEventListener('resize', draw);
      s = api.load(); if (!s || s.won) fresh(s ? s.draw : 1); else draw();
      return () => { clearInterval(busy); removeEventListener('resize', draw); };
    }
  });
}
