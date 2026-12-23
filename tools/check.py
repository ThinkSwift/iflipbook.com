#!/usr/bin/env python3
"""Every page as a visitor sees it, before it goes out.   python3 tools/check.py [ko ja ...]   (about a minute; no argument = everything)

home, each language, phone (upright and on its side) / tablet / desktop: every film's title can be tapped and opens its page, no script error, nothing wider than the screen, no heading or button wider than its place, the ready-made words whole in their field, words and
film apart (drawing under the words on more than a sixth of a film's pages), every word swapped in on the English address.
film pages, each language, phone and desktop: name, story and title in that language, no word cut, nothing outside its place.
site: every link and file on every page exists, one store link form, title, description and address on each page."""
import glob, html, importlib.util, json, os, re, sys, time
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location('pages', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'site.py')); P = importlib.util.module_from_spec(spec); spec.loader.exec_module(P)
from chrome import Chrome
SIZES = [(1440, 900), (1024, 768), (390, 844), (360, 640), (844, 390)]

CUT = r'''for (const e of document.querySelectorAll('h1,h2')) { const n = e.firstChild, one = !/ja|zh|th/.test(document.documentElement.lang) || e.tagName === 'H1'; let at = 0; if (one) for (const w of n.data.split(/[ -]/)) { const g = document.createRange(); g.setStart(n, at); g.setEnd(n, at + w.length); if (g.getClientRects().length > 1) bad.push(`"${w}" is cut over two lines`); at += w.length + 1; } }'''

LOOK = r'''(() => { const bad = [], W = innerWidth, name = r => r.name;
  if (document.documentElement.scrollWidth > W) bad.push('page is ' + document.documentElement.scrollWidth + ' wide');
  for (const e of document.querySelectorAll('.say > *, .words > *, .store, footer *, .cap')) { const g = document.createRange(); g.selectNodeContents(e); const b = (e.tagName === 'INPUT' ? e : g).getBoundingClientRect(), o = e.parentElement.getBoundingClientRect();
    if (b.width && (b.left < -1 || b.right > W + 1 || (/^H/.test(e.tagName) && (b.left < o.left - 1 || b.right > o.right + 1)))) bad.push(`${e.tagName} "${e.textContent.slice(0, 24)}" ${Math.round(b.left)}..${Math.round(b.right)} in ${Math.round(o.left)}..${Math.round(o.right)}`); }
  CUT
  const f = document.querySelector('#line'), s = getComputedStyle(f), m = document.createElement('canvas').getContext('2d'), room = f.offsetWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight); m.font = s.font;
  if (W >= 390) for (const k of ['wSnail', 'wOwl', 'wGhost', 'wCake']) { const n = Math.ceil(m.measureText(window.W[k]).width); if (n > room) bad.push(`"${window.W[k]}" needs ${n} of the ${Math.floor(room)} in its field`); }
  const go = document.querySelector('#go'); if (go.scrollWidth > go.clientWidth + 1) bad.push('Send button');
  const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), z = .25;
  for (const r of reels) { const S = r.el.getBoundingClientRect(), v = r.view, k = r.k / Math.min(2, devicePixelRatio) * z; c.width = S.width * z; c.height = S.height * z; let hit = 0, all = 0, first = -1;
    const boxes = [...r.el.querySelectorAll('h1,h2,.say p,.pick,.words,.say .store')].map(e => { const g = document.createRange(); g.selectNodeContents(e); return (/^(H|P)/.test(e.tagName) ? g : e).getBoundingClientRect(); });
    for (const b of boxes) if (b.bottom > S.bottom - 4) bad.push(`${name(r)}: words end below the section`);
    for (let p = 0; p < r.film.len; p += 2) { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.setTransform(k, 0, 0, k, -v.L * k, -v.T * k); r.film.draw(new Page(x, p, v), p, r.film.words); all++;
      let n = 0; for (const b of boxes) { const d = x.getImageData((b.left - S.left) * z, (b.top - S.top) * z, Math.max(1, b.width * z), Math.max(1, b.height * z)).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 60) n++; } if (n > 12) { hit++; if (first < 0) first = p; } }
    if (hit > all / 6) bad.push(`${name(r)}: drawing under the words on ${hit}/${all} pages, first ${first}`); }
  return bad; })()'''.replace('CUT', CUT)
# A tap in the middle of each film's title, and of everything near it, lands there; the four short films change the title's address with its name.
TAPS = r'''(() => { const bad = [], hit = e => { const b = e.getBoundingClientRect(), on = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); if (on !== e && !e.contains(on)) bad.push(`a tap on "${e.textContent || e.ariaLabel || e.id}" lands on ${on ? on.tagName + '.' + on.className : 'nothing'}`); };
  const names = document.querySelectorAll('.cap a'); if (names.length !== 5) bad.push(names.length + ' film titles with a link, not 5');
  for (const a of names) { a.closest('section').scrollIntoView({ behavior: 'instant' }); hit(a); if (a.getBoundingClientRect().height < 44) bad.push(`"${a.textContent}" is too small to tap`); }
  const own = document.querySelector('[data-note]'); for (const e of own.querySelectorAll('#pick button, .words > *')) hit(e);
  for (const b of own.querySelectorAll('#pick button')) { b.click(); const a = own.querySelector('.cap a'), n = NOTES[b.dataset.k]; if (a.getAttribute('href') !== `/movies/${n.page}/` || a.textContent !== n.name) bad.push(`${b.dataset.k}: the title says ${a.textContent}, ${a.getAttribute('href')}`); }
  own.querySelector('#pick button').click(); scrollTo(0, 0); return bad; })()'''
