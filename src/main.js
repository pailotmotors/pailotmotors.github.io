import {gsap} from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import {createScene, S} from './scene.js';
import {PRODUCTS, productPhoto} from './products.js';

gsap.registerPlugin(ScrollTrigger);
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const reducedMQ = matchMedia('(prefers-reduced-motion: reduce)');
const fine = matchMedia('(hover: hover) and (pointer: fine)');
let motionOn = !reducedMQ.matches;
let lenis = null;
const isMobile = () => innerWidth < 760;

/* ============ Scene ============ */
const scene = createScene($('#scene'));
if (!scene) { $('#scene-back').style.backgroundImage = 'url(assets/models/112F-preview.png)'; $('#scene-back').style.backgroundSize = 'contain'; $('#scene-back').style.backgroundRepeat = 'no-repeat'; $('#scene-back').style.backgroundPosition = '70% 50%'; }
const SC = scene || {render() {}, resize() {}, addCallouts() {}, bindDom() {}, setMotion() {}, load: async p => p(1), isReady: () => false, startFilm() {}};
SC.bindDom();

/* ============ Tachometer dial (SVG) ============ */
(function tach() {
  const ns = 'http://www.w3.org/2000/svg';
  const mk = (n, a, p) => { const e = document.createElementNS(ns, n); for (const k in a) e.setAttribute(k, a[k]); p.append(e); return e; };
  const outer = $('#tach-outer'), mid = $('#tach-mid'), inner = $('#tach-inner');
  mk('circle', {r: 470, fill: 'none', stroke: 'rgba(120,230,230,.25)', 'stroke-width': 1}, outer);
  for (let i = 0; i < 120; i++) {
    const a = i * 3 * Math.PI / 180, long = i % 5 === 0, r1 = 470, r2 = long ? 440 : 454;
    mk('line', {x1: Math.cos(a) * r1, y1: Math.sin(a) * r1, x2: Math.cos(a) * r2, y2: Math.sin(a) * r2, stroke: long ? 'rgba(25,224,208,.7)' : 'rgba(150,230,230,.3)', 'stroke-width': long ? 2 : 1}, outer);
  }
  mk('circle', {r: 395, fill: 'none', stroke: 'rgba(120,230,230,.22)', 'stroke-width': 1, 'stroke-dasharray': '3 11'}, mid);
  mk('circle', {r: 380, fill: 'none', stroke: 'rgba(25,224,208,.55)', 'stroke-width': 3, 'stroke-dasharray': '260 2130'}, mid);
  mk('circle', {r: 380, fill: 'none', stroke: 'rgba(255,106,43,.7)', 'stroke-width': 3, 'stroke-dasharray': '90 2300', 'stroke-dashoffset': -900}, mid);
  for (let i = 0; i < 12; i++) {
    const a = i * 30 * Math.PI / 180, t = mk('text', {x: Math.cos(a) * 330, y: Math.sin(a) * 330, 'text-anchor': 'middle', 'dominant-baseline': 'middle', transform: `rotate(${i * 30 + 90} ${Math.cos(a) * 330} ${Math.sin(a) * 330})`}, inner);
    t.textContent = String(i * 250).padStart(4, '0');
  }
  mk('circle', {r: 300, fill: 'none', stroke: 'rgba(120,230,230,.18)'}, inner);
})();

/* ============ Smooth scroll ============ */
function startLenis() {
  if (lenis) return;
  lenis = new Lenis({lerp: .09, wheelMultiplier: .95});
  lenis.on('scroll', ScrollTrigger.update);
  lenis.on('scroll', onScrollVel);
}
function stopLenis() { if (lenis) { lenis.destroy(); lenis = null; } }
const lenisTick = t => lenis && lenis.raf(t * 1000);
gsap.ticker.add(lenisTick);
gsap.ticker.lagSmoothing(0);
gsap.ticker.add(() => { if (!document.querySelector('dialog[open]')) SC.render(); });
if (motionOn) startLenis();

let ribbonTween;
function onScrollVel(e) {
  if (!ribbonTween) return;
  const v = e.velocity || 0;
  gsap.to(ribbonTween, {timeScale: 1 + Math.min(14, Math.abs(v) * .7) * (v < 0 ? -1 : 1), duration: .4, overwrite: true});
  gsap.to(ribbonTween, {timeScale: 1, duration: 1.4, delay: .4, overwrite: 'auto'});
  gsap.to('.ribbon', {skewY: -1.2 + Math.max(-3, Math.min(3, v * .12)), duration: .5, overwrite: 'auto'});
}

/* anchor links */
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'); if (!a) return;
  const id = a.getAttribute('href'); if (id.length < 2) return;
  const t = $(id); if (!t) return;
  e.preventDefault(); closeMenu();
  if (lenis) lenis.scrollTo(t, {duration: 1.8, easing: x => 1 - Math.pow(1 - x, 4)});
  else t.scrollIntoView();
});

