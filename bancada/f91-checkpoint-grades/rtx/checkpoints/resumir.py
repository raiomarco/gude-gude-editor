import collections
import json
from pathlib import Path
import statistics
import sys

modo, *logs = sys.argv[1:]
grupos = collections.defaultdict(list)

def ler():
    for nome in logs:
        for linha in Path(nome).read_text().splitlines():
            if linha.startswith("{"):
                yield json.loads(linha)

def diff(a,b):
    if len(a) != len(b):
        raise ValueError("Contagem de quadros diferente")
    return sum(x != y for x,y in zip(a,b))

if modo == "f91-pixels":
    for d in ler():
        if d["tipo"] not in ("pixels", "pixels-aa"):
            continue
        if d["tipo"] == "pixels-aa":
            lado = "aa"
        else:
            lado = "b"
        for campo in ("rgba", "camera", "quadro"):
            a, b = [d[k]["dados"] for k in ("a",lado)]
            if campo != "quadro":
                a,b = [x[campo] for x in a], [x[campo] for x in b]
            grupos[d["base"] + d["candidata"],d["dpr"],lado,campo].append((len(a),diff(a,b)))
elif modo == "f92-pixels":
    ref = {}
    for d in ler():
        if "tomada" not in d:
            continue
        key = (d["lados"],d["nome"],d["dpr"],d["custo"])
        if d["tomada"] == "a":
            ref[key] = d["quadros"]
            continue
        for campo in ("rgba","camera","quadro","avisos"):
            a,b = ref[key],d["quadros"]
            if campo != "quadro":
                a,b = [x[campo] for x in a], [x[campo] for x in b]
            grupos[d["lados"],d["dpr"],d["tomada"],campo].append((len(a),diff(a,b)))
elif modo == "seis-cortes":
    for nome in logs:
        perfil,lados,custo,worker = Path(nome).stem.split("-")[1:]
        for linha in Path(nome).read_text().splitlines():
            if not linha.startswith("{"):
                continue
            d = json.loads(linha)
            if d["tipo"] != "tomada":
                continue
            assert len(d["cortes"]) == 6
            for lado, tomada in [("aa", d["aa"][0]), ("b", d["candidata"])]:
                grupos[perfil,lados,int(custo),int(worker),d["caso"]["dpr"],lado].append(
                    (d["quadros"]+1,len(set(tomada["rgba"]+tomada["estados"]))+(not tomada["aberturaIgual"])))
elif modo == "f92-ganho":
    mediana = statistics.median
    for d in ler():
        if "tomada" not in d:
            continue
        quadros = [q for q in d["quadros"] if q["rotulo"].startswith("movimento-") and q["recalculos"] == 1]
        assert len(quadros) == 10
        grupos[d["perfil"],d["lados"],d["nome"],d["alvo"]["canhoes"],d["alvo"]["pisos"],d["rodada"]].append(
            (d["tomada"], {k:mediana(q[k] for q in quadros) for k in ("quadroMs","sincronizadoMs","choquesMs")}))
    pares = collections.defaultdict(list)
    for (*grupo, rodada), amostras in grupos.items():
        por_lado = dict(amostras)
        if len(por_lado) != 3:
            continue
        for k in por_lado["a"]:
            a,b,aa = [por_lado[lado][k] for lado in ("a","b","aa")]
            controle = (a + aa) / 2
            assert controle > 0
            pares[(*grupo,k)].append({"base":controle,"candidata":b,"ganho":controle-b,"aa":abs(a-aa),
                "ganhoPct":100*(controle-b)/controle,"aaPct":100*abs(a-aa)/controle})
    for grupo, amostras in sorted(pares.items()):
        resumo = {k:mediana(a[k] for a in amostras) for k in amostras[0]}
        print(json.dumps(dict(zip(("perfil","lados","pista","canhoes","pisos","metrica"),grupo)) |
            {"resumo":resumo,"acimaAA":resumo["ganho"] > resumo["aa"],"pares":amostras}))
    sys.exit()
else:
    raise ValueError(modo)

for grupo, amostras in sorted(grupos.items()):
    total = sum(n for n,_ in amostras)
    diferentes = sum(n for _,n in amostras)
    print(json.dumps({"grupo":grupo,"iguais":total-diferentes,"total":total,"tomadas":len(amostras)} |
        ({"cortes":6*len(amostras),"aberturas":len(amostras)} if modo == "seis-cortes" else {})))
