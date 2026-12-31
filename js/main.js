(() => {
'use strict';
const $ = s => document.querySelector(s);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const span = (t, a, b) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); };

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
function paint(c, map, weight, t, A, ox, oy, alpha) {
  c.globalAlpha = alpha;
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
  c.globalAlpha = 1;
}
/* a soft edge that travels along the branch while it grows */
function grow(c, g, x0, y0, x1, y1, w, h) {
  if (g >= 1) return;
  const q = g * 1.25, l = c.createLinearGradient(x0, y0, x1, y1);
  l.addColorStop(clamp(q - .25), '#000'); l.addColorStop(clamp(q), 'transparent');
  c.globalCompositeOperation = 'destination-in'; c.fillStyle = l; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over';
}

const main = $('main'), hero = $('#hero'), layer = $('#vines'), art = $('#heroArt'), hc = $('#heroVines');
const steps = [...document.querySelectorAll('.step')];
let W = 0, HH = 0, dpr = 1, side = [], L = {};
const fit = (cv, w, h) => { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); };

function layout() {
  const w = document.documentElement.clientWidth, H = innerHeight, bar = $('.top').offsetHeight;
  if (w === W && Math.abs(H - L.H) < 120) return;       /* phones: the address bar comes and goes */
  W = w; dpr = Math.min(2, devicePixelRatio || 1);
  const phone = W <= 760;
  /* desktop follows the 1440 × 924 frame; a phone keeps its cradle and centres it */
  const sx = phone ? clamp(W / 390, .9, 1.7) * .66 : W / 1440;
  const sy = phone ? sx : clamp((H - bar) / 870, .74 * sx, sx);
  /* the wood stays inside the first screen */
  const lift = phone ? 40 : clamp(H - bar - 62 * sx - 783 * sy, -90 * sx, 0);
  HH = Math.round(phone ? 924 * sx + 46 : lift + 783 * sy + 62 * sx + 72);
  L = { H, sx, sy, phone, ox: phone ? W / 2 - 720 * sx : 0, oy: lift, rx: phone ? 58 * W / 390 : 0, r: phone ? sx * .62 : sx, ry: phone ? sx * .62 : sy };
  hero.style.setProperty('--hero', HH + 'px');
  fit(hc, W, HH);
  const k = (phone ? 1 : .94) * (phone ? sx * 1.12 : Math.min(sx, sy * 1.08)); L.k = k;
  art.style.width = 380 * k + 'px'; art.style.height = 380 * k + 'px';
  L.cx = L.ox + 720 * sx; L.cy = L.oy + 783 * sy;

  layer.textContent = ''; side = [];
  const add = (left, top, scale, show) => {
    const cv = document.createElement('canvas'), pad = 30, cw = Math.round(show + pad), ch = Math.round(AH * scale + pad * 2);
    cv.style.cssText = `width:${cw}px;height:${ch}px;top:${Math.round(top - pad)}px;${left ? 'left' : 'right'}:0`;
    layer.append(cv); fit(cv, cw, ch);
    const hide = AW * scale - show;                     /* how much of the branch stays outside the page */
    side.push({ cv, cw, ch, left, scale, pad, hide, top, born: 0, seen: false });
  };
  const mt = main.getBoundingClientRect().top;
  steps.forEach((s, i) => {
    const r = s.getBoundingClientRect(), top = r.top - mt, artLeft = !s.classList.contains('flip');
    if (phone) { add(i % 2 === 0, top + 6, .2 * W / 390, 84 * W / 390); add(i % 2 === 1, top + 70, .16 * W / 390, 34 * W / 390); }
    else { add(artLeft, top - 20 * sx, .4 * sx, 205 * sx); add(!artLeft, top + r.height * .28, .37 * sx, 150 * sx); }
  });
  if (io) side.forEach(v => io.observe(v.cv));
}

