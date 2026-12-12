"""Servicios externos simulados para las pruebas: fotos (TheMealDB, Wikipedia, Open Food Facts), producto por código y precios."""
import base64, json, re
PNG = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==')
H = {'Access-Control-Allow-Origin': '*'}
MDB = ['Tomatoes', 'Milk', 'Eggs', 'Bread', 'Chicken Breast', 'Olive Oil', 'Avocado', 'Salmon', 'Rice', 'Banana']
def external(ctx, calls=None):
    def note(k):
        if calls is not None: calls[k] = calls.get(k, 0) + 1
    def js(route, o, k): note(k); route.fulfill(status=200, headers=H, content_type='application/json', body=json.dumps(o))
    def img(route): note('img'); route.fulfill(status=200, content_type='image/png', body=PNG)
    ctx.route(re.compile(r'https://(images\.openfoodfacts\.org|upload\.wikimedia\.org)/.*'), img)
    ctx.route(re.compile(r'https://www\.themealdb\.com/images/.*'), img)
    ctx.route(re.compile(r'https://www\.themealdb\.com/api/.*'), lambda r: js(r, {'meals': [{'strIngredient': n} for n in MDB] + [{'strIngredient': f'X{i}'} for i in range(60)]}, 'mdb'))
    ctx.route(re.compile(r'https://es\.wikipedia\.org/.*'), lambda r: js(r, {'query': {'pages': {'1': {'title': 'Plato', 'thumbnail': {'source': 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/plato.jpg/480px-plato.jpg'}}}}}, 'wiki'))
    ctx.route(re.compile(r'https://world\.openfoodfacts\.org/api/v2/product/.*'), lambda r: js(r, {'status': 1, 'product': {'code': '8410014478764', 'product_name': 'Cola Cao Original', 'brands': 'Cola Cao', 'quantity': '760 g', 'image_front_small_url': 'https://images.openfoodfacts.org/images/products/841/front_es.200.jpg', 'categories_tags': ['en:breakfasts']}} if '8410014478764' in r.request.url else {'status': 0}, 'code'))
    ctx.route(re.compile(r'https://prices\.openfoodfacts\.org/.*'), lambda r: js(r, {'items': [{'price': 3.95, 'currency': 'EUR', 'date': '2026-11-30', 'location': {'osm_name': 'Súper', 'osm_address_city': 'Madrid'}}]}, 'prices'))

def ean13_png(code, path, scale=4, h=220, quiet=40):
    """Dibuja un código EAN-13 para probar el lector."""
    from PIL import Image, ImageDraw
    L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011']
    G = ['0100111', '0110011', '0011011', '0100001', '0011101', '0111001', '0000101', '0010001', '0001001', '0010111']
    R = ['1110010', '1100110', '1101100', '1000010', '1011100', '1001110', '1010000', '1000100', '1001000', '1110100']
    P = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL']
    d = [int(c) for c in code]
    bits = '101' + ''.join((L if P[d[0]][i] == 'L' else G)[d[i + 1]] for i in range(6)) + '01010' + ''.join(R[d[i + 7]] for i in range(6)) + '101'
    w = len(bits) * scale + 2 * quiet
    im = Image.new('RGB', (w, h + 2 * quiet), 'white'); dr = ImageDraw.Draw(im)
    for i, b in enumerate(bits):
        if b == '1': dr.rectangle([quiet + i * scale, quiet, quiet + (i + 1) * scale - 1, quiet + h], fill='black')
    im.save(path)
