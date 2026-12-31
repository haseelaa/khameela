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
   VINE is the branch of the Khameela identity. Each stem is a chain of short links: the wood near the root
   hardly turns, every link adds a little more, and a gust reaches the tips a moment later. */
const AW = 906.24, AH = 1585.42;
const stems = {};
for (const k in STEMS) {
  const n = STEMS[k], len = [0];
  for (let i = 1; i < n.length; i++) len.push(len[i - 1] + Math.hypot(n[i][0] - n[i - 1][0], n[i][1] - n[i - 1][1]));
  stems[k] = { n, len, m: n.length };
}
function bind(st, x, y) {                              /* nearest place on the stem */
  let best = 1e9, r = null;
  for (let i = 0; i < st.m - 1; i++) {
    const [ax, ay] = st.n[i], [bx, by] = st.n[i + 1], dx = bx - ax, dy = by - ay;
    const f = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)), qx = ax + dx * f, qy = ay + dy * f, d = (x - qx) ** 2 + (y - qy) ** 2;
    if (d < best) { best = d; r = [i, f, x - qx, y - qy]; }
  }
  return r;
}
/* the light parts turn on their own stalk: [paths, stem, stalk x, y, softness, phase] */
const PARTS = [[[4, 5], 'A', 540, 790, .5, 0], [[6, 7, 8], 'A', 446, 300, .55, 2.1], [[9], 'A', 418, 890, .7, 4], [[18, 19], 'B', 466, 490, .55, 1.2],
  [[20, 21, 26], 'B', 404, 662, 1.3, .6], [[22, 24, 25], 'B', 152, 792, 1.2, 3.3], [[13], 'B', 66, 684, .6, 5]];
