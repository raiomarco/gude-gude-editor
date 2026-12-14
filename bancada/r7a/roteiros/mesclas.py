"""Inspeção local sem atualizar os heads. A resolução mínima existe só em cópias de teste."""
from pathlib import Path
from subprocess import run, check_output
import re
import os
import sys
from tarfile import open as tar
from io import BytesIO

dest = Path(sys.argv[1]).resolve()
dest.mkdir(exist_ok=True)
heads = {4:"c80317e", 7:"59a36b3", 8:"4dd5ddb", 9:"e156035", 11:"e4d8a22", 13:"bb34b60",
         14:"205daab", 16:"26be235", 17:"97eb88f", 18:"25e8a3e", 19:"a630813", 20:"e04671c",
         21:"5117a08", 22:"c9f678e"}
def git(*args):
    return check_output(["git", *args], text=True).strip()
os.chdir(git("rev-parse", "--show-toplevel"))
print("pr\thead\tbase_comum\tarvore_merge_tree\tconflitos\tarquivos_do_pr")
for pr, head in heads.items():
    r = run(["git","merge-tree","--write-tree","d4de034",head], capture_output=True, text=True)
    assert r.returncode == int(pr in [4,7,9]), (pr,r)
    tree = r.stdout.splitlines()[0]
    arquivos = git("diff","--name-only","b340a53",head).splitlines()
    conflito = {4:"codigo.js",7:"fisica.js",9:"fisica.js"}.get(pr)
    print(pr,git("rev-parse",head),git("merge-base","d4de034",head),tree,conflito or "-",",".join(arquivos),sep="\t")
    if pr not in [7,8,9]: continue
    pasta = dest / str(pr)
    with tar(fileobj=BytesIO(check_output(["git","archive",tree]))) as arq:
        arq.extractall(pasta,filter="data")
    f = pasta / "fisica.js"
    if pr == 8: continue
    def resolver(m):
        a, b = m.groups()
        if pr == 7:
            return a + "}\n" + b
        if "batalha: null" in a:
            return a.splitlines(keepends=True)[0] + b
        assert "c.quique" in a
        return b.replace("setRestitution(0.2)", "setRestitution(c.quique ?? 0.2)")
    s,n = re.subn(r"^<<<<<<< [^\n]+\n(.*?)^=======\n(.*?)^>>>>>>> [^\n]+\n",resolver,f.read_text(),flags=re.M|re.S)
    assert n == (1 if pr==7 else 2)
    f.write_text(s)
    if pr == 7:
        # O controlador externo pode reter a leitura até depois(). Deixe linvel criar o vetor.
        assert s.count("sim.batalha.empurrar(b, v0 || b.corpo.linvel())") == 1
        (pasta / "corrigida.js").write_text(s.replace("sim.batalha.empurrar(b, v0 || b.corpo.linvel())",
                                                       "sim.batalha.empurrar(b, b.corpo.linvel())"))
# Combinação sem commits, só nas cópias locais dos dois resultados acima.
(dest/"89").mkdir(exist_ok=True)
for nome in ("versao.js", "blocos.js", "tartaruga.js", "rapier2d-compat-0.14.0.es.js", "temas.js", "arte.js", "bolinhas.js"):
    (dest/"89"/nome).write_bytes((dest/"9"/nome).read_bytes())
base = dest/"original.js"
base.write_bytes(check_output(["git","show","d4de034:fisica.js"]))
(dest/"89"/"fisica.js").write_bytes(check_output(["git","merge-file","-p",dest/"9"/"fisica.js",base,dest/"8"/"fisica.js"]))
with (dest/"pares.tsv").open("w") as out:
    print("pr_a","pr_b","conflitos_entre_heads_v295",sep="\t",file=out)
    for i,a in heads.items():
        for j,b in heads.items():
            if j<=i: continue
            r=run(["git","merge-tree","--write-tree","--name-only",a,b], capture_output=True,text=True)
            assert r.returncode in (0,1),r
            arquivos=r.stdout.split("\n\n")[0].strip().splitlines()[1:]
            print(i,j,",".join(arquivos) or "-",sep="\t",file=out)
