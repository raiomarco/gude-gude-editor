from collections import Counter
from json import loads
from pathlib import Path
import sys

pasta = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).parent
def ler(p):
    return [loads(linha) for linha in p.read_text().splitlines()]

for dpr in [1, 2]:
    dados = ler(pasta / "log" / f"r5-{dpr}.jsonl")
    provas = [r for r in dados if r["tipo"] == "prova"]
    erros = [r for r in dados if r["tipo"] == "erro"]
    assert not erros, erros
    assert len(provas) == 8, [r["caso"] for r in provas]
    totais = Counter()
    for prova in provas:
        assert not any(prova[k] for k in ("rgba", "estados", "instaveis")), prova["caso"]
        assert prova["controle"] and prova["cameras"], prova["caso"]
        totais[prova["caso"].split("/")[0]] += prova["quadros"]
    print(f"R5 DPR {dpr} {dict(totais)}. Total {sum(totais.values())} quadros idênticos.")

for custo in [2, 9]:
    dados = ler(pasta / "f85-exec/prova/f81/evidencias" / f"extra-b-w0-{custo}.jsonl")
    provas = [r for r in dados if r["tipo"] == "tomada"]
    erros = [r for r in dados if r["tipo"] == "erro"]
    assert not erros, erros
    assert len(provas) == 4, [r["caso"] for r in provas]
    for prova in provas:
        assert prova["custo"] == custo and prova["quadros"] == 93
        assert len({c["id"] for c in prova["cortes"]}) == len(prova["cortes"]) == 6
        assert {"seguindo/queda", "parada/queda"} <= {f[0] for f in prova["fases"]}
        assert prova["camerasPintadas"] == prova["camerasOriginais"]
        assert len(prova["camerasPintadas"]) == 93
        assert all(r["aberturaIgual"] and not r["rgba"] and not r["estados"]
                   for r in [*prova["aa"], prova["candidata"]]), prova["caso"]
        assert prova["hashes"]["v27"] == prova["hashes"]["candidata"]
    print(f"F85 {custo} ms. 372 quadros e 4 aberturas idênticos.")
