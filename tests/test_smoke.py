"""Recorre la app en un móvil simulado: alta, añadir, carro, terminar compra, despensa, menú, gastos y ajustes. Sin errores de consola."""
import functools, json, sys, threading
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from playwright.sync_api import sync_playwright

WEB = Path(__file__).resolve().parent.parent
SHOTS = Path(sys.argv[1]) if len(sys.argv) > 1 else None
PORT = 8771
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = ThreadingHTTPServer(('127.0.0.1', PORT), functools.partial(Quiet, directory=str(WEB)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{PORT}/index.html'
errs = []

def shot(pg, name):
    if SHOTS: pg.screenshot(path=str(SHOTS / f'{name}.png'), full_page=False)

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True, service_workers='block')
    import json as _json, sys as _sys
    _sys.path.insert(0, str(Path(__file__).parent)); import mocks
    EXT = {}; mocks.external(ctx, EXT)
    OFFH = mocks.H
    ctx.route('https://es.openfoodfacts.org/**', lambda r: r.fulfill(status=200, headers=OFFH, content_type='application/json', body=_json.dumps({'products': [
        {'product_name': 'Cola Cao Original', 'brands': 'Cola Cao,Idilia', 'quantity': '760 g', 'image_front_small_url': 'https://images.openfoodfacts.org/images/products/841/front_es.200.jpg', 'categories_tags': ['en:plant-based-foods-and-beverages', 'en:breakfasts', 'en:cocoa-and-its-products']},
        {'product_name': 'Cola Cao Original', 'brands': 'Cola Cao', 'quantity': '760 g', 'image_front_small_url': 'https://images.openfoodfacts.org/images/products/842/front_es.200.jpg'},
        {'product_name': 'Cola Cao Turbo', 'brands': 'Cola Cao', 'quantity': '375 g', 'image_front_small_url': 'https://images.openfoodfacts.org/images/products/843/front_es.200.jpg', 'categories_tags': ['en:beverages']},
        {'product_name': '', 'brands': 'x'}]})))
    pg = ctx.new_page()
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(URL); pg.wait_for_timeout(300)
    shot(pg, '01-bienvenida')
    pg.fill('#wl-me', 'Ana'); pg.fill('#wl-two', 'Leo')
    pg.click('[data-act="wl-start"]'); pg.wait_for_timeout(300)
    assert pg.evaluate('S.people.length') == 2, 'personas'
    assert pg.evaluate('S.pantry.length') >= 10, 'básicos'
    # añadir escribiendo varias cosas
    pg.fill('#add-q', 'leche, 2 kg de pollo, pan y tomates x3, champu urgente')
    pg.wait_for_timeout(100)
    shot(pg, '02-sugerencias')
    pg.press('#add-q', 'Enter'); pg.wait_for_timeout(300)
    items = pg.evaluate('S.items.map(i => [i.n, i.q, i.u, i.c, i.e, i.urg])')
    print('items', items)
    assert len(items) == 5, items
    names = [i[0] for i in items]
    assert 'Leche' in names and 'Champú' in names, names
    pollo = [i for i in items if 'ollo' in i[0]][0]; assert pollo[1] == 2 and pollo[2] == 'kg' and pollo[3] == 'car', pollo
    tom = [i for i in items if i[0] == 'Tomates'][0]; assert tom[1] == 3, tom
    assert [i for i in items if i[0] == 'Champú'][0][5] is True
    # duplicado
    pg.fill('#add-q', 'Leche'); pg.press('#add-q', 'Enter'); pg.wait_for_timeout(200)
    assert pg.evaluate('S.items.length') == 5, 'no duplica'
    # añadir desde el catálogo
    assert pg.evaluate('CATALOG.length') >= 440
    pg.click('.catc[data-id="lac"]'); pg.wait_for_timeout(350)
    assert pg.locator('#br-l .sub-h').count() >= 3, 'subgrupos'
    pg.click('#br-l .tile[data-n="Huevos"]'); pg.click('#br-l .tile[data-n="Mantequilla"]'); pg.wait_for_timeout(100)
    pg.click('#br-l .tile[data-n="Mantequilla"]'); pg.wait_for_timeout(100)
    assert pg.evaluate('S.items.some(i => i.n === "Huevos")') and not pg.evaluate('S.items.some(i => i.n === "Mantequilla")'), 'tocar añade y quita'
    pg.click('[data-act="br-cat"][data-id="cha"]'); pg.wait_for_timeout(150)
    assert pg.locator('#br-l .tile[data-n="Queso llanero"]').count() == 1
    shot(pg, '02b-explorar')
    # productos reales con foto
    pg.fill('#br-q', 'cola cao'); pg.wait_for_timeout(150)
    pg.click('[data-act="off-go"]'); pg.wait_for_selector('.off-res .tile'); pg.wait_for_timeout(300)
    assert pg.locator('.off-res .tile').count() == 2 and pg.locator('.off-res .tile img').count() == 2
    shot(pg, '02c-reales')
    pg.click('.off-res .tile >> nth=0'); pg.wait_for_timeout(150)
    it = pg.evaluate('S.items.find(i => i.n === "Cola Cao Original")')
    assert it and it['c'] == 'dul' and it['nt'] == 'Cola Cao · 760 g' and it['img'].startswith('https://images.openfoodfacts.org/'), it
    assert pg.evaluate('S.catalog[0].n') == 'Cola Cao Original'
    pg.click('.sh-f [data-act="sheet-close"]'); pg.wait_for_timeout(350)
    assert pg.locator('.tile[data-lp="it"] .ph.off img').count() == 1, 'la foto sale en la lista'
    pg.evaluate('S.items = S.items.filter(i => i.n !== "Cola Cao Original"); commit()')
    pg.evaluate('window.scrollTo(0,0)'); pg.wait_for_timeout(100)
    shot(pg, '03-lista')
    # fotos reales de ingredientes
    pg.wait_for_selector('.tile[data-lp="it"] .ph.ok img')
    assert pg.evaluate('mdbImg({n: "Tomates"})') == 'https://www.themealdb.com/images/ingredients/tomatoes.png/medium' and pg.evaluate('mdbImg({n: "Champú"})') == '', 'solo los que existen'
    assert pg.locator('.tile[data-lp="it"] .ph.ok').count() >= 3 and EXT.get('mdb') == 1
    # escáner: lee un código dibujado, lo busca y lo añade
    mocks.ean13_png('8410014478764', '/tmp/ean.png')
    import base64 as _b
    data = 'data:image/png;base64,' + _b.b64encode(open('/tmp/ean.png', 'rb').read()).decode()
    code = pg.evaluate('''async src => { const im = new Image(); im.src = src; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); return await scanDecode(c); }''', data)
    assert code == '8410014478764', code
    assert pg.evaluate('eanOk("8410014478764") && !eanOk("8410014478765") && eanOk("96385074")')
    pg.click('.addq [data-act="scan"]'); pg.wait_for_timeout(700)
    assert 'No se puede usar la cámara' in pg.inner_text('#scan-res')
    pg.fill('#scan-code', '8410014478764'); pg.click('[data-act="scan-manual"]'); pg.wait_for_selector('.scan-card'); pg.wait_for_timeout(300)
    assert 'Cola Cao Original' in pg.inner_text('.scan-card') and '3,95' in pg.inner_text('#scan-op')
    shot(pg, '02d-escaner')
    pg.click('[data-act="scan-px"]'); pg.wait_for_timeout(300); pg.fill('#px-v', '3,49'); pg.click('[data-act="px-save"]'); pg.wait_for_timeout(300)
    assert pg.evaluate('S.px.length') == 1 and pg.evaluate('lastPrice("Cola Cao Original").p') == 3.49 and pg.evaluate('S.catalog[0].ean') == '8410014478764'
    pg.click('.addq [data-act="scan"]'); pg.wait_for_timeout(500); pg.fill('#scan-code', '8410014478764'); pg.click('[data-act="scan-manual"]'); pg.wait_for_selector('.scan-card')
    assert EXT.get('code') == 1, 'la segunda vez lo reconoce sin preguntar fuera'
    assert '3,49' in pg.inner_text('.scan-card')
    pg.click('[data-act="scan-add"]'); pg.wait_for_timeout(200); pg.click('.sh-h [data-act="sheet-close"]'); pg.wait_for_timeout(350)
    assert pg.evaluate('S.items.some(i => i.n === "Cola Cao Original" && i.ean === "8410014478764")') and pg.locator('.tile:has-text("Cola Cao")').count() == 1
    pg.evaluate('S.items = S.items.filter(i => i.n !== "Cola Cao Original"); commit()')
    # pulsación larga → editar
    t = pg.locator('.tile[data-lp="it"]').first
    box = t.bounding_box()
    pg.mouse.move(box['x'] + 20, box['y'] + 20); pg.mouse.down(); pg.wait_for_timeout(650); pg.mouse.up(); pg.wait_for_timeout(300)
    assert pg.evaluate('document.querySelector("#sheet-root").classList.contains("on")'), 'hoja de edición'
    shot(pg, '04-editar')
    pg.click('[data-act="qty"][data-d="1"]'); pg.click('[data-act="it-save"]'); pg.wait_for_timeout(300)
    # al carro (3 productos)
    for n in ['Leche', 'Pan', 'Tomates']:
        pg.click(f'.tile[data-act="it-tap"]:has(.tn:text-is("{n}"))'); pg.wait_for_timeout(120)
    assert pg.evaluate('S.items.filter(i => i.cart).length') == 3
    # modo súper
    pg.click('a[href="#super"]'); pg.wait_for_timeout(300)
    shot(pg, '05-super')
    pg.click('[data-act="finish"]'); pg.wait_for_timeout(300)
    pg.fill('#fin-tot', '12,35')
    shot(pg, '06-terminar')
    pg.click('[data-act="fin-save"]'); pg.wait_for_timeout(500)
    assert 'Compra hecha' in pg.inner_text('#sheet-root') and pg.locator('.confetti i').count() > 20, 'celebración'
    shot(pg, '06b-hecha')
    pg.click('.sh-f [data-act="sheet-close"]'); pg.wait_for_timeout(300)
    tr = pg.evaluate('S.trips')
    assert len(tr) == 1 and abs(tr[0]['tot'] - 12.35) < .001 and len(tr[0]['it']) == 3, tr
    assert pg.evaluate('S.items.length') == 3, 'quedan pendientes'
    assert pg.evaluate('location.hash') == '#lista'
    assert pg.evaluate('S.pantry.find(p => p.n === "Leche").st') == 'ok'
    # despensa: tocar 2 veces (poco → se acabó) y ver que pasa a la lista
    pg.click('a[href="#casa"]'); pg.wait_for_timeout(300)
    pg.click('.tile.pan:has(.tn:text-is("Café"))'); pg.wait_for_timeout(150)
    assert pg.evaluate('S.items.some(i => i.n === "Café" && i.src === "pan")'), 'café a la lista'
    pg.click('.tile.pan:has(.tn:text-is("Café"))'); pg.wait_for_timeout(150)
    assert pg.evaluate('S.items.find(i => i.n === "Café").urg') is True
    shot(pg, '07-despensa')
    pg.click('.tile.pan:has(.tn:text-is("Café"))'); pg.wait_for_timeout(150)
    assert not pg.evaluate('S.items.some(i => i.n === "Café")'), 'café vuelve a hay y sale de la lista'
    # menú: plato con ingredientes y pasarlo a la lista
    pg.click('a[href="#menu"]'); pg.wait_for_timeout(300)
    pg.click('[data-act="rec-new"]'); pg.wait_for_timeout(200)
    pg.fill('#rc-n', 'Pollo al curry')
    pg.fill('#ing-new', '500 g de pechuga de pollo, 1 cebolla, nata, arroz'); pg.press('#ing-new', 'Enter'); pg.wait_for_timeout(200)
    shot(pg, '08-plato')
    pg.click('[data-act="rec-save"]'); pg.wait_for_timeout(200)
    assert pg.evaluate('S.recipes[0].ing.length') == 4
    pg.wait_for_function('S.recipes[0].img && S.recipes[0].img.startsWith("https://upload.wikimedia.org/")'); pg.wait_for_timeout(200)
    assert pg.locator('.rec .dph:not(.none)').count() == 1, 'foto del plato'
    pg.click('.slot[data-s="2ce"]'); pg.wait_for_timeout(200)
    pg.click('[data-act="slot-rec"]'); pg.click('[data-act="slot-save"]'); pg.wait_for_timeout(200)
    shot(pg, '09-menu')
    pg.click('[data-act="menu-to-list"]'); pg.wait_for_timeout(300)
    menuIt = pg.evaluate('S.items.filter(i => i.src === "menu").map(i => i.n)')
    print('del menú', menuIt)
    assert 'Arroz' not in menuIt, 'el arroz está en la despensa (hay)'
    assert len(menuIt) == 3, menuIt
    # gastos
    pg.click('a[href="#gastos"]'); pg.wait_for_timeout(300)
    shot(pg, '10-gastos')
    pg.click('.trip'); pg.wait_for_timeout(200); pg.click('.sh-h [data-act="sheet-close"]'); pg.wait_for_timeout(300)
    # ajustes
    pg.click('a[href="#ajustes"]'); pg.wait_for_timeout(300)
    shot(pg, '11-ajustes')
    pg.click('[data-act="person"] >> nth=1'); pg.wait_for_timeout(200)
    pg.fill('#pp-no', 'pescado, champiñones'); pg.click('[data-act="pp-save"]'); pg.wait_for_timeout(200)
    assert pg.evaluate('S.people[1].no') == 'pescado, champiñones'
    pg.click('[data-act="store-edit"] >> nth=0'); pg.wait_for_timeout(200)
    pg.click('[data-act="ord"][data-k="0"][data-d="1"]'); pg.click('[data-act="st-save"]'); pg.wait_for_timeout(200)
    assert pg.evaluate('S.stores[0].ord[0]') == 'pan'
    # tema oscuro
    pg.click('[data-act="set-theme"][data-v="dark"]'); pg.wait_for_timeout(200)
    pg.click('a[href="#lista"]'); pg.wait_for_timeout(300)
    shot(pg, '12-lista-oscuro')
    pg.click('a[href="#gastos"]'); pg.wait_for_timeout(300)
    shot(pg, '13-gastos-oscuro')
    # inicio, presupuesto y ficha de producto
    pg.click('.bot a[href="#inicio"]:not(.side-brand)'); pg.wait_for_timeout(300)
    assert pg.locator('.hero2').count() == 1 and pg.locator('.tm-s').count() == 2
    pg.click('.bud'); pg.wait_for_timeout(200); pg.fill('#bud-v', '400'); pg.click('[data-act="bud-save"]'); pg.wait_for_timeout(300)
    assert pg.evaluate('S.set.budget') == 400 and '3' in pg.inner_text('.bud .ringl')
    shot(pg, '14-inicio-oscuro')
    # recargar: persiste
    pg.reload(); pg.wait_for_timeout(400)
    assert pg.evaluate('S.trips.length') == 1 and pg.evaluate('document.documentElement.dataset.theme') == 'dark'
    # datos de ejemplo: todas las pantallas vivas, resumen del mes, reparto
    pg.evaluate('S.set.theme = "light"; save({quiet: true}); applyTheme()')
    pg.goto(URL + '#ajustes'); pg.wait_for_timeout(300)
    pg.click('[data-act="demo-start"]'); pg.wait_for_timeout(400)
    assert pg.evaluate('S.demo') is True and pg.evaluate('S.trips.length') >= 14, pg.evaluate('S.trips.length')
    assert pg.locator('.in-c').count() >= 3, 'análisis'
    assert pg.locator('.act').count() >= 3 and pg.locator('.story-btn').count() == 1
    print('análisis:', pg.evaluate('insights().map(x => x.t)'))
    shot(pg, '16-demo-inicio')
    pg.evaluate('window.scrollTo(0, 700)'); pg.wait_for_timeout(150); shot(pg, '17-demo-inicio2'); pg.evaluate('window.scrollTo(0, 0)')
    pg.click('.story-btn'); pg.wait_for_timeout(700)
    n = pg.evaluate('UI.story.sl.length'); assert n >= 6, n
    shot(pg, '18-resumen-1')
    for k in range(n - 1):
        pg.click('.st-nav.r'); pg.wait_for_timeout(650)
        if k in (0, 1, 3): shot(pg, f'18-resumen-{k + 2}')
    pg.click('[data-act="story-close"].btn'); pg.wait_for_timeout(200)
    assert pg.evaluate('UI.story') is None
    pg.click('a[href="#lista"]'); pg.wait_for_timeout(300)
    assert pg.locator('.lstrip').count() == 1
    shot(pg, '19-demo-lista')
    pg.click('a[href="#super"]'); pg.wait_for_timeout(300)
    pg.click('[data-act="split"]'); pg.wait_for_timeout(300)
    a_, o_ = pg.evaluate('[pending().filter(i => i.as === "p1").length, pending().filter(i => i.as === "p2").length]')
    assert a_ + o_ == 12 and abs(a_ - o_) <= 4, (a_, o_)
    assert pg.locator('.srows .srow').count() == a_
    shot(pg, '20b-reparto')
    pg.click('[data-act="split-view"][data-v="all"]'); pg.wait_for_timeout(200)
    assert pg.locator('.srows .srow').count() == 12
    pg.click('[data-act="super-exit"]'); pg.wait_for_timeout(300)
    pg.click('a[href="#gastos"]'); pg.wait_for_timeout(300)
    assert pg.locator('.donut circle').count() >= 4
    shot(pg, '21b-demo-gastos')
    pg.evaluate('window.scrollTo(0, 900)'); pg.wait_for_timeout(150); shot(pg, '21c-demo-gastos2')
    pg.click('button.li[data-act="prod"] >> nth=0'); pg.wait_for_timeout(300)
    assert pg.locator('.spark').count() == 1
    shot(pg, '22b-producto')
    pg.click('.sh-h [data-act="sheet-close"]'); pg.wait_for_timeout(300)
    pg.click('a[href="#menu"]'); pg.wait_for_timeout(300); shot(pg, '23b-demo-menu')
    pg.click('a[href="#casa"]'); pg.wait_for_timeout(300); shot(pg, '24b-demo-despensa')
    # escritorio
    pg.set_viewport_size({'width': 1366, 'height': 800}); pg.click('.bot a[href="#inicio"]:not(.side-brand)'); pg.wait_for_timeout(400)
    assert pg.evaluate('getComputedStyle(document.querySelector(".side-brand")).display') == 'flex'
    shot(pg, '30-escritorio-inicio')
    pg.goto(URL + '#lista'); pg.wait_for_timeout(300); shot(pg, '31-escritorio-lista')
    pg.goto(URL + '#gastos'); pg.wait_for_timeout(300); shot(pg, '32-escritorio-gastos')
    assert 'Volver a mis datos' in pg.inner_text('.demo-bar')
    pg.click('[data-act="demo-exit"]'); pg.wait_for_timeout(300)
    assert pg.evaluate('S.demo') is False and pg.evaluate('S.people[0].n') == 'Ana' and pg.evaluate('S.trips.length') == 1, 'vuelven los datos reales'
    assert pg.evaluate('localStorage.getItem("cesta.v1.real")') is None
    pg.evaluate('localStorage.clear()'); pg.goto(URL); pg.reload(); pg.wait_for_timeout(400)
    assert pg.locator('.welcome2').count() == 1
    shot(pg, '33-escritorio-bienvenida')
    pg.set_viewport_size({'width': 390, 'height': 844}); pg.wait_for_timeout(200); shot(pg, '15-bienvenida')
    pg.click('[data-act="demo-start"]'); pg.wait_for_timeout(300)
    assert pg.evaluate('S.demo') is True and 'Empezar con los míos' in pg.inner_text('.demo-bar')
    pg.click('[data-act="demo-exit"]'); pg.wait_for_timeout(300)
    assert pg.locator('.welcome2').count() == 1 and pg.evaluate('S.people.length') == 0
    b.close()
srv.shutdown()
if errs:
    print('ERRORES DE CONSOLA:', *errs, sep='\n  '); sys.exit(1)
print('SMOKE OK')
