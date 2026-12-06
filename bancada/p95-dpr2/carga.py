#!/usr/bin/env python3
"""Amostra o load1 de cinco em cinco segundos e qualifica o início da F53."""

from datetime import datetime
from pathlib import Path
from statistics import median
import sys
from time import monotonic, sleep


def acompanhar(arquivo):
    inicio = proxima = monotonic()
    with arquivo.open('w', buffering=1) as saida:
        while True:
            agora = monotonic()
            carga = Path('/proc/loadavg').read_text().split()[0]
            data = datetime.now().astimezone().isoformat(timespec='seconds')
            linha = f'{data}\t{agora - inicio:.2f}\t{carga}'
            print(linha, file=saida)
            if agora >= proxima:
                print(linha, flush=True)
                proxima += 300
            sleep(5)


def autorizar(arquivo):
    registros = [l.split() for l in arquivo.read_text().splitlines() if len(l.split()) == 3]
    if not registros:
        raise SystemExit('O monitor ainda não tem amostras.')
    agora = datetime.now().astimezone()
    ultima = datetime.fromisoformat(registros[-1][0])
    atual = float(Path('/proc/loadavg').read_text().split()[0])
    if (agora - ultima).total_seconds() > 10 or atual >= 60:
        raise SystemExit(f'Amostra vencida ou load1 em 60 ou acima ({atual:.2f}).')
    janela = []
    for data, tempo, carga in reversed(registros):
        tempo, carga = float(tempo), float(carga)
        if carga >= 15 or (janela and janela[-1][1] - tempo > 10):
            break
        janela.append((data, tempo, carga))
        if janela[0][1] - tempo >= 300 and atual < 15:
            cargas = [r[2] for r in janela] + [atual]
            print(f'quieta\t{data}\t{ultima.isoformat()}\t{min(cargas):.2f}\t{median(cargas):.2f}\t{max(cargas):.2f}')
            return
    if float(registros[-1][1]) < 10800:
        raise SystemExit(f'Ainda sem cinco minutos abaixo de 15. Load1 atual: {atual:.2f}.')
    print(f'prazo\t{registros[0][0]}\t{ultima.isoformat()}\t{atual:.2f}')


if __name__ == '__main__':
    operacao, caminho = sys.argv[1:]
    {'acompanhar': acompanhar, 'autorizar': autorizar}[operacao](Path(caminho))
