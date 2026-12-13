"""Observador leve. Um registro ao receber cada linha da F103."""
import time,os,sys,json,statistics
from pathlib import Path
e=Path(sys.argv[1])
grupo=Path('/sys/fs/cgroup')/Path('/proc/self/cgroup').read_text().strip().split('::')[1].lstrip('/').rsplit('/',1)[0]/('gude-f105-'+sys.argv[2]+'.service')
def ler(p):
    return int(Path('/sys/devices/system/cpu/cpu%d/cpufreq/cpuinfo_avg_freq'%p).read_text())/1000
def amostra():
    return statistics.median(ler(p) for p in range(4,12))
observados={}
while grupo.exists():
    for f in e.glob('memoria-*.log'):
        tamanho=f.stat().st_size
        pos,serie=observados.setdefault(f,(0,[]))
        if tamanho!=pos:
            with f.open('rb') as arq:
                arq.seek(pos)
                for linha in arq:
                    if not linha.endswith(b'\n'): break
                    pos+=len(linha)
                    dado=json.loads(linha)
                    if dado['etapa']=='ciclo' and serie:
                        print(f.stem,dado['lado'],dado['ciclo'],round(os.getloadavg()[0],2),len(serie),round(statistics.mean(serie)),round(min(serie)),round(max(serie)),sep='\t',flush=True)
                    serie=[]
            observados[f]=(pos,serie)
        if time.time()-f.stat().st_mtime<30: serie.append(amostra())
    time.sleep(.25)
