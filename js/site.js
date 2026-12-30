// MoneyMate landing page. Native scroll drives everything: each pinned scene gets its progress (0 → 1) as --p,
// and a small handler turns that progress into the scene's state. Reduced motion shows every result at once.

/* Download links: fill these in when the builds are public, and the buttons switch on by themselves. */
const DOWNLOADS = {
  android: '', // e.g. an APK or Play Store link
  ios: '', // e.g. an App Store or TestFlight link
};

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Lenis smooths wheel and trackpad scrolling; touch keeps the phone's own feel. Off when motion is reduced.
const lenis = !reduce && window.Lenis ? new window.Lenis({ autoRaf: true, anchors: true, lerp: 0.1 }) : null;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t) => 1 - Math.pow(1 - t, 3);
const range = (p, a, b) => clamp((p - a) / (b - a));
const rupees = (n) => '₹' + Math.round(n).toLocaleString('en-IN');


/* ── Cash bursts: little ₹ notes that fly out of a tap ─────────────────── */
function burst(x, y, { count = 16, tone = 'in', spread = 75, power = 1 } = {}) {
  if (reduce) return;
  for (let i = 0; i < count; i++) {
    const n = document.createElement('span');
    n.className = 'cash';
    n.dataset.tone = tone;
    n.textContent = '₹';
    document.body.append(n);
    const a = ((-90 + (Math.random() * 2 - 1) * spread) * Math.PI) / 180;
    const v = (170 + Math.random() * 260) * power;
    const dx = Math.cos(a) * v;
    const dy = Math.sin(a) * v;
    const fall = 240 + Math.random() * 260;
    const spin = (Math.random() * 2 - 1) * 540;
    const flip = 180 + Math.random() * 540;
    const s0 = 0.5 + Math.random() * 0.5;
    n.animate(
      [
        { transform: `translate(${x}px, ${y}px) rotate(0deg) rotate3d(1, .3, 0, 0deg) scale(.2)`, opacity: 1 },
        { transform: `translate(${x + dx * 0.7}px, ${y + dy * 0.7}px) rotate(${spin * 0.4}deg) rotate3d(1, .3, 0, ${flip * 0.4}deg) scale(${s0 + 0.3})`, opacity: 1, offset: 0.3 },
        { transform: `translate(${x + dx}px, ${y + dy + fall}px) rotate(${spin}deg) rotate3d(1, .3, 0, ${flip}deg) scale(${s0})`, opacity: 0 },
      ],
      { duration: 1100 + Math.random() * 700, easing: 'cubic-bezier(.15, .7, .35, 1)', delay: Math.random() * 90, fill: 'backwards' },
    ).onfinish = () => n.remove();
  }
}
const burstFrom = (el, opts) => {
  const r = el.getBoundingClientRect();
  burst(r.left + r.width / 2, r.top + r.height / 2, opts);
};

/* ── The ₹ note mascot: eyes follow you, it blinks, and it cheers up when money is written down ── */
const pointer = { x: innerWidth / 2, y: innerHeight / 3, at: 0 };
addEventListener('pointermove', (e) => Object.assign(pointer, { x: e.clientX, y: e.clientY, at: performance.now() }), { passive: true });
addEventListener('pointerdown', (e) => Object.assign(pointer, { x: e.clientX, y: e.clientY, at: performance.now() }), { passive: true });

const mates = $$('[data-mate]').map((el) => {
  const body = $('.mate-body', el);
  const mate = { el, body, focus: null, visible: false };
  mate.mood = (mood) => {
    if (el.dataset.mood === mood) return;
    el.dataset.mood = mood;
    el.classList.remove('boing');
    void el.offsetWidth;
    el.classList.add('boing');
  };
  el.addEventListener('click', () => {
    el.classList.remove('boing');
    void el.offsetWidth;
    el.classList.add('boing');
    burstFrom(el, { tone: el.dataset.mood === 'happy' ? 'in' : 'out', count: 22, power: 1.15 });
  });
  new IntersectionObserver(([e]) => (mate.visible = e.isIntersecting)).observe(el);
  // Blink now and then, sometimes twice.
  const blink = () => {
    if (!reduce) {
      el.style.setProperty('--open', 0.08);
      setTimeout(() => el.style.setProperty('--open', 1), 120);
      if (Math.random() < 0.25) setTimeout(() => { el.style.setProperty('--open', 0.08); setTimeout(() => el.style.setProperty('--open', 1), 110); }, 260);
    }
    setTimeout(blink, 2200 + Math.random() * 3600);
  };
  setTimeout(blink, 1200 + Math.random() * 2000);
  return mate;
});
const heroMate = mates.find((m) => m.el.classList.contains('mate-hero'));
const getMate = mates.find((m) => m.el.classList.contains('mate-get'));

let wander = { x: 0, y: 0, until: 0 };
function lookLoop(now) {
  requestAnimationFrame(lookLoop);
  if (reduce) return;
  const idle = now - pointer.at > 2600;
  if (idle && now > wander.until) wander = { x: Math.random() * innerWidth, y: Math.random() * innerHeight * 0.8, until: now + 900 + Math.random() * 1800 };
  for (const m of mates) {
    if (!m.visible) continue;
    const r = m.el.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    let tx = pointer.x, ty = pointer.y;
    if (idle) {
      const f = m.focus?.();
      [tx, ty] = f && Math.random() < 0.985 ? f : [wander.x, wander.y];
    }
    const dx = tx - cx, dy = ty - cy;
    const d = Math.hypot(dx, dy) || 1;
    const reach = Math.min(1, d / 320);
    const max = r.width * 0.055;
    m.el.style.setProperty('--px', ((dx / d) * max * reach).toFixed(2) + 'px');
    m.el.style.setProperty('--py', ((dy / d) * max * reach).toFixed(2) + 'px');
    m.el.style.setProperty('--ry', clamp(dx / 40, -16, 16).toFixed(2) + 'deg');
    m.el.style.setProperty('--rx', clamp(-dy / 40, -12, 12).toFixed(2) + 'deg');
    m.el.style.setProperty('--dilate', d < 140 ? 1.25 : 1);
  }
}
requestAnimationFrame(lookLoop);

/* ── Opening ───────────────────────────────────────────────────────────── */
const root = document.documentElement;
const loading = root.classList.contains('loading');
if (!loading) {
  (document.fonts?.ready ?? Promise.resolve()).then(() => requestAnimationFrame(() => root.classList.add('is-ready')));
  setTimeout(() => root.classList.add('is-ready'), 900);
}

/* ── Loader: once a visit. The count follows real loading (fonts, then the page), with a short floor so it can be watched. ── */
{
  const loader = $('.loader');
  if (loader && loading) {
    lenis?.stop();
    // Until the name slides out, the mark alone sits at the centre: shift the lockup by half the name's width.
    const lock = $('.ld-lock', loader);
    const word = $('.ld-word', loader);
    const centre = () => lock.style.setProperty('--shift', (word.offsetWidth + parseFloat(getComputedStyle(lock).columnGap)) / 2 + 'px');
    centre();
    document.fonts?.ready.then(centre);

    const count = $('.ld-count span', loader);
    const t0 = performance.now();
    let target = 0.3;
    let shown = 0;
    let done = false;
    (document.fonts?.ready ?? Promise.resolve()).then(() => (target = Math.max(target, 0.8)));
    if (document.readyState === 'complete') target = 1;
    else addEventListener('load', () => (target = 1));
    setTimeout(() => (target = 1), 3200);

    const reveal = (fast) => {
      if (done) return;
      done = true;
      count.textContent = '100';
      const flood = () => {
        const dot = $('.ld-dot', loader).getBoundingClientRect();
        const x = dot.left + dot.width / 2;
        const y = dot.top + dot.height / 2;
        loader.style.setProperty('--fx', x + 'px');
        loader.style.setProperty('--fy', y + 'px');
        loader.style.setProperty('--fs', (Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) / 16 + 2).toFixed(1));
        loader.classList.add('p3');
      };
      const lift = () => {
        loader.classList.add('p4');
        root.classList.add('is-ready');
        setTimeout(() => {
          root.classList.remove('loading');
          lenis?.start();
          try {
            sessionStorage.setItem('mm-seen', '1');
          } catch {}
        }, 900);
      };
      if (fast) {
        loader.style.setProperty('--p', '1');
        flood();
        setTimeout(lift, 350);
        return;
      }
      loader.style.setProperty('--p', '1');
      loader.classList.add('p2');
      setTimeout(flood, 1650);
      setTimeout(lift, 2250);
    };
    const tick = (now) => {
      if (done) return;
      const floor = Math.min(1, (now - t0) / 1300);
      const goal = Math.min(target, floor) * 100;
      shown += (goal - shown) * 0.14;
      if (goal >= 100 && shown > 99.4) shown = 100;
      count.textContent = String(Math.floor(shown));
      loader.style.setProperty('--p', (shown / 100).toFixed(4));
      if (shown >= 100) reveal(false);
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    const skip = () => reveal(true);
    loader.addEventListener('click', skip);
    addEventListener('keydown', skip, { once: true });
  }
}

