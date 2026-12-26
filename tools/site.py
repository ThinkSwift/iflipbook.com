#!/usr/bin/env python3
"""iflipbook.com: the home of micro movies (founder 2026-12-23, RDM-if-web-micro-movies). Python only, no install.

  python3 tools/site.py        # writes the home in 20 languages, a page per film, Support, Privacy, 404, the forwarding pages, sitemap.xml

Words of the home: tools/words.json. Text of Support, Privacy and 404: tools/text/. Look: movies/site.css. The films: movies/films.js.
Pictures and videos of the films' pages: tools/film export (run it after a film changes, then this file).
The ways out of the site: the App Store and CoordiGo's banner above the footer. The store links carry Apple's provider token, and ct says home or film page.
"""
import html, json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT)
ORIGIN, CSS_V = 'https://iflipbook.com', '4'
PUBLISHED = '2026-12-23'   # the day the films went up: set it when the site goes live
esc = lambda s: html.escape(s, quote=True)
store_url = lambda ct: f'https://apps.apple.com/app/apple-store/id6759637879?pt=127703987&amp;ct={ct}&amp;mt=8'

# language: folder, heading typeface and weight, balloon typeface and weight, size of h1 and of h2, line height, h2 as a share of the window (5 where nothing is said).
# The sizes keep long words inside their half of the page (tools/check.py measures).
AV, NU = ('Averia Serif Libre', 700), ('Nunito', 800)
VO = ('Vollkorn', 700)
LANGS = {
    'en': ('', AV, NU, 1, 1, 1.04, 4.4), 'de': ('de', AV, NU, 1, .9, 1.06), 'fr': ('fr', AV, NU, 1, .9, 1.06),
    'es': ('es', AV, NU, .95, .92, 1.06), 'es-MX': ('es-mx', AV, NU, .95, .92, 1.06, 4.6), 'it': ('it', AV, NU, .69, .92, 1.06),
    'pt-BR': ('pt-br', AV, NU, .93, .92, 1.06), 'nl': ('nl', AV, NU, .72, .9, 1.06), 'sv': ('sv', AV, NU, .88, .92, 1.06),
    'id': ('id', AV, NU, 1, .92, 1.06), 'tr': ('tr', VO, NU, .92, .9, 1.08), 'vi': ('vi', VO, NU, .92, .88, 1.16),
    'ru': ('ru', VO, NU, .8, .84, 1.1), 'th': ('th', ('Noto Serif Thai', 700), ('Mitr', 600), .76, .8, 1.36),
    'hi': ('hi', ('Noto Serif Devanagari', 700), ('Baloo 2', 800), .76, .8, 1.32), 'ar': ('ar', ('El Messiri', 700), ('Baloo Bhaijaan 2', 800), .82, .88, 1.28),
    'ja': ('ja', ('Zen Antique Soft', 400), ('M PLUS Rounded 1c', 800), .58, .78, 1.26), 'ko': ('ko', ('Gowun Batang', 700), ('Nanum Gothic', 800), .82, .86, 1.24),
    'zh-Hans': ('zh-hans', ('Noto Serif SC', 700), ('Noto Sans SC', 800), .84, .84, 1.22), 'zh-Hant': ('zh-hant', ('Noto Serif TC', 700), ('Noto Sans TC', 800), .84, .84, 1.22),
}
WORDS = json.load(open('tools/words.json')); assert set(WORDS) == set(LANGS)
place = lambda l: '/' + (LANGS[l][0] + '/' if LANGS[l][0] else '')

# key in films.js, folder of its page, what the page says under its name. Its story in one sentence is the word a<Key> of words.json.
FILMS = [('summer', 'summer-love', 'nSummer', 'aSummer', 82), ('hug', 'first-hug', 'nHug', 'aHug', 54),
         ('returns', 'return-policy', 'nReturns', 'aReturns', 92), ('step', 'one-small-step-behind', 'nStep', 'aStep', 80)]
NOTES = [('snail', 'snail-mail', 'nSnail', 'aSnail', 40), ('owl', 'night-owl', 'nOwl', 'aOwl', 40),
         ('ghost', 'ghosted', 'nGhost', 'aGhost', 36), ('cake', 'one-more-candle', 'nCake', 'aCake', 32)]
