from datetime import datetime
from json import dumps
from pathlib import Path
from time import monotonic, sleep

NOMES = ["cpu", *(f"cpu{i}" for i in range(4, 12))]
LIMITE_LOAD1 = 16
OCIO_MINIMO = 70

def ler_cpus():
    linhas = Path("/proc/stat").read_text().splitlines()
    return {c[0]: tuple(map(int, c[1:9])) for c in map(str.split, linhas) if c[0] in NOMES}

prazo = monotonic() + 900
while monotonic() < prazo:
    antes = ler_cpus()
    sleep(10)
    depois = ler_cpus()
    ociosidade = {}
    for nome in NOMES:
        deltas = [fim - inicio for inicio, fim in zip(antes[nome], depois[nome])]
        ociosidade[nome] = 100 * deltas[3] / sum(deltas)

    geral = ociosidade["cpu"]
    afinidade = sum(ociosidade[nome] for nome in NOMES[1:]) / 8
    carga = Path("/proc/loadavg").read_text().split()
    apto = float(carga[0]) <= LIMITE_LOAD1 and min(geral, afinidade) >= OCIO_MINIMO
    print(dumps({"data": datetime.now().astimezone().isoformat(), "loadavg": carga,
                 "ocioso_host_pct": round(geral, 1), "ocioso_cpus_4_a_11_pct": round(afinidade, 1),
                 "apto": apto}), flush=True)
    if apto:
        break
else:
    raise SystemExit("Nenhuma janela de 10 s com ociosidade suficiente no prazo.")
