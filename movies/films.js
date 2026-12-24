// The films. draw(S, p): page p of the film on the page S; S.L, S.R, S.T, S.B are the edges of the paper.
// cues: [page, sound, loudness, speed]. foot: how far down the page its ground is, for the tall sheet (video.js); top: how high the one who speaks is.
const FILMS = {
  summer: {
    paper: '#c7e8ff', len: 82, still: 26, foot: 424, cues: [[6, 'slideUp', .35], [22, 'ding', .5], [26, 'sparkle', .6], [31, 'slideDown', .4], [43, 'bubbles', .7], [54, 'boing', .7], [68, 'sparkle', .6]],
    draw(S, p) {
      const k = (a, b) => clamp((p - a) / (b - a)), G = x => 424 + 12 * Math.sin(x / 190 + .5), X = 344;
      const up = out(k(6, 15)), sun = p < 36 ? 'rest' : p < 66 ? ['SE', .5 * k(36, 39)] : [['SE', .5], ['SE', 1], k(66, 69)];
      const f = S.puppet('sun', sun, { mid: 1, x: 118 + 3 * Math.sin(p / 5), y: lerp(620, 138, up) + 3 * Math.cos(p / 4), s: .66, r: .05 * Math.sin(p / 3) });
      if (p > 18 && p < 38) { const dy = -190 * (1 - inn(k(18, 22))) - 240 * inn(k(34, 38)), e = (x, y) => { const q = f([x, y]); return [q[0], q[1] + dy]; };
        for (const c of [224, 300]) S.line([e(c - 33, 262), e(c + 33, 260), e(c + 27, 298), e(c, 306), e(c - 27, 298)], { z: 1, fill: INK, w: 5, seed: 71 + c }); S.line([e(190, 266), e(262, 268), e(336, 264)], { w: 7, seed: 70 }); }
      S.ground(G, p > 27 ? '#a3d166' : '#fafaf7', { seed: 3 });
      S.colour(x => G(x) + 4, S.B + 20, '#fafaf7', { seed: 5, o: .97, w: 50, gone: (a, e, r, i) => p > 27 + 20 * clamp((Math.abs((a + e) / 2 - 100) + r * 60) / 900) + 3 * hash(r, i, 1, 1) });
      const m = io(k(31, 47)), g = G(X), y = v => v * .86;
      if (m > 0) S.line([...Array(13)].map((_, i) => { const a = i / 13 * Math.PI * 2; return [X + Math.cos(a) * 156 * m * (1 + .08 * hash(4, i, 0, 0)), g + 16 + Math.sin(a) * 19 * m]; }), { z: 1, fill: '#8fcaf5', w: 7, seed: 77 });
      const look = p < 12 ? 'rest' : p < 24 ? ['NW', .5 * k(12, 16)] : ['NW', lerp(.5, 1, k(24, 27))], hop = p > 23 && p < 30 ? 10 * Math.abs(Math.sin((p - 23) * 1.5)) : 0;
      if (m < 1) S.puppet('snowman', look, { x: X, y: g + 10 - hop, s: .86, sy: lerp(1, .05, m), sx: lerp(1, 1.36, m), hide: [1, 2, 6, 7, 8, 9, ...(m > .8 ? [10, 11, 12] : [])] });
      const gr = back(k(54, 63)), neck = gr * 96, sc = lerp(.86, .46, gr);
      if (gr > 0) S.puppet('sunflower', ['S', .3 * io(k(64, 70))], { x: X - 4, y: g + 16, s: .9, sy: gr, sx: lerp(.5, 1, gr), r: -.13 * io(k(63, 69)) + .02 * Math.sin(p / 3) * k(69, 74) });
      S.puppet('snowman', look, { at: [266, 238], only: [1, 2, 6, 7], x: X + (gr > 0 ? -2 - 13 * io(k(63, 69)) : 0), y: gr > 0 ? g - 6 - neck : lerp(g + 10 - hop - y(230), g - 8, m), s: sc, r: lerp(0, -.1, m) * (1 - gr) });
      S.puppet('snowman', m > 0 ? ['NW', 1] : look, { at: [266, 238], only: [8, 9], x: X + lerp(0, 104, io(k(36, 44))), y: lerp(g + 10 - hop, g + 22, m) - lerp(y(230), y(-50), m), s: .86, bare: 0 });
      if (p > 24 && p < 33) { const h = k(24, 33); S.puppet('heart', p % 2 ? ['N', .5] : ['S', .5], { mid: 1, x: 232 + 8 * Math.sin(p), y: lerp(150, 60, h), s: .3 * back(k(24, 27)) }); }
    },
  },
  hug: {
    paper: '#ffec9e', len: 54, still: 24, foot: 420, cues: [[4, 'tick', .5], [9, 'tick', .5], [17, 'squeak', .5], [20, 'sparkle', .5], [28, 'boing', .5], [31, 'pop', 1.3], [37, 'thud', .5], [45, 'squeak', .3, .6]],
    draw(S, p) {
      const k = (a, b) => clamp((p - a) / (b - a)), G = x => 420 + 9 * Math.sin(x / 160 + 2);
      S.ground(G, '#f5a35e', { seed: 11 });
      const bx = 356 - 26 * io(k(21, 26)), by = 214 + 9 * Math.sin(p / 2.4) + 46 * io(k(21, 26));
      if (p < 31) S.puppet('balloon', [['W', .5], ['SW', .5], k(20, 24)], { mid: 1, x: bx, y: by, s: .92, r: .05 * Math.sin(p / 2) - .1 * k(21, 25) });
      const walk = k(0, 15), hopping = p < 15 ? 9 * Math.abs(Math.sin(p * 1.25)) : 0, j = k(28, 31), land = k(31, 36), jump = p < 28 ? 0 : p < 31 ? 104 * out(j) : 104 * (1 - inn(land));
      const x = lerp(Math.min(-190, S.L - 190), 150, walk) + 84 * out(j) , sq = p === 27 || p === 26 ? .82 : p === 36 || p === 37 ? .84 : 1;
      const look = p < 16 ? 'rest' : p < 31 ? ['NE', lerp(0, 1, k(16, 21))] : p < 37 ? ['SE', 1] : p < 44 ? [['SE', 1], 'rest', k(37, 39)] : ['S', k(44, 47)];
      const f = S.puppet('hedgehog', look, { x, y: G(x) + 4 - hopping - jump, s: .72, sy: sq, sx: 1 + (1 - sq) * .8, r: p < 15 ? .04 * Math.sin(p * 1.25) : p >= 28 && p < 34 ? -.22 * (1 - land) : 0 });
      if (p > 18 && p < 29) S.puppet('heart', p % 2 ? ['N', .5] : ['S', .5], { mid: 1, x: 208, y: 236 - 5 * (p - 18), s: .32 * back(k(18, 21)) });
      if (p >= 31 && p < 34) { S.rays(bx - 6, by - 40, 62 + 24 * (p - 31), 122 + 34 * (p - 31), 12, { a0: .2, w: 9, c: p === 31 ? INK : '#e85c5c' }); }
      if (p >= 31) for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28 + .4 + .5 * hash(i, 1, 1, 1), t = p - 31, vx = Math.cos(a) * (13 + 9 * hash(i, 2, 2, 2)), px = bx + vx * Math.min(t, 7) * 1.5, py = Math.min(G(px) + 6 + 5 * (i % 3), by - 40 + Math.sin(a) * 90 * out(clamp(t / 3)) + 2.2 * t * t);
        S.line([[px - 17 - i % 3 * 5, py - 8], [px + 6, py - 15 - i % 2 * 5], [px + 19, py + 6], [px - 4, py + 13]].map(([q, w]) => { const r = i + (py < G(px) ? t * .7 : 0), cx = q - px, cy = w - py; return [px + cx * Math.cos(r) - cy * Math.sin(r), py + cx * Math.sin(r) + cy * Math.cos(r)]; }), { z: 1, fill: '#e85c5c', w: 5, seed: 60 + i }); }
      if (p >= 31) { const t = k(31, 40), n = f([452, 292]), sx = lerp(bx, n[0] + 4, t), sy = lerp(by + 60, n[1] - 2, inn(t)); S.line([[sx - 10, sy - 6], [sx, sy], [sx + 10, sy + 20], [sx - 4, sy + 40], [sx + 9, sy + 58], [sx + 1, sy + 74]].map(([a, b], i) => [a + (1 - t) * 8 * Math.sin(p + i), Math.min(b, G(a) + 12)]), { w: 6, seed: 66 }); }
    },
  },
  returns: {
    paper: '#6b73a8', len: 92, still: 24, foot: 414, cues: [[7, 'whoosh', .6], [17, 'zap', .5], [19, 'slideUp', .5], [31, 'whoosh', .8], [40, 'horn', .35, .52], [45, 'horn', .5, .52], [50, 'horn', .9, .5], [57, 'whoosh', .8, 1.2], [62, 'zap', .5], [64, 'slideDown', .5, 1.2], [69, 'thud', 1], [71, 'whoosh', 1, 1.4], [84, 'horn', .3, .55]],
    draw(S, p) {
      const k = (a, b) => clamp((p - a) / (b - a)), G = x => 414 + 16 * Math.sin(x / 210 + 3.4), C = 262;
      for (let i = 0; i < 60; i++) { const x = lerp(S.L, S.R, (hash(9, i, 0, 0) + 1) / 2), y = lerp(S.T, 340, (hash(9, i, 1, 0) + 1) / 2), r = 2 + 1.6 * (hash(9, i, 2, 0) + 1) + (hash(p >> 1, i, 3, 0) > .8 ? 1.6 : 0), W = S.words; if (W && x > W[0] - 16 && x < W[2] + 16 && y > W[1] - 16 && y < W[3] + 16) continue; S.c.fillStyle = '#ffe98a'; S.c.beginPath(); S.c.arc(x, y, r, 0, 7); S.c.fill(); }
      const way = -S.L > S.R - 512 + 40 ? -1 : 1, off = way > 0 ? S.R + 220 : S.L - 220, inA = out(k(7, 14)), goA = inn(k(31, 37)), inB = out(k(57, 61)), goB = inn(k(71, 75)), first = p < 40;
      const ux = first ? lerp(lerp(off, C, inA), off, goA) : lerp(lerp(off, C, inB), off, goB), uy = (first ? lerp(-60, 108, inA) - 150 * goA : lerp(20, 108, inB) - 190 * goB) + 4 * Math.sin(p / 1.6);
      const tilt = first ? -.35 * (1 - inA) * (inA > 0 ? 1 : 0) + .4 * k(31, 34) : -.4 * (1 - inB) + .5 * k(71, 73) + (p > 56 && p < 71 ? .06 * Math.sin(p * 2.1) : 0);
      const beam = first ? Math.min(k(16, 18), 1 - k(29, 31)) : Math.min(k(61, 63), 1 - k(69, 70)), g = G(C);
      if (beam > 0) S.line([[C - 34, uy + 66], [C + 34, uy + 66], [C + 34 + 66 * beam, lerp(uy + 66, g + 18, beam)], [C - 34 - 66 * beam, lerp(uy + 66, g + 18, beam)]], { s: 0, z: 1, fill: '#fceb6b', c: 0, o: .82, seed: 41 });
      S.ground(G, '#4a7d40', { seed: 21 });
      if (beam > .9) S.line([...Array(12)].map((_, i) => [C + Math.cos(i / 12 * 6.283) * 104, g + 18 + Math.sin(i / 12 * 6.283) * 12]), { z: 1, fill: '#d5df6a', c: 0, o: .8, seed: 42 });
      const rise = io(k(19, 29)), fall = inn(k(63, 69)), here = p < 29 || p >= 62, y = p < 30 ? lerp(g + 14, uy + 72, rise) : lerp(uy + 72, g + 14, fall), s = p < 30 ? lerp(.74, .22, rise) : lerp(.22, .74, clamp(fall * 1.4)), air = (p > 18 && p < 30) || (p > 61 && p < 69);
      const chew = p % 6 < 3 ? .92 : 1, look = p < 14 ? ['SE', chew] : p < 30 ? [['SE', 1], ['N', .5], k(14, 17)] : p < 69 ? ['N', .5] : p < 82 ? 'rest' : ['SE', chew * k(82, 85)];
      if (here) S.puppet('cow', look, { x: C, y, s, r: air ? .3 * Math.sin(p * 1.2) : 0, sy: p === 69 || p === 70 ? .8 : 1, sx: p === 69 || p === 70 ? 1.16 : 1 });
      if ((p >= 7 && p < 38) || (p >= 57 && p < 76)) S.puppet('ufo', p < 40 ? (p > 14 && p < 30 ? ['S', .5] : ['W', .5]) : p < 71 ? ['SE', .5] : ['E', .5], { mid: 1, at: [253, 226], x: ux, y: uy, s: .7, r: tilt * way, hide: [11, 12, 13] });
      const far = way > 0 ? Math.min(S.R - 70, 520) : 8;
      [[40, 45, .7], [45, 50, .95], [50, 57, 1.5]].forEach(([a, b, z], i) => { if (p >= a && p < b) S.bubble([say('moo', 'Moo.'), say('moo', 'Moo.'), say('MOO', 'MOO!')][i], far - way * 40 * z, 96 + 26 * i, { k: z, pop: back(k(a, a + 2)), to: [far + way * 200, 10] }); });
    },
  },
  step: {
    paper: '#ffd9e6', len: 80, still: 32, foot: 418, cues: [[4, 'tick', .7], [11, 'tick', .7], [18, 'tick', .7], [25, 'whoosh', 1, .7], [26, 'thud', 1], [29, 'whoosh', .7, .8], [58, 'ding', .35, 1.5], [63, 'ding', .35, 1.5], [70, 'squeak', .3, .55]],
    draw(S, p) {
      const k = (a, b) => clamp((p - a) / (b - a)), G = x => 418 + 7 * Math.sin(x / 150 + 1), rx = 372, g = G(rx);
      const lift = p < 25 ? 0 : 900 * inn(k(25, 38)) + 8 * (p - 25), tr = p > 20 && p < 32 ? 3.5 * hash(p, 1, 2, 3) : 0;
      S.ground(G, '#db8fa8', { seed: 31 });
      if (p >= 24 && p < 52) for (let i = 0; i < 9; i++) { const t = p - 24 - (i % 3), a = clamp(t / 5); if (t > 0) S.puff(rx + (i - 4) * 34 * out(a) + 6 * hash(i, 2, 2, 2), g + 4 - 18 * (i % 2) - 2.2 * t, (26 + 9 * (i % 3)) * out(a) * (1 - k(38, 51)), WHITE, i); }
      if (g - lift > S.T - 460) S.puppet('rocket', lift ? ['N', .5] : 'rest', { at: [250, 409], x: rx + tr, y: g + 6 - lift, s: .94, hide: lift ? [] : [3, 7, 11, 12, 13], r: -.02 });
      ['3', '2', '1'].forEach((t, i) => { const a = 4 + 7 * i; if (p >= a && p < a + 6) S.bubble(t, rx - 128, 122, { k: 1.25, pop: back(k(a, a + 2)), to: [rx, 190] }); });
      const w = k(6, 25), walking = p > 5 && p < 25, x = lerp(Math.min(-190, S.L - 190), 122, w), y = G(x) + 4 - (walking ? 7 * Math.abs(Math.sin(p * 1.2)) : 0);
      const look = p < 25 ? ['E', .5] : p < 40 ? [['E', .5], ['NE', .5], k(25, 28)] : p < 50 ? [['NE', .5], ['N', .5], k(40, 42)] : p < 54 ? [['N', .5], 'rest', k(50, 52)] : p < 68 ? ['S', .5] : 'rest';
      const f = S.puppet('astronaut', look, { x, y, s: .8, r: walking ? .05 * Math.sin(p * 1.2) : 0 });
      const bonk = [58, 63].reduce((v, a) => Math.max(v, p < a - 2 || p > a + 1 ? 0 : 1 - Math.abs(p - a) / 2.2), 0), up = io(k(53, 56)) * (1 - io(k(66, 69)));
      const m = f([lerp(352, 330 - 26 * bonk, up), lerp(352, 236, up)]);
      S.puppet('mug', up > .5 ? ['W', .5 + .5 * bonk] : 'rest', { mid: 1, x: m[0], y: m[1], s: .27, r: -.35 * bonk * up });
      if (p === 58 || p === 59 || p === 63 || p === 64) { const q = f([318, 176]); S.rays(q[0], q[1], 12, 34, 4, { a0: -1.5, span: 1.7, w: 5 }); }
      if (p >= 71) S.bubble('. . .', x + 96, 96, { k: .95, pop: back(k(71, 73)), to: [x + 10, 170] });
    },
  },
  yours: {
    paper: '#fffefa', len: 74, still: 40, cues: [[3, 'tick', .4], [12, 'tick', .4], [30, 'pop', .8], [36, 'boing', .6], [50, 'whoosh', .7]],
    draw(S, p) {
      const k = (a, b) => clamp((p - a) / (b - a)), H = pairs(PUPPETS.heart.looks[0].find(q => q.n === 0).p), C = [256, 268], s = 1.3, B = [257, 305], T = ([x, y]) => [C[0] + (x - B[0]) * s, C[1] + (y - B[1]) * s];
      const D = dense(H.map(T)), n = Math.max(2, Math.round(D.length * k(2, 22))), A = dense(pairs(PUPPETS.heart.looks[0].find(q => q.n === 5).p).map(T)), a = Math.round(A.length * k(23, 30));
      if (p < 32) { if (a > 1) S.line(A.slice(0, a), { c: '#e85c5c', w: 58, o: .85, seed: 81 }); if (p > 1) S.line(D.slice(0, n), { w: 9.8, seed: 80 }); }
      const tip = p < 23 ? D[n - 1] : p < 31 ? A[Math.max(0, a - 1)] : [lerp(A[A.length - 1][0], S.R + 200, inn(k(31, 40))), A[A.length - 1][1] - 60 * k(31, 40)];
      if (p >= 32) { const fly = inn(k(48, 66)), flap = p % 4 < 2; S.puppet('heart', flap ? ['N', .5] : ['S', .5], { at: B, x: C[0] + 14 * Math.sin(p / 3) * k(38, 44) - fly * (C[0] - S.L + 300), y: C[1] - 26 * io(k(34, 44)) - (flap ? 9 : 0) - fly * 420, s: s * (1 - .25 * fly), sx: p < 35 ? .9 + .1 * k(32, 35) : 1, r: -.25 * k(48, 54), hide: p < 34 ? [1, 2, 3, 4] : [] }); }
      if (p < 41) S.puppet('pencil', 'rest', { at: [80, 388], x: tip[0], y: tip[1], s: .74, r: .06 * Math.sin(p * 1.3), hide: [12] });
    },
  },
};

