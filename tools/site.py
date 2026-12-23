#!/usr/bin/env python3
"""iflipbook.com: the home of micro movies (founder 2026-12-23, RDM-if-web-micro-movies). Python only, no install.

  python3 tools/site.py        # writes the home in 20 languages, a page per film, Support, Privacy, 404, the forwarding pages, sitemap.xml

Words of the home: tools/words.json. Text of Support, Privacy and 404: tools/text/. Look: movies/site.css. The films: movies/films.js.
Pictures and videos of the films' pages: tools/film export (run it after a film changes, then this file).
The App Store is the only way out of the site; its links carry Apple's provider token, and ct says home or film page.
"""
import html, json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT)
ORIGIN, CSS_V = 'https://iflipbook.com', '1'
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
    return {'--head': f'"{hf}"', '--hw': hw, '--talk': f'"{bf}"', '--k1': k1, '--k2': k2, '--w2': f'{(w2 or [5])[0]}vw', '--lh': lh}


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
FILM_JS = ''.join(f'<script src="/movies/{f}.js?v={CSS_V}"></script>' for f in ('puppets', 'engine', 'films', 'gif', 'page')) + '\n'
store = lambda ct, at, label='iFlipbook on the App Store', w='': f'<a class="store" href="{store_url(ct)}" data-at="{at}"{w} aria-label="{esc(label)}">iFlipbook</a>'
def footer(w=WORDS['en'], t=lambda k: ''):
    return f'<footer><span><bdi dir="ltr">© 2026 Swiftian Inc.</bdi></span><a href="/support/"{t("support")}>{esc(w["support"])}</a><a href="/privacy/"{t("privacy")}>{esc(w["privacy"])}</a></footer>\n'


def dialog(w, t=lambda k: '', a=lambda k: ''):
    return (f'<dialog id="dlg" tabindex="-1" autofocus><img id="gif" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" alt="{esc(w["ready"])}"{a("ready")}><div><p{t("ready")}>{esc(w["ready"])}</p><div class="row"><button id="share" type="button" hidden{t("share")}>{esc(w["share"])}</button>'
            f'<a id="save" download="iflipbook.gif" href="#"{t("save")}>{esc(w["save"])}</a><button class="x" id="close" type="button"{t("close")}>{esc(w["close"])}</button></div></div></dialog>\n')


def form(w, line, t=lambda k: '', a=lambda k: ''):
    return (f'<form class="words" id="words"><input id="line" maxlength="60" autocomplete="off" value="{esc(line)}" aria-label="{esc(w["words"])}"{a("words")} enterkeyhint="done">'
            f'<button class="go" id="go"{t("send")}>{esc(w["send"])}</button></form>')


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
    cap = lambda k: '<div class="cap">' + (f'<a href="/movies/{PAGE[k]}/"{t(k)}>{esc(w[k])}</a>' if k else '') + '<i></i></div>'   # the film's name opens its own page (founder 2026-12-23)
    def reel(k, story, title, tag='h2', sub='', name='', cls='', extra=''):
        cls = ' '.join(['reel', *cls.split()]); p = f'<p{t(sub)}>{esc(w[sub])}</p>' if sub else ''; data = 'note' if k == 'snail' else 'film'
        return (f'<section class="{cls}" data-{data}="{k}" style="--bg:{film(k)[0]}"><canvas role="img" aria-label="{esc(w[story])}"{a(story)}></canvas>\n'
                f'<div class="say"><{tag}{t(title)}>{esc(w[title])}</{tag}>{p}{extra}</div>{cap(name)}</section>\n')
    css = ';'.join(f"{k}:{v}" for k, v in style(lang).items())
    return (head('iFlipbook · ' + w['title'], w['desc'], path, lang, [SITE, APP, ORG], color=film('summer')[0], extra=f' class="home" style="{esc(css)}"').replace('<meta name="theme-color"', '<meta name="p:domain_verify" content="e4f471b21502cc7a141765b9565e6476">\n' + links + '<meta name="theme-color"', 1)
            + '</head>\n<body>\n<!-- made by tools/site.py -->\n' + store('web-if-home', 'top', w['store'], a('store')) + '\n'
            + f'<button class="snd" id="snd" type="button" aria-pressed="false" aria-label="{esc(w["sound"])}"{a("sound")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 9.4v5.4h3.7l5 4.2V5.1l-5 4.3z"/><path class="wv" d="M15.6 9.2c1.2 1.6 1.2 4 0 5.7M18.4 6.6c2.7 3 2.6 7.8 0 10.8"/><path class="no" d="M16 9.6l5 5M21 9.6l-5 5"/></svg></button>\n<main>\n'
            + reel('summer', 'aSummer', 'h1', 'h1', 'sub', 'nSummer') + reel('hug', 'aHug', 'hug', name='nHug', cls='left') + reel('returns', 'aReturns', 'returns', name='nReturns', cls='dark')
            + reel('step', 'aStep', 'step', name='nStep', cls='left')
            + reel('snail', 'aSnail', 'say', sub='sayP', name='nSnail', extra='<div class="pick" id="pick"></div>\n' + form(w, w['wSnail'], t, a))
            + reel('yours', 'aYours', 'yours', sub='yoursP', cls='end', extra=store('web-if-home', 'end', w['store'], a('store')))
            + '</main>\n' + footer(w, t) + dialog(w, t, a) + f'<script>window.W={js(words(lang))}</script>\n' + (swapped("'iFlipbook · ' + w.title") if swap else '') + FILM_JS + BEACON)