const heroChip = $('#hero-chip');
let chipTimer = null;
let scrolledAway = false;
function chipLoop() {
  if (!heroChip || reduce) {
    heroChip?.setAttribute('data-state', 'entry');
    return;
  }
  const next = heroChip.dataset.state === 'entry' ? 'sms' : 'entry';
  if (!scrolledAway) {
    heroChip.dataset.state = next;
    heroMate?.mood(next === 'entry' ? 'happy' : 'out');
  }
  chipTimer = setTimeout(chipLoop, next === 'entry' ? 3200 : 2300);
}
heroChip && (heroChip.dataset.state = reduce ? 'entry' : 'sms');
setTimeout(chipLoop, 1500);

/* The stickers on the opening poster lean a little toward the pointer. */
{
  const hero = $('.opening');
  if (hero && !reduce && matchMedia('(hover: hover)').matches) {
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      hero.style.setProperty('--mx', (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
      hero.style.setProperty('--my', (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
    });
    hero.addEventListener('pointerleave', () => {
      hero.style.setProperty('--mx', '0');
      hero.style.setProperty('--my', '0');
    });
  }
}

/* Over the opening, a rupee note rides beside the pointer and notes fall wherever it moves.
   The pointer itself stays visible; nothing here takes clicks. */
{
  const hero = $('.opening');
  if (hero && !reduce && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const notes = [['500', '#BFBBAC'], ['200', '#F2C14E'], ['100', '#B9A8DC'], ['50', '#8FD6E3'], ['10', '#C99A6E']];
    const make = (cls, [value, colour]) => {
      const n = document.createElement('i');
      n.className = cls;
      n.setAttribute('aria-hidden', 'true');
      n.style.setProperty('--nc', colour);
      n.textContent = '₹' + value;
      document.body.append(n);
      return n;
    };
    const rider = make('note-cursor', notes[0]);
    let x = 0, y = 0, rx = 0, ry = 0, lastX = null, lastY = 0, inside = false, raf = 0, alive = 0, next = 1;
    const follow = () => {
      rx += (x - rx) * 0.2;
      ry += (y - ry) * 0.2;
      const tilt = clamp((x - rx) * 0.9, -35, 35);
      rider.style.transform = `translate(${rx + 22}px, ${ry + 24}px) rotate(${tilt - 8}deg)`;
      raf = inside || Math.abs(x - rx) + Math.abs(y - ry) > 0.5 ? requestAnimationFrame(follow) : 0;
    };
    const drop = (px, py) => {
      const n = make('note-fall', notes[next++ % notes.length]);
      alive++;
      const drift = (Math.random() - 0.5) * 160;
      const fall = innerHeight * 0.4 + Math.random() * 240;
      const r0 = (Math.random() - 0.5) * 50;
      const r1 = r0 + (Math.random() - 0.5) * 420;
      const flip = 40 + Math.random() * 60;
      n.animate(
        [
          { transform: `translate(${px}px, ${py}px) rotate(${r0}deg) scale(.5)`, opacity: 0 },
          { transform: `translate(${px + drift * 0.15}px, ${py + 24}px) rotate(${r0 + 15}deg) rotateX(0deg) scale(1)`, opacity: 1, offset: 0.12 },
          { transform: `translate(${px + drift * 0.6}px, ${py + fall * 0.5}px) rotate(${(r0 + r1) / 2}deg) rotateX(${flip}deg) scale(.95)`, opacity: 0.95, offset: 0.55 },
          { transform: `translate(${px + drift}px, ${py + fall}px) rotate(${r1}deg) rotateX(0deg) scale(.9)`, opacity: 0 },
        ],
        { duration: 1500 + Math.random() * 900, easing: 'cubic-bezier(.35, 0, .75, 1)' },
      ).onfinish = () => {
        n.remove();
        alive--;
      };
    };
    hero.addEventListener('pointerenter', (e) => {
      inside = true;
      x = rx = e.clientX;
      y = ry = e.clientY;
      rider.classList.add('on');
      if (!raf) raf = requestAnimationFrame(follow);
    });
    hero.addEventListener('pointerleave', () => {
      inside = false;
      lastX = null;
      rider.classList.remove('on');
    });
    hero.addEventListener('pointermove', (e) => {
      x = e.clientX;
      y = e.clientY;
      rider.classList.toggle('small', !!e.target.closest('a, button'));
      if (!raf) raf = requestAnimationFrame(follow);
      if (lastX === null) {
        lastX = x;
        lastY = y;
        return;
      }
      if (Math.hypot(x - lastX, y - lastY) < 48 || alive > 26) return;
      lastX = x;
      lastY = y;
      drop(x, y);
    });
  }
}

/* The sticker on the left keeps showing a different everyday spend. */
{
  const swap = $('.st-ride .st-swap');
  const spends = [
    ['rickshaw', 'Auto ride', 'Travel', '80'],
    ['bowl', 'Zomato', 'Food', '380'],
    ['cart', 'Kirana wala', 'Groceries', '160'],
    ['car', 'Uber', 'Travel', '240'],
    ['banana', 'Fruit wala', 'Groceries', '120'],
    ['chai', 'Chai tapri', 'Food', '20'],
  ];
  if (swap && !reduce) {
    spends.forEach(([icon]) => (new Image().src = `img/emoji/${icon}.webp`));
    let i = 0;
    setInterval(() => {
      if (document.hidden || scrollY > innerHeight) return;
      swap.classList.add('out');
      setTimeout(() => {
        i = (i + 1) % spends.length;
        const [icon, name, kind, amount] = spends[i];
        swap.querySelector('img').src = `img/emoji/${icon}.webp`;
        swap.querySelector('.st-name').innerHTML = `${name}<small>${kind}</small>`;
        swap.querySelector('b').textContent = `−₹${amount}`;
        swap.classList.remove('out');
      }, 240);
    }, 2600);
  }
}

/* The alert is carried from the opening into the next scene, where it gets read. */
const smsScene = $('.sms');
const smsCard = $('.sms-card');
let ghost = null;
if (heroChip && smsCard && !reduce) {
  ghost = heroChip.cloneNode(true);
  ghost.removeAttribute('id');
  ghost.className = 'chip ghost-chip';
  ghost.dataset.state = 'sms';
  ghost.style.fontSize = getComputedStyle(heroChip).fontSize;
  ghost.style.visibility = 'hidden';
  document.body.append(ghost);
}
/* Where the browser can tie an animation to the scroll position, it moves the badge itself,
   in the same frame as the page. Script that waits for scroll events trails behind on phones. */
const scrollDriven = !!ghost && CSS.supports?.('animation-timeline: scroll()');
let carryCss = null;
function planCarry() {
  if (!scrollDriven) return;
  const sy = scrollY;
  const a = heroChip.getBoundingClientRect();
  const stage = $('.stage', smsScene);
  const sceneTop = smsScene.getBoundingClientRect().top + sy;
  const c = smsCard.getBoundingClientRect();
  const offset = c.top - stage.getBoundingClientRect().top;
  const end = Math.max(1, sceneTop);
  const A = { x: a.left, y: a.top + sy };
  const B = { x: c.left, y: sceneTop + offset };
  const scale = c.width / a.width;
  ghost.style.width = a.width + 'px';
  ghost.style.height = a.height + 'px';
  const pct = (t) => (t * 100).toFixed(2) + '%';
  let frames = '';
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    const e = ease(t);
    const x = A.x + (B.x - A.x) * e;
    // Height follows the scroll at an even rate, so a badge that starts low never dips below the fold.
    const y = A.y - t * end + (B.y - A.y) * t;
    const o = t === 0 ? 0 : 1 - range(t, 0.75, 1);
    frames += `${pct(t)}{transform:translate(${x.toFixed(2)}px,${y.toFixed(2)}px) scale(${(1 + (scale - 1) * e).toFixed(4)});opacity:${o.toFixed(3)}}`;
  }
  const css = `@keyframes mm-carry{${frames}}
@keyframes mm-hero{0%{opacity:1}0.3%,100%{opacity:0}}
@keyframes mm-card{0%,72%{opacity:0}100%{opacity:1}}
.ghost-chip{visibility:visible;opacity:0;animation:mm-carry linear both;animation-timeline:scroll(root block);animation-range:0px ${end}px}
#hero-chip{animation:mm-hero linear;animation-timeline:scroll(root block);animation-range:0px ${end}px}
.sms-card{animation:mm-card linear;animation-timeline:scroll(root block);animation-range:0px ${end}px}`;
  if (!carryCss) document.head.append((carryCss = document.createElement('style')));
  carryCss.textContent = css;
}
if (scrollDriven) {
  ghost.style.removeProperty('visibility');
  ghost.style.animation = 'none';
  planCarry();
  ghost.style.removeProperty('animation');
  let wide = innerWidth;
  // Phones change the height as the address bar hides; only a real resize moves the badge's path.
  addEventListener('resize', () => {
    if (innerWidth !== wide) {
      wide = innerWidth;
      planCarry();
    }
  });
  // The title slides in on load; measure again once it has settled.
  document.fonts?.ready.then(() => setTimeout(planCarry, 1400));
  setTimeout(planCarry, 2400);
  addEventListener('load', planCarry);
}
function carry() {
  if (!ghost) return;
  const end = smsScene.offsetTop;
  const t = clamp(scrollY / Math.max(1, end));
  scrolledAway = scrollY > 8;
  if (scrolledAway && heroChip.dataset.state !== 'sms') heroChip.dataset.state = 'sms';
  if (scrollDriven) return;
  const a = heroChip.getBoundingClientRect();
  const b = smsCard.getBoundingClientRect();
  if (t <= 0.001 || t >= 0.999) {
    ghost.style.visibility = 'hidden';
    heroChip.style.visibility = '';
    smsCard.style.opacity = t >= 0.999 ? '' : '0';
    if (t <= 0.001) smsCard.style.opacity = '';
    return;
  }
  const e = ease(t);
  const scale = (a.width + (b.width - a.width) * e) / a.width;
  const x = a.left + (b.left - a.left) * e;
  const y = a.top + (b.top - a.top) * t;
  ghost.style.width = a.width + 'px';
  ghost.style.height = a.height + 'px';
  ghost.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
  ghost.style.opacity = String(1 - range(t, 0.75, 1));
  ghost.style.visibility = 'visible';
  heroChip.style.visibility = 'hidden';
  smsCard.style.opacity = String(range(t, 0.72, 1));
}

/* ── Scenes ────────────────────────────────────────────────────────────── */
const scenes = $$('[data-scene]');
const handlers = {};

function progressOf(el) {
  const r = el.getBoundingClientRect();
  const total = r.height - innerHeight;
  if (total <= 0) return r.top <= 0 ? 1 : 0;
  return clamp(-r.top / total);
}

/* 2 · The message is read field by field, and each field is wired to the entry. */
{
  const scene = $('.sms');
  const svg = $('.wires', scene);
  const stage = $('.stage', scene);
  const marks = $$('mark', scene);
  const targets = { 0: $('.entry-amount', scene), 1: $('.entry dl [data-f="1"]', scene), 2: $('.entry-name', scene), 3: $('.entry dl [data-f="3"]', scene) };
  const paths = $$('path', svg);
  const at = { 0: 0.1, 1: 0.24, 3: 0.38, 2: 0.52, 4: 0.66 };
  const smsCardBox = () => $('.sms-card', scene).getBoundingClientRect();
  handlers.sms = (p) => {
    const box = stage.getBoundingClientRect();
    for (const mark of marks) mark.classList.toggle('on', p >= at[mark.dataset.f]);
    for (const el of $$('.entry [data-f]', scene)) el.classList.toggle('on', p >= at[el.dataset.f] + 0.06);
    scene.classList.toggle('done', p >= 0.8);
    for (const path of paths) {
      const f = path.dataset.f;
      const mark = marks.find((m) => m.dataset.f === f);
      const target = targets[f];
      if (!mark || !target) continue;
      const m = mark.getBoundingClientRect();
      const t = target.getBoundingClientRect();
      const card = smsCardBox();
      const side = t.left > card.right;
      let d;
      if (side) {
        // Leave from the card's edge, level with the highlight, so no line crosses the message.
        const x1 = card.right - box.left, y1 = m.top + m.height / 2 - box.top;
        const x2 = $('.entry', scene).getBoundingClientRect().left - box.left - 2, y2 = t.top + t.height / 2 - box.top;
        const c = (x2 - x1) * 0.5;
        d = `M${x1} ${y1} C${x1 + c} ${y1} ${x2 - c} ${y2} ${x2} ${y2}`;
      } else {
        const x1 = m.left + m.width / 2 - box.left, y1 = card.bottom - box.top;
        const x2 = t.left + 18 - box.left, y2 = t.top - box.top + t.height / 2;
        const c = Math.max(30, (y2 - y1) * 0.5);
        d = `M${x1} ${y1} C${x1} ${y1 + c} ${x2 - 30} ${y2} ${x2} ${y2}`;
      }
      path.setAttribute('d', d);
      const len = path.getTotalLength();
      const lp = range(p, at[f], at[f] + 0.1);
      path.style.setProperty('--len', len);
      path.style.setProperty('--off', len * (1 - lp));
      path.style.opacity = p >= 0.86 ? String(1 - range(p, 0.86, 0.95)) : '1';
    }
  };
}

/* 3 · The island: the ₹ note wakes, notes fly, the eyes follow them, look at you, blink and settle.
   The same choreography as the app's Live Activity, stepped by scroll instead of by the app. */
{
  const scene = $('.island');
  const di = $('.di', scene);
  const creature = $('.creature', scene);
  const note = $('.bill', scene);
  const eyes = $$('.eye', scene);
  const pupils = $$('.pupil', scene);
  const flies = $$('.fly', scene);
  const lead = $('.di-lead', scene);
  const amountEl = $('.di-amount', scene);
  const compactAmount = $('.di-compact-amount', scene);
  const detail = $('.di-detail', scene);
  const mini = $('.mini-note', scene);
  const ringLeft = $('.ring-left', scene);
  const ringTime = $('.ring-time', scene);
  const flows = {
    out: { amount: 450, lead: 'Psst… money went out!', settled: 'Spent at Swiggy', detail: 'HDFC Bank · ••4821' },
    in: { amount: 1200, lead: 'Ooh… money came in!', settled: 'Received from Rohan', detail: 'HDFC Bank · ••4821' },
  };
  let flow = 'out';
  let added = false;
  let scrollScene = 0;
  let forced = null; // a replay runs on its own clock until it ends or the reader scrolls on
  let shownScene = -1;
  let shownAmount = 0;
  let countdownStart = 0;

  const PATHS = [[1.0, -0.5, 28], [1.35, 0.12, -22], [0.85, 0.6, 36], [0.55, -0.85, -30]];
  const OUT_T = [0, 0.15, 0.65, 1.15], IN_T = [1.15, 1, 0.4, 0];
  const OUT_S = [0.3, 0.75, 1, 0.8], IN_S = [0.8, 1, 0.85, 0.3];

  function pose(s) {
    const income = flow === 'in';
    const base = { open: 1, lx: 0, ly: 0, pupil: 1, tilt: 0, hop: 0, scale: 1, flight: 0, happy: false };
    if (added) return { ...base, happy: true, hop: -0.1, scale: 1.06, flight: 3 };
    switch (s) {
      case 0: return { ...base, open: 0.08, scale: 0.94 };
      case 1: return { ...base, lx: 0.2, ly: -0.06, pupil: 1.2, tilt: -5, hop: -0.08, flight: 1 };
      case 2: return { ...base, lx: 0.22, ly: 0.08, pupil: 1.3, tilt: 8, hop: -0.18, scale: 1.1, flight: 2 };
      case 3: return { ...base, lx: -0.2, ly: -0.08, tilt: -6, flight: 3 };
      case 4: return { ...base, ly: 0.12, pupil: 1.1, tilt: 3, flight: 3 };
      case 5: return { ...base, open: 0.08, ly: 0.12, flight: 3 };
      default: return income ? { ...base, happy: true, tilt: -4, flight: 3 } : { ...base, open: 0.72, lx: -0.06, ly: 0.16, tilt: -3, flight: 3 };
    }
  }

  function rollAmount(to) {
    const from = shownAmount;
    const start = performance.now();
    const step = (now) => {
      const t = reduce ? 1 : clamp((now - start) / 700);
      const v = from + (to - from) * ease(t);
      amountEl.textContent = rupees(v);
      compactAmount.textContent = rupees(v);
      if (t < 1) requestAnimationFrame(step);
    };
    shownAmount = to;
    requestAnimationFrame(step);
  }

  function render(s, force = false) {
    if (s === shownScene && !force) return;
    shownScene = s;
    const f = flows[flow];
    const pz = pose(s);
    di.dataset.state = s === 0 ? 'compact' : 'expanded';
    creature.toggleAttribute('data-happy', pz.happy);
    note.style.setProperty('--tilt', pz.tilt + 'deg');
    note.style.setProperty('--hop', pz.hop * 45 + 'px');
    note.style.setProperty('--scale', pz.scale);
    for (const eye of eyes) eye.style.setProperty('--open', pz.open);
    mini.style.setProperty('--open', pz.open);
    for (const pupil of pupils) {
      pupil.style.setProperty('--lx', pz.lx * 18 + 'px');
      pupil.style.setProperty('--ly', pz.ly * 18 + 'px');
      pupil.style.setProperty('--pupil', pz.pupil);
    }
    const income = flow === 'in';
    const phase = clamp(pz.flight, 0, 3);
    flies.forEach((fly, i) => {
      const [x, y, spin] = PATHS[i];
      const travel = (income ? IN_T : OUT_T)[phase];
      const size = (income ? IN_S : OUT_S)[phase];
      fly.style.setProperty('--fx', x * 110 * travel + 'px');
      fly.style.setProperty('--fy', y * 50 * travel + 'px');
      fly.style.setProperty('--fr', spin * travel + 'deg');
      fly.style.setProperty('--fs', size);
      fly.style.setProperty('--fo', phase === 1 || phase === 2 ? 1 : 0);
    });
    lead.textContent = added ? 'Added to MoneyMate!' : s <= 2 ? f.lead : f.settled;
    lead.classList.toggle('calm', s > 2 && !added);
    detail.textContent = f.detail;
    const target = s === 0 ? 0 : f.amount;
    if (target !== shownAmount) rollAmount(target);
    di.classList.toggle('added', added);
    if (s > 0 && !countdownStart) countdownStart = Date.now();
  }

  setInterval(() => {
    if (!countdownStart) return;
    const left = Math.max(0, 120 - (Date.now() - countdownStart) / 1000);
    ringLeft.style.setProperty('--ring', 119.4 * (1 - left / 120));
    ringTime.textContent = `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`;
  }, 1000);

  handlers.island = (p) => {
    const next = p < 0.1 ? 0 : Math.min(6, 1 + Math.floor((p - 0.1) / 0.11));
    if (forced !== null && next !== scrollScene) forced = null;
    scrollScene = next;
    if (forced === null) render(reduce ? 6 : next);
  };

  function setFlow(next) {
    flow = next;
    added = false;
    scene.classList.toggle('in-flow', next === 'in');
    for (const b of $$('[data-flow]', scene)) b.setAttribute('aria-pressed', String(b.dataset.flow === next));
    render(forced ?? scrollScene, true);
  }
  $$('[data-flow]', scene).forEach((b) => b.addEventListener('click', () => setFlow(b.dataset.flow)));
  const addIt = () => {
    const first = !added;
    added = true;
    if (shownScene === 0) forced = 6;
    render(forced ?? Math.max(1, scrollScene), true);
    if (first) setTimeout(() => burstFrom($('.creature', scene), { tone: 'in', count: 18, power: 0.9 }), 120);
  };
  $('[data-island-add]', scene).addEventListener('click', addIt);
  $('.di-add', scene).addEventListener('click', addIt);
  $('[data-island-replay]', scene).addEventListener('click', () => {
    added = false;
    countdownStart = 0;
    shownAmount = 0;
    const steps = [[0, 0], [1, 500], [2, 750], [3, 800], [4, 850], [5, 800], [6, 220]];
    let i = 0;
    const tick = () => {
      if (i >= steps.length) return;
      const [s, wait] = steps[i++];
      setTimeout(() => {
        forced = s;
        render(s, true);
        tick();
      }, wait);
    };
    forced = 0;
    tick();
  });
}

/* 5 · Cards: the stack opens out, the front card turns over, then back. */
{
  const scene = $('.cards');
  const [c1, c2, c3] = $$('.card', scene);
  c1.style.zIndex = 3;
  c2.style.zIndex = 2;
  c3.style.zIndex = 1;
  handlers.cards = (p) => {
    const fan = ease(range(p, 0.04, 0.38));
    const flip = ease(range(p, 0.45, 0.62)) - ease(range(p, 0.78, 0.92));
    const w = c1.offsetWidth;
    // The fan opens up and down as well as sideways, so the cards fill the stage.
    c3.style.transform = `translate3d(${-0.24 * w * fan}px, ${28 * (1 - fan) - 0.36 * w * fan}px, ${-60 + 20 * fan}px) rotateX(${12 * (1 - fan)}deg) rotateZ(${-13 * fan}deg)`;
    c2.style.transform = `translate3d(${0.26 * w * fan}px, ${14 * (1 - fan) + 0.3 * w * fan}px, ${-30 + 10 * fan}px) rotateX(${12 * (1 - fan)}deg) rotateZ(${9 * fan}deg)`;
    c1.style.transform = `translate3d(${-0.04 * w * fan}px, ${-6 + 0.02 * w * fan}px, ${30 * fan}px) rotateX(${12 * (1 - fan)}deg) rotateZ(${-3 * fan}deg) rotateY(${180 * flip}deg) scale(${1 + 0.06 * fan})`;
  };

  const NAMES = { visa: 'VISA', mastercard: 'Mastercard', rupay: 'RuPay', amex: 'American Express', diners: 'Diners Club' };
  // The app's own rules (src/domain/cardNumber.ts).
  function detectNetwork(d) {
    if (/^3[47]/.test(d)) return 'amex';
    if (/^(?:30[0-5]|3095|36|3[89])/.test(d)) return 'diners';
    if (/^4/.test(d)) return 'visa';
    const two = Number(d.slice(0, 2));
    const four = Number(d.slice(0, 4));
    if ((two >= 51 && two <= 55) || (d.length >= 4 && four >= 2221 && four <= 2720)) return 'mastercard';
    if (/^(?:60|65|81|82|508|353|356)/.test(d)) return 'rupay';
    return null;
  }
  const input = $('#digits');
  const out = $('.net-out');
  const net = $('.card-net', c1);
  input.addEventListener('input', () => {
    const d = input.value.replace(/\D/g, '').slice(0, 6);
    if (d !== input.value) input.value = d;
    const n = d ? detectNetwork(d) : null;
    out.textContent = !d ? 'Waiting for digits' : n ? NAMES[n] : d.length < 4 ? 'Keep typing…' : 'Not one we know';
    out.classList.toggle('hit', !!n);
    c1.dataset.net = n || 'rupay';
    net.textContent = NAMES[n || 'rupay'];
  });
}

/* 6 · The rail slides sideways; each panel plays as it reaches the middle. */
{
  const scene = $('.track');
  const rail = $('.track-rail', scene);
  const budget = $('.budget', scene);
  const fill = $('.budget-bar i', scene);
  const spent = $('.budget-spent', scene);
  const ticks = $$('.budget-bar span', scene);
  const dots = $$('.emi-dots li', scene);
  const spark = $('.spark', scene);
  const accPanel = $('.p-accounts', scene);
  const accTotal = $('.acc-total b', scene);
  const nudgeCard = $('.p-reminders', scene);
  const local = (el) => {
    const r = el.getBoundingClientRect();
    return clamp(1 - (r.left + r.width * 0.3 - innerWidth * 0.15) / (innerWidth * 0.6));
  };
  handlers.track = (p) => {
    const max = Math.max(0, rail.scrollWidth - innerWidth);
    rail.style.setProperty('--x', -max * ease(range(p, 0.05, 0.95)) * (reduce ? 0 : 1) + 'px');
    const b = reduce ? 1 : local(budget.closest('.panel'));
    const f = 0.22 + 0.7 * b;
    budget.style.setProperty('--fill', f);
    fill.style.setProperty('--fill', f);
    spent.textContent = rupees(6000 * f);
    ticks.forEach((t) => t.classList.toggle('hit', f >= Number(t.style.getPropertyValue('--at'))));
    budget.classList.toggle('warn', f >= 0.8);
    const e = reduce ? 1 : local(dots[0].closest('.panel'));
    dots.forEach((d, i) => d.classList.toggle('paid', i < Math.round(2 + e * 5)));
    spark.style.setProperty('--draw', reduce ? 1 : local(spark.closest('.panel')));
    // The SIP reminder drops in once the Investments card reaches the middle, and leaves if you scroll back.
    spark.closest('.panel').classList.toggle('ping', reduce || local(spark.closest('.panel')) > 0.45);
    // The last card never reaches the middle, so it plays once most of it is on screen.
    nudgeCard?.classList.toggle('ping', reduce || nudgeCard.getBoundingClientRect().left < innerWidth * 0.72);
    // Accounts fan out of a stack while the section rises into view, and the total counts up.
    const k = reduce ? 1 : ease(clamp((innerHeight * 0.8 - accPanel.getBoundingClientRect().top) / (innerHeight * 0.5)));
    accPanel.style.setProperty('--fan', k.toFixed(3));
    accTotal.textContent = rupees(127310 * k);
  };
}

/* 7 · The weekly story, scrubbed by scroll. */
{
  const scene = $('.recap');
  const frames = $$('.frame', scene);
  const bars = $$('.story-bars i', scene);
  const queue = $$('.story-queue li');
  handlers.recap = (p) => {
    const at = reduce ? 0 : Math.min(frames.length - 1e-6, p * frames.length * 1.08);
    const i = Math.floor(at);
    frames.forEach((f, n) => f.classList.toggle('on', n === i));
    bars.forEach((b, n) => b.style.setProperty('--b', n < i ? 1 : n === i ? at - i : 0));
    queue.forEach((q, n) => {
      q.classList.toggle('done', n < i);
      q.classList.toggle('now', n === i);
      q.style.setProperty('--b', n < i ? 1 : n === i ? (at - i).toFixed(3) : 0);
    });
  };
}

/* 8 · Widgets: the phone arrives, its widgets fill in, then the small and medium ones lift out to be read. */
{
  const scene = $('.widgets');
  const homes = $('.homes', scene);
  const phone = $('.phone', scene);
  const wm = $('.w-m', scene);
  const ws = $('.w-s', scene);
  const wl = $('.w-l', scene);
  const slotM = $('.slot-m', scene);
  const slotS = $('.slot-s', scene);
  const capM = $('.cap-m', scene);
  const capS = $('.cap-s', scene);
  const bars = $$('.w-bar', scene);
  const narrow = matchMedia('(max-width: 860px)');

  // December 2026, weeks starting Monday: the 1st is a Tuesday, today is the 30th.
  const cal = $('.w-cal', scene);
  const days = [];
  const pad = () => {
    const blank = document.createElement('i');
    blank.className = 'pad';
    cal.append(blank);
  };
  pad();
  for (let d = 1; d <= 31; d++) {
    const cell = document.createElement('i');
    cell.textContent = d;
    const none = [3, 9, 17, 24].includes(d); // the four no-spend days
    const v = d === 14 ? 1 : none ? 0 : 0.12 + (((d * 37) % 11) / 10) * 0.6;
    cell.style.setProperty('--v', v.toFixed(2));
    if (d === 30) cell.classList.add('today');
    if (d === 31) cell.classList.add('later');
    if (v > 0.55) cell.classList.add('hot');
    cal.append(cell);
    days.push(cell);
  }
  while (cal.children.length % 7) pad();

  const place = (el, x, y, k) => (el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${k.toFixed(4)})`);
  handlers.widgets = (p) => {
    const po = reduce ? 1 : ease(range(p, 0, 0.16));
    phone.style.setProperty('--po', po.toFixed(3));
    [wm, ws, wl].forEach((el, i) => el.style.setProperty('--o', (reduce ? 1 : ease(range(p, 0.06 + i * 0.05, 0.22 + i * 0.05))).toFixed(3)));
    const fill = reduce ? 1 : ease(range(p, 0.2, 0.42));
    bars.forEach((b) => b.style.setProperty('--fill', fill.toFixed(3)));
    const lit = reduce ? 31 : Math.round(range(p, 0.2, 0.5) * 31);
    days.forEach((c, i) => c.style.setProperty('--lit', i < lit ? 1 : 0));

    const L = narrow.matches ? 0 : reduce ? 1 : ease(range(p, 0.5, 0.78));
    homes.style.setProperty('--lift', L.toFixed(3));
    const h = homes.getBoundingClientRect();
    const ph = phone.getBoundingClientRect();
    const mW = wm.offsetWidth;
    const mH = wm.offsetHeight;
    const sW = ws.offsetWidth;
    const sH = ws.offsetHeight;
    const slotMid = slotM.getBoundingClientRect();
    const slotSmall = slotS.getBoundingClientRect();
    // Lifted: larger, to the left of the phone, just overlapping its edge.
    const zone = ph.left - h.left;
    const S = Math.min(1.3, (zone * 1.12) / mW);
    const gap = mH * 0.32;
    const stack = mH * S + gap + sH * S;
    const xm = Math.max(0, zone - mW * S * 0.86);
    const ym = ph.top - h.top + (ph.height - stack) * 0.42;
    const xs = xm + mW * S * 0.12;
    const ys = ym + mH * S + gap;
    const lerp = (a, b) => a + (b - a) * L;
    place(wm, lerp(slotMid.left - h.left, xm), lerp(slotMid.top - h.top, ym), lerp(slotMid.width / mW, S));
    place(ws, lerp(slotSmall.left - h.left, xs), lerp(slotSmall.top - h.top, ys), lerp(slotSmall.width / sW, S));
    capM.style.transform = `translate(${xm.toFixed(1)}px, ${(ym - 26).toFixed(1)}px)`;
    capS.style.transform = `translate(${xs.toFixed(1)}px, ${(ys - 26).toFixed(1)}px)`;
  };
}

/* 6½ · Gentle check-ins: the day plays through its four nudges; tap a time to see that one. */
{
  const card = $('.p-reminders');
  if (card) {
    const chips = $$('.times button', card);
    const box = $('.push-nudge .push-card', card);
    const at = $('.nudge-at', card);
    const title = $('.nudge-title', card);
    const body = $('.nudge-body', card);
    let current = 0;
    let auto = !reduce;
    let timer = 0;
    const show = (i) => {
      current = i;
      const c = chips[i];
      chips.forEach((b) => b.setAttribute('aria-pressed', String(b === c)));
      at.textContent = c.dataset.at;
      title.textContent = c.dataset.title;
      body.textContent = c.dataset.body;
      if (!reduce) {
        box.classList.remove('swap');
        void box.offsetWidth;
        box.classList.add('swap');
      }
    };
    chips.forEach((b, i) =>
      b.addEventListener('click', () => {
        auto = false;
        clearInterval(timer);
        show(i);
      }),
    );
    new IntersectionObserver(([e]) => {
      clearInterval(timer);
      if (e.isIntersecting && auto) timer = setInterval(() => card.classList.contains('ping') && show((current + 1) % chips.length), 2600);
    }, { threshold: 0.5 }).observe(card);
  }
}

/* ── 8½ · Locked: scroll pulls the entries in, the lock shuts, the ring fills ── */
{
  const scene = $('.lockup');
  if (scene) {
    const stage = $('.stage', scene);
    const phone = $('.lk-phone', scene);
    const words = $$('.lk-words span', scene);
    const says = $$('.lk-say span', scene);
    const ring = $('.lk-ring', scene);
    const N = 60;
    const ticks = [];
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2 - Math.PI / 2;
      const l = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      l.setAttribute('x1', (100 + Math.cos(a) * 54).toFixed(2));
      l.setAttribute('y1', (202 + Math.sin(a) * 54).toFixed(2));
      l.setAttribute('x2', (100 + Math.cos(a) * 62).toFixed(2));
      l.setAttribute('y2', (202 + Math.sin(a) * 62).toFixed(2));
      ring.append(l);
      ticks.push(l);
    }
    const SAY = [[0, 0.36], [0.36, 0.6], [0.6, 0.88], [0.88, 1.01]];
    let lit = -1;
    handlers.lockup = (p) => {
      const set = (k, v) => scene.style.setProperty(k, v);
      set('--draw', (1 - ease(range(p, 0, 0.14))).toFixed(3));
      set('--pill', range(p, 0.1, 0.16).toFixed(3));
      // Where the phone's screen centre sits, relative to the spot the words start from.
      const s = stage.getBoundingClientRect();
      const f = phone.getBoundingClientRect();
      const tx = f.left + f.width / 2 - (s.left + s.width / 2);
      const ty = f.top + f.height * 0.505 - (s.top + s.height * 0.46);
      words.forEach((w, i) => {
        const t = ease(range(p, 0.04 + i * 0.03, 0.26 + i * 0.03));
        const edge = s.width / 2 - w.offsetWidth / 2 - 14;
        const x = clamp((Number(w.style.getPropertyValue('--sx')) * s.width) / 100, -edge, edge);
        const y = (Number(w.style.getPropertyValue('--sy')) * innerHeight) / 100;
        w.style.transform = `translate(-50%, -50%) translate(${(x + (tx - x) * t).toFixed(1)}px, ${(y + (ty - y) * t).toFixed(1)}px) scale(${(1 - 0.8 * t).toFixed(3)})`;
        w.style.opacity = (range(p, 0, 0.05) * (1 - range(t, 0.5, 1))).toFixed(3);
      });
      set('--lock', (range(p, 0.34, 0.4) * (1 - range(p, 0.58, 0.63))).toFixed(3));
      set('--lift', (-9 * (1 - ease(range(p, 0.42, 0.5)))).toFixed(2) + 'px');
      scene.classList.toggle('is-locked', p >= 0.5 && p < 0.9);
      ring.style.opacity = (range(p, 0.6, 0.65)).toFixed(3);
      set('--face', (range(p, 0.62, 0.67) * (1 - range(p, 0.88, 0.91))).toFixed(3));
      const n = Math.round(range(p, 0.64, 0.87) * N);
      if (n !== lit) {
        ticks.forEach((l, i) => l.classList.toggle('on', i < n));
        lit = n;
      }
      scene.classList.toggle('is-ok', p >= 0.9);
      set('--tick', (1 - ease(range(p, 0.9, 0.96))).toFixed(3));
      says.forEach((el, i) => {
        const [a, b] = SAY[i];
        const o = (i === 0 ? 1 : range(p, a, a + 0.04)) * (b > 1 ? 1 : 1 - range(p, b - 0.04, b));
        el.style.setProperty('--o', o.toFixed(3));
      });
    };
  }
}

/* ── The loop: one read per frame, only for scenes near the screen ─────── */
const nights = $$('[data-tone="night"]');
const themeMeta = $('meta[name="theme-color"]');
const progressBar = $('.progress i');
const dockEl = $('.site-head');
let queued = false;
function frame() {
  queued = false;
  carry();
  const read = (scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)).toFixed(4);
  progressBar?.style.setProperty('--read', read);
  dockEl?.style.setProperty('--read', read);
  for (const el of scenes) {
    const r = el.getBoundingClientRect();
    if (r.bottom < -innerHeight * 0.5 || r.top > innerHeight * 1.5) continue;
    const p = reduce ? 1 : progressOf(el);
    el.style.setProperty('--p', p.toFixed(4));
    handlers[el.dataset.scene]?.(p);
  }
  const mid = innerHeight * 0.5;
  const night = nights.some((el) => {
    const r = el.getBoundingClientRect();
    return r.top < mid && r.bottom > mid;
  });
  if ((root.dataset.tone === 'night') !== night) {
    if (night) root.dataset.tone = 'night';
    else delete root.dataset.tone;
    themeMeta?.setAttribute('content', night ? '#05070E' : '#F3F1EA');
  }
}
const request = () => {
  if (!queued) {
    queued = true;
    requestAnimationFrame(frame);
  }
};
addEventListener('scroll', request, { passive: true });
addEventListener('resize', request);
request();
if (reduce) for (const el of scenes) handlers[el.dataset.scene]?.(1);

/* ── Reveal plain sections as they arrive ──────────────────────────────── */
const reveal = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add('is-in');
      reveal.unobserve(e.target);
    }
  },
  { threshold: 0.18 },
);
$$('[data-reveal]').forEach((el) => reveal.observe(el));

// The floating header: shows once the opening's menu has scrolled away, steps aside while you read down, returns on the way up.
{
  const dock = dockEl;
  const heroMenu = $('.opening > .menu');
  if (dock && heroMenu) {
    let past = false;
    let away = false;
    let lastY = scrollY;
    const sync = () => {
      const on = past && !away;
      dock.classList.toggle('on', on);
      dock.inert = !on;
      if (on) dock.classList.add('met');
    };
    new IntersectionObserver(([e]) => {
      past = !e.isIntersecting && e.boundingClientRect.top < 0;
      sync();
    }).observe(heroMenu);
    addEventListener(
      'scroll',
      () => {
        const d = scrollY - lastY;
        if (Math.abs(d) < 8) return;
        away = d > 0 && scrollY > innerHeight * 1.2;
        lastY = scrollY;
        sync();
      },
      { passive: true },
    );

    // The section you're in gets a soft pill that slides between links.
    const links = $$('.sh-nav a', dock);
    const pill = $('.sh-pill', dock);
    const byId = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
    const inView = new Set();
    const mark = () => {
      const id = [...byId.keys()].reverse().find((k) => inView.has(k));
      const link = id ? byId.get(id) : null;
      links.forEach((l) => (l === link ? l.setAttribute('aria-current', 'location') : l.removeAttribute('aria-current')));
      if (link) {
        pill.style.setProperty('--px', link.offsetLeft + 'px');
        pill.style.setProperty('--pw', link.offsetWidth + 'px');
      }
      pill.style.setProperty('--po', link ? 1 : 0);
    };
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => (e.isIntersecting ? inView.add(e.target.id) : inView.delete(e.target.id)));
        mark();
      },
      { rootMargin: '-50% 0px -50% 0px' },
    );
    byId.forEach((_, id) => {
      const el = document.getElementById(id);
      if (el) spy.observe(el);
    });
    addEventListener('resize', mark);
  }
}

// Footer: the name springs up when it comes into view; the lime dot hops along the letter tops, toward the pointer or on its own.
{
  const foot = $('.foot');
  const word = $('.foot-word', foot);
  if (foot && word) {
    const letters = $$('span', word);
    letters.forEach((l, i) => l.style.setProperty('--i', i));
    const dot = $('.foot-dot', word);
    const time = $('.foot-time', foot);
    const stamp = () => {
      const now = new Date();
      const clock = now.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }).toLowerCase();
      const day = now.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
      time.textContent = clock + ', ' + day;
      time.dateTime = now.toISOString();
    };
    stamp();
    setInterval(stamp, 30000);

    // Size the name so its letters, set tight, span the footer exactly.
    const fit = () => {
      word.style.setProperty('--fit', '100px');
      // Each letter carries .05em of padding a side (see the CSS) that its negative margin takes back.
      const natural = letters.reduce((sum, l) => sum + l.offsetWidth - 10, 0);
      const room = word.parentElement.clientWidth - parseFloat(getComputedStyle(foot).paddingLeft) * 2;
      word.style.setProperty('--fit', ((100 * room) / natural) * 0.985 + 'px');
    };
    fit();
    document.fonts?.ready.then(() => {
      fit();
      const i = at;
      at = -1;
      if (i >= 0) land(i);
    });

    // How high each glyph stands above the baseline, as a share of the font size (Plus Jakarta Sans).
    const tall = { M: 0.72, t: 0.64, y: 0.52 };
    let at = -1;
    let idle = 0;
    let shown = false;
    // When someone plays with the name, the letter the dot lands on has something to say about it.
    const lines = ['oye!', 'ouch!', 'lag gayi oye', 'aaram se!', 'arre yaar', 'dheere bhai', 'haaye', 'ufff', 'oye hoye', 'bas kar'];
    let lastLine = -1;
    let saidAt = 0;
    const say = (x, y, text = null) => {
      const now = performance.now();
      if (reduce || (!text && now - saidAt < 650)) return;
      saidAt = now;
      let n = lastLine;
      if (!text) {
        do n = Math.floor(Math.random() * lines.length);
        while (n === lastLine);
        lastLine = n;
      }
      const b = document.createElement('b');
      b.className = 'foot-say';
      b.setAttribute('aria-hidden', 'true');
      b.textContent = text || lines[n];
      b.style.left = x + 'px';
      b.style.top = y + 'px';
      word.append(b);
      const tilt = (Math.random() - 0.5) * 16;
      b.animate(
        [
          { transform: `translate(-50%, 0) scale(.3) rotate(${tilt * 2}deg)`, opacity: 0 },
          { transform: `translate(-50%, -110%) scale(1.08) rotate(${tilt}deg)`, opacity: 1, offset: 0.22 },
          { transform: `translate(-50%, -100%) scale(1) rotate(${tilt}deg)`, opacity: 1, offset: 0.7 },
          { transform: `translate(-50%, -150%) scale(.9) rotate(${tilt}deg)`, opacity: 0 },
        ],
        { duration: 1300, easing: 'cubic-bezier(.3, .7, .4, 1)' },
      ).onfinish = () => b.remove();
    };
    // The letters are keys: one note each, up a major pentatonic scale, made in the browser.
    const keysBtn = $('.foot-keys', foot);
    const AC = window.AudioContext || window.webkitAudioContext;
    const scale = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25, 783.99];
    let keysOn = AC && localStorage.getItem('mm-keys') !== 'off';
    let audio = null;
    let bus = null;
    let hinted = false;
    // Browsers keep sound off until the visitor clicks or taps, so the context starts on the first one.
    const wake = () => {
      if (!keysOn) return;
      if (!audio) {
        audio = new AC();
        bus = audio.createGain();
        bus.gain.value = 0.55;
        bus.connect(audio.createDynamicsCompressor()).connect(audio.destination);
      }
      if (audio.state === 'suspended') audio.resume();
    };
    addEventListener('pointerdown', wake, { passive: true });
    addEventListener('keydown', wake);
    const strike = (i) => {
      if (!keysOn || !audio) return;
      const f = scale[i % scale.length];
      const t = audio.currentTime + 0.01;
      const out = audio.createGain();
      out.gain.setValueAtTime(0, t);
      out.gain.linearRampToValueAtTime(0.3, t + 0.006);
      out.gain.exponentialRampToValueAtTime(0.1, t + 0.3);
      out.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
      const tone = audio.createBiquadFilter();
      tone.type = 'lowpass';
      tone.frequency.setValueAtTime(f * 9, t);
      tone.frequency.exponentialRampToValueAtTime(f * 2.5, t + 1.2);
      out.connect(tone).connect(bus);
      // A few partials, the higher ones a hair sharp and quicker to fade, the way a struck string sounds.
      [
        [1, 1],
        [2, 0.45],
        [3, 0.2],
        [4, 0.1],
        [5, 0.05],
      ].forEach(([n, a]) => {
        const osc = audio.createOscillator();
        osc.frequency.value = f * n * (1 + (n - 1) * 0.0007);
        const g = audio.createGain();
        g.gain.setValueAtTime(a, t);
        g.gain.exponentialRampToValueAtTime(a * 0.01, t + 1.7 / n);
        osc.connect(g).connect(out);
        osc.start(t);
        osc.stop(t + 1.85);
      });
    };
    if (keysBtn && AC) {
      keysBtn.hidden = false;
      const show = () => {
        keysBtn.setAttribute('aria-pressed', String(keysOn));
        keysBtn.querySelector('span').textContent = keysOn ? 'Keys on' : 'Keys off';
      };
      show();
      keysBtn.addEventListener('click', () => {
        keysOn = !keysOn;
        localStorage.setItem('mm-keys', keysOn ? 'on' : 'off');
        show();
        if (keysOn) {
          wake();
          strike(scale.length - 1);
        }
      });
    }
    const land = (i, byUser = false) => {
      if (i === at) return;
      at = i;
      const fs = parseFloat(getComputedStyle(word).fontSize);
      const w = word.getBoundingClientRect();
      const r = letters[i].getBoundingClientRect();
      const base = r.top - w.top + r.height * 0.79; // the baseline sits near 79% of the line box at line-height 1
      const top = base - (tall[letters[i].textContent] ?? 0.53) * fs;
      word.style.setProperty('--dx', (r.left - w.left + r.width / 2 - fs * 0.065).toFixed(1) + 'px');
      word.style.setProperty('--dy', (top - fs * 0.15).toFixed(1) + 'px');
      if (byUser) {
        strike(i);
        // Hovering alone cannot start sound, so the first time, the letter asks for a click.
        const hint = keysOn && !audio && !hinted;
        if (hint) hinted = true;
        say(r.left - w.left + r.width / 2, top - fs * 0.18, hint ? 'click karke suno ♪' : null);
      }
      if (!reduce) {
        dot.classList.remove('hop');
        void dot.offsetWidth;
        dot.classList.add('hop');
        // The letter gives under the dot as it touches down, then wobbles back.
        const letter = letters[i];
        clearTimeout(letter.jiggleAt);
        letter.jiggleAt = setTimeout(() => {
          letter.classList.remove('jiggle');
          void letter.offsetWidth;
          letter.classList.add('jiggle');
        }, 400);
      }
    };
    const wander = () => {
      clearInterval(idle);
      if (reduce) return;
      idle = setInterval(() => land((at + 1 + Math.floor(Math.random() * 3)) % letters.length), 1700);
    };
    new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return clearInterval(idle);
        foot.classList.add('in');
        if (!shown) {
          shown = true;
          setTimeout(
            () => {
              word.style.setProperty('--do', 1);
              land(letters.length - 1);
              wander();
            },
            reduce ? 0 : 900,
          );
        } else wander();
      },
      { threshold: 0.25 },
    ).observe(foot);
    const play = (e) => {
      if (e.type === 'pointerdown') wake();
      let best = 0;
      let d = Infinity;
      letters.forEach((l, i) => {
        const r = l.getBoundingClientRect();
        const k = Math.abs(e.clientX - (r.left + r.width / 2));
        if (k < d) {
          d = k;
          best = i;
        }
      });
      land(best, true);
      wander();
    };
    word.addEventListener('pointermove', play);
    word.addEventListener('pointerdown', play);
    addEventListener('resize', () => {
      fit();
      const i = at;
      at = -1;
      if (i >= 0) land(i);
    });
  }
}

// The privacy routes only move while the table is on screen.
const privacy = $('.privacy');
if (privacy) new IntersectionObserver(([e]) => privacy.classList.toggle('in-view', e.isIntersecting)).observe(privacy);

/* ── 4 · Assistant: scripted sample replies ────────────────────────────── */
{
  const log = $('.chat-log');
  const buttons = $$('[data-say]');
  const entryCard = (amount, when) => `
    <div class="reply-card">
      <div class="reply-row"><img src="img/emoji/pizza.webp" alt="" width="36" height="36"><span>Swiggy<small>Food · HDFC ••4821 · ${when}</small></span><b>−₹${amount}</b></div>
      <div class="reply-btns"><span>Save</span><span>Edit</span></div>
    </div>`;
  const SLICES = [
    ['Food', 0.34, '#FF8A4C'],
    ['Shopping', 0.22, '#FF5FA2'],
    ['Bills', 0.18, '#5B8DFF'],
    ['Travel', 0.14, '#C8F52F'],
    ['Other', 0.12, '#9AA3BC'],
  ];
  const donut = () => {
    let offset = 0;
    const c = 2 * Math.PI * 15.9;
    const rings = SLICES.map(([, share, color]) => {
      const seg = `<circle r="15.9" cx="21" cy="21" stroke="${color}" stroke-dasharray="${share * c - 1} ${c}" stroke-dashoffset="${-offset * c}"/>`;
      offset += share;
      return seg;
    }).join('');
    const rows = SLICES.map(([name, share, color]) => `<li style="--c:${color}"><i></i>${name}<b>${rupees(18420 * share)}</b></li>`).join('');
    return `<div class="reply-card donut"><svg viewBox="0 0 42 42" aria-hidden="true">${rings}</svg><ul>${rows}</ul></div>`;
  };
  const SCRIPTS = {
    add: { say: 'spent 450 on swiggy yesterday', reply: `Got it. Save this?${entryCard(450, 'Yesterday')}` },
    fix: { say: 'make it 300', reply: `Changed to ₹300. Save now?${entryCard(300, 'Yesterday')}` },
    where: { say: 'where is my money going?', reply: `This month, Food is on top.${donut()}` },
    hinglish: { say: 'mera paisa kahan ja raha hai', reply: `Most of it went on Food this month: ${rupees(18420 * 0.34)}.${donut()}` },
  };
  let busy = false;
  let pending = null;
  const wait = (ms) => new Promise((r) => setTimeout(r, reduce ? 0 : ms));
  function push(html, cls) {
    const li = document.createElement('li');
    li.className = 'msg ' + cls;
    li.innerHTML = html;
    log.append(li);
    while (log.children.length > 5) log.firstElementChild.remove();
    return li;
  }
  const press = (key) => buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.say === key)));
  async function run(key) {
    press(key);
    // A tap while a reply is still playing waits its turn instead of being lost.
    if (busy) {
      pending = key;
      return;
    }
    busy = true;
    const { say, reply } = SCRIPTS[key];
    const me = push('', 'me');
    for (let i = 1; i <= say.length; i++) {
      me.textContent = say.slice(0, i);
      await wait(22);
    }
    await wait(250);
    const typing = push('<i></i><i></i><i></i>', 'bot typing');
    await wait(700);
    typing.remove();
    push(reply, 'bot');
    busy = false;
    if (pending) {
      const next = pending;
      pending = null;
      run(next);
    }
  }
  buttons.forEach((b) => b.addEventListener('click', () => run(b.dataset.say)));
  const first = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        first.disconnect();
        run('add');
      }
    },
    { threshold: 0.45 },
  );
  first.observe($('.chat'));
}

/* ── Downloads ─────────────────────────────────────────────────────────── */
{
  const note = $('[data-download-note]');
  let missing = 0;
  for (const a of $$('[data-download]')) {
    const url = DOWNLOADS[a.dataset.download];
    if (url) {
      a.href = url;
      a.rel = 'noopener';
    } else {
      missing++;
      a.setAttribute('aria-disabled', 'true');
      a.removeAttribute('href');
      a.querySelector('span').textContent += ' · soon';
    }
  }
  if (missing) note.textContent = 'Download links are on their way.';
}

/* ── Where each mascot looks when you leave it alone ───────────────────── */
{
  const center = (el) => () => {
    const r = el.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  };
  if (heroMate && heroChip) heroMate.focus = center(heroChip);
  const getChip = $('.get-chip');
  if (getMate && getChip) getMate.focus = center(getChip);
  // The last section arrives with a small celebration, once.
  const get = $('#get');
  if (get && getChip) {
    const once = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        once.disconnect();
        setTimeout(() => burstFrom(getChip, { tone: 'lime', count: 14, power: 0.8 }), 500);
      },
      { threshold: 0.55 },
    );
    once.observe(get);
  }
}

/* ── Message strips: drift on their own, rush and lean with your scroll ── */
{
  const rows = $$('.ticker-row').map((row) => {
    const track = $('.ticker-track', row);
    const unit = [...track.children];
    // Repeat the items until one copy is wider than the screen, then double it for a seamless loop.
    const fill = () => {
      while (track.scrollWidth < innerWidth * 2.2) for (const n of unit) track.append(n.cloneNode(true));
    };
    fill();
    const copy = [...track.children];
    for (const n of copy) track.append(n.cloneNode(true));
    return { track, dir: Number(row.dataset.dir), x: 0, half: () => track.scrollWidth / 2 };
  });
  const ticker = $('.ticker');
  let visible = false;
  let lastY = scrollY;
  let speed = 0;
  if (ticker && !reduce) {
    new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(ticker);
    const loop = () => {
      requestAnimationFrame(loop);
      const dy = scrollY - lastY;
      lastY = scrollY;
      speed += (dy - speed) * 0.12;
      if (!visible) return;
      const skew = clamp(-speed * 0.35, -12, 12);
      for (const r of rows) {
        r.x += r.dir * (0.6 + Math.abs(speed) * 0.45) * (speed < -0.5 ? -1 : 1);
        const half = r.half();
        if (r.x <= -half) r.x += half;
        if (r.x > 0) r.x -= half;
        r.track.style.setProperty('--tx', r.x.toFixed(1) + 'px');
        r.track.style.setProperty('--skew', skew.toFixed(2) + 'deg');
      }
    };
    rows.forEach((r) => (r.x = r.dir > 0 ? -r.half() / 2 : 0));
    requestAnimationFrame(loop);
  }
}

/* ── Buttons lean toward a nearby pointer ──────────────────────────────── */
if (!reduce && matchMedia('(hover: hover) and (pointer: fine)').matches) {
  for (const b of $$('.ts-button')) {
    b.addEventListener('pointermove', (e) => {
      const r = b.getBoundingClientRect();
      b.style.setProperty('--mgx', ((e.clientX - r.left - r.width / 2) * 0.22).toFixed(1) + 'px');
      b.style.setProperty('--mgy', ((e.clientY - r.top - r.height / 2) * 0.3).toFixed(1) + 'px');
    });
    b.addEventListener('pointerleave', () => {
      b.style.setProperty('--mgx', '0px');
      b.style.setProperty('--mgy', '0px');
    });
  }
  // The opening's button throws a little cash on its way down the page.
  $('.opening .ts-button')?.addEventListener('click', (e) => burst(e.clientX, e.clientY, { tone: 'in', count: 12, power: 0.8 }));
}

/* ── Phones: the menu bubble opens into a small square ─────────────────── */
{
  const fab = $('.fab');
  if (fab) {
    const btn = $('.fab-btn', fab);
    const menu = $('.fab-menu', fab);
    const set = (open) => {
      fab.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? 'Close menu' : 'Menu');
      menu.inert = !open;
      if (open) $('a', menu).focus({ preventScroll: true });
    };
    btn.addEventListener('click', () => set(!fab.classList.contains('open')));
    $$('a', menu).forEach((a) => a.addEventListener('click', () => set(false)));
    document.addEventListener('pointerdown', (e) => fab.classList.contains('open') && !fab.contains(e.target) && set(false));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && fab.classList.contains('open')) {
        set(false);
        btn.focus();
      }
    });
  }
}
