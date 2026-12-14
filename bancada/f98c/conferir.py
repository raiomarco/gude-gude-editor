"""Confere as fitas, incluindo novas frequências da base e os dois motores."""
from collections import Counter, defaultdict
from pathlib import Path
from statistics import median
import gzip, json, sys

pasta = Path(__file__).resolve().parent / "dados"
base = "5299be87ce43086fd786c780f135676cb8c8be94"
candidata = "5006c2654ace246ff61f56675d5714ad382d3bae"

def ler(nome):
    arquivo = pasta / (nome + ".jsonl")
    if arquivo.with_suffix(".jsonl.gz").exists():
        arq = gzip.open(arquivo.with_suffix(".jsonl.gz"),"rt")
    else:
        arq = arquivo.open()
    with arq:
        return [json.loads(linha) for linha in arq if linha.startswith("{")]

def renderer(item, p):
    texto = item["renderer"]
    if isinstance(texto,dict):
        return renderer(texto,p)
    assert (texto.startswith("ANGLE (NVIDIA, Vulkan ") if p=="a" else "SwiftShader" in texto), texto

def fisica():
    log = (pasta/"fisica.jsonl").read_text()
    assert log.count("IGUAL ")==100
    for motor in ["principal","worker"]:
        assert motor+": 44/44 e 6/6" in log
    a,*ds = ler("sonda")
    renderer(a,"a")
    refs = {d["id"]:d["linhas"] for d in ds if d["lado"]=="base"}
    assert len(refs)==22 and sum(map(len,refs.values()))==56
    assert sum(len(q["poses"]) for fita in refs.values() for q in fita)==1680
    assert len(ds)==68
    for d in ds:
        assert refs[d["id"]]==d["linhas"]
        assert d["motor"] == (d["worker"] and not d.get("falha"))
        assert d["motor"] == (d["preparos"]==0)
        if d.get("falha"):
            assert d["envios"][0]["preparo"]==0 and d["indisponivel"]
    assert {d.get("falha") for d in ds}=={None,"erro","prazo"}
    print("Física 44+6 por motor, 56 bandeiras, 1.680 posições e dois fallbacks")

def matriz():
    contagens=Counter()
    for p in "ab":
        for etapa,tipo,n in [("checkpoints","pixels",32),("arrasto","conjunto-base",8),("cortes","conjunto-base",6),("r5","prova",15),("f73","tomada",40)]:
            nomes=[etapa+"-"+p]
            if etapa!="checkpoints": nomes=[x+"-w"+w for x in nomes for w in "01"]
            if etapa not in ["checkpoints","arrasto"]: nomes=[x+"-"+c for x in nomes for c in "29"]
            if etapa=="r5": nomes=[x+"-dpr"+d for x in nomes for d in "12"]
            for nome in nomes:
                ds=ler(nome)
                renderer(ds[0],p)
                if etapa in ("cortes","r5","f73"): assert ds[0]["base"]==base
                if etapa in ("cortes","f73"): assert ds[0]["candidata"]==candidata
                assert not any(d.get("tipo")=="erro" for d in ds),nome
                provas=[d for d in ds if d.get("tipo")==tipo]
                assert len(provas)==n,(nome,len(provas))
                if etapa=="cortes":
                    corridas=[d for d in ds if d.get("tipo")=="tomada"]
                    assert len(corridas)==n
                    for d in corridas:
                        assert len(d["cortes"])==6 and d["camerasPintadas"]==d["camerasOriginais"]
                if etapa=="f73":
                    assert {(d["caso"]["w"],d["caso"]["h"]) for d in provas}=={(1280,720),(320,239),(585,464),(911,697),(1920,1080)}
                    assert len({tuple(sorted(d["caso"].items())) for d in provas})==n
                for d in provas:
                    faltas = [v["quadro"] for v in d["variantes"] if v["candidata"] not in v["frequencias"]]
                    assert faltas==d["falta"], (nome,faltas,d["falta"])
                    if faltas:
                        assert etapa=="f73"
                        contagens[etapa,"faltas antes das repetições"]+=len(faltas)
                    if etapa=="r5": assert d["sha"]==candidata
                    if etapa=="f73":
                        assert len(d["cameras"])==d["quadros"] and len(d["candidata"])==d["quadros"]+1
                        assert all(v is not None for v in d["cameras"])
                        contagens[etapa,"aberturas"]+=1
                    contagens[etapa,"variantes"]+=len(d["variantes"])
                    contagens[etapa,"quadros"]+=d["quadros"]
                final="exit-code" if any(d["falta"] for d in provas) else "success"
                assert "Finished with result: "+final in (pasta/(nome+".err")).read_text(),nome
                print(nome,len(provas),sum(d["quadros"] for d in provas),sum(len(d["variantes"]) for d in provas))
    for chave,total in contagens.items(): print(*chave,total)
    assert contagens["f73","aberturas"]==320
    for e,n in dict(f73=26400,cortes=4464,r5=5920,checkpoints=1856,arrasto=512).items():
        assert contagens[e,"quadros"]==n,(e,contagens[e,"quadros"])

def ganhos():
    print("perfil pista caso medida base candidata ganho A/A acima_do_A/A")
    for p in "ab":
        a,*ds=ler("ganho-"+p)
        renderer(a,p)
        trios=defaultdict(dict)
        for d in ds:
            assert d["tipo"]=="tomada" and d["perfil"]==p
            assert d["maximo"]==max(s["load1"] for s in d["serie"])
            assert d["aceita"]==(d["maximo"]<10)
            assert d["bolinhas"]==30 and d["caso"]=="bandeira"
            ativas=[m for s in d["serie"] if d["origem"]+d["inicio"]<=s["t"]<=d["origem"]+d["fim"] for m in s["mhz"]]
            assert ativas and min(ativas)>0 and abs(sum(ativas)/len(ativas)-d["mhz"])<1e-6
            assert d["largada"]==d["fim"]-d["inicio"]
            assert d["mib"]==(d["heap"]["usedSize"]+d["heap"]["backingStorageSize"])/1048576
            if not d["aceita"]: continue
            assert d["worker"] and max(s["load1"] for s in d["serie"])<10
            assert d["mhz"]>0
            if d["lado"]=="b": assert d["preparos"]==0
            d["normalizado"]=d["largada"]*d["mhz"]/2400
            grupo=trios[d["id"],d["caso"],d["par"]]
            assert d["lado"] not in grupo
            grupo[d["lado"]]=d
        assert len(trios)==18
        for pista in ["cima4","tudo-caro"]:
            for caso in ["bandeira"]:
                for k in ("largada","normalizado","mib","preparoMs","mhz","liberado"):
                    linhas=[]
                    for i in range(9):
                        trio=trios[pista,caso,i]
                        a,aa,b=[trio[l][k] for l in ("a","aa","b")]
                        linhas.append(((a+aa)/2,b,(a+aa)/2-b,abs(a-aa)))
                    print(p,pista,caso,k,*(f"{median(col):.2f}" for col in zip(*linhas)),sum(g>ruido for _,_,g,ruido in linhas))
        aceitas=[d for d in ds if d["aceita"]]
        print("descartes",len(ds)-len(aceitas),"aceitas",len(aceitas),"load1 máximo",max(d["maximo"] for d in aceitas))
        print("preparos na página", {l:sorted({d["preparos"] for d in aceitas if d["lado"]==l}) for l in ("a","aa","b")})

if __name__=="__main__":
    for nome in sys.argv[1:] or ["fisica","matriz","ganhos"]:
        {"fisica":fisica,"matriz":matriz,"ganhos":ganhos}[nome]()
