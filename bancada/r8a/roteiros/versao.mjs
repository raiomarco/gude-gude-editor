// Distingue mudança de versão de mudança causada pelo porte reduzido do PR 4.
import { pathToFileURL } from "node:url";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
const [t,b] = process.argv.slice(2);
const ler = caminho=>import(pathToFileURL(caminho));
const {definicaoDaPista}=await ler(b+"/pista.mjs");
const B=await ler(t+"/v297/blocos.js");
const mods = await Promise.all(["v296","v297","reduzido"].map(id=>ler(t+"/"+id+"/codigo.js")));
const hash = v=>createHash("sha256").update(v).digest("hex");
for (const nome of ["bumper-e-caixa","portal-e-encontro"]) {
  const def = definicaoDaPista(B,nome);
  const ligacao = B.blocoNovo("ligacao",100,-1600,-1400,0);
  Object.assign(ligacao.params,{fim_x:750,fim_y:180,fim_giro:45});
  for (const comLigacao of [false,true]) {
    const blocos = comLigacao ? [...def.blocos,ligacao] : def.blocos;
    for (const jogo of ["2.9","2.95","2.96","2.97"]) for (const modo of ["auto","formato9"]) {
      const codigos=mods.map(m=>m.codificar({...def,jogo,blocos},"Bancada",modo==="auto"?{}:{so:modo}));
      const lidos=mods.map((m,i)=>m.decodificar(codigos[i]));
      assert.equal(codigos[1],codigos[2]);
      assert.deepEqual(lidos[1],lidos[2]);
      assert.equal(codigos[0]===codigos[1],jogo==="2.9");
      assert.equal(lidos[1].jogo,jogo==="2.9"?"2.9":"2.97");
      assert.deepEqual(lidos[1],{...lidos[0],jogo:lidos[1].jogo,versao:lidos[1].versao});
      console.log(JSON.stringify({nome,comLigacao,jogo,modo,versoes:lidos.map(p=>p.jogo),sha256:codigos.map(hash)}));
    }
  }
}
