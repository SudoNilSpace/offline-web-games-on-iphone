'use strict';
// Shared frame for every two-sided game: pass-and-play or against the phone, undo, saving and scores.
// A game's state is plain JSON with t = side to move (0 or 1). Moves return a new state.

// Timed alpha-beta search. G needs moves(s), play(s,m), done(s) (score for the side to move, or null) and rate(s).
function think(G, s, level) {
  const ms = level.ms || 700, end = performance.now() + ms; let nodes = 0;
  class Late extends Error { }
  const go = (s, d, a, b) => {
    if (!(++nodes & 255) && performance.now() > end) throw new Late();
    const z = G.done(s); if (z != null) return z > 0 ? z + d : z < 0 ? z - d : 0;
    if (d <= 0) return G.rate(s);
    for (const m of G.moves(s)) {
      const c = G.play(s, m), v = c.t === s.t ? go(c, d - 1, a, b) : -go(c, d - 1, -b, -a);
      if (v >= b) return v; if (v > a) a = v;
    }
    return a;
  };
  let list = shuffle(G.moves(s).slice()).map(m => ({ m, v: 0 }));
  if (list.length === 1) return list[0].m;
  if (Math.random() < (level.slip || 0)) return list[0].m;
  let best = list[0].m;
  try {
    for (let d = 1; d <= level.depth; d++) {
      let a = -1e9; const done = [];
      for (const { m } of list) {
        const c = G.play(s, m), v = c.t === s.t ? go(c, d - 1, a, 1e9) : -go(c, d - 1, -1e9, -a);
        done.push({ m, v }); if (v > a) { a = v; if (d > 1 || done.length === list.length) best = m; }
      }
      done.sort((x, y) => y.v - x.v); list = done; best = list[0].m;
      if (Math.abs(a) > 9e5) break;
    }
  } catch (e) { if (!(e instanceof Late)) throw e; }
  return best;
}
const LEVELS = { easy: { depth: 1, slip: .3, ms: 300 }, medium: { depth: 3, slip: 0, ms: 500 }, hard: { depth: 40, slip: 0, ms: 900 } };

