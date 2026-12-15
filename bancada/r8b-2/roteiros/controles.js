  if (process.env.R8_CONTROLES) {
    const {caso,fim,total,lote,digest} = JSON.parse(process.env.R8_CONTROLES);
    const c=grupos.find(x=>[x.cena,x.gesto,x.custo,x.pista,x.modo].filter(Boolean).join("/")===caso);
    assert(c?.cena==="f52");
    const {createHash}=await import("node:crypto");
    const estados=q=>createHash("sha256").update(JSON.stringify(q.map(estado))).digest("hex");
    const {novaCena,conferir}=await import("./captura.mjs");
    novaCena();
    const original=await tomar("base",c);
    assert.equal(estados(original),digest);
    const base=original.slice(0,fim+1),esperado=estados(base);
    anotar({tipo:"ancora",caso,digest,esperado,hashes:original.map(imagem),lote,total});
    for(let i=0;i<total;i+=lote) {
      const grupo=await Promise.all(Array.from({length:Math.min(total-i,lote)},()=>tomar("base",c,fim)));
      for (const [j,q] of grupo.entries()) {
        const hashes=q.map(imagem);
        for (const [k,h] of hashes.entries()) if(h!==imagem(base[k])) {
          conferir(h,true); conferir(imagem(base[k]),true);
        }
        assert.equal(estados(q),esperado);
        anotar({tipo:"controle",caso,tomada:i+j+1,parcial:true,estadoSHA256:esperado,hashes});
      }
    }
  }
