"""Cruza cada variante de imagem com as fontes copiadas na mesma tomada."""
from collections import Counter
import json,gzip,sys
from pathlib import Path

print('lote','dpr','quadro','passo','k','i','j','pintado','fonte','imagem','tomadas',sep='\t')
for lote in map(Path,sys.argv[1:]):
    for arq in sorted(lote.glob('*.jsonl*')):
        with (gzip.open(arq) if arq.suffix=='.gz' else arq.open()) as arquivo:
            amostras=[c for linha in arquivo if (c:=json.loads(linha))['tipo']=='controle']
        if not amostras: continue
        contagem=Counter()
        for c in amostras:
            dpr=c['caso']['dpr']
            s=c['sonda']
            assert len(s['passos'])==75
            for t in s['copiou']:
                n=t['n']
                if dpr==2 and n!=72: continue
                assert n in (69,72)
                fonte=s['fontes'][t['fonte']] if t['fonte']>=0 else 'descartada'
                contagem[(lote.name,dpr,n,s['passos'][n-1],t['k'],t['i'],t['j'],t['nasceu'],fonte,c['hashes'][n])]+=1
        for chave,total in sorted(contagem.items()):
            print(*chave,total,sep='\t')
