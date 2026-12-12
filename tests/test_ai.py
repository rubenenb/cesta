"""IA con la API de Anthropic simulada: texto/dictado, foto, ticket, menú, ingredientes, ¿qué cocinamos?, preguntas y clasificación."""
import functools, io, json, sys, threading
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

WEB = Path(__file__).resolve().parent.parent
SHOTS = Path(sys.argv[1]) if len(sys.argv) > 1 else None
PORT = 8773
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = ThreadingHTTPServer(('127.0.0.1', PORT), functools.partial(Quiet, directory=str(WEB)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{PORT}/index.html'
CORS = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS'}
CALLS = []
errs = []
img = io.BytesIO(); Image.new('RGB', (800, 1200), (240, 240, 235)).save(img, 'JPEG'); IMG = img.getvalue()

def tu(name, inp): return {'content': [{'type': 'text', 'text': 'Vale.'}, {'type': 'tool_use', 'id': 'tu1', 'name': name, 'input': inp}], 'stop_reason': 'tool_use', 'usage': {'input_tokens': 900, 'output_tokens': 300}}
ING = lambda *xs: [{'n': n, 'q': q, 'u': u, 'c': c, 'e': e} for n, q, u, c, e in xs]
def answer(body):
    tools = [t.get('name') for t in body.get('tools', [])]
    if 'web_search' in tools: tools.remove('web_search')
    sysT = ' '.join(x['text'] for x in body['system'])
    msg = body['messages'][0]['content']
    has_img = isinstance(msg, list) and any(x.get('type') == 'image' for x in msg)
    if not tools: return {'content': [{'type': 'text', 'text': 'Este mes lleváis **31,45 €** en 2 compras.'}], 'stop_reason': 'end_turn', 'usage': {'input_tokens': 100, 'output_tokens': 20}}
    if 'ofertas' in tools:
        assert body['tools'][0]['type'] == 'web_search_20250305'
        if len(body['messages']) == 1:
            return {'content': [{'type': 'server_tool_use', 'id': 'srvtoolu_1', 'name': 'web_search', 'input': {'query': 'ofertas'}}], 'stop_reason': 'pause_turn', 'usage': {'input_tokens': 10, 'output_tokens': 5}}
        return tu('ofertas', {'ofertas': [{'producto': 'Aceite de oliva virgen extra 1 L', 'tienda': 'Lidl', 'precio': '6,99 €', 'antes': '8,49 €', 'hasta': '15 dic', 'fuente': 'https://www.example.com/folleto', 'lista': 'Aceite de oliva'}, {'producto': 'Pizza', 'tienda': 'Dia', 'precio': '2ª unidad -50 %', 'fuente': 'javascript:alert(1)'}], 'nota': 'Buena semana para el aceite.'})
    if 'poner_menu' in tools:
        last = body['messages'][-1]['content']
        if isinstance(last, list) and any(x.get('type') == 'tool_result' for x in last):
            return {'content': [{'type': 'text', 'text': 'Listo: añadí **queso y vino** a la lista.'}], 'stop_reason': 'end_turn', 'usage': {'input_tokens': 50, 'output_tokens': 10}}
        return tu('anadir_lista', {'items': [{'n': 'Queso curado', 'c': 'cha', 'e': '🧀'}, {'n': 'Vino', 'q': 2, 'u': 'botella', 'c': 'beb', 'e': '🍷'}]})
    t = tools[0]
    if t == 'receta': return tu('receta', {'tiempo': '30 min', 'pasos': ['Corta el pollo.', 'Dora la cebolla.', 'Añade el curry y la nata.', 'Sirve con el arroz.']})
    if t == 'lista' and has_img: return tu('lista', {'items': [{'n': 'Plátanos', 'c': 'fru', 'e': '🍌'}, {'n': 'Detergente', 'c': 'lim', 'e': '🧺', 'nt': 'el de siempre'}], 'nota': 'He leído 2 productos.'})
    if t == 'lista': return tu('lista', {'items': [{'n': 'Leche', 'q': 6, 'u': 'L', 'c': 'lac', 'e': '🥛', 'nt': 'sin lactosa'}, {'n': 'Copos de avena', 'c': 'dul', 'e': '🌾'}, {'n': 'Fresas', 'c': 'fru', 'e': '🍓'}, {'n': 'Lentejas', 'c': 'des', 'e': '🫘', 'urg': True}]})
    if t == 'ticket': return tu('ticket', {'tienda': 'MERCADONA S.A.', 'fecha': '2026-12-11', 'total': 19.32, 'lineas': [
        {'raw': 'LECHE SEMI 6X1L', 'n': 'Leche', 'q': 6, 'u': 'L', 'p': 5.34, 'c': 'lac', 'e': '🥛'},
        {'raw': 'PAN BARRA', 'n': 'Pan', 'p': 0.6, 'c': 'pan', 'e': '🥖'},
        {'raw': 'PECHUGA POLLO', 'n': 'Pechuga de pollo', 'q': 1.02, 'u': 'kg', 'p': 7.08, 'c': 'car', 'e': '🍗'},
        {'raw': 'CHOCOLATE 85%', 'n': 'Chocolate', 'p': 1.65, 'c': 'dul', 'e': '🍫'},
        {'raw': 'HUEVOS L 12', 'n': 'Huevos', 'p': 4.65, 'c': 'lac', 'e': '🥚'}]})
    if t == 'menu':
        ps = []
        dishes = [('Lentejas con chorizo', '🍲'), ('Merluza al horno con patatas', '🐟'), ('Pollo al curry', '🍛'), ('Tortilla de patatas', '🍳'), ('Macarrones con tomate', '🍝'), ('Salmón con arroz', '🍣'), ('Pizza casera', '🍕')]
        for d in range(7):
            n, e = dishes[d]
            ps.append({'dia': d, 'comida': 'co', 'n': n, 'e': e, 'sv': 2, 'ing': ING((n.split()[0], 400, 'g', 'des', '🥫'), ('Cebolla', 1, '', 'fru', '🧅'))})
            ps.append({'dia': d, 'comida': 'ce', 'n': 'Crema de calabacín' if d % 2 else 'Sándwich de pavo', 'e': '🥣', 'sv': 2, 'ing': ING(('Calabacín', 2, 'ud', 'fru', '🥒')) if d % 2 else ING(('Pan de molde', 1, 'paquete', 'pan', '🍞'), ('Pechuga de pavo', 1, 'paquete', 'cha', '🦃'))})
        return tu('menu', {'platos': ps, 'nota': 'Pescado dos veces y legumbre el lunes.'})
    if t == 'platos':
        q = json.dumps(msg)
        names = ['Arepas con queso'] if 'Arepas' in q else ['Pollo al horno']
        return tu('platos', {'platos': [{'n': n, 'e': '🫓', 'sv': 2, 'ing': ING(('Harina de maíz', 300, 'g', 'des', '🫓'), ('Queso fresco', 1, 'ud', 'cha', '🧀'))} for n in names]})
    if t == 'ideas': return tu('ideas', {'ideas': [{'n': 'Huevos rotos', 'e': '🍳', 'por_que': 'Tenéis huevos y patatas.', 'tiempo': '20 min', 'falta': [{'n': 'Jamón serrano', 'c': 'cha', 'e': '🍖'}]}, {'n': 'Arroz a la cubana', 'e': '🍚', 'por_que': 'Arroz, tomate y huevos.', 'tiempo': '25 min', 'falta': []}]})
    if t == 'clasificar': return tu('clasificar', {'items': [{'i': 0, 'n': 'Okonomiyaki casero', 'c': 'pre', 'e': '🥞'}]})
    return {'content': [{'type': 'text', 'text': '?'}], 'stop_reason': 'end_turn', 'usage': {}}

def api(route, request):
    if request.method == 'OPTIONS': return route.fulfill(status=204, headers=CORS)
    body = json.loads(request.post_data)
    h = request.headers
    assert h.get('x-api-key') == 'sk-ant-TEST' and h.get('anthropic-dangerous-direct-browser-access') == 'true'
    assert 'tool_choice' not in body
    CALLS.append({'tool': (body.get('tools') or [{}])[0].get('name'), 'model': body['model'], 'effort': (body.get('output_config') or {}).get('effort'), 'imgs': sum(1 for x in body['messages'][0]['content'] if isinstance(x, dict) and x.get('type') == 'image') if isinstance(body['messages'][0]['content'], list) else 0})
    return route.fulfill(status=200, headers=CORS, content_type='application/json', body=json.dumps(answer(body)))

def shot(pg, name):
    if SHOTS: pg.screenshot(path=str(SHOTS / f'{name}.png'))

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True, service_workers='block')
    ctx.route('https://api.anthropic.com/**', api)
    sys.path.insert(0, str(Path(__file__).parent)); import mocks; mocks.external(ctx)
    pg = ctx.new_page()
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(URL); pg.wait_for_timeout(300)
    pg.fill('#wl-me', 'Ana'); pg.fill('#wl-two', 'Leo'); pg.click('[data-act="wl-start"]'); pg.wait_for_timeout(200)
    # sin clave: el asistente explica cómo activarlo
    pg.click('[data-act="ai-open"]'); pg.wait_for_timeout(200)
    assert 'Configurar en Ajustes' in pg.inner_text('#sheet-root')
    pg.click('.sh-h [data-act="sheet-close"]'); pg.wait_for_timeout(300)
    pg.goto(URL + '#ajustes'); pg.wait_for_timeout(200)
    pg.fill('#ai-key', 'sk-ant-TEST'); pg.click('[data-act="ai-key-save"]'); pg.wait_for_timeout(200)
    pg.click('[data-act="person"] >> nth=1'); pg.fill('#pp-no', 'pescado'); pg.click('[data-act="pp-save"]'); pg.wait_for_timeout(200)
    pg.goto(URL + '#lista'); pg.wait_for_timeout(200)
    # 1) texto libre con ✨
    pg.fill('#add-q', 'leche sin lactosa para la semana, algo para desayunar y lentejas que no se olvide')
    pg.click('.ai-btn'); pg.wait_for_selector('.tile.pick'); pg.wait_for_timeout(100)
    shot(pg, '20-ia-texto')
    assert CALLS[-1]['tool'] == 'lista' and CALLS[-1]['model'] == 'claude-haiku-5-5', CALLS[-1]
    pg.click('.tile.pick:has-text("Fresas")'); pg.wait_for_timeout(50)
    assert 'Añadir 3' in pg.inner_text('.sh-f')
    pg.click('[data-act="ai-add"]'); pg.wait_for_timeout(300)
    its = pg.evaluate('S.items.map(i => [i.n, i.q, i.u, i.nt, i.urg, i.src])')
    print('texto →', its)
    assert len(its) == 3 and ['Leche', 6, 'L', 'sin lactosa', False, 'ai'] in its and any(i[0] == 'Lentejas' and i[4] for i in its)
    # 2) foto de una lista
    pg.click('.ai-btn'); pg.wait_for_timeout(200)
    shot(pg, '21-ia-asistente')
    pg.set_input_files('input[data-mode="list"]', files=[{'name': 'lista.jpg', 'mimeType': 'image/jpeg', 'buffer': IMG}])
    pg.wait_for_selector('.tile.pick'); pg.click('[data-act="ai-add"]'); pg.wait_for_timeout(300)
    assert CALLS[-1]['imgs'] == 1 and pg.evaluate('S.items.some(i => i.n === "Detergente" && i.nt === "el de siempre")')
    # 3) ticket al terminar la compra
    pg.evaluate('addItem({n: "Pan"}); addItem({n: "Huevos"}); S.items.forEach(i => { if(["Leche", "Pan", "Huevos"].includes(i.n)) i.cart = Date.now(); }); commit()')
    pg.click('[data-act="finish"]'); pg.wait_for_timeout(200)
    pg.click('.chip[data-name="fs"]:has-text("Lidl")')
    pg.set_input_files('input[data-ch="fin-ticket"]', files=[{'name': 't.jpg', 'mimeType': 'image/jpeg', 'buffer': IMG}])
    pg.wait_for_selector('#fin-tk .ai-note'); pg.wait_for_timeout(100)
    shot(pg, '22-ia-ticket')
    assert pg.input_value('#fin-tot') == '19,32'
    assert 'Mercadona' in pg.inner_text('.chips[data-name="fs"] .chip.on')
    assert pg.input_value('#fin-d') == '2026-12-11' or pg.evaluate('today()') < '2026-12-11'
    pg.click('[data-act="fin-save"]'); pg.wait_for_timeout(300)
    t = pg.evaluate('S.trips[0]')
    print('ticket →', [(i['n'], i.get('p')) for i in t['it']], t['tot'], t['s'])
    assert abs(t['tot'] - 19.32) < .001 and t['tk'] == 1
    byn = {i['n']: i for i in t['it']}
    assert abs(byn['Leche']['p'] - 5.34) < .001 and abs(byn['Pan']['p'] - .6) < .001 and abs(byn['Huevos']['p'] - 4.65) < .001
    assert byn['Chocolate'].get('x') == 1 and 'Pechuga de pollo' in byn, 'lo que no estaba en la lista se guarda igual'
    assert pg.evaluate('storeName(S.trips[0].s)') == 'Mercadona'
    # 4) menú de la semana
    pg.goto(URL + '#menu'); pg.wait_for_timeout(200)
    pg.click('[data-act="ai-menu"]'); pg.wait_for_timeout(200)
    pg.fill('#mn-x', 'que sea barato'); pg.click('[data-act="ai-menu-go"]')
    pg.wait_for_selector('.mprev'); pg.wait_for_timeout(100)
    shot(pg, '23-ia-menu')
    assert CALLS[-1]['tool'] == 'menu' and CALLS[-1]['effort'] == 'medium'
    pg.click('[data-act="ai-menu-apply"]'); pg.wait_for_timeout(300)
    w = pg.evaluate('monday(today())')
    assert pg.evaluate(f'Object.keys(S.menu["{w}"]).length') == 14
    assert pg.evaluate('S.recipes.length') == 9
    shot(pg, '24-menu-puesto')
    n0 = pg.evaluate('S.items.length')
    pg.click('[data-act="menu-to-list"]'); pg.wait_for_timeout(300)
    added = pg.evaluate('S.items.filter(i => i.src === "menu").map(i => i.n + " " + (i.q ?? "") + (i.u ? " " + i.u : ""))')
    print('del menú →', added)
    assert len(added) >= 8 and any(a.startswith('Calabacín 6') for a in added), added
    # 5) platos sin ingredientes: la IA los calcula al pasar a la lista
    pg.evaluate('UI.week = addD(monday(today()), 7); S.menu[UI.week] = {"0co": {n: "Arepas con queso", e: "🫓"}}; commit()')
    pg.click('[data-act="menu-to-list"]'); pg.wait_for_timeout(1500)
    pg.wait_for_function('S.items.some(i => i.n === "Harina de maíz")', timeout=5000)
    assert pg.evaluate('S.recipes.find(r => r.n === "Arepas con queso").ing.length') == 2
    # 6) ¿qué cocinamos?
    pg.goto(URL + '#casa'); pg.wait_for_timeout(200)
    pg.click('[data-act="ai-cook"]'); pg.wait_for_selector('.idea'); pg.wait_for_timeout(100)
    shot(pg, '25-ia-cocinar')
    pg.click('[data-act="idea-add"]'); pg.wait_for_timeout(200)
    assert pg.evaluate('S.items.some(i => i.n === "Jamón serrano")')
    pg.click('.sh-f [data-act="sheet-close"]'); pg.wait_for_timeout(300)
    # 7) preguntas
    pg.goto(URL + '#gastos'); pg.wait_for_timeout(200)
    pg.fill('#ask-q', '¿Cuánto llevamos este mes?'); pg.click('[data-act="ai-ask"]'); pg.wait_for_selector('.ai-a'); pg.wait_for_timeout(100)
    assert '<b>31,45 €</b>' in pg.inner_html('.ai-a')
    shot(pg, '26-ia-pregunta')
    pg.click('.sh-f [data-act="sheet-close"]'); pg.wait_for_timeout(300)
    # 8) clasificación en segundo plano de lo desconocido
    pg.goto(URL + '#lista'); pg.wait_for_timeout(200)
    pg.fill('#add-q', 'zumo de piña natural'); pg.press('#add-q', 'Enter'); pg.wait_for_timeout(100)
    assert pg.evaluate('S.items.find(i => i.n === "Zumo de piña natural").c') == 'beb', 'coincide por la palabra principal'
    pg.fill('#add-q', 'okonomiyaki casero'); pg.press('#add-q', 'Enter'); pg.wait_for_timeout(100)
    assert pg.evaluate('S.items.find(i => i.n === "Okonomiyaki casero").c') == 'otr', 'no se cuela en frutas'
    pg.wait_for_function('S.items.some(i => i.n === "Okonomiyaki casero" && i.c === "pre")', timeout=6000)
    assert pg.evaluate('S.catalog.some(p => p.n === "Okonomiyaki casero")')
    pg.fill('#add-q', 'okonomiyaki casero'); pg.wait_for_timeout(100)
    assert 'Okonomiyaki' in pg.inner_text('#add-sug'), 'aprendido para la próxima'
    # 9) asistente conversacional que actúa
    pg.fill('#add-q', ''); pg.click('.ai-btn'); pg.wait_for_timeout(250)
    pg.fill('#chat-in', 'añade queso y un par de botellas de vino'); pg.click('[data-act="chat-send"]')
    pg.wait_for_selector('.msg.chip'); pg.wait_for_function('!AIC_BUSY'); pg.wait_for_timeout(100)
    assert pg.evaluate('S.items.some(i => i.n === "Vino" && i.q === 2 && i.src === "ai")') and pg.evaluate('S.items.some(i => i.n === "Queso curado")')
    assert '<b>queso y vino</b>' in pg.inner_html('#chat-log') and pg.locator('.msg.me').count() == 1
    shot(pg, '27-ia-chat')
    pg.click('.sh-h [data-act="sheet-close"]'); pg.wait_for_timeout(300)
    assert pg.locator('.tile:has-text("Vino")').count() == 1, 'la lista se repinta al cerrar'
    # 10) receta paso a paso
    pg.goto(URL + '#menu'); pg.wait_for_timeout(200)
    pg.click('.rec >> nth=0'); pg.wait_for_timeout(200); pg.click('[data-act="ai-steps"]'); pg.wait_for_selector('.steps li')
    assert pg.locator('.steps li').count() == 4
    pg.click('[data-act="rec-save"]'); pg.wait_for_timeout(200)
    assert pg.evaluate('S.recipes.some(r => (r.st || []).length === 4 && r.tm === "30 min")')
    # 11) ofertas de la semana con búsqueda en la web
    pg.goto(URL + '#inicio'); pg.wait_for_timeout(300)
    pg.click('[data-act="offers"]'); pg.wait_for_selector('.off'); pg.wait_for_timeout(100)
    assert pg.locator('.off').count() == 2 and pg.locator('.off a.lnk').count() == 1, 'solo enlaces http(s)'
    shot(pg, '28-ofertas')
    pg.click('[data-act="offer-add"] >> nth=0'); pg.wait_for_timeout(200)
    print('oferta →', pg.evaluate('JSON.stringify(S.items.filter(i => /aceite/i.test(i.n)).map(i => [i.n, i.nt, i.cart, i.src]))'), errs)
    assert pg.evaluate('S.items.some(i => i.n === "Aceite de oliva" && i.nt.startsWith("Oferta Lidl"))')
    pg.click('.sh-f [data-act="sheet-close"]'); pg.wait_for_timeout(300)
    assert 'encontradas' in pg.inner_text('.offers-b')
    print('llamadas:', [(c['tool'], c['model'].replace('claude-', ''), c['effort']) for c in CALLS])
    print('uso:', pg.evaluate('aiCfg().usage'))
    b.close()
srv.shutdown()
if errs: print('ERRORES:', *errs, sep='\n  '); sys.exit(1)
print('AI OK')
