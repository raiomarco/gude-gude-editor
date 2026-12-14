async function isolar(browser, caso) {
  const {F98_N, F98_LOTE, F98_IDS, F98_PREFIXO, F98_ESPERAS, R6C2_HISTORICO} = process.env;
  const hist=JSON.parse(readFileSync(R6C2_HISTORICO));
  assert.deepEqual(hist.caso,caso);
  assert.equal(hist.serie,'f73-a-w'+process.env.F93_WORKER+'-'+process.env.F93_CUSTO);
  const alvos=hist.alvos, limite=Math.max(...Object.keys(alvos).map(Number));
  const esperas=F98_ESPERAS.split(',').map(Number);
  const n=Number(F98_N), lote=Number(F98_LOTE), ids=F98_IDS.split(',');
  const vistos={};
  for(const id of ids) vistos[id]=Object.fromEntries(Object.keys(alvos).map(q=>[q,[]]));
  for(let i=0; i<n; i+=lote) {
    while(loadavg()[0]>60) await new Promise(r=>setTimeout(r,5000));
    const ordem=Math.floor(i/lote)%2?[...ids].reverse():ids;
    for(const id of ordem) {
      const grupo=Array.from({length:Math.min(lote,n-i)},async (_,k)=>{
        const j=i+k, ms=esperas[j%esperas.length];
        const esperaA=limite===0||ms>=35?ms:0, esperaO=esperaA?0:ms;
        const t=await emPagina(browser,id,caso,provar,false,{alvos,limite,esperaA,esperaO,fotos:vistos[id]});
        const {cam,efetiva,w,h,dados,fotos}=t.config.abertura;
        assert.deepEqual([cam,efetiva,w,h],[hist.cam,hist.cam,caso.w*caso.dpr,caso.h*caso.dpr]);
        assert.equal(t.ocioso??0,0);
        assert.deepEqual(t.cortes,hist.cortes.slice(0,t.cortes.length));
        assert.deepEqual(t.quadros.map(({rgba,...q})=>q),hist.estados.slice(0,t.quadros.length));
        const hashes=[t.abertura,...t.quadros.map(q=>q.rgba)];
        const acertos=Object.keys(alvos).filter(q=>hashes[q]===alvos[q]);
        assert.equal(t.quadros.length,acertos.length?hist.estados.length:limite);
        for(const [q,b64] of Object.entries({...fotos,...t.fotos})){
          const sha=hashes[q];
          if(!vistos[id][q].includes(sha)){
            writeFileSync(join(F98_PREFIXO,id+'-'+q+'-'+sha+'.png'),Buffer.from(b64,'base64'));
            vistos[id][q].push(sha);
          }
        }
        emitir({tipo:'f98b',caso,id,j:j+1,esperaA,esperaO,cam,efetiva,dados,ocioso:t.ocioso,hashes,acertos,carga:loadavg()[0]});
      });
      await Promise.all(grupo);
    }
  }
}
