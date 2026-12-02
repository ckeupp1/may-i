"""Build the installable web app (PWA) in kenken/ from src/game.html and src/engine.js.

Run: python3 kenken/src/build_app.py   (icons come from src/make_icons.py)
"""
import json, pathlib

SRC = pathlib.Path(__file__).resolve().parent
OUT = SRC.parent

body = (SRC / 'game.html').read_text()
engine = (SRC / 'engine.js').read_text()
body = body.replace('<!-- ENGINE -->', f'<script id="engine-src">\n{engine}</script>')

title_end = body.index('</title>') + len('</title>')
head_bits, rest = body[:title_end], body[title_end:]
style_end = rest.index('</style>') + len('</style>')
head_rest, body_rest = rest[:style_end], rest[style_end:]

VERSION = '1'
BG = '#f3eee4'
head = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
{head_bits}
<meta name="description" content="Cage arithmetic number puzzles, 3×3 to 9×9.">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="apple-mobile-web-app-title" content="Cages">
<meta name="theme-color" content="{BG}" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#13151a" media="(prefers-color-scheme: dark)">
<link rel="apple-touch-icon" href="icon-180.png">
<link rel="icon" href="icon-192.png">
<link rel="manifest" href="manifest.webmanifest">
<style>
/* Standalone shell: keep content clear of the notch and home bar. */
body {{ padding-top: env(safe-area-inset-top, 0px); padding-bottom: env(safe-area-inset-bottom, 0px); }}
html {{ -webkit-user-select: none; user-select: none; }}
</style>
{head_rest}
</head>
<body>"""
tail = """
<script>
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
</script>
</body>
</html>
"""
(OUT / 'index.html').write_text(head + body_rest + tail)

(OUT / 'manifest.webmanifest').write_text(json.dumps({
    'name': 'Cages', 'short_name': 'Cages',
    'description': 'Cage arithmetic number puzzles, 3×3 to 9×9.',
    'start_url': './', 'scope': './', 'display': 'standalone', 'orientation': 'portrait',
    'background_color': BG, 'theme_color': BG,
    'icons': [
        {'src': 'icon-192.png', 'sizes': '192x192', 'type': 'image/png'},
        {'src': 'icon-512.png', 'sizes': '512x512', 'type': 'image/png'},
        {'src': 'icon-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'},
    ],
}, indent=2, ensure_ascii=False))

(OUT / 'sw.js').write_text(f"""// Offline support: serve the app from cache, refresh it in the background.
const CACHE = 'cages-v{VERSION}';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => {{
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
}});
self.addEventListener('activate', e => {{
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('cages-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
}});
self.addEventListener('fetch', e => {{
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(CACHE).then(async cache => {{
    const hit = await cache.match(e.request, {{ ignoreSearch: true }});
    const net = fetch(e.request).then(res => {{
      if (res && (res.ok || res.type === 'opaque')) cache.put(e.request, res.clone());
      return res;
    }}).catch(() => hit);
    return hit || net;
  }}));
}});
""")
print('built', OUT)