SRC = open('movies/films.js').read()
def film(k): m = re.search(rf"\n  {k}: \{{.*?paper: '(#\w+)', len: (\d+)", SRC, re.S); return m[1], int(m[2])
# How a film's screen is laid out (movies/site.css: talk = the one in it says the sentence, in a balloon) and which of the words is its sentence.
SCREEN = {'summer': ('', 'sub'), 'hug': ('left', 'hug'), 'returns': ('dark', 'returns'), 'step': ('left', 'step'),
          'snail': ('talk left', 'wSnail'), 'ghost': ('talk', 'wGhost'), 'owl': ('talk dark', 'wOwl'), 'cake': ('talk left', 'wCake')}
for k, *_, n in FILMS + NOTES: assert film(k)[1] == n, f'{k}: films.js has {film(k)[1]} pages, tools/site.py {n}'
for k, slug, *_ in NOTES: assert re.search(rf"\n  {k}: \{{ page: '{slug}',", SRC), f'{k}: films.js names another page than /movies/{slug}/'
PAGE = {name: slug for _, slug, name, *_ in FILMS + NOTES}
DARK = '#6b73a8'


def fonts(lang):
    """The typefaces of one language, as one Google Fonts address (weights of one family together)."""
    fam = {}
    for f, w in ((LANGS[lang][1]), (LANGS[lang][2]), ('Inter', 400), ('Inter', 600)): fam.setdefault(f, set()).add(w)
    return 'https://fonts.googleapis.com/css2?' + '&'.join('family=' + f.replace(' ', '+') + ':wght@' + ';'.join(map(str, sorted(w))) for f, w in fam.items()) + '&display=swap'


def style(lang):
    _, (hf, hw), (bf, _), k1, k2, lh, *w2 = LANGS[lang]
    return {'--head': f'"{hf}"', '--hw': hw, '--talk': f'"{bf}"', '--tw': LANGS[lang][2][1], '--k1': k1, '--k2': k2, '--w2': f'{(w2 or [5])[0]}vw', '--lh': lh}


def words(lang):
    """What the page's scripts need (window.W), without what only the HTML needs."""
    return {**{k: v for k, v in WORDS[lang].items() if k != 'desc'}, 'balloon': {'family': f'"{LANGS[lang][2][0]}"', 'weight': LANGS[lang][2][1]}}


js = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
ORG = {'@type': 'Organization', '@id': 'https://swiftian.com/#org', 'name': 'Swiftian Inc.', 'url': 'https://swiftian.com/', 'logo': 'https://swiftian.com/apple-touch-icon.png'}
APP = {'@type': 'SoftwareApplication', '@id': ORIGIN + '/#app', 'name': 'iFlipbook', 'alternateName': 'iFlipbook: GIF Animation Maker', 'url': 'https://apps.apple.com/app/id6759637879', 'sameAs': [ORIGIN + '/', 'https://www.pinterest.com/iflipbook/'],
       'image': ORIGIN + '/apple-touch-icon.png', 'operatingSystem': 'iOS, iPadOS, macOS, watchOS', 'applicationCategory': 'DesignApplication', 'description': 'Draw a flipbook frame by frame and watch it move.', 'author': {'@id': ORG['@id']}}
SITE = {'@type': 'WebSite', '@id': ORIGIN + '/#site', 'name': 'iFlipbook', 'alternateName': ['iflipbook.com', 'iFlipbook: GIF Animation Maker'], 'url': ORIGIN + '/', 'publisher': {'@id': ORG['@id']}}


