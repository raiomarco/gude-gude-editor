#!/usr/bin/env python3
import json
import re
import subprocess
import sys
from html import unescape
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

repo = Path(sys.argv[1]).resolve()
html = Path(sys.argv[2]).resolve()
saida = Path(sys.argv[3]).resolve()
pista = sys.argv[4] if len(sys.argv) > 4 else "cima1"
n = sys.argv[5] if len(sys.argv) > 5 else "200"
passos = sys.argv[6] if len(sys.argv) > 6 else "600"
semente = sys.argv[7] if len(sys.argv) > 7 else "123456789"
chrome = sys.argv[8] if len(sys.argv) > 8 else "google-chrome-stable"

destino = repo / "gude-k211-chrome.html"
destino.write_bytes(html.read_bytes())

class Handler(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript",
        ".mjs": "text/javascript",
        ".html": "text/html",
        ".json": "application/json",
    }
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(repo), **kwargs)
    def log_message(self, *_args):
        return

httpd = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
porta = httpd.server_address[1]
Thread(target=httpd.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{porta}/gude-k211-chrome.html?pista={pista}&n={n}&passos={passos}&semente={semente}"
cmd = [
    chrome, "--headless=new", "--disable-gpu", "--no-first-run", "--disable-extensions",
    "--virtual-time-budget=120000", "--dump-dom", url,
]
try:
    bruto = subprocess.check_output(cmd, text=True, timeout=180, stderr=subprocess.DEVNULL)
finally:
    httpd.shutdown()
    if destino.exists():
        destino.unlink()

achado = re.search(r'<pre id="saida">(.*)</pre>', bruto, re.S)
if not achado:
    raise SystemExit(f"Chrome nao devolveu o bloco de saida: {bruto[:400]}")
dados = json.loads(unescape(achado.group(1)))
saida.write_text(json.dumps(dados, ensure_ascii=False) + "\n")
print(json.dumps({"assinatura": dados.get("assinatura"), "erro": dados.get("erro"), "rapier": dados.get("rapier")}))
