# Junta, de todas as refs, arquivos que podem ter código ou definição de pista (sem repetir o blob).
import subprocess,re,os,sys
R=sys.argv[1]; D='/tmp/gude-a38/textos'
g=lambda *a: subprocess.run(['git','-C',R,*a],capture_output=True).stdout
refs=g('for-each-ref','--format=%(refname:short)','refs/remotes/origin').decode().split()
blobs={}
for r in refs:
    for l in g('ls-tree','-r','-l',r).decode('utf8','replace').splitlines():
        m=re.match(r'\S+ blob (\w+)\s+(\d+)\t(.*)',l)
        if m and int(m[2])<3_000_000 and re.search(r'(pistas-|referencia|codigo|pistas?\.|acervo|sorte|r151).*\.(json|jsonl|txt|mjs|log)$|^(oficiais|codigos?)\w*\.js$',m[3],re.I):
            blobs.setdefault(m[1],m[3])
for b,n in blobs.items():
    open(f'{D}/{b[:12]}__{os.path.basename(n)}','wb').write(g('cat-file','blob',b))
print(len(refs),'refs;',len(blobs),'arquivos')
