"""Confere a cobertura de cada combinação e calcula os ganhos pareados de FPS."""
from collections import defaultdict
import json
from pathlib import Path
from statistics import median
import sys

dados = Path(sys.argv[1])
perfis = ("a", "b")
motores = (0, 1)
custos = (2, 9)
dprs = (1, 2)
esperados = {}
for perfil in perfis:
    esperados[f"checkpoints-{perfil}"] = ("pixels", 32)
    for worker in motores:
        esperados[f"arrasto-{perfil}-w{worker}"] = ("conjunto-base", 8)
        esperados[f"fps-{perfil}-w{worker}"] = ("tomada", 15)
        for custo in custos:
            esperados[f"f73-{perfil}-w{worker}-{custo}"] = ("tomada", 40)
            esperados[f"cortes-{perfil}-w{worker}-{custo}"] = ("conjunto-base", 6)
            for dpr in dprs:
                esperados[f"r5-{perfil}-w{worker}-{custo}-dpr{dpr}"] = ("prova", 15)

def registros(nome):
    caminho = dados / f"{nome}.jsonl"
    if caminho.is_file():
        return [json.loads(linha) for linha in caminho.read_text().splitlines() if linha.startswith("{")]
    return []

def concluiu(nome):
    caminho = dados / f"{nome}.err"
    return caminho.is_file() and "Finished with result: success" in caminho.read_text()

print("prova\tcasos\tesperado\tquadros-rgba\tfora-do-conjunto\testado")
incompletas = []
for nome, (tipo, n) in esperados.items():
    registros_da_prova = registros(nome)
    casos = [r for r in registros_da_prova if r.get("tipo") == tipo]
    quadros = sum(r.get("quadros", 0) for r in casos if isinstance(r.get("quadros", 0), int))
    faltas = sum(len(r.get("falta", [])) for r in casos)
    certo = len(casos) == n and faltas == 0 and concluiu(nome)
    if not certo:
        incompletas.append(nome)
    print(nome, len(casos), n, quadros, faltas, "OK" if certo else "Pendente ou reprovada", sep="\t")

print("\nperfil\tworker\tbase-fps\tcandidata-fps\tganho-fps\ta-a-fps\ttrios-acima-aa")
for perfil in perfis:
    for worker in motores:
        trios = defaultdict(dict)
        for d in registros(f"fps-{perfil}-w{worker}"):
            if d.get("tipo") == "tomada":
                trios[d["par"]][d["id"]] = d["fps"]
        completos = [(t["base"], t["candidata"], t["aa"]) for t in trios.values() if len(t) == 3]
        if not completos:
            continue
        bases = [(a + aa) / 2 for a, _, aa in completos]
        candidatas = [b for _, b, _ in completos]
        ganhos = [a - b for a, b in zip(candidatas, bases)]
        ruido = [abs(a - aa) for a, _, aa in completos]
        medianas = [f"{median(s):.2f}" for s in (bases, candidatas, ganhos, ruido)]
        n = sum(g > a for g, a in zip(ganhos, ruido))
        print(perfil, worker, *medianas, f"{n}/{len(completos)}", sep="\t")

for nome in ("fisica", "recuo-worker", "recomecar", *(
    f"{etapa}-{perfil}" for etapa in ("tempo-checkpoints", "tempo-abertura", "tempo-arrasto") for perfil in perfis
)):
    if not concluiu(nome):
        incompletas.append(nome)

if incompletas:
    print("Pendente ou reprovada: " + ", ".join(incompletas), file=sys.stderr)
    sys.exit(1)
