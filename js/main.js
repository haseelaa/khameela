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
['wick','ember','pool','poolShine','warm','halo','flame','flameIn','smoke','bit','trimmer','upper','lower','match','snuffer','dipper','measure','body','plinth','world','gate','glow','meltTime','front','moth'].forEach(i => el[i] = document.getElementById(i));
const rigs = $$('.rig');

const bg = Object.fromEntries(['parterre-night','parterre-day','temple-night','temple-lit','pergola-dawn'].map(i => [i, document.getElementById(i)]));
let phone = false, titleEnd = 200;
let W = 0, H = 0, narrow = false, tops = {}, y = scrollY, target = y;
function measure() {
  W = document.documentElement.clientWidth; H = stage.clientHeight; narrow = W <= 760 || W < H; phone = W <= 600;
  const h1 = $('.hero h1'); titleEnd = h1.getBoundingClientRect().bottom - $('.hero .pin').getBoundingClientRect().top;
  for (const k in scenes) { const s = scenes[k]; tops[k] = s.el.getBoundingClientRect().top + scrollY; s.h = s.el.offsetHeight; }
  dirty = true;
}

/* pointer = a breath of air: the flame leans away from it */
const air = { lean: 0, v: 0, px: 0 };
addEventListener('pointermove', e => { const d = clamp(e.clientX - air.px, -60, 60); air.px = e.clientX; if (!calm.matches) air.v += d * .035; }, { passive: true });

let dirty = true, intro = calm.matches ? 1 : 0, t0 = performance.now(), litNow = 0;
const MELT = [[0, 'البداية'], [.2, 'نصف ساعة'], [.4, 'ساعة'], [.6, 'ساعة ونصف'], [.8, 'ساعتان'], [.985, 'ساعتان ونصف']];
let meltAt = -1, odd = false;

