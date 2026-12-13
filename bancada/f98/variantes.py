"""Reconstrói o conjunto por caso e quadro da F73 sem substituir a primeira tomada."""
from collections import Counter
from pathlib import Path
import gzip, json
pasta=Path(__file__).resolve().parent/"dados"

def ler(nome):
    caminho=pasta/(nome+".jsonl")
    gz=caminho.with_suffix(".jsonl.gz")
    with gzip.open(gz,"rt") if gz.exists() else caminho.open() as f:
        return [json.loads(l) for l in f if l.startswith("{")]

print("serie\tcaso\ttamanho\tquadro\tfrequencias_base\thash_candidata\tbase_lote\tcandidata_lote\tfora")
fora=[]
for nome in sorted({arq.name.split(".")[0] for arq in pasta.glob("f73-*.jsonl*")}):
    dados=ler(nome)
    for d in dados:
        if d["tipo"]!="tomada": continue
        caso=d["caso"]
        tam=f"{caso['w']}x{caso['h']}"
        grupo=[x for x in dados if x.get("caso")==caso]
        ref,=[x for x in grupo if x["tipo"]=="referencia"]
        assert d["ref"]==ref["ref"] and d["controle"]==ref["controle"]
        assert d["cameras"]==[q["cam"] for q in ref["estados"]]
        controles=[Counter(h) for h in zip(d["ref"],d["controle"])]
        controles[0]=Counter(ref["aberturas"])
        for x in grupo:
            if x["tipo"]=="base-extra":
                for h,c in zip(x["hashes"],controles): c[h]+=1
        assert len(controles)==len(d["candidata"])
        assert [i for i,h in enumerate(d["candidata"]) if h not in controles[i]]==d["falta"]
        base=[]; candidata=[]
        if d["falta"]:
            assert sum(x["tipo"]=="base-extra" for x in grupo)==300
            lote=f"lote-{nome}-{caso['nome']}-{tam}"
            if (pasta/(lote+".err")).exists() and "Finished with result: success" in (pasta/(lote+".err")).read_text():
                ds=ler(lote)
                assert ds[0]["base"]==dados[0]["base"] and ds[0]["candidata"]==dados[0]["candidata"]
                assert ds[0]["renderer"]==dados[0]["renderer"]
                cam=None
                for m in ds:
                    if m["tipo"]!="isolada": continue
                    assert m["estadoConferido"] and m["caso"]==caso and m["cortes"]==ref["cortes"]
                    a=m["abertura"]
                    assert (a["w"],a["h"])==(caso["w"]*caso["dpr"],caso["h"]*caso["dpr"])
                    if cam is None: cam=a["cam"]
                    assert cam==a["cam"]
                    (base if m["id"]=="v27" else candidata).append(m["hashes"])
                assert len(base)==len(candidata)==30
        for i,h in enumerate(d["candidata"]):
            ctrl=controles[i]
            if len(ctrl)==1 and h in ctrl: continue
            bs=Counter(x[i] for x in base)
            cs=Counter(x[i] for x in candidata)
            exclusivo=h not in ctrl and h not in bs
            if exclusivo: fora.append((nome,caso["nome"],tam,i))
            print(nome,caso['nome'],tam,i,json.dumps(dict(ctrl)),h,json.dumps(dict(bs)),json.dumps(dict(cs)),int(exclusivo),sep="\t")
if fora:
    import sys
    print("Fora do conjunto",fora,file=sys.stderr)
    sys.exit(1)
