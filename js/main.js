(() => {
'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
/* progress of t through [a,b], eased */
const span = (t, a, b) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const blend = (a, b, t) => { a = hex(a); b = hex(b); return `rgb(${a.map((v, i) => Math.round(mix(v, b[i], t))).join()})`; };

const blendHex = (a, b, t) => { a = hex(a); b = hex(b); return '#' + a.map((v, i) => Math.round(mix(v, b[i], t)).toString(16).padStart(2, '0')).join(''); };

/* ---------- the journey ---------- */
const stage = $('.stage'), journey = $('.journey'), header = $('.top');
const scenes = {};
$$('.scene').forEach(el => scenes[el.dataset.scene] = { el, copy: el.querySelector('.copy'), enter: 0, t: 0 });
const el = {};
['wick','ember','pool','poolShine','warm','halo','flame','flameIn','smoke','bit','trimmer','upper','lower','match','snuffer','dipper','measure','body','dusk','glow','meltTime','meltNote','front'].forEach(i => el[i] = document.getElementById(i));
const rigs = $$('.rig');

let W = 0, H = 0, narrow = false, tops = {}, y = scrollY, target = y;
function measure() {
  W = document.documentElement.clientWidth; H = stage.clientHeight; narrow = W <= 760 || W < H; dpr = Math.min(narrow ? 2 : 1.5, devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr;
  for (const k in scenes) { const s = scenes[k]; tops[k] = s.el.getBoundingClientRect().top + scrollY; s.h = s.el.offsetHeight; }
  dirty = true;
}

/* ---------- the branches ----------
   VINE is the branch of the Khameela identity: [colour, path] pairs on a 906 × 1585 sheet.
   Every point is moved by the same slow wind, so the drawing bends and never breaks. */
const AW = 906.24, AH = 1585.42;
const vine = VINE.map(([fill, d]) => ({ fill, seg: d.match(/[MCLHZ][^MCLHZ]*/g).map(s => [s[0], (s.match(/-?\d+(?:\.\d+)?/g) || []).map(Number)]) }));

let gust = 0;                       /* the pointer and the scroll stir the air */
function wind(X, Y, t, w, A) {
  return [w * (A * (Math.sin(t * .85 - Y * .0062) + .45 * Math.sin(t * 1.9 - Y * .013 + X * .004)) + gust * (.8 + .2 * Math.sin(Y * .01))),
          w * A * .8 * (Math.sin(t * .7 - X * .0058 + 2) + .4 * Math.sin(t * 1.6 - X * .012 + 1))];
}
function paint(c, map, weight, t, A, ox, oy) {
  const pt = (x, y) => { const p = map(x, y), d = wind(p[0] + ox, p[1] + oy, t, weight(p[0], p[1]), A); return [p[0] + d[0], p[1] + d[1]]; };
  for (const { fill, seg } of vine) {
    c.beginPath(); let ly = 0;
    for (const [k, n] of seg) {
      if (k === 'Z') { c.closePath(); continue; }
      if (k === 'H') { for (const x of n) c.lineTo(...pt(x, ly)); continue; }
      const st = k === 'C' ? 6 : 2;
      for (let i = 0; i + st <= n.length; i += st) {
        if (st === 6) c.bezierCurveTo(...pt(n[i], n[i + 1]), ...pt(n[i + 2], n[i + 3]), ...pt(n[i + 4], n[i + 5]));
        else if (k === 'M' && !i) c.moveTo(...pt(n[0], n[1])); else c.lineTo(...pt(n[i], n[i + 1]));
      }
      ly = n[n.length - 1];
    }
    c.fillStyle = fill; c.fill();
  }
}
const cv = document.getElementById('vines'), ctx = cv.getContext('2d');
const RAD = 135.43 * Math.PI / 180, CO = Math.cos(RAD), SI = Math.sin(RAD);
let dpr = 1;
/* the first branch carries the candle: whatever the camera does, its hollow stays under the jar */
const carry = (x, y) => { const a = x - AW / 2, b = -(y - AH / 2); return [S.x + (259.1 + a * CO - b * SI - 720) * S.u, S.base + (376.3 + a * SI + b * CO - 777) * S.u]; };
const wCarry = X => clamp((X - S.x) / (720 * S.u) + 1, 0, 1.15);
/* the second hangs from the top corner */
const hang = (x, y) => [W + S.hx + (49 - x * .4842) * S.v, (y * .4842 - 129) * S.v];
const wHang = (X, Y) => clamp(Y / (420 * S.v), 0, 1.1);
/* the third climbs the other side when the camera comes close */
function vines(now) {
  const t = calm.matches ? 0 : now / 1000, A = narrow ? 6 : 10, c = ctx, born = calm.matches ? 1 : (now - t0) / 2800;
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
  paint(c, hang, wHang, t, A, 0, 0);
  paint(c, carry, wCarry, t, A, 0, 0);
  if (S.lit * S.night > .02) {        /* candle light falls on the branches near it */
    const g = c.createRadialGradient(S.x, S.y - 20 * S.k, 0, S.x, S.y - 20 * S.k, 620 * S.k), o = S.lit * S.night;
    g.addColorStop(0, `rgba(255,205,130,${.5 * o})`); g.addColorStop(.45, `rgba(214,160,92,${.24 * o})`); g.addColorStop(1, 'rgba(20,22,14,0)');
    c.globalCompositeOperation = 'source-atop'; c.fillStyle = g; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over';
  }
  if (born < 1) {                     /* they grow in from the edges */
    const q = born * 1.25, l = c.createRadialGradient(S.x, H * .7, 0, S.x, H * .7, Math.hypot(W, H) * .75);
    l.addColorStop(clamp(1 - q), 'transparent'); l.addColorStop(clamp(1.25 - q), '#000');
    c.globalCompositeOperation = 'destination-in'; c.fillStyle = l; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over';
  }
  const s = 90 * S.k, w0 = wind(S.x, S.base, t, wCarry(S.x), A), a = wind(S.x - s, S.base, t, wCarry(S.x - s), A), b = wind(S.x + s, S.base, t, wCarry(S.x + s), A);
  S.ox = w0[0]; S.oy = w0[1]; S.tilt = Math.atan2(b[1] - a[1], 2 * s) * .5 * 180 / Math.PI;
  rigs.forEach(r => r.setAttribute('transform', `translate(${S.x + S.ox} ${S.base + S.oy}) rotate(${S.tilt.toFixed(3)}) scale(${S.k}) translate(-235 -446)`));
}

/* pointer = a breath of air: the flame leans away from it */
const air = { lean: 0, v: 0, px: 0 };
addEventListener('pointermove', e => { const d = clamp(e.clientX - air.px, -60, 60); air.px = e.clientX; if (!calm.matches) { air.v += d * .035; blow += d * .03; } }, { passive: true });

addEventListener('scroll', () => { if (!calm.matches) blow += clamp(scrollY - target, -80, 80) * .012; }, { passive: true });
let blow = 0, drawn = 0;
let dirty = true, intro = calm.matches ? 1 : 0, t0 = performance.now(), litNow = 0;
const MELT = [[0, 'البداية', 'الذوبان حول الفتيل'], [.2, 'نصف ساعة', 'يتسع بهدوء'], [.4, 'ساعة', 'يتسع بهدوء'], [.6, 'ساعة ونصف', 'تجاوز المنتصف'], [.8, 'ساعتان', 'كاد يصل إلى الحافة'], [.985, 'ساعتان ونصف', 'وصل الشمع إلى الحافة']];
let meltAt = -1;

function frame(now) {
  requestAnimationFrame(frame);
  const top = scrollY; target = top;
  if (top > journey.offsetHeight + 80) { header.classList.add('gone'); y = top; return; }
  header.classList.remove('gone');
  const before = y;
  y = calm.matches || Math.abs(target - y) > H * 3 ? target : mix(y, target, .16);
  if (Math.abs(target - y) < .3) y = target;
  if (intro < 1) intro = clamp((now - t0) / 2600);
  if (y !== before || intro < 1) dirty = true;
  if (calm.matches && !dirty) return;
  blow = clamp(blow, -16, 16); gust += (blow - gust) * .08; blow *= .95;
  if (!dirty && now - drawn < 30) return;              /* the wind alone needs only 30 frames a second */
  drawn = now;
  if (dirty) draw();
  vines(now); flicker(now);
  dirty = false;
}

const S = {};
function draw() {
  for (const k in scenes) {
    const s = scenes[k];
    s.enter = k === 'hero' ? 1 : clamp((y - (tops[k] - H)) / H);
    s.t = clamp((y - tops[k]) / (s.h - H));
    s.leave = clamp((y - (tops[k] + s.h - H)) / H);
    s.copy.style.setProperty('--o', (span(s.enter, .7, 1) * (1 - span(s.leave, .02, .3))).toFixed(3));
    s.copy.style.visibility = s.enter < .7 || s.leave > .3 ? 'hidden' : 'visible';
  }
  const { hero, trim, burn, snuff, center } = scenes;
  const toTrim = span(trim.enter, .15, .85), toBurn = span(burn.enter, .2, .7), toCenter = span(center.enter, .25, .8);

  /* light of the day */
  const night = (1 - toTrim) + toBurn - toCenter;
  header.style.setProperty('--tone', night > .5 ? '#faf4e8' : '#70251d');

  /* flame */
  const lit = Math.max((1 - span(trim.enter, .12, .4)) * span(intro, .0, .35), span(burn.t, .1, .2) * (1 - span(snuff.t, .33, .4)));
  S.lit = litNow = lit; S.night = night;
  el.body.style.filter = night > .02 && lit < .98 ? `brightness(${mix(1, .58, night * (1 - lit)).toFixed(3)})` : 'none';
  el.front.style.filter = el.body.style.filter;
  el.warm.setAttribute('opacity', (lit * .62 * night).toFixed(3));

  /* camera */
  const z = span(trim.enter, .15, 1);
  const base = narrow ? Math.min(W * .0022, H * .00100) : Math.min(H * .00112, W * .0008);
  const close = narrow ? Math.min(W * .0029, H * .00116) : Math.min(H * .00170, W * .00112);
  S.k = mix(base, close, z);
  S.x = narrow ? W * .5 : W * mix(.5, .29, z);
  S.base = H * (narrow ? mix(.835, .5, z) : mix(.86, .8, z));
  S.y = S.base - 241 * S.k;
  S.u = S.k * mix(1.18, 1.05, z);                      /* the branch keeps its size next to the jar */
  S.v = narrow ? W / 390 * .5 : Math.max(W / 1440, H / 860) * mix(1, 1.1, z);
  S.hx = narrow ? mix(66, 172, z) * W / 390 : mix(-20, 322, z) * W / 1440;

  /* the light of each moment */
  const day = span(trim.enter, .25, .85), go2 = span(burn.enter, .2, .75), go3 = span(center.enter, .2, .8);
  const NIGHT = '#2f3123', SAGE = '#e4e5d3', BLUSH = '#f2e1d6';
  let c0 = blendHex(NIGHT, SAGE, day); c0 = blendHex(c0, NIGHT, go2); c0 = blendHex(c0, BLUSH, go3);
  stage.style.backgroundColor = c0; el.dusk.style.opacity = clamp(night);
  cv.style.opacity = mix(.88, .72, clamp(night));
  stage.style.setProperty('--ax', S.x + 'px'); stage.style.setProperty('--fy', (S.y - 25 * S.k) + 'px');
  journey.style.setProperty('--ledge', (S.base + 46 * S.u) + 'px');

  /* wick */
  const T = trim.t, cut = T >= .46;
  let L = trim.enter <= 0 ? 15 : mix(15, 34, span(trim.enter, .35, .75));
  if (cut) L = 13.5;
  const tilt = span(snuff.t, .52, .72) * (1 - span(center.t, .38, .68)) * 38;
  const a = tilt * Math.PI / 180, tx = 235 + Math.sin(a) * L * 1.25, ty = 222 - Math.cos(a) * L;
  el.wick.setAttribute('d', `M235 223Q${235 + Math.sin(a) * L * .3} ${222 - L * .55} ${tx} ${ty}`);
  S.tx = tx; S.ty = ty;
  el.ember.setAttribute('cx', tx); el.ember.setAttribute('cy', ty);
  el.ember.setAttribute('opacity', span(snuff.t, .33, .36) * (1 - span(snuff.t, .6, .95)));

  /* 01 trim */
  const inn = span(T, .02, .34), out = span(T, .6, .92);
  const shut = span(T, .36, .46);
  el.trimmer.setAttribute('opacity', trim.enter < 1 ? 0 : span(T, .02, .12) * (1 - span(T, .8, .93)));
  const dx = mix(190, 0, inn) + out * 170, dy = mix(-150, 0, inn) - out * 150;
  el.trimmer.setAttribute('transform', `translate(${-12 + dx} ${-54 + dy}) rotate(${mix(-8, 0, inn)} 246 262)`);
  el.upper.setAttribute('transform', `rotate(${mix(-15, 0, shut)} 276.600 237.600)`);
  el.lower.setAttribute('transform', `rotate(${mix(7, 0, shut)} 276.600 237.600)`);
  el.bit.setAttribute('opacity', cut && trim.leave < .01 && T < .93 ? 1 - span(T, .8, .93) : 0);
  el.bit.setAttribute('transform', `translate(${dx - 5 * span(T, .46, .56)} ${dy + 3 * span(T, .46, .56)}) rotate(${-68 * span(T, .46, .56)} 235 204)`);
  el.measure.setAttribute('opacity', span(T, .72, .86) * (1 - span(burn.enter, .1, .35)));

  /* 02 burn */
  const mIn = span(burn.t, 0, .09), mOut = span(burn.t, .15, .26);
  el.match.setAttribute('opacity', burn.enter < 1 ? 0 : span(burn.t, 0, .04) * (1 - span(burn.t, .2, .26)));
  el.match.setAttribute('transform', `translate(${mix(120, 0, mIn) + mOut * 130 + 2} ${mix(-80, 0, mIn) - mOut * 90 + 4})`);
  const melt = clamp((burn.t - .2) / .72);
  const heroPool = .5 * (1 - toTrim);
  const liquid = burn.enter > 0 ? melt : heroPool;
  const cool = 1 - span(center.t, .7, 1);
  el.pool.setAttribute('rx', liquid * 87); el.pool.setAttribute('ry', liquid * 8.5); el.pool.setAttribute('opacity', cool);
  el.poolShine.setAttribute('rx', liquid * 84); el.poolShine.setAttribute('ry', liquid * 7.6); el.poolShine.setAttribute('opacity', cool * .8);
  let m = 0; MELT.forEach((r, i) => { if (melt >= r[0]) m = i; });
  if (m !== meltAt) { meltAt = m; el.meltTime.textContent = MELT[m][1]; el.meltNote.textContent = MELT[m][2]; }

  /* 03 snuff */
  const sIn = span(snuff.t, .04, .36), sOut = span(snuff.t, .5, .78);
  el.snuffer.setAttribute('opacity', snuff.enter < 1 ? 0 : span(snuff.t, .03, .12) * (1 - span(snuff.t, .68, .79)));
  el.snuffer.setAttribute('transform', `translate(${-28.5 + mix(150, 0, sIn) + sOut * 130} ${-46 + mix(-150, 0, sIn) - sOut * 150})`);
  const sm = span(snuff.t, .52, 1);
  el.smoke.setAttribute('opacity', (span(snuff.t, .52, .68) * (1 - span(center.enter, .05, .45))).toFixed(3));
  el.smoke.setAttribute('transform', `translate(${tx - 235} ${ty - 206 - sm * 14}) translate(235 206) scale(${mix(.7, 1.1, sm)} ${mix(.45, 1.15, sm)}) translate(-235 -206)`);

  /* 04 centre the wick */
  const c = center.t, cIn = span(c, .03, .34), push = span(c, .38, .68), cOut = span(c, .74, .98);
  el.dipper.setAttribute('opacity', center.enter < 1 ? 0 : span(c, .02, .12) * (1 - span(c, .86, .98)));
  el.dipper.setAttribute('transform', `translate(${mix(110, 2, cIn) - push * 9 + cOut * 110} ${mix(-90, 14, cIn) - push * 4 - cOut * 95})`);
}

function flicker(now) {
  const lit = S.lit;
  el.flame.setAttribute('opacity', lit > .01 ? 1 : 0);
  if (lit <= .01) { el.glow.style.opacity = 0; el.halo.setAttribute('opacity', 0); return; }
  const s = calm.matches ? 0 : now / 1000;
  air.v += -air.lean * .06; air.v *= .86; air.lean = clamp(air.lean + air.v, -26, 26);
  const n = Math.sin(s * 2.1) * .5 + Math.sin(s * 5.3 + 1) * .3 + Math.sin(s * 9.7) * .2;
  const h = (1 + n * .055 - Math.abs(air.lean) * .006) * mix(.25, 1, lit), w = (1 - n * .03) * mix(.4, 1, lit);
  el.flame.setAttribute('transform', `translate(${S.tx} ${S.ty + 7})`);
  el.flameIn.setAttribute('transform', `skewX(${(-air.lean * -1 - n * 1.6).toFixed(2)}) scale(${w.toFixed(3)} ${h.toFixed(3)}) translate(-16.100 -65.280)`);
  el.halo.setAttribute('cx', S.tx); el.halo.setAttribute('cy', S.ty - 24);
  el.halo.setAttribute('opacity', (lit * mix(.12, .95, S.night) * (1 + n * .05)).toFixed(3));
  el.glow.style.opacity = (lit * S.night * (1 + n * .06)).toFixed(3);
}

/* links land where the text is already in place, just after the tool begins to move */
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const id = a.getAttribute('href').slice(1), s = document.getElementById(id);
  if (!s) return;
  e.preventDefault();
  scrollTo({ top: id === 'top' ? 0 : s.getBoundingClientRect().top + scrollY + (s.classList.contains('scene') ? 4 : 0), behavior: calm.matches || Math.abs(s.getBoundingClientRect().top) > innerHeight * 3 ? 'auto' : 'smooth' });
  history.replaceState(null, '', '#' + id);
}));

