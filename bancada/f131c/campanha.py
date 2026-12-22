"""Condutor da F131c: um navegador novo por repetição, retomável.

Uso: python3 -I campanha.py <nome> <até-n> <prazo-epoch>
  nome "fidelidade": fita inteira da queda, sem corte; a 1ª força todos os RGBA.
  nome "campanha": corte no quadro 12; ímpares = (i), pares = (ii).
"""
import collections
import datetime
import fcntl
import json
import os
import pathlib
import shutil
import signal
import subprocess
import sys
import time

AQUI = pathlib.Path(__file__).resolve().parent
T = pathlib.Path("/tmp/gude-f131c-t")
V = T / "visual"
DADOS = AQUI / "dados"
RGBA = DADOS / "rgba"
F139 = pathlib.Path("/home/raiomarco/.t3/worktrees/gude-gude-editor/"
                    "t3-876521ec-c83b9f38d75979cf/bancada/f139/resultados/imagem-software.rc")
CARGA = pathlib.Path.home() / "liderancas/carga.tsv"
RARA, NOVA = "0708de4b", "aad3b9de"

nome, ate_n, prazo = sys.argv[1], int(sys.argv[2]), float(sys.argv[3])
saida = DADOS / f"{nome}.jsonl"
comum = json.loads((T / "comum.json").read_text())


def agora():
    return datetime.datetime.now().astimezone().isoformat(timespec="seconds")


def carga_linha(incluir):
    marca = f"gude\tgude-f131c-{nome}-{os.getpid()}\t"
    with open(str(CARGA) + ".lock", "a") as trava:
        fcntl.flock(trava, fcntl.LOCK_EX)
        if incluir:
            with open(CARGA, "a") as f:
                fcntl.flock(f, fcntl.LOCK_EX)
                f.write(f"{marca}{agora()}\tF131c {nome} (RTX, CPUs 8-15)\t{os.getpid()}\n")
        else:
            with open(CARGA, "r+") as f:
                fcntl.flock(f, fcntl.LOCK_EX)
                resto = [l for l in f.readlines() if not l.startswith(marca)]
                f.seek(0)
                f.writelines(resto)
                f.truncate()


def f139_na_rtx():
    r = subprocess.run(["systemctl", "--user", "show", "gude-f139b-imagem", "--timestamp=unix",
                        "-p", "ActiveState", "-p", "ActiveEnterTimestamp"], capture_output=True, text=True)
    d = dict(l.split("=", 1) for l in r.stdout.split("\n") if "=" in l)
    if d.get("ActiveState") not in ("active", "activating"):
        return False
    inicio = float(d.get("ActiveEnterTimestamp", "@0").lstrip("@") or 0)
    return F139.exists() and F139.stat().st_mtime > inicio


def esperar_vez():
    motivo = None
    while time.time() < prazo:
        novo = "carga" if os.getloadavg()[0] > 60 else "f139b na RTX" if f139_na_rtx() else None
        if not novo:
            return True
        if novo != motivo:
            print(agora(), "pausa:", novo, os.getloadavg()[0], flush=True)
            motivo = novo
        time.sleep(20)
    return False


