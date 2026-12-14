import json,sys,re,statistics
from collections import defaultdict
from pathlib import Path
e=Path(sys.argv[1])
med=statistics.median
alvos=['8','9','89','897']
parcial='--parcial' in sys.argv
def registros(p):
    return [json.loads(l) for l in (e/p).read_text().splitlines() if l]
fisica={}
for n in alvos+['7']:
    logs=sorted(e.glob(n+'-referencia-*.log'))
    if parcial and (len(logs)!=7 or any("OK:" not in p.read_text() for p in logs)):continue
    assert len(logs)==7
    contagens=[]
    for p in logs:
        a=p.read_text().splitlines()
        assert all(x.startswith("IGUAL") for x in a[:-1]) and a[-1].startswith("OK:")
        assert a==(e/p.name.replace(n+'-referencia','8-referencia')).read_text().splitlines()
        contagens.append(len(a)-1)
    assert sum(contagens)==56
    c=registros(n+'-checkpoint.jsonl')
    assert len(c)==6 and all(x['passos']==300 and x['bolinhas']==30 for x in c)
    assert [x['final'] for x in c]==[x['final'] for x in registros('8-checkpoint.jsonl')]
    fisica[n]=[sum(contagens),len(c)]
if (e/'mundos.jsonl').exists() or not parcial:
    mundos=registros('mundos.jsonl')
    assert len(mundos)==30
    assert sum(l.get('vetores',0) for l in mundos)==2880
totais=defaultdict(lambda:defaultdict(int))
variantes=[]
perfil={}
pendentes=[]
etapas=dict(l.split('\t')[1:] for l in (e/'etapas.tsv').read_text().splitlines()) if (e/'etapas.tsv').exists() else {}
for p in ['rtx','software']:
  for d in [1,2]:
    for custo in [2,9]:
      for w in [0,1]:
        for grupo in ['r5','cortes']:
          n=f'{grupo}-{p}-{d}-{custo}-w{w}'
          if etapas.get(n)!='0':
            pendentes.append(n)
            continue
          r=registros(n+'.jsonl')
          a=r[0]
          assert a['tipo'] in ['perfil','ambiente']
          assert ('ANGLE (NVIDIA, Vulkan' if p=='rtx' else 'SwiftShader') in a['renderer']
          assert a['canvas']==a['raster']==('enabled' if p=='rtx' else 'disabled_software')
          assert a['base']==(e/'mesclas.txt').read_text().splitlines()[w].split()[1-w]
          perfil[p]=a['renderer']
          assert not any(x['tipo']=='erro' for x in r)
          def cena(x):
            return x['caso']['nome'] if grupo=='cortes' else x['caso']
          for id in alvos:
            provas=[x for x in r if x['tipo']=='prova' and x['nome']==id]
            assert len(set(map(cena,provas)))==len(provas)==(3 if grupo=='cortes' else 21),(n,len(provas))
            for x in provas:
              assert x['worker']==bool(w) and x['custo']==custo
              assert (x['caso'] if grupo=='cortes' else x)['dpr']==d
              assert x['rgba']==x['estados']==[]
              aa=[y for y in r if y['tipo']=='controle' and cena(y)==cena(x)]
              ab=[y['hash'] for y in r if y['tipo']=='controle-abertura' and cena(y)==cena(x)]
              assert len(aa)>=2 and len(x['quadrosB'])==x['quadros']>0
              assert all(len(y['hashes'])==x['quadros'] for y in aa)
              for i,h in enumerate(x['quadrosB']):
                assert any(h==y['hashes'][i] for y in aa) or i==0 and h in ab
              if x['variantes']:variantes.append([n,id,cena(x),x['variantes']])
              classe=grupo
              if grupo=='cortes':
                def fita(lado):
                  return next(y for y in r if y['tipo']=='fita' and y['id']==lado and cena(y)==cena(x))
                b=fita(id)
                assert len(b['cortes'])==6 and len(b['cameras'])==93 and x['quadros']==94
                assert b['cameras']==fita('base')['cameras'] and b['cortes']==fita('base')['cortes']
              elif cena(x).startswith('ciclo/'):
                classe='fluxo'
                def fluxo(lado):
                  return next(y['quadros'] for y in r if y['tipo']=='fluxo' and y['id']==lado and cena(x).endswith('/'+y['pista']))
                assert len(fluxo(id))==32 and all(q['camera'] for q in fluxo(id) if q['aberto'])
                def estado(lado):return [dict((k,v) for k,v in q.items() if k!='rgba') for q in fluxo(lado)]
                assert estado(id)==estado('base')
              totais[id][classe]+=x['quadros']
print(json.dumps(dict(fisica=fisica,quadros=totais,variantes=variantes,perfil=perfil,pendentes=pendentes),indent=2,ensure_ascii=False))
if not parcial: assert not pendentes
