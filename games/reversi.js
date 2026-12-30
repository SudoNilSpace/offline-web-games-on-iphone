'use strict';
{
  const RAY = Array.from({ length: 64 }, (_, i) => { const r = []; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (a || b) { const l = []; for (let k = 1; ; k++) { const x = i % 8 + a * k, y = (i >> 3) + b * k; if (x < 0 || y < 0 || x > 7 || y > 7) break; l.push(y * 8 + x); } if (l.length > 1) r.push(l); } return r; });
  const W = '100 -20 10 5 5 10 -20 100 -20 -50 -2 -2 -2 -2 -50 -20 10 -2 1 1 1 1 -2 10 5 -2 1 0 0 1 -2 5'.split(' ').map(Number); W.push(...Array.from({ length: 32 }, (_, i) => W[(3 - (i >> 3)) * 8 + i % 8]));
  function flips(b, i, me) { if (b[i]) return []; const out = []; for (const l of RAY[i]) { let k = 0; while (k < l.length && b[l[k]] === -me) k++; if (k && k < l.length && b[l[k]] === me) for (let j = 0; j < k; j++) out.push(l[j]); } return out; }
  const can = (b, me) => { const r = []; for (let i = 0; i < 64; i++) if (!b[i] && flips(b, i, me).length) r.push(i); return r; };
  const sum = b => b.reduce((a, v) => a + v, 0);
  const G = {
    moves: s => can(s.b, s.t ? -1 : 1).sort((x, y) => W[y] - W[x]),
    play(s, i) { const me = s.t ? -1 : 1, b = s.b.slice(), f = flips(b, i, me); b[i] = me; f.forEach(j => b[j] = me); const other = can(b, -me).length, mine = other || can(b, me).length; return { b, t: other ? 1 - s.t : s.t, last: i, f, end: !mine, pass: !other && !!mine }; },
    done(s) { if (!s.end) return null; const v = sum(s.b) * (s.t ? -1 : 1); return v > 0 ? 1e6 + v : v < 0 ? -1e6 + v : 0; },
    rate(s) { const me = s.t ? -1 : 1; let v = 0, n = 0; for (let i = 0; i < 64; i++) if (s.b[i]) { n++; v += s.b[i] * W[i]; } return v * me + (can(s.b, me).length - can(s.b, -me).length) * 7 + (n > 50 ? sum(s.b) * me * 4 : 0); }
  };
  const init = () => { const b = Array(64).fill(0); b[28] = b[35] = 1; b[27] = b[36] = -1; return { b, t: 0 }; }; window.Reversi = { ...G, init };
  const pts = s => [s.b.filter(v => v > 0).length, s.b.filter(v => v < 0).length];
  duelGame({
    id: 'reversi', name: 'Reversi', color: '#0d7c80', sides: ['Black', 'White'], colors: ['#23262d', '#fff'], blurb: 'Trap and flip', sound: () => { Sound.play('place'); Sound.play('flip', 0, .08); }, init, play: G.play, pick: (s, lv) => think(G, s, LEVELS[lv]), points: pts,
    icon: '<svg viewBox="0 0 120 78"><circle cx="41" cy="22" r="17" fill="#fff"/><circle cx="79" cy="22" r="17" fill="#23262d"/><circle cx="41" cy="58" r="17" fill="#23262d"/><circle cx="79" cy="58" r="17" fill="#fff"/></svg>',
    art: '<svg viewBox="0 0 300 112"><rect x="62" y="4" width="32" height="32" fill="#2f8f62" stroke="#1f6b48"/><circle cx="78" cy="20" r="11" fill="#23262d"/><rect x="94" y="4" width="32" height="32" fill="#2f8f62" stroke="#1f6b48"/><circle cx="110" cy="20" r="11" fill="#fff"/><rect x="126" y="4" width="32" height="32" fill="#2f8f62" stroke="#1f6b48"/><circle cx="142" cy="20" r="11" fill="#fff"/><rect x="158" y="4" width="32" height="32" fill="#2f8f62" stroke="#1f6b48"/><circle cx="174" cy="20" r="11" fill="#fff"/><rect x="190" y="4" width="32" height="32" fill="#2f8f62" stroke="#1f6b48"/><circle cx="206" cy="20" r="5" fill="#14161b" opacity=".6"/><rect x="62" y="76" width="32" height="32" fill="#2f8f62" stroke="#1f6b48"/><circle cx="78" cy="92" r="11" fill="#23262d"/><rect x="94" y="76" width="32" height="32" fill="#2f8f62" stroke="#1f6b48"/><circle cx="110" cy="92" r="11" fill="#23262d"/><rect x="126" y="76" width="32" height="32" fill="#2f8f62" stroke="#1f6b48"/><circle cx="142" cy="92" r="11" fill="#23262d"/><rect x="158" y="76" width="32" height="32" fill="#2f8f62" stroke="#1f6b48"/><circle cx="174" cy="92" r="11" fill="#23262d"/><rect x="190" y="76" width="32" height="32" fill="#2f8f62" stroke="#1f6b48"/><circle cx="206" cy="92" r="11" fill="#23262d"/><path d="M142 42v24m-7-8 7 9 7-9" fill="none" stroke="#23262d" stroke-width="3" stroke-linecap="round"/><text x="160" y="60" font-family="ui-rounded,system-ui" font-weight="700" font-size="13" fill="#23262d">Black plays on the dot</text></svg>',
    help: ['Goal: have the most discs of your color when nobody can move.', 'On your turn, place one disc so that a line of rival discs is trapped between it and another disc of yours. The line can go across, down or diagonally. Every trapped disc flips to your color.', 'You must flip at least one disc each turn. Dots on the board show every spot you can use. If there are none, your turn is skipped.', 'Tip: a disc in a corner can never be flipped, so try to get the corners.'],
    note: (s, name) => s.pass ? 'No move for ' + (name(1 - s.t) === 'Phone' ? 'the phone' : name(1 - s.t) === 'You' ? 'you' : name(1 - s.t)) + ', so ' + (name(s.t) === 'You' ? 'you go' : name(s.t) + ' goes') + ' again' : '',
    result(s) { if (!s.end) return null; const [a, b] = pts(s); return { win: a > b ? 0 : b > a ? 1 : -1, text: `${Math.max(a, b)} to ${Math.min(a, b)}` }; },
    board(s, o) {
      const ms = new Set(o.can ? G.moves(s) : []);
      return h('div', { class: 'grid8 rev' }, s.b.map((v, i) => {
        const e = h('button', { class: ms.has(i) ? 'to' : i === s.last ? 'last' : '', 'data-q': i, 'aria-label': `Row ${(i >> 3) + 1} column ${i % 8 + 1}` + (v ? v > 0 ? ' black' : ' white' : ''), onclick: () => ms.has(i) && o.play(i) }, v ? h('div', { class: 'disc', style: 'background:' + (v > 0 ? '#23262d' : '#fff') }) : null);
        if (o.fresh && s.f?.includes(i)) e.firstChild.animate([{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: 230 }); return e;
      }));
    }
  });
}
