// The page is complete without this file: it only moves what is already there.
const $ = (s, from = document) => from.querySelector(s), all = (s, from = document) => [...from.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const soft = (t) => t * t * (3 - 2 * t), part = (p, a, b) => soft(clamp((p - a) / (b - a)));

// The buttons start the game: the one beside this page when a game server hands it out under /site/, else the permanent server.
// The game needs a computer, so on a phone they go on leading to how to get in.
const game = /\/site\/(index\.html)?$/.test(location.pathname) ? '../' : 'https://tel-ruach.84-13-76-178.sslip.io/';
if (!matchMedia('(hover: none) and (pointer: coarse)').matches) for (const a of all('[data-play]')) { a.href = game; a.textContent = 'לשחק עכשיו'; a.hidden = false; }

// The film opens the page, silent because phones and browsers refuse sound before the first touch.
// Where it may not start by itself at all (battery or data saving, less motion) it waits behind a button.
const film = $('.film'), reel = $('video', film), start = $('[data-start]', film), sound = $('[data-sound]', film), again = $('[data-film]');
const saving = still || !!navigator.connection?.saveData;
function openFilm() { reel.src = 'intro.mp4'; film.showModal(); document.documentElement.classList.add('watching'); }
function waitForTouch() { sound.hidden = true; start.hidden = false; start.focus(); }
function play(loud) {
  start.hidden = true; sound.hidden = loud; reel.muted = !loud;
  $(loud ? '[data-close]' : '[data-sound]', film).focus();
  reel.play().catch((e) => { if (e.name === 'NotAllowedError') waitForTouch(); });
}
film.addEventListener('close', () => { reel.pause(); reel.removeAttribute('src'); reel.load(); document.documentElement.classList.remove('watching'); });
reel.addEventListener('ended', () => film.close());
reel.addEventListener('error', () => { if (film.open) film.close(); });
start.addEventListener('click', () => play(true));
sound.addEventListener('click', () => { reel.currentTime = 0; play(true); });
$('[data-close]', film).addEventListener('click', () => film.close());
again.hidden = false; again.addEventListener('click', () => { openFilm(); play(true); });
if (!location.hash) { openFilm(); if (saving) waitForTouch(); else play(false); }

const HOURS = [6.4, 12, 18.2, 23], METRES = 1792;
const hours = all('.day .hours img'), clock = $('.day .clock'), row = $('.row'), lane = $('.lane');
const hero = { back: $('.hero-back'), text: $('.hero-text'), heli: $('.heli'), front: $('.hero-front') };

function heroAt(p) {
  hero.back.style.transform = `scale(${1 + p * 0.16}) translateY(${p * 3}%)`;
  hero.heli.style.setProperty('--fly', p);
  hero.front.style.transform = `translateY(${(1 - p) * 38}%)`;
  hero.text.style.transform = `translateY(${p * -90}px)`;
  hero.text.style.opacity = 1 - part(p, 0.45, 0.85);
}

/** Shows picture `i` of a pile, and `t` of the next one over it. */
const fade = (pile, i, t) => pile.forEach((el, n) => { el.style.opacity = n <= i ? 1 : n === i + 1 ? t : 0; });

function dayAt(p) {
  const at = clamp((p - 0.06) / 0.86) * (HOURS.length - 1), i = Math.min(HOURS.length - 2, Math.floor(at)), t = part(at - i, 0.25, 0.75);
  fade(hours, i, t);
  const h = lerp(HOURS[i], HOURS[i + 1], at - i), minutes = Math.round(h * 60);
  clock.textContent = `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

function machinesAt(p) {
  // Reading goes to the left, so the row travels to the right.
  row.style.transform = `translateX(${Math.max(0, row.scrollWidth - lane.clientWidth) * clamp((p - 0.05) / 0.9)}px)`;
}

/* A reload, one picture for every bit of the way; then the shot. */
const FRAMES = 34, FIRES = 0.7, gun = { stick: $('.fight .stick'), canvas: $('.fight canvas'), beats: all('.beat'), blood: $('.blood'), frames: [], shown: -1 };
function loadFrames() {
  gun.frames = Array.from({ length: FRAMES }, (_, i) => { const img = new Image(); img.onload = () => { gun.shown = -1; ask(); }; img.src = `img/reload/${String(i).padStart(2, '0')}.webp`; return img; });
}
function fightAt(p) {
  const t = clamp((p - 0.04) / (FIRES - 0.08)), at = Math.round(t * (FRAMES - 1)), firing = p >= FIRES;
  gun.stick.classList.toggle('firing', firing);
  gun.beats.forEach((el, n) => el.classList.toggle('on', n === (t < 0.36 ? 0 : t < 0.7 ? 1 : 2)));
  gun.blood.style.opacity = firing ? 0.85 * part(p, FIRES + 0.07, FIRES + 0.09) * (1 - part(p, 0.86, 0.97)) : 0;
  // Until all have come, the nearest one before it that has.
  let i = at; while (i > 0 && !gun.frames[i]?.naturalWidth) i--;
  const img = gun.frames[i];
  if (i === gun.shown || !img?.naturalWidth) return;
  gun.shown = i; gun.canvas.width = img.naturalWidth; gun.canvas.height = img.naturalHeight; gun.canvas.getContext('2d').drawImage(img, 0, 0);
}

/* The glasses: every picture was taken at twice the power of the one before, so one grows into the next. */
const POWERS = [1, 2, 4, 8, 16], glass = { imgs: all('.zoom img'), tubes: $('.tubes path'), power: $('.power'), text: all('.glass-text div') };
function glassAt(p) {
  const w = innerWidth, h = $('.glass .stick').clientHeight, up = part(p, 0.1, 0.24), power = 16 ** soft(clamp((p - 0.2) / 0.56));
  glass.imgs.forEach((img, n) => { img.style.transform = `scale(${Math.max(1, power / POWERS[n])})`; img.style.opacity = n === 0 ? 1 : part(Math.log2(power / POWERS[n]), 0, 0.18); });
  // Two round pictures that come down over the eyes.
  const r = Math.min(h * 0.46, w * 0.47) * lerp(3.4, 1, up), dx = w > h ? r * 0.62 : 0, dy = Math.sqrt(r * r - dx * dx), x = w / 2, y = h * 0.48;
  glass.tubes.setAttribute('d', `M0 0H${w}V${h}H0Z` + (dx ? `M${x} ${y - dy}A${r} ${r} 0 1 1 ${x} ${y + dy}A${r} ${r} 0 1 1 ${x} ${y - dy}Z` : `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`));
  glass.power.textContent = `×${power.toFixed(1)}`; glass.power.style.opacity = up;
  glass.text[0].style.opacity = 1 - part(p, 0.3, 0.4); glass.text[1].style.opacity = part(p, 0.74, 0.84);
}

/* Down from the plane. */
const drop = { imgs: all('.drop .hours img'), steps: all('.steps p'), clock: $('.drop .clock') };
function dropAt(p) {
  const at = clamp(p) * drop.imgs.length, i = Math.min(drop.imgs.length - 1, Math.floor(at)), t = at - i;
  fade(drop.imgs, i, part(t, 0.78, 1));
  drop.imgs.forEach((img, n) => { img.style.transform = `scale(${1 + clamp((at - n + 0.25) / 1.25) * 0.16})`; });
  drop.steps.forEach((el, n) => el.classList.toggle('on', n === Math.min(drop.steps.length - 1, Math.floor(at + 0.12))));
  drop.clock.textContent = Math.round(lerp(230, 12, clamp((p - 0.36) / 0.62)));
}

/* The circle: closes on a place, opens onto it, and goes on to the next one. */
const ring = { land: $('.land'), out: $('.lines .out'), edge: $('.lines .edge'), next: $('.lines .next'), open: $('.ring-open') };
const stops = all('.stop').map((el) => ({ el, text: $('div', el), u: el.dataset.u / 100, v: el.dataset.v / 100 }));
const NEAR = 2.6, REACH_M = 105, INTRO = 0.08;
function ringAt(p) {
  const w = innerWidth, h = $('.ring .stick').clientHeight, wide = Math.max(w, h), small = wide * NEAR, far = Math.hypot(w, h) / 2 + 4;
  const first = { u: 0.5, v: 0.5, zoom: 1.02, r: (Math.min(w, h) * 0.46) / (wide * 1.02) }, spot = (s) => ({ u: s.u, v: s.v, zoom: NEAR, r: REACH_M / METRES });
  const q = clamp((p - INTRO) / (1 - INTRO)) * stops.length, i = Math.min(stops.length - 1, Math.floor(q)), t = q - i, from = i === 0 ? first : spot(stops[i - 1]), to = spot(stops[i]), last = i === stops.length - 1;
  const go = part(t, 0, 0.42), rise = i === 0 ? 0 : Math.sin(go * Math.PI) * 1.1;
  const zoom = lerp(from.zoom, to.zoom, go) - rise, side = wide * zoom, half = [w / side / 2, h / side / 2];
  const cam = [lerp(from.u, to.u, go), lerp(from.v, to.v, go)].map((c, k) => clamp(c, half[k], 1 - half[k]));
  const x = (u) => (u - cam[0]) * side + w / 2, y = (v) => (v - cam[1]) * side + h / 2;
  const cx = x(lerp(from.u, to.u, go)), cy = y(lerp(from.v, to.v, go)), r = lerp(from.r, to.r, go) * side;
  ring.land.style.width = ring.land.style.height = `${small}px`;
  ring.land.style.transform = `translate(${x(0)}px, ${y(0)}px) scale(${side / small})`;
  ring.out.setAttribute('d', `M0 0H${w}V${h}H0ZM${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`);
  for (const [c, at] of [[ring.edge, [cx, cy, r]], [ring.next, [x(to.u), y(to.v), to.r * side]]]) { c.setAttribute('cx', at[0]); c.setAttribute('cy', at[1]); c.setAttribute('r', at[2]); }
  ring.next.style.opacity = 1 - part(t, 0.3, 0.42);
  ring.open.style.opacity = 1 - part(p, 0.05, 0.12);
  const shown = part(t, 0.42, 0.6) * (last ? 1 : 1 - part(t, 0.86, 1));
  stops.forEach((s, n) => {
    const on = n === i && shown > 0;
    s.el.classList.toggle('on', on);
    if (!on) return;
    s.el.style.clipPath = `circle(${lerp(r, far + Math.hypot(cx - w / 2, cy - h / 2), shown)}px at ${cx}px ${cy}px)`;
    s.text.style.opacity = part(shown, 0.7, 1);
  });
}

const DO = { hero: heroAt, day: dayAt, fight: fightAt, glass: glassAt, drop: dropAt, machines: machinesAt, ring: ringAt };
const tracks = all('[data-track]').map((el) => ({ el, run: DO[el.dataset.track] }));
let asked = false;
function draw() {
  asked = false;
  for (const { el, run } of tracks) {
    const box = el.getBoundingClientRect();
    if (box.bottom < -innerHeight || box.top > innerHeight * 2) continue;
    run(clamp(-box.top / Math.max(1, box.height - innerHeight)));
  }
}
const ask = () => { if (!asked) { asked = true; requestAnimationFrame(draw); } };

if (!still) {
  document.documentElement.classList.add('moving');
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); addEventListener('load', ask);
  ask(); dust($('.dust'));
  new IntersectionObserver(([e], seen) => { if (e.isIntersecting) { seen.disconnect(); loadFrames(); } }, { rootMargin: '200% 0px' }).observe($('.fight'));
}

/** Grains that drift with the wind of the helicopter; rests while the opening is out of sight. */
function dust(canvas) {
  const c = canvas.getContext('2d'), grains = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), z: 0.3 + Math.random() }));
  let seen = true, last = 0;
  const fit = () => { canvas.width = canvas.clientWidth; canvas.height = canvas.clientHeight; };
  const step = (now) => {
    if (!seen) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    c.clearRect(0, 0, canvas.width, canvas.height); c.fillStyle = '#f7d8a4';
    for (const g of grains) {
      g.x -= dt * 0.045 * g.z; g.y += Math.sin(now / 1400 + g.z * 9) * dt * 0.012;
      if (g.x < -0.02) { g.x = 1.02; g.y = Math.random(); }
      c.globalAlpha = 0.28 * g.z; c.beginPath(); c.arc(g.x * canvas.width, g.y * canvas.height, g.z * 1.7, 0, 7); c.fill();
    }
    requestAnimationFrame(step);
  };
  fit(); addEventListener('resize', fit);
  new IntersectionObserver(([e]) => { const was = seen; seen = e.isIntersecting; if (seen && !was) requestAnimationFrame(step); }).observe(canvas);
  requestAnimationFrame(step);
}
