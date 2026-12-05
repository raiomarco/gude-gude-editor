import gzip
import json
import math
import statistics
import sys
from collections import Counter, defaultdict

def ler(caminho):
    abrir = gzip.open if caminho.endswith(".gz") else open
    with abrir(caminho, "rt", encoding="utf-8") as arquivo:
        return [d for linha in arquivo if "id" in (d := json.loads(linha))]

def p95(medidas):
    return sorted(medidas)[math.ceil(.95 * len(medidas)) - 1]

def metrica(tomada, nome):
    quadros = tomada["quadros"]
    if nome == "perdidos":
        return 100 * sum(q["raf"] > 20 for q in quadros) / len(quadros)
    return p95([q[nome] for q in quadros])

lados = ["base", "antiga", "alvo"]
grupos = defaultdict(lambda: defaultdict(dict))
tomadas = ler(sys.argv[1])
if len(sys.argv) == 3:
    suplemento = ler(sys.argv[2])
    cenas_repetidas = {t["id"] for t in suplemento}
    tomadas = [t for t in tomadas if t["id"] not in cenas_repetidas] + suplemento
for tomada in tomadas:
    lados_da_repeticao = grupos[tomada["id"]][tomada["r"]]
    assert tomada["lado"] not in lados_da_repeticao, "Tomada repetida"
    lados_da_repeticao[tomada["lado"]] = tomada

contagem = defaultdict(Counter)
regressoes = defaultdict(list)
print("| Cenário | Desenho p95 (ms) | Principal p95 (ms) | rAF p95 (ms) | Vsync perdido (%) |")
print("| --- | ---: | ---: | ---: | ---: |")
for cenario, repeticoes in grupos.items():
    assert len(repeticoes) >= 2, f"Cenário sem repetição: {cenario}"
    assert all(len(rep) == 3 for rep in repeticoes.values()), f"Trio incompleto: {cenario}"
    for resp in repeticoes.values():
        campos = ('assinatura','vivas','cortes')
        assert len({tuple(d[k] for k in campos) for d in resp.values()}) == 1, cenario
        assert len({json.dumps(d["estado"], sort_keys=True) for d in resp.values()}) == 1, cenario
    def mediana(lado, coluna):
        return statistics.median(metrica(rep[lado], coluna) for rep in repeticoes.values())
    def formatar(coluna):
        return " / ".join(f"{mediana(lado, coluna):.1f}".replace(".", ",") for lado in lados)
    for lado in lados:
        if round(mediana(lado, "principal"), 1) > 16.7:
            contagem["principal acima de 16,7"][lado] += 1
        if round(mediana(lado, "desenho"), 1) > 16.7:
            contagem["desenho acima de 16,7"][lado] += 1
    for lado in lados[1:]:
        for coluna, margem in (("desenho", 1), ("perdidos", 10)):
            ganhos = [metrica(rep[lado], coluna) - metrica(rep["base"], coluna) for rep in repeticoes.values()]
            if all(g >= margem for g in ganhos):
                regressoes[lado, coluna].append(cenario)
    print(f"| {cenario} | {formatar('desenho')} | {formatar('principal')} | {formatar('raf')} | {formatar('perdidos')} |")

print(dict(contagem), file=sys.stderr)
for k, v in regressoes.items():
    print(k, len(v), v, file=sys.stderr)