function frame(now) {
  requestAnimationFrame(frame);
  const top = scrollY; target = top;
  if (top > journey.offsetHeight + 80) { header.classList.add('gone'); el.moth.style.visibility = 'hidden'; y = top; return; }
  header.classList.remove('gone'); el.moth.style.visibility = '';
  const before = y;
  y = calm.matches || Math.abs(target - y) > H * 3 ? target : mix(y, target, .16);
  if (Math.abs(target - y) < .3) y = target;
  if (intro < 1) intro = clamp((now - t0) / 2600);
  if (y !== before || intro < 1) dirty = true;
  if (!dirty && litNow < .01 && !(scenes.snuff.enter >= 1 && scenes.snuff.t < .7)) return;
  if (dirty) draw();
  flicker(now);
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
  el.moth.style.setProperty('--tone', night > .5 ? '#f2eadf' : '#70251d'); header.style.setProperty('--tone', night > .5 ? '#faf4e8' : '#70251d');

  /* flame */
  const lit = Math.max((1 - span(trim.enter, .12, .4)) * span(intro, .0, .35), span(burn.t, .1, .2) * (1 - span(snuff.t, .33, .4)));
  S.lit = litNow = lit; S.night = night;
  el.body.style.filter = night > .02 && lit < .98 ? `brightness(${mix(1, .58, night * (1 - lit)).toFixed(3)})` : 'none';
  el.front.style.filter = el.body.style.filter;
  el.warm.setAttribute('opacity', (lit * .5).toFixed(3));

  /* camera */
  const z = span(trim.enter, .15, 1);
  const base = narrow ? Math.min(W * .0021, H * .00100) : Math.min(H * .00108, W * .0009);
  const close = narrow ? Math.min(W * .0030, H * .00138) : Math.min(H * .00172, W * .00118);
  S.k = mix(base, close, z);
  S.x = narrow ? W * .5 : W * .3;
  S.y = mix(H * (narrow ? .535 : .545), H * (narrow ? .29 : .375), z);
  rigs.forEach(r => r.setAttribute('transform', `translate(${S.x} ${S.y}) scale(${S.k}) translate(-235 -205)`));

  /* the walk: each step of care has its own place in the garden */
  const hor = H * (narrow ? mix(.7, .505, z) : mix(.8, .7, z));
  const s0 = narrow ? mix(Math.max(W * .00125, H * .00054), Math.max(W * .00125, H * .00064), z) : Math.max(W * .00066, H * .00093);
  const place = (n, o, zoom) => {
    const e = bg[n]; e.style.opacity = o.toFixed(3); e.style.visibility = o < .004 ? 'hidden' : 'visible';
    const q = s0 * zoom, half = phone ? 500 : 1200;
    e.style.transform = `translate3d(${S.x - half * q}px,${hor - 820 * q}px,0) scale(${q})`;
  };
  const open = span(hero.t, .12, .95), walk = span(trim.enter, .0, .9);
  const day = span(trim.enter, .3, .95), go2 = span(burn.enter, .15, .8), go3 = span(center.enter, .15, .85);
  const z1 = mix(.9, .93, walk) + trim.t * .05 + go2 * .4;
  place('parterre-night', day > .995 ? 0 : 1, z1);
  place('parterre-day', day * (1 - go2), z1);
  const z2 = mix(.9, .9, go2) + burn.t * .03 + snuff.t * .04 + go3 * .4;
  place('temple-night', go2 * (1 - go3), z2);
  place('temple-lit', go2 * (1 - go3) * span(burn.t, .1, .3) * (1 - span(snuff.t, .33, .42)), z2);
  const z3 = mix(.9, .92, go3) + center.t * .06;
  place('pergola-dawn', go3, z3);
  /* the gate hangs in the arch of the first garden, so it moves with it and stays open behind us */
  const gz = s0 * z1;
  el.gate.style.transform = `translate(${S.x}px,${hor}px) scale(${gz})`;
  el.gate.style.opacity = 1 - go2;
  el.gate.style.filter = `brightness(${mix(.8, 1, day).toFixed(3)})`;
  el.gate.style.visibility = go2 > .995 ? 'hidden' : 'visible';
  stage.style.setProperty('--open', (open * 64).toFixed(2));
  stage.style.setProperty('--ax', S.x + 'px'); stage.style.setProperty('--hy', hor + 'px'); stage.style.setProperty('--fy', (S.y - 25 * S.k) + 'px');
  stage.style.setProperty('--bg', go3 > .5 ? '#f0d3c6' : day > .5 && go2 < .5 ? '#dfe4d0' : go2 >= .5 ? '#181b13' : '#1d2017');
  header.style.setProperty('--sky', center.enter >= 1 ? '#f2d8cb' : go3 > .02 ? 'transparent' : day > .98 && go2 < .02 ? '#e2e5d2' : 'transparent');
  stage.style.setProperty('--ledge', (S.y + (480 - 205) * S.k) + 'px');
  journey.style.setProperty('--ledge', (S.y + (480 - 205) * S.k) + 'px');

  /* the stone under the candle takes the light of the hour */
  const tone = (d, n, l) => blend(go3 > 0 ? blendHex(d, '#f6dccb', go3 * .35) : d, blendHex(n, l, lit), clamp(night));
  el.plinth.style.setProperty('--s', tone('#efe6d2', '#37382a', narrow ? '#4c412a' : '#7d6840')); el.plinth.style.setProperty('--sh', tone('#fbf6ea', '#4a4a38', '#c79d5c'));
  el.plinth.style.setProperty('--sd', tone('#d6c9ad', '#292a1e', '#54452a')); el.plinth.style.setProperty('--sl', tone('#33241b', '#100e09', '#1c100d'));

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
  if (m !== meltAt) { meltAt = m; el.meltTime.textContent = MELT[m][1]; }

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

/* "as the butterfly is drawn to the light": the mark leaves the header when the flame is lit */
const moth = { x: 0, y: 0, s: 1, r: 0 };
function fly(now) {
  const m = $('.mark').getBoundingClientRect(), t = scenes.burn.t, sn = scenes.snuff.t;
  const go = scenes.burn.enter < 1 ? 0 : span(t, .2, .5) * (1 - span(sn, .3, .62));
  const away = 1 - Math.abs(go * 2 - 1), beat = calm.matches ? 0 : now / 1000;
  const near = [S.x + (narrow ? 64 : 78) * S.k, S.y - (narrow ? 62 : 84) * S.k], size = mix(m.width, (narrow ? 50 : 54) * S.k, go);
  const x = mix(m.left + m.width / 2, near[0] + Math.sin(beat * .9) * 9 * S.k, go) , yy = mix(m.top + m.height / 2, near[1] + Math.sin(beat * 1.7) * 6 * S.k, go) - away * H * .09;
  const wing = go > .01 && !calm.matches ? 1 - Math.abs(Math.sin(beat * (3 + away * 9))) * (.18 + away * .5) : 1;
  const k = size / 58, rot = mix(0, -16, go) + away * 14 * Math.sin(beat * 2.2);
  el.moth.style.opacity = span(scenes.trim.enter, .55, .95);
  el.moth.style.color = go > .02 ? blend('#f2eadf', '#70251d', S.lit * span(go, .78, 1)) : '';
  el.moth.style.transform = `translate(${x}px,${yy}px) rotate(${rot}deg) scale(${k * wing},${k}) translate(-29px,-26px)`;
}

function flicker(now) {
  fly(now);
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
  if ((odd = !odd)) return;
  const r = (narrow ? 640 : 1050) * (1 + n * .02 - Math.abs(air.lean) * .005) * mix(.3, 1, lit);
  stage.style.setProperty('--r', r.toFixed(0) + 'px');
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
  q('dPool').setAttribute('r', start ? mix(10, 89, clamp(min / EDGE)) : 10);
  q('dRing').style.strokeDasharray = `${clamp(min / MAX)} 1`;
  q('dHand').setAttribute('transform', `rotate(${clamp(min / MAX) * 360} 220 220)`);
  q('dHand').style.opacity = start ? 1 : 0;
  q('dRing').style.opacity = start ? 1 : 0;
  q('dWick').setAttribute('fill', start ? '#d98a34' : '#292720');
  q('tTimes').hidden = !start; q('tIntro').hidden = !!start;
  q('tBtn').textContent = start ? 'أطفأتها' : 'أشعلتها الآن';
  if (!start) return;
  q('tStart').textContent = clock(start); q('tEdge').textContent = clock(start + EDGE * 6e4); q('tMax').textContent = clock(start + MAX * 6e4);
  const msg = min < EDGE ? 'الشمع يذوب.' : min < MAX ? 'يمكنكِ إطفاؤها الآن.' : 'حان وقت الإطفاء.';
  if (q('tState').textContent !== msg) q('tState').textContent = msg;
}
q('tBtn').addEventListener('click', () => {
  if (start) { start = null; q('tState').textContent = 'أعيدي الفتيل إلى المنتصف دون لمس الشمع الساخن.'; }
  else start = Date.now();
  save(); dial();
});
dial(); setInterval(dial, 15000);
})();
