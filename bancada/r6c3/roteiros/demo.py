"""Serve apenas o diretório da demo no loopback e roda a prova existente nos dois motores."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os
import subprocess
import sys
from threading import Thread

t = Path(sys.argv[1])
site = t/'site'
p = site/'gude-gude-editor'
prova = p/'bancada/pages.mjs'
class Local(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

os.environ.update(TMPDIR=str(t/'tmp'), R5_CHROMIUM=str(Path.home()/'.cache/ms-playwright/chromium-1255/chrome-linux64/chrome'),
    CHROMIUM=str(t/'chromium.sh'), GUDE_JANELA='1', CHROMIUM_GPU='vulkan',
    PLAYWRIGHT_MODULE=str(Path.home()/'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core'),
    VK_DRIVER_FILES='/usr/share/vulkan/icd.d/nvidia_icd.json', VK_ICD_FILENAMES='/usr/share/vulkan/icd.d/nvidia_icd.json')
with ThreadingHTTPServer(('127.0.0.1',0), partial(Local, directory=str(site))) as server:
    Thread(target=server.serve_forever,daemon=True).start()
    for worker in (False, True):
        arquivo = prova
        if worker:
            fonte = prova.read_text()
            inicio = '  await pagina.goto(url.href);'
            assert fonte.count(inicio)==1
            fonte = fonte.replace(inicio, inicio+'\n  await pagina.locator("#worker").check();')
            fonte = fonte.replace('assert.equal(fases[2].noWorker, false);','assert.equal(fases[2].noWorker, true);')
            fonte = fonte.replace('!!window.testeDoEditor.motor), false);','!!window.testeDoEditor.motor), true);')
            assert 'noWorker, true' in fonte and 'motor), true' in fonte
            arquivo = t/'pages-worker.mjs'
            arquivo.write_text(fonte)
        os.environ['R6C_SCOPE'] = f'gude-r6c3-demo-{int(worker)}-chromium-{os.getpid()}'
        print('Worker no otimizado',int(worker),flush=True)
        subprocess.run(['xvfb-run','-a','-s','-screen 0 2800x1800x24 -nolisten tcp','node',str(arquivo),
                        f'http://127.0.0.1:{server.server_port}/gude-gude-editor/'],check=True)
    server.shutdown()
