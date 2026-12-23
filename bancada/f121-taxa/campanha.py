"""Condutor da F121-taxa: um navegador novo por trio, retomável.

Uso: python3 -I campanha.py <etapa> <prazo-epoch>
Etapas (o plano é fixo, com semente; reinício continua do próximo item):
  fumaca    1 trio de cada condição e 1 com cada erro plantado
  rtx       120 rodadas de A, B e C, mais 6 trios plantados por condição;
            depois só C, até o prazo
  software  varredura curta, determinística
"""
import datetime
import fcntl
import json
import os
import pathlib
import random
import shutil
import signal
import subprocess
import sys
import time

AQUI = pathlib.Path(__file__).resolve().parent
T = pathlib.Path.home() / ".cache/gude-f121t"
V = T / "visual"
DADOS = AQUI / "dados"
CARGA = pathlib.Path.home() / "liderancas/carga.tsv"
etapa, prazo = sys.argv[1], float(sys.argv[2])
saida = DADOS / f"{etapa}.jsonl"
COMUM = json.loads((T / "comum.json").read_text())

# condição: (série do acervo, caso, quadros a pintar; 0 = fita inteira)
COND = {
    "A": ("cortes-rtx-2-2-w1", "tudo-caro-queda-2-1280x720", 28),
    "B": ("f73-rtx-1-2-w1", "cima4-normal-1-1920x1080", 0),
    "C": ("f73-rtx-2-2-w0", "cima4-normal-2-1920x1080", 3),
}
for dpr in (1, 2):
    for w in (0, 1):
        for pista in ("cima4", "tudo-caro"):
            COND[f"S-{pista}-{dpr}-w{w}"] = (f"f73-software-{dpr}-2-w{w}", f"{pista}-normal-{dpr}-1280x720", 0)
            COND[f"Q-{pista}-{dpr}-w{w}"] = (f"cortes-software-{dpr}-2-w{w}", f"{pista}-queda-{dpr}-1280x720", 0)


def plano():
    r = random.Random(121)
    if etapa == "fumaca":
        return [(c, x) for x in ("direita", "curto1", "curto2") for c in "ABC"]
    if etapa == "software":
        return [(c, x) for x in ("direita", "curto2") for c in COND if len(c) > 1
                if x == "direita" or c.startswith("S-") and "-1-w0" in c]
    itens = []
    for rodada in range(120):
        bloco = [(c, "direita") for c in "ABC"]
        if rodada % 20 == 5:
            bloco += [(c, "curto1" if rodada % 40 == 5 else "curto2") for c in "ABC"]
        r.shuffle(bloco)
        itens += bloco
    return itens + [("C", "direita")] * 2000


def ordens():
    """Posição do alvo sorteada em blocos de três, equilibrada por condição."""
    r, sobra = random.Random(1210), {}
    for c, alvo in plano():
        fila = sobra.setdefault((c, alvo), [])
        if not fila:
            fila += r.sample([0, 1, 2], 3)
        resto = ["base", "v297w"]
        r.shuffle(resto)
        resto.insert(fila.pop(), alvo)
        yield c, alvo, resto


def agora():
    return datetime.datetime.now().astimezone().isoformat(timespec="seconds")


def carga_linha(incluir):
    marca = f"gude\tgude-f121t-{etapa}-{os.getpid()}\t"
    with open(str(CARGA) + ".lock", "a") as trava:
        fcntl.flock(trava, fcntl.LOCK_EX)
        if incluir:
            with open(CARGA, "a") as f:
                f.write(f"{marca}{agora()}\tF121 taxa {etapa}\t{os.getpid()}\n")
        else:
            with open(CARGA, "r+") as f:
                resto = [l for l in f.readlines() if not l.startswith(marca)]
                f.seek(0)
                f.writelines(resto)
                f.truncate()


def esperar_vez():
    avisou = False
    while time.time() < prazo:
        if os.getloadavg()[0] <= 60:
            return True
        if not avisou:
            print(agora(), "pausa: carga", os.getloadavg()[0], flush=True)
            avisou = True
        time.sleep(5)
    return False


