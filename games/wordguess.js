'use strict';
{
  const LISTS = {
    Animals: 'elephant giraffe penguin dolphin kangaroo octopus squirrel raccoon hedgehog crocodile butterfly cheetah flamingo hamster jellyfish lobster ostrich panther rabbit seahorse tortoise walrus zebra buffalo chipmunk coyote dragonfly gorilla iguana koala leopard moose otter parrot porcupine rhinoceros salmon turkey vulture wolverine',
    Food: 'pancakes spaghetti hamburger popcorn avocado blueberry broccoli burrito cheesecake chocolate cinnamon coconut croissant cucumber dumpling eggplant grapefruit hot dog ice cream lasagna lemonade macaroni meatball milkshake mushroom omelet peanut butter pepperoni pickle pineapple pretzel pumpkin quesadilla sandwich strawberry taco waffle watermelon yogurt zucchini',
    'On the road': 'traffic light seat belt windshield gas station steering wheel license plate headlights road map stop sign speed limit rest area bridge tunnel highway motorcycle ambulance fire truck school bus tow truck bicycle roundabout detour parking lot suitcase sunglasses backpack flat tire car wash mountain billboard crosswalk drive through playlist road trip windmill farmhouse rainbow',
    Places: 'australia brazil canada egypt france germany iceland india italy jamaica japan mexico morocco new zealand norway peru portugal spain switzerland thailand paris london tokyo new york rome chicago hollywood hawaii alaska texas florida california grand canyon niagara falls mount everest amazon antarctica sahara desert',
    'Fun stuff': 'basketball trampoline birthday party video game roller coaster fireworks campfire treehouse superhero dinosaur pirate ship snowman skateboard swimming pool magic trick treasure map robot spaceship guitar drum set jigsaw puzzle board game bubble bath pillow fight water balloon scavenger hunt movie theater karaoke hide and seek sandcastle kite marshmallow'
  };
  // Phrases in the lists above that must stay together when splitting on spaces.
  const TWO = ['hot dog', 'ice cream', 'peanut butter', 'traffic light', 'seat belt', 'gas station', 'steering wheel', 'license plate', 'road map', 'stop sign', 'speed limit', 'rest area', 'fire truck', 'school bus', 'tow truck', 'parking lot', 'flat tire', 'car wash', 'drive through', 'road trip', 'new zealand', 'new york', 'grand canyon', 'niagara falls', 'mount everest', 'sahara desert', 'birthday party', 'video game', 'roller coaster', 'pirate ship', 'swimming pool', 'magic trick', 'treasure map', 'drum set', 'jigsaw puzzle', 'board game', 'bubble bath', 'pillow fight', 'water balloon', 'scavenger hunt', 'movie theater', 'hide and seek'];
  for (const k in LISTS) { let t = LISTS[k]; TWO.forEach(p => t = t.replace(p, p.replace(/ /g, '_'))); LISTS[k] = t.split(' ').map(w => w.replace(/_/g, ' ').toUpperCase()); }
  window.WordLists = LISTS;
  const MAX = 8, ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
  const G = {
    id: 'guess', name: 'Word Guess', color: '#5b3fb5', duel: 1, tag: () => { const s = Store.get('guess'); return s && !s.over ? 'Continue word' : 'For the whole car'; },
    icon: '<svg viewBox="0 0 120 78"><g font-family="ui-rounded,system-ui" font-weight="800" font-size="21" text-anchor="middle"><g fill="#fff"><rect x="7" y="8" width="24" height="32" rx="5"/><rect x="34" y="8" width="24" height="32" rx="5"/><rect x="88" y="8" width="24" height="32" rx="5"/></g><rect x="61" y="8" width="24" height="32" rx="5" fill="#ffd21f"/><g fill="#23262d"><text x="19" y="32">W</text><text x="46" y="32">O</text><text x="73" y="32">?</text><text x="100" y="32">D</text></g></g><rect x="7" y="54" width="105" height="15" rx="7.500" fill="#2f1f6b"/><rect x="10" y="57" width="62" height="9" rx="4.500" fill="#7ee29f"/></svg>',
    help: ['Goal: guess the secret word one letter at a time before the car runs out of gas.', 'Each wrong letter uses up some gas. Eight wrong letters and the tank is empty.', 'Playing together: one person types a secret word where nobody can see it, then everyone else calls out letters.', 'Playing alone: pick a topic and the phone chooses the word.'],
    mount(root, api) {
      let s, typed = '';
      const save = () => api.save(s);
      function setup() {
        s = null; api.save(null); typed = '';
        const o = api.pref('setup', { mode: 'secret', topic: 'Animals' }), topics = h('div', {}, h('h2', {}, 'Topic'), h('div', { class: 'chips' }, [...Object.keys(LISTS), 'Surprise me'].map(k => h('button', { class: 'btn' + (k === o.topic ? ' on' : ''), onclick(e) { o.topic = k; [...e.currentTarget.parentNode.children].forEach(b => b.classList.toggle('on', b === e.currentTarget)); } }, k)))), show = () => topics.style.display = o.mode === 'secret' ? 'none' : ''; show();
        root.replaceChildren(h('div', { class: 'setup' }, h('div', { class: 'big', style: '--c:' + G.color, html: G.icon }), h('div', {}, h('h2', {}, 'Who picks the word?'), seg([['secret', 'One of us'], ['phone', 'The phone']], o.mode, v => { o.mode = v; show(); })), topics,
          h('button', { class: 'btn go', onclick() { api.setPref('setup', o); o.mode === 'secret' ? type() : random(o.topic); } }, 'Start'), h('button', { class: 'btn', onclick: () => rules(G) }, 'How to play')));
      }
      function random(topic) {
        const t = LISTS[topic] ? topic : Object.keys(LISTS)[rnd(5)]; let seen = api.pref('seen', []), pool = LISTS[t].filter(w => !seen.includes(w));
        if (!pool.length) { seen = seen.filter(w => !LISTS[t].includes(w)); pool = LISTS[t]; }
        const w = pool[rnd(pool.length)]; api.setPref('seen', [...seen, w]); begin(w, t, topic);
      }
      function begin(w, hint, topic) { s = { w, hint, topic, got: '', over: 0 }; typed = ''; save(); draw(); }
      // Our own keyboard, so the iPhone's suggestions never show the secret word.
      const keys = (fn, state, extra) => h('div', { class: 'kb' }, ROWS.map((r, i) => h('div', {}, i === 2 && extra?.[0], [...r].map(c => h('button', { class: state?.(c) || '', 'data-k': c, disabled: !!state?.(c), onclick: () => fn(c) }, c)), i === 2 && extra?.[1])));
      function type() {
        root.replaceChildren(h('div', { class: 'typing' }, h('p', { class: 'note' }, 'Everyone else, look away!'), h('div', { class: 'secret', 'aria-live': 'polite' }, typed.replace(/ /g, '\u00a0') || 'Type a word or phrase'),
          keys(c => { if (typed.length < 24) typed += c; Sound.play('tap'); type(); }, null, [h('button', { class: 'wide', onclick() { if (typed && !typed.endsWith(' ') && typed.length < 23) typed += ' '; type(); } }, 'Space'), h('button', { class: 'wide', onclick() { typed = typed.slice(0, -1); type(); } }, 'Delete')]),
          h('div', { class: 'row' }, h('button', { class: 'btn', onclick: setup }, 'Back'), h('button', { class: 'btn go', disabled: typed.trim().length < 2, onclick: () => begin(typed.trim(), '', null) }, 'Hide it and start'))));
      }
      const wrong = () => [...s.got].filter(c => !s.w.includes(c)).length;
      function guess(c) {
        if (s.over || s.got.includes(c)) return; s.got += c;
        if ([...s.w].every(x => x === ' ' || s.got.includes(x))) s.over = 1; else if (wrong() >= MAX) s.over = 2;
        Sound.play(s.over ? s.over === 1 ? 'win' : 'lose' : s.w.includes(c) ? 'good' : 'bad');
        if (s.over && s.topic) { const r = api.pref('score', { won: 0, run: 0 }); s.over === 1 ? (r.won++, r.run++) : r.run = 0; api.setPref('score', r); }
        save(); draw(); if (s.over) setTimeout(() => root.isConnected && s?.over && ended(), 500);
      }
      function draw() {
        const gas = MAX - wrong(), r = api.pref('score', { won: 0, run: 0 }), long = Math.max(...s.w.split(' ').map(w => w.length));
        root.replaceChildren(h('div', { class: 'gas', role: 'status', 'aria-label': gas + ' wrong guesses left' }, h('span', {}, h('b', {}, gas ? `Gas: ${gas} left` : 'Out of gas'), h('span', {}, s.hint || 'Secret word')), h('div', {}, Array.from({ length: MAX }, (_, i) => h('i', { class: i < gas ? gas < 3 ? 'low' : 'full' : '' })))),
          h('div', { class: 'word', style: `--n:${Math.max(7, long)}` }, s.w.split(' ').map(w => h('div', {}, [...w].map(c => { const on = s.got.includes(c); return h('i', { class: on ? 'on' : s.over ? 'missed' : '' }, on || s.over ? c : ''); })))),
          keys(guess, c => s.got.includes(c) ? s.w.includes(c) ? 'yes' : 'no' : s.over ? 'off' : ''),
          h('div', { class: 'row' }, s.topic ? h('p', { class: 'tip' }, `Solved ${r.won}, ${r.run} in a row`) : null, h('button', { class: 'btn', onclick: () => s.over ? ended() : dialog({ title: 'Give up on this word?', buttons: [{ label: 'New word', go: 1, run: setup }, { label: 'Keep guessing' }] }) }, 'New word')));
      }
      function ended() { const t = s.topic; dialog({ title: s.over === 1 ? 'You got it!' : 'Out of gas', text: 'The word was ' + s.w + '.', buttons: [{ label: 'Next word', go: 1, run: () => t ? random(t) : type() }, { label: 'Change settings', run: setup }] }); }
      const key = e => { if (document.querySelector('.veil')) return; const c = e.key.toUpperCase(); if (s && /^[A-Z]$/.test(c)) guess(c); }; addEventListener('keydown', key);
      s = api.load(); if (!s) setup(); else { draw(); if (s.over) ended(); }
      return () => removeEventListener('keydown', key);
    }
  };
  Games.push(G);
}
