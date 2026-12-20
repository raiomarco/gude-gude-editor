import {readdirSync,readFileSync} from "node:fs";
import * as B from "../../blocos.js";
import {definicaoDaPista} from "../pista.mjs";
const lista=Object.keys(B.PISTAS_OFICIAIS);
for(const pasta of ["pistas-teste","pistas-estresse"]){
  lista.push(...readdirSync(new URL("../"+pasta+"/",import.meta.url)).filter(n=>n.endsWith(".json")).map(n=>n.slice(0,-5)));
}
lista.push("portal-bumper-v295");
for(const id of lista) {
  const def=id==="portal-bumper-v295"?JSON.parse(readFileSync(process.argv[2])):definicaoDaPista(B,id);
  const {ok,pista,erros}=B.montarPista(def,{quantas:1000});
  console.log([id,ok,pista?.obstaculos?.length,pista?.blocos?.length,erros.map(e=>e.texto).join(" ")].join("\t").trimEnd());
}
