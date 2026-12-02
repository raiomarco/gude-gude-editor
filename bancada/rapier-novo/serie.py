"""Alterna pares 0.14.0 / variante no núcleo 22, com um Node por matriz."""
import json
import os
from pathlib import Path
import subprocess
import sys
import time


PASTA = Path(__file__).resolve().parent
PISTAS = ("cima1", "cima2", "cima3", "cima4")
QUANTIDADES = (200, 1000)
CASOS = [(pista, n) for pista in PISTAS for n in QUANTIDADES]
VARIANTES = ("estavel", "simd", "deterministic", "intermediaria")


def terminou(arquivo):
    if not arquivo.is_file():
        return False
    try:
        linhas = [json.loads(linha) for linha in arquivo.read_text().splitlines()]
        return (
            [(linha["pista"], linha["bolinhas"]) for linha in linhas] == CASOS
            and all(linha["passos"] == 3600 for linha in linhas)
        )
    except (ValueError, KeyError):
        return False


destino = Path(sys.argv[1])
destino.mkdir(parents=True, exist_ok=True)
for rodada in range(5):
    giro = rodada % len(VARIANTES)
    for variante in VARIANTES[giro:] + VARIANTES[:giro]:
        for modo in ("original", variante):
            arquivo = destino / f"{rodada + 1}-{variante}-{modo}.jsonl"
            if terminou(arquivo):
                continue
            inicio = time.monotonic()
            print(f"{rodada + 1} {variante} {modo} início", flush=True)
            with arquivo.open("w") as saida:
                subprocess.run(
                    [
                        "taskset", "-c", "22", "node", str(PASTA.parent / "bench.mjs"),
                        str(PASTA / modo), ",".join(PISTAS), ",".join(map(str, QUANTIDADES)), "60",
                    ],
                    env={**os.environ, "GUDE_F5": "1"},
                    stdout=saida,
                    check=True,
                )
            if not terminou(arquivo):
                raise RuntimeError(f"Matriz incompleta em {arquivo}")
            print(f"{rodada + 1} {variante} {modo} fim {time.monotonic() - inicio:.1f} s", flush=True)
