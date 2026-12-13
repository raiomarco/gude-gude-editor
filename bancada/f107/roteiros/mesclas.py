import subprocess as sp
import sys
heads={4:'f96512a',7:'59a36b3',8:'782cf6a',9:'4c1f82d',11:'f350038',13:'ff749e5',14:'205daab',16:'26be235',17:'6ff4580',18:'2964053',19:'a630813'}
def git(*args):
    return sp.check_output(['git',*args],text=True).strip()
def conflitos(a,b):
    r=sp.run(['git','merge-tree','--write-tree','--name-only','--no-messages',a,b],text=True,capture_output=True)
    assert r.returncode in [0,1],r.stderr
    return set(r.stdout.splitlines()[1:])
for par in sys.argv[1:]:
    n,ref=par.split(':')
    n=int(n)
    assert git('rev-parse',ref+'^')==git('rev-parse',heads[n])
    novos=[]
    for outro,h in heads.items():
        if n==outro:continue
        for arq in sorted(conflitos(ref,h)-conflitos(heads[n],h)):
            novos.append((outro,arq))
    print(n,git('rev-parse',ref),len(heads)-1,novos,sep='\t')
