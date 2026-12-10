from collections import Counter, defaultdict
from gzip import open as gzip_open
from json import dumps, loads
from pathlib import Path
from statistics import median
import sys

etapa, pasta = sys.argv[1:]
pasta = Path(pasta)

def ler(prefixo):
    caminhos = sorted([*pasta.glob(f"{prefixo}*.jsonl"), *pasta.glob(f"{prefixo}*.jsonl.gz")])
    for caminho in caminhos:
        abrir = gzip_open if caminho.suffix == ".gz" else open
        with abrir(caminho, "rt") as f:
            yield from map(loads, f)

dados = list(ler(etapa))
assert dados, f"Sem dados em {etapa}"
renderers = Counter(r["renderer"] for r in dados if r["tipo"] == "renderer-tomada")
assert renderers
erros = [r for r in dados if r["tipo"] in ("erro", "erro-tempo")]
resumo = {"etapa": etapa, "renderers": renderers, "erros": erros}

def intervalo(valores):
    return dict(mediana=median(valores), minimo=min(valores), maximo=max(valores))

if etapa == "a-fps":
    pares = [r for r in dados if r["tipo"] == "tempo"]
    resumo["pares"] = len(pares)
    assert len(pares) >= 12
    assert sum(renderers.values()) == len(pares) * 3
    for r in pares:
        assert not any(v["erro"] or v["pausou"] or v["fps"] <= 0 for v in r["resultados"].values()), r
    base, aa, alvo = ([r["resultados"][id]["fps"] for r in pares] for id in ("A", "A2", "B"))
    ganhos = [100 * (b / median([a, a2]) - 1) for a, a2, b in zip(base, aa, alvo)]
    variacao = [100 * abs(a - a2) / median([a, a2]) for a, a2 in zip(base, aa)]
    legados = [100 * (b / a - 1) for a, b in zip(base, alvo)]
    variacao_legada = [100 * abs(a2 / a - 1) for a, a2 in zip(base, aa)]
    resumo.update(base_fps=intervalo(base + aa), candidata_fps=intervalo(alvo),
                  ganho_pareado_pct=intervalo(ganhos), aa_pareado_pct=intervalo(variacao),
                  ganho_metodo_anterior_pct=intervalo(legados), aa_metodo_anterior_pct=intervalo(variacao_legada),
                  carga1=intervalo([v["carga"][0] for r in pares for v in r["resultados"].values()]))
elif etapa.endswith("fluxo"):
    esperado = 214 if etapa == "a-fluxo" else 158
    por_grupo = defaultdict(Counter)
    casos = defaultdict(set)
    controles = defaultdict(list)
    for r in ler(etapa.replace("fluxo", "controle")):
        if r["tipo"] == "controle-extra":
            controles[(r["dpr"], r["caso"])].append(r)
    for r in dados:
        if r["tipo"] != "prova":
            continue
        chave = r["dpr"], r["worker"]
        casos[chave].add(r["caso"])
        grupo = por_grupo[chave]
        quadro_aa = r["quadros"]
        controle = r["controles"]
        camera = r["cameras"]
        candidato = r["quadrosB"]
        extras = controles[(r["dpr"], r["caso"])]
        diferencas = set(r["rgba"])
        if extras:
            assert len(controle) + len(extras) >= 300
            assert all(v["camera"] == camera for v in extras)
            for i in r["rgba"]:
                if i == 0 and any(v["hashes"][i] == candidato[i] for v in extras):
                    diferencas.remove(i)
            quadro_aa = r["quadros"] - len(set(r["instaveis"]) | {
                i for v in extras for i, h in enumerate(v["hashes"]) if h != controle[0][i]
            })
        else:
            quadro_aa -= len(r["instaveis"])
        grupo["total"] += r["quadros"]
        grupo["iguais"] += r["quadros"] - len(diferencas | set(r["estados"]))
        grupo["aa_exatos"] += quadro_aa
        grupo["aa_total"] += r["quadros"]
        grupo["tomadas_base"] += len(controle) + len(extras)
        grupo["controle_canonico"] += int(r["controle"])
        grupo["cameras_iguais"] += int(r["camerasB"] == camera and all(c == camera for c in r["camerasAA"]))
        if diferencas or r["estados"] or not r["controle"]:
            resumo.setdefault("divergencias", []).append({"dpr": r["dpr"], "caso": r["caso"], "worker": r["worker"],
                "rgba": sorted(diferencas), "estados": r["estados"], "controle": r["controle"], "tomadas": len(controle) + len(extras)})
    resumo["grupos"] = [
        {"dpr": d, "worker": w, "casos": sorted(casos[d, w]), "esperados": esperado, **valor}
        for (d, w), valor in sorted(por_grupo.items())
    ]
elif etapa.endswith("cortes"):
    por_grupo = defaultdict(Counter)
    fases = {"porteira": 3}
    for camera in ("seguindo", "parada"):
        for fase, quantidade in [("antes", 3), ("queda", 15), ("tremor/início", 9), ("tremor/meio", 9), ("tremor/fim", 9)]:
            fases[f"{camera}/{fase}"] = quantidade
    for r in dados:
        if r["tipo"] != "tomada":
            continue
        dpr = r["caso"]["dpr"]
        worker = r["worker"]
        chave = dpr, worker, r["custo"]
        grupo = por_grupo[chave]
        assert len({c["id"] for c in r["cortes"]}) == 6
        assert Counter(f[0] for f in r["fases"]) == fases
        assert all(all(isinstance(n, (int, float)) for n in c) and len(c) == 3 for c in r["camerasOriginais"])
        assert len(r["camerasPintadas"]) == len(r["camerasOriginais"]) == 93
        cand = r["candidata"]
        falhas = set(cand["rgba"]) | set(cand["estados"])
        aa = set().union(*(set(x["rgba"]) | set(x["estados"]) for x in r["aa"]))
        grupo["total"] += r["quadros"]
        grupo["iguais"] += r["quadros"] - len(falhas)
        grupo["aa_total"] += r["quadros"]
        grupo["aa_iguais"] += r["quadros"] - len(aa)
        grupo["aberturas_total"] += 1
        grupo["aberturas_iguais"] += int(cand["aberturaIgual"])
        grupo["aa_aberturas"] += r["aberturasV27"]
        grupo["aa_aberturas_variantes"] += len(r["variantesPrimeiro"])
        grupo["camera_igual"] += int(r["camerasPintadas"] == r["camerasOriginais"] and
                                    all(c == r["camerasOriginais"] for c in r["camerasAA"]))
        if falhas or aa or not cand["aberturaIgual"]:
            resumo.setdefault("divergencias", []).append({"caso": r["caso"]["nome"], "worker": worker, "custo": r["custo"],
                "rgba": cand["rgba"], "estados": cand["estados"], "aa": sorted(aa), "abertura": cand["aberturaIgual"]})
    resumo["grupos"] = [
        {"dpr": d, "worker": w, "custo": c, "esperados": 186, **valor}
        for (d, w, c), valor in sorted(por_grupo.items())
    ]
else:
    raise ValueError(etapa)

print(dumps(resumo, ensure_ascii=False, indent=2))
