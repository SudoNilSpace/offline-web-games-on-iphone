'use strict';
// Sound effects are made on the spot; the piano plays recorded notes from piano/ following piano/songs.json.
const Sound = (() => {
  const ROOTS = [27, 33, 39, 42, 45, 48, 51, 54, 57, 60, 63, 66, 69, 72, 75, 78, 81, 84, 90, 96, 102];
  const set = { fx: 1, piano: 0, vol: 1, song: 0, ...Store.get('sound', {}) }, keep = () => Store.set('sound', set);
  let ctx = null, out = null, fx = null, room = null, hiss = null, songs = null, keys = null, loading = null, failed = false, play = null, onchange = null;

  // iPhones only allow sound after a tap, so this runs on every tap until sound is going.
  function wake() {
    if (document.hidden) return;
    try {
      if (!ctx) {
        if (!set.fx && !set.piano) return;
        // Mixes with other apps' music and obeys the silent switch.
        try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch { }
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        ({ out, fx, room, hiss } = desk(ctx));
      }
      if (ctx.state !== 'running') ctx.resume().catch(() => { });
      if (set.piano && !play) startPiano();
    } catch { }
  }
  function desk(c) {
    const out = c.createDynamicsCompressor(); out.threshold.value = -8; out.ratio.value = 6; out.connect(c.destination);
    const fx = c.createGain(); fx.gain.value = .5; fx.connect(out);
    const noise = (s, f) => { const b = c.createBuffer(1, s * c.sampleRate, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * f(i / d.length); return b; };
    const room = c.createConvolver(); room.buffer = noise(1.8, x => (1 - x) ** 4); const wet = c.createGain(); wet.gain.value = .16; room.connect(wet); wet.connect(out);
    return { out, fx, room, hiss: noise(1, () => 1) };
  }
  for (const t of ['touchend', 'pointerup', 'click', 'keydown']) document.addEventListener(t, wake, true);
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend().catch(() => { }); else ctx.resume().catch(() => { }); });

  // ---- effects ----
  function tone(f, d, o = {}) {
    const t = ctx.currentTime + (o.at || 0) + base, s = ctx.createOscillator(), g = ctx.createGain(); s.type = o.type || 'sine'; s.frequency.setValueAtTime(f, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.v || .3, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(g); g.connect(fx); s.start(t); s.stop(t + d + .02);
  }
  function puff(f, d, o = {}) {
    const t = ctx.currentTime + (o.at || 0) + base, s = ctx.createBufferSource(), q = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = hiss; s.loop = true; q.type = o.type || 'bandpass'; q.frequency.setValueAtTime(f, t); if (o.to) q.frequency.exponentialRampToValueAtTime(o.to, t + d); q.Q.value = o.q || 1;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.v || .3, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(q); q.connect(g); g.connect(fx); s.start(t, Math.random() * .5); s.stop(t + d + .02);
  }
  const run = (fs, gap, d, o) => fs.forEach((f, i) => tone(f, d, { ...o, at: i * gap }));
  const LIST = {
    tap: () => tone(620, .05, { v: .1, type: 'triangle' }),
    place: () => { tone(230, .09, { v: .5, to: 150, type: 'triangle' }); puff(1700, .035, { v: .3 }); },
    capture: () => { tone(300, .08, { v: .45, to: 120, type: 'triangle' }); puff(1100, .06, { v: .5 }); tone(170, .13, { v: .5, to: 90, type: 'triangle', at: .07 }); },
    check: () => { LIST.place(); run([660, 880], .1, .2, { v: .22, type: 'triangle' }); },
    flip: () => { puff(1500, .05, { v: .25 }); puff(2300, .05, { v: .25, at: .06 }); },
    pad: n => tone([262, 294, 330, 392, 440, 523, 587, 659, 784][n] || 262, .42, { v: .34, type: 'triangle' }),
    slide: () => puff(700, .09, { v: .16, to: 1300 }),
    merge: n => tone(220 * 2 ** ((n || 1) / 6), .2, { v: .34, type: 'triangle' }),
    good: () => run([660, 880], .07, .18, { v: .26, type: 'triangle' }),
    great: () => run([523, 659, 784], .07, .24, { v: .28, type: 'triangle' }),
    bad: () => tone(190, .2, { v: .32, to: 120, type: 'triangle' }),
    pick: () => tone(420, .07, { v: .2, to: 560, type: 'triangle' }),
    card: () => puff(2600, .07, { v: .3, to: 1400 }),
    clear: n => run([523, 659, 784, 1047].slice(0, 2 + Math.min(2, n || 1)), .06, .24, { v: .28, type: 'triangle' }),
    eat: () => { tone(330, .08, { v: .36, to: 660, type: 'triangle' }); puff(1900, .04, { v: .2 }); },
    stone: n => { for (let i = 0; i < (n || 1); i++) { tone(900 + (i % 3) * 130, .05, { v: .2, at: i * .06, type: 'triangle' }); puff(2600, .02, { v: .16, at: i * .06 }); } },
    draw: () => puff(3200, .1, { v: .16, q: 2 }),
    pour: () => { for (let i = 0; i < 4; i++) tone(330 + i * 75, .09, { v: .2, at: i * .05, to: 420 + i * 75 }); },
    splash: () => { puff(900, .4, { v: .4, to: 350, type: 'lowpass' }); tone(420, .16, { v: .15, to: 180, at: .03 }); },
    boom: () => { puff(700, .5, { v: .8, to: 90, type: 'lowpass' }); tone(120, .4, { v: .6, to: 45 }); },
    win: () => { run([523, 659, 784, 1047], .11, .32, { v: .3, type: 'triangle' }); run([523, 659, 784], 0, .7, { v: .14, type: 'triangle' }); tone(1047, .7, { v: .2, at: .44, type: 'triangle' }); },
    lose: () => run([392, 349, 311, 262], .15, .3, { v: .26, type: 'triangle' }),
    hit: () => { puff(1300, .06, { v: .45, to: 500 }); tone(210, .09, { v: .45, to: 110, type: 'triangle' }); },
    ouch: () => { tone(260, .16, { v: .45, to: 130, type: 'sawtooth' }); puff(500, .1, { v: .4, type: 'lowpass' }); },
    pop: () => { tone(480, .12, { v: .3, to: 170, type: 'triangle' }); puff(1800, .08, { v: .2, at: .03 }); },
    shoot: () => puff(1500, .12, { v: .32, to: 3600, q: 2 }),
    swish: () => puff(900, .22, { v: .4, to: 2600, q: 2 }),
    zap: () => { run([880, 1175, 1568], .04, .16, { v: .18 }); puff(4200, .2, { v: .1 }); },
    coin: () => run([988, 1319], .06, .16, { v: .2, type: 'triangle' }),
    steps: () => { for (let i = 0; i < 4; i++) { tone(150 - i * 14, .09, { v: .4, to: 80, at: i * .13, type: 'triangle' }); puff(600, .05, { v: .22, at: i * .13 }); } },
    even: () => run([440, 440], .16, .24, { v: .24, type: 'triangle' }),
  };
  let base = 0;
  // at = seconds to wait first
  function fxPlay(name, n, at) { if (!set.fx || !ctx || ctx.state !== 'running') return; base = at || 0; try { LIST[name](n); } catch (e) { console.error('sound', name, e); } base = 0; }
  document.addEventListener('click', e => { if (e.target.closest?.('.btn,.seg button,.ic,.sign')) fxPlay('tap'); });

  // ---- piano ----
  async function load() {
    const get = async f => { const r = await fetch(f); if (!r.ok) throw Error(f); return r; };
    const list = await (await get('piano/songs.json')).json(), buf = {};
    await Promise.all(ROOTS.map(async m => { const a = await (await get(`piano/${m}.mp3`)).arrayBuffer(); buf[m] = await new Promise((ok, no) => ctx.decodeAudioData(a, ok, no)); }));
    songs = list; keys = buf;
  }
  function strike(c, bus, t, len, n, v, live) {
    const r = ROOTS.reduce((a, b) => Math.abs(b - n) < Math.abs(a - n) ? b : a), s = c.createBufferSource(), g = c.createGain(), loud = (v / 100) ** 1.7;
    s.buffer = keys[r]; s.playbackRate.value = 2 ** ((n - r) / 12); g.gain.setValueAtTime(loud, t); g.gain.setTargetAtTime(0, t + len, .11); s.connect(g); g.connect(bus); s.start(t); s.stop(t + len + .8);
    if (live) { live.add(s); s.onended = () => { live.delete(s); g.disconnect(); }; }
  }
  const LOUD = [.45, .9, 1.6];
  function startPiano() {
    const me = play = { live: new Set(), i: 0, bus: null, timer: null }; failed = false; tell();
    (loading ||= load()).then(() => {
      if (play !== me) return; me.bus = ctx.createGain(); me.bus.gain.value = LOUD[set.vol]; me.bus.connect(out); me.bus.connect(room); me.t = ctx.currentTime + .4; tell();
      // Schedules well ahead, because the chess player can keep the phone busy for over a second.
      const step = () => {
        const n = songs[set.song % songs.length].n;
        while (me.i < n.length && me.t + n[me.i] / 100 < ctx.currentTime + 3) { me.t += n[me.i] / 100; me.t = Math.max(me.t, ctx.currentTime); strike(ctx, me.bus, me.t, n[me.i + 1] / 100, n[me.i + 2], n[me.i + 3], me.live); me.i += 4; me.last = Math.max(me.last || 0, me.t + n[me.i - 3] / 100); }
        if (me.i >= n.length && ctx.currentTime > me.last + 2) { set.song = (set.song + 1) % songs.length; keep(); me.i = 0; me.last = 0; me.t = ctx.currentTime + .5; tell(); }
      };
      step(); me.timer = setInterval(step, 400);
    }).catch(() => { loading = null; if (play === me) { play = null; failed = true; tell(); } });
  }
  function stopPiano() {
    const p = play; play = null; if (!p) return; clearInterval(p.timer); if (!p.bus) return;
    p.bus.gain.setTargetAtTime(0, ctx.currentTime, .05); setTimeout(() => { p.live.forEach(s => { try { s.stop(); } catch { } }); p.bus.disconnect(); }, 350);
  }
  const tell = () => onchange && onchange();
  const now = () => !set.piano ? ['Piano is off', 'Eleven famous pieces, about half an hour'] : failed ? ['Piano could not load', 'Open the app once on Wi-Fi, then try again'] : !songs ? ['Loading the piano…', 'This takes a moment'] : [songs[set.song % songs.length].title, songs[set.song % songs.length].by];
  function panel() {
    const np = h('div', { class: 'np', role: 'status' }), next = h('button', { class: 'btn', onclick() { if (!songs) return; stopPiano(); set.song = (set.song + 1) % songs.length; keep(); startPiano(); } }, 'Next piece');
    onchange = () => { const [a, b] = now(); np.replaceChildren(h('b', {}, a), h('span', {}, b)); next.disabled = !set.piano || !songs; }; onchange();
    const part = (t, s) => h('div', {}, h('h3', {}, t), s), sw = [[1, 'On'], [0, 'Off']];
    dialog({
      title: 'Sound', body: h('div', { class: 'snd' },
        part('Sound effects', seg(sw, set.fx, v => { set.fx = v; keep(); wake(); })),
        part('Classical piano', seg(sw, set.piano, v => { if (v === set.piano) return; set.piano = v; keep(); if (v) wake(); else stopPiano(); tell(); })),
        part('Piano volume', seg([[0, 'Soft'], [1, 'Medium'], [2, 'Loud']], set.vol, v => { set.vol = v; keep(); if (play?.bus) play.bus.gain.setTargetAtTime(LOUD[v], ctx.currentTime, .08); })),
        h('div', { class: 'nprow' }, np, next),
        h('p', {}, 'No sound? Turn off silent mode and turn up the volume.'),
        h('p', { class: 'credit' }, 'Piano recordings: Salamander Grand Piano by Alexander Holm, CC BY 3.0, shortened. Scores: Mutopia Project, public domain.')),
      buttons: [{ label: 'Done', go: 1, run: () => onchange = null }]
    });
  }
  const button = () => h('button', { class: 'ic', 'aria-label': 'Sound', onclick: panel, html: '<svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path fill="currentColor" d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z"/><path d="M15.500 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12"/></svg>' });
  return { play: fxPlay, button, names: Object.keys(LIST),
    // For tests only: what is going on right now, and an offline render of part of a piece.
    state: () => ({ ctx: ctx?.state, piano: !!play?.bus, song: set.song, i: play?.i, live: play?.live.size, failed }),
    async render(song, secs, vol = 1) { const c = new OfflineAudioContext(1, secs * 44100, 44100), d = desk(c), b = c.createGain(); b.gain.value = LOUD[vol]; b.connect(d.out); b.connect(d.room); let t = .1; const n = songs[song].n; for (let i = 0; i < n.length; i += 4) { t += n[i] / 100; if (t > secs) break; strike(c, b, t, n[i + 1] / 100, n[i + 2], n[i + 3]); } return (await c.startRendering()).getChannelData(0); } };
})();