/* ============ Preloader + loading ============ */
const loaderNum = $('#loader-num'), loaderBar = $('#loader-bar'), loaderNote = $('#loader-note');
const prog = {v: 0};
function setProgress(p) { gsap.to(prog, {v: p, duration: .5, ease: 'power2.out', overwrite: true, onUpdate() { const n = Math.round(prog.v * 100); loaderNum.textContent = String(n).padStart(3, '0'); loaderBar.style.transform = `scaleX(${prog.v})`; }}); }
const failTimer = setTimeout(() => { loaderNote.textContent = 'Still loading the 112F — large CAD model…'; }, 9000);

let heroReady = false;
SC.load(setProgress).catch(err => {
  console.warn(err);
  $('#scene-back').style.backgroundImage = 'url(assets/models/112F-preview.png)';
  $('#scene-back').style.backgroundSize = 'contain'; $('#scene-back').style.backgroundRepeat = 'no-repeat'; $('#scene-back').style.backgroundPosition = '70% 50%';
}).finally(() => {
  clearTimeout(failTimer); setProgress(1);
  gsap.delayedCall(.75, intro);
});

/* ============ Intro ============ */
function intro() {
  loaderNote.textContent = 'Ready.';
  const tl = gsap.timeline({defaults: {ease: 'power4.out'}});
  S.reveal = 0; S.scanI = 0;
  tl.to('.loader-inner', {opacity: 0, y: -20, duration: .5, ease: 'power2.in'})
    .to('.lp-top', {yPercent: -100, duration: 1.2, ease: 'expo.inOut'}, '>-.05')
    .to('.lp-bottom', {yPercent: 100, duration: 1.2, ease: 'expo.inOut'}, '<')
    .set('#loader', {display: 'none'})
    .add(() => { document.body.classList.remove('is-loading'); heroReady = true; ScrollTrigger.refresh(); }, '<.5')
    .fromTo(S, {reveal: 0, s: POSES.hero.s * .8, ry: -1.6, scanI: 1, scan: 0}, {reveal: 1, s: POSES.hero.s, ry: POSES.hero.ry, scan: 1, duration: 3, ease: 'power3.inOut', onComplete() { driving = true; if (motionOn) SC.startFilm(); }}, '<.1')
    .fromTo('h1 .line-in', {yPercent: 115, rotate: 3}, {yPercent: 0, rotate: 0, duration: 1.4, stagger: .12}, '<.2')
    .fromTo('.hero-over,.hero-intro,.hero-cta .btn,.hero-since,.hero-top .mono', {y: 24, opacity: 0}, {y: 0, opacity: 1, duration: 1, stagger: .08}, '<.4')
    .fromTo('.spec-chip', {x: 40, opacity: 0}, {x: 0, opacity: 1, duration: 1, stagger: .1}, '<.2')
    .fromTo('.site-header', {y: -80, opacity: 0}, {y: 0, opacity: 1, duration: 1.1}, '<')
    .fromTo('.hero-bottom,.hero-hint,.hud', {opacity: 0}, {opacity: 1, duration: 1}, '<.3')
    .fromTo('.tach', {scale: .8, rotate: -40}, {scale: 1, rotate: 0, duration: 2.6, ease: 'power3.out'}, '<-.6')
    .fromTo('.giant-bg span', {yPercent: 12, opacity: 0}, {yPercent: 0, opacity: 1, duration: 2, ease: 'power3.out'}, '<');
  if (!motionOn) { tl.progress(1); driving = true; }
}

