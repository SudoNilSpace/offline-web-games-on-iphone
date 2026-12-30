'use strict';
{
  // Screens, touch controls and animation. The rules live in dungeon-core.js and the pictures in dungeon-art.js.
  const D = Dungeon, A = DungeonArt, W = 26, H = 26, COLS = 9;
  const ARM = {ranger: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><path d="M12 4c18 3 26 14 20 32" fill="none" stroke="#14161b" stroke-width="7" stroke-linecap="round"/><path d="M12 4c18 3 26 14 20 32" fill="none" stroke="#c98b4e" stroke-width="3.6" stroke-linecap="round"/><path d="M12 4l20 32" stroke="#f3f4f7" stroke-width="1.6"/><path d="M8 32L30 12" stroke="#14161b" stroke-width="4.4" stroke-linecap="round"/><path d="M8 32L30 12" stroke="#f0c48a" stroke-width="1.6"/><path d="M33 9l-2 8-6-6z" fill="#e4ebf5" stroke="#14161b" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/><path d="M4 31l7 6 3-6-5-5z" fill="#ff5a4d" stroke="#14161b" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/></svg>', mage: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><path d="M9 35L25 15" stroke="#14161b" stroke-width="7" stroke-linecap="round"/><path d="M9 35L25 15" stroke="#a8693a" stroke-width="3.6" stroke-linecap="round"/><path d="M20 14c0-8 14-10 14 0" fill="none" stroke="#14161b" stroke-width="6" stroke-linecap="round"/><path d="M20 14c0-8 14-10 14 0" fill="none" stroke="#a8693a" stroke-width="2.8" stroke-linecap="round"/><circle cx="28" cy="11" r="6.500" fill="#4fd8ff" stroke="#14161b" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/><circle cx="26" cy="9" r="1.800" fill="#fff"/></svg>', rogue: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><path d="M33 5l-1 9-14 13-5-5L26 7z" fill="#d5dce6" stroke="#14161b" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/><path d="M33 5L16 24" stroke="#fff" stroke-width="1.6"/><path d="M10 19l11 11-3 2-10-10z" fill="#ffd21f" stroke="#14161b" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/><path d="M12 25l4 4-7 7-4-4z" fill="#8e2f45" stroke="#14161b" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/></svg>' }; // the art file's weapon is the knight's sword
  const cap = t => t[0].toUpperCase() + t.slice(1), icon = (n, c) => h('div', { class: c || 'dgi', html: A.svg[n] });
  const newMeta = () => ({ gold: 0, earned: 0, kills: 0, best: 0, wins: 0, runs: 0, up: { hp: 0, pot: 0, atk: 0, luck: 0 } });
  const NOISE = { hurt: 'hit', die: 'pop', shot: 'shoot', get: 'coin', level: 'great', blink: 'zap', floor: 'steps', heal: 'good', miss: 'slide' };
  const G = {
    id: 'dungeon', name: 'Dungeon Delve', color: '#3a2766', big: 1, icon: A.cover,
    tag: () => { const s = Store.get('dungeon'), m = Store.get('dungeon.meta'); return s && !s.over ? 'Continue on floor ' + s.floor : m && m.best ? 'Deepest floor: ' + m.best : 'Explore, fight and find treasure'; },
    help: ['Goal: get to floor 10 and beat the dragon. The dungeon is different every time.',
      'Tap a spot to walk there, or swipe to take one step. Tap a monster to fight it. Heroes with a bow or staff hit from far away, and are weaker up close. Monsters only move when you do, so take your time.',
      'Explore walks for you, picks things up and stops when it sees a monster.',
      'Your hero\'s special move needs a few turns to recharge. Potions heal you, and scrolls in your bag do magic.',
      'Red squares are about to be hit. Step off them!',
      'Runs are meant to end. You keep all the gold you carry out, and can spend it at camp to start stronger and unlock new heroes.'],
    mount(root, api) {
      let S, meta = { ...newMeta(), ...api.pref('meta', {}) }, ui = {}, cx, T = 40, ROWS = 11, K = 1, anim = null, raf = 0, walk = 0, dead = false, asking = false, cam = null, load = null;
      const veil = () => document.querySelector('.veil'), save = () => api.save(S);

      // ---- camp: choose a hero, spend gold ----
      function camp() {
        stop(); S = null; api.save(null); ui = {};
        let pick = api.pref('hero', 'knight'); if (!D.HEROES[pick]?.open(meta)) pick = 'knight';
        const about = h('div', { class: 'dgabout' }), cards = h('div', { class: 'dgheroes' });
        const show = () => {
          const o = D.HEROES[pick]; cards.replaceChildren(...Object.entries(D.HEROES).map(([id, x]) => { const open = x.open(meta); return h('button', { class: 'dghero' + (id === pick ? ' on' : '') + (open ? '' : ' shut'), 'aria-label': x.name + (open ? '' : ', locked'), onclick() { if (!open) return toast(x.unlock); pick = id; api.setPref('hero', id); show(); } }, icon(id), h('b', {}, x.name), open ? null : icon('lock', 'dglock')); }));
          about.replaceChildren(h('p', {}, o.text), h('p', {}, h('b', {}, o.skill.name + ': '), o.skill.text));
        }; show();
        root.replaceChildren(h('div', { class: 'setup' }, h('div', { class: 'dgcover', html: A.cover }),
          meta.runs ? h('div', { class: 'row', style: 'width:100%' }, ['Deepest', meta.best, 'Beaten', meta.kills, 'Wins', meta.wins].reduce((a, v, i, l) => { if (i % 2) { const s = stat(l[i - 1]); s.set(v); a.push(s); } return a; }, [])) : null,
          h('div', {}, h('h2', {}, 'Choose your hero'), cards, about),
          h('button', { class: 'btn go', onclick: () => begin(pick) }, 'Enter the dungeon'),
          h('div', { class: 'row', style: 'width:100%' }, h('button', { class: 'btn', onclick: upgrades }, `Camp upgrades (${meta.gold} gold)`), h('button', { class: 'btn', onclick: () => rules(G) }, 'How to play'))));
        scrollTo(0, 0);
      }
      function upgrades() {
        const body = h('div', { class: 'dgshop' }); let close;
        const show = () => body.replaceChildren(h('p', {}, `You have ${meta.gold} gold from your runs.`), ...Object.entries(D.UPS).map(([id, u]) => {
          const n = meta.up[id], cost = u.cost[n];
          return h('button', { class: 'dgbuy', disabled: cost == null || cost > meta.gold, onclick() { meta.gold -= cost; meta.up[id]++; api.setPref('meta', meta); Sound.play('great'); show(); } }, h('span', {}, h('b', {}, u.name), h('small', {}, u.text), h('small', { class: 'pips' }, '●'.repeat(n) + '○'.repeat(u.cost.length - n))), h('em', {}, cost == null ? 'Full' : cost + ' gold'));
        })); show();
        close = dialog({ title: 'Camp upgrades', body, buttons: [{ label: 'Done', go: 1, run: camp }] });
      }
      function begin(hero) { S = D.newRun(hero, meta.up); save(); board(); }

      // ---- the board ----
      function board() {
        ui = { hp: h('i'), hpt: h('span'), xp: h('i'), floor: h('b'), lvl: h('span'), gold: h('span'), msg: h('p', { class: 'dgmsg', role: 'status' }), cv: h('canvas', { class: 'dgview', role: 'img', 'aria-label': 'Dungeon map' }) };
        const key = (cls, ic, fn) => { const n = h('small'), t = h('span'), b = h('button', { class: 'dgkey ' + cls, onclick: () => { if (!busy() && !asking) fn(); } }, icon(ic), t, n); return { b, t, n }; };
        ui.skill = key('sk', S.hero, () => { const l = D.HEROES[S.hero].skill; if (S.cd > 0) return toast(`${l.name} is ready in ${S.cd} turn${S.cd === 1 ? '' : 's'}`); go({ a: 'skill' }); });
        ui.pot = key('', 'potion', () => S.pot ? go({ a: 'potion' }) : toast('You have no potions')); ui.bag = key('', 'scroll', bag);
        ui.wait = key('', 'sleep', () => go({ a: 'wait' })); ui.skill.t.textContent = D.HEROES[S.hero].skill.name; ui.pot.t.textContent = 'Potion'; ui.bag.t.textContent = 'Bag'; ui.wait.t.textContent = 'Wait';
        ui.ex = h('button', { class: 'btn go dgex', onclick: () => { if (walk) { walk = 0; label(); } else if (!busy() && !asking) auto(() => { const d = D.explore(S); if (d === 'enemy') toast('Monster nearby! Tap it to fight, or tap a spot to walk around it'); else if (d === 'stairs') down(); else if (d == null) toast('Nothing left to explore'); return d && d.length === 1 ? d : null; }); } }, 'Explore');
        root.replaceChildren(h('div', { class: 'dghud' }, h('div', { class: 'dgbars' }, h('div', { class: 'dgbar hp' }, ui.hp, ui.hpt), h('div', { class: 'dgbar xp' }, ui.xp)), h('div', {}, ui.floor, ui.lvl), h('div', { class: 'dggold' }, icon('gold'), ui.gold)),
          h('div', { class: 'dgwrap' }, ui.cv, ui.msg), h('div', { class: 'dgkeys' }, ui.skill.b, ui.pot.b, ui.bag.b, ui.wait.b), ui.ex);
        touch(); size();
      }
      const label = () => { if (ui.ex) ui.ex.textContent = walk ? 'Stop' : S.things.some(t => t.k === 'stairs' && t.p === S.p) ? 'Go down the stairs' : 'Explore'; };
      function hud() {
        const c = D.calc(S), pct = v => Math.max(0, Math.min(100, v * 100)) + '%';
        ui.hp.style.width = pct(S.hp / c.max); ui.hpt.textContent = `${Math.max(0, S.hp)} / ${c.max}`; ui.xp.style.width = pct(S.xp / S.next); ui.floor.textContent = 'Floor ' + S.floor; ui.lvl.textContent = 'Level ' + S.lvl; ui.gold.textContent = S.gold;
        ui.hp.parentNode.classList.toggle('low', S.hp < c.max * .35); ui.hp.parentNode.classList.toggle('ill', S.poison > 0);
        ui.skill.n.textContent = S.cd > 0 ? S.cd : ''; ui.skill.b.classList.toggle('wait', S.cd > 0); ui.pot.n.textContent = S.pot; ui.pot.b.classList.toggle('wait', !S.pot);
        const n = Object.values(S.scr).reduce((a, b) => a + b, 0); ui.bag.n.textContent = n || ''; ui.msg.textContent = S.msg || ''; label();
      }
      function size() {
        if (!ui.cv) return; const w = Math.min(innerWidth - 16, 560), room = innerHeight - 312; T = Math.floor(w / COLS); ROWS = Math.max(7, Math.min(15, Math.floor(room / T))); if (ROWS % 2 === 0) ROWS--;
        K = Math.min(3, Math.ceil(devicePixelRatio || 1)); ui.cv.width = COLS * T * K; ui.cv.height = ROWS * T * K; ui.cv.style.width = COLS * T + 'px'; ui.cv.style.height = ROWS * T + 'px'; cx = ui.cv.getContext('2d'); cam = null;
        const px = T * K; load = A.load(px).then(() => { if (!dead && ui.cv && px === T * K) draw(); }); hud(); draw();
      }

      // ---- drawing ----
      const X = p => p % W, Y = p => p / W | 0, ease = x => x < 0 ? 0 : x > 1 ? 1 : x * (2 - x);
      function draw() {
        if (!S || !cx) return; const now = performance.now(), t = anim ? now - anim.t0 : 1e9, px = T * K, tl = A.tiles(S.theme, px);
        const at = (id, p) => { const m = anim?.move[id]; if (!m) return [X(p), Y(p)]; const k = ease((t - m.at) / m.d); return [X(m.from) + (X(m.to) - X(m.from)) * k, Y(m.from) + (Y(m.to) - Y(m.from)) * k]; };
        const [hx, hy] = at('hero', S.p), ox = hx - (COLS - 1) / 2, oy = hy - (ROWS - 1) / 2; cam = [ox, oy];
        cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = '#0d0f14'; cx.fillRect(0, 0, ui.cv.width, ui.cv.height);
        const P = (x, y) => [Math.round((x - ox) * px), Math.round((y - oy) * px)];
        const pic = (n, x, y, o = {}) => { const s = o.s || 1, c = A.sprite(n, Math.round(px * s)); if (!c) return; const [a, b] = P(x, y), w = px * s; cx.save(); cx.globalAlpha = o.a ?? 1; cx.translate(a + px / 2, b + px); if (o.flip) cx.scale(-1, 1); if (o.r) { cx.translate(0, -px / 2); cx.rotate(o.r); cx.translate(0, px / 2); } cx.drawImage(c, -w / 2, -w, w, w); cx.restore(); };
        const x0 = Math.floor(ox), y0 = Math.floor(oy);
        for (let y = Math.max(0, y0); y <= Math.min(H - 1, y0 + ROWS + 1); y++) for (let x = Math.max(0, x0); x <= Math.min(W - 1, x0 + COLS + 1); x++) {
          const p = y * W + x; if (!S.seen[p]) continue; const [a, b] = P(x, y), q = (Math.imul(x * 73856093 ^ y * 19349663, 0x5bd1e995) >>> 15) % 12, c = S.map[p] ? tl.floor[q < 8 ? 0 : 1 + q % 3] : y < H - 1 && S.map[p + W] ? tl.face[q < 8 ? 0 : 1 + q % 2] : tl.wall[q < 8 ? 0 : 1 + q % 2];
          cx.drawImage(c, a, b, px, px);
        }
        for (const m of S.marks) { const [a, b] = P(X(m.p), Y(m.p)); cx.fillStyle = m.t > 1 ? 'rgba(255,90,70,.3)' : 'rgba(255,60,45,.55)'; cx.fillRect(a + px * .04, b + px * .04, px * .92, px * .92); cx.strokeStyle = '#ff8a7c'; cx.lineWidth = px * .05; cx.strokeRect(a + px * .07, b + px * .07, px * .86, px * .86); }
        const late = p => anim && t < 60 && anim.got[p]; // things just picked up stay a moment
        for (const o of [...S.things, ...(anim ? Object.values(anim.got).filter(g => late(g.p)) : [])]) if (S.seen[o.p]) pic(o.k === 'shrine' && o.used ? 'shrineUsed' : o.k, X(o.p), Y(o.p));
        for (let y = Math.max(0, y0); y <= Math.min(H - 1, y0 + ROWS + 1); y++) for (let x = Math.max(0, x0); x <= Math.min(W - 1, x0 + COLS + 1); x++) { const p = y * W + x; if (S.seen[p] && !S.vis[p]) { const [a, b] = P(x, y); cx.fillStyle = 'rgba(10,11,18,.5)'; cx.fillRect(a, b, px, px); } }
        const shade = (x, y, s) => { const [a, b] = P(x, y); cx.fillStyle = 'rgba(8,8,16,.35)'; cx.beginPath(); cx.ellipse(a + px / 2, b + px * .93, px * .32 * s, px * .09 * s, 0, 0, 7); cx.fill(); };
        const mob = (m, a) => {
          let [x, y] = at(m.id, m.p); const lg = anim?.lunge[m.id]; if (lg) { const k = Math.sin(Math.PI * Math.min(1, Math.max(0, (t - lg.at) / 130))) * .35; x += (X(lg.to) - X(m.p)) * k; y += (Y(lg.to) - Y(m.p)) * k; }
          const big = m.boss ? 2 : 1, hop = anim?.move[m.id] ? Math.sin(Math.PI * Math.min(1, Math.max(0, (t - anim.move[m.id].at) / anim.move[m.id].d))) * .1 : 0; shade(x, y, big * .9); pic(m.k, x, y - hop, { s: big, flip: m.face === 'l', a: a ?? (m.k === 'ghost' ? .85 : 1) });
          const [q, b] = P(x, y); if (m.frozen > 0) { cx.fillStyle = 'rgba(120,210,255,.45)'; cx.fillRect(q + px * .08, b + px * .1, px * .84, px * .86); } if (m.burn > 0) { cx.fillStyle = '#ff8b3d'; cx.beginPath(); cx.arc(q + px * .84, b + px * .24, px * .1, 0, 7); cx.fill(); } if (m.poison > 0) { cx.fillStyle = '#7ee29f'; cx.beginPath(); cx.arc(q + px * .84, b + px * .24, px * .1, 0, 7); cx.fill(); }
          if (!m.awake && a == null) pic('sleep', x + .3, y - .55, { s: .5 });
          if (m.hp < m.max && a == null) { const w = px * (m.boss ? 1.5 : .8), l = q + (px - w) / 2, u = b - px * (m.boss ? 1.02 : .04); cx.fillStyle = '#14161b'; cx.fillRect(l - K, u - K, w + 2 * K, px * .11 + 2 * K); cx.fillStyle = '#ff5a4d'; cx.fillRect(l, u, w * Math.max(0, m.hp / m.max), px * .11); }
        };
        if (anim) for (const g of anim.gone) if (t < g.at + 160) mob(g.m, t < g.at ? 1 : 1 - (t - g.at) / 160);
        for (const m of S.mons.slice().sort((a, b) => a.p - b.p)) { const born = anim?.born[m.id]; if (S.vis[m.p] && !(born != null && t < born)) mob(m); }
        { let x = hx, y = hy; const lg = anim?.lunge.hero; if (lg) { const k = Math.sin(Math.PI * Math.min(1, Math.max(0, (t - lg.at) / 130))) * .35; x += (X(lg.to) - X(S.p)) * k; y += (Y(lg.to) - Y(S.p)) * k; } const m = anim?.move.hero, hop = m ? Math.sin(Math.PI * Math.min(1, Math.max(0, (t - m.at) / m.d))) * .1 : 0; shade(x, y, 1); pic(S.hero, x, y - hop, { flip: S.face === 'l', a: S.hide > 0 ? .45 : 1 }); }
        // lantern glow
        const cxp = (hx - ox + .5) * px, cyp = (hy - oy + .5) * px, g = cx.createRadialGradient(cxp, cyp, px * 2, cxp, cyp, px * 7); g.addColorStop(0, 'rgba(10,8,20,0)'); g.addColorStop(1, 'rgba(10,8,20,.42)'); cx.fillStyle = g; cx.fillRect(0, 0, ui.cv.width, ui.cv.height);
        if (anim) {
          for (const b of anim.burst) { const k = (t - b.at) / 260; if (k < 0 || k > 1) continue; cx.globalAlpha = (1 - k) * .8; cx.fillStyle = { fire: '#ff8b3d', frost: '#8fe3ff', spin: '#fff', slam: '#ff5a4d' }[b.c] || '#fff'; for (const p of b.ps) { const [a, c] = P(X(p), Y(p)); cx.beginPath(); cx.arc(a + px / 2, c + px / 2, px * (.25 + .35 * k), 0, 7); cx.fill(); } cx.globalAlpha = 1; }
          for (const s of anim.shot) { const k = (t - s.at) / 120; if (k < 0 || k > 1) continue; const dx = X(s.to) - X(s.from), dy = Y(s.to) - Y(s.from); pic(s.c, X(s.from) + dx * k, Y(s.from) + dy * k, { r: Math.atan2(dy, dx) }); }
          cx.textAlign = 'center'; cx.lineJoin = 'round';
          for (const f of anim.text) { const k = (t - f.at) / 620; if (k < 0 || k > 1) continue; const [a, b] = P(X(f.p), Y(f.p)); cx.globalAlpha = k > .7 ? (1 - k) / .3 : 1; cx.font = `800 ${px * (f.big ? .56 : .42)}px ui-rounded,system-ui,sans-serif`; cx.lineWidth = px * .1; cx.strokeStyle = '#14161b'; const y = b + px * (.3 - .55 * k) - (f.n || 0) * px * .36; cx.strokeText(f.s, a + px / 2, y); cx.fillStyle = f.c; cx.fillText(f.s, a + px / 2, y); cx.globalAlpha = 1; }
          if (t >= anim.end) { anim = null; draw(); }
        }
        if (S.hp < D.calc(S).max * .3 && !S.over) { cx.strokeStyle = 'rgba(255,60,45,.55)'; cx.lineWidth = px * .16; cx.strokeRect(0, 0, ui.cv.width, ui.cv.height); }
      }
      const busy = () => anim && performance.now() - anim.t0 < anim.hold;
      const frame = () => { raf = 0; if (dead || !ui.cv) return; draw(); if (anim) raf = requestAnimationFrame(frame); };

      // Turns the list of events from the rules into one short animation.
      function show(ev, was) {
        const a = { t0: performance.now(), move: {}, lunge: {}, gone: [], born: {}, burst: [], shot: [], text: [], got: {}, end: 0, hold: 0 }, seen = new Set(), used = {};
        const fight = ev.some(e => !e.ph && ['bump', 'shot', 'burst'].includes(e.t)), late = fight ? 150 : 0; let shotAt = 0;
        for (const e of ev) {
          let at = e.ph ? late : 0; const p = e.p ?? e.to, sees = p == null || S.vis[p] || was.vis[p];
          const say = (s, c, big) => { const n = used[p] = (used[p] ?? -1) + 1; a.text.push({ p, s: String(s), c, big, n: n % 4, at: at + 60 }); a.end = Math.max(a.end, at + 680); };
          if (e.t === 'move') { a.move[e.id] = { from: a.move[e.id]?.from ?? e.from, to: e.to, at, d: 115 }; a.end = Math.max(a.end, at + 115); a.hold = Math.max(a.hold, at + 105); }
          else if (e.t === 'blink') { a.burst.push({ ps: [e.from, e.to], c: 'frost', at }); a.end = Math.max(a.end, at + 260); }
          else if (e.t === 'bump') { a.lunge[e.id] = { to: e.to, at }; a.end = Math.max(a.end, at + 130); a.hold = Math.max(a.hold, at + 130); }
          else if (e.t === 'shot') { if (sees) { a.shot.push({ ...e, at }); shotAt = 100; a.end = Math.max(a.end, at + 130); a.hold = Math.max(a.hold, at + 130); } }
          else if (e.t === 'burst') { a.burst.push({ ps: e.ps, c: e.c, at }); a.end = Math.max(a.end, at + 270); a.hold = Math.max(a.hold, at + 160); }
          else if (e.t === 'hurt') { at += shotAt; if (sees) say(e.n + (e.crit ? '!' : ''), e.id === 'hero' ? '#ff8f84' : e.crit ? '#ffd21f' : '#fff', e.crit); }
          else if (e.t === 'miss') { if (sees) say('miss', '#c3c7d2'); } else if (e.t === 'heal') { a.text.push({ p: S.p, s: '+' + e.n, c: '#7ee29f', at: at + 60, n: 0 }); a.end = Math.max(a.end, at + 680); }
          else if (e.t === 'die') { const m = was.mons.find(m => m.id === e.id); if (m && sees) { a.gone.push({ m: { ...m, p: e.p, hp: m.max, awake: 1 }, at: at + 70 + shotAt }); a.end = Math.max(a.end, at + 240 + shotAt); } }
          else if (e.t === 'spawn') a.born[e.id] = at + 80;
          else if (e.t === 'wake') { if (sees) say('!', '#ffd21f', 1); }
          else if (e.t === 'get') { const o = was.things.find(o => o.p === e.p && o.k !== 'stairs'); if (o) a.got[e.p] = o; if (e.text) say(e.text, '#ffd21f'); }
          else if (e.t === 'level') { a.text.push({ p: S.p, s: 'Level up!', c: '#ffd21f', big: 1, at: at + 120, n: 1 }); a.end = Math.max(a.end, at + 760); }
          const n = e.t === 'burst' ? { fire: 'boom', slam: 'boom', frost: 'zap', spin: 'swish' }[e.c] : e.t === 'hurt' && e.id === 'hero' ? 'ouch' : e.t === 'get' && e.k !== 'gold' ? 'pick' : NOISE[e.t];
          if (n && sees && !seen.has(n)) { seen.add(n); Sound.play(n, 0, at / 1000); }
        }
        anim = a.end ? a : null; hud(); if (!raf) raf = requestAnimationFrame(frame); return a.hold;
      }

      // ---- taking turns ----
      const wait = ms => new Promise(r => setTimeout(r, ms));
      function go(a) {
        if (!S || S.over || S.asks.length) return null; const was = { vis: S.vis.slice(), mons: S.mons.map(m => ({ ...m })), things: S.things.map(t => ({ ...t })) }, floor = S.floor, ev = D.act(S, a);
        if (!ev.length) { hud(); return null; } save(); if (S.floor !== floor) { anim = null; cam = null; }
        const hold = show(ev, was); if (S.asks.length || S.over) { walk = 0; label(); asking = true; setTimeout(() => { asking = false; if (!dead) ask(); }, hold + 260); } return { ev, hold };
      }
      // Keeps stepping until something interesting happens.
      async function auto(next) {
        const me = ++autoId; walk = me; label();
        while (walk === me && !dead && S && !S.over) {
          const d = next(); if (!d) break; const near = new Set(S.mons.filter(m => S.vis[m.p]).map(m => m.id)), hp = S.hp, floor = S.floor, r = go({ a: 'move', d }); if (!r) break;
          await wait(Math.max(60, r.hold)); if (S && (S.hp < hp || S.floor !== floor || S.mons.some(m => S.vis[m.p] && !near.has(m.id)) || S.marks.length || r.ev.some(e => e.t === 'bump' && e.id === 'hero'))) break;
        }
        if (walk === me) { walk = 0; if (!dead && S) label(); }
      }
      let autoId = 0;
      function down() { dialog({ title: `Go down to floor ${S.floor + 1}?`, text: (S.floor + 1) % 5 === 0 ? 'Something big is moving down there. Make sure you are healthy!' : 'You can\'t come back up.', buttons: [{ label: 'Go down', go: 1, run: () => go({ a: 'down' }) }, { label: 'Not yet' }] }); }
      function tap(p) {
        if (walk) { walk = 0; return label(); } if (busy() || asking || !S || S.over) return;
        const m = S.mons.find(m => m.p === p && S.vis[p]), side = { [-1]: 'l', 1: 'r', [-W]: 'u', [W]: 'd' }[p - S.p];
        if (p === S.p) return S.things.some(t => t.k === 'stairs' && t.p === p) ? down() : go({ a: 'wait' });
        if (m) { if (side) return go({ a: 'move', d: side }); if (D.canShoot(S, p)) return go({ a: 'shoot', p }); const d = D.path(S, p); return d ? go({ a: 'move', d }) : toast('You can\'t reach that yet'); }
        if (side && S.map[p]) return go({ a: 'move', d: side }); if (!S.seen[p] || !S.map[p]) return;
        const crowd = S.mons.some(m => S.vis[m.p] && m.awake); if (crowd) { const d = D.path(S, p); return d && go({ a: 'move', d }); } // one step at a time in a fight
        auto(() => S.p === p ? null : D.path(S, p));
      }
      function touch() {
        const cv = ui.cv; let s = null;
        cv.addEventListener('pointerdown', e => { s = { x: e.clientX, y: e.clientY, id: e.pointerId }; });
        cv.addEventListener('pointermove', e => { if (!s || e.pointerId !== s.id) return; const dx = e.clientX - s.x, dy = e.clientY - s.y; if (Math.max(Math.abs(dx), Math.abs(dy)) < 26) return; s = null; step(Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 'r' : 'l' : dy > 0 ? 'd' : 'u'); });
        cv.addEventListener('pointerup', e => { if (!s || e.pointerId !== s.id) return; s = null; if (!cam) return; const r = cv.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / T + cam[0]), y = Math.floor((e.clientY - r.top) / T + cam[1]); if (x >= 0 && y >= 0 && x < W && y < H) tap(y * W + x); });
        cv.addEventListener('pointercancel', () => s = null);
      }
      function step(d) { if (walk) { walk = 0; return label(); } if (!busy() && !asking && !veil()) go({ a: 'move', d }); }

      // ---- choices ----
      function answer(c) { const was = { vis: S.vis.slice(), mons: S.mons.map(m => ({ ...m })), things: S.things.map(t => ({ ...t })) }, ev = D.resolve(S, c); save(); show(ev, was); if (S.asks.length || S.over) ask(); }
      const itemCard = (it, t) => h('div', { class: 'dgitem' }, it?.slot === 'weapon' && ARM[S.hero] ? h('div', { class: 'dgi', html: ARM[S.hero] }) : icon(it ? it.slot : 'lock'), h('div', {}, h('small', {}, t), h('b', {}, it ? it.name : 'Nothing'), h('span', {}, it ? it.text : '')));
      function ask() {
        if (!S || veil()) return; if (S.over && !S.asks.length) return ended(); const q = S.asks[0]; if (!q) return;
        if (q.k === 'level') { Sound.play('win'); dialog({ title: `Level ${S.lvl}!`, text: 'Choose one:', body: null, buttons: q.opts.map(o => ({ label: h('span', { class: 'dgopt' }, h('b', {}, o.name), h('small', {}, o.text)), run: () => answer(o.id) })) }); }
        else if (q.k === 'gear') { Sound.play('great'); dialog({ title: 'You found something!', body: h('div', {}, itemCard(q.item, 'New'), itemCard(q.cur, 'You have')), buttons: [{ label: q.cur ? 'Swap to the new one' : 'Put it on', go: 1, run: () => answer('take') }, { label: q.cur ? 'Keep the old one' : 'Leave it', run: () => answer('leave') }] }); }
        else if (q.k === 'shop') { const d = dialog({ title: 'Traveling shop', body: h('div', { class: 'dgshop' }, h('p', {}, `You have ${S.gold} gold.`), q.stock.map(o => h('button', { class: 'dgbuy', disabled: !!o.sold || o.cost > S.gold, onclick() { d(); Sound.play('coin'); answer(o.id); } }, h('span', {}, h('b', {}, o.name), h('small', {}, o.text)), h('em', {}, o.sold ? 'Sold' : o.cost + ' gold')))), buttons: [{ label: 'Leave the shop', go: 1, run: () => answer('leave') }] }); }
        else if (q.k === 'shrine') dialog({ title: 'Old shrine', body: icon('shrine', 'dgbig'), text: q.text, buttons: [{ label: 'Yes', go: 1, run: () => answer('yes') }, { label: 'No thanks', run: () => answer('no') }] });
        else if (q.k === 'won') { Sound.play('win'); dialog({ title: 'You beat the dragon!', body: icon('dragon', 'dgbig'), text: 'You can walk out as a champion, or keep going. The dungeon gets deeper and harder forever.', buttons: [{ label: 'Go deeper', go: 1, run: () => answer('deeper') }, { label: 'Leave as a champion', run: () => answer('leave') }] }); }
      }
      function bag() {
        const c = D.calc(S), use = id => { d(); go({ a: 'scroll', k: id }); };
        const d = dialog({ title: 'Your bag', body: h('div', { class: 'dgshop' }, ['weapon', 'armor', 'charm'].map(k => S.gear[k] ? itemCard(S.gear[k], cap(k)) : null), h('p', {}, `Attack ${c.atk}, defense ${c.def}, lucky hits ${Math.round(c.crit)}%, dodge ${Math.round(c.dodge)}%`),
          h('h3', {}, 'Scrolls'), Object.entries(D.SCROLLS).map(([id, s]) => h('button', { class: 'dgbuy', disabled: !S.scr[id], onclick: () => use(id) }, h('span', {}, h('b', {}, s.name), h('small', {}, s.text)), h('em', {}, S.scr[id] ? 'Use ×' + S.scr[id] : 'None')))),
          buttons: [{ label: 'Close', go: 1 }, { label: 'End this run', run: () => dialog({ title: 'Leave the dungeon?', text: 'This run ends, but you keep your gold.', buttons: [{ label: 'Keep playing', go: 1 }, { label: 'Leave', run: () => { S.over = { win: !!S.won, by: null, floor: S.floor }; S.asks = []; save(); ended(); } }] }) }] });
      }
      function ended() {
        const o = S.over; let fresh = []; if (!S.banked) { fresh = D.bank(meta, S); api.setPref('meta', meta); save(); Sound.play(o.win ? 'win' : 'lose'); }
        dialog({ title: o.win ? 'Champion of the dungeon!' : o.by ? 'Your hero fell' : 'Back to camp', body: icon(S.hero, 'dgbig'), text: [(o.by ? `Beaten by ${o.by} on floor ${o.floor}. ` : `You reached floor ${o.floor}. `) + `You beat ${S.kills} monster${S.kills === 1 ? '' : 's'} and brought back ${S.gold} gold.`, ...fresh.map(id => `New hero unlocked: ${D.HEROES[id].name}!`)], buttons: [{ label: 'Back to camp', go: 1, run: camp }] });
      }

      function stop() { walk = 0; autoId++; anim = null; cancelAnimationFrame(raf); raf = 0; asking = false; }
      const key = e => { if (veil() || !S || !ui.cv) return; const d = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd' }[e.key]; if (d) { e.preventDefault(); step(d); } else if (e.key === ' ') { e.preventDefault(); if (!busy() && !asking) go({ a: 'wait' }); } };
      const rs = () => { if (S && ui.cv) size(); };
      addEventListener('keydown', key); addEventListener('resize', rs);
      S = api.load(); if (S && S.v === 1) { board(); if (S.asks.length || S.over) ask(); } else camp();
      return () => { dead = true; stop(); removeEventListener('keydown', key); removeEventListener('resize', rs); };
    }
  };
  Games.push(G);
}
