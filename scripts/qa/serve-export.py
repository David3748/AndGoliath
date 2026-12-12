"""Read-only preview of Next's static export, with GitHub Pages-style .html resolution.
python3 scripts/qa/serve-export.py .next-astra-build --port 3514
"""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from functools import partial
import argparse

args = argparse.ArgumentParser()
args.add_argument('directory', type=Path)
args.add_argument('--port', type=int, default=3514)
opts = args.parse_args()

class ExportHandler(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        # Shared by GET and HEAD, including percent decoding and traversal protection.
        resolved = super().translate_path(path)
        candidate = Path(resolved.rstrip('/') + '.html')
        return str(candidate) if candidate.is_file() else resolved

    def list_directory(self, path):
        self.send_error(404, 'Page not found')

server = ThreadingHTTPServer(('127.0.0.1', opts.port), partial(ExportHandler, directory=str(opts.directory.resolve())))
print(f'Homepage review: http://localhost:{opts.port}/', flush=True)
server.serve_forever()