/* ============ Scroll choreography ============ */
const POSES = {
  hero: {x: .25, y: -.03, s: .56, rx: .12, ry: -.6, rz: 0, explode: 0, grid: 1, rings: 1, opacity: 1, tach: 1, giant: 1, callouts: 0, scanI: 0, particles: 1},
  eng0: {x: .24, y: 0, s: .75, rx: .1, ry: -.9, rz: 0, explode: 0, grid: .7, rings: .6, opacity: 1, tach: .5, giant: 0, callouts: 0, scanI: 0, particles: 1},
  eng1: {x: .19, y: -.04, s: .28, rx: .22, ry: -.55, rz: 0, explode: 1, grid: .5, rings: .1, opacity: 1, tach: .3, giant: 0, callouts: 1, scanI: 0, particles: .8},
  eng2: {x: .24, y: .02, s: .95, rx: .1, ry: -1.25, rz: 0, explode: .08, grid: .6, rings: 1, opacity: 1, tach: .3, giant: 0, callouts: 0, scanI: 0, particles: 1},
  range: {x: 0, y: .3, s: .5, rx: .2, ry: -.4, rz: 0, explode: 0, grid: .25, rings: .3, opacity: .45, tach: 0, giant: 0, callouts: 0, scanI: 0, particles: .6},
  about: {x: .2, y: 0, s: 1.3, rx: .05, ry: -2.3, rz: 0, explode: 0, grid: .3, rings: .2, opacity: .32, tach: 0, giant: 0, callouts: 0, scanI: 1, particles: .7},
  ind: {x: .3, y: .05, s: .6, rx: .1, ry: -3.2, rz: 0, explode: 0, grid: .1, rings: 0, opacity: 0, tach: 0, giant: 0, callouts: 0, scanI: 0, particles: .5},
  cat: {x: 0, y: 0, s: .4, rx: .1, ry: -3.6, rz: 0, explode: 0, grid: 0, rings: 0, opacity: 0, tach: 0, giant: 0, callouts: 0, scanI: 0, particles: .6},
  contact: {x: .05, y: -.12, s: 1.35, rx: .14, ry: -4.1, rz: 0, explode: 0, grid: .8, rings: 1, opacity: .55, tach: .3, giant: 0, callouts: 0, scanI: 0, particles: 1}
};
if (innerWidth / innerHeight < .8) { // portrait / phones: centre the motor above the copy
  const my = {hero: .22, eng0: .22, eng1: .2, eng2: .2, range: .36, about: .24, ind: .1, cat: .1, contact: .26};
  for (const k in my) { POSES[k].x = 0; POSES[k].y = my[k]; }
  POSES.hero.s = .8; POSES.eng0.s = .78; POSES.eng1.s = .3; POSES.eng1.rz = .9; POSES.eng1.y = .19; POSES.eng2.s = .85; POSES.about.s = .9; POSES.contact.s = .9;
}
/* One controller owns the motor's scroll pose: find the two poses around the current
   scroll position, blend them, and ease the motor towards the result every frame. */
