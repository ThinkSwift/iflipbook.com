#!/usr/bin/env python3
"""Every page as a visitor sees it, before it goes out.   python3 tools/check.py [ko ja ...]   (about a minute; no argument = everything)

home, each language, phone (upright and on its side) / tablet / desktop: no script error, nothing wider than the screen, no word cut over two
lines; with each sentence of each film (the page types three into every one) the words, the round button and the balloon are whole on the screen
and clear of the App Store button, also the longest words a visitor can write; a told film is not drawn under its words on more than a sixth of its pages; every film's title opens its
page and it, the round buttons and the sound button can be tapped; / on a browser of that language says the same as the language's own address.
videos, each language: each of the 24 sentences stands inside the sheet of the vertical video (movies/video.js), clear of the drawing.
film pages, each language, phone and desktop: name, story and title in that language, the same looks at its screen, no word cut below it.
one video is made in full, by a tap on a film's round button: iFlipbook.mp4 with pictures and sound, and one more in a browser whose best encoder says yes and
gives nothing back (the iPhone simulator's Safari, 2026-12-24); where the drawing page's GIF is made it says iFlipbook too.
site: every link and file on every page exists, one store link form, title, description and address on each page; no saved file says iflipbook.com."""
import glob, html, importlib.util, json, os, re, sys, time
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location('pages', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'site.py')); P = importlib.util.module_from_spec(spec); spec.loader.exec_module(P)
from chrome import Chrome
SIZES = [(1440, 900), (1024, 768), (390, 844), (360, 640), (844, 390)]

