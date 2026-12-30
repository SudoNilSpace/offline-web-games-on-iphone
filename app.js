'use strict';
const Games = [];
const Motion = !matchMedia('(prefers-reduced-motion:reduce)').matches;

// h('div',{class:'x',onclick:f}, child, ...) builds an element.
function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'html') e.innerHTML = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat().filter(k => k != null && k !== false));
  return e;
}
const Store = {
  get(k, d) { try { const v = localStorage.getItem('roadtrip.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { v == null ? localStorage.removeItem('roadtrip.' + k) : localStorage.setItem('roadtrip.' + k, JSON.stringify(v)); } catch { } },
};
const rnd = n => Math.floor(Math.random() * n);
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1);[a[i], a[j]] = [a[j], a[i]]; } return a; }
const clock = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');

function dialog({ title, text, body, buttons, left }) {
  const veil = h('div', { class: 'veil', role: 'dialog', 'aria-label': title });
  veil.append(h('div', { class: 'dlg' + (left ? ' left' : '') }, h('h2', {}, title), body,
    (text ? [].concat(text) : []).map(t => h('p', {}, t)),
    h('div', { class: 'btns' }, (buttons || [{ label: 'OK', go: 1 }]).map(b =>
      h('button', { class: 'btn' + (b.go ? ' go' : ''), onclick() { veil.remove(); b.run && b.run(); } }, b.label)))));
  document.getElementById('app').append(veil);
  return () => veil.remove();
}
function toast(t) {
  document.querySelectorAll('.toast').forEach(x => x.remove());
  const e = h('div', { class: 'toast', role: 'status' }, t);
  document.body.append(e); setTimeout(() => e.remove(), 2200);
}
function seg(options, value, change) {
  const box = h('div', { class: 'seg' }, options.map(([v, label]) =>
    h('button', { class: v === value ? 'on' : '', onclick(e) {
      [...box.children].forEach(b => b.classList.toggle('on', b === e.currentTarget)); change(v);
    } }, label)));
  return box;
}
function stat(label) { const b = h('b', {}, '0'); const e = h('div', { class: 'stat' }, b, label); e.set = v => b.textContent = v; return e; }

// Calls fn('l'|'r'|'u'|'d'). With repeat, one long drag can turn several times.
function onSwipe(el, fn, repeat) {
  let p = null;
  el.addEventListener('pointerdown', e => { p = [e.clientX, e.clientY]; });
  el.addEventListener('pointermove', e => {
    if (!p) return;
    const dx = e.clientX - p[0], dy = e.clientY - p[1];
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
    fn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : (dy > 0 ? 'd' : 'u'));
    p = repeat ? [e.clientX, e.clientY] : null;
  });
  for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, () => p = null);
  const key = e => { const d = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd' }[e.key]; if (d) { e.preventDefault(); fn(d); } };
  addEventListener('keydown', key);
  return () => removeEventListener('keydown', key);
}

// The rules, with a picture when the game has one.
const rules = (g, label) => dialog({ title: 'How to play', left: 1, body: g.art ? h('div', { class: 'art', html: g.art }) : null, text: g.help, buttons: [{ label: label || 'Got it', go: 1 }] });
let leave = null;
function openGame(g) {
  const app = document.getElementById('app');
  const root = h('main', { class: 'game' });
  app.replaceChildren(h('header', { class: 'top' },
    h('button', { class: 'ic', 'aria-label': 'All games', onclick: home, html: '<svg width="24" height="24" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 4 7 12l8 8"/></svg>' }),
    h('span', { class: 'ic' }), h('h1', {}, g.name), Sound.button(),
    h('button', { class: 'ic', 'aria-label': 'How to play', onclick: () => rules(g) }, '?')), root);
  scrollTo(0, 0);
  leave = g.mount(root, {
    load: () => Store.get(g.id, null), save: s => Store.set(g.id, s),
    pref: (k, d) => Store.get(g.id + '.' + k, d), setPref: (k, v) => Store.set(g.id + '.' + k, v),
  }) || null;
  // Two-player games have a How to play button on their start screen instead.
  if (!g.duel && !g.big && !Store.get(g.id + '.seen')) { Store.set(g.id + '.seen', 1); if (!document.querySelector('.veil')) rules(g, 'Play'); }
}

