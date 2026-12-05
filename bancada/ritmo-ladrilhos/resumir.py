"""Calcula medianas pareadas e atribui as amostras de CPU do CDP."""
from collections import Counter, defaultdict
from gzip import open as abrir_gzip
import json
from pathlib import Path
from statistics import median
import sys


def ler(caminho):
    abrir = abrir_gzip if caminho.suffix == ".gz" else open
    with abrir(caminho, "rt") as arquivo:
        return [json.loads(linha) for linha in arquivo]


def resumir_amostras(caminho):
    grupos = defaultdict(dict)
    for linha in ler(caminho):
        if "par" not in linha:
            continue
        assert not linha.get("falha") and not linha.get("erros"), linha
        chave = linha["perfil"], linha["par"]
        grupos[chave][linha["rodada"], linha["lado"]] = linha
    for grupo, linhas in sorted(grupos.items()):
        rodadas = sorted({rodada for rodada, _ in linhas})
        a, b = ([linhas[i, lado] for i in rodadas] for lado in ("original", "candidata"))
        print(caminho.name, *grupo, "pares", len(rodadas))
        for campo, escala in (("ritmo", 100), ("fps", 1), ("fisicaP95", 1), ("desenhoP95", 1)):
            x, y = ([linha[campo] * escala for linha in lado] for lado in (a, b))
            deltas = [round(j - i, 2) for i, j in zip(x, y)]
            print(campo, round(median(x), 2), round(median(y), 2), "deltas", deltas)
        for nome in ("ladrilhos", "tremor e fade", "topos dos postes"):
            if "etapasP95" not in a[0]:
                break
            x, y = ([linha["etapasP95"][nome] for linha in lado] for lado in (a, b))
            if x and None not in x + y:
                print(nome, round(median(x), 2), round(median(y), 2),
                      "deltas", [round(j - i, 2) for i, j in zip(x, y)])
        if "timeline" not in a[0]:
            continue
        for lado in (a, b):
            quadros = [q for linha in lado for q in linha["timeline"]]
            print("passos:", dict(sorted(Counter(q[5] for q in quadros).items())),
                  "teto:", sum(q[6] for q in quadros), "quadros:", len(quadros),
                  "passos descartados:", sum(q[4] - q[5] for q in quadros))


def resumir_perfil(caminho):
    perfil = json.loads(caminho.read_text())
    funcoes = {n["id"]: n["callFrame"]["functionName"] for n in perfil["nodes"]}
    pais = {filho: n["id"] for n in perfil["nodes"] for filho in n.get("children", [])}
    contagem = Counter()
    total = len(perfil["samples"])
    for no in perfil["samples"]:
        pilha = []
        while no:
            pilha.append(funcoes[no])
            no = pais.get(no)
        if "passo" in pilha:
            grupo = "física"
        elif "desenharQuadro" in pilha:
            grupo = "desenho"
        elif "(idle)" in pilha:
            grupo = "ocioso"
        elif "(garbage collector)" in pilha:
            grupo = "GC"
        else:
            grupo = "outros"
        contagem[grupo] += 1
    return {grupo: quantidade * 100 / total for grupo, quantidade in contagem.items()}


pasta = Path(sys.argv[1])
caminhos = [caminho for prefixo in ("ritmo", "queda") for caminho in pasta.glob(f"{prefixo}*.jsonl*")]
for caminho in sorted(caminhos):
    resumir_amostras(caminho)
perfis = defaultdict(list)
for caminho in sorted(pasta.glob("cpu-*.json")):
    _, perfil, par, _, lado = caminho.stem.split("-")
    perfis[perfil, par, lado].append(resumir_perfil(caminho))
for chave, amostras in sorted(perfis.items()):
    print("CDP CPU", *chave, len(amostras),
          {grupo: round(median(a.get(grupo, 0) for a in amostras), 1)
           for grupo in ("física", "desenho", "ocioso", "GC", "outros")})