# In the page. The page itself is stopped (it types and plays); every look sets what it looks at. $$ = all of them in e.
HELP = r'''window.$$ = (s, e = document) => [...e.querySelectorAll(s)]; reels.forEach(r => { r.tick = () => {}; if (r.line) { r.line.typing = null; r.line.next = () => {}; } });
window.box = e => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); };
window.cut = (e, bad, who) => { const n = [...e.childNodes].find(c => c.nodeType === 3); if (!n || /^(ja|zh|th)/.test(document.documentElement.lang)) return; let at = 0; for (const w of n.data.split(/[\s-]/)) { if (w) { const g = document.createRange(); g.setStart(n, at); g.setEnd(n, at + w.length); const tops = new Set([...g.getClientRects()].filter(b => b.width > 1).map(b => Math.round(b.top / 8))); if (tops.size > 1) bad.push(`${who}: "${w}" is cut over two lines`); } at += w.length + 1; } };
window.hit = (e, bad, who) => { const b = e.getClientRects()[0], on = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); if (on !== e && !e.contains(on)) bad.push(`${who}: a tap on it lands on ${on ? on.tagName + '.' + (on.className.baseVal ?? on.className) : 'nothing'}`); };
// One film's screen with each of its sentences, and with the longest a visitor can write (90 letters: no space at all, and a sentence).
window.own = /^(en|ko|ar)/.test(document.documentElement.lang) ? ['W'.repeat(90), '\u314b'.repeat(60), 'Come to my place on Saturday and please bring cake, balloons, candles and a very good mood'] : [];
window.look = (r, bad) => { const el = r.el, W = innerWidth, S = () => el.getBoundingClientRect(), L = r.line, pill = document.querySelector('body > .store').getBoundingClientRect(), snd = document.querySelector('#snd').getBoundingClientRect(), phone = !(W > 860 || W > innerHeight && innerHeight <= 500); el.scrollIntoView({ behavior: 'instant' }); r.near = true; r.low = 0;
  const texts = L ? [...L.texts, ...own] : [null], d = Math.min(2, devicePixelRatio || 1), c = window.sheet ||= document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), z = .2; let under = [0, 0, -1, ''];
  for (const t of texts) { const who = `${r.name} "${(t || el.querySelector('h2,h1').textContent).replace('\n', ' ').slice(0, 40)}"`; const mine = own.includes(t); if (L) { L.mine = mine; L.el.textContent = L.text = t; r.changed(); } r.fit(); if (L) r.fit(); const o = S();
    for (const e of $$('.say h1,.say h2,.say p,.say .line', el)) { const b = box(e); if (!b.width) continue; if (b.left < 12 || b.right > W - 12) bad.push(`${who}: words from ${Math.round(b.left)} to ${Math.round(b.right)} of ${W}`); if (b.top - o.top < 0 || b.bottom > o.bottom - 4) bad.push(`${who}: words from ${Math.round(b.top - o.top)} to ${Math.round(b.bottom - o.top)} of ${Math.round(o.height)} high`);
      for (const [n, q] of [['the store button', pill], ['the sound button', snd]]) if (b.left < q.right && b.right > q.left && b.top - o.top < q.bottom && b.bottom - o.top > q.top) bad.push(`${who}: words under ${n}`); if (!e.querySelector('.line') && !(mine && e.matches('.line'))) cut(e, bad, who); }
    if (L) { const dot = r.dot.getBoundingClientRect(), g = document.createRange(), n = L.el.firstChild; g.setStart(n, n.length - 1); g.setEnd(n, n.length); const last = [...g.getClientRects()].pop(); if (Math.abs((dot.top + dot.bottom) / 2 - (last.top + last.bottom) / 2) > last.height * .6) bad.push(`${who}: the round button stands alone on a line`); if (dot.left < 8 || dot.right > W - 8) bad.push(`${who}: the round button is at ${Math.round(dot.left)}..${Math.round(dot.right)}`); }
    const v = r.view, k = r.k / d;
    if (r.talk) { const [a, b, w, h, K] = r.shell, q = [(a - w / 2 - v.L) * k, (b - h / 2 - v.T) * k, (a + w / 2 - v.L) * k, (b + h / 2 - v.T) * k], e = 6 * K * k; if (q[0] < e || q[2] > W - e || q[1] < (phone ? pill.bottom : e) + e || q[3] > o.height - e) bad.push(`${who}: the balloon is at ${q.map(Math.round)} of ${W} x ${Math.round(o.height)}`); if (phone && (r.film.top - v.T) * k < q[3]) bad.push(`${who}: the balloon covers the one who speaks`); continue; } if (mine) continue;
    c.width = o.width * z; c.height = o.height * z; const bs = $$('.say h1,.say h2,.say p,.say .store', el).map(e => (e.matches('.store') ? e.getBoundingClientRect() : box(e))); let hits = 0, all = 0, first = -1;
    for (let p = 0; p < r.film.len; p += 3) { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.setTransform(k * z, 0, 0, k * z, -v.L * k * z, -v.T * k * z); r.film.draw(new Page(x, p, v), p, t); all++; let n = 0;
      for (const b of bs) { const q = x.getImageData((b.left - o.left) * z, (b.top - o.top) * z, Math.max(1, b.width * z), Math.max(1, b.height * z)).data; for (let i = 3; i < q.length; i += 4) if (q[i] > 60) n++; } if (n > 8) { hits++; if (first < 0) first = p; } }
    if (hits > all / 6) bad.push(`${who}: drawing under the words on ${hits}/${all} pages, first ${first}`); }
  if (L) { L.mine = false; L.el.textContent = L.text = L.texts[0]; r.changed(); r.fit(); } };'''
SMALL = "if (document.documentElement.scrollWidth > innerWidth) bad.push('the page is ' + document.documentElement.scrollWidth + ' wide'); for (const e of $$('body > .store, footer *, .cap')) { const b = box(e); if (b.width && (b.left < 0 || b.right > innerWidth + 1)) bad.push(`${e.tagName} \"${e.textContent.slice(0, 24)}\" leaves the screen`); }"
HOME = HELP + "(() => { const bad = []; " + SMALL + r''' for (const r of reels) look(r, bad);
  const names = $$('.cap a'); if (names.length !== 8) bad.push(names.length + ' film titles with a link, not 8');
  for (const r of reels) { r.el.scrollIntoView({ behavior: 'instant' }); const a = r.el.querySelector('.cap a'); if (a) { hit(a, bad, a.textContent); if (a.getBoundingClientRect().height < 40) bad.push(`"${a.textContent}" is too small to tap`); } if (r.dot) hit(r.dot, bad, r.name + ', round button'); if (r.line) hit(r.line.el, bad, r.name + ', its words'); }
  hit(document.querySelector('#snd'), bad, 'sound button'); scrollTo(0, 0); return bad; })()'''
