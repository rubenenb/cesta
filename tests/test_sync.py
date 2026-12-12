"""Dos móviles contra un GitHub simulado: conectar, invitar con enlace, ver lo que añade el otro, cambios a la vez,
borrados, «está en el súper», terminar compra, sin conexión y peticiones condicionales (ETag)."""
import base64, functools, hashlib, json, re, sys, threading, time
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlparse, unquote
from playwright.sync_api import sync_playwright

WEB = Path(__file__).resolve().parent.parent
PORT = 8772
TOKEN = 'github_pat_TEST'
STORE = {'files': {}, 'offline': set(), 'puts': 0, 'gets': 0, 'n304': 0}
LOCK = threading.Lock()
errs = []
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = ThreadingHTTPServer(('127.0.0.1', PORT), functools.partial(Quiet, directory=str(WEB)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{PORT}/index.html'
CORS = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Authorization, Content-Type, Accept, X-GitHub-Api-Version, If-None-Match', 'Access-Control-Allow-Methods': 'GET, PUT, OPTIONS', 'Access-Control-Expose-Headers': 'ETag'}

def listing():
    kids = sorted(k for k in STORE['files'] if k.startswith('cesta/'))
    body = json.dumps([{'name': k.split('/')[-1], 'path': k, 'sha': STORE['files'][k]['sha'], 'type': 'file'} for k in kids])
    return body, '"' + hashlib.sha1(body.encode()).hexdigest() + '"'

def gh(dev):
    def handler(route, request):
        if dev in STORE['offline']: return route.abort('internetdisconnected')
        u = urlparse(request.url); path = unquote(u.path)
        if request.method == 'OPTIONS': return route.fulfill(status=204, headers=CORS)
        if request.headers.get('authorization') != 'Bearer ' + TOKEN: return route.fulfill(status=401, headers=CORS, body='{}')
        m = re.match(r'^/repos/([^/]+)/([^/]+)(?:/contents/(.*))?$', path)
        if m and m.group(2) in PULSO:
            want = 'datos/' + WS[:7] + '.json.gz'
            if m.group(3) == want and PULSO[m.group(2)] is not None:
                import gzip as _gz
                return route.fulfill(status=200, headers=CORS, content_type='application/octet-stream', body=_gz.compress(json.dumps({'v': 1, 'p': {'shop/' + WS: json.dumps(PULSO[m.group(2)])}, 'mt': {}}).encode()))
            return route.fulfill(status=404, headers=CORS, body='{}')
        if not m or m.group(2) != 'cesta-datos': return route.fulfill(status=404, headers=CORS, body='{}')
        cp = m.group(3)
        with LOCK:
            if cp is None: return route.fulfill(status=200, headers=CORS, content_type='application/json', body=json.dumps({'private': True}))
            files = STORE['files']
            if request.method == 'GET':
                STORE['gets'] += 1
                if cp == 'cesta':
                    body, etag = listing()
                    if not json.loads(body): return route.fulfill(status=404, headers=CORS, body='{}')
                    if request.headers.get('if-none-match') == etag:
                        STORE['n304'] += 1; return route.fulfill(status=304, headers=dict(CORS, ETag=etag))
                    return route.fulfill(status=200, headers=dict(CORS, ETag=etag), content_type='application/json', body=body)
                if cp in files: return route.fulfill(status=200, headers=CORS, body=files[cp]['b'], content_type='application/octet-stream')
                return route.fulfill(status=404, headers=CORS, body='{}')
            if request.method == 'PUT':
                body = json.loads(request.post_data); cur = files.get(cp)
                if cur and body.get('sha') != cur['sha']: return route.fulfill(status=409, headers=CORS, body='{}')
                if not cur and body.get('sha'): return route.fulfill(status=422, headers=CORS, body='{}')
                b = base64.b64decode(body['content']); sha = hashlib.sha1(b + str(time.time()).encode()).hexdigest()
                files[cp] = {'b': b, 'sha': sha}; STORE['puts'] += 1
                return route.fulfill(status=200, headers=CORS, content_type='application/json', body=json.dumps({'content': {'sha': sha}}))
        return route.fulfill(status=405, headers=CORS, body='{}')
    return handler

import datetime
_t = datetime.date.today(); WS = (_t - datetime.timedelta(days=_t.weekday())).isoformat()
PULSO = {'pulso-a': [{'n': 'Arroz blanco', 'v': 'cocido', 'c': 'cer', 'g': 954, 'q': '954 g · ≈ 350 g en seco'}, {'n': 'Pollo pechuga', 'v': 'plancha', 'c': 'car', 'g': 900, 'q': '900 g'}, {'n': 'Huevo', 'v': '', 'c': 'hue', 'g': 660, 'q': '12 huevos'}, {'n': 'Leche semidesnatada', 'v': 'sin lactosa', 'c': 'lac', 'g': 1750, 'q': '1,8 L'}, {'n': 'Pan blanco (barra)', 'v': '', 'c': 'pan', 'g': 60, 'q': '2 rebanadas'}],
         'pulso-b': [{'n': 'Pollo pechuga', 'v': 'plancha', 'c': 'car', 'g': 520, 'q': '520 g'}, {'n': 'Huevo', 'v': '', 'c': 'hue', 'g': 330, 'q': '6 huevos'}, {'n': 'Yogur natural', 'v': '', 'c': 'lac', 'g': 875, 'q': '7 yogures'}], 'pulso-c': None}
def sync(pg): return pg.evaluate('ghSync()')
def names(pg): return sorted(pg.evaluate('S.items.filter(i => !i.cart).map(i => i.n)'))

with sync_playwright() as p:
    b = p.chromium.launch()
    import sys as _sys; _sys.path.insert(0, str(Path(__file__).parent)); import mocks
    def dev(name):
        ctx = b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, service_workers='block')
        mocks.external(ctx)
        ctx.route('https://api.github.com/**', gh(name))
        pg = ctx.new_page()
        pg.on('console', lambda m: errs.append(f'[{name}] {m.text}') if m.type == 'error' and 'Failed to load resource' not in m.text else None)
        pg.on('pageerror', lambda e: errs.append(f'[{name}] {e}'))
        return pg
    A = dev('A'); A.goto(URL); A.wait_for_timeout(300)
    A.fill('#wl-me', 'Ana'); A.fill('#wl-two', 'Leo'); A.click('[data-act="wl-start"]'); A.wait_for_timeout(200)
    A.fill('#add-q', 'leche, huevos, 1 kg de manzanas'); A.press('#add-q', 'Enter'); A.wait_for_timeout(200)
    # conectar
    A.goto(URL + '#ajustes'); A.wait_for_timeout(300)
    A.fill('#gh-o', 'u'); A.fill('#gh-t', TOKEN); A.click('[data-act="gh-connect"]'); A.wait_for_timeout(1500)
    assert A.evaluate('!!GH'), 'conectado'
    assert any(k.endswith('lista.json.gz') for k in STORE['files']), STORE['files'].keys()
    A.click('[data-act="invite"]'); A.wait_for_timeout(200)
    link = A.evaluate('document.querySelector("#inv-l").textContent')
    assert '#unir=' in link and TOKEN not in link, link
    A.click('.sh-h [data-act="sheet-close"]'); A.wait_for_timeout(300)
    # segundo móvil con el enlace
    B = dev('B'); B.goto(link.replace('http://127.0.0.1:%d/' % PORT, URL.replace('index.html', ''))); B.wait_for_timeout(1800)
    assert '#unir' not in B.url, 'el enlace se borra de la barra'
    assert B.evaluate('!!GH') and B.locator('[data-act="wl-iam"]').count() == 2, B.content()[:600]
    B.click('[data-act="wl-iam"]:has-text("Leo")'); B.wait_for_timeout(300)
    assert names(B) == ['Huevos', 'Leche', 'Manzanas'], names(B)
    assert B.evaluate('pname(S.set.me)') == 'Leo' and A.evaluate('pname(S.set.me)') == 'Ana'
    # Ana añade → a Leo le llega solo (sondeo) con aviso
    A.goto(URL + '#lista'); A.wait_for_timeout(200)
    A.fill('#add-q', 'yogures'); A.press('#add-q', 'Enter'); A.wait_for_timeout(5500)   # espera a que suba
    t0 = time.time()
    B.wait_for_function('S.items.some(i => i.n === "Yogures")', timeout=15000)
    print(f'le llegó a Leo en {time.time() - t0:.1f} s')
    toast = B.evaluate('document.querySelector("#toast").textContent')
    assert 'Ana ha añadido' in toast and 'Yogures' in toast, toast
    # cambios a la vez en los dos móviles
    A.evaluate('S.items.find(i => i.n === "Leche").cart = Date.now(); save({quiet: true})')
    B.evaluate('addItem({n: "Pan"}); save({quiet: true})')
    B.evaluate('S.items = S.items.filter(i => i.n !== "Manzanas"); save({quiet: true})')
    ra = A.evaluate('Promise.all([ghSync()])'); rb = sync(B); sync(A); sync(B)
    for X in (A, B):
        assert names(X) == ['Huevos', 'Pan', 'Yogures'], (names(X))
        assert X.evaluate('S.items.find(i => i.n === "Leche").cart > 0')
    # «está en el súper»
    A.goto(URL + '#super'); A.wait_for_timeout(400); sync(A); A.wait_for_timeout(4500); sync(A); sync(B); B.wait_for_timeout(300)
    assert B.locator('.pres').count() == 1 and 'Ana' in B.locator('.pres').inner_text(), B.locator('.pres').count()
    # Leo añade mientras Ana compra; Ana lo ve en el modo súper
    B.fill('#add-q', 'cerveza'); B.press('#add-q', 'Enter'); B.wait_for_timeout(4500); sync(B); sync(A); A.wait_for_timeout(300)
    assert A.locator('.srow:has-text("Cerveza")').count() == 1
    # Ana termina la compra
    A.click('.srow:has-text("Huevos")'); A.wait_for_timeout(100)
    A.click('[data-act="finish"]'); A.wait_for_timeout(200); A.fill('#fin-tot', '23,10'); A.click('[data-act="fin-save"]'); A.wait_for_timeout(4500)
    sync(A); sync(B); B.wait_for_timeout(300)
    assert B.evaluate('S.trips.length') == 1 and abs(B.evaluate('S.trips[0].tot') - 23.10) < .001
    assert 'compra' in B.evaluate('document.querySelector("#toast").textContent')
    assert B.locator('.pres').count() == 0, 'ya no está en el súper'
    assert names(B) == ['Cerveza', 'Pan', 'Yogures'], names(B)
    # sin conexión: Leo apunta sin red y se sube al volver
    STORE['offline'].add('B')
    B.evaluate('addItem({n: "Patatas"}); save({quiet: true})'); sync(B)
    assert B.evaluate('GSTAT.st') == 'offline'
    STORE['offline'].discard('B'); sync(B); sync(A)
    assert 'Patatas' in names(A)
    # peticiones condicionales: sin cambios, el sondeo devuelve 304
    n0 = STORE['n304']; sync(A); sync(A); sync(B)
    assert STORE['n304'] > n0, 'ETag'
    # la clave de la IA no viaja a GitHub
    A.evaluate('aiPut({key: "sk-ant-SECRETO"}); S.set.home = "Casa nueva"; save({quiet: true})'); sync(A)
    raw = b''.join(f['b'] for f in STORE['files'].values())
    import gzip
    allj = ''.join(gzip.decompress(f['b']).decode() for f in STORE['files'].values())
    assert 'SECRETO' not in allj and TOKEN not in allj and 'Casa nueva' in allj
    # precios apuntados a mano: viajan en su propio archivo
    A.evaluate('S.px.push({id: "x1", n: "Leche", e: "🥛", c: "lac", s: "s1", p: 0.95, q: 1, d: today()}); save({quiet: true})'); sync(A); sync(B)
    assert 'cesta/precios.json.gz' in STORE['files'] and B.evaluate('lastPrice("Leche").p') == 0.95
    # menús de Pulso de los dos: cantidades sumadas y a la lista lo que falta
    A.goto(URL + '#menu'); A.wait_for_timeout(300)
    A.click('[data-act="pz-setup"]'); A.wait_for_timeout(200)
    ins = A.locator('[data-pz]'); ins.nth(0).fill('pulso-a'); ins.nth(1).fill('u/pulso-b'); A.click('[data-act="pz-save"]')
    A.wait_for_selector('.pz-l'); A.wait_for_timeout(200)
    agg = A.evaluate('pzAgg(lsGet(PZ_K)).map(a => [a.n, a.q, a.u])'); print('pulso:', agg)
    d = {x[0]: x for x in agg}
    assert d['Pechuga de pollo'][1:] == [1.5, 'kg'] and d['Huevos'][1:] == [18, ''] and d['Arroz'][1:] == [350, 'g'] and d['Leche'][1:] == [1.8, 'L'] and d['Yogures'][1:] == [7, ''], agg
    n0 = A.evaluate('pending().length'); A.click('.pz [data-act="pz-add"]'); A.wait_for_timeout(300)
    got = A.evaluate('S.items.filter(i => i.src === "pulso").map(i => i.n + " " + qtyTxt(i.q, i.u))'); print('a la lista:', got)
    assert got == ['Pechuga de pollo 1,5 kg'], 'lo que la despensa marca como «Hay» no se añade solo'
    assert A.locator('.pz [data-act="pz-add"]:not([data-all])').is_disabled()
    A.click('.pz [data-act="pz-add"][data-all]'); A.wait_for_timeout(300)
    got = A.evaluate('S.items.filter(i => i.src === "pulso").map(i => i.n + " " + qtyTxt(i.q, i.u))'); print('con lo de casa:', got)
    assert 'Huevos 18' in got and 'Arroz 350 g' in got and 'Leche 1,8 L' in got and not any(g.startswith('Pan') for g in got), 'el pan ya estaba en la lista'
    sync(A); sync(B); B.goto(URL + '#menu'); B.wait_for_selector('.pz-l')
    assert B.evaluate('S.set.pulso.length') == 2, 'la conexión con Pulso se comparte'
    A.evaluate('S.set.pulso[1].r = "pulso-c"; lsSet(PZ_K, null); save({quiet: true}); pzRefresh(true)'); A.wait_for_timeout(600)
    assert 'pulso-c' in A.evaluate('JSON.stringify(lsGet(PZ_K).err)')
    print('archivos:', sorted(STORE['files']), 'subidas:', STORE['puts'], 'lecturas:', STORE['gets'], '304:', STORE['n304'])
    b.close()
srv.shutdown()
if errs: print('ERRORES:', *errs, sep='\n  '); sys.exit(1)
print('SYNC OK')
