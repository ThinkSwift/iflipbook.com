// Micro movie engine: plays iFlipbook drawings as lines, 8 pages a second, on a 512 x 512 page whose paper goes on to the
// edges of the screen. Drawings and poses are the app's own (puppets.js); every page is traced again, so the lines wiggle.
const INK = '#14141a', WHITE = '#fffefa', FPS = 8;
const DIRS = { E: 0, NE: 1, N: 2, NW: 3, W: 4, SW: 5, S: 6, SE: 7 };
const clamp = v => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * t;
const io = t => t * t * (3 - 2 * t), out = t => 1 - (1 - t) ** 3, inn = t => t * t * t;
const back = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
const hash = (a, b, c, d) => { let h = (Math.imul(a + 11, 374761393) + Math.imul(b + 7, 668265263) + Math.imul(c + 3, 1440662683) + Math.imul(d + 1, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h = Math.imul(h ^ (h >>> 15), 668265263); return ((h ^ (h >>> 16)) >>> 0) / 4294967295 * 2 - 1; };
const wob = (page, seed, axis, t) => { const i = Math.floor(t), f = t - i, s = f * f * (3 - 2 * f); return hash(page, seed, axis, i) * (1 - s) + hash(page, seed, axis, i + 1) * s; };
const pairs = a => { const r = []; for (let i = 0; i < a.length; i += 2) r.push([a[i], a[i + 1]]); return r; };

// Which outlines are paper-white inside, as if cut out and laid on the coloured paper.
const CUT = { sun: [1], snowman: [0, 3], heart: [0, 1, 2], sunflower: [5, 7, 4], hedgehog: [1, 0], balloon: [0], cow: [0, 1, 2, 3, 9, 10, 11, 12], ufo: [0, 1], rocket: [0, 1, 2, 3], astronaut: [0, 3], mug: [2, 3, 4], snail: [0, 1], envelope: [4], owl: [0, 1, 2], ghost: [0], cake: [2, 0, 3, 12, 13, 14], pencil: [4, 3, 2] };
const BOX = {};
for (const id in PUPPETS) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const p of PUPPETS[id].looks[0]) for (const [x, y] of pairs(p.p)) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } BOX[id] = [a, b, c, d]; }

// A pose: 'rest', ['NE', 0..1] (how far it turns that way), or [poseA, poseB, t] for the pages between two poses.
const tag = L => { const n = {}; return L.map(p => { n[p.n] = (n[p.n] || 0) + 1; return p.n + '.' + n[p.n] + p.k + p.p.length; }); };
function between(A, B, t) {
  if (t <= 0) return A; if (t >= 1) return B;
  const ka = tag(A), kb = tag(B), m = new Map(kb.map((k, i) => [k, B[i]])), had = new Set(), r = [];
  A.forEach((a, i) => { const b = m.get(ka[i]); if (b) { had.add(ka[i]); r.push({ ...a, p: a.p.map((v, j) => lerp(v, b.p[j], t)), r: a.r && a.r.map((v, j) => lerp(v, b.r[j], t)) }); } else if (t < .5) r.push(a); });
  if (t >= .5) B.forEach((b, i) => had.has(kb[i]) || r.push(b));
  return r.sort((x, y) => x.n - y.n);
}
function pose(id, l) {
  const K = PUPPETS[id].looks;
  if (!l || l === 'rest') return K[0];
  if (typeof l[1] === 'number') { const b = 1 + 2 * DIRS[l[0]], k = l[1]; return k <= .5 ? between(K[0], K[b], k * 2) : between(K[b], K[b + 1], k * 2 - 1); }
  return between(pose(id, l[0]), pose(id, l[1]), l[2]);
}

function curve(pts, smooth, closed) {
  const P = new Path2D(); if (closed && pts.length > 2) pts = [...pts, pts[0]];
  P.moveTo(pts[0][0], pts[0][1]);
  if (!smooth || pts.length < 3) { for (let i = 1; i < pts.length; i++) P.lineTo(pts[i][0], pts[i][1]); return P; }
  const n = pts.length;
  for (let i = 0; i < n - 1; i++) {
    const a = pts[i - 1] || (closed ? pts[n - 2] : pts[i]), b = pts[i], c = pts[i + 1], d = pts[i + 2] || (closed ? pts[1] : c);
    P.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
  }
  return P;
}
// The same curve as points close together, so a line can be drawn part of the way.
function dense(pts, n = 8) {
  const r = [];
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[i - 1] || pts[i], b = pts[i], c = pts[i + 1], d = pts[i + 2] || c;
    for (let j = 0; j < n; j++) { const t = j / n, u = t * t, v = u * t; r.push([0, 1].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * v))); } }
  r.push(pts[pts.length - 1]); return r;
}