FILM = HELP + "(() => { const bad = []; " + SMALL + r''' look(reels[0], bad); hit(reels[0].dot, bad, 'round button'); hit(document.querySelector('#snd'), bad, 'sound button');
  for (const e of $$('.cap h1,.story,.more h2 a,.more span')) { const b = box(e), o = e.parentElement.getBoundingClientRect(); cut(e, bad, e.className || e.tagName); if (b.width && (b.left < o.left - 1 || b.right > o.right + 1)) bad.push(`${e.tagName} "${e.textContent.slice(0, 24)}" leaves its place`); }
  if ($$('.more li').length !== 7) bad.push($$('.more li').length + ' other films, not 7');
  return [bad, document.documentElement.lang, document.title, document.querySelector('.cap h1').textContent, document.querySelector('.story').textContent, reels[0].line.texts, document.querySelector('.more h2').textContent]; })()'''
# The sheet of the vertical video: a told film's sentence as setSentence breaks it, a spoken one in the film's own balloon (its words measured where they are written).
SHEETS = r'''(async () => { const bad = [], css = getComputedStyle(document.documentElement), get = k => css.getPropertyValue(k), cv = document.createElement('canvas'); cv.width = SHEET.W; cv.height = SHEET.H; const x = cv.getContext('2d', { willReadFrequently: true }), rtl = document.documentElement.dir === 'rtl';
  for (const r of reels) if (r.line) for (const t0 of r.line.texts) { const t = t0.replace('\n', ' '), who = `video of ${r.name} "${t.slice(0, 40)}"`; await Promise.all([lettersReady(t), document.fonts.load(`${get('--hw')} 100px ${get('--head')}`, t)]);
    if (!r.film.page) { const s = setSentence(t); if (s.width > SHEET.W - 2 * SHEET.X + 1 || s.z < 46) bad.push(`${who}: ${Math.round(s.width)} wide, letters ${Math.round(s.z)}`);
      const foot = SHEET.HEAD + s.lines.length * s.z * s.lead, set = { ...s, lines: [] }, a = rtl ? SHEET.W - SHEET.X - s.width : SHEET.X; let hits = 0, all = 0; const paper = (() => { x.fillStyle = r.film.paper; x.setTransform(1, 0, 0, 1, 0, 0); x.fillRect(0, 0, 1, 1); return x.getImageData(0, 0, 1, 1).data; })();
      for (let p = 0; p < r.film.len; p += 5) { drawSheet(x, r.film, p, t, { ...set, lines: Object.assign([], { length: 0 }) }); all++; const q = x.getImageData(a, SHEET.HEAD, s.width, foot - SHEET.HEAD).data; let n = 0; for (let i = 0; i < q.length; i += 4 * 97) if (Math.abs(q[i] - paper[0]) + Math.abs(q[i + 1] - paper[1]) + Math.abs(q[i + 2] - paper[2]) > 90) n++; if (n > q.length / 4 / 97 * .02) hits++; }
      if (hits > all / 4) bad.push(`${who}: drawing under the words on ${hits}/${all} pages`); }
    else { const was = Page.prototype.shell, q = []; Page.prototype.shell = function (a, b, w, h, to, K) { q.push([a - w / 2, b - h / 2, a + w / 2, b + h / 2, K]); return was.apply(this, arguments); }; for (let p = 0; p < r.film.len; p += 6) drawSheet(x, r.film, p, t, null); Page.prototype.shell = was;
      const K = SHEET.K, T = SHEET.GROUND - r.film.foot * K; for (const [a, b, c, d] of q) if ((a + SHEET.SIDE) * K < 20 || (c + SHEET.SIDE) * K > SHEET.W - 20 || b * K + T < SHEET.TOP + 92) { bad.push(`${who}: the balloon is at ${[(a + SHEET.SIDE) * K, b * K + T, (c + SHEET.SIDE) * K, d * K + T].map(Math.round)}`); break; }
      if (!q.length) bad.push(`${who}: no balloon`); } }
  return bad; })()'''
