'use strict';
{
  const C = 15, SPEED = { slow: 190, normal: 135, fast: 90 }, D = { l: [-1, 0], r: [1, 0], u: [0, -1], d: [0, 1] };
  Games.push({
    id: 'snake', name: 'Snake', color: '#7037b8',
    icon: '<svg viewBox="0 0 120 78"><path d="M20 62h54a13 13 0 0 0 0-26H46a13 13 0 0 1 0-26h34" fill="none" stroke="#7ee29f" stroke-width="13" stroke-linecap="round"/><circle cx="83" cy="7.500" r="2.500" fill="#23262d"/><circle cx="102" cy="11" r="8" fill="#ff5a4d"/></svg>',
    tag: () => { const b = Math.max(0, ...Object.values(Store.get('snake.best', {}))); return b ? 'Best ' + b : 'Swipe to steer'; },
    help: ['Swipe anywhere to turn. Eat the fruit to grow. Hitting a wall or your own tail ends the game.', 'You can keep your finger down and steer. Tap to pause.'],
    mount(root, api) {
      let sp = api.pref('speed', 'slow'), g, state = 'ready', timer = null, cell, R;
      const score = stat('Score'), best = stat('Best'), cv = h('canvas', { class: 'snake', 'aria-label': 'Snake game board' }), cx = cv.getContext('2d');
      const note = h('p', { class: 'note' });
      const area = h('div', { class: 'swipe' }, h('div', { class: 'row' }, score, best), cv, note);
      const sg = seg([['slow', 'Slow'], ['normal', 'Normal'], ['fast', 'Fast']], sp, v => { sp = v; api.setPref('speed', v); fresh(); });
      root.append(area, h('div', { class: 'row' }, sg));
      function size() {
        const w = Math.min(innerWidth - 24, 460), hh = innerHeight - 290; cell = Math.floor(w / C); R = Math.max(12, Math.min(20, Math.floor(hh / cell)));
        const k = devicePixelRatio || 1; cv.width = C * cell * k; cv.height = R * cell * k; cv.style.width = C * cell + 'px'; cv.style.height = R * cell + 'px'; cx.setTransform(k, 0, 0, k, 0, 0);
      }
      function food() { const f = []; for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) if (!g.b.some(p => p[0] === x && p[1] === y)) f.push([x, y]); return f.length ? f[rnd(f.length)] : null; }
      function fresh() { stop(); size(); const y = R >> 1; g = { b: [[4, y], [3, y], [2, y]], d: 'r', q: [], n: 0 }; g.f = food(); state = 'ready'; draw(); }
      const stop = () => { clearInterval(timer); timer = null; };
      const go = () => { stop(); state = 'run'; timer = setInterval(tick, SPEED[sp]); draw(); };
      function tick() {
        if (g.q.length) g.d = g.q.shift();
        const [dx, dy] = D[g.d], nx = g.b[0][0] + dx, ny = g.b[0][1] + dy, eat = g.f && nx === g.f[0] && ny === g.f[1];
        if (nx < 0 || ny < 0 || nx >= C || ny >= R || g.b.slice(0, eat ? undefined : -1).some(p => p[0] === nx && p[1] === ny)) return over();
        g.b.unshift([nx, ny]); if (eat) { g.n++; Sound.play('eat'); g.f = food(); if (!g.f) return over(); } else g.b.pop(); draw();
      }
      function over() {
        stop(); state = 'over'; Sound.play('lose'); const b = api.pref('best', {}), rec = g.n > (b[sp] || 0); if (rec) { b[sp] = g.n; api.setPref('best', b); } draw();
        dialog({ title: rec ? 'New best!' : 'Game over', text: 'You ate ' + g.n + '.', buttons: [{ label: 'Play again', go: 1, run: fresh }] });
      }
      function steer(d) {
        if (document.querySelector('.veil') || state === 'over') return;
        const last = g.q.at(-1) || g.d, opp = { l: 'r', r: 'l', u: 'd', d: 'u' };
        if (d !== last && d !== opp[last] && g.q.length < 3) g.q.push(d);
        if (state !== 'run') go();
      }
      function draw() {
        const w = C * cell, hh = R * cell;
        cx.fillStyle = '#b9e6a0'; cx.fillRect(0, 0, w, hh); cx.fillStyle = '#abdd90';
        for (let y = 0; y < R; y++) for (let x = y % 2; x < C; x += 2) cx.fillRect(x * cell, y * cell, cell, cell);
        const m = p => [p[0] * cell + cell / 2, p[1] * cell + cell / 2];
        if (g.f) { const [x, y] = m(g.f); cx.fillStyle = '#d3261b'; cx.beginPath(); cx.arc(x, y + 1, cell * .38, 0, 7); cx.fill(); cx.strokeStyle = '#16794c'; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(x, y - cell * .3); cx.lineTo(x + cell * .2, y - cell * .5); cx.stroke(); }
        cx.strokeStyle = '#7037b8'; cx.lineWidth = cell * .78; cx.lineCap = cx.lineJoin = 'round'; cx.beginPath(); g.b.forEach((p, i) => cx[i ? 'lineTo' : 'moveTo'](...m(p))); cx.stroke();
        const [x, y] = m(g.b[0]), [dx, dy] = D[g.d];
        for (const k of [-1, 1]) { const ex = x + dx * cell * .1 + dy * k * cell * .2, ey = y + dy * cell * .1 + dx * k * cell * .2; cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(ex, ey, cell * .15, 0, 7); cx.fill(); cx.fillStyle = '#14161b'; cx.beginPath(); cx.arc(ex + dx * 1.500, ey + dy * 1.500, cell * .08, 0, 7); cx.fill(); }
        score.set(g.n); best.set(api.pref('best', {})[sp] || 0);
        note.textContent = state === 'ready' ? 'Swipe to start' : state === 'pause' ? 'Paused. Swipe to go on.' : '';
      }
      const pause = () => { if (state === 'run') { stop(); state = 'pause'; draw(); } };
      // A swipe that ends on the board also fires a click, so only a still tap pauses.
      let swiped = false; area.addEventListener('pointerdown', () => swiped = false);
      cv.addEventListener('click', () => swiped || pause());
      const hid = () => document.hidden && pause(); document.addEventListener('visibilitychange', hid);
      let ox = innerWidth; const rs = () => { if (innerWidth !== ox) { ox = innerWidth; fresh(); } }; addEventListener('resize', rs);
      const off = onSwipe(area, d => { swiped = true; steer(d); }, true); fresh();
      return () => { stop(); off(); document.removeEventListener('visibilitychange', hid); removeEventListener('resize', rs); };
    }
  });
}