let stops = [], driving = false;
function measure() {
  const vh = innerHeight;
  const top = sel => { const el = $(sel), box = el.parentElement.classList.contains('pin-spacer') ? el.parentElement : el; return box.getBoundingClientRect().top + scrollY; };
  const eng = top('#engineering'), len = $('#engineering').offsetHeight - vh;
  const list = [[0, 'hero'], [eng, 'eng0'], [eng + len * .38, 'eng1'], [eng + len * .6, 'eng1'], [eng + len * .96, 'eng2'], [top('#range'), 'range']];
  let prev = 'range';
  for (const [sel, pose, end] of [['#about', 'about', .3], ['#industries', 'ind', .3], ['#catalogue', 'cat', .3], ['#contact', 'contact', .2]]) {
    const t = top(sel); list.push([t - vh, prev], [t - vh * end, pose]); prev = pose;
  }
  for (let i = 1; i < list.length; i++) list[i][0] = Math.max(list[i][0], list[i - 1][0] + 1);
  stops = list;
}
ScrollTrigger.addEventListener('refresh', measure);
gsap.ticker.add((time, deltaMs) => {
  if (!driving || !stops.length) return;
  const y = scrollY; let i = 0; while (i < stops.length - 2 && stops[i + 1][0] <= y) i++;
  const [y0, a] = stops[i], [y1, b] = stops[i + 1];
  let u = Math.min(1, Math.max(0, (y - y0) / (y1 - y0))); u = u * u * (3 - 2 * u);
  const follow = motionOn ? 1 - Math.exp(-Math.min(64, deltaMs) / 150) : 1;
  for (const k in POSES[a]) S[k] += (POSES[a][k] + (POSES[b][k] - POSES[a][k]) * u - S[k]) * follow;
});
let triggers = [];
function build() {
  triggers.forEach(t => t.kill()); triggers = [];
  const mark = () => ScrollTrigger.getAll();
  const before = new Set(mark());
  const keep = fn => { fn(); mark().forEach(t => { if (!before.has(t)) { triggers.push(t); before.add(t); } }); };

  /* engineering steps + contact spin (poses are handled by the controller above) */
  keep(() => {
    ScrollTrigger.create({trigger: '#engineering', start: 'top top', end: 'bottom bottom', onUpdate: self => engUpdate(self.progress)});
    gsap.to(S, {spin: 3.5, ease: 'none', scrollTrigger: {trigger: '#contact', start: 'top 60%', end: 'bottom bottom', scrub: 1}});
  });

  /* backdrop parallax */
  keep(() => {
    gsap.to('#tach-outer', {rotation: 160, svgOrigin: '0 0', ease: 'none', scrollTrigger: {trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: .6}});
    gsap.to('#tach-mid', {rotation: -260, svgOrigin: '0 0', ease: 'none', scrollTrigger: {trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: .6}});
    gsap.to('#tach-inner', {rotation: 90, svgOrigin: '0 0', ease: 'none', scrollTrigger: {trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: .6}});
    gsap.to('.giant-bg span', {xPercent: -14, ease: 'none', scrollTrigger: {trigger: '#home', start: 'top top', end: 'bottom top', scrub: true}});
    gsap.to('.tach', {x: -120, y: 40, ease: 'none', scrollTrigger: {trigger: '#home', start: 'top top', end: 'bottom top', scrub: true}});
  });

  /* hero parallax out */
  keep(() => gsap.to('.hero-copy,.hero-spec', {y: -90, opacity: .0, ease: 'none', scrollTrigger: {trigger: '#home', start: '40% top', end: 'bottom top', scrub: true}}));

  /* engineering progress */
  keep(() => gsap.fromTo('.eng-progress i', {'--p': '0%'}, {'--p': '100%', ease: 'none', scrollTrigger: {trigger: '#engineering', start: 'top top', end: 'bottom bottom', scrub: true}}));
  keep(() => gsap.fromTo('.eng-head,.eng-copy', {opacity: 0, y: 40}, {opacity: 1, y: 0, ease: 'none', scrollTrigger: {trigger: '#engineering', start: 'top 75%', end: 'top 25%', scrub: true}}));

  /* range horizontal */
  keep(buildRange);

  /* about */
  keep(() => {
    $$('[data-words]').forEach(el => {
      if (!el.dataset.split) { el.dataset.split = 1; el.innerHTML = el.textContent.trim().split(/\s+/).map(w => `<span class="w">${w}</span>`).join(' '); }
      gsap.fromTo($$('.w', el), {opacity: .14}, {opacity: 1, stagger: .12, ease: 'none', scrollTrigger: {trigger: el, start: 'top 82%', end: 'bottom 42%', scrub: true}});
    });
    gsap.fromTo('.photo-mask', {clipPath: 'inset(14% 14% 14% 14% round 28px)'}, {clipPath: 'inset(0% 0% 0% 0% round 28px)', ease: 'none', scrollTrigger: {trigger: '.about-photo', start: 'top 90%', end: 'top 35%', scrub: true}});
    gsap.fromTo('.photo-mask img', {yPercent: -8}, {yPercent: 8, ease: 'none', scrollTrigger: {trigger: '.about-photo', start: 'top bottom', end: 'bottom top', scrub: true}});
    gsap.from('.stat', {y: 60, opacity: 0, stagger: .1, duration: 1, ease: 'power3.out', scrollTrigger: {trigger: '.stats', start: 'top 85%'}});
    $$('[data-count]').forEach(el => {
      const end = +el.dataset.count, o = {v: el.dataset.plain != null ? end - 40 : 0};
      ScrollTrigger.create({trigger: el, start: 'top 90%', once: true, onEnter: () => gsap.to(o, {v: end, duration: 2.2, ease: 'power3.out', onUpdate: () => el.textContent = Math.round(o.v)})});
    });
  });

  /* industries */
  keep(() => {
    gsap.from('.ind-list li', {yPercent: 60, opacity: 0, stagger: .12, duration: 1.1, ease: 'power4.out', scrollTrigger: {trigger: '.ind-list', start: 'top 85%'}});
  });

  /* catalogue 3D pages */
  keep(() => {
    const st = $('.cat-pages');
    const o = {p: 0};
    gsap.to(o, {p: 1, ease: 'none', scrollTrigger: {trigger: '#catalogue', start: 'top 85%', end: 'bottom 30%', scrub: 1}, onUpdate: () => {
      const p = o.p;
      st.style.setProperty('--ry', `${-50 + p * 46}deg`); st.style.setProperty('--rx', `${16 - p * 10}deg`); st.style.setProperty('--rz', `${6 - p * 8}deg`);
      st.style.setProperty('--x2', `${p * (isMobile() ? 50 : 130)}px`); st.style.setProperty('--x3', `${p * (isMobile() ? 100 : 260)}px`);
      st.style.setProperty('--z1', `${40 + p * 70}px`); st.style.setProperty('--z2', `${p * 20}px`); st.style.setProperty('--z3', `${-p * 70}px`);
    }});
    gsap.from('.cat-copy > *', {y: 40, opacity: 0, stagger: .08, duration: 1, ease: 'power3.out', scrollTrigger: {trigger: '.cat-copy', start: 'top 80%'}});
  });

  /* contact */
  keep(() => {
    gsap.fromTo('.footer-word span', {'--fy': '45%'}, {'--fy': '0%', ease: 'none', scrollTrigger: {trigger: '.footer-word', start: 'top bottom', end: 'bottom bottom', scrub: true}});
    gsap.from('.contact-copy > *', {y: 50, opacity: 0, stagger: .09, duration: 1.1, ease: 'power3.out', scrollTrigger: {trigger: '.contact-layout', start: 'top 80%'}});
    gsap.from('#enquiry-form', {y: 80, opacity: 0, duration: 1.2, ease: 'power3.out', scrollTrigger: {trigger: '#enquiry-form', start: 'top 88%'}});
  });

  /* section HUD + nav highlight */
  keep(() => {
    const secs = $$('[data-section]');
    secs.forEach((s, i) => ScrollTrigger.create({trigger: s, start: 'top 55%', end: 'bottom 55%', onToggle: self => {
      if (!self.isActive) return;
      $('#hud-num').textContent = String(Math.min(i + 1, 6)).padStart(2, '0');
      $('#hud-label').textContent = s.dataset.section;
      $$('#nav a').forEach(a => a.classList.toggle('is-current', a.getAttribute('href') === '#' + s.id));
    }}));
    ScrollTrigger.create({trigger: document.body, start: 'top top', end: 'bottom bottom', onUpdate: self => { $('#hud-fill').style.transform = `scaleX(${self.progress})`; }});
  });
}

