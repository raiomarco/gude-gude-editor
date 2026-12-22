import sys,re
p=sys.argv[1]; s=open(p,encoding='utf-8',newline='').read()
# o único conflito é a assinatura: ficam os dois parâmetros
s=re.sub(r"<<<<<<< [^\n]*\n[^\n]*\n(?:\|\|\|\|\|\|\|[^\n]*\n[^\n]*\n)?=======\n(.*?)>>>>>>> [^\n]*\n",lambda m:m.group(1).replace("reuso = false }","ate = null, reuso = false }"),s,count=1,flags=re.S)
assert '<<<<<<<' not in s and s.count("encontros = true, ate = null, reuso = false } = {}")==1
open(p,'w',encoding='utf-8',newline='').write(s)