addEventListener('resize', measure);
document.fonts && document.fonts.ready.then(measure);
measure(); requestAnimationFrame(frame);

/* ---------- burn timer ---------- */
const KEY = 'khameela-lit', EDGE = 150, MAX = 240; /* minutes */
let start = null;
try { start = +localStorage.getItem(KEY) || null; } catch (e) {}
if (start && Date.now() - start > 12 * 3600e3) start = null;
const save = () => { try { start ? localStorage.setItem(KEY, start) : localStorage.removeItem(KEY); } catch (e) {} };
const clock = ms => new Intl.DateTimeFormat('ar-SA-u-nu-arab', { hour: 'numeric', minute: '2-digit' }).format(ms);
const q = id => document.getElementById(id);
function dial() {
  const min = start ? (Date.now() - start) / 60000 : 0;
  q('dPool').setAttribute('r', start ? mix(12, 146, clamp(min / EDGE)) : 12);
  q('dRing').style.strokeDasharray = `${clamp(min / MAX)} 1`;
  q('dRing').style.opacity = start ? 1 : 0;
  q('dWick').setAttribute('fill', start ? '#d98a34' : '#342e25');
  q('tTimes').hidden = !start; q('tIntro').hidden = !!start;
  q('tBtn').textContent = start ? 'أطفأتها' : 'أشعلتها الآن';
  if (!start) return;
  q('tStart').textContent = clock(start); q('tEdge').textContent = clock(start + EDGE * 6e4); q('tMax').textContent = clock(start + MAX * 6e4);
  const msg = min < EDGE ? 'الشمع يذوب. دعيه حتى يصل إلى الحافة.' : min < MAX ? 'يمكنكِ إطفاؤها الآن.' : 'حان وقت الإطفاء.';
  if (q('tState').textContent !== msg) q('tState').textContent = msg;
}
q('tBtn').addEventListener('click', () => {
  if (start) { start = null; q('tState').textContent = 'أعيدي الفتيل إلى المنتصف دون لمس الشمع الساخن.'; }
  else start = Date.now();
  save(); dial();
});
dial(); setInterval(dial, 15000);
})();
