#!/usr/bin/env python3
"""Genera la versión instalable (PWA) de Cesta en la raíz del repo: index.html, sw.js, manifest e iconos."""
import hashlib, json
from pathlib import Path

ROOT = Path(__file__).parent
DIST = ROOT / 'dist' / 'Cesta.html'
WEB = ROOT   # GitHub Pages publica la raíz del repositorio
(WEB / 'icons').mkdir(parents=True, exist_ok=True)

html = DIST.read_text(encoding='utf-8')
head_extra = """<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Cesta">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
"""
html = html.replace('<link rel="icon"', head_extra + '<link rel="icon"', 1)
sw_reg = """<script>
if('serviceWorker' in navigator && /^https?:$/.test(location.protocol)){
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
</script>
"""
html = html.replace('</body>', sw_reg + '</body>', 1)
(WEB / 'index.html').write_text(html, encoding='utf-8')

version = hashlib.sha1(html.encode()).hexdigest()[:10]
sw = """// Cesta · service worker: red primero (3 s) y, si no hay conexión, lo guardado.
const CACHE = 'cesta-%s';
const CORE = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if(req.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const net = fetch(req).then(r => { if(r && r.ok) cache.put(req, r.clone()); return r; });
    const timeout = new Promise(res => setTimeout(() => res(null), 3000));
    try{
      const r = await Promise.race([net, timeout]);
      if(r) return r;
    }catch(err){}
    const hit = await cache.match(req, {ignoreSearch: true}) || (req.mode === 'navigate' ? await cache.match('./index.html') : null);
    if(hit) return hit;
    return net;
  })());
});
""" % version
(WEB / 'sw.js').write_text(sw, encoding='utf-8')

manifest = {
  "name": "Cesta · La compra de casa", "short_name": "Cesta", "lang": "es",
  "description": "Lista de la compra compartida, despensa, menú semanal y gastos.",
  "start_url": "./", "scope": "./", "display": "standalone", "orientation": "portrait",
  "background_color": "#f4f6fa", "theme_color": "#0f1b2e",
  "shortcuts": [
    {"name": "Añadir a la lista", "short_name": "Añadir", "url": "./#lista", "icons": [{"src": "icons/icon-192.png", "sizes": "192x192"}]},
    {"name": "Modo súper", "short_name": "Súper", "url": "./#super", "icons": [{"src": "icons/icon-192.png", "sizes": "192x192"}]}
  ],
  "icons": [
    {"src": "icons/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any"},
    {"src": "icons/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any"},
    {"src": "icons/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}
  ]
}
(WEB / 'manifest.webmanifest').write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding='utf-8')

# iconos: cesta ámbar sobre navy
def svg(size, pad, radius):
    s = size; i = s - 2 * pad; k = i / 24; o = pad
    sw = 2.2 * k
    def P(x, y): return f'{o + x * k:.1f} {o + y * k:.1f}'
    body = (f'<path d="M{P(4, 9.5)} L{P(20, 9.5)} L{P(18.3, 18.8)} Q{P(18, 20.5)} {P(16.2, 20.5)} L{P(7.8, 20.5)} Q{P(6, 20.5)} {P(5.7, 18.8)} Z" fill="#f2a93b" fill-opacity=".16" stroke="#f2a93b" stroke-width="{sw:.1f}" stroke-linejoin="round"/>'
            f'<path d="M{P(8.5, 9.5)} L{P(11, 3.8)} M{P(15.5, 9.5)} L{P(13, 3.8)}" stroke="#f2a93b" stroke-width="{sw:.1f}" stroke-linecap="round"/>'
            f'<path d="M{P(9.5, 13.2)} L{P(9.5, 16.8)} M{P(12, 13.2)} L{P(12, 16.8)} M{P(14.5, 13.2)} L{P(14.5, 16.8)}" stroke="#f2a93b" stroke-width="{sw * .8:.1f}" stroke-linecap="round" opacity=".7"/>')
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{s}" height="{s}" viewBox="0 0 {s} {s}"><rect width="{s}" height="{s}" rx="{radius}" fill="#0f1b2e"/>{body}</svg>'
specs = [('icon-192.png', 192, 30, 40), ('icon-512.png', 512, 80, 108), ('icon-maskable-512.png', 512, 120, 0), ('apple-touch-icon.png', 180, 28, 0)]
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch()
    for name, size, pad, rad in specs:
        pg = b.new_page(viewport={'width': size, 'height': size})
        pg.set_content(f'<html><body style="margin:0;background:transparent">{svg(size, pad, rad)}</body></html>')
        pg.screenshot(path=str(WEB / 'icons' / name), omit_background=True, clip={'x': 0, 'y': 0, 'width': size, 'height': size})
        pg.close()
    b.close()
print('web listo · versión', version)
