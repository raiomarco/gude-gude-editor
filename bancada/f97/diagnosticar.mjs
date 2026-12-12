import {montarPista} from "./a/blocos.js";
import {readFileSync} from "node:fs";
for(const f of ["teste/canhoes-cruzados","estresse/canhoes-4","estresse/canhoes-16"]){
 const p=structuredClone(montarPista(JSON.parse(readFileSync("bancada/pistas-"+f+".json")),{lados:false}).pista);
 const c=p.canhoes[0];console.log(f,p.canhoes.filter(b=>b.area===c.area).map(x=>x.bloco));
}
