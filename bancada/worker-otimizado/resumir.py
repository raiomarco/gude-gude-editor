#!/usr/bin/env python3
import json
import sys
from collections import defaultdict
from pathlib import Path
from statistics import median

pasta = Path(sys.argv[1] if len(sys.argv) >= 2 else "evidencias")
perfis = sys.argv[2:] or ("software", "rtx")


def registros(nome):
    with (pasta / nome).open() as arquivo:
        return [json.loads(linha) for linha in arquivo]


for perfil in perfis:
    linhas = registros(f"{perfil}.jsonl")
    if perfil == "software" and (pasta / "software-restante.jsonl").exists():
        linhas += registros("software-restante.jsonl")
    casos = [r for r in linhas if r["tipo"] == "pixel"]
    chaves = {(r["pista"], r["n"], r["modo"], r["queda"], r["dpr"]) for r in casos}
    assert all((r["pista"], r["n"], r["modo"], r["queda"], r["dpr"]) in chaves
               for r in linhas if r["tipo"] == "falha")
    assert len(casos) == 32, (perfil, len(casos))
    for dpr in (1, 2):
        grupo = [r for r in casos if r["dpr"] == dpr]
        assert len(grupo) == 16
        assert all(r["tipo"] == "pixel" and r["controle"] for r in grupo)
        quadros = sum(r["quadros"] for r in grupo)
        print(perfil, "DPR", dpr, quadros,
              *(sum(r[k] for r in grupo) for k in ("aa", "rgba", "divergencias", "off")))


series = [(perfil, "principal", f"tempo-{perfil}.jsonl", 3 if perfil == "rtx" else 2) for perfil in perfis]
repeticao = "tempo-software-simples-repeticao.jsonl"
if "software" in perfis and (pasta / repeticao).exists():
    series.append(("software", "repetição", repeticao, 1))

for perfil, serie, nome, total in series:
    grupos = defaultdict(dict)
    for r in registros(nome):
        if r["tipo"] == "tempo":
            grupos[r["modo"], r["dpr"]][r["serie"], r["par"], r["lado"]] = r
    assert len(grupos) == total
    for (modo, dpr), tomadas in grupos.items():
        assert len(tomadas) == 20
        aa = [(tomadas["A", i, 1], tomadas["A", i, 2]) for i in range(1, 6)]
        ab = [(tomadas["B", i, 1], tomadas["B", i, 2]) for i in range(1, 6)]
        assert all(a["id"] == b["id"] == "original" for a, b in aa)
        assert all(a["id"] == "original" and b["id"] == "candidato" for a, b in ab)
        assert all(not r["erro"] and not r["pausou"] for r in tomadas.values())

        def diffs(pares, campo):
            return [b[campo] - a[campo] for a, b in pares]

        def lado(indice, campo):
            return median(par[indice][campo] for par in ab)

        ruido = max(abs(d) for d in diffs(aa, "fps"))
        ganhos = diffs(ab, "fps")
        print(json.dumps({
            "perfil": perfil, "serie": serie, "modo": modo, "dpr": dpr,
            "fps_original": lado(0, "fps"), "fps_worker": lado(1, "fps"),
            "ganho_pareado": median(ganhos),
            "ganho_percentual_pareado": 100 * median(b["fps"] / a["fps"] - 1 for a, b in ab),
            "aa_maior_delta_absoluto": ruido,
            "pares_acima_aa": sum(d > ruido for d in ganhos),
            "ganhos": ganhos,
            "aa_ganhos": diffs(aa, "fps"),
            "ritmo_original": lado(0, "ritmo"), "ritmo_worker": lado(1, "ritmo"),
            "p95_original": lado(0, "p95"), "p95_worker": lado(1, "p95"),
            "carga_min": min(r["carga"][0] for r in tomadas.values()),
            "carga_max": max(r["carga"][0] for r in tomadas.values()),
        }, ensure_ascii=False))
