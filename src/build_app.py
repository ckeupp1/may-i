"""Build the installable iPhone web app (PWA) at the repo root from src/game.html.

Run: python3 src/build_app.py   (icons are committed PNGs and are not regenerated)
"""
import json, pathlib, re

SRC = pathlib.Path(__file__).with_name('game.html')
OUT = pathlib.Path(__file__).resolve().parent.parent

body = SRC.read_text()
title_end = body.index('</title>') + len('</title>')
head_bits = body[:title_end]
rest = body[title_end:]

# The page's own <link>/<style> go in <head>; markup and script go in <body>.
style_end = rest.index('</style>') + len('</style>')
head_rest, body_rest = rest[:style_end], rest[style_end:]

VERSION = '4'
head = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
{head_bits}
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="May I?">
<meta name="theme-color" content="#153a30">
<link rel="apple-touch-icon" href="icon-180.png">
<link rel="icon" href="icon-192.png">
<link rel="manifest" href="manifest.webmanifest">
<style>
/* Standalone shell: keep content clear of the notch and home bar. */
:root {{ padding-top: env(safe-area-inset-top, 0px); padding-bottom: env(safe-area-inset-bottom, 0px); background: #153a30; }}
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
    'name': 'May I?', 'short_name': 'May I?',
    'description': 'The seven-contract rummy card game.',
    'start_url': './', 'scope': './', 'display': 'standalone', 'orientation': 'portrait',
    'background_color': '#153a30', 'theme_color': '#153a30',
    'icons': [
        {'src': 'icon-192.png', 'sizes': '192x192', 'type': 'image/png'},
        {'src': 'icon-512.png', 'sizes': '512x512', 'type': 'image/png'},
        {'src': 'icon-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'},
    ],
}, indent=2))

(OUT / 'sw.js').write_text(f"""// Offline support: serve the app from cache, refresh it in the background.
const CACHE = 'may-i-v{VERSION}';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => {{
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
}});
self.addEventListener('activate', e => {{
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('may-i-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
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