// The balloon's typeface (a language without Nunito's letters names its own: LETTERS of the page) and how words are cut into lines:
// at spaces, and in Japanese, Chinese and Thai between words, never before a closing mark. A word wider than the line is cut anywhere.
const LETTERS = { family: 'Nunito', weight: 800, ...window.W?.balloon };
// The balloon's typeface comes in small files, one for a few letters: ask for the ones these words need.
const lettersReady = words => Promise.all([document.fonts.load(`${LETTERS.weight} 30px ${LETTERS.family}`, words), document.fonts.load('800 30px Nunito', words)]).catch(() => {});
const say = (key, english) => window.W?.[key] ?? english;
const cuts = new Map();
function pieces(text) {
  if (cuts.has(text)) return cuts.get(text);
  const r = []; for (const w of text.trim().split(/[^\S\u00a0]+/)) {   // a no-break space holds its two words together
    const own = /[\u0e00-\u0e7f]/.test(w) ? 'th' : /[\u3040-\u30ff]/.test(w) ? 'ja' : /[\u3400-\u9fff]/.test(w) ? 'zh' : '', parts = [];
    if (own && window.Intl?.Segmenter) for (const { segment: s } of new Intl.Segmenter(own, { granularity: 'word' }).segment(w)) { const last = parts.length - 1; if (last >= 0 && (/^[\p{Pe}\p{Pf}\p{Po}\p{M}ー〜～…ぁぃぅぇぉっゃゅょァィゥェォッャュョ]/u.test(s) || /[\p{Ps}\p{Pi}]$/u.test(parts[last]))) parts[last] += s; else parts.push(s); }
    else parts.push(...(own ? [...w] : [w]));
    parts.forEach((s, i) => r.push([s, i === 0 && r.length > 0])); }
  if (cuts.size > 200) cuts.clear(); cuts.set(text, r); return r;
}
function setLines(text, max, width) {
  const lines = []; let cur = '';
  for (let [s, gap] of pieces(String(text))) { const t = cur + (gap && cur ? ' ' : '') + s; if (width(t) <= max) { cur = t; continue; }
    if (cur) lines.push(cur); cur = '';
    for (const g of window.Intl?.Segmenter ? [...new Intl.Segmenter().segment(s)].map(q => q.segment) : s) { if (cur && width(cur + g) > max) { lines.push(cur); cur = ''; } cur += g; } }
  lines.push(cur); return lines;
}

