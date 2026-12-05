#!/usr/bin/env python3
"""Série intercalada e provas de corrida retomáveis sem duplicar dados."""
import argparse
import fcntl
import json
import os
import signal
import subprocess
from datetime import datetime
from pathlib import Path

PASTA = Path(__file__).resolve().parent
CARGA = Path.home() / 'liderancas/carga.tsv'
LOCK = Path.home() / 'liderancas/carga.tsv.lock'
MARCA = f'gude-f36b-{os.getpid()}'
CPU = '14'


def registrar(entrar):
    with LOCK.open('a') as trava:
        fcntl.flock(trava, fcntl.LOCK_EX)
        linhas = CARGA.read_text().splitlines(keepends=True)
        if entrar:
            desde = datetime.now().astimezone().isoformat(timespec='seconds')
            linhas.append(f'gude\t{MARCA}\t{desde}\tCPU {CPU}, bancada Rapier 2.7\t{os.getpid()}\n')
        else:
            linhas = [linha for linha in linhas if f'\t{MARCA}\t' not in linha]
        CARGA.write_text(''.join(linhas))


def rodar(script, *args):
    cmd = ['taskset', '-c', CPU, 'node', str(PASTA / script), *map(str, args)]
    return json.loads(subprocess.check_output(cmd, text=True))


def gravar(saida, registro):
    saida.write(json.dumps(registro, ensure_ascii=False) + '\n')
    saida.flush()
    os.fsync(saida.fileno())


def medir(original, otimizado, saida, registros):
    pistas = ('cima1', 'cima2', 'cima3', 'cima4')
    grupos = [('original-a', original, 'original'), ('otimizado', otimizado, 'original'),
              ('deterministic', otimizado, 'deterministic'), ('simd', otimizado, 'simd'),
              ('original-b', original, 'original')]
    feitas = {(r['pista'], r['bolinhas'], r['rodada'], r['grupo']) for r in registros}
    for rodada in range(1, 4):
        ordem = grupos[rodada - 1:] + grupos[:rodada - 1]
        for pista in pistas:
            for n in (200, 1000):
                for grupo, repo, variante in ordem:
                    if (pista, n, rodada, grupo) in feitas:
                        continue
                    r = rodar('medir-v2.mjs', repo, pista, n, 60, variante, rodada)
                    r['grupo'] = grupo
                    gravar(saida, r)
                    print(f"{rodada} {pista} {n} {grupo}: {r['ms_passo_med']} ms/passo", flush=True)


def provar(original, otimizado, saida, registros):
    grupos = [('original-a', original, 'original'), ('otimizado', otimizado, 'original'),
              ('deterministic', otimizado, 'deterministic'), ('simd', otimizado, 'simd')]
    casos = [('portal-e-encontro', 'corrida', 200, 60), ('portal-e-encontro', 'cortes', 200, 60),
             ('apocalipse', 'cortes', 200, 60), ('cima4', 'final', 30, 15),
             ('cima3', 'corrida', 200, 180), ('cima3', 'corrida', 1000, 180)]
    feitas = {(r['pista'], r['modo'], r['bolinhas'], r['grupo']) for r in registros}
    for pista, modo, n, segundos in casos:
        for grupo, repo, variante in grupos:
            if (pista, modo, n, grupo) in feitas:
                continue
            r = rodar('compatibilidade-2.7.mjs', repo, pista, variante, modo, n, segundos)
            r['grupo'] = grupo
            gravar(saida, r)
            print(f"{pista} {modo} {n} {grupo}: {len(r['chegadas'])} chegaram, "
                  f"{len(r['quedas'])} quedas, {len(r['portais'])} portais", flush=True)


if __name__ == '__main__':
    def encerrar(*_):
        raise SystemExit(143)

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('original', type=Path)
    parser.add_argument('otimizado', type=Path)
    parser.add_argument('saida', type=Path)
    parser.add_argument('--compatibilidade', action='store_true')
    opcoes = parser.parse_args()
    signal.signal(signal.SIGTERM, encerrar)
    with opcoes.saida.open('a+', buffering=1) as saida:
        fcntl.flock(saida, fcntl.LOCK_EX | fcntl.LOCK_NB)
        saida.seek(0)
        registros = list(map(json.loads, saida))
        registrar(True)
        try:
            executar = provar if opcoes.compatibilidade else medir
            executar(opcoes.original, opcoes.otimizado, saida, registros)
        finally:
            registrar(False)