const RAD = 135.43 * Math.PI / 180, CO = Math.cos(RAD), SI = Math.sin(RAD);
const heroLeft = (x, y) => { const a = x - AW / 2, b = -(y - AH / 2); return [L.ox + (259.1 + a * CO - b * SI) * L.sx, L.oy + (376.3 + a * SI + b * CO) * L.sy]; };
const heroRight = (x, y) => [W + L.rx + (1489 - 1440 - x * .4842) * L.r, (y * .4842 - 129) * L.ry];
const wLeft = X => clamp(X / (W * .55), 0, 1.15), wRight = (X, Y) => clamp(Y / (HH * .45), 0, 1.1);

let heroOn = true;
const t0 = performance.now();
function drawHero(now, t) {
  const c = hc.getContext('2d'), g = calm.matches ? 1 : (now - t0) / 2600, A = L.phone ? 6 : 11;
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, HH);
  paint(c, heroLeft, wLeft, t, A, 0, 0, 1);
  c.globalCompositeOperation = 'destination-in'; c.globalAlpha = .86; c.fillRect(0, 0, W, HH); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  grow(c, g, 0, 0, W * (L.phone ? 1 : .78), 0, W, HH);
  paint(c, heroRight, wRight, t, A * .9, 0, 0, clamp(g * 1.4));
  /* the wood rests on the branch, so it rides with it */
  const s = 130 * L.k, p = wind(L.cx, L.cy, t, wLeft(L.cx), A), a = wind(L.cx - s, L.cy, t, wLeft(L.cx - s), A), b = wind(L.cx + s, L.cy, t, wLeft(L.cx + s), A);
  const tilt = Math.atan2(b[1] - a[1], 2 * s) * .45;
  art.style.transform = `translate(${L.cx + p[0]}px,${L.cy + p[1]}px) rotate(${tilt}rad) translate(${-175 * L.k}px,${-368 * L.k}px)`;
  art.style.opacity = clamp(g * 2);
}
function drawSide(v, now, t) {
  if (!v.born) v.born = now;
  const c = v.cv.getContext('2d'), g = calm.matches ? 1 : (now - v.born) / 2400;
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, v.cw, v.ch);
  const map = v.left ? (x, y) => [(AW - x) * v.scale - v.hide, y * v.scale + v.pad] : (x, y) => [v.cw - (AW - x) * v.scale + v.hide, y * v.scale + v.pad];
  const w = v.left ? X => clamp(X / (v.cw * .8), 0, 1.1) : X => clamp((v.cw - X) / (v.cw * .8), 0, 1.1);
  paint(c, map, w, t, L.phone ? 5 : 10, v.left ? 0 : W, v.top, 1);
  grow(c, g, 0, 0, 0, v.ch, v.cw, v.ch);
}

