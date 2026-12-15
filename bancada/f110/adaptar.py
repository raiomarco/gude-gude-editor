from pathlib import Path
import sys
t = Path(sys.argv[1])
p = t/'r5/provar.mjs'
s = p.read_text()
def troca(a,b):
    global s
    assert s.count(a)==1,a
    s=s.replace(a,b)
troca('const base=original.slice(0,fim+1),esperado=estados(base);','''const inteira=process.env.INTEIRA==="1";
    const referencia=JSON.parse(process.env.REFERENCIA);
    const base=inteira ? original : original.slice(0,fim+1),esperado=estados(base);
    const salvar=(h,k)=>{
      if (h!==referencia[k]) conferir(h,true);
    };
    original.map(imagem).forEach(salvar);
    if (inteira) {
      const segunda=await tomar("base",c);
      segunda.map(imagem).forEach(salvar);
      assert.equal(estados(segunda),digest);
      anotar({tipo:"ancora2",caso,digest,hashes:segunda.map(imagem)});
    }''')
troca('()=>tomar("base",c,fim)', '()=>tomar("base",c,inteira?null:fim)')
troca('for (const [k,h] of hashes.entries()) if(h!==imagem(base[k])) {','hashes.forEach(salvar);\n        for (const [k,h] of hashes.entries()) if(h!==imagem(base[k])) {')
troca('parcial:true,estadoSHA256:esperado','parcial:!inteira,espera:q.espera,estadoSHA256:esperado')
troca('if(!process.env.R8_CONTROLES)anotar', '''if(process.env.ESPERA==="1"){
        resultado.espera=await pagina.evaluate(()=>window.esperaF110);
        assert(resultado.espera>=3.25);
      }
      if(!process.env.R8_CONTROLES)anotar''')
troca('if (nome === "desenho.js") {','''if (nome === "desenho.js") {
    if(process.env.ESPERA==="1") codigo=codigo.replace("function preparar(d) {", `$&
      if (window.esperaF110===undefined) {
        const t0=window.f42RelogioReal();
        while(window.f42RelogioReal()-t0<3.25) {}
        window.esperaF110=window.f42RelogioReal()-t0;
      }`);''')
p.write_text(s)
