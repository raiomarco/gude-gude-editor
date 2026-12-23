import {readFileSync,writeFileSync} from "node:fs";
import {decodificar} from "../../codigo.js";
import {montarPista} from "../../blocos.js";
const id="codigo-fora-do-campo";
const def=decodificar(readFileSync(new URL("../pistas-teste/"+id+".txt",import.meta.url),"utf8").trim());
const {ok,pista}=montarPista(def,{quantas:1000});
if(!ok) throw Error("Falhou a montagem do código antigo");
writeFileSync(process.argv[2]+"/"+id+".json",JSON.stringify(def));
console.log([id,ok,pista.obstaculos.length,pista.blocos.length].join("\t"));