def head(title, desc, path, lang='en', ld=None, image='/movies/og.jpg', color='#fffefa', extra='', index=True):
    url = ORIGIN + path
    return f'''<!DOCTYPE html>
<html lang="{lang}"{' dir="rtl"' if lang == 'ar' else ''}{extra}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{esc(title)}</title>
''' + (f'''<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="iFlipbook">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:image" content="{ORIGIN}{image}">
<meta name="twitter:card" content="summary_large_image">
''' if index else '<meta name="robots" content="noindex">\n') + f'''<meta name="theme-color" content="{color}">
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16.png?v=20261108">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png?v=20261108">
<link rel="icon" type="image/png" sizes="48x48" href="/favicon-48.png?v=20261108">
<link rel="apple-touch-icon" href="/apple-touch-icon.png?v=20261108">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link id="fonts" href="{esc(fonts(lang))}" rel="stylesheet">
<link rel="stylesheet" href="/movies/site.css?v={CSS_V}">
''' + (f'<script type="application/ld+json">{js({"@context": "https://schema.org", "@graph": ld})}</script>\n' if ld else '')


BEACON = '''<script type="module" src="/js/track.js"></script>
<script type="module" src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "19910af39e1b43edb0af1b9e65939b36"}'></script>
</body>
</html>
'''
scripts = ''.join(f'<script src="/movies/{f}.js?v={CSS_V}"></script>' for f in ('puppets', 'engine', 'films', 'video', 'page')) + '\n'
store = lambda ct, at, label='iFlipbook on the App Store', w='': f'<a class="store" href="{store_url(ct)}" data-at="{at}"{w} aria-label="{esc(label)}">iFlipbook</a>'
def partner(w, t):
    """The way to the one other site: CoordiGo, whose own banner leads here (founder 2026-12-26, RDM-web-two-pairs-and-ga-home). Its picture is the first one of coordigo.com."""
    return f'<a class="partner" href="https://coordigo.com/"><span><b>CoordiGo</b><span{t("coDraw")}>{esc(w["coDraw"])}</span><br><span{t("coStitch")}>{esc(w["coStitch"])}</span></span></a>\n'


def footer(w=None, t=lambda k: ''):   # a text page has no banner
    banner, w = partner(w, t) if w else '', w or WORDS['en']
    return banner + f'<footer><span><bdi dir="ltr">© 2026 Swiftian Inc.</bdi></span><a href="/support/"{t("support")}>{esc(w["support"])}</a><a href="/privacy/"{t("privacy")}>{esc(w["privacy"])}</a></footer>\n'


def line(w, key, t, a):
    """The sentence of a film: whoever is here writes over it, and the round button after it makes a video of the screen (movies/page.js, movies/video.js)."""
    return (f'<span class="line"{t(key)}>{esc(w[key])}</span><button class="dot" type="button" aria-label="{esc(w["share"])}"{a("share")}><svg viewBox="0 0 24 24" aria-hidden="true">'
            '<path class="up" d="M12 14.4V3.6M7.9 7.6 12 3.5l4.1 4.1M8.2 10.4H5.7v9.9h12.6v-9.9h-2.5"/><path class="ok" d="m5.2 12.6 4.6 4.6 9-9.8"/></svg></button>')


def reel(w, k, story, name, inside, a, cls=''):
    """One film on one screen; name: what stands in its corner beside the number of the page."""
    slug = {q: s for q, s, *_ in FILMS + NOTES}; data = f'data-{"note" if k in {q for q, *_ in NOTES} else "film"}="{k}"' + (f' data-slug="{slug[k]}"' if k in slug else '')
    return (f'<section class="{" ".join(["reel", *cls.split()])}" {data} style="--bg:{film(k)[0]}"><canvas role="img" aria-label="{esc(w[story])}"{a(story)}></canvas>\n<div class="say">{inside}</div><div class="cap">{name}<i></i></div></section>\n')


def sound(w, a):
    return (f'<button class="snd" id="snd" type="button" aria-pressed="false" aria-label="{esc(w["sound"])}"{a("sound")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 9.4v5.4h3.7l5 4.2V5.1l-5 4.3z"/>'
            '<path class="wv" d="M15.6 9.2c1.2 1.6 1.2 4 0 5.7M18.4 6.6c2.7 3 2.6 7.8 0 10.8"/><path class="no" d="M16 9.6l5 5M21 9.6l-5 5"/></svg></button>\n')


