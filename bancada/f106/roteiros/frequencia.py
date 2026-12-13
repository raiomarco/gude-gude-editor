"""F105 com coleta contínua a partir de antes do Xvfb até o fim do trio."""
import json, os, statistics, subprocess, sys, threading, time
from pathlib import Path

destino = Path(sys.argv[1])
sinal = destino.with_suffix('.descartar')
def ler(cpu):
    return int(Path('/sys/devices/system/cpu/cpu%d/cpufreq/cpuinfo_avg_freq'%cpu).read_text())/1000

def carga():
    return float(Path('/proc/loadavg').read_text().split()[0])

def nucleos(pid, tid):
    return int(Path(f'/proc/{pid}/task/{tid}/stat').read_text().rsplit(')',1)[1].split()[36])

ativo = None
def receber(proc):
    global ativo
    with destino.with_suffix('.log').open('w',buffering=1) as log:
        for linha in proc.stdout:
            log.write(linha)
            dado=json.loads(linha)
            if dado['etapa']=='ambiente':
                ativo=(dado['lado'],dado['pid'],dado['tid'])
            if dado['etapa']=='reentrada-rapida':
                ativo=None

with destino.with_suffix('.tsv').open('w',buffering=1) as raw:
    def amostra():
        agora=time.time_ns()//1000000
        um=carga()
        lado=cpu=-1
        mhz=mediana=0
        alvo=ativo
        if um>15: sinal.touch()
        if alvo:
            lado,pid,tid=alvo
            try:
                cpu=nucleos(pid,tid)
                frequencias={n:ler(n) for n in range(4,12)}
                mhz=frequencias[cpu]
                mediana=statistics.median(frequencias.values())
            except (FileNotFoundError,ProcessLookupError):
                lado=cpu=-1
        print(agora,um,lado,cpu,mhz,mediana,sep='\t',file=raw)
        return um
    if amostra()>=10: sys.exit(76)
    with subprocess.Popen(sys.argv[2:],env=dict(os.environ,DESCARTAR=str(sinal)),stdout=subprocess.PIPE,text=True) as proc:
        receptor=threading.Thread(target=receber,args=(proc,))
        receptor.start()
        while proc.poll() is None:
            amostra()
            time.sleep(.1)
        receptor.join()
        amostra()
    if sinal.exists(): sys.exit(76)
    if proc.returncode: sys.exit(1)

amostras=[list(map(float,l.split())) for l in destino.with_suffix('.tsv').read_text().splitlines()]
with destino.with_suffix('.ciclos').open('w') as saida:
    for linha in destino.with_suffix('.log').read_text().splitlines():
        d=json.loads(linha)
        if d['etapa']!='ciclo': continue
        inicio=d['inicioMs']
        serie=[x for x in amostras if x[2]==d['lado'] and inicio<=x[0]<inicio+d['ateQuadro']]
        assert serie and all(x[4]>0 for x in serie)
        print(d['lado'],d['ciclo'],serie[0][1],max(x[1] for x in serie),len(serie),
              statistics.mean(x[4] for x in serie),statistics.mean(x[5] for x in serie),sep='\t',file=saida)
