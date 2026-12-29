"""Static server for web checks. Restrict its root to the generated site."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def serve_web():
    dist = Path(__file__).resolve().parents[2] / 'dist'
    if not (dist / 'index.html').exists():
        raise FileNotFoundError('Run node game/tools/build-web.mjs first')
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=dist))
    Thread(target=server.serve_forever, daemon=True).start()
    return server, f'http://127.0.0.1:{server.server_port}/'
