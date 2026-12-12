from collections import defaultdict
from json import loads
from pathlib import Path
from statistics import median
import sys

dados = Path(sys.argv[1])

def ler(p):
    return [loads(linha) for linha in p.read_text().splitlines() if linha.startswith("{")]

def linha(*colunas):
    print("| " + " | ".join(map(str, colunas)) + " |")

def tempos(tomadas, menor_melhor):
    medias = [(a + aa) / 2 for a, _, aa in tomadas]
    saidas = [b for _, b, _ in tomadas]
    ganhos = [(m - b) * (1 if menor_melhor else -1) for m, b in zip(medias, saidas)]
    ruídos = [abs(a - aa) for a, _, aa in tomadas]
    acima = sum(g > a for g, a in zip(ganhos, ruídos))
    return [f"{median(v):.2f}" for v in (medias, saidas, ganhos, ruídos)] + [f"{acima}/{len(tomadas)}"]

linha("Prova visual", "Perfis completos", "Casos", "Quadros", "Aberturas verificadas")
linha("---", "---:", "---:", "---:", "---:")
for tipo, registro, esperado in (
    ("f73", "tomada", 40), ("cortes", "conjunto-base", 6), ("r5", "prova", 15),
    ("checkpoints", "pixels", 32), ("arrasto", "conjunto-base", 8),
):
    bons = [r for p in sorted(dados.glob(f"{tipo}-*.jsonl")) for r in ler(p)
            if r.get("tipo") == registro and not r.get("falta", [])]
    completos = sum(sum(r.get("tipo") == registro and not r.get("falta", []) for r in ler(p)) == esperado
                    for p in dados.glob(f"{tipo}-*.jsonl"))
    linha(tipo, completos, len(bons), sum(r["quadros"] for r in bons), len(bons) if tipo in {"f73","cortes"} else "—")

print()
linha("Métrica", "Perfil", "Pista", "Base", "Candidata", "Ganho", "A/A", "Trios acima do A/A")
linha("---", "---", "---", "---:", "---:", "---:", "---:", "---:")
for perfil in ("a", "b"):
    for tipo in ("fps", "tempo-checkpoints", "tempo-abertura", "tempo-arrasto"):
        p = dados / f"{tipo}-{perfil}.jsonl"
        if not p.is_file():
            continue
        registros = ler(p)
        if tipo == "fps":
            pares = defaultdict(dict)
            for r in registros:
                if r["tipo"] == "tomada":
                    pares[r["par"]][r["id"]] = r["fps"]
            tri = [tuple(v[k] for k in ("base", "candidata", "aa")) for v in pares.values() if len(v) == 3]
            if tri:
                linha("Quadros por segundo", perfil.upper(), "Maratona", *tempos(tri, False))
        elif tipo == "tempo-checkpoints":
            for r in registros:
                if r["tipo"] != "resumo":
                    continue
                linha(f'{r["acao"]} (ms)', perfil.upper(), r["id"], *(
                    f'{r["resumo"][k]:.2f}' for k in ("base","candidata","ganho","aa")), 
                    f'{sum(p["ganho"] > p["aa"] for p in r["pares"])}/{len(r["pares"])}')
        elif tipo == "tempo-abertura":
            for r in registros:
                if r["tipo"] == "resumo":
                    linha("Abertura do Testar até largar (ms)", perfil.upper(), r["pista"], *(
                        f'{r[k]:.2f}' for k in ("base","candidata","ganho","aa")), f'{r["ganhou"]}/{r["pares"]}')
        else:
            grupos = defaultdict(lambda: defaultdict(dict))
            for r in registros:
                if "tomada" not in r:
                    continue
                medidas = [q["quadroMs"] for q in r["quadros"] if q.get("rotulo", "").startswith("movimento") and "quadroMs" in q]
                if medidas:
                    grupos[r["nome"]][r["rodada"]][r["tomada"]] = median(medidas)
            for pista, grupo in grupos.items():
                tri = [tuple(v[k] for k in ("a", "b", "aa")) for v in grupo.values() if len(v) == 3]
                if tri:
                    linha("Arrasto (ms)", perfil.upper(), pista, *tempos(tri, True))