class Page {
  constructor(ctx, boil, view) { this.c = ctx; this.b = boil; Object.assign(this, view); this.seed = 0; ctx.lineCap = ctx.lineJoin = 'round'; }
  shake(pts, seed, amp) { return pts.map(([x, y], k) => [x + amp * wob(this.b, seed, 0, k * .37), y + amp * wob(this.b, seed, 1, k * .37)]); }
  line(pts, { w = 8, c = INK, s = 1, z = 0, fill, o = 1, amp = 1.3, seed } = {}) {
    const x = this.c, P = curve(this.shake(pts, seed ?? ++this.seed, amp), s, z);
    x.globalAlpha = o; if (fill) { x.fillStyle = fill; x.fill(P); } if (c && w) { x.strokeStyle = c; x.lineWidth = w; x.stroke(P); } x.globalAlpha = 1;
  }
  // Colour laid with the app's Brush: rows of strokes that overlap a little, so it looks coloured in.
  colour(top, bottom, c, { w = 44, o = .85, seed = 1, gone = () => false, from = this.L - 60, to = this.R + 60 } = {}) {
    for (let r = 0, n = Math.ceil((bottom - top(0)) / (w * .74)) + 1; r < n; r++) {
      let x = from + 60 * hash(seed, r, 1, 0), i = 0;
      while (x < to) { const len = 200 + 150 * (hash(seed, r, i, 2) + 1), a = x, e = Math.min(to + 40, x + len);
        if (!gone(a, e, r, i)) this.line([[a, 0], [(a + e) / 2, 0], [e, 0]].map(([q], j) => [q, top(q) + w * .5 + r * w * .74 + 5 * hash(seed, r, i, 5 + j)]), { w, c, o, amp: .8, seed: seed * 97 + r * 13 + i });
        x = e - w * .4; i++; }
    }
  }
  ground(top, c, opt) { this.colour(top, this.B + 20, c, opt); const p = []; for (let x = this.L - 40; x <= this.R + 60; x += 56) p.push([x, top(x)]); this.line(p, { amp: .8, seed: 900 }); }
  puff(x, y, r, fill = WHITE, seed = 1) { if (r < 2) return; const p = []; for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2; p.push([x + Math.cos(a) * r * (1 + .07 * hash(seed, i, 0, 0)), y + Math.sin(a) * r * (1 + .07 * hash(seed, i, 1, 0))]); } this.line(p, { z: 1, fill, w: 7, seed: 500 + seed }); }
  rays(x, y, r0, r1, n, { a0 = 0, w = 7, c = INK, span = Math.PI * 2 } = {}) { for (let i = 0; i < n; i++) { const a = a0 + span * i / (span > 6 ? n : n - 1 || 1); this.line([[x + Math.cos(a) * r0, y + Math.sin(a) * r0], [x + Math.cos(a) * r1, y + Math.sin(a) * r1]], { s: 0, w, c }); } }
  // One of the app's drawings. (x, y) is where its foot (or its middle, mid: 1) stands; only / hide pick parts by number.
  puppet(id, look, { x = 256, y = 430, s = 1, sx = 1, sy = 1, r = 0, mid, at, only, hide, bare, o = 1, amp = 1.3 } = {}) {
    const B = BOX[id], ax = at ? at[0] : (B[0] + B[2]) / 2, ay = at ? at[1] : mid ? (B[1] + B[3]) / 2 : B[3], co = Math.cos(r), si = Math.sin(r), c = this.c;
    const f = ([px, py]) => { const X = (px - ax) * s * sx, Y = (py - ay) * s * sy; return [x + X * co - Y * si, y + X * si + Y * co]; };
    const sd = 20 * (id.length * 31 + id.charCodeAt(0) + id.charCodeAt(1)), area = Math.sqrt(Math.abs(sx * sy)) * s, pen = Math.sqrt(s);
    let L = pose(id, look).filter(p => !(only && !only.includes(p.n)) && !(hide && hide.includes(p.n)));
    L = L.map(p => ({ ...p, q: this.shake(pairs(p.p).map(f), sd + p.n, amp) }));
    if (!bare) for (const p of L) if (p.k === 'l' && CUT[id]?.includes(p.n)) { c.globalAlpha = o; c.fillStyle = WHITE; c.fill(curve(p.q, p.s, p.z)); }
    for (const p of L) { c.globalAlpha = (p.o || 1) * o;
      if (p.k === 'e') { c.fillStyle = p.c; c.beginPath(); c.ellipse(p.q[0][0], p.q[0][1], p.r[0] * s, Math.max(1, p.r[1] * s * Math.min(1, sy * 1.6)), r, 0, 7); c.fill(); }
      else if (p.k === 'f') { c.fillStyle = p.c; c.fill(curve(p.q, 1, 1)); }
      else { c.strokeStyle = p.c; c.lineWidth = p.w === 8 ? 8 * pen : p.w * area; c.stroke(curve(p.q, p.s, p.z)); } }
    c.globalAlpha = 1; return f;
  }
  // The app's speech balloon: rounded, a tail toward the one who speaks, the words set in it. It never grows past the top of a
  // 512 page: long words are set smaller. pop makes it grow out of nothing; up: y is its lower edge and it grows upwards.
  bubble(text, x, y, { to = [256, 300], k = 1, pop = 1, max = 230, top = 4, up } = {}) {
    if (!text || pop <= 0) return;
    const c = this.c, K = k * pop, face = z => `${LETTERS.weight} ${z}px ${LETTERS.family}, Nunito, ui-rounded, sans-serif`, tall = (up ? 1 : 2) * (y - top);
    c.direction = /[\u0590-\u08ff]/.test(text) ? 'rtl' : 'ltr';
    let z = 30 * k, lines; for (; ; z *= .94) { c.font = face(z); lines = setLines(text, max * k, t => c.measureText(t).width); if (z < 12 || lines.length === 1 || (lines.length * z * 1.16 + 22 * k <= tall)) break; }
    const size = z * pop; c.font = face(size);
    const lh = size * 1.16, wd = Math.max(66 * K, ...lines.map(l => c.measureText(l).width)) + 40 * K, ht = Math.max(50 * K, lines.length * lh + 22 * K);
    if (up) y -= ht / 2; this.shell(x, y, wd, ht, to, K);
    c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; lines.forEach((l, i) => c.fillText(l, x, y + (i - (lines.length - 1) / 2) * lh + size * .04));
  }
  // The balloon without words, wd x ht around (x, y); K is how big its corners, line and tail are; aside: the tail leaves it at the left or right.
  shell(x, y, wd, ht, to, K, aside) {
    const c = this.c, R = Math.min(26 * K, ht / 2), X = x - wd / 2, Y = y - ht / 2, p = [];
    const corner = (cx, cy, a) => { for (let i = 0; i <= 3; i++) { const q = a + i / 3 * Math.PI / 2; p.push([cx + Math.cos(q) * R, cy + Math.sin(q) * R]); } };
    const side2 = (a, b, c2, d) => { const n = Math.max(1, Math.round(Math.hypot(c2 - a, d - b) / (26 * K))); for (let i = 1; i < n; i++) p.push([lerp(a, c2, i / n), lerp(b, d, i / n)]); };
    corner(X + wd - R, Y + ht - R, 0); side2(X + wd - R, Y + ht, X + R, Y + ht); corner(X + R, Y + ht - R, Math.PI / 2); side2(X, Y + ht - R, X, Y + R);
    corner(X + R, Y + R, Math.PI); side2(X + R, Y, X + wd - R, Y); corner(X + wd - R, Y + R, -Math.PI / 2); side2(X + wd, Y + R, X + wd, Y + ht - R);
    const body = curve(this.shake(p, 701, 1.4), 1, 1), dx = to[0] - x, dy = to[1] - y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
    const side = !aside && Math.abs(uy) * wd >= Math.abs(ux) * ht, bx = side ? Math.min(Math.max(x + ux * wd * .3, X + R + 10 * K), X + wd - R - 10 * K) : ux > 0 ? X + wd - 3 : X + 3, by = side ? (uy > 0 ? Y + ht - 3 : Y + 3) : Math.min(Math.max(y + uy * ht * .25, Y + R), Y + ht - R);
    const v = side ? [11 * K, 0] : [0, 11 * K], tail = curve(this.shake([[bx - v[0], by - v[1]], [bx + ux * 32 * K, by + uy * 32 * K], [bx + v[0], by + v[1]]], 702, 1), 0, 1);
    c.strokeStyle = INK; c.lineWidth = 11 * K; c.stroke(body); c.stroke(tail); c.fillStyle = WHITE; c.fill(body); c.fill(tail);
  }
}