TEXTS = "JSON.stringify([document.title,document.documentElement.lang,document.documentElement.dir,...[...document.querySelectorAll('h1,h2,p,.cap a,footer a')].map(e=>e.textContent),...reels.flatMap(r=>r.line?r.line.texts:[]),...[...document.querySelectorAll('[aria-label]')].map(e=>e.getAttribute('aria-label')),getComputedStyle(document.querySelector('h1')).font,getComputedStyle(document.querySelector('h2')).font])"
STOP = "reels.forEach(r=>{r.tick=()=>{};if(r.line)r.line.next=()=>{}});"
browser = lambda lang: {'en': 'en-US'}.get(lang, lang)


def home(c, lang, w, h):
    t = c.tab(w, h, lang='en-US'); t.go(P.place(lang), .3); out = [f'{lang} {w}: {b}' for b in t.js(HOME) + t.errors]; t.close(); return out


def words(c, lang):
    """/ on a browser of this language = the language's address; and its sentences on the sheet of the video."""
    t = c.tab(*SIZES[0], lang='en-US'); t.go(P.place(lang), .1); here = json.loads(t.js(STOP + TEXTS)); out = [f'{lang}: {b}' for b in t.js(SHEETS) + t.errors]; t.close()
    s = c.tab(*SIZES[0], lang=browser(lang)); s.go('/', .1); there = json.loads(s.js(STOP + TEXTS)); s.close()
    if here != there: out.append(f'{lang}: / in this language differs from {P.place(lang)}: ' + str([(x, y) for x, y in zip(here, there) if x != y][:4]))
    return out


def films(c, lang, size):
    """The films' own pages, on a browser of this language."""
    out, w, t = [], P.WORDS[lang], c.tab(*size, lang=browser(lang))
    for k, slug, name, story, _ in P.FILMS + P.NOTES:
        t.go(f'/movies/{slug}/', .1); bad, l, title, h1, p, texts, all_ = t.js(FILM); mine = [w[P.SCREEN[k][1]], *w['c' + k[0].upper() + k[1:]]]
        if (l, h1, p, all_) != (lang, w[name], w[story], w['h1']) or title != w[name] + ' · iFlipbook' and lang != 'en' or [re.sub(r'\s', '', x) for x in texts] != [re.sub(r'\s', '', x) for x in mine]: bad.append(f'says {l}, {title}, {h1}, {p}, {all_}, {texts}')
        out += [f'{lang} {size[0]} /movies/{slug}/: {b}' for b in bad + t.errors]
    t.close(); return out


# A browser that says it has every encoder; the ones DEAD names take pictures and give nothing back.
DEAD = r'''{const V=window.VideoEncoder,DEAD=/^avc1\.64/;window.VideoEncoder=class{constructor(o){this.o=o;this.q=0;this.state='unconfigured'}configure(c){this.state='configured';if(DEAD.test(c.codec)){this.dead=1;return}this.v=new V(this.o);this.v.configure(c)}
encode(f,x){if(this.dead)this.q++;else this.v.encode(f,x)}get encodeQueueSize(){return this.dead?this.q:this.v.encodeQueueSize}flush(){return this.dead?new Promise(()=>{}):this.v.flush()}close(){this.state='closed';this.v?.close()}static isConfigSupported(c){return V.isConfigSupported(c)}}}'''