def rodar(n):
    cond = "i" if nome == "fidelidade" or n % 2 else "ii"
    env = dict(os.environ, ALVOS="treze", F131C_COND=cond, F131C_COMUM=str(T / "comum.json"),
               F131C_ATE="0" if nome == "fidelidade" else "12")
    env.pop("F131C_TUDO", None)
    if nome == "fidelidade" and n == 1:
        env["F131C_TUDO"] = "1"
    shutil.rmtree(V / "e/rgba", ignore_errors=True)
    inicio, t0 = agora(), time.time()
    p = subprocess.Popen(["bash", str(V / "r/f131c.sh"), str(V), "f131c", "rtx", "1", "2", "1", "."],
                         env=env, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True,
                         start_new_session=True)
    try:
        out, err = p.communicate(timeout=1500)
    except subprocess.TimeoutExpired:
        # Só o meu grupo de processos e o meu escopo de navegador.
        os.killpg(p.pid, signal.SIGKILL)
        out, err = p.communicate()
        err += "\nTEMPO ESGOTADO"
        subprocess.run(["systemctl", "--user", "stop", f"gude-f131c-chromium-{p.pid}.scope"])
    reg = {"n": n, "cond": cond, "inicio": inicio, "s": round(time.time() - t0, 1),
           "load": round(os.getloadavg()[0], 1), "rc": p.returncode, "trios": {}, "variantes": [],
           "marcas_iguais": True, "ordem": []}
    for linha in out.split("\n"):
        if not linha.startswith("{"):
            continue
        x = json.loads(linha)
        if x["tipo"] == "ambiente":
            reg["ambiente"] = {k: x[k] for k in ("renderer", "chromium", "canvas", "raster", "node",
                                                  "memory", "cpus", "base", "arvores")}
            continue
        if x["tipo"] == "erro":
            reg["erro"] = x["erro"][-1500:]
            continue
        chave = "queda" if x["caso"]["queda"] else "normal"
        if x["tipo"] == "fita":
            reg["ordem"].append(f"{chave}:{x['id']}:w{int(x['worker'])}")
            for k in ("cameras", "fases", "cortes", "quedas"):
                ref = comum["marcas"][chave][k]
                obtido = x[k]
                if k != "quedas":
                    ref = ref[:len(obtido)]
                    if chave == "queda" and env["F131C_ATE"] == "12":
                        esperado = {"cameras": 12, "fases": 12, "cortes": 1}[k]
                        reg["marcas_iguais"] &= len(obtido) == esperado
                reg["marcas_iguais"] &= obtido == ref if (k != "quedas" or env["F131C_ATE"] == "0") else True
        if x["tipo"] == "trio":
            reg["trios"][chave] = {"ids": x["ids"], "estado": x["estadoSHA256"], "prefixo": x["prefixoSHA256"],
                                   "quadros": len(x["paginas"][0])}
            for pos, hashes in enumerate(x["paginas"], 1):
                for i, h in enumerate(hashes):
                    if h != comum[chave][i]:
                        reg["variantes"].append({"caso": chave, "quadro": i, "pos": pos,
                                                 "id": x["ids"][pos - 1], "hash": h})
    reg["ok"] = len(reg["trios"]) == 2 and "erro" not in reg
    if not reg["ok"]:
        reg["stderr"] = err[-1500:]
    if (V / "e/rgba").is_dir():
        RGBA.mkdir(parents=True, exist_ok=True)
        for f in (V / "e/rgba").iterdir():
            if not (RGBA / f.name).exists():
                shutil.copy(f, RGBA / f.name)
    return reg


feitas = [json.loads(l) for l in saida.read_text().split("\n") if l] if saida.exists() else []
DADOS.mkdir(exist_ok=True)


def parar(*_):
    raise SystemExit(143)


signal.signal(signal.SIGTERM, parar)
carga_linha(True)
try:
    n = max((r["n"] for r in feitas), default=0)
    falhas = 0
    while n < ate_n:
        if nome == "campanha" and any(v["hash"].startswith(NOVA) and v["id"] == "base"
                                      for r in feitas for v in r["variantes"]):
            print("aad3b9de saiu na v2.97; fim", flush=True)
            break
        if not esperar_vez():
            print("prazo", flush=True)
            break
        n += 1
        reg = rodar(n)
        with open(saida, "a") as f:
            f.write(json.dumps(reg) + "\n")
            f.flush()
            os.fsync(f.fileno())
        feitas.append(reg)
        resumo = collections.Counter((v["caso"], v["quadro"], v["pos"], v["hash"][:8]) for v in reg["variantes"])
        print(agora(), n, reg["cond"], "ok" if reg["ok"] else "FALHA", reg["s"], reg["load"],
              "marcas" if reg["marcas_iguais"] else "MARCAS DIFEREM", list(resumo)[:12], flush=True)
        falhas = 0 if reg["ok"] else falhas + 1
        if falhas >= 5:
            print("cinco falhas seguidas; fim", flush=True)
            break
finally:
    carga_linha(False)
