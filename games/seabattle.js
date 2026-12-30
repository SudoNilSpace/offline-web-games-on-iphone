'use strict';
{
  // shots[i] = what side i fired at the other fleet: 0 nothing, 1 miss, 2 hit, 3 part of a sunk ship.
  const N = 8, FLEET = [4, 3, 3, 2, 2], XY = c => [c % N, c / N | 0];
  const cellsOf = p => Array.from({ length: p.l }, (_, k) => (p.y + (p.v ? k : 0)) * N + p.x + (p.v ? 0 : k));
  const inside = p => p.x >= 0 && p.y >= 0 && p.x + (p.v ? 1 : p.l) <= N && p.y + (p.v ? p.l : 1) <= N;
  const clear = (f, p, skip) => { const c = cellsOf(p); return !f.some((q, i) => i !== skip && cellsOf(q).some(x => c.includes(x))); };
  function randomFleet() { const f = []; for (const l of FLEET) for (; ;) { const p = { x: rnd(N), y: rnd(N), l, v: rnd(2) }; if (inside(p) && clear(f, p, -1)) { f.push(p); break; } } return f; }
  function fire(fleet, shots, c) {
    const p = fleet.find(q => cellsOf(q).includes(c)); if (!p) { shots[c] = 1; return 'miss'; }
    shots[c] = 2; if (!cellsOf(p).every(x => shots[x])) return 'hit';
    cellsOf(p).forEach(x => shots[x] = 3); return fleet.every(q => cellsOf(q).every(x => shots[x] === 3)) ? 'win' : 'sunk';
  }
  // The phone only sees its own shots and which ship lengths are left, never your fleet.
  function aim(shots, left, lv) {
    const open = shots.map((v, i) => v ? -1 : i).filter(i => i >= 0), hits = shots.map((v, i) => v === 2 ? i : -1).filter(i => i >= 0);
    if (lv === 'easy' && Math.random() < .5 || lv !== 'hard' && !hits.length) return open[rnd(open.length)];
    const w = Array(64).fill(0);
    for (const l of left) for (const v of [0, 1]) for (let i = 0; i < 64; i++) {
      const p = { x: i % N, y: i / N | 0, l, v }; if (!inside(p)) continue; const c = cellsOf(p); if (c.some(x => shots[x] === 1 || shots[x] === 3)) continue;
      const k = c.filter(x => shots[x] === 2).length; c.forEach(x => { if (!shots[x]) w[x] += k ? 100 ** k : 1; });
    }
    const top = Math.max(...open.map(i => w[i])); const best = open.filter(i => w[i] === top); return best[rnd(best.length)];
  }
  window.SeaBattle = { randomFleet, fire, aim, cellsOf, inside, clear, FLEET };
  const leftOf = (fleet, shots) => fleet.filter(p => shots[cellsOf(p)[0]] !== 3).map(p => p.l);
  const G = {
    id: 'sea', name: 'Sea Battle', color: '#174a7c', duel: 1, tag: () => { const s = Store.get('sea'); return s && s.phase !== 'done' ? 'Continue game' : 'Find the hidden ships'; },
    icon: '<svg viewBox="0 0 120 78"><path d="M18 46h84l-10 18H30z" fill="#fff"/><path d="M38 46V34h18v12zm24 0V26h20v20z" fill="#c3d3e3"/><path d="M70 26V12h5v14zM40 38H22v-4h18z" fill="#fff"/><path d="M75 12h14l-4 4 4 4H75z" fill="#ff5a4d"/><path d="M6 66q9-8 18 0t18 0 18 0 18 0 18 0 18 0v12H6z" fill="#49c3ee"/><g fill="#174a7c"><circle cx="42" cy="54" r="2.5"/><circle cx="54" cy="54" r="2.5"/><circle cx="66" cy="54" r="2.5"/><circle cx="78" cy="54" r="2.5"/></g></svg>',
    help: ['Goal: find and sink all five of the other side\'s ships before they sink yours.', 'First, hide your ships. Drag a ship to move it, or tap it twice to turn it. Shuffle gives you a new layout.', 'On your turn, tap a square on their sea. A red burst is a hit and a white ring is a miss. A hit lets you shoot again; a miss ends your turn.', 'With two people, the screen hides everything between turns so you can pass the phone without giving away your ships.'],
    mount(root, api) {
      let s, timer = null, sel = -1;
      const stop = () => { clearTimeout(timer); timer = null; }, save = () => api.save(s), two = () => s.mode === 'two', who = i => two() ? 'Player ' + (i + 1) : i ? 'Phone' : 'You';
      const tally = () => api.pref('wins.' + s.mode, [0, 0]);
      function setup() {
        stop(); s = null; api.save(null);
        const o = api.pref('setup', { mode: 'two', lv: 'medium' }), lv = h('div', {}, h('h2', {}, 'How tough is the phone?'), seg([['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']], o.lv, v => o.lv = v)), show = () => lv.style.display = o.mode === 'two' ? 'none' : ''; show();
        root.replaceChildren(h('div', { class: 'setup' }, h('div', { class: 'big', style: '--c:' + G.color, html: G.icon }), h('div', {}, h('h2', {}, 'Who is playing?'), seg([['two', 'Two people'], ['ai', 'Me vs phone']], o.mode, v => { o.mode = v; show(); })), lv,
          h('button', { class: 'btn go', onclick() { api.setPref('setup', o); begin(o); } }, 'Start'), h('button', { class: 'btn', onclick: () => rules(G) }, 'How to play')));
      }
      function begin(o) { stop(); s = { mode: o.mode, lv: o.lv, fleet: [randomFleet(), randomFleet()], shots: [Array(64).fill(0), Array(64).fill(0)], t: 0, phase: 'place', last: [], msg: '' }; save(); two() ? pass() : place(); }
      // Covers everything secret until the right person has the phone.
      function pass() {
        stop(); root.replaceChildren(h('div', { class: 'pass' }, h('div', { html: G.icon }), h('h2', {}, `Pass the phone to ${who(s.t)}`), h('p', {}, s.phase === 'place' ? `${who(1 - s.t)}, look away while the ships are hidden.` : `${who(1 - s.t)}, no peeking!`),
          h('button', { class: 'btn go', onclick: () => s.phase === 'place' ? place() : turn() }, `I'm ${who(s.t)}`)));
      }
      const hull = (p, cls) => h('i', { class: 'hull ' + (cls || ''), style: `left:${p.x * 12.5}%;top:${p.y * 12.5}%;width:${(p.v ? 1 : p.l) * 12.5}%;height:${(p.v ? p.l : 1) * 12.5}%` });
      function sea(fleet, shots, o) {
        const g = h('div', { class: 'sea ' + (o.cls || '') }, fleet.map((p, i) => (o.all || shots[cellsOf(p)[0]] === 3) && hull(p, (i === o.sel ? 'sel ' : '') + (shots[cellsOf(p)[0]] === 3 ? 'down' : ''))));
        for (let c = 0; c < 64; c++) g.append(h(o.tap ? 'button' : 'div', { class: 'sq' + (o.last?.includes(c) ? ' last' : ''), 'data-q': c, 'aria-label': `Row ${(c / N | 0) + 1} column ${c % N + 1}, ${['not tried', 'miss', 'hit', 'sunk'][shots[c]]}`, onclick: o.tap ? () => o.tap(c) : null }, shots[c] === 1 ? h('i', { class: 'miss' }) : shots[c] > 1 ? h('i', { class: 'hit' }) : null));
        return g;
      }
      function place() {
        const f = s.fleet[s.t]; let drag = null;
        const g = sea(f, Array(64).fill(0), { all: 1, sel, cls: 'place' }), at = e => { const r = g.getBoundingClientRect(); return [Math.floor((e.clientX - r.left) / r.width * N), Math.floor((e.clientY - r.top) / r.height * N)]; };
        g.addEventListener('pointerdown', e => {
          const [x, y] = at(e), i = f.findIndex(p => cellsOf(p).includes(y * N + x));
          if (i < 0) { sel = -1; return place(); }
          drag = { i, id: e.pointerId, x, y, ox: f[i].x, oy: f[i].y, was: sel === i, moved: false, el: g.querySelectorAll('.hull')[i], p: { ...f[i] } }; g.querySelectorAll('.hull').forEach(q => q.classList.toggle('sel', q === drag.el));
          try { g.setPointerCapture(e.pointerId); } catch { }
        });
        g.addEventListener('pointermove', e => {
          if (!drag || e.pointerId !== drag.id) return; const [x, y] = at(e), p = drag.p; if (x !== drag.x || y !== drag.y) drag.moved = true;
          p.x = Math.max(0, Math.min(N - (p.v ? 1 : p.l), drag.ox + x - drag.x)); p.y = Math.max(0, Math.min(N - (p.v ? p.l : 1), drag.oy + y - drag.y));
          drag.el.style.left = p.x * 12.5 + '%'; drag.el.style.top = p.y * 12.5 + '%'; drag.el.classList.toggle('bad', !clear(f, p, drag.i));
        });
        g.addEventListener('pointerup', e => {
          if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; sel = d.i;
          if (d.moved) { if (clear(f, d.p, d.i)) { f[d.i] = d.p; Sound.play('place'); } else toast('Ships can\'t overlap'); }
          else if (d.was) { const p = f[d.i], q = { ...p, v: p.v ? 0 : 1 }; q.x = Math.min(q.x, N - (q.v ? 1 : q.l)); q.y = Math.min(q.y, N - (q.v ? q.l : 1)); if (clear(f, q, d.i)) { f[d.i] = q; Sound.play('pick'); } else toast('No room to turn there'); }
          save(); place();
        });
        g.addEventListener('pointercancel', () => { drag = null; place(); });
        root.replaceChildren(h('p', { class: 'note' }, two() ? who(s.t) + ', hide your ships' : 'Hide your ships'), g, h('p', { class: 'tip' }, 'Drag a ship to move it. Tap it twice to turn it.'),
          h('div', { class: 'row' }, h('button', { class: 'btn', onclick() { s.fleet[s.t] = randomFleet(); sel = -1; save(); place(); } }, 'Shuffle'), h('button', { class: 'btn go', onclick: placed }, 'Ready')));
      }
      function placed() { sel = -1; if (two() && s.t === 0) { s.t = 1; save(); return pass(); } s.t = 0; s.phase = 'turn'; save(); two() ? pass() : turn(); }
      const say = (r, by) => { const n = who(by); return r === 'miss' ? n + ' missed' : r === 'hit' ? (n === 'You' ? 'Hit! Shoot again' : n + ' hit your ship') : r === 'sunk' ? (n === 'You' ? 'You sank a ship! Shoot again' : n + ' sank a ship') : ''; };
      function turn() {
        const me = two() ? s.t : 0, foe = 1 - me, mine = s.phase === 'turn' && s.t === me, over = s.phase === 'done', w = tally();
        const count = i => leftOf(s.fleet[i], s.shots[1 - i]).length, pl = i => h('div', { class: 'pl' + (!over && s.t === i ? ' on' : '') }, h('span', {}, h('b', {}, who(i)), w[i] + (w[i] === 1 ? ' win' : ' wins')), h('em', {}, count(i) + ' left'));
        const msg = over ? s.msg : s.msg || (mine ? 'Tap a square to shoot' : 'Phone is aiming…');
        root.replaceChildren(h('div', { class: 'players' }, pl(0), pl(1)), h('p', { class: 'note', role: 'status' }, msg),
          sea(s.fleet[foe], s.shots[me], { tap: mine ? shoot : () => { }, all: over, cls: mine ? 'live' : '' }),
          s.phase === 'missed' ? h('div', { class: 'row' }, h('button', { class: 'btn go', onclick: swap }, 'Hide my ships and pass')) : null,
          h('div', { class: 'mineRow' }, sea(s.fleet[me], s.shots[foe], { all: 1, cls: 'small', last: s.last }), h('div', {}, h('b', {}, 'Your ships'), h('p', { class: 'tip' }, two() && s.last.length ? 'Outlined squares are where they just shot.' : 'This is what the other side is shooting at.'),
            h('button', { class: 'btn', onclick: () => over ? setup() : dialog({ title: 'Leave this game?', buttons: [{ label: 'New game', go: 1, run: setup }, { label: 'Keep playing' }] }) }, 'New game'))));
        if (!over && !mine && !two()) phone();
      }
      const noise = r => { Sound.play(r === 'miss' ? 'splash' : 'boom'); if (r === 'sunk') Sound.play('great', 0, .25); };
      function shoot(c) {
        const me = s.t; if (s.phase !== 'turn' || s.shots[me][c]) return;
        const r = fire(s.fleet[1 - me], s.shots[me], c), hot = (two() && s.fired) || []; noise(r); s.fired = [...hot, c]; s.msg = two() ? { miss: 'Miss!', hit: 'Hit! Shoot again', sunk: 'You sank a ship! Shoot again', win: '' }[r] : r === 'miss' ? 'You missed' : say(r, 0);
        if (r === 'win') return won(me);
        if (r === 'miss') { if (two()) s.phase = 'missed'; else { s.t = 1; s.last = []; s.fired = []; } }
        save(); turn();
      }
      function swap() { s.last = s.fired || []; s.fired = []; s.t = 1 - s.t; s.phase = 'turn'; s.msg = ''; save(); pass(); }
      function phone() {
        stop(); const g = s; timer = setTimeout(() => {
          if (s !== g) return; const c = aim(s.shots[1], leftOf(s.fleet[0], s.shots[1]), s.lv), r = fire(s.fleet[0], s.shots[1], c); s.last.push(c); noise(r); s.msg = say(r, 1);
          if (r === 'win') return won(1); if (r === 'miss') { s.t = 0; s.msg = 'Phone missed. Your turn'; } save(); turn();
        }, 850);
      }
      function won(i) { const w = tally(); w[i]++; api.setPref('wins.' + s.mode, w); s.phase = 'done'; s.msg = i === 0 && !two() ? 'You sank the whole fleet' : who(i) + ' sank the whole fleet'; s.win = i; save(); turn(); timer = setTimeout(() => { Sound.play(two() || i === 0 ? 'win' : 'lose'); ended(); }, 700); }
      function ended() { dialog({ title: two() ? who(s.win) + ' wins!' : s.win ? 'Phone wins' : 'You win!', text: s.msg + '.', buttons: [{ label: 'Rematch', go: 1, run: () => begin(s) }, { label: 'Change settings', run: setup }, { label: 'Look at the board' }] }); }
      s = api.load();
      if (!s) setup(); else if (s.phase === 'done') { turn(); ended(); } else if (two()) pass(); else s.phase === 'place' ? place() : turn();
      return stop;
    }
  };
  Games.push(G);
}