/* ---- engineering step logic ---- */
let engStep = -1;
function engUpdate(p) {
  const step = p < .36 ? 0 : p < .66 ? 1 : 2;
  if (step === engStep) return; engStep = step;
  $$('.eng-step').forEach((el, i) => el.classList.toggle('is-active', i === step));
}

/* ---- callouts ---- */
SC.addCallouts([
  {label: 'Ø28 precision shaft', role: 'shaft', at: [0, 0, 462], vis: 1},
  {label: 'Cast-iron end shield', role: 'endDrive', at: [0, 70, 392], vis: 1, flip: true},
  {label: 'Stator & copper winding', internal: 'stator', at: [0, -84, 0], vis: 1},
  {label: 'Rotor', internal: 'rotor', at: [0, -53, 0], vis: 1, flip: true},
  {label: 'Terminal box', role: 'lid', at: [0, 142, 305], vis: 1},
  {label: 'Cooling fan', internal: 'fan', at: [0, -78, 0], vis: 1, flip: true}
], $('#callouts'));

/* ============ Range ============ */
let currentFilter = 'all', visibleProducts = PRODUCTS, rangeTween = null, rangeTrigger = null;
const track = $('#range-track');
function renderCards() {
  visibleProducts = PRODUCTS.filter(p => currentFilter === 'all' || p.category === currentFilter);
  track.innerHTML = visibleProducts.map((p, i) => `<article class="p-card" data-i="${i}"><span class="glare"></span><div class="p-photo ${p.id}"><span class="p-code">P / 0${PRODUCTS.indexOf(p) + 1}</span><span class="p-num">0${i + 1}</span>${productPhoto(p)}</div><div class="p-body"><span class="mono">${p.category === 'induction' ? 'INDUCTION SERIES' : 'SPECIALITY SERIES'}</span><h3>${p.name}</h3><p>${p.body}</p><div class="p-spec"><span class="mono">POWER RANGE</span><strong>${p.power}</strong></div><button class="p-detail" data-product="${p.id}">Explore specifications <i>↗</i></button></div></article>`).join('');
  $('#range-total').textContent = String(visibleProducts.length).padStart(2, '0');
  $('#range-pos').textContent = '01';
  $$('.p-card', track).forEach(card => {
    card.addEventListener('pointermove', e => {
      if (!fine.matches) return;
      const r = card.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      card.dataset.tilt = ((py - .5) * -10).toFixed(2); card.dataset.tiltY = ((px - .5) * 10).toFixed(2);
      card.style.setProperty('--gx', px * 100 + '%'); card.style.setProperty('--gy', py * 100 + '%');
      applyCard(card);
    });
    card.addEventListener('pointerleave', () => { card.dataset.tilt = 0; card.dataset.tiltY = 0; applyCard(card); });
  });
}
function applyCard(card) {
  const r = card.getBoundingClientRect(), n = Math.max(-1.4, Math.min(1.4, (r.left + r.width / 2 - innerWidth / 2) / innerWidth));
  const ry = -n * 26 + (+card.dataset.tiltY || 0), tx = (+card.dataset.tilt || 0);
  card.style.setProperty('--ry', ry + 'deg'); card.style.setProperty('--tx', tx + 'deg'); card.style.setProperty('--sc', 1 - Math.abs(n) * .09);
}
function buildRange() {
  if (rangeTween) { rangeTween.scrollTrigger && rangeTween.scrollTrigger.kill(true); rangeTween.kill(); gsap.set(track, {clearProps: 'transform'}); }
  const dist = () => Math.max(0, track.scrollWidth - innerWidth + 1);
  rangeTween = gsap.to(track, {x: () => -dist(), ease: 'none', scrollTrigger: {
    trigger: '.range-pin', start: 'top top', end: () => '+=' + (dist() + innerHeight * .4), pin: true, scrub: motionOn ? .8 : true, invalidateOnRefresh: true, anticipatePin: 1,
    onUpdate: self => {
      $('#range-bar').style.transform = `scaleX(${self.progress})`;
      $('#range-pos').textContent = String(Math.min(visibleProducts.length, Math.round(self.progress * (visibleProducts.length - 1)) + 1)).padStart(2, '0');
      $$('.p-card', track).forEach(applyCard);
    }
  }});
  $$('.p-card', track).forEach(applyCard);
}
renderCards();
$$('[data-filter]').forEach(b => b.addEventListener('click', () => {
  currentFilter = b.dataset.filter;
  $$('[data-filter]').forEach(x => { x.classList.toggle('is-active', x === b); x.setAttribute('aria-pressed', String(x === b)); });
  if (lenis) lenis.scrollTo($('.range-pin'), {immediate: false, duration: .8});
  renderCards();
  gsap.fromTo('.p-card', {y: 40, opacity: 0}, {y: 0, opacity: 1, stagger: .07, duration: .8, ease: 'power3.out'});
  ScrollTrigger.refresh();
}));

