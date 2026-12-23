"""Drives a windowless Chrome of its own from Python, no install: serves this site on localhost, opens pages, runs JavaScript, takes pictures.
  with Chrome() as c:  t = c.tab(390, 844, lang='ko-KR'); t.go('/'); t.js('document.title'); t.shot('/tmp/a.png')
Nothing is counted: calls to the event worker and to Cloudflare are blocked (window.__told keeps what would have been sent)."""
import base64, functools, http.server, json, os, shutil, socket, struct, subprocess, tempfile, threading, time, urllib.parse, urllib.request
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHROME = os.environ.get('CHROME', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
QUIET = '''window.__told=[];{const f=window.fetch;window.fetch=(u,o)=>String(u).includes('workers.dev')?(window.__told.push(...JSON.parse(o.body).events),Promise.resolve(new Response(''))):f(u,o)}'''


class Files(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def end_headers(self): self.send_header('Cache-Control', 'no-store'); super().end_headers()


class Tab:
    def __init__(self, url, base):
        self.base, self.n, self.errors, self.waiting = base, 0, [], {}
        u = urllib.parse.urlparse(url); self.s = socket.create_connection((u.hostname, u.port), timeout=120); key = base64.b64encode(os.urandom(16)).decode()
        self.s.sendall(f'GET {u.path} HTTP/1.1\r\nHost: {u.netloc}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: {key}\r\nSec-WebSocket-Version: 13\r\n\r\n'.encode())
        self.f = self.s.makefile('rb')
        while self.f.readline().strip(): pass

    def _read(self):
        data = b''
        while True:
            a, b = self.f.read(2); n = b & 127
            if n == 126: n = struct.unpack('>H', self.f.read(2))[0]
            elif n == 127: n = struct.unpack('>Q', self.f.read(8))[0]
            data += self.f.read(n)
            if a & 128: return json.loads(data)

    def call(self, method, **params):
        self.n += 1; me = self.n; b = json.dumps({'id': me, 'method': method, 'params': params}).encode(); mask = os.urandom(4); n = len(b)
        size = bytes([128 | n]) if n < 126 else bytes([254]) + struct.pack('>H', n) if n < 65536 else bytes([255]) + struct.pack('>Q', n)
        self.s.sendall(b'\x81' + size + mask + bytes(c ^ mask[i & 3] for i, c in enumerate(b)))
        while True:
            m = self._read()
            if m.get('method') == 'Runtime.exceptionThrown': self.errors.append(str(m['params']['exceptionDetails'].get('exception', {}).get('description'))[:300])
            if m.get('method') == 'Network.responseReceived' and m['params']['response']['status'] >= 400: self.errors.append(f"{m['params']['response']['status']} {m['params']['response']['url']}")
            if m.get('id') == me:
                if 'error' in m: raise RuntimeError(f'{method}: {m["error"]}')
                return m['result']

    def close(self):   # an open tab goes on drawing its films: close it as soon as it is done
        self.call('Page.close'); self.s.close()

    def js(self, code):
        r = self.call('Runtime.evaluate', expression=code, awaitPromise=True, returnByValue=True, userGesture=True)
        if 'exceptionDetails' in r: raise RuntimeError(r['exceptionDetails'].get('exception', {}).get('description') or str(r['exceptionDetails']))
        return r['result'].get('value')

    def go(self, path, wait=.4):
        self.errors.clear(); self.call('Page.navigate', url=path if '://' in path else self.base + path)
        for _ in range(100):
            time.sleep(.1)
            try:
                if self.js("document.readyState==='complete'&&location.href!=='about:blank'"): break
            except RuntimeError: pass
        self.js('document.fonts.ready.then(()=>1)'); time.sleep(wait)

    def shot(self, png, full=False):
        clip = {}
        if full: s = self.call('Page.getLayoutMetrics')['cssContentSize']; clip = {'captureBeyondViewport': True, 'clip': {'x': 0, 'y': 0, 'width': s['width'], 'height': s['height'], 'scale': 1}}
        open(png, 'wb').write(base64.b64decode(self.call('Page.captureScreenshot', format='png', **clip)['data'])); return png


class Chrome:
    def __enter__(self):
        self.web = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Files, directory=ROOT)); threading.Thread(target=self.web.serve_forever, daemon=True).start()
        self.base = f'http://127.0.0.1:{self.web.server_port}'; self.home = tempfile.mkdtemp(prefix='chrome-')
        self.p = subprocess.Popen([CHROME, '--headless=new', '--hide-scrollbars', '--no-first-run', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--remote-debugging-port=0', '--remote-allow-origins=*', f'--user-data-dir={self.home}', 'about:blank'],
                                  stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        f = self.home + '/DevToolsActivePort'
        for _ in range(150):
            if os.path.exists(f) and open(f).read().count('\n'): break
            time.sleep(.1)
        self.port = open(f).readline().strip(); return self

    def tab(self, w=1440, h=900, lang='en-US', scale=1):
        r = json.load(urllib.request.urlopen(urllib.request.Request(f'http://127.0.0.1:{self.port}/json/new?about:blank', method='PUT'))); t = Tab(r['webSocketDebuggerUrl'], self.base)
        for d in ('Page', 'Runtime', 'Network'): t.call(d + '.enable')
        t.call('Network.setBlockedURLs', urls=['*workers.dev*', '*cloudflareinsights*']); t.call('Page.addScriptToEvaluateOnNewDocument', source=QUIET)
        t.call('Network.setUserAgentOverride', userAgent=t.js('navigator.userAgent').replace('Headless', ''), acceptLanguage=lang); t.size(w, h, scale); return t

    def __exit__(self, *a):
        self.p.terminate(); self.p.wait(); self.web.shutdown(); shutil.rmtree(self.home, ignore_errors=True)


def size(self, w, h, scale=1): self.call('Emulation.setDeviceMetricsOverride', width=w, height=h, deviceScaleFactor=scale, mobile=w < 700)
Tab.size = size
