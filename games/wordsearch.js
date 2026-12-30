'use strict';
{
  const THEMES = {
    Animals: 'bear camel cobra crab deer duck eagle fox frog goat horse koala lion llama monkey moose mouse otter owl panda pig rabbit shark sheep skunk snail tiger turtle whale wolf zebra',
    Food: 'apple bacon bagel banana bread burger butter carrot cheese cherry cookie donut fries grape honey lemon mango melon muffin noodle olive onion orange pasta peach pizza potato salad soup taco waffle',
    Travel: 'airport beach bridge bus camera canoe city desert ferry forest hotel island jeep lake luggage map motel museum ocean park passport plane road river snacks sunset taxi tent ticket train tunnel van',
    Space: 'alien asteroid astronaut comet cosmos crater earth eclipse galaxy gravity jupiter launch mars mercury meteor moon neptune nova orbit planet pluto rocket rover saturn sky star sun telescope uranus venus',
    Sports: 'archery baseball bowling boxing coach cricket cycling diving fencing football goal golf gymnast hockey judo medal net racket referee rugby running skating skiing soccer surfing swimming team tennis trophy whistle',
    'At school': 'art book bus chair chalk class clock crayon desk eraser folder friend glue grade history homework library lunch marker math music notebook paper pencil principal quiz reading recess ruler science student teacher'
  };
  const N = 10, DIRS = { easy: [[1, 0], [0, 1]], medium: [[1, 0], [0, 1], [1, 1], [1, -1]], hard: [[1, 0], [0, 1], [1, 1], [1, -1], [-1, 0], [0, -1], [-1, -1], [-1, 1]] };
  function make(theme, lv) {
    const all = THEMES[theme].split(' ').map(w => w.toUpperCase()).filter(w => w.length <= N);
    for (; ;) {
      const words = []; for (const w of shuffle(all.slice())) if (words.length < 8 && !words.some(x => x.includes(w) || w.includes(x))) words.push(w);
      const g = Array(N * N).fill(''); let ok = true;
      for (const w of words.slice().sort((a, b) => b.length - a.length)) {
        let done = false;
        for (let n = 0; n < 200 && !done; n++) {
          const d = DIRS[lv][rnd(DIRS[lv].length)], x = rnd(N), y = rnd(N), ex = x + d[0] * (w.length - 1), ey = y + d[1] * (w.length - 1); if (ex < 0 || ey < 0 || ex >= N || ey >= N) continue;
          const c = [...w].map((_, k) => (y + d[1] * k) * N + x + d[0] * k); if (c.some((i, k) => g[i] && g[i] !== w[k])) continue;
          c.forEach((i, k) => g[i] = w[k]); done = true;
        }
        if (!done) { ok = false; break; }
      }
      if (!ok) continue;
      const fill = 'BCDEGHLMNOPRTWY'; // leaves out letters that tend to spell rude words by accident
      return { g: g.map(c => c || fill[rnd(fill.length)]).join(''), words };
    }
  }
  // Cells on the straight line between two cells, or null if they are not lined up.
  function line(a, b) { const dx = b % N - a % N, dy = (b / N | 0) - (a / N | 0), n = Math.max(Math.abs(dx), Math.abs(dy)); if (dx && dy && Math.abs(dx) !== Math.abs(dy)) return null; return Array.from({ length: n + 1 }, (_, k) => a + Math.sign(dx) * k + Math.sign(dy) * k * N); }
  window.WordSearch = { make, line, THEMES };
  const COL = ['#ffd21f', '#8fd9f5', '#ffb3a7', '#a9ecbf', '#e0bff8', '#ffc58f', '#c9d6ff', '#f5b8dc'];
  Games.push({
    id: 'search', name: 'Word Search', color: '#0d7c80',
    icon: '<svg viewBox="0 0 120 78"><rect x="21" y="3" width="78" height="72" rx="8" fill="#fff"/><path d="M36 17l48 44" stroke="#ffd21f" stroke-width="17" stroke-linecap="round"/><g fill="#23262d" font-family="ui-rounded,system-ui" font-weight="800" font-size="17" text-anchor="middle"><text x="36" y="23">F</text><text x="60" y="23">R</text><text x="84" y="23">M</text><text x="36" y="45">T</text><text x="60" y="45">U</text><text x="84" y="45">E</text><text x="36" y="67">B</text><text x="60" y="67">O</text><text x="84" y="67">N</text></g></svg>',
    tag: () => { const s = Store.get('search'); return s && s.found.length < s.words.length ? 'Continue puzzle' : 'Six themes'; },
    help: ['Find every word in the list. Drag your finger along a word to mark it.', 'On a bumpy road, you can tap the first letter and then the last letter instead.', 'Easy words go across and down. Medium adds diagonals, and Hard adds backward words.'],
    mount(root, api) {
      let s, a = -1, drag = null;
      const left = stat('Left'), time = stat('Time'), theme = stat('Theme'), g = h('div', { class: 'board search' }), list = h('div', { class: 'words' });
      root.append(h('div', { class: 'row' }, theme, left, time), g, list, h('div', { class: 'row' }, h('button', { class: 'btn', onclick: hint }, 'Hint'), h('button', { class: 'btn', onclick: () => choose(true) }, 'New puzzle')));
      const save = () => api.save(s), P = i => [i % N * 10 + 5, (i / N | 0) * 10 + 5];
      const bar = (i, j, c, w) => { const [x, y] = P(i), [p, q] = P(j); return `<path d="M${x} ${y}L${p + .01} ${q}" stroke="${c}" stroke-width="${w || 8}" stroke-linecap="round"/>`; };
      function draw(live) {
        g.innerHTML = `<svg viewBox="0 0 100 100" role="img" aria-label="Letter grid">${s.found.map((f, k) => bar(f.a, f.b, COL[k % 8])).join('')}${s.hint != null ? `<circle cx="${P(s.hint)[0]}" cy="${P(s.hint)[1]}" r="4.300" fill="none" stroke="#e0342b" stroke-width="1"/>` : ''}${live ? bar(live[0], live[1], 'rgba(18,96,196,.35)') : ''}${[...s.g].map((c, i) => `<text x="${P(i)[0]}" y="${P(i)[1] + 2.200}">${c}</text>`).join('')}</svg>`;
        list.replaceChildren(...s.words.map(w => h('span', { class: s.found.some(f => f.w === w) ? 'got' : '' }, w)));
        left.set(s.words.length - s.found.length); time.set(clock(s.t)); theme.set(s.theme);
      }
      const at = e => { const r = g.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * N), y = Math.floor((e.clientY - r.top) / r.height * N); return x < 0 || y < 0 || x >= N || y >= N ? -1 : y * N + x; };
      // Bends a wobbly drag to the nearest of the eight directions.
      function snap(i, e) { const r = g.getBoundingClientRect(), cw = r.width / N, dx = (e.clientX - r.left) / cw - (i % N + .5), dy = (e.clientY - r.top) / cw - ((i / N | 0) + .5), k = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)), ux = Math.round(Math.cos(k * Math.PI / 4)), uy = Math.round(Math.sin(k * Math.PI / 4)); let n = Math.round(Math.max(Math.abs(dx), Math.abs(dy))), x = i % N, y = i / N | 0; while (n-- > 0 && x + ux >= 0 && x + ux < N && y + uy >= 0 && y + uy < N) { x += ux; y += uy; } return y * N + x; }
      function mark(i, j) {
        const c = line(i, j); if (!c) return false; const t = c.map(k => s.g[k]).join(''), r = [...t].reverse().join(''), w = s.words.find(w => (w === t || w === r) && !s.found.some(f => f.w === w)); if (!w) return false;
        s.found.push({ w, a: i, b: j }); Sound.play(s.found.length === s.words.length ? 'win' : 'great'); s.hint = null; save(); draw();
        if (s.found.length === s.words.length) dialog({ title: 'All found!', text: 'Finished in ' + clock(s.t) + '.', buttons: [{ label: 'New puzzle', go: 1, run: () => choose() }, { label: 'Look at it' }] });
        return true;
      }
      g.addEventListener('pointerdown', e => { const i = at(e); if (i < 0 || drag) return; drag = { id: e.pointerId, i, j: i }; try { g.setPointerCapture(e.pointerId); } catch { } draw([a >= 0 ? a : i, a >= 0 ? a : i]); });
      g.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; const j = snap(drag.i, e); if (j !== drag.j) { drag.j = j; draw([drag.i, j]); } });
      g.addEventListener('pointerup', e => {
        if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null;
        if (d.i !== d.j) { a = -1; if (!mark(d.i, d.j)) draw(); }
        else if (a >= 0 && a !== d.i && mark(a, d.i)) a = -1;
        else { a = a === d.i ? -1 : d.i; draw(a >= 0 ? [a, a] : null); }
      });
      g.addEventListener('pointercancel', () => { drag = null; draw(); });
      function hint() {
        const w = s.words.find(w => !s.found.some(f => f.w === w)); if (!w) return;
        for (let i = 0; i < 100; i++) for (const d of DIRS.hard) { const x = i % N + d[0] * (w.length - 1), y = (i / N | 0) + d[1] * (w.length - 1); if (x < 0 || y < 0 || x >= N || y >= N) continue; if (line(i, y * N + x).map(k => s.g[k]).join('') === w) { s.hint = i; draw(); return toast(w + ' starts at the red circle'); } }
      }
      function choose(cancel) {
        const o = api.pref('setup', { theme: 'Animals', lv: 'easy' });
        const chips = h('div', { class: 'chips' }, Object.keys(THEMES).map(k => h('button', { class: 'btn' + (k === o.theme ? ' on' : ''), onclick(e) { o.theme = k; [...chips.children].forEach(b => b.classList.toggle('on', b === e.currentTarget)); } }, k)));
        dialog({ title: 'New puzzle', body: h('div', { style: 'display:grid;gap:12px;color:#fff' }, chips, seg([['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']], o.lv, v => o.lv = v)), buttons: [{ label: 'Start', go: 1, run: () => { api.setPref('setup', o); fresh(o); } }, ...(cancel ? [{ label: 'Keep this one' }] : [])] });
      }
      function fresh(o) { s = { ...make(o.theme, o.lv), theme: o.theme, found: [], t: 0, hint: null }; a = -1; save(); draw(); }
      s = api.load(); if (!s) fresh({ theme: 'Animals', lv: 'easy' }); else { draw(); if (s.found.length === s.words.length) choose(true); }
      const tick = setInterval(() => { if (document.hidden || document.querySelector('.veil') || s.found.length === s.words.length) return; s.t++; time.set(clock(s.t)); if (s.t % 5 === 0) save(); }, 1000);
      return () => { clearInterval(tick); save(); };
    }
  });
}