/* dialog */
const dialog = $('#product-dialog'); let currentProduct;
track.addEventListener('click', e => {
  const card = e.target.closest('.p-card'); if (!card || dialog.open) return;
  currentProduct = PRODUCTS.find(p => p.id === $('[data-product]', card).dataset.product);
  $('#dialog-title').textContent = currentProduct.label; $('#dialog-description').textContent = currentProduct.description;
  $('#dialog-photos').innerHTML = currentProduct.images.map(src => productPhoto(currentProduct, src).replace('loading="lazy"', 'decoding="sync"')).join('');
  const specs = {'Body / type': currentProduct.body, 'Power range': currentProduct.power, 'Frame size': currentProduct.frame, 'Speed': currentProduct.speed, 'Mounting': currentProduct.mount};
  $('#dialog-specs').innerHTML = Object.entries(specs).filter(([, v]) => v).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  lenis && lenis.stop(); dialog.showModal(); dialog.scrollTop = 0;
});
dialog.addEventListener('close', () => lenis && lenis.start());
// fetch the pop-up photos ahead of time so they are there the moment it opens
addEventListener('load', () => PRODUCTS.forEach(p => p.images.forEach(src => { new Image().src = src; })));
function closeDialog(then) {
  if (!dialog.open || dialog.classList.contains('closing')) return;
  const done = () => { dialog.classList.remove('closing'); dialog.close(); then && then(); };
  if (!motionOn) return done();
  dialog.classList.add('closing'); setTimeout(done, 140);
}
dialog.addEventListener('cancel', e => { e.preventDefault(); closeDialog(); });
$('.dialog-close').addEventListener('click', () => closeDialog());
dialog.addEventListener('click', e => { if (e.target !== dialog) return; const r = dialog.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closeDialog(); });
$('#enquire-product').addEventListener('click', () => {
  $('#enquiry-product').value = currentProduct.label;
  closeDialog(() => {
    // restart smooth scrolling first: the dialog's own close event arrives too late for this jump
    const t = $('#contact'); if (lenis) { lenis.start(); lenis.scrollTo(t, {duration: 2}); } else t.scrollIntoView();
    setTimeout(() => $('input[name="name"]').focus({preventScroll: true}), 2000);
  });
});

/* ============ Industries ============ */
(function industries() {
  const prev = $('#ind-preview'), img = $('#ind-img'), cap = $('#ind-cap');
  const qx = gsap.quickTo(prev, 'x', {duration: .6, ease: 'power3'}), qy = gsap.quickTo(prev, 'y', {duration: .6, ease: 'power3'}), qr = gsap.quickTo(prev, 'rotation', {duration: .6, ease: 'power3'});
  let lastX = 0;
  const url = n => `assets/photos/${n.replace('.png', '.webp').toLowerCase()}`;
  img.addEventListener('error', () => { prev.style.display = 'none'; });
  window.addEventListener('pointermove', e => { if (!fine.matches) return; qx(e.clientX + 30); qy(e.clientY - prev.offsetHeight / 2); qr(Math.max(-8, Math.min(8, (e.clientX - lastX) * .4))); lastX = e.clientX; }, {passive: true});
  $$('#ind-list button').forEach(b => {
    const li = b.parentElement, inline = document.createElement('div'); inline.className = 'ind-inline'; inline.innerHTML = `<img alt="${b.dataset.name}" loading="lazy">`; li.append(inline);
    b.addEventListener('pointerenter', () => { if (!fine.matches) return; img.src = url(b.dataset.img); img.alt = b.dataset.name; cap.textContent = b.dataset.name; prev.style.display = ''; gsap.to(prev, {opacity: 1, scale: 1, duration: .5, ease: 'power3.out', overwrite: 'auto'}); });
    b.addEventListener('pointerleave', () => gsap.to(prev, {opacity: 0, scale: .8, duration: .4, overwrite: 'auto'}));
    b.addEventListener('click', () => {
      if (fine.matches) return;
      const on = !b.classList.contains('is-on'); $$('#ind-list button').forEach(x => { x.classList.remove('is-on'); x.parentElement.querySelector('.ind-inline').style.display = 'none'; });
      if (on) { b.classList.add('is-on'); const i = inline.querySelector('img'); i.src = url(b.dataset.img); inline.style.display = 'block'; gsap.from(inline, {opacity: 0, y: 14, duration: .5}); }
      ScrollTrigger.refresh();
    });
  });
})();