FILM = r'''(() => { const bad = []; if (document.documentElement.scrollWidth > innerWidth) bad.push('page is ' + document.documentElement.scrollWidth + ' wide');
  for (const e of document.querySelectorAll('.show h1, .show p, .home-link, .words > *, .more h2, .more span, footer *')) { const g = document.createRange(); g.selectNodeContents(e); const b = (e.tagName === 'INPUT' ? e : g).getBoundingClientRect(), o = e.parentElement.getBoundingClientRect(); if (b.width && (b.left < o.left - 1 || b.right > o.right + 1)) bad.push(`${e.tagName} "${e.textContent.slice(0, 24)}" leaves its place`); }
  CUT
  const own = document.querySelector('.frame[data-note]'); if (own && (getComputedStyle(own.querySelector('canvas')).visibility === 'visible') !== (document.documentElement.lang !== 'en')) bad.push('the balloon speaks another language than the page');
  return [bad, document.documentElement.lang, document.title, document.querySelector('.show h1').textContent, document.querySelector('.show p').textContent]; })()'''.replace('CUT', CUT)
TEXTS = "JSON.stringify([document.title,document.documentElement.lang,document.documentElement.dir,...[...document.querySelectorAll('h1,h2,p,.cap a,button,dialog a,footer a')].map(e=>e.textContent),...[...document.querySelectorAll('[aria-label]')].map(e=>e.getAttribute('aria-label')),getComputedStyle(document.querySelector('h1')).font,getComputedStyle(document.querySelector('h2')).font])"


def home(c, lang):
    out, t = [], c.tab(*SIZES[0], lang='en-US')
    for i, (w, h) in enumerate(SIZES):
        t.size(w, h); t.go(P.place(lang), .15 if i else .5); out += [f'{lang} {w}: {b}' for b in t.js(LOOK) + t.js(TAPS) + t.errors]
        if i == 0: here = t.js(TEXTS)
    t.close(); s = c.tab(*SIZES[0], lang={'en': 'en-US'}.get(lang, lang)); s.go('/'); there = s.js(TEXTS); s.close()
    a, b = json.loads(here), json.loads(there)
    if a != b: out.append(f'{lang}: / in this language differs from {P.place(lang)}: ' + str([(x, y) for x, y in zip(a, b) if x != y][:4]))
    return out


def films(c, lang):
    """The films' own pages, on a browser of this language."""
    out, w, t = [], P.WORDS[lang], c.tab(*SIZES[0], lang={'en': 'en-US'}.get(lang, lang))
    for size in (SIZES[0], SIZES[2]):
        t.size(*size)
        for _, slug, name, story, _ in P.FILMS + P.NOTES:
            t.go(f'/movies/{slug}/', .1); bad, l, title, h1, p = t.js(FILM)
            if (l, h1, p) != (lang, w[name], w[story]) or not title.startswith(w[name]): bad.append(f'says {l}, {title}, {h1}, {p}')
            out += [f'{lang} {size[0]} /movies/{slug}/: {b}' for b in bad + t.errors]
    t.close(); return out


def files():
    out, n = [], 0
    for f in sorted(glob.glob('**/*.html', recursive=True)):
        if f.startswith(('tools/', 'google')): continue
        s = open(f).read(); n += 1; forward = 'http-equiv="refresh"' in s
        for u in set(re.findall(r'(?:href|src|poster)="(/[^"/][^"]*|/)"', s)):
            p = html.unescape(u).split('?')[0].split('#')[0].lstrip('/'); p = p + 'index.html' if p == '' or p.endswith('/') else p
            if not os.path.isfile(p): out.append(f'{f}: {u} does not exist')
        for u in set(re.findall(r'href="(https://apps\.apple\.com/[^"]*)"', s)):
            if 'pt=127703987&amp;ct=web-if-' not in u or '&amp;mt=8' not in u: out.append(f'{f}: store link {u}')
        if not forward and f not in ('404.html',):
            for need in ('<title>', 'name="description"', 'rel="canonical"', 'cloudflareinsights', '<h1'):
                if need not in s: out.append(f'{f}: no {need}')
    for u in re.findall(r'<loc>https://iflipbook.com/(.*?)</loc>', open('sitemap.xml').read()):
        if not os.path.isfile(u + 'index.html'): out.append(f'sitemap: /{u} does not exist')
    return out, n


if __name__ == '__main__':
    langs = sys.argv[1:] or list(P.LANGS); t0 = time.time(); bad, n = files()
    with Chrome() as c, ThreadPoolExecutor(3) as pool:
        for r in pool.map(lambda l: home(c, l) + films(c, l), langs): bad += r
    print('\n'.join(bad)); print(f'{"FAIL " + str(len(bad)) if bad else "PASS"}: home in {len(langs)} languages at {len(SIZES)} sizes, {len(P.PAGE)} film pages at 2, {n} files, {time.time() - t0:.0f} s'); sys.exit(bool(bad))