function duelGame(G) {
  Games.push({
    ...G, duel: 1,
    tag: () => { const m = Store.get(G.id); return m && !m.res ? 'Continue game' : G.blurb; },
    mount(root, api) {
      let m, timer = null, ui = {}, close = null;
      const now = () => m.h[m.h.length - 1], store = () => api.save(m);
      const human = side => m.mode === 'two' || side === m.me;
      const name = side => m.mode === 'two' ? G.sides[side] : side === m.me ? 'You' : 'Phone';
      function setup() {
        stop(); m = null;
        const o = api.pref('setup', { mode: 'two', lv: 'medium', me: 0 }); const solo = h('div', { style: 'display:grid;gap:18px' },
          h('div', {}, h('h2', {}, 'How tough is the phone?'), seg([['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']], o.lv, v => o.lv = v)),
          h('div', {}, h('h2', {}, 'You play as'), seg([[0, G.sides[0] + ' (first)'], [1, G.sides[1]]], o.me, v => o.me = v)));
        const show = () => solo.style.display = o.mode === 'two' ? 'none' : 'grid'; show();
        root.replaceChildren(h('div', { class: 'setup' }, h('div', { class: 'big', style: '--c:' + G.color, html: G.icon }),
          h('div', {}, h('h2', {}, 'Who is playing?'), seg([['two', 'Two people'], ['ai', 'Me vs phone']], o.mode, v => { o.mode = v; show(); })), solo,
          h('button', { class: 'btn go', onclick() { api.setPref('setup', o); begin(o); } }, 'Start'),
          h('button', { class: 'btn', onclick: () => rules(G) }, 'How to play')));
      }
      function begin(o) { m = { mode: o.mode, lv: o.lv, me: o.me, h: [G.init()], res: null, flip: o.mode === 'ai' && o.me === 1 }; store(); frame(); }
      function stop() { clearTimeout(timer); timer = null; }
      function frame() {
        ui.pl = [0, 1].map(i => h('div', { class: 'pl' })); ui.note = h('p', { class: 'note', role: 'status' }); ui.board = h('div', { class: 'board' });
        ui.undo = h('button', { class: 'btn', onclick: undo }, 'Undo');
        root.replaceChildren(h('div', { class: 'players' }, ui.pl), ui.board, ui.note, h('div', { class: 'row' }, ui.undo,
          G.flips && h('button', { class: 'btn', onclick() { m.flip = !m.flip; store(); draw(); } }, 'Flip board'),
          h('button', { class: 'btn', onclick: () => m.res || m.h.length < 2 ? setup() : dialog({ title: 'Leave this game?', buttons: [{ label: 'New game', go: 1, run: setup }, { label: 'Keep playing' }] }) }, 'New game')));
        draw(); if (m.res) ended(); else next();
      }
      const tally = () => api.pref('wins.' + m.mode, [0, 0]);
      function draw(fresh) {
        const s = now(), w = tally(), live = !m.res, my = live && human(s.t);
        ui.pl.forEach((e, i) => {
          e.className = 'pl' + (live && s.t === i ? ' on' : '');
          const won = m.mode === 'two' ? w[i] : w[i === m.me ? 0 : 1];
          e.replaceChildren(h('i', { style: 'background:' + G.colors[i] }), h('span', {}, h('b', {}, name(i)), won + (won === 1 ? ' win' : ' wins')), G.points ? h('em', {}, String(G.points(s)[i])) : '');
        });
        ui.note.textContent = m.res ? m.res.text : !my ? 'Phone is thinking…' : G.note?.(s, name) || (m.mode === 'two' ? G.sides[s.t] + "'s turn" : 'Your turn');
        ui.undo.disabled = m.h.length < 2 || (m.mode === 'ai' && m.h.length === 2 && m.me === 1);
        ui.board.replaceChildren(G.board(s, { can: my, flip: m.flip, fresh: fresh && Motion, play, redraw: () => draw() }));
      }
      function play(move) {
        const s = now(), n = G.play(s, move); m.h.push(n);
        m.res = G.result(n, m.h, name);
        if (m.res && m.res.win >= 0) { const w = tally(); w[m.mode === 'two' ? m.res.win : m.res.win === m.me ? 0 : 1]++; api.setPref('wins.' + m.mode, w); }
        store(); draw(true); G.sound ? G.sound(n, s) : Sound.play('place');
        if (m.res) { timer = setTimeout(() => { Sound.play(m.res.win < 0 ? 'even' : human(m.res.win) ? 'win' : 'lose'); ended(); }, 700); } else next();
      }
      function next() {
        stop(); const s = now(); if (m.res || human(s.t)) return;
        timer = setTimeout(() => { const mv = G.pick(s, m.lv, m.h); play(mv); }, 420);
      }
      function undo() {
        stop(); if (m.h.length < 2) return;
        if (m.res && m.res.win >= 0) { const w = tally(); w[m.mode === 'two' ? m.res.win : m.res.win === m.me ? 0 : 1]--; api.setPref('wins.' + m.mode, w); }
        m.res = null; m.h.pop(); if (m.mode === 'ai') while (m.h.length > 1 && !human(now().t)) m.h.pop();
        store(); draw(); next();
      }
      function ended() {
        const r = m.res; close?.();
        close = dialog({ title: r.win < 0 ? "It's a draw" : m.mode === 'two' ? G.sides[r.win] + ' wins!' : r.win === m.me ? 'You win!' : 'Phone wins', text: r.text,
          buttons: [{ label: m.mode === 'two' ? 'Rematch' : 'Rematch, swap sides', go: 1, run: () => begin({ ...m, me: 1 - m.me }) }, { label: 'Undo last move', run: undo }, { label: 'Change settings', run: setup }, { label: 'Look at the board' }] });
      }
      m = api.load(); m ? frame() : setup();
      return stop;
    }
  });
}
// Slides a freshly moved piece from its old square.
function slideFrom(el, cols, rows) { el.animate([{ transform: `translate(${cols * 108}%,${rows * 108}%)` }, { transform: 'none' }], { duration: 190, easing: 'ease-out' }); }