SWAP = '''<script src="/movies/words.js?v=%s"></script>
<script>
(function () {   // the visitor's own language on the English address; /ko/, /ja/ ... are the same home for search
  var H = window.WORDS, L = '';
  (navigator.languages || [navigator.language || 'en']).some(function (raw) {
    var l = raw.toLowerCase(), p = l.split('-')[0];
    p = p === 'zh' ? (/hant|tw|hk|mo/.test(l) ? 'zh-Hant' : 'zh-Hans') : p === 'pt' ? 'pt-BR' : p === 'es' ? (/^es(-es)?$/.test(l) ? 'es' : 'es-MX') : p === 'in' ? 'id' : p;
    if (p === 'en' || H[p]) { L = p; return true; }
  });
  if (!H[L]) return;
  var root = document.documentElement, w = window.W = H[L], k;
  root.lang = L; if (L === 'ar') root.dir = 'rtl'; document.title = TITLE; document.getElementById('fonts').href = w.fonts;
  for (k in w.style) root.style.setProperty(k, w.style[k]);
  document.querySelectorAll('[data-w]').forEach(function (e) { e.textContent = w[e.dataset.w]; });
  document.querySelectorAll('[data-wa]').forEach(function (e) { e.setAttribute(e.tagName === 'IMG' ? 'alt' : 'aria-label', w[e.dataset.wa]); });
})();
</script>
''' % CSS_V
swapped = lambda title: SWAP.replace('TITLE', title)   # title: in the script's words, w is the language


def home(lang):
    w, path = WORDS[lang], place(lang); swap = lang == 'en'
    t = (lambda k: f' data-w="{k}"') if swap else (lambda k: ''); a = (lambda k: f' data-wa="{k}"') if swap else (lambda k: '')
    links = ''.join(f'<link rel="alternate" hreflang="{l}" href="{ORIGIN}{place(l)}">\n' for l in LANGS) + f'<link rel="alternate" hreflang="x-default" href="{ORIGIN}/">\n'
    FILM = {k: (name, story) for k, _, name, story, _ in FILMS + NOTES}; title = lambda k: f'<a href="/movies/{PAGE[k]}/"{t(k)}>{esc(w[k])}</a>'   # the film's name opens its own page (founder 2026-12-23)
    def show(k, inside=None): (name, story), (cls, key) = FILM[k], SCREEN[k]; return reel(w, k, story, title(name), inside or f'<h2>{line(w, key, t, a)}</h2>', a, cls)
    css = ';'.join(f"{k}:{v}" for k, v in style(lang).items())
    return (head('iFlipbook · ' + w['title'], w['desc'], path, lang, [SITE, APP, ORG], color=film('summer')[0], extra=f' class="home" style="{esc(css)}"').replace('<meta name="theme-color"', '<meta name="p:domain_verify" content="e4f471b21502cc7a141765b9565e6476">\n' + links + '<meta name="theme-color"', 1)
            + '</head>\n<body>\n<!-- made by tools/site.py -->\n' + store('web-if-home', 'top', w['store'], a('store')) + '\n' + sound(w, a) + '<main>\n'
            + show('summer', f'<h1{t("h1")}>{esc(w["h1"])}</h1><p class="tag">{line(w, "sub", t, a)}</p>') + ''.join(show(k) for k in ('hug', 'returns', 'snail', 'ghost', 'step', 'owl', 'cake'))
            + reel(w, 'yours', 'aYours', '', f'<h2{t("yours")}>{esc(w["yours"])}</h2><p{t("yoursP")}>{esc(w["yoursP"])}</p>' + store('web-if-home', 'end', w['store'], a('store')), a, 'end')
            + '</main>\n' + footer(w, t) + f'<script>window.W={js(words(lang))}</script>\n' + (swapped("'iFlipbook · ' + w.title") if swap else '') + scripts + BEACON)


