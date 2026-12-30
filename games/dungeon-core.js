'use strict';
// Dungeon Delve rules: no screen code, no storage. A run is plain JSON (S). See Dungeon at the bottom for the API.
(() => {
  const W = 26, H = 26, N = W * H, DIR = { l: -1, r: 1, u: -W, d: W }, D4 = [-1, 1, -W, W], D8 = [-1, 1, -W, W, -W - 1, -W + 1, W - 1, W + 1];
  const R = n => Math.floor(Math.random() * n), span = (a, b) => a + R(b - a + 1), luck = p => Math.random() < p, pick = a => a[R(a.length)];
  const X = p => p % W, Y = p => Math.floor(p / W), far = (a, b) => Math.max(Math.abs(X(a) - X(b)), Math.abs(Y(a) - Y(b)));
  const near = (a, b) => Math.abs(X(a) - X(b)) + Math.abs(Y(a) - Y(b)) === 1;
  const inRange = (a, b, r) => (X(a) - X(b)) ** 2 + (Y(a) - Y(b)) ** 2 <= (r + .5) ** 2;
  const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = R(i + 1);[a[i], a[j]] = [a[j], a[i]]; } return a; };

  // ---- Content ----
  const THEMES = ['The Old Crypt', 'The Glow Caves', 'The Ember Halls'];
  // hp/atk/def: start, ga/gh: attack and health gained per level.
  const HEROES = {
    knight: { name: 'Knight', text: 'Tough and steady. Great for a first run.', weapon: 'sword', unlock: null, open: () => true,
      skill: { name: 'Spin Attack', text: 'Hit everyone around you, extra hard.', cd: 8 }, hp: 30, atk: 5, def: 3, crit: 5, dodge: 3, gh: 3, ga: .8 },
    ranger: { name: 'Ranger', text: 'Shoots arrows from 5 tiles away.', weapon: 'bow', unlock: 'Reach floor 4', open: m => (m.best || 0) >= 4,
      skill: { name: 'Triple Shot', text: 'Shoot up to 3 monsters at once.', cd: 9 }, hp: 20, atk: 2.5, def: 0, crit: 10, dodge: 6, gh: 1.6, ga: .25, range: 5, shot: 'arrow', close: .5, arm: .4 },
    mage: { name: 'Mage', text: 'Strong magic from 4 tiles away, but easily hurt.', weapon: 'staff', unlock: 'Beat 60 monsters in all', open: m => (m.kills || 0) >= 60,
      skill: { name: 'Fireball', text: 'A big blast around the nearest monster.', cd: 8 }, hp: 18, atk: 3, def: 0, crit: 5, dodge: 3, gh: 1.5, ga: .25, range: 4, shot: 'bolt', close: .6, arm: .4 },
    rogue: { name: 'Rogue', text: 'Lucky hits. Triple damage to monsters that have not noticed you.', weapon: 'dagger', unlock: 'Earn 300 gold in all', open: m => (m.earned || 0) >= 300,
      skill: { name: 'Vanish', text: 'Go unseen for 5 turns. Your next hit does triple damage.', cd: 12 }, hp: 26, atk: 5, def: 0, crit: 15, dodge: 7, gh: 2, ga: .5 },
  };
  // from/to: floors where it lives. Numbers are for its first floor and grow from there.
  const MONS = {
    rat: { name: 'Rat', text: 'Small and quick to bite.', hp: 8, atk: 5, def: 0, xp: 2, from: 1, to: 3 },
    bat: { name: 'Bat', text: 'Flutters about and is hard to hit.', hp: 6, atk: 5, def: 0, xp: 2, from: 1, to: 5, dodge: .2, wild: .35 },
    slime: { name: 'Slime', text: 'Splits in two when beaten.', hp: 13, atk: 8, def: 0, xp: 3, from: 2, to: 6 },
    slimelet: { name: 'Slimelet', text: 'A little piece of slime.', hp: 5, atk: 4, def: 0, xp: 1, from: 2, to: 0 },
    skeleton: { name: 'Skeleton', text: 'A rattly fighter.', hp: 17, atk: 9.5, def: 1, xp: 4, from: 2, to: 7 },
    archer: { name: 'Archer', text: 'Shoots from far away. Get close!', hp: 14, atk: 12, def: 0, xp: 5, from: 3, to: 8, range: 5, shot: 'arrow', wait: 2 },
    spider: { name: 'Spider', text: 'Its bite is poisonous.', hp: 21, atk: 12, def: 0, xp: 5, from: 4, to: 9, range: 3, shot: 'web', wait: 4, venom: 4 },
    ghost: { name: 'Ghost', text: 'Floats right through walls.', hp: 22, atk: 18, def: 0, xp: 6, from: 4, to: 10, dodge: .15, ghost: 1 },
    orc: { name: 'Orc', text: 'Big, loud and strong.', hp: 30, atk: 19.5, def: 2, xp: 7, from: 5, to: 10 },
    imp: { name: 'Imp', text: 'Throws little fireballs.', hp: 32, atk: 22.5, def: 1, xp: 8, from: 7, to: 10, range: 4, shot: 'fire', wait: 2 },
    golem: { name: 'Golem', text: 'Slow, but hits very hard.', hp: 75, atk: 38, def: 5, xp: 11, from: 7, to: 10, slow: 1 },
    warden: { name: 'Warden', text: 'A knight in thick armor.', hp: 61, atk: 28, def: 8, xp: 11, from: 8, to: 10 },
    ogre: { name: 'Ogre', text: 'Step off the marked tiles before it slams!', hp: 102, atk: 20.5, def: 2, xp: 25, from: 5, to: 0, big: 1 },
    dragon: { name: 'Dragon', text: 'Step off the marked lines before it breathes fire!', hp: 330, atk: 35, def: 5, xp: 60, from: 10, to: 0, big: 1 },
  };
  const SCROLLS = {
    blink: { name: 'Blink Scroll', text: 'Jump to a safe spot far away.' },
    fire: { name: 'Fire Scroll', text: 'Burn every monster you can see.' },
    frost: { name: 'Frost Scroll', text: 'Freeze every monster you can see.' },
    map: { name: 'Map Scroll', text: 'Show this whole floor.' },
  };
  const UPS = {
    hp: { name: 'Hearty Meals', text: 'Start with 2 more health.', n: 2, cost: [50, 120, 250] },
    pot: { name: 'Potion Shelf', text: 'Start with 1 more potion.', cost: [40, 100, 220] },
    atk: { name: 'Practice Yard', text: 'Hit a little harder.', n: .3, cost: [60, 140, 280] },
    luck: { name: 'Lucky Clover', text: 'Find more gold and better gear.', n: .05, cost: [40, 100, 200] },
  };
  const PERKS = {
    power: { name: 'Strong Arm', text: '+2 attack.', max: 99 },
    tough: { name: 'Tough Skin', text: '+2 defense.', max: 99 },
    heart: { name: 'Big Heart', text: '+8 health, and heal 8 now.', max: 99 },
    keen: { name: 'Keen Eye', text: '+10% chance of a big hit.', max: 4 },
    quick: { name: 'Quick Feet', text: '+7% chance to dodge.', max: 4 },
    cheer: { name: 'Victory Cheer', text: 'Heal 2 each time you beat a monster.', max: 3 },
    hands: { name: 'Fast Hands', text: 'Your skill is ready 2 turns sooner.', max: 2 },
    master: { name: 'Skill Master', text: 'Your skill does 35% more damage.', max: 3, not: 'rogue' },
    brew: { name: 'Better Brew', text: 'Potions heal more. Get 1 potion now.', max: 3 },
    prickly: { name: 'Prickly', text: 'Monsters that hit you up close take 3 damage.', max: 3 },
    purse: { name: 'Deep Pockets', text: 'Find 40% more gold.', max: 2 },
    brave: { name: 'Last Stand', text: '+40% attack when your health is low.', max: 2 },
    first: { name: 'First Strike', text: '+40% damage to monsters at full health.', max: 2 },
    mend: { name: 'Slow Mending', text: 'Heal 1 every 12 turns.', max: 3 },
    long: { name: 'Long Shot', text: 'Shoot 1 tile farther, and +1 attack.', max: 2, only: 'ranger mage' },
    chill: { name: 'Frosty Touch', text: '12% chance to freeze what you hit.', max: 3 },
    pages: { name: 'Bookworm', text: 'Get 3 scrolls now.', max: 3 },
  };
  const TIERS = {
    sword: ['Wooden Sword', 'Copper Sword', 'Iron Sword', 'Steel Sword', 'Silver Sword', 'Golden Sword', 'Star Sword'],
    bow: ['Twig Bow', 'Willow Bow', 'Hunting Bow', 'Oak Bow', 'Silver Bow', 'Golden Bow', 'Star Bow'],
    staff: ['Old Staff', 'Birch Staff', 'Amber Staff', 'Crystal Staff', 'Silver Staff', 'Golden Staff', 'Star Staff'],
    dagger: ['Butter Knife', 'Copper Dagger', 'Iron Dagger', 'Steel Dagger', 'Silver Dagger', 'Golden Dagger', 'Star Dagger'],
    armor: ['Wool Coat', 'Leather Vest', 'Studded Vest', 'Chain Shirt', 'Steel Plate', 'Golden Plate', 'Star Plate'],
    charm: ['Acorn Charm', 'Shell Charm', 'Copper Ring', 'Silver Ring', 'Moon Pendant', 'Golden Crown', 'Star Pendant'],
  };
  const FX = {
    burn: { of: 'of Embers', text: 'Hits can set monsters on fire.', slot: 'weapon' },
    frost: { of: 'of Frost', text: 'Hits can freeze monsters.', slot: 'weapon' },
    leech: { of: 'of Life', text: 'Some hits heal you 2.', slot: 'weapon charm' },
    crit: { of: 'of Luck', text: '+10% chance of a big hit.', slot: 'weapon charm' },
    thorns: { of: 'of Thorns', text: 'Monsters that hit you up close take 3 damage.', slot: 'armor' },
    dodge: { of: 'of the Fox', text: '+8% chance to dodge.', slot: 'armor charm' },
    hearty: { of: 'of the Bear', text: '+8 health.', slot: 'armor charm' },
    regen: { of: 'of Mending', text: 'Heal 1 every 12 turns.', slot: 'armor charm' },
    sight: { of: 'of the Owl', text: 'See 2 tiles farther.', slot: 'charm' },
    gold: { of: 'of Riches', text: 'Find 40% more gold.', slot: 'charm' },
    revive: { of: 'of the Phoenix', text: 'Saves you once, then the magic is used up.', slot: 'charm' },
  };

  // How fast monsters grow per floor below their first one, and again past floor 10.
  const GROW = { hp: .11, atk: .09, deepHp: .1, deepAtk: .08 };

  // ---- Events and small helpers ----
  let ev = [], ph = 0;
  const out = e => { e.ph = ph; ev.push(e); };
  const monAt = (S, p) => S.mons.find(m => m.p === p), thingAt = (S, p) => S.things.find(t => t.p === p);
  const free = (S, p) => S.map[p] && p !== S.p && !monAt(S, p), perk = (S, k) => S.perks[k] || 0;
  const seesMon = S => S.mons.filter(m => S.vis[m.p]);
  const fx = (S, k) => Object.values(S.gear).filter(i => i && i.fx === k).length;
  const bossFloor = f => f % 5 === 0;
  // A boss holds off the stairs, so its floor is always fully lit.
  function calc(S) {
    const h = HEROES[S.hero], g = Object.values(S.gear).filter(Boolean), sum = k => g.reduce((a, i) => a + (i[k] || 0), 0), l = S.lvl - 1, u = S.up;
    let atk = h.atk + h.ga * l + sum('atk') + 2 * perk(S, 'power') + perk(S, 'long') + UPS.atk.n * u.atk;
    if (S.hp * 3 <= S.max) atk *= 1 + .4 * perk(S, 'brave');
    return {
      atk: Math.round(atk), raw: atk, def: h.def + sum('def') + 2 * perk(S, 'tough'),
      crit: Math.min(75, h.crit + 10 * perk(S, 'keen') + 10 * fx(S, 'crit') + u.luck),
      dodge: Math.min(45, h.dodge + 7 * perk(S, 'quick') + 8 * fx(S, 'dodge')),
      max: Math.round(h.hp + h.gh * l + UPS.hp.n * u.hp + 8 * perk(S, 'heart') + 8 * fx(S, 'hearty') + (S.bonus || 0)),
      range: h.range ? h.range + perk(S, 'long') : 1, sight: bossFloor(S.floor) ? W : 7 + 2 * fx(S, 'sight'),
    };
  }
  // Keep max health in step with gear and level. Gaining max health also heals that much.
  function sync(S) { const m = Math.max(1, calc(S).max), up = m - S.max; S.max = m; S.hp = Math.min(m, S.hp + Math.max(0, up)); }
  function heal(S, n) { n = Math.min(Math.round(n), S.max - S.hp); if (n > 0) { S.hp += n; out({ t: 'heal', n }); } return Math.max(0, n); }
  const roll = (atk, def) => Math.max(1, Math.round(atk * (.85 + .3 * Math.random()) * 14 / (14 + def)));

  function line(S, a, b) { // true when no wall stands between a and b
    let x = X(a), y = Y(a); const x1 = X(b), y1 = Y(b), dx = Math.abs(x1 - x), dy = -Math.abs(y1 - y), sx = x < x1 ? 1 : -1, sy = y < y1 ? 1 : -1; let e = dx + dy;
    for (;;) {
      const e2 = 2 * e; if (e2 >= dy) { e += dy; x += sx; } if (e2 <= dx) { e += dx; y += sy; }
      if (x === x1 && y === y1) return true;
      if (!S.map[y * W + x]) return false;
    }
  }
  const sees = (S, a, b) => a === b || line(S, a, b) || line(S, b, a);
  function look(S) {
    const r = calc(S).sight, px = X(S.p), py = Y(S.p); S.vis.fill(0);
    const lit = [];
    for (let y = Math.max(0, py - r); y <= Math.min(H - 1, py + r); y++) for (let x = Math.max(0, px - r); x <= Math.min(W - 1, px + r); x++) {
      const p = y * W + x; if (S.map[p] && inRange(p, S.p, r) && sees(S, S.p, p)) lit.push(p);
    }
    for (const p of lit) { S.vis[p] = S.seen[p] = 1; for (const d of D8) if (!S.map[p + d]) S.vis[p + d] = S.seen[p + d] = 1; }
  }
  // Steps from `from` to every tile that ok(p) allows; -1 where there is no way.
  function flood(from, ok) {
    const dist = new Int16Array(N).fill(-1), q = [from]; dist[from] = 0;
    for (let i = 0; i < q.length; i++) for (const d of D4) { const n = q[i] + d; if (dist[n] < 0 && ok(n)) { dist[n] = dist[q[i]] + 1; q.push(n); } }
    dist.order = q; return dist;
  }
  // First step towards the nearest tile that goal(p) accepts.
  function route(from, ok, goal) {
    const back = new Int16Array(N).fill(-1), q = [from]; back[from] = from;
    for (let i = 0; i < q.length; i++) {
      let p = q[i];
      if (p !== from && goal(p)) { while (back[p] !== from) p = back[p]; return Object.keys(DIR).find(k => DIR[k] === p - from); }
      for (const d of D4) { const n = p + d; if (back[n] < 0 && ok(n)) { back[n] = p; q.push(n); } }
    }
    return null;
  }

  // ---- Items ----
  function makeItem(S, slot, bonus) {
    slot = slot || pick(['weapon', 'weapon', 'armor', 'armor', 'charm']);
    const lk = S.up.luck, tier = Math.max(1, Math.floor((S.floor + 1) / 2 + Math.random() * 1.3 + (bonus || 0) + lk * UPS.luck.n)), kind = slot === 'weapon' ? HEROES[S.hero].weapon : slot;
    const it = { slot, name: TIERS[kind][Math.min(6, tier)] };
    if (slot === 'weapon') it.atk = Math.max(1, Math.round((1 + tier + R(2)) * (HEROES[S.hero].arm || 1)));
    if (slot === 'armor') it.def = 1 + tier + R(2);
    if (slot === 'charm') { const v = Math.max(1, Math.round(tier / 2)); luck(.5) ? it.atk = v : it.def = v; }
    if (slot === 'charm' || luck(.3 + .04 * lk + .1 * (bonus || 0))) {
      it.fx = pick(Object.keys(FX).filter(k => FX[k].slot.includes(slot))); it.name += ' ' + FX[it.fx].of;
    }
    return describe(it);
  }
  function describe(it) {
    it.text = [it.atk && '+' + it.atk + ' attack.', it.def && '+' + it.def + ' defense.', it.fx && FX[it.fx].text].filter(Boolean).join(' ');
    return it;
  }
  function gain(S, k, n) { // potions and scrolls straight into the bag
    if (k === 'potion') { S.pot += n; return n > 1 ? n + ' potions' : 'a potion'; }
    const s = pick(['blink', 'fire', 'fire', 'frost', 'frost', 'map']); S.scr[s] += n; return 'a ' + SCROLLS[s].name;
  }
  function addGold(S, n) {
    n = Math.max(1, Math.round(n * (1 + .4 * perk(S, 'purse') + .4 * fx(S, 'gold') + .06 * S.up.luck))); S.gold += n; S.got += n; return n;
  }
  function makeStock(S) {
    const f = S.floor, it = makeItem(S, null, .8), s = pick(['blink', 'fire', 'frost']);
    return [
      { id: 'potion', name: 'Potion', text: 'Heals you when you drink it.', cost: 14 + 2 * f, sold: false },
      { id: 'scroll', s, name: SCROLLS[s].name, text: SCROLLS[s].text, cost: 12 + 2 * f, sold: false },
      { id: 'gear', item: it, name: it.name, text: it.text, cost: 24 + 6 * f, sold: false },
      { id: 'soup', name: 'Hot Soup', text: 'Heals you all the way, right now.', cost: 14 + 3 * f, sold: false },
      { id: 'lesson', name: 'Lesson', text: 'Pick a new power.', cost: 40 + 8 * f, sold: false },
    ];
  }
  const SHRINES = {
    gold: S => 'A quiet shrine. Leave ' + shrineCost(S) + ' gold to pick a new power?',
    trade: () => 'A glowing stone. Give up 5 health for good to get +2 attack?',
    calm: () => 'A bubbling spring. Drink to heal fully? The splash wakes every monster on this floor.',
    luck: () => 'A spinning wheel. Give it a try? You could win a prize or get a bump.',
  };
  const shrineCost = S => 25 + 6 * S.floor;

  // ---- Floors ----
  function carve(m, x, y, w, h) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) m[j * W + i] = 1; }
  function rooms(m) {
    const list = [];
    for (let t = 0; t < 90 && list.length < 8; t++) {
      const w = span(4, 7), h = span(4, 6), x = span(1, W - 1 - w), y = span(1, H - 1 - h);
      if (list.every(r => x > r.x + r.w || r.x > x + w || y > r.y + r.h || r.y > y + h)) { list.push({ x, y, w, h, c: (y + (h >> 1)) * W + x + (w >> 1) }); carve(m, x, y, w, h); }
    }
    const gap = (a, b) => Math.abs(X(a.c) - X(b.c)) + Math.abs(Y(a.c) - Y(b.c));
    const hall = (a, b) => { let x = X(a.c), y = Y(a.c); const flip = luck(.5), h = () => { while (x !== X(b.c)) { x += Math.sign(X(b.c) - x); m[y * W + x] = 1; } }, v = () => { while (y !== Y(b.c)) { y += Math.sign(Y(b.c) - y); m[y * W + x] = 1; } }; flip ? (h(), v()) : (v(), h()); };
    const inn = [list[0]], rest = list.slice(1);
    while (rest.length) {
      let best = null; for (const a of inn) for (const b of rest) if (!best || gap(a, b) < best[2]) best = [a, b, gap(a, b)];
      hall(best[0], best[1]); inn.push(best[1]); rest.splice(rest.indexOf(best[1]), 1);
    }
    for (let i = 0; i < 2; i++) { const a = pick(list), b = pick(list.filter(r => r !== a)); if (b && gap(a, b) < 18) hall(a, b); }
    return list.length >= 5;
  }
  function caves(m) {
    let a = Array.from({ length: N }, (_, p) => X(p) > 1 && Y(p) > 1 && X(p) < W - 2 && Y(p) < H - 2 && luck(.57) ? 1 : 0);
    for (let t = 0; t < 4; t++) a = a.map((v, p) => { if (!X(p) || !Y(p) || X(p) === W - 1 || Y(p) === H - 1) return 0; const n = D8.reduce((s, d) => s + a[p + d], v); return n >= 5 ? 1 : 0; });
    let best = []; const done = new Set();
    for (let p = 0; p < N; p++) if (a[p] && !done.has(p)) { const q = flood(p, n => a[n]).order; q.forEach(n => done.add(n)); if (q.length > best.length) best = q; }
    best.forEach(p => m[p] = 1); return best.length >= 190 && best.length <= 340;
  }
  function halls(m) {
    const cuts = [], split = (x, y, w, h) => {
      const tall = h > w || h === w && luck(.5), len = tall ? h : w;
      if (len < 11 || len < 14 && luck(.4)) { carve(m, x, y, w, h); if (w >= 7 && h >= 7) for (const i of [2, w - 3]) for (const j of [2, h - 3]) m[(y + j) * W + x + i] = 0; return; }
      const c = span(5, len - 6); cuts.push(tall ? { p: (y + c) * W + x, n: w, step: 1, side: W } : { p: y * W + x + c, n: h, step: W, side: 1 });
      if (tall) { split(x, y, w, c); split(x, y + c + 1, w, h - c - 1); } else { split(x, y, c, h); split(x + c + 1, y, w - c - 1, h); }
    };
    split(2, 2, W - 4, H - 4);
    for (const c of cuts) {
      const ok = []; for (let i = 0; i < c.n; i++) { const p = c.p + i * c.step; if (m[p - c.side] && m[p + c.side]) ok.push(p); }
      if (!ok.length) return false;
      mix(ok).slice(0, c.n > 12 ? 3 : 1).forEach(p => m[p] = 1);
    }
    return true;
  }
  function arena(m, theme) {
    carve(m, 6, 6, 14, 14);
    for (const [x, y] of [[6, 6], [19, 6], [6, 19], [19, 19]]) m[y * W + x] = 0;
    const posts = [[[9, 9], [16, 9], [9, 16], [16, 16]], [[8, 11], [17, 10], [10, 16], [15, 17]], [[9, 10], [16, 10], [9, 15], [16, 15]]][theme];
    for (const [x, y] of posts) m[y * W + x] = 0;
    return true;
  }
  const blocks = t => t.k === 'spikes' || t.k === 'shop' || t.k === 'shrine';

  function spawn(S, k, p, awake) {
    const M = MONS[k], f = S.floor, s = (1 + GROW.hp * Math.max(0, f - M.from)) * (1 + GROW.deepHp * Math.max(0, f - 10)), hp = Math.round(M.hp * s);
    const m = { id: S.nid++, k, p, hp, max: hp, awake: awake ? 1 : 0, frozen: 0, burn: 0, poison: 0, face: luck(.5) ? 'l' : 'r', cd: M.big ? 3 : 0, boss: M.big ? 1 : 0 };
    S.mons.push(m); return m;
  }
  const power = (S, m) => (m.weak ? .6 : 1) * MONS[m.k].atk * (1 + GROW.atk * Math.max(0, S.floor - MONS[m.k].from)) * (1 + GROW.deepAtk * Math.max(0, S.floor - 10));
  function anyMon(S) {
    const f = S.floor, ks = Object.keys(MONS).filter(k => { const M = MONS[k]; return M.to && M.from <= f && (M.to >= f || f > 10 && M.from > 2); });
    const w = ks.map(k => MONS[k].from === f ? .6 : 1); let r = Math.random() * w.reduce((a, b) => a + b, 0);
    return ks.find((k, i) => (r -= w[i]) < 0) || ks[0];
  }
  function build(S) {
    S.theme = [0, 0, 0, 1, 1, 1, 2, 2, 2, 2][(S.floor - 1) % 10];
    S.mons = []; S.things = []; S.marks = []; S.since = 0; S.poison = 0; S.hide = 0;
    while (!tryBuild(S));
    S.seen = Array(N).fill(0); S.vis = Array(N).fill(0); look(S);
  }
  function tryBuild(S) {
    const f = S.floor, boss = bossFloor(f), m = S.map = Array(N).fill(0); S.mons = []; S.things = [];
    if (!(boss ? arena(m, S.theme) : [rooms, caves, halls][S.theme](m))) return false;
    if (boss) {
      S.p = 18 * W + 12; spawn(S, f % 10 ? 'ogre' : 'dragon', 8 * W + 13, 1);
      S.things.push({ k: 'potion', p: 13 * W + 6 }, { k: 'scroll', s: pick(['blink', 'frost', 'fire']), p: 12 * W + 19 }); return true;
    }
    const open = []; for (let p = 0; p < N; p++) if (m[p]) open.push(p);
    S.p = pick(open); S.p = flood(S.p, p => m[p]).order.pop(); // begin at an edge of the floor
    const dist = flood(S.p, p => m[p]); if (dist.order.length !== open.length) return false;
    const late = dist.order.slice(Math.floor(open.length * .8)), end = pick(late), used = new Set([S.p, end]); S.things.push({ k: 'stairs', p: end });
    const put = (t, min, wide) => {
      for (let i = 0; i < 60; i++) {
        const p = pick(open); if (used.has(p) || dist[p] < min) continue;
        // Never let something you may want to avoid sit in the only way through.
        if (wide) { const bad = new Set(S.things.filter(blocks).map(t => t.p)); bad.add(p); if (flood(S.p, n => m[n] && !bad.has(n)).order.length !== open.length - bad.size) continue; if ([t.k === 'spikes' ? null : p, ...S.things.filter(o => o.k === 'shop' || o.k === 'shrine').map(o => o.p)].some(q => q != null && D4.every(d => !m[q + d] || bad.has(q + d)))) continue; }
        used.add(p); t.p = p; S.things.push(t); return true;
      }
      return false;
    };
    if (f % 3 === 0 && !put({ k: 'shop', stock: makeStock(S) }, 4, 1)) return false;
    if (luck(.5)) put({ k: 'shrine', s: pick(Object.keys(SHRINES)), used: false }, 4, 1);
    const chests = f < 3 ? 1 : span(1, 2); for (let i = 0; i < chests; i++) if (!put({ k: 'chest' }, 6)) return false;
    for (let i = span(2, 4); i > 0; i--) put({ k: 'gold', n: span(3, 6) + f }, 3);
    if (luck(f === 1 ? 1 : .7)) put({ k: 'potion' }, 5);
    if (luck(.65)) put({ k: 'scroll', s: pick(['blink', 'fire', 'frost', 'map']) }, 5);
    if (f > 1) for (let i = span(1, 3 + Math.min(4, f >> 1)); i > 0; i--) put({ k: 'spikes' }, 3, 1);
    const n = Math.min(12, Math.round(4.5 + f * .45 + Math.random() * 1.5));
    for (let i = 0; i < n; i++) for (let t = 0; t < 60; t++) {
      const p = pick(open); if (used.has(p) || dist[p] < 7 || sees(S, S.p, p) && inRange(S.p, p, 7)) continue;
      used.add(p); spawn(S, anyMon(S), p); break;
    }
    return true;
  }

  // ---- Fighting ----
  function die(S, by) {
    const it = Object.values(S.gear).find(i => i && i.fx === 'revive');
    if (it) {
      delete it.fx; it.name = it.name.replace(' of the Phoenix', ''); describe(it); S.hp = 0; S.poison = 0; out({ t: 'fx', name: 'revive' }); heal(S, S.max / 2); S.msg = 'Your charm saved you!'; return;
    }
    S.hp = 0; S.asks = []; S.marks = []; S.over = { win: !!S.won, by, floor: S.floor }; S.msg = 'You ran out of health.'; out({ t: 'die', id: 'hero', p: S.p, k: S.hero });
  }
  function hurtHero(S, n, by) { if (S.over) return; S.hp -= n; out({ t: 'hurt', id: 'hero', p: S.p, n, crit: false }); if (S.hp <= 0) die(S, by); }
  function monHits(S, m, mul, close) {
    const c = calc(S), M = MONS[m.k];
    if (luck(c.dodge / 100)) { out({ t: 'miss', id: 'hero', p: S.p }); S.msg = 'You dodged the ' + M.name + '!'; return; }
    const n = roll(power(S, m) * mul, c.def); S.msg = 'The ' + M.name + ' hit you for ' + n + '.'; hurtHero(S, n, M.name);
    if (S.over) return;
    if (M.venom) { S.poison = Math.max(S.poison, M.venom); S.msg += ' You are poisoned.'; }
    const back = 3 * (perk(S, 'prickly') + fx(S, 'thorns')); if (close && back) hurtMon(S, m, back);
  }
  function chill(m, n) { m.frozen = Math.max(m.frozen, m.boss ? Math.ceil(n / 2) : n); }
  function hurtMon(S, m, n, crit) {
    if (m.hp <= 0) return;
    m.hp -= n; m.awake = 1; out({ t: 'hurt', id: m.id, p: m.p, n, crit: !!crit }); if (m.hp <= 0) { m.hp = 0; beat(S, m); }
  }
  function heroHits(S, m, mul) {
    const c = calc(S), M = MONS[m.k], sneak = !m.awake || S.hide > 0;
    if (!sneak && M.dodge && luck(M.dodge)) { out({ t: 'miss', id: m.id, p: m.p }); S.msg = 'The ' + M.name + ' slipped away!'; m.awake = 1; return; }
    if (sneak && S.hero === 'rogue') mul *= 3;
    if (near(m.p, S.p)) mul *= HEROES[S.hero].close || 1;
    if (!m.awake) for (const o of S.mons) if (!o.awake && far(o.p, m.p) <= 4 && sees(S, o.p, m.p)) { o.awake = 1; out({ t: 'wake', id: o.id, p: o.p }); } // noise wakes its friends
    if (m.hp === m.max) mul *= 1 + .4 * perk(S, 'first');
    const crit = luck(c.crit / 100), n = roll(c.raw * mul * (crit ? 1.8 : 1), M.def * (1 + .08 * Math.max(0, S.floor - 10)));
    S.msg = (crit ? 'Big hit! ' : '') + 'You hit the ' + M.name + ' for ' + n + '.'; hurtMon(S, m, n, crit);
    if (fx(S, 'leech') && luck(.4)) heal(S, 2);
    if (m.hp <= 0) return;
    if (fx(S, 'burn') && luck(.35)) m.burn = 3;
    if (luck(.12 * perk(S, 'chill') + .15 * fx(S, 'frost'))) { chill(m, 2); out({ t: 'burst', ps: [m.p], c: 'frost' }); }
  }
  // Nearest open tile to p with nothing lying on it.
  const spot = (S, p) => { const q = S.map[p] ? flood(p, n => S.map[n]).order : S.map.map((v, i) => v ? i : -1).filter(i => i >= 0).sort((a, b) => far(a, p) - far(b, p)); return q.find(n => n !== S.p && !thingAt(S, n)); };
  const drop = (S, t, p) => { t.p = spot(S, p); if (t.p != null) S.things.push(t); };
  function beat(S, m) {
    const M = MONS[m.k], f = S.floor; S.mons.splice(S.mons.indexOf(m), 1); S.kills++;
    out({ t: 'die', id: m.id, p: m.p, k: m.k }); S.msg = 'You beat the ' + M.name + '!';
    if (perk(S, 'cheer')) heal(S, 2 * perk(S, 'cheer'));
    if (!m.late && M.to !== 0 && luck(.4)) { const n = addGold(S, span(1, 4) + f * .6); out({ t: 'get', p: m.p, k: 'gold', text: '+' + n + ' gold' }); }
    if (!m.late && !m.boss && luck(.045)) drop(S, { k: 'potion' }, m.p);
    if (m.k === 'slime') for (const p of mix([m.p, ...D4.map(d => m.p + d)].filter(p => free(S, p))).slice(0, 2)) { const c = spawn(S, 'slimelet', p, 1); c.cd = 1; if (m.late) c.late = 1; out({ t: 'spawn', id: c.id, p, k: 'slimelet' }); }
    xp(S, Math.max(1, Math.round(M.xp * (1 + .08 * Math.max(0, f - M.from)) * (m.late ? .3 : 1))));
    if (m.boss) {
      S.marks = []; for (const o of S.mons.slice()) { S.mons.splice(S.mons.indexOf(o), 1); out({ t: 'die', id: o.id, p: o.p, k: o.k }); }
      drop(S, { k: 'stairs' }, 9 * W + 13); drop(S, { k: 'chest', good: 1 }, 10 * W + 12); drop(S, { k: 'chest', good: 1 }, 10 * W + 14); drop(S, { k: 'gold', n: 15 + 3 * f }, 11 * W + 13);
      S.msg = 'You beat the ' + M.name + '! The stairs are open.';
      if (m.k === 'dragon' && !S.won) { S.won = true; S.asks.push({ k: 'won' }); }
    }
  }
  function perkOpts(S) {
    const ids = Object.keys(PERKS).filter(k => { const P = PERKS[k]; return perk(S, k) < P.max && P.not !== S.hero && (!P.only || P.only.includes(S.hero)); });
    return mix(ids).slice(0, 3).map(id => ({ id, name: PERKS[id].name, text: PERKS[id].text }));
  }
  function xp(S, n) {
    S.xp += n;
    while (S.xp >= S.next) {
      S.xp -= S.next; S.lvl++; S.next = Math.round(4 + 6 * S.lvl + .5 * S.lvl * S.lvl); sync(S); out({ t: 'level' }); heal(S, S.max * .2);
      S.asks.push({ k: 'level', opts: perkOpts(S) }); S.msg = 'Level ' + S.lvl + '! Pick a new power.';
    }
  }

  // ---- The monsters' half of a turn ----
  function stepMon(S, m, p) { out({ t: 'move', id: m.id, from: m.p, to: p }); if (X(p) !== X(m.p)) m.face = X(p) < X(m.p) ? 'l' : 'r'; m.p = p; }
  const inside = p => X(p) > 0 && Y(p) > 0 && X(p) < W - 1 && Y(p) < H - 1;
  function roam(S, m) {
    const go = D4.map(d => m.p + d).filter(p => (MONS[m.k].ghost ? inside(p) && p !== S.p && !monAt(S, p) : free(S, p)) && (thingAt(S, p) || {}).k !== 'spikes'); if (go.length) stepMon(S, m, pick(go));
  }
  const faceHero = (S, m) => { if (X(m.p) !== X(S.p)) m.face = X(S.p) < X(m.p) ? 'l' : 'r'; };
  function monTurn(S, m, dist) {
    const M = MONS[m.k];
    if (m.burn > 0) { m.burn--; hurtMon(S, m, 1 + Math.ceil(S.floor / 2)); if (m.hp <= 0) return; }
    if (m.poison > 0) { m.poison--; hurtMon(S, m, 1 + Math.floor(S.floor / 3)); if (m.hp <= 0) return; }
    if (m.frozen > 0) { m.frozen--; return; }
    if (!m.awake) {
      if (S.hide || !S.vis[m.p] || !inRange(m.p, S.p, 7)) return;
      const c = (near(m.p, S.p) ? .6 : .3) * (S.hero === 'rogue' ? .35 : 1); if (luck(c)) { m.awake = 1; out({ t: 'wake', id: m.id, p: m.p }); } return;
    }
    if (m.cd > 0) m.cd--;
    if (S.hide) { if (luck(.5)) roam(S, m); return; }
    if (M.slow && (m.rest = m.rest ? 0 : 1) === 0) return;
    if (m.boss && bossTurn(S, m)) return;
    if (M.wild && luck(M.wild)) return roam(S, m);
    if (near(m.p, S.p)) {
      if (m.k === 'slimelet' && m.cd) return;
      faceHero(S, m); out({ t: 'bump', id: m.id, to: S.p }); monHits(S, m, M.range && !M.venom ? .7 : 1, true); return;
    }
    if (M.range && !m.cd && inRange(m.p, S.p, M.range) && sees(S, m.p, S.p)) {
      m.cd = M.wait; faceHero(S, m); out({ t: 'shot', from: m.p, to: S.p, c: M.shot }); monHits(S, m, M.venom ? .5 : 1); return;
    }
    if (M.ghost) {
      const go = D4.map(d => m.p + d).filter(p => inside(p) && p !== S.p && !monAt(S, p)), len = p => Math.abs(X(p) - X(S.p)) + Math.abs(Y(p) - Y(S.p));
      go.sort((a, b) => len(a) - len(b)); if (go.length && len(go[0]) < len(m.p)) stepMon(S, m, go[0]); return;
    }
    const d = dist[m.p]; if (d < 0 || d > 24) return roam(S, m);
    if (M.range && d <= 3 && !M.venom && sees(S, m.p, S.p) && luck(.6)) return; // archers and imps like some room
    const go = mix(D4.map(e => m.p + e).filter(p => dist[p] >= 0 && dist[p] <= d && free(S, p))).sort((a, b) => dist[a] - dist[b]);
    const nap = S.mons.find(o => !o.awake && near(o.p, m.p) && dist[o.p] >= 0 && dist[o.p] < d); if (nap && !(go.length && dist[go[0]] < d)) { nap.awake = 1; out({ t: 'wake', id: nap.id, p: nap.p }); } // a sleeper in the doorway gets nudged
    if (go.length && (dist[go[0]] < d || luck(.5))) stepMon(S, m, go[0]);
  }
  // Marked tiles always leave at least one safe tile next to the hero.
  const fair = (S, ps) => ps.length && D4.some(d => { const p = S.p + d; return free(S, p) && !ps.includes(p) && (thingAt(S, p) || {}).k !== 'spikes'; });
  function bossTurn(S, m) {
    const M = MONS[m.k], low = m.hp * 2 <= m.max, ok = p => S.map[p];
    if (m.k === 'dragon' && low && !m.called) {
      m.called = 1; out({ t: 'fx', name: 'roar' }); S.msg = 'The Dragon calls for help!';
      for (const p of mix(D8.map(d => m.p + d).filter(p => free(S, p))).slice(0, 2)) { const c = spawn(S, 'imp', p, 1); c.cd = 2; c.late = c.weak = 1; c.hp = c.max = Math.ceil(c.hp / 2); out({ t: 'spawn', id: c.id, p, k: 'imp' }); }
      return true;
    }
    if (m.cd || !sees(S, m.p, S.p)) return false;
    let tries;
    if (m.k === 'ogre') {
      const sq = [[0, 1, W, W + 1], [0, -1, W, W - 1], [0, 1, -W, 1 - W], [0, -1, -W, -1 - W]].map(a => a.map(d => S.p + d).filter(ok));
      tries = mix(sq); if (far(m.p, S.p) === 1) tries.unshift(D8.map(d => m.p + d).filter(ok));
    } else {
      const ray = (p, d) => { const a = []; if (!ok(p)) return a; for (let q = p; ok(q); q += d) a.push(q); for (let q = p - d; ok(q); q -= d) a.push(q); return a; };
      tries = mix([1, W]).flatMap(d => { const o = d === 1 ? W : 1, a = ray(S.p, d); return low ? mix([o, -o]).map(e => [...a, ...ray(S.p + e, d)]).concat([a]) : [a]; });
    }
    const ps = tries.find(t => fair(S, t)); if (!ps) return false;
    S.marks = ps.map(p => ({ p, t: 1 })); m.cd = low ? 4 : 5; faceHero(S, m); out({ t: 'fx', name: 'mark' });
    S.msg = m.k === 'ogre' ? 'The Ogre lifts its club. Step off the marks!' : 'The Dragon takes a breath. Step off the marks!'; return true;
  }
  function strike(S, boss) {
    S.marks.forEach(k => k.t--); if (S.marks.some(k => k.t > 0)) return;
    const ps = S.marks.map(k => k.p); S.marks = []; out({ t: 'burst', ps, c: boss.k === 'ogre' ? 'slam' : 'fire' });
    if (ps.includes(S.p)) { const n = roll(power(S, boss) * 1.6, calc(S).def); S.msg = (boss.k === 'ogre' ? 'The slam' : 'The fire') + ' hit you for ' + n + '.'; hurtHero(S, n, MONS[boss.k].name); }
  }
  function foes(S) {
    ph = 1; const boss = S.mons.find(m => m.boss); let busy = null;
    if (S.marks.length) { if (!boss || boss.frozen) S.marks = []; else { busy = boss; strike(S, boss); } }
    const spikes = new Set(S.things.filter(t => t.k === 'spikes').map(t => t.p)), dist = flood(S.p, p => S.map[p] && !spikes.has(p));
    for (const m of S.mons.slice()) { if (S.over) break; if (m === busy || m.hp <= 0 || !S.mons.includes(m)) continue; monTurn(S, m, dist); }
    // Staying too long brings a visitor now and then.
    if (!S.over && !bossFloor(S.floor) && ++S.since > 260 && S.since % 40 === 0 && S.mons.length < 14) {
      const go = dist.order.filter(p => dist[p] > 9 && !S.vis[p] && free(S, p) && !thingAt(S, p));
      if (go.length) { const m = spawn(S, anyMon(S), pick(go), 1); m.late = 1; out({ t: 'spawn', id: m.id, p: m.p, k: m.k }); }
    }
    ph = 0;
  }

  // ---- The hero's half of a turn ----
  function arrive(S) {
    const t = thingAt(S, S.p); if (!t) return;
    const take = text => { S.things.splice(S.things.indexOf(t), 1); out({ t: 'get', p: S.p, k: t.k, text }); S.msg = 'You found ' + text.replace(/^\+/, '') + '.'; };
    if (t.k === 'gold') take('+' + addGold(S, t.n) + ' gold');
    else if (t.k === 'potion') { S.pot++; take('a potion'); }
    else if (t.k === 'scroll') { S.scr[t.s]++; take('a ' + SCROLLS[t.s].name); }
    else if (t.k === 'chest') {
      if (t.good || luck(.75)) { const item = makeItem(S, null, t.good ? 1 : 0); take(item.name); S.asks.push({ k: 'gear', item, cur: null }); }
      else take(luck(.4) ? gain(S, 'potion', 2) : luck(.5) ? gain(S, 'scroll', 1) : '+' + addGold(S, 12 + 4 * S.floor) + ' gold');
    }
    else if (t.k === 'spikes') { const n = 2 + Math.ceil(S.floor * .6); S.msg = 'Ouch, spikes! You lose ' + n + ' health.'; hurtHero(S, n, 'Spikes'); }
    else if (t.k === 'stairs') S.msg = 'The stairs down are here.';
    else if (t.k === 'shrine' && !t.used) S.asks.push({ k: 'shrine', text: SHRINES[t.s](S) });
    else if (t.k === 'shop') {
      S.asks.push({ k: 'shop', stock: t.stock }); S.msg = 'Welcome to the shop!';
      const g = t.stock.find(i => i.id === 'gear'), cur = S.gear[g.item.slot]; g.text = g.item.text + (cur && !g.sold ? ' Replaces your ' + cur.name + ' (' + cur.text.replace(/\.$/, '') + ').' : '');
    }
  }
  // Things that must be right when a question reaches the front of the line.
  function tidy(S) {
    const a = S.asks[0]; if (!a) return;
    if (a.k === 'gear') a.cur = S.gear[a.item.slot]; if (a.k === 'level' && a.opts.some(o => perk(S, o.id) >= PERKS[o.id].max)) a.opts = perkOpts(S);
  }
  const canShoot = (S, p) => { const c = calc(S); return !!HEROES[S.hero].range && p !== S.p && !!S.vis[p] && !!monAt(S, p) && inRange(S.p, p, c.range) && sees(S, S.p, p); };
  const faceTo = (S, p) => { if (X(p) !== X(S.p)) S.face = X(p) < X(S.p) ? 'l' : 'r'; };
  const dist2 = (a, b) => (X(a) - X(b)) ** 2 + (Y(a) - Y(b)) ** 2;
  const skillTurns = S => HEROES[S.hero].skill.cd - 2 * perk(S, 'hands');

  const DO = {
    move(S, a) {
      const d = DIR[a.d]; if (!d) return false;
      const to = S.p + d, m = monAt(S, to); faceTo(S, to);
      if (m) { out({ t: 'bump', id: 'hero', to }); heroHits(S, m, 1); S.hide = 0; return true; }
      if (!S.map[to]) return false;
      out({ t: 'move', id: 'hero', from: S.p, to }); S.p = to; S.msg = ''; look(S); arrive(S); return true;
    },
    wait(S) { S.msg = 'You wait a moment.'; return true; },
    shoot(S, a) {
      if (!canShoot(S, a.p)) { S.msg = HEROES[S.hero].range ? 'Too far away.' : 'You cannot shoot.'; return false; }
      faceTo(S, a.p); out({ t: 'shot', from: S.p, to: a.p, c: HEROES[S.hero].shot }); heroHits(S, monAt(S, a.p), 1); S.hide = 0; return true;
    },
    skill(S) {
      if (S.cd > 0) { S.msg = 'Your skill is ready in ' + S.cd + (S.cd === 1 ? ' turn.' : ' turns.'); return false; }
      const mul = 1 + .35 * perk(S, 'master'), list = seesMon(S).filter(m => sees(S, S.p, m.p)).sort((a, b) => dist2(a.p, S.p) - dist2(b.p, S.p));
      if (S.hero === 'knight') {
        const hit = D8.map(d => monAt(S, S.p + d)).filter(Boolean); if (!hit.length) { S.msg = 'No one is close enough.'; return false; }
        out({ t: 'fx', name: 'spin' }); out({ t: 'burst', ps: D8.map(d => S.p + d).filter(p => S.map[p]), c: 'spin' }); hit.forEach(m => heroHits(S, m, 1.5 * mul));
      } else if (S.hero === 'ranger') {
        const hit = list.filter(m => canShoot(S, m.p)).slice(0, 3); if (!hit.length) { S.msg = 'No one is in range.'; return false; }
        out({ t: 'fx', name: 'triple' }); faceTo(S, hit[0].p); hit.forEach(m => { out({ t: 'shot', from: S.p, to: m.p, c: 'arrow' }); heroHits(S, m, 1.5 * mul); });
      } else if (S.hero === 'mage') {
        const c = list[0]; if (!c) { S.msg = 'No monsters in sight.'; return false; }
        const at = c.p; out({ t: 'fx', name: 'fireball' }); faceTo(S, at); out({ t: 'shot', from: S.p, to: at, c: 'fire' });
        out({ t: 'burst', ps: [at, ...D8.map(d => at + d)].filter(p => S.map[p]), c: 'fire' });
        for (const m of S.mons.slice()) if (far(m.p, at) <= 1) { heroHits(S, m, 1.5 * mul); if (m.hp > 0) m.burn = Math.max(m.burn, 2); }
      } else { S.hide = 6; out({ t: 'fx', name: 'vanish' }); S.msg = 'Now you see me, now you don\'t!'; }
      S.cd = skillTurns(S) + 1; return true;
    },
    potion(S) {
      if (!S.pot) { S.msg = 'You have no potions.'; return false; }
      if (S.hp >= S.max && !S.poison) { S.msg = 'You feel fine already.'; return false; }
      S.pot--; S.poison = 0; out({ t: 'fx', name: 'potion' }); const n = heal(S, 5 + S.max * (.35 + .15 * perk(S, 'brew'))); S.msg = 'You heal ' + n + '.'; return true;
    },
    scroll(S, a) {
      const k = a.k; if (!SCROLLS[k] || !S.scr[k]) { S.msg = 'You have none of those.'; return false; }
      const list = seesMon(S); if ((k === 'fire' || k === 'frost') && !list.length) { S.msg = 'No monsters in sight.'; return false; }
      if (k === 'blink') {
        const bad = new Set(S.marks.map(m => m.p)), d = flood(S.p, p => S.map[p]), all = d.order.filter(p => free(S, p) && !thingAt(S, p) && !bad.has(p) && !D8.some(e => monAt(S, p + e))), safe = p => S.mons.reduce((s, m) => Math.min(s, m.awake ? far(p, m.p) : 9), 9);
        const go = mix(all).sort((x, y) => Math.min(12, d[y]) + 2 * safe(y) - Math.min(12, d[x]) - 2 * safe(x)).slice(0, 6); if (!go.length) { S.msg = 'There is nowhere to go.'; return false; }
        const to = pick(go); out({ t: 'fx', name: 'blink' }); out({ t: 'blink', from: S.p, to }); S.p = to; look(S); S.msg = 'Whoosh! You are somewhere else.';
      } else if (k === 'map') {
        out({ t: 'fx', name: 'map' }); for (let p = 0; p < N; p++) if (S.map[p]) { S.seen[p] = 1; for (const d of D8) S.seen[p + d] = 1; } S.msg = 'Now you know the whole floor.';
      } else {
        out({ t: 'fx', name: k }); out({ t: 'burst', ps: list.map(m => m.p), c: k });
        if (k === 'fire') { S.msg = 'Fire fills the room!'; for (const m of list) { hurtMon(S, m, roll(8 + 3 * S.floor, 0)); if (m.hp > 0) m.burn = 3; } }
        else { S.msg = 'Everyone freezes!'; for (const m of list) { chill(m, 6); m.awake = 1; } if (list.some(m => m.boss)) S.marks = []; }
      }
      S.scr[k]--; return true;
    },
  };
  function act(S, a) {
    ev = []; ph = 0; if (S.over || S.asks.length || !a) return [];
    if (a.a === 'down') {
      if ((thingAt(S, S.p) || {}).k !== 'stairs') { S.msg = 'Find the stairs first.'; return []; }
      S.floor++; S.turn++; build(S); out({ t: 'floor' }); if (S.cd) S.cd--; heal(S, S.max * .12); S.msg = 'Floor ' + S.floor + ': ' + THEMES[S.theme]; return ev;
    }
    const f = Object.prototype.hasOwnProperty.call(DO, a.a) && DO[a.a]; if (!f || !f(S, a)) return [];
    if (!S.over) {
      if (S.cd > 0) S.cd--; if (S.hide > 0) S.hide--;
      S.turn++;
      if (S.poison > 0) { S.poison--; const n = Math.min(1 + Math.floor(S.floor / 6), S.hp - 1); if (n > 0) hurtHero(S, n, 'Poison'); } // poison never finishes anyone off
      const r = perk(S, 'mend') + fx(S, 'regen'); if (r && S.turn % 12 === 0) heal(S, r);
      foes(S);
    }
    tidy(S); return ev;
  }

  // ---- Answers ----
  function wear(S, it) { S.gear[it.slot] = it; sync(S); look(S); S.msg = 'You put on the ' + it.name + '.'; if (it.slot === 'weapon') S.msg = 'You pick up the ' + it.name + '.'; }
  function addPerk(S, id) {
    S.perks[id] = perk(S, id) + 1; sync(S); if (id === 'brew') S.pot++; if (id === 'pages') for (let i = 0; i < 3; i++) gain(S, 'scroll', 1);
    S.msg = 'New power: ' + PERKS[id].name + '!';
  }
  function resolve(S, c) {
    ev = []; ph = 0; const a = S.asks[0]; if (!a || S.over) return [];
    if (a.k === 'level') { if (!a.opts.some(o => o.id === c)) return []; S.asks.shift(); addPerk(S, c); }
    else if (a.k === 'gear') {
      if (c === 'take') { S.asks.shift(); wear(S, a.item); }
      else if (c === 'leave') { S.asks.shift(); const n = addGold(S, 4 + S.floor); out({ t: 'get', p: S.p, k: 'gold', text: '+' + n + ' gold' }); S.msg = 'You trade it for ' + n + ' gold.'; } else return [];
    } else if (a.k === 'shop') {
      if (c === 'leave') { S.asks.shift(); S.msg = 'Come back soon!'; tidy(S); return ev; }
      const i = a.stock.find(i => i.id === c); if (!i) return [];
      if (i.sold) { S.msg = 'That one is sold.'; return []; } if (S.gold < i.cost) { S.msg = 'Not enough gold.'; return []; }
      if (c === 'soup' && S.hp >= S.max) { S.msg = 'You are not hungry.'; return []; }
      S.gold -= i.cost; i.sold = true; S.msg = 'You bought: ' + i.name + '.'; out({ t: 'get', p: S.p, k: c, text: i.name });
      const t = thingAt(S, S.p); if (t && t.stock) t.stock = a.stock;
      if (c === 'potion') S.pot++; else if (c === 'scroll') S.scr[i.s]++; else if (c === 'gear') { i.text = i.item.text; wear(S, { ...i.item }); } else if (c === 'soup') heal(S, S.max);
      else S.asks.unshift({ k: 'level', opts: perkOpts(S) });
    } else if (a.k === 'shrine') {
      if (c !== 'yes' && c !== 'no') return [];
      S.asks.shift(); if (c === 'yes') shrine(S, thingAt(S, S.p)); else S.msg = 'You leave it alone.';
    } else if (a.k === 'won') {
      if (c === 'leave') { S.asks = []; S.over = { win: true, by: null, floor: S.floor }; S.msg = 'You did it!'; }
      else if (c === 'deeper') { S.asks.shift(); S.msg = 'Deeper you go!'; } else return [];
    }
    tidy(S); return ev;
  }
  function shrine(S, t) {
    if (!t || t.used) return;
    if (t.s === 'gold') {
      const n = shrineCost(S); if (S.gold < n) { S.msg = 'You do not have enough gold.'; return; }
      S.gold -= n; S.asks.unshift({ k: 'level', opts: perkOpts(S) }); S.msg = 'The shrine glows. Pick a new power.';
    } else if (t.s === 'trade') { S.bonus = (S.bonus || 0) - 5; sync(S); S.perks.power = perk(S, 'power') + 1; S.msg = 'You feel stronger!'; }
    else if (t.s === 'calm') { heal(S, S.max); S.poison = 0; for (const m of S.mons) if (!m.awake) { m.awake = 1; out({ t: 'wake', id: m.id, p: m.p }); } S.msg = 'You feel great. Something heard you!'; }
    else {
      const r = Math.random();
      if (r < .35) { const n = addGold(S, 15 + 5 * S.floor); out({ t: 'get', p: S.p, k: 'gold', text: '+' + n + ' gold' }); S.msg = 'You win ' + n + ' gold!'; }
      else if (r < .75) { const x = luck(.5) ? 'potion' : 'scroll', text = gain(S, x, 1); out({ t: 'get', p: S.p, k: x, text }); S.msg = 'You win ' + text + '!'; }
      else { const n = Math.min(S.hp - 1, 3 + S.floor); if (n > 0) hurtHero(S, n, 'Wheel'); S.msg = 'Bonk! Not this time.'; }
    }
    t.used = true; out({ t: 'fx', name: 'shrine' });
  }

  // ---- Finding the way ----
  function path(S, to) {
    if (to === S.p || !(to >= 0 && to < N) || !S.seen[to] || !S.map[to] && !(S.vis[to] && monAt(S, to))) return null;
    const mon = new Set(seesMon(S).map(m => m.p)), hot = new Set(S.things.filter(t => t.k === 'spikes').map(t => t.p)), stop = new Set(S.things.filter(t => t.k === 'shop' || t.k === 'shrine' && !t.used).map(t => t.p));
    const ok = soft => p => p === to || S.map[p] && S.seen[p] && !mon.has(p) && !hot.has(p) && (soft || !stop.has(p));
    return route(S.p, ok(0), p => p === to) || route(S.p, ok(1), p => p === to);
  }
  function explore(S) {
    if (S.over || seesMon(S).length) return S.over ? null : 'enemy';
    const at = new Map(S.things.map(t => [t.p, t])), kind = p => (at.get(p) || {}).k, marked = new Set(S.marks.map(m => m.p));
    const want = p => ['gold', 'chest', 'potion', 'scroll'].includes(kind(p)), edge = p => D4.some(d => !S.seen[p + d]), down = p => kind(p) === 'stairs';
    const open = p => S.map[p] && S.seen[p], calm = p => open(p) && !marked.has(p) && !(at.has(p) && blocks(at.get(p)));
    for (const ok of [calm, open]) {
      const s = route(S.p, ok, want) || route(S.p, ok, edge); if (s) return s;
      if (down(S.p)) return 'stairs';
      const d = route(S.p, ok, down); if (d) return d;
    }
    const b = S.mons.find(m => m.boss); return b ? route(S.p, p => S.map[p], p => p === b.p) : null;
  }

  function newRun(hero, up) {
    if (!HEROES[hero]) hero = 'knight';
    const h = HEROES[hero], u = { hp: 0, pot: 0, atk: 0, luck: 0, ...up };
    const S = { v: 1, hero, up: u, floor: 1, theme: 0, map: [], seen: [], vis: [], p: 0, face: 'r', hp: 1, max: 1, lvl: 1, xp: 0, next: 10, gold: 0, got: 0, kills: 0, pot: 1 + u.pot,
      scr: { blink: 0, fire: 0, frost: 0, map: 0 }, gear: { weapon: describe({ slot: 'weapon', name: TIERS[h.weapon][0], atk: 1 }), armor: null, charm: null }, perks: {},
      cd: 0, hide: 0, poison: 0, turn: 0, since: 0, nid: 1, bonus: 0, won: false, mons: [], things: [], marks: [], asks: [], over: null, msg: 'Find the stairs. Good luck!' };
    S.max = S.hp = calc(S).max; build(S); return S;
  }
  function bank(meta, S) {
    if (S.banked) return [];
    const before = Object.keys(HEROES).filter(k => HEROES[k].open(meta)), add = (k, n) => meta[k] = (meta[k] || 0) + n; S.banked = true;
    add('gold', S.gold); add('earned', S.got); add('kills', S.kills); add('runs', 1); if (S.won) add('wins', 1); else meta.wins = meta.wins || 0;
    meta.best = Math.max(meta.best || 0, S.floor); return Object.keys(HEROES).filter(k => HEROES[k].open(meta) && !before.includes(k));
  }

  const api = { W, H, DIR, HEROES, MONS, SCROLLS, UPS, THEMES, PERKS, newRun, act, resolve, path, explore, canShoot, calc, bank, skillTurns, GROW };
  if (typeof window !== 'undefined') window.Dungeon = api; else globalThis.Dungeon = api;
})();
