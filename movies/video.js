// A film with one's own sentence as a vertical video (1080 x 1920, 24 pictures a second, with sound), made in the browser: nothing is
// sent anywhere. The pictures go through the browser's own H.264 encoder; the sound is ready-made (movies/<film>/<film>.aac, from
// tools/film tall); both are put together here as an MP4.
// The apps lay their buttons and words over the top 288, the lowest 420 and, from 864 down, the right 162: nothing to read stands there.
const SHEET = { W: 1080, H: 1920, X: 84, TOP: 288, HEAD: 414, GROUND: 1440, K: 1080 / 560, SIDE: 24, BACK: 14, FAST: 24 };

// The sentence on the sheet: as large as it can be in one to four lines, broken where a sentence or a phrase ends if there is such a place.
function setSentence(text) {
  const css = getComputedStyle(document.documentElement), get = (k, d) => css.getPropertyValue(k).trim() || d, x = document.createElement('canvas').getContext('2d');
  const family = `${get('--head', '"Averia Serif Libre"')}, Georgia, serif`, weight = get('--hw', '700'), lang = document.documentElement.lang, tight = /^(ar|hi|th)/.test(lang) ? 0 : -.01, over = /^(ko|ja)/.test(lang) ? .022 : 0;
  const face = z => `${weight} ${z}px ${family}`, P = pieces(text), n = P.length, line = (a, b) => P.slice(a, b).map(([s, gap], i) => (gap && i ? ' ' : '') + s).join(''), known = new Map();
  x.font = face(100); x.letterSpacing = tight * 100 + 'px';
  const wide = (a, b) => { const k = a * 1000 + b; if (!known.has(k)) known.set(k, x.measureText(line(a, b)).width / 100); return known.get(k); };
  const max = [0, 114, 100, 76, 60], ends = i => /[.!?,;:…。！？、，؟،।]$/.test(P[i - 1][0]), room = SHEET.W - 2 * SHEET.X; let best = null;
  const any = Array.from({ length: Math.max(0, n - 1) }, (_, i) => i + 1).some(ends);
  const go = (at, left, cuts) => {
    if (left === 0) { const c = [...cuts, n], w = Math.max(...c.map((b, i) => wide(i ? c[i - 1] : 0, b))), z = Math.min(max[c.length], room / w), score = z * cuts.reduce((v, b) => v * (any && !ends(b) ? .86 : 1), 1) - w * .01; if (!best || score > best.score) best = { score, z, cuts: c }; return; }
    for (let b = at + 1; b <= n - left; b++) go(b, left - 1, [...cuts, b]);
  };
  for (let l = 1; l <= Math.min(n, n > 24 ? 3 : 4); l++) go(0, l - 1, []);
  return { z: best.z, face: face(best.z), space: tight * best.z + 'px', over: over * best.z, lead: Math.max(1.06, parseFloat(get('--lh', '1.04')) + .02), lines: best.cuts.map((b, i) => line(i ? best.cuts[i - 1] : 0, b)), width: Math.max(...best.cuts.map((b, i) => wide(i ? best.cuts[i - 1] : 0, b))) * best.z };
}

