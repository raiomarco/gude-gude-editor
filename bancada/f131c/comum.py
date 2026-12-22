"""Hashes comuns e marcadores da série original, tirados do acervo da F131."""
import collections, gzip, json, pathlib, sys

fonte = pathlib.Path(__file__).parent.parent / "f131/dados/imagem/treze-canhoes-rtx-1-2-w1.jsonl.gz"
linhas = [json.loads(l) for l in gzip.open(fonte, "rt")]
saida = {"estado": {}, "prefixo": {}, "marcas": {}}
for queda, chave in ((False, "normal"), (True, "queda")):
    caso = [x for x in linhas if x.get("caso", {}).get("queda") is queda]
    ctr = [x["hashes"] for x in caso if x["tipo"] == "controle"]
    saida[chave] = [collections.Counter(c[i] for c in ctr).most_common(1)[0][0] for i in range(len(ctr[0]))]
    saida["estado"][chave] = next(x["estadoSHA256"] for x in caso if x["tipo"] == "amostra")
    fita = next(x for x in caso if x["tipo"] == "fita")
    saida["marcas"][chave] = {k: fita[k] for k in ("cameras", "fases", "cortes", "quedas")}
    lote = next((x for x in caso if x["tipo"] == "lote"), None)
    if lote:
        saida["prefixo"][chave] = lote["estadoPrefixo"]
pathlib.Path(sys.argv[1]).write_text(json.dumps(saida))
