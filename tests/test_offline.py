"""La versión instalable abre sin conexión (service worker) con los datos guardados."""
import functools, sys, threading
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from playwright.sync_api import sync_playwright
WEB = Path(__file__).resolve().parent.parent
PORT = 8774
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = ThreadingHTTPServer(('127.0.0.1', PORT), functools.partial(Quiet, directory=str(WEB)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(); ctx = b.new_context(); pg = ctx.new_page()
    pg.goto(f'http://127.0.0.1:{PORT}/'); pg.wait_for_function('navigator.serviceWorker.controller || new Promise(r => navigator.serviceWorker.addEventListener("controllerchange", () => r(true)))', timeout=8000)
    pg.fill('#wl-me', 'Ana'); pg.click('[data-act="wl-start"]'); pg.fill('#add-q', 'leche'); pg.press('#add-q', 'Enter'); pg.wait_for_timeout(300)
    srv.shutdown(); ctx.set_offline(True)
    pg.reload(); pg.wait_for_timeout(800)
    assert pg.evaluate('S.items.length') == 1 and pg.locator('.tile:has-text("Leche")').count() == 1
    assert pg.evaluate('getComputedStyle(document.body).fontFamily').startswith('"IBM Plex Sans"')
    b.close()
print('OFFLINE OK')
