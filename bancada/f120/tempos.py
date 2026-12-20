"""Extrai tempos brutos em ms, sem inferir velocidade relativa entre tomadas."""
from pathlib import Path
import json,statistics,sys
pasta=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).parent/'dados'
def linhas(nome):
    for linha in (pasta/(nome+'.log')).read_text().splitlines():
        if linha.startswith('{'):
            x=json.loads(linha)
            if 'inicio' in x: yield x
def ambiente(x):
    return ' '.join(f"{x[k]['load1']:.2f}/{statistics.mean(x[k]['MHz']):.0f}" for k in ['inicio','fim'])
for nome in ['medir','limite']:
    print('pista modo criar intervalo plataforma primeira demais n desenho leitura total load/MHz (antes depois)')
    for x in linhas(nome):
        t=x['t']
        copias=[q[1] for q in x['copias'] if q[0]==1]
        assert len(copias) and all(q[-2:]==[520,520] for q in x['copias'] if q[0]==1)
        print(x['id'],x['modo'],t['criarDesenho'],t['intervalo'],round(x['copias'][0][1],1),round(copias[0],1),round(sum(copias[1:]),1),len(copias),t['desenho'],t['leitura'],round(sum(t[k] for k in ['criarDesenho','intervalo','desenho','leitura']),1),ambiente(x))
        if x['modo']=='operacoes':
            o=x['operacoes']
            assert [q[:2] for q in o[:5]]==[[0,'fill'],[0,'stroke'],[1,'clip'],[1,'stroke'],[1,'stroke']]
            print('  sincronização por operação (plataforma, clip, paredes, pedras, pinos)',*[round(q[4],1) for q in o[:5]],round(sum(q[4] for q in o[5:-1]),1),round(o[-1][4],1))
print('variante perfil pista base A/A candidata semPedras diferenças AA AC BC load/MHz (antes depois)')
for x in [*linhas('camada'),*linhas('direita')]:
    print(x['tempos'][2]['modo'],x['perfil'],x['id'],*[round(q['ler'],1) for q in x['tempos']],*[q['pixels'] for q in x['diferencas']],ambiente(x))
print('clique versão montada iniciaSim fimSim inicia3d preparado fim3d lido rafSeguinte load/MHz (antes depois)')
for x in linhas('clique'):
    m=x['marcas']
    print(x['repo'],*[round(m[k],1) for k in ['montada','iniciaSim','fimSim','inicia3d','preparado','fim3d','lido','rafSeguinte']],ambiente(x))