def rodar(n, cond, alvo, ordem):
    serie, caso, ate = COND[cond]
    bateria, perfil, dpr, custo, w = serie.split("-")
    comum = COMUM[f"{serie}/{caso}"]
    arq = T / f"comum-{etapa}.json"
    arq.write_text(json.dumps(comum))
    env = dict(os.environ, ALVOS=f"v297w {alvo}", F121T_ORDEM=",".join(ordem), F121T_COMUM=str(arq),
               F121T_ATE=str(ate), F121T_BATERIA=bateria, F121T_TAMANHO=caso.rsplit("-", 1)[1])
    rgba = V / f"e/rgba-{perfil}"
    shutil.rmtree(rgba, ignore_errors=True)
    inicio, t0 = agora(), time.time()
    p = subprocess.Popen(["bash", str(V / "r/f121t.sh"), str(V), "f121t", perfil, dpr, custo, w[1], f"^{caso}$"],
                         env=env, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, start_new_session=True)
    try:
        out, err = p.communicate(timeout=900 if etapa == "software" else 240)
    except (subprocess.TimeoutExpired, SystemExit) as e:
        os.killpg(p.pid, signal.SIGKILL)  # só o grupo que este condutor abriu
        subprocess.run(["systemctl", "--user", "stop", f"gude-f121t-chromium-{p.pid}.scope"], capture_output=True)
        if isinstance(e, SystemExit):
            raise
        out, err = p.communicate()
        err += "\nTEMPO ESGOTADO"
    reg = {"n": n, "cond": cond, "alvo": alvo, "ordem": ordem, "inicio": inicio, "s": round(time.time() - t0, 1),
           "load": round(os.getloadavg()[0], 1), "rc": p.returncode, "variantes": [], "ok": False}
    for linha in out.split("\n"):
        if not linha.startswith("{"):
            continue
        x = json.loads(linha)
        if x["tipo"] == "ambiente":
            reg["ambiente"] = {k: x[k] for k in ("renderer", "chromium", "canvas", "raster", "node", "base", "arvores")}
        elif x["tipo"] == "erro":
            reg["erro"] = x["erro"][-1500:]
        elif x["tipo"] == "trio":
            assert x["ids"] == ordem
            reg["estados"], reg["quadros"] = x["estados"], [len(f) for f in x["paginas"]]
            reg["variantes"] = [{"pos": k, "id": ordem[k], "quadro": i, "hash": h}
                                for k, f in enumerate(x["paginas"]) for i, h in enumerate(f) if h != comum[i]]
            reg["ok"] = True
    if not reg["ok"]:
        reg["stderr"] = err[-1500:]
    if rgba.is_dir():
        (DADOS / "rgba").mkdir(parents=True, exist_ok=True)
        for f in rgba.iterdir():
            if not (DADOS / "rgba" / f.name).exists():
                shutil.copy(f, DADOS / "rgba" / f.name)
    return reg


def parar(*_):
    raise SystemExit(143)


DADOS.mkdir(exist_ok=True)
signal.signal(signal.SIGTERM, parar)
feitas = [json.loads(l) for l in saida.read_text().split("\n") if l] if saida.exists() else []
prontos = {r["n"] for r in feitas}
carga_linha(True)
falhas = 0
try:
    for n, (cond, alvo, ordem) in enumerate(ordens(), 1):
        if n in prontos:
            continue
        if not esperar_vez():
            print(agora(), "prazo", flush=True)
            break
        reg = rodar(n, cond, alvo, ordem)
        with open(saida, "a") as f:
            f.write(json.dumps(reg) + "\n")
            f.flush()
            os.fsync(f.fileno())
        print(agora(), n, cond, alvo, "ok" if reg["ok"] else "FALHA", reg["s"], reg["load"],
              "estado igual" if len(set(reg.get("estados", []))) == 1 else "ESTADO DIFERE",
              [(v["id"], v["quadro"], v["hash"][:8]) for v in reg["variantes"]][:8], len(reg["variantes"]), flush=True)
        falhas = 0 if reg["ok"] else falhas + 1
        if falhas >= 5:
            print("cinco falhas seguidas; fim", flush=True)
            break
    else:
        print(agora(), "plano completo", flush=True)
finally:
    carga_linha(False)
