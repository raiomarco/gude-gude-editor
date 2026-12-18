"""Contraprova pós-fita. Troca o conteúdo do ladrilho por uma fonte da auditoria."""
import base64,gzip,hashlib,json,sys
from pathlib import Path
p=Path(sys.argv[1])
dados=Path('bancada/f115/dados')
fontes={}
for nome in ['650238db','12a9210c','a7b3db1a','f27314c2','46546b56','bb364a91','eeaf556e']:
    arq=next(dados.glob('*/rgba/'+nome+'*-520x520.rgba.gz'))
    gz=arq.read_bytes()
    h=hashlib.sha256(gzip.decompress(gz)).hexdigest()
    assert arq.name.startswith(h)
    fontes[h]=base64.b64encode(gz).decode()
s=p.read_text()
a=s.index('      for(let i=0;i<=')
b=s.index('        if(!i || !repeticoes.some',a)
s=s[:a]+r'''
      const fontesSalvas=Object.entries(FONTES);
      for(let i=0;i<=fontesSalvas.length;i++){
        const cena=f.cenas[indicesAlvo[0]];
        f.rep=indicesAlvo[0];
        f.novo=cena.tiles.find(t=>t.i===0&&t.j===0&&t.S===1/16);
        if(i){
          const [h,gz]=fontesSalvas[i-1];
          const bytes=new Blob([Uint8Array.fromBase64(gz)]).stream().pipeThrough(new DecompressionStream('gzip'));
          const rgba=new Uint8ClampedArray(await new Response(bytes).arrayBuffer());
          const canvas=document.createElement('canvas');
          canvas.width=canvas.height=520;
          canvas.getContext('2d').putImageData(new ImageData(rgba,520,520),0,0);
          f.novo={...f.novo,canvas};
        }
        const tile=await ler(g,f.novo.canvas);
        if(i && tile!==fontesSalvas[i-1][0]) throw Error('Alteração na transferência RGBA');
'''.replace('FONTES',json.dumps(fontes))+s[b:]
p.write_text(s)
