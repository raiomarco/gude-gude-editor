from pathlib import Path
import json

def ler_lote(f):
    dados=[json.loads(l) for l in f.read_text().splitlines()]
    pasta=f.parent/'controles'
    if not pasta.is_dir():return dados
    for arquivo in sorted(pasta.glob(f.stem+'*.jsonl')):
        extras=[json.loads(l) for l in arquivo.read_text().splitlines()]
        assert all(extras[0][k]==dados[0][k] for k in ('perfil','base','renderer','chromium'))
        extras=[x for x in extras if x['tipo']!='repeticao']
        ancora=extras[1]
        assert ancora['tipo']=='ancora'
        if isinstance(ancora['caso'],dict):
            assert all((x['caso']['dpr'],x['worker'],x['custo'])==(2,True,9) for x in extras[1:]) and f.stem=='f73-rtx-2-9-w1'
        else: assert all(extras[0][k]==dados[0][k] for k in ('dpr','custo','worker'))
        assert any(x.get('caso')==ancora['caso'] and x.get('estadoSHA256')==ancora['digest'] and x.get('hashes')==ancora['hashes'] for x in dados)
        assert len(extras)-2==ancora['total']
        for x in extras[2:]:
            assert x['tipo']=='controle' and x['caso']==ancora['caso'] and x['estadoSHA256']==ancora['esperado']
            dados.append(x)
    return dados
