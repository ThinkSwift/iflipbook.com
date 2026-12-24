// The pages of iflipbook.com: plays the films (films.js) on their screens. The sentence of a film can be written over, and the round button
// after it turns the screen into a vertical video (video.js) for the phone's share sheet; a computer saves it.
// The home has every film, a film's own page (/movies/<name>/) that one. Words of the page: window.W (tools/site.py).
{
  const $ = s => document.querySelector(s), still = matchMedia('(prefers-reduced-motion: reduce)').matches, REW = 9, rtl = document.documentElement.dir === 'rtl', phone = matchMedia('(hover: none) and (pointer: coarse)').matches || /Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1, LONGEST = 90;
  const big = k => k[0].toUpperCase() + k.slice(1);
  const told = new Set(), tell = (name, movie, more = {}, once) => { if (once && told.has(name + movie)) return; told.add(name + movie); import('/js/track.js').then(m => m.track(name, { movie, ...more })).catch(() => {}); };
  const letters = t => window.Intl?.Segmenter ? [...new Intl.Segmenter().segment(t)].map(s => s.segment) : [...t], rectOf = e => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); };
  const ruler = document.createElement('canvas').getContext('2d'), veil = window.Highlight && CSS.highlights ? new Highlight() : null; if (veil) CSS.highlights.set('veil', veil);   // letters that are not typed yet: there, so that nothing moves, but not to be seen
  const lines = t => [...t].reduce((n, c) => n + (c > '\u2e7f' ? 2 : 1), 0) > 24 ? t.replace(/([.!?…。！？]) ?(?=[^.!?…。！？]+[.!?…。！？]*$)/u, '$1\n') : t;   // a sentence of the page with two parts breaks between them
  let show = !still && !!veil;   // the page types other sentences into the films, until someone writes their own

  // The sentence of a film: typed by the page, or written by the visitor.
  class Line {
    constructor(reel, el) {
      this.reel = reel; this.el = el; this.say = el.closest('.say'); this.texts = [el.textContent, ...(say('c' + big(reel.name), null) || [])].map(lines); this.i = 0; this.text = el.textContent = this.texts[0]; this.mine = false;
      this.ghost = Object.assign(document.createElement('span'), { className: 'ghost', hidden: true, ariaHidden: 'true' }); el.after(this.ghost); this.caret = document.createElement('i'); this.caret.className = 'caret'; this.say.append(this.caret);
      el.setAttribute('contenteditable', 'plaintext-only'); if (el.contentEditable !== 'plaintext-only') el.setAttribute('contenteditable', 'true');
      for (const [k, v] of Object.entries({ role: 'textbox', 'aria-label': say('words', 'Your words'), spellcheck: 'false', enterkeyhint: 'done', autocapitalize: 'sentences' })) el.setAttribute(k, v);
      const here = () => { if (document.activeElement === el && !el.textContent) getSelection().collapse(el, 0); }; this.ghost.onclick = () => { el.focus(); here(); };   // the browser puts its caret by where the finger was, and that text is gone
      el.onfocus = () => { show = false; this.typing = null; veil?.clear(); reel.el.classList.add('writing'); document.documentElement.classList.add('still'); if (!this.mine) { this.ghost.textContent = this.text; this.ghost.hidden = false; el.replaceChildren(); here(); requestAnimationFrame(here); setTimeout(here, 80); } reel.fit(); };
      el.onblur = () => { reel.el.classList.remove('writing'); document.documentElement.classList.remove('still'); this.ghost.hidden = true; const t = this.clean(el.textContent); this.mine = !!t; if (t) this.text = t; el.textContent = this.text; getSelection()?.removeAllRanges(); reel.fit(); this.rest(); if (t) reel.make().catch(() => {}); };
      el.addEventListener('beforeinput', e => { if (/^insert(Paragraph|LineBreak)$/.test(e.inputType)) { e.preventDefault(); el.blur(); } else if (/^insert/.test(e.inputType) && !e.isComposing && el.textContent.length >= LONGEST && !String(getSelection())) e.preventDefault(); });
      el.addEventListener('paste', e => { e.preventDefault(); document.execCommand('insertText', false, this.clean(e.clipboardData.getData('text/plain')).slice(0, Math.max(0, LONGEST - el.textContent.length))); });
      el.oninput = () => { const t = this.clean(el.textContent); if (!el.textContent) el.replaceChildren(); this.ghost.hidden = !!el.textContent; if (t) { this.mine = true; this.text = t; tell('movie_words', reel.name, {}, true); lettersReady(t); } reel.changed(); reel.fit(); };
    }
    clean(t) { return t.replace(/\s+/g, ' ').trim(); }
    // the page's own caret, after letter n of what stands there (the browser shows its own while someone writes)
    mark(n) { const t = this.el.firstChild; if (!t) return; const r = document.createRange(), o = this.say.getBoundingClientRect(); r.setStart(t, n ? n - 1 : 0); r.setEnd(t, Math.max(1, n)); const b = [...r.getClientRects()].pop(); if (!b) return; const ahead = getComputedStyle(this.el).direction === 'rtl', x = n ? (ahead ? b.left : b.right) : ahead ? b.right : b.left;
      Object.assign(this.caret.style, { left: x - o.left + (ahead ? -.08 : .04) * b.height + 'px', top: b.top - o.top + b.height * .1 + 'px', height: b.height * .8 + 'px' }); }
    rest() { this.mark(this.el.textContent.length); this.caret.classList.remove('on'); }
    next() { this.i = (this.i + 1) % this.texts.length; this.type(this.texts[this.i]); }
    type(text) { if (!text || text === this.text) return; const a = letters(this.text), b = letters(text), ends = l => l.reduce((r, s) => [...r, r[r.length - 1] + s.length], [0]); lettersReady(text); this.typing = { text, a: ends(a), b: ends(b), from: performance.now(), out: 420, pace: Math.min(62, 1700 / b.length) }; this.caret.classList.add('on'); }
    tick(now) {
      const q = this.typing; if (!q) return; const t = now - q.from; let n;
      if (t < q.out) n = q.a[Math.max(0, Math.round((q.a.length - 1) * (1 - t / q.out)))];
      else { if (!q.put) { q.put = true; q.n = -1; const dot = this.reel.dot, was = dot.getBoundingClientRect(); this.reel.grow = this.reel.shell && { from: this.reel.shell, at: now }; this.el.textContent = this.text = q.text; this.reel.changed(); this.reel.fit(); const is = dot.getBoundingClientRect(); dot.animate([{ transform: `translate(${was.left - is.left}px,${was.top - is.top}px)` }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.3,.8,.3,1)' }); }
        const from = q.out + (this.reel.talk ? 300 : 0), i = Math.max(0, Math.min(q.b.length - 1, Math.floor((t - from) / q.pace))); n = q.b[i]; this.caret.hidden = t < from;   // a balloon takes its new size first
        if (i === q.b.length - 1) { this.typing = null; veil.clear(); this.rest(); return; } }
      if (n !== q.n) { q.n = n; const node = this.el.firstChild, r = document.createRange(); r.setStart(node, Math.min(n, node.length)); r.setEnd(node, node.length); veil.clear(); veil.add(r); this.mark(n); }
    }
  }

  // One film on one section: the page of the film now, played at 8 a second; at the end the pages flip back to the start.
  class Reel {
    constructor(el) {
      this.el = el; this.cv = el.querySelector('canvas'); this.x = this.cv.getContext('2d'); this.num = el.querySelector('.cap i'); this.note = el.dataset.note; this.name = this.note || el.dataset.film; this.film = NOTES[this.name] || FILMS[this.name]; this.talk = el.classList.contains('talk');
      this.seen = false; this.near = false; this.run = !still; this.t0 = performance.now(); this.last = -1; this.dot = el.querySelector('.dot'); const l = el.querySelector('.line'); if (l) { this.line = new Line(this, l); this.dot.onclick = () => this.post(); }
      new ResizeObserver(() => { this.low = 0; this.fit(); this.line?.rest(); }).observe(el); this.cv.onclick = () => { this.t0 = performance.now(); this.last = -1; this.run = true; };
    }
    // A long sentence, or one with a word wider than its place, is set smaller.
    size(high) {
      const L = this.line, own = L.el.parentElement, c = getComputedStyle(L.say), room = L.say.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight), words = pieces(L.el.textContent || L.text), last = words.length - 1;
      for (const f of [1, .88, .77, .68, .6, .53]) { own.style.setProperty('--fit', f); const s = getComputedStyle(own); ruler.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; if (rectOf(own).height <= high && words.every(([w], i) => ruler.measureText(w).width + (i === last ? this.dot.offsetWidth + .26 * parseFloat(s.fontSize) : 0) <= room)) break; }
    }
    // Where the words are and how large the film can be beside or under them.
    fit() {
      if (!this.near) return; const el = this.el, W = el.clientWidth, H = el.clientHeight, d = Math.min(2, devicePixelRatio || 1), end = el.classList.contains('end'), L = this.line, writing = el.classList.contains('writing');
      const F = this.film, wide = matchMedia('(min-width:861px),(orientation:landscape) and (max-height:500px)').matches, o = el.getBoundingClientRect(), own = L && L.el.parentElement, low = () => Math.max(...[...el.querySelectorAll('.say > :not(.caret)')].map(e => rectOf(e).bottom - o.top));
      const size = () => this.size(wide ? H * .56 : Math.max(H * .235, 150)); if (L) size();
      if (L && !wide && !this.low && !writing && !L.typing && !L.mine) { this.tall = 0; this.low = Math.max(...L.texts.map(t => { L.el.textContent = t; size(); this.tall = Math.max(this.tall, rectOf(own).height); return low(); })); L.el.textContent = L.text; size(); }   // room for the longest of its sentences: the film keeps its size
      let bx = [...el.querySelectorAll('.say > :not(.caret)')].map(rectOf); const font = own ? parseFloat(getComputedStyle(own).fontSize) : 0, tail = this.talk ? font * 1.5 : 0, room = bx.length ? H - Math.max(low(), this.low || 0) - tail : H, high = this.talk && !wide ? H - 108 - Math.max(rectOf(own).height, this.tall || 0) - tail : 0;
      const side = wide && !end ? Math.min(H * (this.talk ? 1 : .9), W * (this.talk ? .58 : .54)) : end ? Math.min(W * 1.02, H * .6, room * .84) : this.talk ? Math.min(W * 1.22, high * 512 / (512 - F.top)) : Math.min(W * 1.02, H * .62, room * 1.04), k = side / 512, left = el.classList.contains('left') !== rtl;
      const cx = !wide || end ? W / 2 : W * (left ? .27 : .73), l = -(cx - side / 2) / k, T = 512 - H / k; if (this.cv.width !== Math.round(W * d) || this.cv.height !== Math.round(H * d)) { this.cv.width = Math.round(W * d); this.cv.height = Math.round(H * d); } this.k = k * d; this.view = { L: l, R: l + W / k, B: 512, T }; this.beat = -1;
      this.aside = wide; if (this.talk) { this.line.say.style.bottom = wide ? '' : (512 - F.top) * k + tail + 'px'; bx = [...el.querySelectorAll('.say > :not(.caret)')].map(rectOf); }   // on a phone the balloon stands right above the one who speaks
      if (bx.length) this.view.words = [Math.min(...bx.map(b => b.left - o.left)) / k + l, Math.min(...bx.map(b => b.top - o.top)) / k + T, Math.max(...bx.map(b => b.right - o.left)) / k + l, Math.max(...bx.map(b => b.bottom - o.top)) / k + T];
      if (this.talk) { const [a, b, c, e] = this.view.words, K = font / k / 30; this.shell = [(a + c) / 2, (b + e) / 2, c - a + 44 * K, e - b + 24 * K, K]; }
    }
    tick(now) {
      if (!this.seen || !this.view) return; const F = this.film, n = F.len, t = (now - this.t0) / 1000 * FPS, L = this.line; let p; L?.tick(now);
      if (this.page != null) { p = this.page; this.t0 = now; this.last = -1; } else if (!this.run) p = F.still; else if (t < n) p = Math.floor(t); else if (t < n + REW / 2) { p = Math.round((n - 1) * (1 - (t - n) / (REW / 2))); if (this.on) tell('movie_watched', this.name, {}, true); } else { this.t0 = now; p = 0; this.last = -1; }
      if (show && L && this.on && !L.typing && this.page == null) { if (t >= n && !this.turned) { this.turned = true; L.next(); } else if (t < n && this.turned) this.turned = false; if (this.first && t > 36 && L.i === 0) { this.first = false; L.next(); } }
      const beat = this.page != null ? 'v' + p : Math.floor(now / 1000 * (t < n ? FPS : 24)); if (beat === this.beat) return; this.beat = beat;
      if (this.run && this.on && t < n && this.page == null) for (const [at, s, v, r] of F.cues) if (at > this.last && at <= p) Sound.play(s, v, r);
      this.last = t < n ? p : n; const x = this.x; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, this.cv.width, this.cv.height); x.setTransform(this.k, 0, 0, this.k, -this.view.L * this.k, -this.view.T * this.k);
      const S = new Page(x, this.page != null ? p : this.run ? Math.floor(now / 1000 * FPS) : p, this.view); if (this.talk) { const g = this.grow, m = g ? out(Math.min(1, (now - g.at) / 300)) : 1, [a, b, c, e, K] = this.shell.map((v, i) => g ? lerp(g.from[i], v, m) : v); S.bubble = (_, bx, by, o) => S.shell(a, b, c, e, o.to, K, this.aside); }   // the words themselves are the page's: they can be written over
      F.draw(S, p, L?.text); if (this.num) this.num.textContent = `${p + 1} / ${n}`;
    }
    changed() { this.job?.stop(); this.job = null; this.dot?.classList.remove('ready', 'done'); }
    // The video of what stands on the screen now; made once, kept until the sentence changes.
    make() {
      if (this.job) return this.job.done; let off = false; const slug = this.el.dataset.slug, job = this.job = { p: 0, stop: () => { off = true; } };
      return job.done = filmToVideo(this.film, this.line.text, `/movies/${slug}/${slug}.aac`, { stopped: () => off, step: (p, a) => { job.p = a; job.page = p; if (this.asked === job) { this.page = a < 1 ? p : null; this.dot.style.setProperty('--p', Math.round(a * 100) + '%'); } } }).then(b => { if (b) job.file = new File([b], 'iFlipbook.mp4', { type: 'video/mp4' }); else able(); });
    }
    async post() {
      const dot = this.dot, line = this.line; if (this.asked) return; line.el.blur(); if (line.typing) { line.typing = null; veil.clear(); line.rest(); } show = false; dot.classList.remove('ready', 'done');
      const made = this.make(), job = this.asked = this.job, own = line.mine ? 1 : 0;
      try {
        if (!job.file) { dot.style.setProperty('--p', Math.round(job.p * 100) + '%'); dot.classList.add('making'); await made; if (job.file) tell('movie_video', this.name, { own }); }
        dot.classList.remove('making'); this.page = null; const file = job.file; if (!file) return;
        if (phone && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); tell('movie_shared', this.name, { own }); } catch (e) { if (e.name === 'NotAllowedError') dot.classList.add('ready'); } }   // the tap was too long ago: one more
        else { await save(file); tell('movie_saved', this.name, { own }); dot.classList.add('done'); setTimeout(() => dot.classList.remove('done'), 2400); }
      } catch { this.job = null; } finally { this.asked = null; this.page = null; dot.classList.remove('making'); }
    }
  }
  const save = async file => { const a = document.createElement('a'), url = URL.createObjectURL(file); a.href = url; a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 6e4); };
  const reels = [...document.querySelectorAll('[data-film],[data-note]')].map(el => new Reel(el)); if (reels[0]) reels[0].first = true;
  const tone = () => document.body.classList.toggle('night', !!reels.find(q => q.on)?.el.classList.contains('dark'));
  const seen = new IntersectionObserver(es => { for (const e of es) { const r = reels.find(q => q.el === e.target), on = e.intersectionRatio > .45; if (on && !r.on) { r.t0 = performance.now(); r.last = -1; } r.on = on; r.seen = e.isIntersecting; if (r.el.classList.contains('end')) document.body.classList.toggle('fin', on); } tone(); }, { threshold: [0, .02, .45, .5, .98] });
  const near = new IntersectionObserver(es => { for (const e of es) { const r = reels.find(q => q.el === e.target); r.near = e.isIntersecting; if (r.near) { r.fit(); r.line?.rest(); } else r.cv.width = r.cv.height = 0; } }, { rootMargin: '110% 0px' });   // a canvas as large as the screen only for the films close by
  reels.forEach(r => { near.observe(r.el); seen.observe(r.el); });
  const loop = now => { for (const r of reels) r.tick(now); requestAnimationFrame(loop); };
  lettersReady(say('moo', 'Moo.') + say('MOO', 'MOO!') + '321.').finally(() => requestAnimationFrame(loop)); document.fonts.ready.then(() => reels.forEach(r => { r.low = 0; r.fit(); r.line?.rest(); }));
  const snd = $('#snd'); snd.onclick = () => { const on = snd.getAttribute('aria-pressed') !== 'true'; if (on) { Sound.start(); Sound.play('pop', .8); tell('movie_sound', (reels.find(r => r.on) || reels[0]).name, {}, true); } else Sound.on = false; snd.setAttribute('aria-pressed', on); };
  const able = () => videoSettings().then(l => l.length || document.documentElement.classList.add('nodot')); able();   // a browser that cannot make a video shows no button for it
  window.reels = reels;
}
