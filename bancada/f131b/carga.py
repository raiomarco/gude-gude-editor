import datetime,fcntl,sys
acao,path,nome,pid=sys.argv[1:]
prefix=f'gude\tgude-f131b-{nome}-{pid}\t'
with open(path+'.lock','a') as lock:
 fcntl.flock(lock,fcntl.LOCK_EX)
 with open(path,'r+') as f:
  fcntl.flock(f,fcntl.LOCK_EX)
  if acao=='entra':
   f.seek(0,2)
   f.write(prefix+datetime.datetime.now().astimezone().isoformat()+f'\tF131b {nome}\t{pid}\n')
  elif acao=='sai':
   linhas=[l for l in f if not l.startswith(prefix)]
   f.seek(0);f.writelines(linhas);f.truncate()
  f.flush()
