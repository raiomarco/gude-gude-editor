"""Hash comum de cada quadro da base, tirado do acervo da F121.

Uso: python3 -I comum.py <bancada/f121/dados/imagem extraído> <saída.json>
"""
import collections, gzip, json, pathlib, sys
R = pathlib.Path(sys.argv[1])
saida = {}
for arq in sorted(R.glob("*.jsonl.gz")):
    if not arq.name.startswith(("f73-", "cortes-")):
        continue
    serie = arq.name.split(".")[0]
    casos = collections.defaultdict(list)
    for l in gzip.open(arq, "rt"):
        x = json.loads(l)
        if x["tipo"] == "controle":
            casos[x["caso"]["nome"]].append(x["hashes"])
    for nome, c in casos.items():
        for extra in ("completas", "entradas"):
            f = R / f"repinturas/{serie}_{nome}_{extra}.jsonl.gz"
            if f.exists():
                c += [x["hashes"] for x in map(json.loads, gzip.open(f, "rt")) if x["tipo"] == "entrada"]
        n = max(map(len, c))
        saida[f"{serie}/{nome}"] = [collections.Counter(h[i] for h in c if i < len(h)).most_common(1)[0][0] for i in range(n)]
pathlib.Path(sys.argv[2]).write_text(json.dumps(saida))
print(len(saida), "casos")
