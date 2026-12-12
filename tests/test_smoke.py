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
    pg.click('.acc-h[data-id="lac"]'); pg.wait_for_timeout(150)
    pg.click('.acc .tile[data-n="Huevos"]'); pg.wait_for_timeout(200)
    assert pg.evaluate('S.items.some(i => i.n === "Huevos")')
    pg.evaluate('window.scrollTo(0,0)'); pg.wait_for_timeout(100)
    shot(pg, '03-lista')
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
    pg.click('[data-act="fin-save"]'); pg.wait_for_timeout(400)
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
    # recargar: persiste
    pg.reload(); pg.wait_for_timeout(400)
    assert pg.evaluate('S.trips.length') == 1 and pg.evaluate('document.documentElement.dataset.theme') == 'dark'
    b.close()
srv.shutdown()
if errs:
    print('ERRORES DE CONSOLA:', *errs, sep='\n  '); sys.exit(1)
print('SMOKE OK')
