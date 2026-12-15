// O Testar monta a pista para 1000 e simula o valor da interface (200).
import {pathToFileURL} from 'node:url';
const {PISTAS_OFICIAIS, montarPista}=await import(pathToFileURL(process.argv[2]+'/base/blocos.js'));
const {pista:p}=montarPista(PISTAS_OFICIAIS.cima4,{quantas:1000});
console.log(JSON.stringify({tema:p.tema,paredes:p.paredes,funis:p.funis,rotores:p.rotores}));
