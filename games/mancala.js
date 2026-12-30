'use strict';
{
  // Pits 0-5 and store 6 belong to side 0; pits 7-12 and store 13 to side 1. Stones travel in index order.
  const mine = t => t ? [7, 8, 9, 10, 11, 12] : [0, 1, 2, 3, 4, 5], store = t => t ? 13 : 6;
  const G = {
    // Moves that land in the store come first, which makes the search much faster.
    moves: s => mine(s.t).filter(i => s.b[i]).sort((x, y) => ((store(s.t) - y) === s.b[y]) - ((store(s.t) - x) === s.b[x]) || y - x),
    play(s, i) {
      const b = s.b.slice(), path = []; let n = b[i], p = i, took = 0; b[i] = 0;
      while (n) { p = (p + 1) % 14; if (p === store(1 - s.t)) continue; b[p]++; n--; path.push(p); }
      const again = p === store(s.t);
      if (!again && mine(s.t).includes(p) && b[p] === 1 && b[12 - p]) { took = b[12 - p] + 1; b[store(s.t)] += took; b[p] = b[12 - p] = 0; }
      const end = [0, 1].some(t => mine(t).every(k => !b[k]));
      if (end) for (const t of [0, 1]) for (const k of mine(t)) { b[store(t)] += b[k]; b[k] = 0; }
      return { b, t: again ? s.t : 1 - s.t, from: i, path, again, took, end, by: s.t };
    },
    done(s) { if (!s.end) return null; const v = (s.b[6] - s.b[13]) * (s.t ? -1 : 1); return v > 0 ? 1e6 + v : v < 0 ? -1e6 + v : 0; },
    rate(s) { let v = (s.b[6] - s.b[13]) * 10; for (let i = 0; i < 6; i++) v += s.b[i] - s.b[i + 7]; return s.t ? -v : v; }
  };
  const init = () => ({ b: [4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0], t: 0 }); window.Mancala = { ...G, init };
  const GEM = ['#ffd21f', '#49c3ee', '#ff7a5c', '#7ee29f', '#fff'];
  // Stones sit in a fixed spiral so a pit looks the same every time it is drawn.
  const pile = (n, w, hh, r) => { let z = ''; for (let k = 0; k < Math.min(n, 24); k++) { const a = k * 2.4, d = Math.sqrt(k / 24) + (n > 1 ? .13 : 0); z += `<circle cx="${(w / 2 + Math.cos(a) * d * (w / 2 - r - 1)).toFixed(1)}" cy="${(hh / 2 + Math.sin(a) * d * (hh / 2 - r - 1)).toFixed(1)}" r="${r}" fill="${GEM[k % 5]}" stroke="#23262d" stroke-width="1.2"/>`; } return `<svg viewBox="0 0 ${w} ${hh}">${z}</svg>`; };
  duelGame({
    id: 'mancala', name: 'Mancala', color: '#c2571a', sides: ['Blue', 'Red'], colors: ['#49c3ee', '#ef3f36'], blurb: 'Scoop and drop', sound: n => { Sound.play('stone', n.path.length); if (n.took || n.again) Sound.play('good', 0, n.path.length * .06 + .05); }, init, play: G.play, pick: (s, lv) => think(G, s, lv === 'medium' ? { depth: 4, ms: 500 } : LEVELS[lv]), points: s => [s.b[6], s.b[13]],
    icon: '<svg viewBox="0 0 120 78"><rect x="4" y="10" width="112" height="58" rx="24" fill="#f0c48a" stroke="#23262d" stroke-width="2.5"/><g fill="#8f4312"><rect x="11" y="20" width="15" height="38" rx="7.5"/><rect x="94" y="20" width="15" height="38" rx="7.5"/><circle cx="41" cy="27" r="9.5"/><circle cx="60" cy="27" r="9.5"/><circle cx="79" cy="27" r="9.5"/><circle cx="41" cy="51" r="9.5"/><circle cx="60" cy="51" r="9.5"/><circle cx="79" cy="51" r="9.5"/></g><g fill="#ffd21f"><circle cx="38" cy="27" r="3.4"/><circle cx="60" cy="24" r="3.4"/><circle cx="79" cy="51" r="3.4"/></g><g fill="#49c3ee"><circle cx="45" cy="28" r="3.4"/><circle cx="57" cy="52" r="3.4"/><circle cx="18" cy="34" r="3.4"/></g><g fill="#fff"><circle cx="63" cy="30" r="3.4"/><circle cx="101" cy="43" r="3.4"/><circle cx="41" cy="52" r="3.4"/></g></svg>',
    art: '<svg viewBox="0 0 300 92"><g font-family="ui-rounded,system-ui" font-weight="700" font-size="13" text-anchor="middle" fill="#23262d"><g fill="#c98b4e"><circle cx="40" cy="42" r="22"/><circle cx="96" cy="42" r="22"/><circle cx="152" cy="42" r="22"/><circle cx="208" cy="42" r="22"/><rect x="240" y="12" width="44" height="60" rx="20"/></g><g fill="#fff" stroke="#23262d" stroke-width="1.5"><circle cx="96" cy="42" r="6"/><circle cx="152" cy="42" r="6"/><circle cx="208" cy="42" r="6"/><circle cx="262" cy="42" r="6"/></g><path d="M40 16C60-2 78 0 92 14m4 0c18-16 36-16 52 0m4 0c18-16 36-16 52 0m4 0c12-12 28-14 44-6" fill="none" stroke="#1260c4" stroke-width="2.5"/><text x="40" y="47">4</text><text x="124" y="86">Drop one in each pit</text><text x="258" y="88">Your store</text></g></svg>',
    help: ['Goal: get the most stones into your store, the long pit at your end. The bottom row and the right store go together, and so do the top row and the left store.', 'On your turn, tap a pit on your side. Its stones are scooped up and dropped one at a time into the next pits, going counterclockwise. You drop one in your own store as you pass it, but skip the other player\'s.', 'If your last stone lands in your store, you go again.', 'If your last stone lands in an empty pit on your side, you win that stone and all the stones in the pit across from it.', 'When one side is empty, the game ends and the other player keeps the stones left on their side.'],
    note: (s, name) => s.again ? (name(s.t) === 'You' ? 'You landed in your store. Go again' : name(s.t) + ' goes again') : s.took ? `${name(s.by)} won ${s.took} stones` + (name(s.t) === 'You' ? '. Your turn' : `. ${name(s.t)}'s turn`) : '',
    result(s) { if (!s.end) return null; const a = s.b[6], b = s.b[13]; return { win: a > b ? 0 : b > a ? 1 : -1, text: `${Math.max(a, b)} stones to ${Math.min(a, b)}` }; },
    board(s, o) {
      const at = i => o.flip ? (i + 7) % 14 : i, can = new Set(o.can ? G.moves(s) : []);
      const pit = (i, area, big) => {
        const n = s.b[i], side = i < 7 ? 0 : 1;
        const e = h(big ? 'div' : 'button', { class: (big ? 'store' : 'pit') + (can.has(i) ? ' can' : '') + (i === s.from ? ' from' : ''), 'data-q': i, style: `grid-area:${area};--side:${['#49c3ee', '#ef3f36'][side]}`, 'aria-label': `${['Blue', 'Red'][side]} ${big ? 'store' : 'pit'}, ${n} stones`, onclick: big ? null : () => can.has(i) && o.play(i) },
          h('b', {}, String(n)), h('div', { html: big ? pile(n, 40, 120, 6) : pile(n, 40, 60, 6) }));
        const k = o.fresh ? s.path.lastIndexOf(i) : -1;
        if (k >= 0) e.animate([{ transform: 'none' }, { transform: 'scale(1.12)' }, { transform: 'none' }], { duration: 220, delay: k * 60 });
        return e;
      };
      return h('div', { class: 'manc' }, pit(at(13), '1/1/3/2', 1), pit(at(6), '1/8/3/9', 1), [0, 1, 2, 3, 4, 5].flatMap(k => [pit(at(12 - k), `1/${k + 2}`), pit(at(k), `2/${k + 2}`)]));
    }
  });
}
