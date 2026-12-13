"""Resumos da bissecção e do controle histórico. Não mistura séries."""
import sys, json, statistics as st, subprocess
from pathlib import Path
p=Path(sys.argv[1])
def gravar(**linha): print(json.dumps(linha,ensure_ascii=False))
def mediana(dados,chave): return st.median(d[chave] for d in dados)
def correlacao(dados,x,y):
    return st.correlation([d[x] for d in dados],[d[y] for d in dados])
def historico():
    for pista in ['maratona','longa']:
        amostras=[]
        for i in [1,2,3]:
            ref=f'407a9d0:bancada/f103/evidencias/memoria-{pista}-{i}.log'
            dados=list(map(json.loads,subprocess.check_output(['git','show',ref]).splitlines()))
            for lado in [0,1]:
                carga=next(d['carga'][0] for d in dados if d['etapa']=='ambiente' and d['lado']==lado)
                ciclos=[d for d in dados if d['lado']==lado and d['etapa']=='ciclo' and d['ciclo']>1]
                amostras.append(dict(lado=lado,par=i,carga=carga,sim=mediana(ciclos,'criarSimulacao'),total=mediana(ciclos,'ateQuadro')))
        gravar(serie='F103',pista=pista,corrCarga=correlacao(amostras,'carga','sim'),amostras=amostras)
def perfil():
    for pista in ['maratona','longa']:
        dados=list(map(json.loads,(p/f'perfil-{pista}.log').read_text().splitlines()))
        gpu=dados.pop(0)
        assert 'ANGLE (NVIDIA, Vulkan' in gpu['renderer'] and gpu['pista']==pista
        assert len(dados)==72 and len({(d['bloco'],d['parte']) for d in dados})==72
        for d in dados:
            d['sim3GHz']=d['sim']*d['mhz']/3000
            d['gradePct']=d['grade']*100/d['sim']
            d['inverso']=1/d['mhz']
            d['gcPct']=d['gcMs']*100/d['sim']
            d['fatia']=d['folgaMs']/d['sim']*100
            assert d['pista']==pista and d['amostras']>30 and d['cpuMs']>0 and d['menores']>=0
        naturais=[d for d in dados if not d['coleta']]
        chaves='total montar sim quadro grade alocar preencher gradePct cpuMs esperaMs sistemaMs mhz sim3GHz carga menores maiores gcMs gcPct maior menor folgaMs'.split()
        gravar(serie='global',pista=pista,n=len(naturais),corrCarga=correlacao(naturais,'carga','sim'),
            corrPeriodo=correlacao(naturais,'inverso','sim'),corrGC=correlacao(naturais,'gcMs','sim'),
            corrFaltas=correlacao(naturais,'menores','sim'),maxFolga=max(d['folgaMs'] for d in dados),
            somaMaiores=sum(d['maiores'] for d in naturais),somaMaior=sum(d['maior'] for d in naturais),
            somaMenor=sum(d['menor'] for d in naturais),maxGC=max(d['gcMs'] for d in naturais),
            **{k:mediana(naturais,k) for k in chaves})
        for parte in dict.fromkeys(d['parte'] for d in dados):
            linhas=[d for d in naturais if d['parte']==parte]
            assert len(linhas)==5
            gc,=[d for d in dados if d['parte']==parte and d['coleta']]
            mem=gc['memoria']
            gravar(serie='bis',pista=pista,parte=parte,heap=mem['js']/2**20,canvas=mem['pixelsCanvas'],
                sombras=mem['pixelsSombras'],pss=mem['pss']/2**20,wasm=mem['wasm']/2**20,
                simAposGC=gc['sim'],menoresAposGC=gc['menores'],gcAposGC=gc['gcMs'],
                **{k:mediana(linhas,k) for k in chaves})
historico()
if 'historico' not in sys.argv: perfil()