// Page p of film F on the sheet. set: setSentence of a told film; a film that speaks (NOTES) says the text itself, in a large balloon.
function drawSheet(x, F, p, text, set) {
  const { W, H, X, TOP, HEAD, GROUND, K, SIDE } = SHEET, T = GROUND - F.foot * K, at = v => v / K - SIDE, pen = F.paper === '#6b73a8' ? WHITE : INK, spoken = !set, rtl = document.documentElement.dir === 'rtl';
  const words = set && [at(rtl ? W - X - set.width : X), (TOP - T) / K, at(rtl ? W - X : X + set.width), (HEAD + set.lines.length * set.z * set.lead - T) / K];
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.letterSpacing = '0px'; x.fillStyle = F.paper; x.fillRect(0, 0, W, H); x.setTransform(K, 0, 0, K, SIDE * K, T);
  const S = new Page(x, p, { L: -SIDE, R: 512 + SIDE, T: -T / K, B: (H - T) / K, words }), say = S.bubble;
  S.bubble = spoken ? (t, bx, by, o) => say.call(S, t, 256, F.top - 46, { ...o, k: 1.72, max: 236, top: (HEAD - T) / K, up: 1 }) : (t, bx, by, o) => say.call(S, t, Math.min(bx, at(918) - 59 * (o.k || 1)), by, o);
  F.draw(S, p, text);
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.textBaseline = 'alphabetic'; x.lineJoin = 'round';
  if (set) { x.font = set.face; x.letterSpacing = set.space; x.direction = rtl ? 'rtl' : 'ltr'; x.textAlign = rtl ? 'right' : 'left';
    set.lines.forEach((l, i) => { const a = rtl ? W - X : X, b = HEAD + set.z * (.8 + i * set.lead); x.strokeStyle = F.paper; x.lineWidth = 16; x.strokeText(l, a, b); x.fillStyle = pen; if (set.over) { x.strokeStyle = pen; x.lineWidth = set.over; x.strokeText(l, a, b); } x.fillText(l, a, b); }); }
  x.direction = 'ltr'; x.textAlign = 'left'; x.font = '600 46px Inter, sans-serif'; x.letterSpacing = '-.92px'; const w = x.measureText('iFlipbook').width;
  x.fillStyle = INK; x.beginPath(); x.roundRect(X - 4, TOP, w + 84, 92, 46); x.fill(); x.fillStyle = WHITE; x.fillText('iFlipbook', X + 38, TOP + 61);
  x.font = '400 34px Inter, sans-serif'; x.letterSpacing = '0px'; x.textAlign = 'right'; x.fillStyle = pen; x.fillText(`${p + 1} / ${F.len}`, W - X, TOP + 58);
}

// The pages in the order of the video: three pictures a page, then the pages rush back to the first; a film under five seconds goes round twice.
function sheetOrder(F) {
  const n = F.len, B = SHEET.BACK, one = [...Array(n * 3).keys()].map(i => Math.floor(i / 3)).concat([...Array(B).keys()].map(j => Math.round((n - 1) * (1 - (j + 1) / (B + 1)))));
  return n / FPS + B / SHEET.FAST >= 5 ? one : [...one, ...one];
}