const HERO = `<svg viewBox="0 0 640 250" aria-hidden="true">
<circle cx="452" cy="92" r="44" fill="#ffd21f"/><g fill="#fff"><path transform="translate(-165 -18)" d="M520 62h54a10 10 0 0 0 0-20 17 17 0 0 0-31-6 12 12 0 0 0-19 6 10 10 0 0 0-4 20z"/></g>
<path d="M0 170h60l22-44h84l18 44h90l14-30h70l16 30h60l26-58h70l26 58h84v80H0z" fill="#d8573a"/><path d="M82 126h84l6 14H76zm206 14h70l5 10h-80zm172-28h70l6 14h-82z" fill="#b8412a"/>
<path d="M0 168h640v82H0z" fill="#f2a45c"/><path d="M0 196c120-16 210 6 320-4s220-12 320 2v56H0z" fill="#e88d43"/>
<path d="M313 168h14l130 82H183z" fill="#2a2d35"/><path d="M319 172h2l1 10h-4zm-1 16h4l2 14h-8zm-3 22h10l3 20h-16zm-4 28h18l2 12h-22z" fill="#ffd21f"/>
<g fill="#1f7f55"><path transform="translate(50 -6)" d="M106 236v-22H94a9 9 0 0 1-9-9v-13h8v13h13v-34a7 7 0 0 1 14 0v42h12v-15h8v15a9 9 0 0 1-9 9h-11v14z"/><path transform="translate(-42 -20)" d="M516 226v-16h-8a6 6 0 0 1-6-6v-8h6v7h8v-22a5 5 0 0 1 10 0v28h8v-9h6v9a7 7 0 0 1-7 7h-7v10z"/></g>
<g transform="translate(330 192)"><path d="M4 18 10 4a5 5 0 0 1 5-3h26a5 5 0 0 1 5 3l6 14z" fill="#e0342b"/><path d="M11 16l4-10h26l4 10z" fill="#bfeaf9"/><rect y="16" width="56" height="18" rx="6" fill="#e0342b"/><path d="M5 32h11v8H5zm35 0h11v8H40z" fill="#14161b"/><path d="M4 21h9v6H4zm39 0h9v6h-9z" fill="#ffd21f"/><path d="M19 22h18v7H19z" fill="#fff"/><path d="M12-8h32v9H12z" fill="#7a4a2b"/></g></svg>`;

function home() {
  if (leave) { leave(); leave = null; }
  document.querySelectorAll('.toast,.piece.fly').forEach(e => e.remove());
  const sign = g => h('button', { class: 'sign' + (g.light ? ' lt' : '') + (g.big ? ' wide' : ''), style: '--c:' + g.color, onclick: () => openGame(g) },
    h('div', { html: g.icon }), g.big ? h('span', { class: 'nm' }, g.name) : g.name, h('small', {}, g.tag ? g.tag() : ''));
  document.getElementById('app').replaceChildren(
    h('header', { class: 'hero', html: HERO }, h('h1', {}, 'Road Trip', h('br'), 'Games'), Sound.button()),
    h('main', { class: 'lane' }, h('div', { class: 'status', id: 'status', role: 'status' }),
      h('h2', {}, 'Big adventure'), h('div', { class: 'signs one' }, Games.filter(g => g.big).map(sign)),
      h('h2', {}, 'Two players, or vs the phone'), h('div', { class: 'signs' }, Games.filter(g => g.duel).map(sign)),
      h('h2', {}, 'Play solo'), h('div', { class: 'signs' }, Games.filter(g => !g.duel && !g.big).map(sign))));
  scrollTo(0, 0);
  showStatus();
}

// ---- offline ----
const standalone = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
let swFailed = !('serviceWorker' in navigator);
async function savedOffline() {
  try {
    if (swFailed || !(await navigator.serviceWorker.getRegistration())?.active) return false;
    const c = await caches.open(CACHE);
    return (await Promise.all(FILES.map(f => c.match(f)))).every(Boolean);
  } catch { return false; }
}
async function showStatus() {
  const ok = await savedOffline(), e = document.getElementById('status');
  if (!e) return;
  let cls = '', a, b;
  if (ok && standalone()) { cls = 'ok'; a = 'Ready to play offline'; b = 'All the games are saved in this icon.'; }
  else if (ok) { a = 'One more step for offline play'; b = 'In Safari, tap Share, then Add to Home Screen. Then open the new icon once while you still have Wi-Fi.'; }
  else if (swFailed) { cls = 'bad'; a = 'Not saved for offline play'; b = 'Open the link in Safari with Wi-Fi on, and not in a private tab.'; }
  else { a = 'Saving the games…'; b = 'Stay on Wi-Fi until this turns green.'; }
  e.className = 'status ' + cls;
  e.replaceChildren(h('i'), h('div', {}, h('b', {}, a), b));
}
function start() {
  home();
  if (swFailed) return;
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) toast('Update saved. Close and reopen to get it.'); showStatus(); });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(() => navigator.serviceWorker.ready).then(showStatus)
    .catch(async () => { if (!await savedOffline()) swFailed = true; showStatus(); });
  let n = 0; const t = setInterval(async () => { if (++n > 60 || await savedOffline()) clearInterval(t); showStatus(); }, 1000);
  try { navigator.storage?.persist?.().catch(() => { }); } catch { }
}