const partOf = {}; PARTS.forEach(p => { p.hold = bind(stems[p[1]], p[2], p[3]); p[0].forEach(i => partOf[i] = p); });
const vine = VINE.map(([fill, d], i) => {
  const part = partOf[i], st = part ? part[1] : (i < 13 ? 'A' : 'B'), cmd = []; let lx = 0, ly = 0;
  const at = (x, y) => part ? [x - part[2], y - part[3]] : bind(stems[st], x, y);
  for (const s of d.match(/[MCLHZ][^MCLHZ]*/g)) {
    const k = s[0], n = (s.match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
    if (k === 'Z') { cmd.push(['Z']); continue; }
    if (k === 'H') { n.forEach(x => cmd.push(['L', at(x, ly)])); lx = n[n.length - 1]; continue; }
    const w = k === 'C' ? 6 : 2;
    for (let j = 0; j + w <= n.length; j += w) {
      const c = [k === 'M' && j ? 'L' : k]; for (let q = 0; q < w; q += 2) c.push(at(n[j + q], n[j + q + 1])); cmd.push(c);
    }
    lx = n[n.length - 2]; ly = n[n.length - 1];
  }
  return { fill, cmd, part, st };
});
const petals = FLOWER.map(([c, d]) => [c, new Path2D(d)]);
/* where the flowers sit on the sheet: [stem, x, y, size, turn, order] */
const GARDEN = {
  hang: [['A', 700, 704, 1.05, .2, 1], ['A', 655, 742, .66, 1.1, 2], ['A', 424, 952, .95, .7, 3], ['A', 556, 1216, 1.12, 0, 4], ['A', 520, 1286, .68, .5, 5], ['B', 246, 768, .9, .4, 3], ['B', 462, 430, .8, .9, 2]],
  carry: [['A', 418, 962, .92, .3, 2], ['A', 452, 1030, .56, 1, 3], ['A', 552, 1214, .74, .6, 3], ['A', 196, 1498, .82, .1, 5], ['A', 168, 1446, .5, .8, 6], ['B', 262, 762, .86, .5, 2], ['B', 322, 728, .54, 0, 3], ['A', 690, 712, .8, .2, 1]]
};
GARDEN.near = [['A', 490, 1320, .6, .4, 2], ['A', 322, 1508, .72, .1, 3], ['A', 290, 1536, .46, .9, 4]];   /* a phone sees only the hollow */
for (const k in GARDEN) GARDEN[k].forEach(f => f.hold = bind(stems[f[0]], f[1], f[2]));

/* the air: quiet, then a gust that leans everything one way and lets it swing back */
let gust = 0;
const calmAir = t => { const g = clamp((Math.sin(t * .31) + Math.sin(t * .47 + 1.3) + Math.sin(t * .19 + 4)) / 2.2 + .25); return .42 + .58 * g * g * (3 - 2 * g); };
const breeze = t => calmAir(t) * (.5 + .5 * Math.sin(t * 1.55) + .16 * Math.sin(t * 2.7 + 1)) - .12;

/* bend one stem from the link that holds it; soft = how far each side turns in all */
function bend(st, hold, before, after, t) {
  const m = st.m, X = new Float32Array(m), Y = new Float32Array(m), R = new Float32Array(m), L0 = st.len[hold];
  X[hold] = st.n[hold][0]; Y[hold] = st.n[hold][1];
  const walk = (dir, total, soft) => {
    let r = 0;
    for (let i = hold + dir; i >= 0 && i < m; i += dir) {
      const j = i - dir, step = Math.abs(st.len[i] - st.len[j]), u = Math.abs(st.len[i] - L0) / total;
      const c = Math.cos(r), s = Math.sin(r), dx = st.n[i][0] - st.n[j][0], dy = st.n[i][1] - st.n[j][1];
      X[i] = X[j] + dx * c - dy * s; Y[i] = Y[j] + dx * s + dy * c;
      r += step / total * 2 * u * soft * (breeze(t - u * 1.1) + gust * .06);
      R[i] = r;
    }
  };
  walk(1, st.len[m - 1] - L0 || 1, after); walk(-1, L0 || 1, before);
  return { X, Y, R };
}
const on = (b, h) => { const [i, f, ox, oy] = h, r = b.R[i] + (b.R[i + 1] - b.R[i]) * f, c = Math.cos(r), s = Math.sin(r); return [b.X[i] + (b.X[i + 1] - b.X[i]) * f + ox * c - oy * s, b.Y[i] + (b.Y[i + 1] - b.Y[i]) * f + ox * s + oy * c, r]; };

function paint(c, map, B, t) {
  for (const p of PARTS) {                             /* leaves and tendrils: lighter, quicker */
    const [x, y, r] = on(B[p[1]], p.hold), a = calmAir(t - .5), q = r + p[4] * (.20 * breeze(t - .45) + a * (.10 * Math.sin(t * 2.9 + p[5]) + .045 * Math.sin(t * 5.3 + p[5] * 2)) + gust * .012);
    p.now = [x, y, Math.cos(q), Math.sin(q)];
  }
  for (const { fill, cmd, part, st } of vine) {
    const b = B[st], n = part && part.now;
    const pt = h => { if (n) return map(n[0] + h[0] * n[2] - h[1] * n[3], n[1] + h[0] * n[3] + h[1] * n[2]); const p = on(b, h); return map(p[0], p[1]); };
    c.beginPath();
    for (const k of cmd) {
      if (k[0] === 'C') { const u = pt(k[1]), v = pt(k[2]), w = pt(k[3]); c.bezierCurveTo(u[0], u[1], v[0], v[1], w[0], w[1]); }
      else if (k[0] === 'Z') c.closePath(); else { const u = pt(k[1]); k[0] === 'M' ? c.moveTo(u[0], u[1]) : c.lineTo(u[0], u[1]); }
    }
    c.fillStyle = fill; c.fill();
  }
}
const pop = x => x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2;
function bloom(c, list, map, B, size, t, age) {
  for (const f of list) {
    const o = pop((age - .9 - f[5] * .28) / .9); if (o <= 0) continue;
    const [x, y, r] = on(B[f[0]], f.hold), p = map(x, y), a = calmAir(t - .4);
    c.save(); c.translate(p[0], p[1]); c.rotate(f[4] + r * 1.5 + .10 * a * Math.sin(t * 2.1 + f[1])); const k = size * f[3] * o; c.scale(k, k * (1 - .04 * a * (1 + Math.sin(t * 1.9 + f[2]))));
    for (const [fill, d] of petals) { c.fillStyle = fill; c.fill(d); }
    c.restore();
  }
}

const cv = document.getElementById('vines'), ctx = cv.getContext('2d');
const RAD = 135.43 * Math.PI / 180, CO = Math.cos(RAD), SI = Math.sin(RAD);
let dpr = 1;
/* the first branch carries the candle: whatever the camera does, its hollow stays under the jar */
const carry = (x, y) => { const a = x - AW / 2, b = -(y - AH / 2); return [S.x + S.ox + (259.1 + a * CO - b * SI - 720) * S.u, S.base + S.oy + (376.3 + a * SI + b * CO - 777) * S.u]; };
/* the second hangs from the top corner */
const hang = (x, y) => [W + S.hx + (49 - x * .4842) * S.v, (y * .4842 - 129) * S.v];
const CRADLE = bind(stems.A, 406, 1401)[0], FORK = bind(stems.A, 795, 330)[0];

function vines(now) {
  const t = calm.matches ? 9 : now / 1000, c = ctx, age = calm.matches ? 99 : (now - t0) / 1000, born = age / 2.8;
  /* the jar is heavy: it only dips when the gust comes */
  const w = breeze(t - .3) + gust * .05; S.ox = w * 2.4 * S.k; S.oy = w * 3.4 * S.k; S.tilt = w * .7;
  const B1 = { A: bend(stems.A, FORK, .06, .30, t), B: bend(stems.B, 0, 0, .30, t - .4) };
  const B2 = { A: bend(stems.A, CRADLE, .20, .50, t), B: bend(stems.B, 0, 0, .19, t - .7) };
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
  paint(c, hang, B1, t); paint(c, carry, B2, t);
  c.globalCompositeOperation = 'destination-in'; c.globalAlpha = mix(.88, .74, clamp(S.night)); c.fillRect(0, 0, W, H); c.globalAlpha = 1;
  if (born < 1) {                                      /* they grow in from the edges */
    const q = born * 1.25, l = c.createRadialGradient(S.x, H * .7, 0, S.x, H * .7, Math.hypot(W, H) * .75);
    l.addColorStop(clamp(1 - q), 'transparent'); l.addColorStop(clamp(1.25 - q), '#000'); c.fillStyle = l; c.fillRect(0, 0, W, H);
  }
  c.globalCompositeOperation = 'source-over';
  bloom(c, GARDEN.hang, hang, B1, .62 * S.v, t, age); bloom(c, narrow ? GARDEN.near : GARDEN.carry, carry, B2, .74 * S.u, t, age);
  if (S.night > .02) {                                 /* night on the far flowers, candle light on the near ones */
    c.globalCompositeOperation = 'source-atop';
    const x = S.x, y = S.y - 20 * S.k, o = S.lit * S.night, d = c.createRadialGradient(x, y, 160 * S.k, x, y, 900 * S.k);
    d.addColorStop(0, 'rgba(32,34,22,0)'); d.addColorStop(1, `rgba(32,34,22,${.3 * S.night})`); c.fillStyle = d; c.fillRect(0, 0, W, H);
    if (o > .02) { const g = c.createRadialGradient(x, y, 0, x, y, 620 * S.k); g.addColorStop(0, `rgba(255,205,130,${.38 * o})`); g.addColorStop(.45, `rgba(214,160,92,${.22 * o})`); g.addColorStop(1, 'rgba(214,160,92,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    c.globalCompositeOperation = 'source-over';
  }
  rigs.forEach(r => r.setAttribute('transform', `translate(${(S.x + S.ox).toFixed(2)} ${(S.base + S.oy).toFixed(2)}) rotate(${S.tilt.toFixed(3)}) scale(${S.k}) translate(-235 -446)`));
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
  S.hx = narrow ? mix(98, 190, z) * W / 390 : mix(-20, 322, z) * W / 1440;

  /* the light of each moment */
  const day = span(trim.enter, .25, .85), go2 = span(burn.enter, .2, .75), go3 = span(center.enter, .2, .8);
  const NIGHT = '#2f3123', SAGE = '#e4e5d3', BLUSH = '#f2e1d6';
  let c0 = blendHex(NIGHT, SAGE, day); c0 = blendHex(c0, NIGHT, go2); c0 = blendHex(c0, BLUSH, go3);
  stage.style.backgroundColor = c0; el.dusk.style.opacity = clamp(night);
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
