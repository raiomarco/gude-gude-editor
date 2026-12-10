from collections import Counter
from hashlib import sha256
from pathlib import Path
import gzip
import json
import sys

largura, altura = 2560, 1440
grupo = Path(sys.argv[1])
amostras = []
for linha in (linha for nome in sys.argv[2:] for linha in (grupo / nome).read_text().splitlines()):
    if not linha.startswith("{"):
        continue
    obj = json.loads(linha)
    if obj["tipo"] != "tomada":
        continue
    arquivo = grupo / f"rgba-{obj['etapa']}-{obj['dir']}-{obj['numero']}.bin.gz"
    dados = gzip.decompress(arquivo.read_bytes())
    assert len(dados) == largura * altura * 4
    digest = sha256(dados).hexdigest()
    quadro = obj["quadro"]
    assert digest == quadro["rgba"], (arquivo, digest)
    amostras.append((obj, dados))

ref, base = amostras[0]
comparacoes = []
for tomada, dados in amostras[1:]:
    componentes = Counter()
    mudancas = []
    if dados != base:
        for i in range(0, len(base), 4):
            original, alternativo = base[i:i + 4], dados[i:i + 4]
            if original == alternativo:
                continue
            y, x = divmod(i // 4, largura)
            mudancas.append([x, y, list(original), list(alternativo)])
            for canal, a, b in zip("RGBA", original, alternativo, strict=True):
                if a != b:
                    componentes[(canal, b - a)] += 1
    comparacoes.append({
        "etapa": tomada["etapa"], "dir": tomada["dir"], "numero": tomada["numero"], "rgba": tomada["quadro"]["rgba"],
        "pixelsDiferentes": len(mudancas),
        "canais": [[canal, delta, n] for (canal, delta), n in sorted(componentes.items())],
        "limites": ([min(m[0] for m in mudancas), min(m[1] for m in mudancas),
                     max(m[0] for m in mudancas), max(m[1] for m in mudancas)] if mudancas else None),
        "primeirasDiferencas": mudancas[:16],
        "estadoIgual": (tomada["quadro"]["estado"] == ref["quadro"]["estado"]
                        if "estado" in tomada["quadro"] and "estado" in ref["quadro"] else None),
    })
print(json.dumps({"referencia": {"dir": ref["dir"], "numero": ref["numero"], "rgba": ref["quadro"]["rgba"]},
                  "comparacoes": comparacoes}, ensure_ascii=False, indent=2))