/* about photo fallback */
(function () {
  const img = $('.photo-mask img'), fb = $('.photo-fallback'); const f = () => { $('.photo-mask').hidden = true; fb.hidden = false; };
  img.addEventListener('error', f); if (img.complete && !img.naturalWidth && img.src) setTimeout(() => img.complete && !img.naturalWidth && f(), 4000);
})();

/* ============ Ribbon ============ */
ribbonTween = gsap.to('.ribbon-track', {xPercent: -50, duration: 28, ease: 'none', repeat: -1});

/* ============ Cursor ============ */
(function cursor() {
  if (!fine.matches) return;
  root.classList.add('has-cursor');
  const c = $('#cursor'), dot = $('.c-dot'), ring = $('.c-ring'), label = $('.c-ring span');
  const dx = gsap.quickSetter(dot, 'x', 'px'), dy = gsap.quickSetter(dot, 'y', 'px');
  const rx = gsap.quickTo(ring, 'x', {duration: .45, ease: 'power3'}), ry = gsap.quickTo(ring, 'y', {duration: .45, ease: 'power3'});
  addEventListener('pointermove', e => {
    dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY);
    const t = e.target.closest('a,button,[data-cursor],input,select,textarea,label,.p-card');
    const hero = scrollY < innerHeight * .7 && !t;
    c.classList.toggle('is-hover', !!t && !t.matches('.p-card'));
    c.classList.toggle('is-small', hero || (!!t && t.matches('.p-card')));
    label.textContent = t ? (t.dataset.cursor || (t.matches('.p-card') ? 'View' : '')) : hero ? 'Drag' : '';
  }, {passive: true});
  addEventListener('pointerdown', () => c.classList.add('is-down')); addEventListener('pointerup', () => c.classList.remove('is-down'));
  document.addEventListener('pointerleave', () => c.style.opacity = 0); document.addEventListener('pointerenter', () => c.style.opacity = 1);
})();

/* ============ Magnetic buttons ============ */
if (fine.matches) $$('.magnetic').forEach(el => {
  const x = gsap.quickTo(el, 'x', {duration: .6, ease: 'elastic.out(1,.5)'}), y = gsap.quickTo(el, 'y', {duration: .6, ease: 'elastic.out(1,.5)'});
  el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); x((e.clientX - r.left - r.width / 2) * .3); y((e.clientY - r.top - r.height / 2) * .4); });
  el.addEventListener('pointerleave', () => { x(0); y(0); });
});

/* ============ 3D catalogue pointer parallax ============ */
(function () {
  const stage = $('#cat-stage'), pages = $('.cat-pages'); if (!fine.matches) return;
  const o = {x: 0, y: 0};
  stage.addEventListener('pointermove', e => { const r = stage.getBoundingClientRect(); gsap.to(o, {x: (e.clientX - r.left) / r.width - .5, y: (e.clientY - r.top) / r.height - .5, duration: .8, onUpdate: () => { pages.style.translate = `${o.x * -26}px ${o.y * -18}px`; }}); });
  stage.addEventListener('pointerleave', () => gsap.to(o, {x: 0, y: 0, duration: 1, onUpdate: () => { pages.style.translate = `${o.x * -26}px ${o.y * -18}px`; }}));
})();

/* ============ Header, menu, motion, form ============ */
const header = $('.site-header');
let lastY = 0;
addEventListener('scroll', () => { const y = scrollY; header.classList.toggle('is-solid', y > 60); header.classList.toggle('is-hidden', y > lastY && y > 500 && !$('#nav').classList.contains('open')); lastY = y; }, {passive: true});
const menu = $('#menu-button'), nav = $('#nav');
function closeMenu() { menu.setAttribute('aria-expanded', 'false'); menu.setAttribute('aria-label', 'Open navigation'); nav.classList.remove('open'); }
menu.addEventListener('click', () => { const open = nav.classList.toggle('open'); menu.setAttribute('aria-expanded', String(open)); menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation'); });
addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });

