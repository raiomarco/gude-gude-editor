from json import loads
from pathlib import Path
import sys

arquivo = Path(sys.argv[1])
dados = [loads(linha) for linha in arquivo.read_text().splitlines()]
pistas = {r["pista"]: r for r in dados if "mediana" in r}
assert pistas.keys() == {"longa", "maratona"}
assert all(r["pares"] >= 3 for r in pistas.values())

def num(v):
    return f"{v:.2f}".replace(".", ",")

nomes = {
    "js": "Heap JS após sair (MiB)",
    "pss": "PSS após sair (MiB)",
    "pssCaida": "PSS liberado ao sair (MiB)",
    "reentrada": "Reentrada até o primeiro 3D (s)",
}
print("## Memória e reentrada")
print()
print("Cada par usa dois processos novos do Chromium, um por revisão, alternando a ordem. A medida de memória usa o ciclo 30, após dois quadros no editor e coleta de lixo pelo CDP. A reentrada é a mediana dos ciclos 2 a 30. O A/A é a diferença absoluta entre as tomadas da base, com a mediana e o máximo informados por pista.")
print()
print("| Pista | Medida | Base | Candidata | A/A mediano | A/A máximo |")
print("| --- | --- | ---: | ---: | ---: | ---: |")
for pista in ["maratona", "longa"]:
    for campo, titulo in nomes.items():
        m = pistas[pista]["mediana"][campo]
        valores = [num(m[k]) for k in ["base", "candidata", "aa", "aaMax"]]
        print("|", pista.capitalize(), "|", titulo, "|", " | ".join(valores), "|")
print()
for pista in ["maratona", "longa"]:
    medidas = pistas[pista]["mediana"]
    assert medidas["sombra"]["base"] > 18_000_000 and medidas["sombra"]["candidata"] == 0
    assert [medidas["aviso"][k] for k in ("base", "candidata")] == [1, 0]
    assert [medidas["raf"][k] for k in ("base", "candidata")] == [2, 1]
    print(f"Na {pista.capitalize()}, a memória linear do Rapier ao sair ficou em {num(medidas['wasm']['base'])} → {num(medidas['wasm']['candidata'])} MiB.")
print()
print("Nas duas pistas, as sombras retidas passaram de 18,0 milhões de pixels a zero e o timer do aviso passou de um a zero. A reentrada na mesma tarefa passou de dois para um callback por quadro.")
print()
for pista in ["maratona", "longa"]:
    m = pistas[pista]["mediana"]["reentrada"]
    sentido = "menor" if m["diferenca"] < 0 else "maior"
    supera_aa = abs(m["diferenca"]) > m["aaMax"]
    frase = "acima do maior desvio A/A" if supera_aa else "dentro da variação A/A"
    print(f"O tempo de reentrada ficou {num(abs(m['diferenca']))} s {sentido} pela mediana das diferenças dos pares da {pista.capitalize()}, {frase}.")
