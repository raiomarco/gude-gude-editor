import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';

// As três simulações avançam juntas. A ordem dos três motores percorre
// todas as permutações a cada seis lotes válidos para diluir o efeito da posição.
export async function alternar({perfil,nome,criarAba,janela,cpu,anotar,feitas}) {
  const ordens=['A 8 A2','A2 8 A','8 A A2','A2 A 8','A A2 8','8 A2 A'];
  const abas={};
  const chave = i => [perfil,nome,i].join('/');
  if (feitas.has(chave(30))) return;
  const idSerie = Date.now();
  for (const id of ordens[0].split(' ')) {
    await janela();
    const {page,ritmo}=abas[id]=await criarAba(id);
    await janela();
    await ritmo(4);
    try {await page.evaluate(()=>window.criar())} finally {await ritmo(1)}
  }
  let n=0;
  for(let lote=1;n<30;lote++) {
    const aquecimento=lote<=5 || feitas.has(chave(n+1));
    const ordem=ordens[n%6].split(' ');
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
