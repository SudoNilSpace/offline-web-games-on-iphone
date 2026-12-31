'use strict';
{
  const COL = ['#ef3f36', '#2f7de0', '#ffd21f', '#35b56a', '#a35be0', '#ff8b3d', '#5fd6ee', '#f79ac8', '#e9ebf0'];
  // A shape on every pad, so the game works for color-blind players and with the sound off.
  const MARK = ['<circle cx="10" cy="10" r="5.500"/>', '<path d="M10 4l6.500 11.500h-13z"/>', '<path d="M5 5h10v10H5z"/>', '<path d="M10 3l6 7-6 7-6-7z"/>', '<path d="M8 4h4v4h4v4h-4v4H8v-4H4V8h4z"/>', '<path d="M4 7.500h12v5H4z"/>', '<path d="M10 16C2 10 5 4 10 8c5-4 8 2 0 8z"/>', '<path d="M4 5h12l-6 11z"/>', '<path fill-rule="evenodd" d="M10 4a6 6 0 1 1 0 12 6 6 0 0 1 0-12zm0 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"/>'];
  const NOTE = { 4: [0, 2, 3, 5], 6: [0, 1, 2, 3, 4, 5], 9: [0, 1, 2, 3, 4, 5, 6, 7, 8] };
  const SETS = [
    { name: 'Four pads', text: 'Watch, then repeat.', pads: 4, base: 4 },
    { name: 'Six pads', text: 'More to keep track of.', pads: 6, base: 4 },
    { name: 'Backwards', text: 'Repeat the pattern from last to first.', pads: 4, base: 3, back: 1 },
    { name: 'Nine pads', text: 'A whole wall of colors.', pads: 9, base: 4 },
    { name: 'Mix-up', text: 'The pads swap places before your turn. Remember the colors, not the spots!', pads: 6, base: 3, mix: 1 }];
  const PER = 6, LAST = SETS.length * PER;
  // Level 0 is the endless game.
  const info = lv => { if (!lv) return { pads: 4, goal: Infinity, first: 1, gap: 600, lives: 1 }; const i = (lv - 1) % PER, s = SETS[(lv - 1) / PER | 0], goal = s.base + i; return { ...s, goal, first: Math.max(2, goal - 4), gap: 660 - 45 * i, lives: 3 }; };
  // The next pad, never the same one three times in a row.
  const next = (seq, n) => { for (; ;) { const p = rnd(n); if (seq.at(-1) !== p || seq.at(-2) !== p) return p; } };
  window.SimonSays = { info, next, LAST };
  const stars = n => '★'.repeat(n) + '☆'.repeat(3 - n);
  Games.push({
    id: 'simon', name: 'Simon Says', color: '#0f7f86',
    icon: '<svg viewBox="0 0 120 78"><g stroke="#fff" stroke-width="4" stroke-linejoin="round"><path fill="#ef3f36" d="M57 5v31H26A34 34 0 0 1 57 5z"/><path fill="#8fc4ff" d="M63 5a34 34 0 0 1 31 31H63z"/><path fill="#ffd21f" d="M26 42h31v31a34 34 0 0 1-31-31z"/><path fill="#35b56a" d="M63 42h31a34 34 0 0 1-31 31z"/></g><g stroke="#fff" stroke-width="4" stroke-linecap="round"><path d="M95 10l7-6M101 20l9-3"/></g></svg>',
    tag: () => { const n = (Store.get('simon.stars') || []).length; return n >= LAST ? 'All levels done!' : 'Level ' + (n + 1); },
    help: ['Watch the pads light up, then tap them in the same order. Each round adds one more.', 'There are 30 levels in five sets: four pads, six pads, backwards, nine pads, and a mix-up where the pads swap places.', 'You get three hearts. The more you have left, the more stars you earn. If you miss a pad, you see the pattern again.', '"Show again" replays the pattern once per level. In Endless, one mistake ends the game.'],
    mount(root, api) {
      let s, L, pads = [], pos = 0, turn = false, timer = null, off = null, ui = {};
      const done = () => api.pref('stars', []), later = (f, ms) => { clearTimeout(timer); timer = setTimeout(f, ms); }, save = () => api.save(s);

      function menu() {
        clearTimeout(timer); s = null; turn = false; api.save(null); const d = done(), best = api.pref('best', 0);
        root.replaceChildren(h('div', { class: 'setup' },
          d.length < LAST ? h('button', { class: 'btn go', onclick: () => begin(d.length + 1) }, 'Play level ' + (d.length + 1)) : null,
          h('button', { class: 'btn', onclick: () => begin(0) }, best ? `Endless (best: ${best})` : 'Endless'),
          SETS.map((x, k) => h('div', {}, h('h2', {}, x.name), h('p', { class: 'sm-about' }, x.text), h('div', { class: 'sm-levels' }, Array.from({ length: PER }, (_, i) => {
            const lv = k * PER + i + 1, open = lv <= d.length + 1;
            return h('button', { class: 'sm-lv' + (lv === d.length + 1 ? ' on' : ''), 'aria-label': `Level ${lv}` + (open ? d[lv - 1] ? `, ${d[lv - 1]} stars` : '' : ', locked'), onclick: () => open ? begin(lv) : toast(`Finish level ${d.length + 1} first`) , 'data-lv': lv, 'data-open': open ? 1 : 0 }, h('b', {}, lv), h('small', {}, open ? stars(d[lv - 1] || 0) : '🔒'));
          }))))));
        scrollTo(0, 0);
      }
      function begin(lv) { L = info(lv); s = { lv, seq: [], miss: 0, again: 0 }; while (s.seq.length < L.first) s.seq.push(next(s.seq, L.pads)); save(); board(); show(700); }

      function board() {
        L = info(s.lv); ui = { lv: stat(s.lv ? 'Level' : 'Endless'), len: stat('Pattern'), hearts: stat(s.lv ? 'Hearts' : 'Best'), msg: h('p', { class: 'note', role: 'status' }), dots: h('div', { class: 'sm-dots', 'aria-hidden': 'true' }) };
        pads = Array.from({ length: L.pads }, (_, i) => h('button', { class: 'sm-pad', 'data-q': i, 'aria-label': 'Pad ' + (i + 1), style: 'background:' + COL[i], html: `<svg viewBox="0 0 20 20" fill="rgba(20,22,28,.45)">${MARK[i]}</svg>`, onpointerdown: e => { if (!e.button) tap(i); }, onclick: e => { if (!e.detail) tap(i); } }));
        ui.grid = h('div', { class: 'sm-grid p' + L.pads }, pads);
        ui.again = h('button', { class: 'btn', onclick() { if (!turn || s.again) return; s.again = 1; save(); show(400); } }, 'Show again');
        root.replaceChildren(h('div', { class: 'row' }, ui.lv, ui.len, ui.hearts), ui.msg, ui.grid, ui.dots, h('div', { class: 'row' }, s.lv ? ui.again : null, h('button', { class: 'btn', onclick: menu }, 'Levels')));
        hud(); scrollTo(0, 0);
      }
      function hud() {
        ui.lv.set(s.lv || '∞'); ui.len.set(s.lv ? `${s.seq.length} of ${L.goal}` : s.seq.length); ui.hearts.set(s.lv ? '♥'.repeat(L.lives - s.miss) + '♡'.repeat(s.miss) : api.pref('best', 0)); ui.again.disabled = !turn || !!s.again;
        ui.dots.replaceChildren(...s.seq.map((_, i) => h('i', { class: turn && i < pos ? 'on' : '' }))); ui.grid.classList.toggle('watch', !turn);
      }
      const light = (i, ms) => { clearTimeout(off); pads.forEach(p => p.classList.remove('lit')); pads[i].classList.add('lit'); Sound.play('pad', NOTE[L.pads][i]); off = setTimeout(() => pads[i].classList.remove('lit'), ms); };
      // Plays the pattern. If the rules are open or the phone is locked, it waits and starts from the beginning.
      function show(wait) {
        turn = false; pos = 0; hud(); ui.msg.textContent = 'Watch…'; place(pads.map((_, i) => i)); let i = 0;
        const step = () => {
          if (document.hidden || document.querySelector('.veil')) { i = 0; return later(step, 500); }
          if (i < s.seq.length) { light(s.seq[i++], L.gap * .62); return later(step, L.gap); }
          if (L.mix) { ui.msg.textContent = 'Mix-up!'; Sound.play('slide'); place(shuffle(pads.map((_, i) => i))); return later(ready, 650); } ready();
        };
        later(step, wait);
      }
      function ready() { turn = true; pos = 0; hud(); ui.msg.textContent = L.back ? 'Your turn: last to first!' : 'Your turn!'; }
      // Moves pads to new spots; order[i] is the spot for pad i.
      function place(order) {
        const was = pads.map(p => p.getBoundingClientRect()); pads.forEach((p, i) => p.style.order = order[i]); if (!Motion) return;
        pads.forEach((p, i) => { const r = p.getBoundingClientRect(), dx = was[i].left - r.left, dy = was[i].top - r.top; if (dx || dy) p.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 450, easing: 'ease-in-out' }); });
      }
      function tap(i) {
        if (!turn || document.querySelector('.veil')) return; const want = s.seq[L.back ? s.seq.length - 1 - pos : pos];
        if (i !== want) return wrong(want);
        light(i, 220); pos++; if (pos < s.seq.length) return hud();
        turn = false; hud(); ui.msg.textContent = shuffle(['Nice!', 'Got it!', 'Great!', 'Yes!'])[0];
        if (!s.lv && s.seq.length > api.pref('best', 0)) { api.setPref('best', s.seq.length); hud(); }
        if (s.seq.length >= L.goal) return later(win, 600);
        s.seq.push(next(s.seq, L.pads)); save(); later(() => show(300), 650);
      }
      function wrong(want) {
        turn = false; s.miss++; Sound.play('bad'); const over = s.miss >= L.lives; if (over) api.save(null); else save(); hud(); ui.msg.textContent = over ? 'Out of hearts' : 'Oops! It was this one';
        clearTimeout(off); pads.forEach(p => p.classList.remove('lit')); if (!s.lv) ui.msg.textContent = 'It was this one'; pads[want].classList.add('hint');
        later(() => { pads[want].classList.remove('hint'); over ? lose() : show(500); }, 1100);
      }
      function win() {
        const n = s.lv, got = L.lives - s.miss, d = done().slice(); d[n - 1] = Math.max(d[n - 1] || 0, got); api.setPref('stars', d); api.save(null); Sound.play('win');
        const set = n < LAST && n % PER === 0 ? SETS[n / PER] : null;
        dialog({ title: n === LAST ? 'You finished every level!' : `Level ${n} done!`, body: h('div', { class: 'sm-stars', role: 'img', 'aria-label': got + ' of 3 stars' }, stars(got)), text: set ? `Next set: ${set.name}. ${set.text}` : null, buttons: [n < LAST ? { label: 'Level ' + (n + 1), go: 1, run: () => begin(n + 1) } : { label: 'Try Endless', go: 1, run: () => begin(0) }, ...(got < 3 ? [{ label: 'Play again for more stars', run: () => begin(n) }] : []), { label: 'All levels', run: menu }] });
      }
      function lose() {
        const n = s.lv, len = s.seq.length - 1; Sound.play('lose');
        dialog({ title: n ? 'So close!' : 'Game over', text: n ? `You reached ${s.seq.length} of ${L.goal} on level ${n}.` : `You remembered ${len}. Your best is ${api.pref('best', 0)}.`, buttons: [{ label: 'Try again', go: 1, run: () => begin(n) }, { label: 'All levels', run: menu }] });
      }
      s = api.load(); if (s && s.seq) { board(); show(1000); } else menu();
      return () => { clearTimeout(timer); clearTimeout(off); };
    }
  });
}
