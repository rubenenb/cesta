#!/usr/bin/env python3
"""Compila Cesta en un único HTML autocontenido (sin CDN)."""
import base64, re
from pathlib import Path

ROOT = Path(__file__).parent
SRC = ROOT / 'src'
FONTS = SRC / 'fonts'
ORDER = ['catalog.js', 'core.js', 'ui.js', 'pages.js', 'actions.js', 'home.js', 'extra.js', 'sync.js', 'ai.js', 'boot.js']

def font(family, path, weight):
    b64 = base64.b64encode((FONTS / path).read_bytes()).decode()
    return f"@font-face{{font-family:'{family}';font-style:normal;font-weight:{weight};font-display:swap;src:url(data:font/woff2;base64,{b64}) format('woff2')}}"

faces = [
    font('Oswald', 'oswald-latin-500-normal.woff2', 500),
    font('IBM Plex Sans', 'ibm-plex-sans-latin-400-normal.woff2', 400),
    font('IBM Plex Sans', 'ibm-plex-sans-latin-500-normal.woff2', 500),
    font('IBM Plex Sans', 'ibm-plex-sans-latin-600-normal.woff2', 600),
]
css = (SRC / 'styles.css').read_text()
js = '\n'.join((SRC / f).read_text() for f in ORDER)
icon = "data:image/svg+xml," + re.sub(r'\s+', ' ', """<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><rect width='32' height='32' rx='8' fill='%230f1b2e'/><g fill='none' stroke='%23f2a93b' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'><path d='M6 13h20l-2.1 11a2.4 2.4 0 0 1-2.4 2H10.5a2.4 2.4 0 0 1-2.4-2z'/><path d='M11.5 13l3-6.5M20.5 13l-3-6.5'/></g></svg>""")
html = f"""<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#f4f6fa">
<script>try{{document.documentElement.dataset.theme=localStorage.getItem("cesta.v1.theme")||"light"}}catch(e){{document.documentElement.dataset.theme="light"}}</script>
<title>Cesta · La compra de casa</title>
<link rel="icon" href="{icon}">
<style>
{''.join(faces)}
{css}
</style>
</head>
<body>
<noscript>Cesta necesita JavaScript activado.</noscript>
<script>{(SRC / 'vendor' / 'quagga.min.js').read_text()}</script>
<script>
'use strict';
{js}
</script>
</body>
</html>
"""
out = ROOT / 'dist' / 'Cesta.html'
out.parent.mkdir(exist_ok=True)
out.write_text(html, encoding='utf-8')
print(out, f"{out.stat().st_size/1024:.0f} KB")
