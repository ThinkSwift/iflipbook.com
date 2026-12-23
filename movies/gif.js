// A short film as an animated GIF, made in the browser (nothing is sent anywhere).
function lzw(px, min, out) {
  const clear = 1 << min, eoi = clear + 1; let size = min + 1, next = eoi + 1, table = new Map(), cur = 0, sh = 0; const bytes = [];
  const emit = c => { cur |= c << sh; sh += size; while (sh >= 8) { bytes.push(cur & 255); cur >>>= 8; sh -= 8; } }; emit(clear); let pre = px[0];
  for (let i = 1; i < px.length; i++) { const k = px[i], key = pre << 8 | k, hit = table.get(key); if (hit !== undefined) { pre = hit; continue; } emit(pre);
    if (next === 4096) { emit(clear); next = eoi + 1; size = min + 1; table = new Map(); } else { if (next >= 1 << size) size++; table.set(key, next++); } pre = k; }
  emit(pre); emit(eoi); if (sh) bytes.push(cur & 255); out.push(min); for (let i = 0; i < bytes.length; i += 255) { const n = Math.min(255, bytes.length - i); out.push(n); for (let j = 0; j < n; j++) out.push(bytes[i + j]); } out.push(0);
}
// The balloon's typeface comes in small files, one for a few letters: ask for the ones these words need.
const lettersReady = words => Promise.all([document.fonts.load(`${LETTERS.weight} 30px ${LETTERS.family}`, words), document.fonts.load('800 30px Nunito', words)]).catch(() => {});
async function filmToGif(film, words, side, step) {
  await Promise.all([document.fonts.load('600 20px Inter'), lettersReady(words)]);
  const cv = document.createElement('canvas'); cv.width = cv.height = side; const x = cv.getContext('2d', { willReadFrequently: true }), k = side / 512;
  const page = p => { x.fillStyle = film.paper; x.globalAlpha = 1; x.fillRect(0, 0, side, side); x.save(); x.scale(k, k); film.draw(new Page(x, p, { L: 0, T: 0, R: 512, B: 512 }), p, words); x.globalAlpha = .8; x.fillStyle = film.paper === '#6b73a8' ? WHITE : INK; x.font = '600 20px Inter, sans-serif'; x.direction = 'ltr'; x.textAlign = 'right'; x.textBaseline = 'alphabetic'; x.fillText('iflipbook.com', 500, 500); x.restore(); return x.getImageData(0, 0, side, side).data; };
  const seen = new Map(); for (const p of [1, film.len >> 2, film.still, film.len * 3 >> 2, film.len - 2]) { const d = page(p); for (let i = 0; i < d.length; i += 12) { const c = (d[i] & 252) << 16 | (d[i + 1] & 252) << 8 | d[i + 2] & 252; seen.set(c, (seen.get(c) || 0) + 1); } }
  const pal = [...seen].sort((a, b) => b[1] - a[1]).slice(0, 127).map(([c]) => [c >> 16 | (c >> 22 & 3), c >> 8 & 255 | (c >> 14 & 3), c & 255 | (c >> 6 & 3)]), near = new Map();
  const pick = c => { let v = near.get(c); if (v === undefined) { let best = 1e9; const r = c >> 16, g = c >> 8 & 255, b = c & 255; pal.forEach((q, i) => { const d = (q[0] - r) ** 2 * 3 + (q[1] - g) ** 2 * 5 + (q[2] - b) ** 2 * 2; if (d < best) { best = d; v = i; } }); near.set(c, v); } return v; };
  const o = [], u = v => o.push(v & 255, v >> 8 & 255); for (const c of 'GIF89a') o.push(c.charCodeAt()); u(side); u(side); o.push(0x80 | 6 << 4 | 6, 0, 0); for (let i = 0; i < 128; i++) o.push(...(pal[i] || [0, 0, 0]));
  o.push(0x21, 0xff, 11); for (const c of 'NETSCAPE2.0') o.push(c.charCodeAt()); o.push(3, 1, 0, 0, 0); let last = null;
  for (let p = 0; p < film.len; p++) { const d = page(p), px = new Uint8Array(side * side); for (let i = 0, j = 0; i < d.length; i += 4, j++) px[j] = pick((d[i] & 252) << 16 | (d[i + 1] & 252) << 8 | d[i + 2] & 252);
    const f = last ? px.map((v, i) => v === last[i] ? 127 : v) : px; o.push(0x21, 0xf9, 4, last ? 5 : 4); u(p % 2 ? 13 : 12); o.push(127, 0, 0x2c, 0, 0, 0, 0); u(side); u(side); o.push(0); lzw(f, 7, o); last = px; step?.(p + 1, film.len); await new Promise(r => setTimeout(r)); }
  o.push(0x3b); return new Blob([Uint8Array.from(o)], { type: 'image/gif' });
}
