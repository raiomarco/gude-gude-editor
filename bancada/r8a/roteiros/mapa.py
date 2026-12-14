"""Lê os objetos Git locais. Saída em arquivos na pasta passada."""
import difflib, pathlib, re, subprocess, sys

destino = pathlib.Path(sys.argv[1])
prs = dict(zip([4,7,8,9,11,13,14,16,17,18,19,20,21,22],
               "c80317e 59a36b3 4dd5ddb e156035 e4d8a22 bb34b60 205daab 26be235 97eb88f 25e8a3e a630813 e04671c 5117a08 c9f678e".split(), strict=True))
def git(*args):
    return subprocess.check_output(["git", *args], text=True).rstrip("\n")

base = "d0b95ec"
arvore = git("rev-parse", base+"^{tree}")
with (destino/"mesclas.tsv").open("w") as f:
    print("origem","head","ancestral","status","árvore","igual à v2.97","conflitos (trechos)",sep="\t",file=f)
    for numero,h in [*prs.items(),("4 reduzido","c84cb44"),("8 R7","54fe1ca"),("9 R7","4071e32"),("7 R7","5cd6889")]:
        p = subprocess.run(["git","merge-tree","--write-tree","--name-only",base,h],text=True,capture_output=True)
        assert p.returncode in (0,1),p.stderr
        tree,*arquivos = p.stdout.split("\n\n")[0].splitlines()
        conflitos = [a+" ("+str(git("show",tree+":"+a).count("<<<<<<< ")) + ")" for a in arquivos]
        print(numero,git("rev-parse",h),git("merge-base",base,h)[:7],p.returncode,tree,"sim" if tree==arvore else "não",", ".join(conflitos) or "-",sep="\t",file=f)

# Alinhar o head com a publicação e separar todas as linhas acrescentadas
# pelo PR à base. Onde o texto muda, apontar o intervalo da substituição.
with (destino/"linhas.tsv").open("w") as f:
    print("PR","arquivo","linha no head","v2.97","texto no head",sep="\t",file=f)
    for n in (7,16,18,19,20,21):
        h=prs[n]
        for nome in git("diff","--name-only","b340a53",h).splitlines():
            a,b=[git("show",rev+":"+nome).splitlines() for rev in (h,base)]
            pos={}
            for op,i,j,k,l in difflib.SequenceMatcher(None,a,b,autojunk=False).get_opcodes():
                for x in range(i,j):
                    pos[x]=str(k+1+x-i) if op=="equal" else (f"~{k+1}-{l}" if k<l else f"antes de {k+1}")
            # A chave de fechamento do helper antigo se alinha por acaso
            # à de turboEmbaixo. Mapear os helpers compactados pelo conteúdo.
            if n==7 and nome=="fisica.js":
                for antiga,nova in [(930,939),(933,940)]:
                    assert " ".join(l.strip() for l in a[antiga-1:antiga+2]) == b[nova-1]
                    for x in range(antiga-1,antiga+2):
                        pos[x]="~"+str(nova)
                for x in range(926,929):
                    pos[x]="~934-938"
            if n==16 and nome=="externo.js":
                assert a[482].strip()==b[548].split("//")[0].strip()
                pos[482]="~549"
            diff=git("diff","-U0","b340a53",h,"--",nome)
            for linha,q in re.findall(r"^@@ -[0-9,]+ \+(\d+)(?:,(\d+))? @@",diff,re.M):
                for x in range(int(linha)-1,int(linha)-1+int(q or "1")):
                    print(n,nome,x+1,pos[x],a[x] or "(linha vazia)",sep="\t",file=f)

# As remoções também importam. Indicar para cada linha antiga as linhas do
# mesmo hunk no head e consultar o destino dessas linhas em linhas.tsv.
with (destino/"remocoes.tsv").open("w") as f:
    print("PR","arquivo","linha em b340a53","substituição no head","texto em b340a53",sep="\t",file=f)
    for n in (7,16):
        h=prs[n]
        for nome in git("diff","--name-only","b340a53",h).splitlines():
            antigo=git("show","b340a53:"+nome).splitlines()
            for i,q,j,r in re.findall(r"^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@",git("diff","-U0","b340a53",h,"--",nome),re.M):
                a,b,c,d=int(i),int(q or 1),int(j),int(r or 1)
                trecho=f"{c}-{c+d-1}" if d else f"removida após {c}"
                for k in range(a,a+b):
                    print(n,nome,k,trecho,antigo[k-1],sep="\t",file=f)
