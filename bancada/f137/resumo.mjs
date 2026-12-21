import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
const [modo,arquivo] = process.argv.slice(2);
const linhas = readFileSync(arquivo,"utf8").trim().split("\n").map(l=>JSON.parse(l));
const med = lista => lista.slice().sort((a,b)=>a-b)[Math.floor(lista.length/2)];
const faixa = lista => [Math.min(...lista),Math.max(...lista)].join("–");
for(const id of ["tudo-caro","cima4","canhoes-198"]) {
  const casos = linhas.filter(l=>l.id===id);
  console.log(id,"load1",faixa(casos.map(l=>l.carga)));
  if(modo==="imagem") {
    const base = casos.filter(l=>l.lado==="A");
    assert(base.length>=5);
    const ref = base[0].resultado;
    assert(ref.length>=41 && new Set(ref.map(e=>e.tela)).size>40);
    for(const lado of ["A","a","ab"]) {
      const tom = casos.filter(l=>l.lado===lado);
      assert(tom.length>=5);
      for (const {resultado} of tom) assert.deepEqual(resultado,ref);
      console.log(lado,tom.length,ref.length,"estados, choques",faixa(ref.map(e=>e.n)),
        "piso",ref.filter(e=>e.depois).map(e=>e.depois));
    }
  } else {
    for(const grupo of ["a","ab"]) {
      const trios = casos.filter(l=>l.grupo===grupo);
      assert.equal(trios.length,21);
      for(const op of Object.keys(trios[0].resultado)) {
        const medidas = [];
        for(let i=1;i<=7;i++) {
          const trio = trios.filter(l=>l.trio===i);
          assert.deepEqual(trio.map(l=>l.lado),i%2?["A",grupo,"A'"]:["A'",grupo,"A"]);
          const [a,b,c] = trio.map(l=>l.resultado[op]), m=(a+c)/2;
          medidas.push([m,b,100*(m-b)/m,100*Math.abs(a-c)/m]);
        }
        console.log(grupo,op,...[0,1,2,3].map(j=>med(medidas.map(v=>v[j])).toFixed(2)));
      }
    }
  }
}
