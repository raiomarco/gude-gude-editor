"""Verificações dos resultados preservados. Não executa o jogo."""
from pathlib import Path
from collections import Counter
import csv
import json
import sys

e = Path(__file__).resolve().parent.parent / "evidencias"
b = Path(sys.argv[1])
def ler(nome):
    return (e/nome).read_text()
def registros(nome):
    return [json.loads(l) for l in ler(nome).splitlines() if l.startswith("{")]
def tab(nome):
    return list(csv.reader(ler(nome).splitlines(),delimiter="\t"))[1:]
def ref(nome):
    return json.loads((b/(nome+".json")).read_text())

mesclas=tab("mesclas.tsv")
assert len(mesclas)==18
assert [r[0] for r in mesclas[:14] if r[3]=="1"]==["4","7","9","14","16","17","19"]
assert [r[0] for r in mesclas if r[5]=="sim"]==["18","20","21"]
assert mesclas[2][4]==mesclas[15][4]
assert Counter(r[0] for r in tab("remocoes.tsv"))=={"7":24,"16":22}
linhas=tab("linhas.tsv")
assert Counter(r[0] for r in linhas)=={"7":63,"16":83,"18":92,"19":44,"20":26,"21":40}
assert Counter(r[0] for r in linhas if r[3].isdigit())=={"7":54,"16":63,"18":92,"19":44,"20":26,"21":40}
print("14 heads, 4 controles de mescla e 348 linhas conferidos")
for nome in ("","-botao-e-porta","-queda","-estresse","-extra","-v295"):
    f,g=[b/("referencia-"+sha+nome+".json") for sha in ("d4de034","d0b95ec")]
    assert f.read_bytes()==g.read_bytes()
a=ref("referencia-d4de034-v296")
c=ref("referencia-d0b95ec-v296")
assert c["casos"][0]["pista"]=="leitura-copia"
c["casos"][0]["pista"]="arena-batalha"
assert a==c
comuns=[]
for arquivo in b.glob("referencia-d0b95ec*.json"):
    casos=json.loads(arquivo.read_text())["casos"]
    comuns.extend(casos.values() if isinstance(casos,dict) else casos)
assert len(comuns)==57 and sum(len(c["resumos"]) for c in comuns)==6705
assert sum(len(c["resumos"]) for c in ref("desvio-d0b95ec")["casos"])==120
aa=ler("v297-aa.txt")
anterior=ler("v296-contra-v297.txt")
for texto,n in [(aa,59),(anterior,50)]:
    assert texto.count("IGUAL ")==n and "DIFERENTE" not in texto
assert anterior.count("status=1")==1 and "ERR_ASSERTION" in anterior
assert "3.9800994396209717" in anterior and "expected: [ 18, 0 ]" in anterior
assert ler("sondas.txt").count("IGUAL ")==12+4*13
for nome,assinatura in [("controle-vetor-proprio","f942c1e0"),("desvio-d0b95ec","a20ba5ef")]:
    assert ref(nome)["casos"][1]["assinatura"]==assinatura
vetores=registros("vetores.jsonl")
assert len(vetores)==20 and all(r["workerNodeIgual"] for r in vetores)
for r in vetores:
    assert (r["objetos"],r["alterados"])==((1,120) if r["id"]=="v297" else (120,0))
print("50 casos herdados, falha estrita, 5 restantes, 59 repetições e 20 pares de controles de vetor conferidos")
assert Counter(r["alvo"] for r in registros("portes.txt"))==dict.fromkeys(["v296","corrigida","8","9","89"],6)
assert ler("portes.txt").count("IGUAL ")==3*(15+8)
checkpoints=registros("portes.txt")
assert len({(r["alvo"],r["caso"]) for r in checkpoints})==30
assert len({(r["caso"],r["final"]) for r in checkpoints})==6
assert all(r["passos"]==300 and r["bolinhas"]==30 and r["comparador"]=="Object.is" for r in checkpoints)
testar={(r["rev"],r["caso"]):r for r in registros("testar.jsonl")}
assert len(testar)==8
assert testar["d0b95ec","perda-no-3d"]["modo"]=="3d"
assert testar["26be235","perda-no-3d"]["modo"]=="simples"
abertura=testar["d0b95ec","perda-na-abertura"]["eventos"]
assert "manter=true" in abertura and "verPistaToda" not in abertura
versoes=registros("versao.jsonl")
assert len(versoes)==32 and all(r["sha256"][1]==r["sha256"][2] for r in versoes)
assert sum(r["sha256"][0]!=r["sha256"][1] for r in versoes)==24
print("30 checkpoints, 69 sondas nos portes, 8 cenários do Testar e 32 códigos conferidos")
