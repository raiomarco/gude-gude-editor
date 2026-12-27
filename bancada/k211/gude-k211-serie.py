#!/usr/bin/env python3
import fcntl
import json
import os
import signal
import subprocess
import sys
from datetime import datetime
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
PASTA = Path(__file__).resolve().parent
SAIDA = PASTA / "dados"
V300 = Path(sys.argv[1]).resolve()
SIMD = Path(sys.argv[2]).resolve()
CARGA = Path.home() / "liderancas/carga.tsv"
LOCK = Path.home() / "liderancas/carga.tsv.lock"
MARCA = f"gude-k211-serie-{os.getpid()}"


def load1():
    return float(Path("/proc/loadavg").read_text().split()[0])


def registrar(entrar):
    with LOCK.open("a") as trava:
        fcntl.flock(trava, fcntl.LOCK_EX)
        linhas = CARGA.read_text().splitlines(keepends=True) if CARGA.exists() else []
        if entrar:
            desde = datetime.now().astimezone().isoformat(timespec="seconds")
            linhas.append(f"gude\t{MARCA}\t{desde}\tK211 Rapier SIMD v3.0\t{os.getpid()}\n")
        else:
            linhas = [linha for linha in linhas if f"\t{MARCA}\t" not in linha]
        CARGA.write_text("".join(linhas))


def esperar_carga():
    while load1() > 60:
        print(f"load1 {load1():.1f} acima de 60; esperando", flush=True)
        subprocess.check_call(["sleep", "20"])


def rodar(cmd, destino=None):
    esperar_carga()
    print("+", " ".join(map(str, cmd)), f"load1={load1():.1f}", flush=True)
    if destino is None:
        subprocess.check_call(cmd, cwd=RAIZ)
        return
    with destino.open("w") as fh:
        subprocess.check_call(cmd, cwd=RAIZ, stdout=fh)


def main():
    SAIDA.mkdir(exist_ok=True)
    def encerrar(*_):
        raise SystemExit(143)
    signal.signal(signal.SIGTERM, encerrar)
    registrar(True)
    try:
        meta = {
            "inicio": datetime.now().astimezone().isoformat(timespec="seconds"),
            "load1_inicio": load1(),
            "v300": str(V300),
            "simd": str(SIMD),
            "node": subprocess.check_output(["node", "-v"], text=True).strip(),
        }
        (SAIDA / "meta-inicio.json").write_text(json.dumps(meta, indent=2) + "\n")
        rodar(["node", str(PASTA / "gude-k211-tempo.mjs"), str(V300), str(V300), "3", "600"], SAIDA / "tempo-aa.jsonl")
        rodar(["node", str(PASTA / "gude-k211-tempo.mjs"), str(V300), str(SIMD), "3", "600"], SAIDA / "tempo-abba.jsonl")
        rodar(["node", str(PASTA / "gude-k211-corrida.mjs"), str(V300), "v300", "cima1,cima2,cima3,cima4,tudo-caro", "200", "20", "180"], SAIDA / "corrida-v300-200.jsonl")
        rodar(["node", str(PASTA / "gude-k211-corrida.mjs"), str(SIMD), "simd", "cima1,cima2,cima3,cima4,tudo-caro", "200", "20", "180"], SAIDA / "corrida-simd-200.jsonl")
        rodar(["node", str(PASTA / "gude-k211-corrida.mjs"), str(V300), "v300", "cima1,tudo-caro", "1000", "20", "180"], SAIDA / "corrida-v300-1000.jsonl")
        rodar(["node", str(PASTA / "gude-k211-corrida.mjs"), str(SIMD), "simd", "cima1,tudo-caro", "1000", "20", "180"], SAIDA / "corrida-simd-1000.jsonl")
        for nome, repo in (("v300", V300), ("simd", SIMD)):
            a = SAIDA / f"estado-{nome}-node-a.json"
            b = SAIDA / f"estado-{nome}-node-b.json"
            rodar(["node", str(PASTA / "gude-k211-estado.mjs"), str(repo), "cima1", "200", "600"], a)
            rodar(["node", str(PASTA / "gude-k211-estado.mjs"), str(repo), "cima1", "200", "600"], b)
            rodar(["python3", str(PASTA / "gude-k211-chrome.py"), str(repo), str(PASTA / "gude-k211-chrome.html"), str(SAIDA / f"estado-{nome}-chrome.json"), "cima1", "200", "600"])
        meta["fim"] = datetime.now().astimezone().isoformat(timespec="seconds")
        meta["load1_fim"] = load1()
        (SAIDA / "meta-fim.json").write_text(json.dumps(meta, indent=2) + "\n")
        print("SERIE_OK", flush=True)
    finally:
        registrar(False)


if __name__ == "__main__":
    main()
