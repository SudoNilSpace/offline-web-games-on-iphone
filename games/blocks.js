'use strict';
{
  const RAW = ['1', '11', '1/1', '111', '1/1/1', '1111', '1/1/1/1', '11111', '1/1/1/1/1', '11/11', '11/11', '111/111/111', '111/111', '11/11/11',
    '10/11', '01/11', '11/10', '11/01', '100/111', '001/111', '111/100', '111/001', '10/10/11', '01/01/11', '11/10/10', '11/01/01',
    '010/111', '111/010', '10/11/10', '01/11/01', '110/011', '011/110', '10/11/01', '01/11/10', '100/100/111', '001/001/111', '111/100/100', '111/001/001'];
  const SHAPES = RAW.map(t => { const g = t.split('/'); return { w: g[0].length, h: g.length, c: g.flatMap((l, y) => [...l].flatMap((v, x) => v === '1' ? [[x, y]] : [])) }; });
  const COL = ['', '#ffd21f', '#f4772e', '#ef5148', '#49c3ee', '#4d93f0', '#54c98a', '#c47bf0'];
  Games.push({
    id: 'blocks', name: 'Block Puzzle', color: '#d9601a',
    icon: '<svg viewBox="0 0 120 78"><g stroke="#fff" stroke-width="2.5"><path fill="#ffd21f" d="M24 27h24v24H24zm0 24h24v24H24zm24 0h24v24H48z"/><path fill="#49c3ee" d="M48 3h24v24H48zm24 0h24v24H72zm0 24h24v24H72z"/><path fill="#54c98a" d="M72 51h24v24H72z"/></g></svg>',
    tag: () => { const b = Store.get('blocks.best', 0); return b ? 'Best ' + b : 'Drag, fit, clear'; },
    help: ['Drag the three pieces onto the board. Fill a whole row or column to clear it.', 'Clear several lines at once, or clear on back-to-back turns, for bonus points. The game ends when no piece fits.', 'The piece floats above your finger so you can see where it lands.'],
    mount(root, api) {
      let s, drag = null, wait = null;
      const score = stat('Score'), best = stat('Best');
      const cells = Array.from({ length: 64 }, () => h('i')), board = h('div', { class: 'board blocks' }, cells), tray = h('div', { class: 'tray' });
      root.append(h('div', { class: 'row' }, score, best), board, tray, h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => dialog({ title: 'Start over?', buttons: [{ label: 'New game', go: 1, run: fresh }, { label: 'Keep playing' }] }) }, 'New game')));
      const fits = (q, x, y) => q.c.every(([a, b]) => x + a >= 0 && x + a < 8 && y + b >= 0 && y + b < 8 && !s.b[(y + b) * 8 + x + a]);
      const any = q => { for (let y = 0; y <= 8 - q.h; y++) for (let x = 0; x <= 8 - q.w; x++) if (fits(q, x, y)) return true; return false; };
      function refill() { let n = 0; do s.tray = [0, 1, 2].map(() => ({ q: rnd(SHAPES.length), k: 1 + rnd(7) })); while (++n < 60 && !s.tray.some(p => any(SHAPES[p.q]))); }
      function fresh() { clearTimeout(wait); wait = null; s = { b: Array(64).fill(0), score: 0, combo: 0, over: 0, tray: [] }; refill(); draw(); api.save(s); }
      function piece(p, size) {
        const q = SHAPES[p.q], e = h('div', { class: 'piece', style: `grid-template:repeat(${q.h},${size}px)/repeat(${q.w},${size}px);--k:${COL[p.k]}` });
        q.c.forEach(([x, y]) => e.append(h('i', { style: `grid-area:${y + 1}/${x + 1}` }))); return e;
      }
      function draw() {
        cells.forEach((c, i) => { c.className = s.b[i] ? 'full' : ''; c.style.setProperty('--k', s.b[i] ? COL[s.b[i]] : 'var(--road3)'); });
        tray.replaceChildren(...s.tray.map((p, i) => p ? h('div', { 'data-t': i, class: any(SHAPES[p.q]) ? '' : 'stuck' }, piece(p, 20)) : h('div')));
        score.set(s.score); const b = Math.max(api.pref('best', 0), s.score); api.setPref('best', b); best.set(b);
      }
      const ghost = () => cells.forEach(c => c.classList.remove('ghost'));
      tray.addEventListener('pointerdown', e => {
        const t = e.target.closest('[data-t]'); if (!t || drag || wait || s.over) return;
        const i = +t.dataset.t, cw = cells[1].getBoundingClientRect().left - cells[0].getBoundingClientRect().left;
        const el = piece(s.tray[i], cw - 2); el.classList.add('fly'); document.getElementById('app').append(el);
        t.firstChild.style.visibility = 'hidden'; Sound.play('pick');
        drag = { i, el, cw, q: SHAPES[s.tray[i].q], id: e.pointerId }; try { tray.setPointerCapture(e.pointerId); } catch { } move(e);
      });
      function move(e) {
        if (!drag || e.pointerId !== drag.id) return;
        const { q, cw } = drag, left = e.clientX - q.w * cw / 2, top = e.clientY - q.h * cw - 46;
        drag.el.style.transform = `translate(${left}px,${top}px)`;
        const o = cells[0].getBoundingClientRect(), x = Math.round((left - o.left) / cw), y = Math.round((top - o.top) / cw);
        ghost(); drag.at = fits(q, x, y) ? [x, y] : null;
        if (drag.at) q.c.forEach(([a, b]) => cells[(y + b) * 8 + x + a].classList.add('ghost'));
      }
      tray.addEventListener('pointermove', move);
      tray.addEventListener('pointerup', e => { if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; d.el.remove(); ghost(); d.at ? drop(d) : draw(); });
      tray.addEventListener('pointercancel', () => { if (drag) { drag.el.remove(); drag = null; ghost(); draw(); } });
      function drop({ i, q, at: [x, y] }) {
        q.c.forEach(([a, b]) => s.b[(y + b) * 8 + x + a] = s.tray[i].k); s.tray[i] = null; s.score += q.c.length;
        const kill = new Set(); let lines = 0; const eight = [0, 1, 2, 3, 4, 5, 6, 7];
        for (const n of eight) for (const l of [eight.map(k => n * 8 + k), eight.map(k => k * 8 + n)]) if (l.every(c => s.b[c])) { lines++; l.forEach(c => kill.add(c)); }
        s.combo = lines ? s.combo + 1 : 0; const gain = lines * lines * 10 * Math.max(1, s.combo); s.score += gain; Sound.play('place'); if (lines) Sound.play('clear', lines + s.combo - 1, .05);
        draw();
        kill.forEach(c => { s.b[c] = 0; cells[c].classList.add('clear'); });
        if (s.tray.every(p => !p)) refill();
        s.over = +!s.tray.some(p => p && any(SHAPES[p.q])); api.save(s);
        if (lines) toast('+' + gain + (s.combo > 1 ? ` (${s.combo} in a row)` : ''));
        wait = setTimeout(() => { wait = null; draw(); if (s.over) { Sound.play('lose'); over(); } }, lines ? 290 : 0);
      }
      const over = () => dialog({ title: 'No piece fits', text: 'You scored ' + s.score + '.', buttons: [{ label: 'New game', go: 1, run: fresh }] });
      s = api.load(); if (s) { draw(); if (s.over) over(); } else fresh();
      return () => { clearTimeout(wait); };
    }
  });
}