def movie(k, slug, name, story, n, note):
    # In English for search, in the visitor's language on the screen, as on the home.
    t, a = (lambda k: f' data-w="{k}"'), (lambda k: f' data-wa="{k}"'); w, paper = WORDS['en'], film(k)[0]; secs = round(n / 8); path, base = f'/movies/{slug}/', f'/movies/{slug}/{slug}'
    title = f'{w[name]}: a {secs}-second flipbook animation' + (' with your words' if note else '')
    desc = w[story] + (f' Change the words and send it as a GIF.' if note else f' A micro movie of {secs} seconds, drawn page by page.')
    url = ORIGIN + base
    ld = [{'@type': 'ImageObject', 'name': w[name], 'description': w[story], 'contentUrl': url + '.gif', 'url': ORIGIN + path, 'creator': {'@id': ORG['@id']}} if note else
          {'@type': 'VideoObject', 'name': w[name], 'description': desc, 'thumbnailUrl': [url + '.jpg'], 'uploadDate': PUBLISHED + 'T00:00:00+09:00', 'duration': f'PT{secs}S', 'contentUrl': url + '.mp4', 'url': ORIGIN + path, 'publisher': {'@id': ORG['@id']}}, ORG]
    if note: show = f'<div class="frame" data-note="{k}"><img src="{base}.gif" width="480" height="480" alt="{esc(w[story])}"{a(story)}><canvas role="img" aria-label="{esc(w[story])}"{a(story)}></canvas></div>'
    else: show = f'<div class="frame"><video src="{base}.mp4" poster="{base}.jpg" width="1080" height="1080" autoplay muted loop playsinline controls aria-label="{esc(w[story])}"{a(story)}></video></div>'
    others = ''.join(f'<li><a href="/movies/{s}/"><img src="/movies/{s}/small.webp" width="256" height="256" loading="lazy" alt=""><span{t(m)}>{esc(w[m])}</span></a></li>' for q, s, m, *_ in FILMS + NOTES if q != k)
    ask = f'<p{t("say")}>{esc(w["sayP"].split(". ", 1)[1])}</p>{form(w, w["w" + k.capitalize()], t, a)}' if note else ''
    return (head(title, desc, path, ld=ld, image=f'/movies/{slug}/{slug}.jpg', color=paper) + '</head>\n<body' + (' class="night"' if paper == DARK else '') + '>\n<!-- made by tools/site.py -->\n' + store('web-if-movie', slug, w['store'], a('store'))
            + f'\n<main>\n<section class="one{" dark" if paper == DARK else ""}" style="--bg:{paper}"><div class="show"><div><h1{t(name)}>{esc(w[name])}</h1><p{t(story)}>{esc(w[story])}</p>{ask}<a class="home-link" href="/"{t("h1")}>{esc(w["h1"])}</a></div>{show}</div></section>\n'
            + f'<section class="more"><h2{t("h1")}>More micro movies</h2><ul>{others}</ul></section>\n</main>\n' + footer(w, t) + (dialog(w, t, a) + f'<script>window.W={js(words("en"))}</script>\n' if note else '')
            + swapped(f"w.{name} + ' · iFlipbook'") + (FILM_JS if note else '') + BEACON)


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
    for f in FILMS: write(f'/movies/{f[1]}/', movie(*f, note=False))
    for f in NOTES: write(f'/movies/{f[1]}/', movie(*f, note=True))
    write('/support/', text('support', '/support/', 'Support for iFlipbook', 'Help with iFlipbook: write to us, and answers to common questions about Pro, iCloud and refunds.'))
    write('/privacy/', text('privacy', '/privacy/', 'Privacy Policy of iFlipbook', 'What iFlipbook keeps on your device, what leaves it and when, and how to have it deleted.'))
    write('404.html', text('404', '/404.html', 'Not found · iFlipbook', '', index=False)); write('privacy.html', forward('/privacy/'))
    old = [d for d, _, _ in os.walk('gallery') if d != 'gallery/img'] + ['postcards']
    for d in old: write(f'/{d}/', forward())
    pages = [place(l) for l in LANGS] + [f'/movies/{f[1]}/' for f in FILMS + NOTES] + ['/support/', '/privacy/', '/draw/']
    write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f'  <url><loc>{ORIGIN}{p}</loc></url>\n' for p in pages) + '</urlset>\n')
    print(f'{len(LANGS)} languages, {len(FILMS + NOTES)} films, {len(old)} forwarding pages, {len(pages)} addresses in the sitemap')