// The app's sounds, made from the same formulas (StudioSounds.swift): no recordings.
const Sound = {
  on: false, ctx: null, made: {},
  start() { this.ctx ||= new (window.AudioContext || window.webkitAudioContext)(); this.ctx.resume(); this.on = true; },
  play(name, vol = 1, rate = 1) {
    if (!this.on || !this.ctx) return; const b = this.made[name] ||= this.make(name), s = this.ctx.createBufferSource(), g = this.ctx.createGain();
    s.buffer = b; s.playbackRate.value = rate; g.gain.value = .5 * vol; s.connect(g).connect(this.ctx.destination); s.start();
  },
  make(name) {
    const R = 44100, TAU = Math.PI * 2, sweep = (a, b, t, d) => a * (b / a) ** Math.min(1, t / d), dec = (t, k) => Math.exp(-t * k), att = (t, d = .004) => Math.min(1, t / d), nz = () => Math.random() * 2 - 1;
    const osc = () => { let ph = 0; return hz => { ph += hz / R; ph -= Math.floor(ph); return ph; }; }, a = osc(), b = osc(), c = osc(), sin = (f, hz) => Math.sin(TAU * f(hz));
    const lp = () => { let y = 0; return (x, cut) => y += (1 - Math.exp(-TAU * cut / R)) * (x - y); }, l1 = lp(), l2 = lp();
    const notes = [...Array(7)].map((_, k) => [k * .07, 2000 + 1100 * (nz() + 1)]);
    const S = {
      pop: [.12, t => att(t, .002) * dec(t, 45) * (sin(a, sweep(900, 260, t, .06)) + .15 * nz() * dec(t, 200))],
      boing: [.75, t => att(t) * dec(t, 4.5) * sin(a, sweep(140, 330, t, .12) * (1 + .35 * Math.sin(TAU * 15 * t) * dec(t, 4)))],
      whoosh: [.55, t => { const e = Math.sin(Math.PI * Math.min(1, t / .55)), h = l1(nz(), sweep(500, 3500, t, .3) * (t < .3 ? 1 : 1 - (t - .3))); return e * e * (h - l2(h, 200)) * 2.5; }],
      ding: [1.4, t => att(t, .002) * (sin(a, 1320) * dec(t, 3) + .5 * sin(b, 1320 * 2.76) * dec(t, 6) + .25 * sin(c, 1320 * 5.4) * dec(t, 10))],
      zap: [.32, t => att(t) * dec(t, 6) * l1(a(sweep(1500, 110, t, .3)) < .5 ? 1 : -1, 4000)],
      slideUp: [.6, t => att(t, .02) * (t > .5 ? Math.max(0, 1 - (t - .5) / .1) : 1) * sin(a, sweep(320, 1300, t, .55) * (1 + .012 * Math.sin(TAU * 6 * t)))],
      slideDown: [.6, t => att(t, .02) * (t > .5 ? Math.max(0, 1 - (t - .5) / .1) : 1) * sin(a, sweep(1300, 320, t, .55) * (1 + .012 * Math.sin(TAU * 6 * t)))],
      sparkle: [.75, t => .6 * notes.reduce((x, [s, hz]) => t >= s ? x + dec(t - s, 22) * Math.sin(TAU * hz * (t - s)) : x, 0)],
      splat: [.35, t => att(t, .002) * (l1(nz(), sweep(2500, 300, t, .2)) * dec(t, 10) * 2 + .6 * sin(a, sweep(120, 50, t, .15)) * dec(t, 18))],
      squeak: [.22, t => { const f = t < .08 ? sweep(1500, 2300, t, .08) : sweep(2300, 1700, t - .08, .14); return Math.sin(Math.PI * Math.min(1, t / .22)) * (sin(a, f) + .3 * sin(b, f * 2)); }],
      thud: [.3, t => att(t, .002) * (sin(a, sweep(95, 55, t, .2)) * dec(t, 14) + .5 * l1(nz(), 400) * dec(t, 25))],
      bubbles: [.42, t => { const k = Math.min(2, Math.floor(t / .13)), q = t - k * .13; return q < .1 ? Math.sin(Math.PI * q / .1) * sin(a, sweep([320, 420, 360][k], [960, 1260, 1080][k], q, .1)) : 0; }],
      tick: [.36, t => att(t, .001) * ((t < .03 ? sin(a, 1800) * dec(t, 160) : 0) + (t >= .25 && t < .3 ? sin(b, 1100) * dec(t - .25, 160) : 0))],
      horn: [.7, t => att(t, .04) * (t > .55 ? Math.max(0, 1 - (t - .55) / .15) : 1) * l1(a(233) * 2 + b(293.7) * 2 + c(349.2) * 2 - 3, 1800) * .6],
    }[name];
    const n = Math.floor(S[0] * R), d = new Float32Array(n); let m = 0; for (let i = 0; i < n; i++) { d[i] = S[1](i / R); m = Math.max(m, Math.abs(d[i])); }
    for (let i = 0; i < n; i++) d[i] *= .8 / (m || 1); const buf = this.ctx.createBuffer(1, n, R); buf.copyToChannel(d, 0); return buf;
  },
};