// An MP4 of H.264 pictures and AAC sound, its index first. video: { list: [{ b, key }], avcC, matrix }, audio: { list: [bytes], asc, rate, channels } or null.
function mp4(video, audio) {
  const { W, H, FAST } = SHEET, enc = new TextEncoder(), u8 = (...v) => Uint8Array.from(v), u16 = v => u8(v >> 8 & 255, v & 255), u32 = v => u8(v >>> 24, v >> 16 & 255, v >> 8 & 255, v & 255), u32s = a => { const r = new Uint8Array(a.length * 4), d = new DataView(r.buffer); a.forEach((v, i) => d.setUint32(i * 4, v)); return r; };
  const join = a => { const r = new Uint8Array(a.reduce((n, b) => n + b.length, 0)); let o = 0; for (const b of a) { r.set(b, o); o += b.length; } return r; }, box = (type, ...parts) => { const b = join(parts); return join([u32(b.length + 8), enc.encode(type), b]); }, full = (type, v, f, ...parts) => box(type, u32(v << 24 | f), ...parts), zero = n => new Uint8Array(n);
  const SCALE = 600, TICK = 512, vn = video.list.length, long = Math.round(vn / FAST * SCALE), unity = u32s([65536, 0, 0, 0, 65536, 0, 0, 0, 0x40000000]);
  // one second of pictures, then its second of sound, and so on
  const an = audio ? audio.list.length : 0, vc = [], ac = []; for (let s = 0, v = 0, a = 0; v < vn || a < an; s++) { const ve = Math.min(vn, (s + 1) * FAST), ae = v + FAST >= vn ? an : Math.min(an, Math.ceil((s + 1) * audio?.rate / 1024)); if (ve > v) vc.push([v, ve]); if (ae > a) ac.push([a, ae]); v = ve; a = ae; }
  const size = (list, [a, b]) => list.slice(a, b).reduce((n, q) => n + (q.b || q).length, 0);
  const stsc = c => { const r = []; c.forEach(([a, b], i) => { if (!r.length || r[r.length - 1][1] !== b - a) r.push([i + 1, b - a, 1]); }); return full('stsc', 0, 0, u32(r.length), u32s(r.flat())); };
  const tkhd = (id, sound) => full('tkhd', 0, 3, zero(8), u32(id), zero(4), u32(long), zero(8), zero(4), u16(sound ? 256 : 0), zero(2), unity, u32(sound ? 0 : W << 16), u32(sound ? 0 : H << 16));
  const mdia = (scale, dur, kind, name, head, stbl) => box('mdia', full('mdhd', 0, 0, zero(8), u32(scale), u32(dur), u16(0x55c4), zero(2)), full('hdlr', 0, 0, zero(4), enc.encode(kind), zero(12), enc.encode(name + '\0')), box('minf', head, box('dinf', full('dref', 0, 0, u32(1), full('url ', 0, 1))), stbl));
  const moov = (vo, ao) => box('moov', full('mvhd', 0, 0, zero(8), u32(SCALE), u32(long), u32(65536), u16(256), zero(10), unity, zero(24), u32(3)),
    box('trak', tkhd(1), mdia(FAST * TICK, vn * TICK, 'vide', 'VideoHandler', full('vmhd', 0, 1, zero(8)), box('stbl',
      full('stsd', 0, 0, u32(1), box('avc1', zero(6), u16(1), zero(16), u16(W), u16(H), u32(0x480000), u32(0x480000), zero(4), u16(1), zero(32), u16(24), u16(0xffff), box('avcC', video.avcC), box('colr', enc.encode('nclx'), u16(1), u16(1), u16(video.matrix), u8(0)))),
      full('stts', 0, 0, u32s([1, vn, TICK])), full('stss', 0, 0, u32(video.list.filter(q => q.key).length), u32s(video.list.flatMap((q, i) => q.key ? [i + 1] : []))), stsc(vc), full('stsz', 0, 0, u32(0), u32(vn), u32s(video.list.map(q => q.b.length))), full('stco', 0, 0, u32(vc.length), u32s(vo))))),
    ...(audio ? [box('trak', tkhd(2, true), box('edts', full('elst', 0, 0, u32(1), u32(long), u32(1024), u32(65536))), mdia(audio.rate, an * 1024, 'soun', 'SoundHandler', full('smhd', 0, 0, zero(4)), box('stbl',
      full('stsd', 0, 0, u32(1), box('mp4a', zero(6), u16(1), zero(8), u16(audio.channels), u16(16), zero(4), u32(audio.rate * 65536), full('esds', 0, 0, u8(3, 25, 0, 2, 0, 4, 17, 64, 21, 0, 0, 0), u32(192000), u32(128000), u8(5, 2, ...audio.asc, 6, 1, 2)))),
      full('stts', 0, 0, u32s([1, an, 1024])), stsc(ac), full('stsz', 0, 0, u32(0), u32(an), u32s(audio.list.map(b => b.length))), full('stco', 0, 0, u32(ac.length), u32s(ao)))))] : []));
  const ftyp = box('ftyp', enc.encode('isom'), u32(512), enc.encode('isomiso2avc1mp41')), zeros = c => c.map(() => 0); let o = ftyp.length + moov(zeros(vc), zeros(ac)).length + 8; const vo = [], ao = [], body = [];
  for (let i = 0; i < Math.max(vc.length, ac.length); i++) { if (vc[i]) { vo.push(o); o += size(video.list, vc[i]); body.push(...video.list.slice(...vc[i]).map(q => q.b)); } if (ac[i]) { ao.push(o); o += size(audio.list, ac[i]); body.push(...audio.list.slice(...ac[i])); } }
  return new Blob([ftyp, moov(vo, ao), u32(body.reduce((n, b) => n + b.length, 8)), enc.encode('mdat'), ...body], { type: 'video/mp4' });
}

// The ready-made sound: its frames without their headers.
function adts(b) {
  const list = []; let i = 0; if (b[0] !== 255 || (b[1] & 0xf0) !== 0xf0) return null; const at = b[2] >> 2 & 15, ch = (b[2] & 1) << 2 | b[3] >> 6, kind = (b[2] >> 6) + 1;
  while (i + 7 < b.length) { const n = (b[i + 3] & 3) << 11 | b[i + 4] << 3 | b[i + 5] >> 5; if (n < 8) break; list.push(b.subarray(i + (b[i + 1] & 1 ? 7 : 9), i + n)); i += n; }
  return { list, rate: [96000, 88200, 64000, 48000, 44100, 32000, 24000][at], channels: ch, asc: [kind << 3 | at >> 1, (at & 1) << 7 | ch << 3] };
}