def movie(k, slug, name, story, n):
    """A film's own page: its screen as on the home, then its story and the other films. In English for search, in the visitor's language on the screen."""
    t, a = (lambda k: f' data-w="{k}"'), (lambda k: f' data-wa="{k}"'); w, paper = WORDS['en'], film(k)[0]; secs = round(n / 8); path = f'/movies/{slug}/'; base = path + slug; cls, key = SCREEN[k]
    title = f'{w[name]}: a {secs}-second flipbook animation with your words'
    desc = w[story] + ' Write your own words over it and send it as a video.'
    ld = [{'@type': 'VideoObject', 'name': w[name], 'description': desc, 'thumbnailUrl': [f'{ORIGIN}{base}.jpg'], 'uploadDate': PUBLISHED + 'T00:00:00+09:00', 'duration': f'PT{secs}S', 'contentUrl': f'{ORIGIN}{base}.mp4', 'url': ORIGIN + path, 'publisher': {'@id': ORG['@id']}}, ORG]
    others = ''.join(f'<li><a href="/movies/{s}/"><img src="/movies/{s}/small.webp" width="256" height="256" loading="lazy" alt=""><span{t(m)}>{esc(w[m])}</span></a></li>' for q, s, m, *_ in FILMS + NOTES if q != k)
    return (head(title, desc, path, ld=ld, image=base + '.jpg', color=paper) + '</head>\n<body' + (' class="night"' if paper == DARK else '') + '>\n<!-- made by tools/site.py -->\n' + store('web-if-movie', slug, w['store'], a('store')) + '\n' + sound(w, a)
            + '<main>\n' + reel(w, k, story, f'<h1{t(name)}>{esc(w[name])}</h1>', f'<h2>{line(w, key, t, a)}</h2>', a, cls)
            + f'<section class="more"><p class="story"{t(story)}>{esc(w[story])}</p><h2><a href="/"{t("h1")}>{esc(w["h1"])}</a></h2><ul>{others}</ul></section>\n</main>\n' + footer(w, t)
            + f'<script>window.W={js(words("en"))}</script>\n' + swapped(f"w.{name} + ' · iFlipbook'") + scripts + BEACON)


def text(name, path, title, desc, index=True):
    return head(title, desc, path, extra='', index=index) + '</head>\n<body>\n<!-- made by tools/site.py from tools/text/ -->\n' + store('web-if-home', name) + f'\n<main class="text">\n{open(f"tools/text/{name}.html").read().strip()}\n</main>\n' + footer() + BEACON


def forward(to='/'):
    """GitHub Pages cannot answer 301: a page that sends the visitor on and names the home as the real address."""
    return f'<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><title>iFlipbook</title><link rel="canonical" href="{ORIGIN}{to}"><meta http-equiv="refresh" content="0; url={to}"></head><body><a href="{to}">iFlipbook</a></body></html>\n'


def write(path, s):
    if path.endswith('/'): path += 'index.html'
    path = path.lstrip('/'); os.makedirs(os.path.dirname(path) or '.', exist_ok=True); open(path, 'w').write(s)


if __name__ == '__main__':
    for l in LANGS: write(place(l), home(l))
    write('movies/words.js', "// The home in the visitor's language (tools/site.py)\nwindow.WORDS=" + js({l: {**words(l), 'fonts': fonts(l), 'style': style(l)} for l in LANGS if l != 'en'}) + ';\n')
    for f in FILMS + NOTES: write(f'/movies/{f[1]}/', movie(*f))
    write('/support/', text('support', '/support/', 'Support for iFlipbook', 'Help with iFlipbook: write to us, and answers to common questions about Pro, iCloud and refunds.'))
    write('/privacy/', text('privacy', '/privacy/', 'Privacy Policy of iFlipbook', 'What iFlipbook keeps on your device, what leaves it and when, and how to have it deleted.'))
    write('404.html', text('404', '/404.html', 'Not found · iFlipbook', '', index=False)); write('privacy.html', forward('/privacy/'))
    old = [d for d, _, _ in os.walk('gallery') if d != 'gallery/img'] + ['postcards']
    for d in old: write(f'/{d}/', forward())
    pages = [place(l) for l in LANGS] + [f'/movies/{f[1]}/' for f in FILMS + NOTES] + ['/support/', '/privacy/', '/draw/']
    write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f'  <url><loc>{ORIGIN}{p}</loc></url>\n' for p in pages) + '</urlset>\n')
    print(f'{len(LANGS)} languages, {len(FILMS + NOTES)} films, {len(old)} forwarding pages, {len(pages)} addresses in the sitemap')