// Films that say your words: short loops that work as a GIF. words is what the balloon says until someone writes their own.
const NOTES = {
  snail: { page: 'snail-mail', name: say('nSnail', 'Snail Mail'), words: say('wSnail', 'Sorry I’m late!'), paper: '#ffec9e', len: 40, still: 24, foot: 432, top: 128, cues: [[17, 'pop', .6]],
    draw(S, p, words) { const k = (a, b) => clamp((p - a) / (b - a)), G = x => 432 + 5 * Math.sin(x / 90), x = lerp(-60, 236, out(k(0, 16))) , st = p < 16 ? 1 + .07 * Math.sin(p * 1.6) : 1;
      S.ground(G, '#f5a35e', { seed: 51 }); const f = S.puppet('snail', p < 16 ? 'rest' : ['NE', .5 * k(16, 19)], { x, y: G(x) + 4, s: .86, sx: st, sy: 2 - st }); const e = f([188, 176]); S.puppet('envelope', 'rest', { x: e[0], y: e[1] + 12, s: .46, r: -.12 + .04 * Math.sin(p * 1.6) * (p < 16) });
      const h = f([376, 236]); S.bubble(words, 300, 92, { pop: back(k(17, 20)), k: 1.12, max: 300, to: [h[0], h[1]] }); } },
  owl: { page: 'night-owl', name: say('nOwl', 'Night Owl'), words: say('wOwl', 'Go to bed.'), paper: '#6b73a8', len: 40, still: 14, foot: 424, top: 146, cues: [[5, 'pop', .5]],
    draw(S, p, words) { const k = (a, b) => clamp((p - a) / (b - a)); S.line([[S.L - 20, 424], [90, 416], [250, 426], [400, 415], [S.R + 20, 424]], { w: 30, c: '#784f38', seed: 91 });
      const nod = k(22, 32) * (1 - k(35, 36)); S.puppet('owl', p < 20 ? (p === 11 || p === 12 ? ['S', .5] : 'rest') : [['S', .3], ['S', 1], nod], { x: 256, y: 420 + 4 * nod, s: .8, r: .07 * nod, sy: 1 - .05 * nod }); S.bubble(words, 256, 78, { pop: back(k(4, 7)), k: 1.12, max: 330, to: [262, 150] }); } },
  ghost: { page: 'ghosted', name: say('nGhost', 'Ghosted'), words: say('wGhost', 'Miss me?'), paper: '#e3dbff', len: 36, still: 18, foot: 454, top: 128, cues: [[2, 'slideUp', .4], [9, 'pop', .6]],
    draw(S, p, words) { const k = (a, b) => clamp((p - a) / (b - a)), up = back(k(2, 9)) * (1 - inn(k(31, 35))); S.puppet('ghost', p < 9 ? ['N', .5] : p % 12 < 6 ? ['SW', .5] : ['SE', .5], { x: 256 + 8 * Math.sin(p / 2.5), y: lerp(930, 470, up), s: .84, r: .05 * Math.sin(p / 2.5) }); S.bubble(words, 256, 74, { pop: back(k(9, 12)) * (1 - k(30, 32)), k: 1.12, max: 330, to: [256, 170] }); } },
  cake: { page: 'one-more-candle', name: say('nCake', 'One More Candle'), words: say('wCake', 'Happy birthday!'), paper: '#ffd9e6', len: 32, still: 16, foot: 454, top: 176, cues: [[5, 'pop', .5], [8, 'sparkle', .5]],
    draw(S, p, words) { const k = (a, b) => clamp((p - a) / (b - a)), h = Math.abs(Math.sin(p / 2.55)); for (let i = 0; i < 26; i++) { const y = (hash(6, i, 1, 0) + 1) * 280 + p * 17.5, x = lerp(S.L, S.R, (hash(6, i, 0, 0) + 1) / 2) + 8 * Math.sin(p / 2 + i); const yy = S.T - 20 + (y % (S.B - S.T + 40)); S.line([[x - 6, yy], [x + 6, yy + 6 * Math.sin(p + i)]], { s: 0, w: 9, c: ['#59a8f0', '#f7d654', '#e85c5c', '#a3d166'][i % 4], seed: 200 + i }); }
      S.puppet('cake', p % 8 < 4 ? 'rest' : ['N', .3], { x: 256, y: 470 - 8 * h, s: .92, sy: 1 - .05 * (1 - h), sx: 1 + .04 * (1 - h) }); S.bubble(words, 256, 72, { pop: back(k(4, 7)), k: 1.12, max: 330, to: [256, 190] }); } },
};
