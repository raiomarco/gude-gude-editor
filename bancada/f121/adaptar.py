from pathlib import Path
import sys
v = Path(sys.argv[1])
def adaptar(nome, trocas):
    p = v / nome
    s = p.read_text()
    for antes, depois in trocas:
        assert s.count(antes)==1, antes
        s = s.replace(antes,depois)
    p.write_text(s)
adaptar('f/provar.mjs', [
    ('const pistasDaProva = ["cima4", "tudo-caro"];','const pistasDaProva = ["cima4", "tudo-caro", "apocalipse", "pecas-v25"];'),
    ('arquivo === "camera.mjs" ?', 'arquivo.startsWith("pistas-teste/") ? ler("39535c1","bancada/"+arquivo) :\n          arquivo === "camera.mjs" ?'),
])
adaptar('f/pagina-f85.mjs', [
    ('"/apoio/portal-bumper-v295.json" : "/apoio/pistas-estresse/tudo-caro.json"', '"/apoio/portal-bumper-v295.json" : pista==="tudo-caro" ? "/apoio/pistas-estresse/tudo-caro.json" : "/apoio/pistas-teste/"+pista+".json"'),
    ('const quantas = pista === "portal-bumper-v295" ? 200 : 1000;', 'const quantas = ["portal-bumper-v295","apocalipse","pecas-v25"].includes(pista) ? 200 : 1000;'),
    ('const turbos = teste.pista.turbos;', '''const turbos = [...teste.pista.turbos];
  if (turbos.length < 3) {
    const pedras=teste.pista.obstaculos;
    if(pedras.length!==2)throw Error("Geometria inesperada");
    for(const pts of pedras) {
      const origem=[0,1].map(i=>pts.reduce((s,p)=>s+p[i],0)/pts.length);
      turbos.push({origem,dir:[0,0],comprimento:0});
    }
    if(turbos.length===2)turbos.push({origem:turbos[0].origem.map((x,i)=>(x+turbos[1].origem[i])/2),dir:[0,0],comprimento:0});
  }'''),
])
# Os hashes da janela R5 também são RGBA, com PNG apenas no transporte.
adaptar('r5/captura.mjs', [
    ('import { gunzipSync }','import { gunzipSync, gzipSync }'),
    ('imagens.set(hash,{png,w,h});','imagens.set(hash,{gz:gzipSync(data),w,h});'),
])
adaptar('r/perfil.sh', [
    ('"$t/f/provar.mjs" prova','"$t/f/${F121_PROGRAMA:-provar}.mjs" prova'),
    ('grupo=$2 perfil=$3 dpr=$4 custo=$5 worker=$6','grupo=$2 perfil=$3 dpr=$4 custo=$5 worker=$6\nexport F121_GRUPO="$grupo"'),
])
adaptar('r5/provar.mjs', [('await compararImagem({','await compararImagem({ campo,')])