function syncMotion() {
  root.classList.toggle('motion-off', !motionOn);
  const btn = $('.motion-control'); btn.disabled = reducedMQ.matches;
  btn.setAttribute('aria-pressed', String(!motionOn));
  btn.innerHTML = reducedMQ.matches ? 'Reduced motion' : motionOn ? 'Motion on <span aria-hidden="true">Ⅱ</span>' : 'Motion off <span aria-hidden="true">▷</span>';
  SC.setMotion && SC.setMotion(motionOn);
  motionOn ? (startLenis(), ribbonTween.play()) : (stopLenis(), ribbonTween.pause());
  ScrollTrigger.getAll().forEach(t => t.animation && t.vars.scrub !== undefined && 0);
}
$('.motion-control').addEventListener('click', () => { motionOn = !motionOn; syncMotion(); });
reducedMQ.addEventListener('change', () => { motionOn = !reducedMQ.matches; syncMotion(); });

/* ============ WhatsApp + enquiry ============ */
const WHATSAPP = '917887885173'; // country code + number, digits only
const waLink = text => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;
const openWhatsApp = text => window.open(waLink(text), '_blank', 'noopener');

$('#enquiry-form').addEventListener('submit', e => {
  e.preventDefault(); const d = new FormData(e.currentTarget);
  const product = d.get('product') || 'Help me choose a motor';
  const lines = [`Product: ${product}`, `Name: ${d.get('name')}`, d.get('company') && `Company: ${d.get('company')}`, `Email: ${d.get('email')}`, d.get('phone') && `Phone: ${d.get('phone')}`].filter(Boolean);
  const body = `Hello Pailot Motors,\n\n${d.get('message')}\n\n${lines.join('\n')}`;
  const status = $('#form-status');
  if (e.submitter && e.submitter.value === 'email') {
    location.href = `mailto:info@pailotmotors.com?subject=${encodeURIComponent(`Pailot motor enquiry: ${product}`)}&body=${encodeURIComponent(body)}`;
    status.textContent = 'Your email draft is ready to open. Review and send it from your email app. If no app opens, email info@pailotmotors.com or call +91 78878 85173.';
    return;
  }
  openWhatsApp(body);
  status.innerHTML = 'Press send in WhatsApp to deliver your enquiry. If it did not open, <a target="_blank" rel="noopener">tap here</a>.';
  $('a', status).href = waLink(body);
});

/* ready-made enquiries: [button text, message]. Blanks are for the customer to fill in WhatsApp. */
const PRESETS = [
  ['Get a price quote', 'I would like a price quote.\n\nProduct: \nPower (HP): \nSpeed (RPM): \nQuantity: '],
  ['Help me choose a motor', 'Please help me choose a motor.\n\nApplication: \nPower needed (HP): \nSingle or 3-phase: \nMounting (foot / flange): '],
  ['Brake motor enquiry', 'I am interested in your brake motors.\n\nPower (HP): \nMounting (foot / flange): \nQuantity: '],
  ['Coolant pump enquiry', 'I am interested in your coolant pumps.\n\nPower (HP): \nUsed on (machine): \nQuantity: '],
  ['Send me the catalogue', 'Please send me your latest product catalogue.'],
  ['Service / support', 'I need support for a Pailot motor.\n\nModel / frame on the rating plate: \nProblem: '],
];
for (const [label, message] of PRESETS) {
  const a = document.createElement('a');
  a.textContent = label; a.target = '_blank'; a.rel = 'noopener';
  a.href = waLink(`Hello Pailot Motors,\n\n${message}`);
  $('#wa-presets').append(a);
}

/* floating chat */
(function chat() {
  const fab = $('#wa-fab'), panel = $('#wa-panel');
  const toggle = open => {
    panel.hidden = !open; fab.setAttribute('aria-expanded', String(open));
    if (open) panel.scrollTop = 0;
  };
  fab.addEventListener('click', () => toggle(panel.hidden));
  $('#wa-presets').addEventListener('click', () => toggle(false));
  $('.wa-close').addEventListener('click', () => { toggle(false); fab.focus(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) toggle(false); });
  $('#wa-form').addEventListener('submit', e => {
    e.preventDefault(); const d = new FormData(e.currentTarget), name = d.get('name').trim();
    openWhatsApp(`Hello Pailot Motors,\n\n${d.get('message').trim()}${name ? `\n\n— ${name}` : ''}`);
    e.currentTarget.reset(); toggle(false);
  });
})();

$('#year').textContent = new Date().getFullYear();

let rz;
addEventListener('resize', () => { SC.resize(); clearTimeout(rz); rz = setTimeout(() => ScrollTrigger.refresh(), 250); });

/* go */
build(); syncMotion();
addEventListener('load', () => ScrollTrigger.refresh());
window.__pailot = {S, scene: SC, ScrollTrigger, lenis: () => lenis};
