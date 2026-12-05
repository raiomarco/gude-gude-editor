#!/usr/bin/env python3
"""Matriz intercalada, um processo por tomada, retomável sem duplicar dados."""
import json
import fcntl
import os
import subprocess
import sys
import atexit
from datetime import datetime, timezone
from pathlib import Path

PASTA = Path(__file__).resolve().parent
CARGA = Path.home() / 'liderancas/carga.tsv'
LOCK = Path.home() / 'liderancas/carga.tsv.lock'
MARCA = f'gude-f36-rapier-{os.getpid()}'
def registrar(entrar):
    with LOCK.open('a') as trava:
        fcntl.flock(trava, fcntl.LOCK_EX)
        linhas = CARGA.read_text().splitlines(keepends=True)
        if entrar:
            linhas.append(f'gude\t{MARCA}\t{datetime.now(timezone.utc).isoformat()}\tCPU 14, bancada Rapier 2.7\t{os.getpid()}\n')
        else:
            linhas = [linha for linha in linhas if f'\t{MARCA}\t' not in linha]
        CARGA.write_text(''.join(linhas))
registrar(True)
atexit.register(registrar, False)
ORIGINAL, OTIMIZADO, SAIDA = map(Path, sys.argv[1:4])
PISTAS = ['cima1', 'cima2', 'cima3', 'cima4', 'tudo-caro', 'longa', 'diagonal', 'roletas', 'funis', 'canhoes-4', 'canhoes-8', 'canhoes-16', 'canhoes-198']
GRUPOS = [('original-a', ORIGINAL, 'original'), ('otimizado', OTIMIZADO, 'original'), ('deterministic', OTIMIZADO, 'deterministic'), ('simd', OTIMIZADO, 'simd'), ('original-b', ORIGINAL, 'original')]
feitas = set()
if SAIDA.exists():
    for linha in SAIDA.read_text().splitlines():
        r = json.loads(linha)
        feitas.add((r['pista'], r['bolinhas'], r['rodada'], r['grupo']))
with SAIDA.open('a', buffering=1) as saida:
    for pista in PISTAS:
        for n in (200, 1000):
            for rodada in range(1, 6):
                for i in range(len(GRUPOS)):
                    grupo, repo, variante = GRUPOS[(i + rodada - 1) % len(GRUPOS)]
                    if (pista, n, rodada, grupo) in feitas:
                        continue
                    cmd = ['taskset', '-c', '14', 'node', str(PASTA / 'medir-v2.mjs'), str(repo), pista, str(n), '60', variante, str(rodada)]
                    resultado = subprocess.run(cmd, check=True, capture_output=True, text=True)
                    r = json.loads(resultado.stdout)
                    r['grupo'] = grupo
                    saida.write(json.dumps(r, ensure_ascii=False) + '\n')
                    print(f"{rodada} {pista} {n} {grupo}: {r['ms_passo_med']} ms/passo", flush=True)