def made(c, dead=False):
    """One video from a tap on the round button, as a visitor of a computer gets it; and the words on the drawing page's GIF."""
    t = c.tab(1024, 768)
    if dead: t.call('Page.addScriptToEvaluateOnNewDocument', source=DEAD)
    t.go('/movies/night-owl/', .5)
    name, size, kind, n, told = t.js("""(async()=>{let got;const click=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){this.download?got=[this.download,this.href]:click.call(this)};const r=reels[0];r.line.el.focus();document.execCommand('insertText',false,'One video, please.');r.dot.click();
      for(let i=0;i<600&&!got;i++)await new Promise(q=>setTimeout(q,100));HTMLAnchorElement.prototype.click=click;if(!got)return[null,0,'',0,[]];const b=await(await fetch(got[1])).arrayBuffer(),s=new TextDecoder('latin1').decode(b);await new Promise(q=>setTimeout(q,300));return[got[0],b.byteLength,s.slice(4,8),(s.match(/mp4a|avc1/g)||[]).length,__told.map(e=>e.name||e.event||JSON.stringify(e))]})()""")
    out = [] if name == 'iFlipbook.mp4' and size > 2e5 and kind == 'ftyp' and n >= 2 else [f'the video of a tap{" with a dead encoder" if dead else ""}: {name}, {size} bytes, {kind}, {n} tracks']
    t.close(); return out


def files():
    out, n = [], 0
    for f in sorted(glob.glob('**/*.html', recursive=True)):
        if f.startswith(('tools/', 'google')): continue
        s = open(f).read(); n += 1; forward = 'http-equiv="refresh"' in s
        for u in set(re.findall(r'(?:href|src|poster)="(/[^"/][^"]*|/)"', s) + re.findall(r'"https://iflipbook\.com(/[^"]*\.(?:mp4|jpg|png|webp))"', s)):
            p = html.unescape(u).split('?')[0].split('#')[0].lstrip('/'); p = p + 'index.html' if p == '' or p.endswith('/') else p
            if not os.path.isfile(p): out.append(f'{f}: {u} does not exist')
        for u in set(re.findall(r'href="(https://apps\.apple\.com/[^"]*)"', s)):
            if 'pt=127703987&amp;ct=web-if-' not in u or '&amp;mt=8' not in u: out.append(f'{f}: store link {u}')
        if not forward and f not in ('404.html',):
            for need in ('<title>', 'name="description"', 'rel="canonical"', 'cloudflareinsights', '<h1'):
                if need not in s: out.append(f'{f}: no {need}')
    for u in re.findall(r'<loc>https://iflipbook.com/(.*?)</loc>', open('sitemap.xml').read()):
        if not os.path.isfile(u + 'index.html'): out.append(f'sitemap: /{u} does not exist')
    for f in glob.glob('movies/*.js') + glob.glob('draw/*.js'):
        for b in re.findall(r'(?:fillText\(\s*|download\s*=\s*|File\(\[[^\]]*\],\s*)["\'`]([^"\'`]*)', open(f).read()):
            if re.search(r'iflipbook', b, re.I) and 'iFlipbook' not in b or '.com' in b: out.append(f'{f}: a saved file says "{b}"')
    return out, n


if __name__ == '__main__':
    os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); langs = sys.argv[1:] or list(P.LANGS); t0 = time.time(); bad, n = files()
    with Chrome() as c, ThreadPoolExecutor(int(os.environ.get('TABS', 5))) as pool:
        jobs = [pool.submit(made, c), pool.submit(made, c, True)] + [pool.submit(f, c, *a) for l in langs for f, a in [(words, (l,))] + [(home, (l, *s)) for s in SIZES] + [(films, (l, s)) for s in (SIZES[0], SIZES[2])]]
        for j in jobs: bad += j.result()
    print('\n'.join(bad)); print(f'{"FAIL " + str(len(bad)) if bad else "PASS"}: home in {len(langs)} languages at {len(SIZES)} sizes, {len(P.PAGE)} film pages at 2, 24 sentences a language on screen and in the video, 2 videos made, {n} files, {time.time() - t0:.0f} s'); sys.exit(bool(bad))
