import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';

export async function alternar({perfil,nome,criarAba,janela,cpu,anotar,feitas}) {
  // Seis permutações do trio, cinco vezes. A segunda base passa pelas
  // quatro posições, cobrindo as 24 ordens e mais um ciclo do trio.
  const ordens=['A 8 8-2','8-2 8 A','8 A 8-2','8-2 A 8','A 8-2 8','8 8-2 A'];
  const abas={};
  const chave = i => [perfil,nome,i].join('/');
  if (feitas.has(chave(30))) return;
  const idSerie = Date.now();
  for (const id of ['A','8','8-2','A2']) {
    await janela();
    const {page,ritmo}=abas[id]=await criarAba(id);
    await janela();
    await page.bringToFront();
    await ritmo(4);
    try {await page.evaluate(()=>window.criar())} finally {await ritmo(1)}
  }
  let n=0;
  for(let lote=1;n<30;lote++) {
    const aquecimento=lote<=5 || feitas.has(chave(n+1));
    const ordem=ordens[n%6].split(' ');
    ordem.splice((n%6+Math.floor(n/6))%4,0,"A2");
    const blocos=[];
    for(const id of ordem) {
      const {page,ritmo}=abas[id];
      await page.bringToFront();
      await janela();
      await ritmo(4);
      const uptime=execFileSync('uptime',{encoding:'utf8'}).trim();
      const leituras=[cpu()];
      const timer=setInterval(()=>leituras.push(cpu()),500);
      let dados;
      try {dados=await page.evaluate(()=>window.avancar())}
      finally {clearInterval(timer); leituras.push(cpu()); await ritmo(1)}
      assert.equal(dados.passo,lote*60);
      assert(dados.ms>0 && dados.vivas>0);
      if(blocos.length) {
        assert.equal(dados.assinatura,blocos[0].assinatura);
        assert.equal(dados.vivas,blocos[0].vivas);
      }
      blocos.push({id,uptime,leituras,...dados});
    }
    const valida=!aquecimento && blocos.every(b=>b.leituras.every(t=>t.load1<10));
    anotar({idSerie,perfil,nome,lote,blocos,aquecimento,valida,chave:chave(n+1)});
    if(valida || (lote>5 && aquecimento)) n++;
    console.log(perfil,nome,lote,n,valida,blocos[0].vivas);
  }
  for(const {page} of Object.values(abas)) await page.close();
}