// The settings of the encoder this browser says it has, the best first. Saying is not doing: an encoder that takes pictures and gives none
// back (High and Main in the iPhone simulator's Safari, where Baseline works) is passed over by filmToVideo, for as long as the page is open.
const videoSettings = (() => { let known; return () => known ||= (async () => {
  const list = []; if (window.VideoEncoder && window.VideoFrame) for (const codec of ['avc1.640028', 'avc1.42e028', 'avc1.4d0028']) { const c = { codec, width: SHEET.W, height: SHEET.H, bitrate: 5e6, framerate: SHEET.FAST, avc: { format: 'avc' } }; try { if ((await VideoEncoder.isConfigSupported(c)).supported) list.push(c); } catch {} }
  return list; })(); })();

// All pictures of a film through one encoder: { list, avcC, matrix }, 'stopped', or null where this encoder fails or gives nothing back.
async function encodeFilm(setting, F, text, set, step, stopped) {
  const cv = document.createElement('canvas'); cv.width = SHEET.W; cv.height = SHEET.H; const x = cv.getContext('2d', { alpha: false }), order = sheetOrder(F), list = [], pause = ms => new Promise(r => setTimeout(r, ms)); let avcC, matrix = 1, bad, waited = 0;
  const late = ms => { waited += Math.min(60, ms); if (waited > (list.length ? 8000 : 2500)) bad = new Error('nothing comes back'); };   // a page in the background sleeps: only short waits count
  const enc = new VideoEncoder({ error: e => { bad = e; }, output: (c, m) => { waited = 0; const b = new Uint8Array(c.byteLength); c.copyTo(b); list.push({ b, key: c.type === 'key' }); const d = m?.decoderConfig; if (d?.description) { avcC = new Uint8Array(d.description.buffer ? d.description.buffer.slice(d.description.byteOffset, d.description.byteOffset + d.description.byteLength) : d.description); if (/170|470/.test(d.colorSpace?.matrix || '')) matrix = 6; } } });
  let was = -1, frame = null, rest = performance.now(); const end = r => { frame?.close(); if (enc.state !== 'closed') enc.close(); return r; };
  try {
    enc.configure(setting);
    for (let i = 0; i < order.length && !bad; i++) {
      const t = Math.round(i * 1e6 / SHEET.FAST), p = order[i];
      if (p !== was) { drawSheet(x, F, p, text, set); frame?.close(); frame = new VideoFrame(cv, { timestamp: t }); was = p; step(p, i / order.length); if (stopped()) return end('stopped'); }
      const one = new VideoFrame(frame, { timestamp: t }); enc.encode(one, { keyFrame: i % 48 === 0 }); one.close();
      if (performance.now() - rest > 12 || enc.encodeQueueSize > 10) { await pause(); while (enc.encodeQueueSize > 10 && !bad) { const a = performance.now(); await pause(); late(performance.now() - a); if (stopped()) return end('stopped'); } rest = performance.now(); }
    }
    let done = false; if (!bad) enc.flush().then(() => { done = true; }, e => { bad = e; }); while (!done && !bad) { await pause(20); late(20); }
  } catch (e) { bad = e; }
  return end(bad || !avcC ? null : { list, avcC, matrix });
}

// step(page, how much is done 0..1) is called for every page; stopped() true ends it early. Answers a Blob, or null: stopped, or no encoder of this browser works.
async function filmToVideo(F, text, sound, { step = () => {}, stopped = () => false } = {}) {
  const settings = await videoSettings(); if (!settings.length) return null;
  const css = getComputedStyle(document.documentElement);
  await Promise.all([F.page ? lettersReady(text) : lettersReady(say('moo', 'Moo.') + say('MOO', 'MOO!') + '321.'), document.fonts.load(`${css.getPropertyValue('--hw')} 100px ${css.getPropertyValue('--head')}`, text), document.fonts.load('600 46px Inter'), document.fonts.load('400 34px Inter')]).catch(() => {});
  const audio = fetch(sound).then(r => r.ok ? r.arrayBuffer() : null).then(b => b && adts(new Uint8Array(b))).catch(() => null), set = F.page ? null : setSentence(text);
  while (settings.length) { const setting = settings[0], r = await encodeFilm(setting, F, text, set, step, stopped); if (r === 'stopped') return null; if (r) { step(0, 1); return mp4(r, await audio); } if (settings[0] === setting) settings.shift(); }
  return null;
}