/* ---------- the three gestures: each plays when its section arrives ---------- */
const part = (id, n) => document.querySelector(`#${id} [data-${n}]`);
const put = (e, v) => e.setAttribute('transform', v), show = (e, v) => e.setAttribute('opacity', v);
const wickAt = (e, len, deg) => { const a = deg * Math.PI / 180, s = Math.sin(a); e.setAttribute('d', `M235 223Q${235 + s * len * .3} ${222 - len * .55} ${235 + s * len * 1.25} ${222 - Math.cos(a) * len}`); };
const P = {
  trim: ['wick', 'bit', 'tool', 'upper', 'lower'], snuff: ['tool', 'flame', 'smoke'], center: ['wick', 'tool']
};
for (const k in P) P[k] = Object.fromEntries(P[k].map(n => [n, part(k, n)]));
const play = {
  trim(T, now) {
    const p = P.trim, inn = span(T, .05, .4), shut = span(T, .46, .56), rest = span(T, .68, .95), cut = T >= .55;
    const dx = mix(150, 0, inn) + rest * 14, dy = mix(-120, 0, inn) - rest * 16;
    show(p.tool, span(T, .03, .16)); put(p.tool, `translate(${-12 + dx} ${-54 + dy})`);
    const jaw = mix(1, 0, shut) + rest * .8;
    put(p.upper, `rotate(${-15 * jaw} 276.600 237.600)`); put(p.lower, `rotate(${7 * jaw} 276.600 237.600)`);
    wickAt(p.wick, cut ? 13.5 : 34, 0);
    const f = span(T, .55, .72);
    show(p.bit, cut ? 1 - span(T, .72, .84) : 0); put(p.bit, `translate(${-26 * f} ${16 * f}) rotate(${-80 * f} 235 204)`);
  },
  snuff(T, now) {
    const p = P.snuff, inn = span(T, .1, .44), out = span(T, .58, .86), off = span(T, .42, .47);
    show(p.tool, span(T, .08, .2)); put(p.tool, `translate(${-28.5 + mix(120, 0, inn) + out * 34} ${-46 + mix(-120, 0, inn) - out * 44})`);
    p.lit = 1 - off;
    const s = span(T, .6, .95), b = calm.matches ? 0 : Math.sin(now / 900);
    show(p.smoke, s * (.72 + b * .22)); put(p.smoke, `translate(${b * 3} ${-6 * s - b * 4}) translate(235 206) scale(1 ${mix(.4, 1, s)}) translate(-235 -206)`);
  },
  center(T) {
    const p = P.center, inn = span(T, .08, .42), push = span(T, .46, .78), out = span(T, .84, 1);
    wickAt(p.wick, 15, 40 * (1 - push));
    show(p.tool, span(T, .05, .18)); put(p.tool, `translate(${mix(100, 2, inn) - push * 9 + out * 12} ${mix(-80, 14, inn) - push * 4 - out * 12})`);
  }
};
const LONG = { trim: 4200, snuff: 5200, center: 4200 }, clockOf = {};
const flames = [...document.querySelectorAll('[data-flame]')];
function flicker(now) {
  const s = calm.matches ? 0 : now / 1000, n = Math.sin(s * 2.1) * .5 + Math.sin(s * 5.3 + 1) * .3 + Math.sin(s * 9.7) * .2;
  flames.forEach(f => {
    const lit = f.closest('#snuff') ? (P.snuff.lit ?? 1) : 1;
    show(f, lit > .02 ? 1 : 0);
    put(f.firstElementChild, `skewX(${(-gust * .5 - n * 1.8).toFixed(2)}) scale(${((1 - n * .03) * lit).toFixed(3)} ${((1 + n * .06) * lit).toFixed(3)}) translate(-16.100 -65.280)`);
  });
}

const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => {
  if (e.target === hero) heroOn = e.isIntersecting;
  const v = side.find(v => v.cv === e.target); if (v) v.seen = e.isIntersecting;
}), { rootMargin: '60px' }) : null;
if (io) io.observe(hero);
const arrive = new IntersectionObserver(es => es.forEach(e => {
  const id = e.target.id;
  if (e.intersectionRatio > .45) { if (!clockOf[id]) clockOf[id] = performance.now(); }
  else if (!e.isIntersecting) clockOf[id] = 0;          /* seen again from the start next time */
}), { threshold: [0, .46] });
steps.forEach(s => arrive.observe(s));

let px = null, sy0 = scrollY, push = 0;
addEventListener('pointermove', e => { if (px !== null) push += clamp(e.clientX - px, -40, 40) * .035; px = e.clientX; }, { passive: true });
addEventListener('scroll', () => { push += clamp(scrollY - sy0, -80, 80) * .012; sy0 = scrollY; }, { passive: true });
addEventListener('resize', layout);

let last = 0, still = false;
function frame(now) {
  requestAnimationFrame(frame);
  if (now - last < 15 || (calm.matches && still && !steps.some(s => clockOf[s.id]))) return;
  last = now;
  if (calm.matches) { gust = 0; push = 0; } else { push = clamp(push, -16, 16); gust += (push - gust) * .08; push *= .95; }
  const t = calm.matches ? 0 : now / 1000;
  if (heroOn) drawHero(now, t);
  side.forEach(v => v.seen && drawSide(v, now, t));
  for (const k in play) play[k](calm.matches ? 1 : clockOf[k] ? clamp((now - clockOf[k]) / LONG[k]) : 0, now);
  flicker(now); still = !!(W && side.every(v => v.born));
}
layout(); requestAnimationFrame(frame);
document.fonts && document.fonts.ready.then(() => { W = 0; layout(); });
})();
