async function misturar(browser) {
  const {F98_MISTURA,F98_PREFIXO,F98_N,F98_LOTE,F98_IDS,F98_ESPERAS}=process.env;
  const fila=[], esperas=F98_ESPERAS.split(',').map(Number);
  const grupos=F98_MISTURA.split(',').map(nome=>{
    const hist=JSON.parse(readFileSync(join(F98_PREFIXO,nome+'.json')));
    const {caso,serie,alvos}=hist;
    const [,w,c]=serie.match(/^f73-a-w([01])-([29])$/);
    const limite=hist.limite??Math.max(...Object.keys(alvos).map(Number));
    const vistos={};
    for(const id of F98_IDS.split(',')) vistos[id]=Object.fromEntries(Object.keys(alvos).map(q=>[q,[]]));
    // Controle cruzado do segundo quadro, sem usá-lo para aprovar o modo queda.
    if (nome==='dfd4c640' && process.env.F98_SERIE!=='busca') for (const fotos of Object.values(vistos)) fotos[2]=[];
    return async (id,j)=>{
      const ms=esperas[j%esperas.length];
      const esperaA=limite===0||ms>=35?ms:0, esperaO=esperaA?0:ms;
      // Na matriz original, a porteira de um caso corria junto com corridas
      // em DPR 2 do outro modo. Variar só o tempo de vida do contexto vizinho.
      const longo = (process.env.F98_SERIE==='encaixe' && nome==='64c88674' && j%2===0) ||
        (process.env.F98_SERIE==='dupla' && nome==='dfd4c640') ||
        (process.env.F98_SERIE==='inversao' && nome==='dfd4c640' && j%2===0) ||
        process.env.F98_SERIE==='base2' &&
        ((nome==='dfd4c640' && j%6===0) || (nome==='64c88674' && j%12===3));
      const limiteMedido=longo?hist.estados.length:(nome==="dfd4c640" && process.env.F98_SERIE!=="busca"?2:limite);
      const t=await emPagina(browser,id,caso,provar,false,{alvos,limite:limiteMedido,esperaA,esperaO,
        worker:w==='1', custo:Number(c),fotos:vistos[id]});
      const {cam,efetiva,w:largura,h:altura,dados,fotos}=t.config.abertura;
      assert.deepEqual([cam,efetiva,largura,altura],[hist.cam??cam,hist.cam??cam,caso.w*caso.dpr,caso.h*caso.dpr]);
      assert.equal(t.ocioso??0,0);
      assert.equal(dados.checkpoint,0);
      assert.deepEqual(t.cortes,hist.cortes.slice(0,t.cortes.length));
      assert.deepEqual(t.quadros.map(({rgba,...q})=>q),hist.estados.slice(0,t.quadros.length));
      const hashes=[t.abertura,...t.quadros.map(q=>q.rgba)];
      const acertos=Object.keys(alvos).filter(q=>hashes[q]===alvos[q]);
      assert.equal(t.quadros.length,acertos.length?hist.estados.length:limiteMedido);
      for(const [q,b64] of Object.entries({...fotos,...t.fotos})){
        const sha=hashes[q];
        if(!vistos[id][q].includes(sha)){
          writeFileSync(join(F98_PREFIXO,'png',nome,id+'-'+q+'-'+sha+'.png'),Buffer.from(b64,'base64'));
          vistos[id][q].push(sha);
        }
      }
      emitir({tipo:'f98b',nome,serie,caso,id,j:j+1,esperaA,esperaO,cam,efetiva,dados,
        ocioso:t.ocioso,hashes,acertos,carga:loadavg()[0],fim:new Date().toISOString()});
    };
  });
  for(let j=0; j<Number(F98_N); j++){
    const ids=F98_IDS.split(',');
    if(j%2) ids.reverse();
    if(process.env.F98_SERIE==='vizinhos'){
      // Os vizinhos apenas repetem o histórico de comandos da F73.
      for(const i of [0,1,2,3,4]) fila.push(()=>grupos[i]('v27',j));
    }else if(process.env.F98_SERIE==='encaixe'){
      // Mesma ordem de base2 nas ocorrências cruzadas, com dois contextos de queda.
      for(const [i,numero] of [[0,2*j],[1,j],[2,j],[0,2*j+1],[3,j],[4,j]])
        fila.push(()=>grupos[i]('v27',numero));
    }else for(const id of ids) for(const tomar of grupos) fila.push(()=>tomar(id,j));
  }
  async function executar(){
    while(fila.length){
      while(loadavg()[0]>60) await new Promise(r=>setTimeout(r,5000));
      const proxima=fila.shift();
      if(proxima) await proxima();
    }
  }
  if(process.env.F98_SERIE==='dupla'){
    // Uma pista longa em paralelo à série de prefixos, como a F98 em 1920,
    // trocando os modos do contexto curto e do longo.
    const rodar=async (indice,n)=>{
      for(let j=0;j<n;j++){
        while(loadavg()[0]>60) await new Promise(r=>setTimeout(r,5000));
        await grupos[indice]('v27',j);
      }
    };
    await Promise.all([rodar(0,8),rodar(1,30)]);
  }else await Promise.all(Array.from({length:Number(F98_LOTE)},executar));
}
