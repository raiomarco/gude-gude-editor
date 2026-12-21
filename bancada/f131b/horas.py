import os,datetime,time,json,subprocess
with open('bancada/f131b/dados/alvo.jsonl') as f,open('bancada/f131b/dados/horas.tsv','a',buffering=1) as out:
 def anotar(i):
  print(i,datetime.datetime.now().astimezone().isoformat(),open('/proc/loadavg').read().split()[0],sep='\t',file=out)
 linhas=f.readlines()
 anotar('anteriores='+str(len(linhas)-1))
 while True:
  linha=f.readline()
  if linha:
   r=json.loads(linha)
   if r['tipo']=='trio':
    anotar(r['i'])
    if r['i']==599:break
  else:
   time.sleep(0.25)
   if int(time.time())%30==0 and subprocess.call(['systemctl','--user','is-active','--quiet','gude-f131b-alvo']):break
