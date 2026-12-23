// The pages of iflipbook.com: plays the films (films.js) on their sections, the sound button, one's own words and the GIF.
// The home has every film; a film's own page (/movies/<name>/) has one. Words of the page: window.W (tools/site.py).
{
  const $ = s => document.querySelector(s), still = matchMedia('(prefers-reduced-motion: reduce)').matches, REW = 9, rtl = document.documentElement.dir === 'rtl';
  const words = Object.fromEntries(Object.entries(NOTES).map(([k, n]) => [k, n.words])), big = k => k[0].toUpperCase() + k.slice(1), PAGES = new RegExp(Object.values(NOTES).map(n => n.page).join('|'));
  const told = new Set(), tell = (name, movie, once) => { if (once && told.has(name + movie)) return; told.add(name + movie); import('/js/track.js').then(m => m.track(name, { movie })).catch(() => {}); };
  // One film on one section: the page of the film now, played at 8 a second; at the end the pages flip back to the start.
  class Reel {
    constructor(el) { this.el = el; this.cv = el.querySelector('canvas'); this.x = this.cv.getContext('2d'); this.num = el.querySelector('.cap i'); this.seen = false; this.set(); this.fit(); new ResizeObserver(() => this.fit()).observe(el); this.cv.onclick = () => { this.t0 = performance.now(); this.last = -1; this.run = true; }; this.run = !still; }
    set() { const n = this.el.dataset.note; this.note = n; this.name = n || this.el.dataset.film; this.film = n ? NOTES[n] : FILMS[this.name]; this.t0 = performance.now(); this.last = -1;
      if (n) { this.el.style.setProperty('--bg', this.film.paper); this.cv.ariaLabel = say('a' + big(n), this.cv.ariaLabel); const a = this.el.querySelector('.cap a'); if (a) { a.textContent = this.film.name; a.href = a.getAttribute('href').replace(PAGES, this.film.page); } this.el.classList.toggle('dark', n === 'owl'); } }
    fit() { const W = this.el.clientWidth, H = this.el.clientHeight, d = Math.min(2, devicePixelRatio || 1), box = this.el.classList.contains('frame'), wide = matchMedia('(min-width:861px),(orientation:landscape) and (max-height:500px)').matches, end = this.el.classList.contains('end');
      const o = this.el.getBoundingClientRect(), bx = [...this.el.querySelectorAll('.say > *')].map(e => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); }); // where the words are, for films that keep clear of them
      const room = bx.length ? H - Math.max(...bx.map(b => b.bottom - o.top)) : H; // under the words, where they stand above the film
      const side = box ? W : wide && !end ? Math.min(H * .9, W * .54) : Math.min(W * 1.02, H * (end ? .6 : this.note ? .52 : .62), room * (end ? .84 : 1.04)), k = side / 512, left = this.el.classList.contains('left') !== rtl;
      const cx = box || !wide || end ? W / 2 : W * (left ? .27 : .73), L = -(cx - side / 2) / k; this.cv.width = W * d; this.cv.height = H * d; this.k = k * d; this.view = { L, R: L + W / k, B: 512, T: 512 - H / k }; this.last = -1;
      if (bx.length) this.view.words = [Math.min(...bx.map(b => b.left - o.left)) / k + L, Math.min(...bx.map(b => b.top - o.top)) / k + this.view.T, Math.max(...bx.map(b => b.right - o.left)) / k + L, Math.max(...bx.map(b => b.bottom - o.top)) / k + this.view.T]; }
    tick(now) {
      if (!this.seen) return; const F = this.film, n = F.len, t = (now - this.t0) / 1000 * FPS; let p;
      if (!this.run) p = F.still; else if (t < n) p = Math.floor(t); else if (t < n + REW / 2) { p = Math.round((n - 1) * (1 - (t - n) / (REW / 2))); if (this.on) tell('movie_watched', this.name, true); } else { this.t0 = now; p = 0; this.last = -1; }
      const beat = Math.floor(now / 1000 * (t < n ? FPS : 24)); if (beat === this.beat && this.last !== -1) return; this.beat = beat;
      if (this.run && this.on && t < n) for (const [at, s, v, r] of F.cues) if (at > this.last && at <= p) Sound.play(s, v, r);
      this.last = t < n ? p : n; const x = this.x; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, this.cv.width, this.cv.height); x.setTransform(this.k, 0, 0, this.k, -this.view.L * this.k, -this.view.T * this.k);
      F.draw(new Page(x, this.run ? beat : p, this.view), p, words[this.note]); if (this.num) this.num.textContent = `${p + 1} / ${n}`;
    }
  }
  const reels = [...document.querySelectorAll('[data-film],[data-note]')].map(el => new Reel(el)), own = reels.find(r => r.note);
  const tone = () => { const r = reels.find(q => q.on); if (r) document.body.classList.toggle('night', r.el.classList.contains('dark')); };
  const seen = new IntersectionObserver(es => { for (const e of es) { const r = reels.find(q => q.el === e.target), on = e.intersectionRatio > .45; if (on && !r.on) { r.t0 = performance.now(); r.last = -1; } r.on = on; r.seen = e.isIntersecting; if (r.el.classList.contains('end')) document.body.classList.toggle('fin', on); } tone(); }, { threshold: [0, .02, .45, .5, .98] });
  reels.forEach(r => seen.observe(r.el));
  // The four short ones, small.
  const box = $('#pick'), line = $('#line'), minis = !box ? [] : Object.entries(NOTES).map(([k, n]) => { const b = document.createElement('button'), c = document.createElement('canvas'); b.type = 'button'; b.style.setProperty('--p', n.paper); b.setAttribute('aria-label', n.name); b.setAttribute('aria-pressed', k === own.note); c.width = c.height = 156; b.append(c); box.append(b);
    b.dataset.k = k; b.onclick = () => choose(k); return { n, x: c.getContext('2d') }; });
  const choose = k => { for (const o of box.children) o.setAttribute('aria-pressed', o.dataset.k === k); own.el.dataset.note = k; own.set(); tone(); line.value = words[k]; lettersReady(words[k]); };
  if (own) {
    line.value = words[own.note]; lettersReady(Object.values(words).join('')); if (document.documentElement.lang !== 'en') own.el.classList.add('mine'); // a film's own page: the ready-made GIF speaks English, the drawing speaks the visitor's language
    line.oninput = () => { words[own.note] = line.value || ' '; own.el.classList.add('mine'); lettersReady(line.value); if (own.last < own.film.still) { own.t0 = performance.now() - own.film.still / FPS * 1000; own.last = own.film.still; } };
    $('#words').onsubmit = async e => { e.preventDefault(); const go = $('#go'), label = go.textContent, name = own.note; go.disabled = true; line.blur();
      try { const blob = await filmToGif(own.film, words[name], 480, (a, b) => go.textContent = `${a} / ${b}`), file = new File([blob], 'iflipbook.gif', { type: 'image/gif' }), url = URL.createObjectURL(blob);
        if ($('#gif').src.startsWith('blob:')) URL.revokeObjectURL($('#gif').src); $('#gif').src = $('#save').href = url; window.lastGif = blob; tell('movie_gif', name);
        const share = $('#share'); share.hidden = !navigator.canShare?.({ files: [file] }); share.onclick = () => navigator.share({ files: [file] }).then(() => tell('movie_shared', name)).catch(() => {}); $('#save').onclick = () => tell('movie_saved', name); $('#dlg').showModal(); }
      finally { go.disabled = false; go.textContent = label; } };
    $('#close').onclick = () => $('#dlg').close();
  }
  let mb = -1; const loop = now => { for (const r of reels) r.tick(now); const b = Math.floor(now / 250); if (minis.length && b !== mb && own.seen) { mb = b; for (const { n, x } of minis) { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 156, 156); x.setTransform(.42, 0, 0, .42, -29, -53); n.draw(new Page(x, b, { L: 0, T: 0, R: 512, B: 512 }), n.still + (still ? 0 : b % 3), ''); } } requestAnimationFrame(loop); };
  lettersReady(say('moo', 'Moo.') + say('MOO', 'MOO!') + '321.').finally(() => requestAnimationFrame(loop)); document.fonts.ready.then(() => reels.forEach(r => r.fit()));
  const snd = $('#snd'); if (snd) snd.onclick = () => { const on = snd.getAttribute('aria-pressed') !== 'true'; if (on) { Sound.start(); Sound.play('pop', .8); tell('movie_sound', (reels.find(r => r.on) || reels[0]).name, true); } else Sound.on = false; snd.setAttribute('aria-pressed', on); };
  window.reels = reels;
}
