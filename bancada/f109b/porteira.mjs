// Só encurta controles adicionais para divergências restritas à porteira.
// Não há cortes anteriores à largada. A fita completa continua obrigatória
// para todos os alvos e para as duas primeiras tomadas da base.
import {readFileSync,writeFileSync} from "node:fs";
import assert from "node:assert/strict";
const v=process.argv[2];
function adaptar(nome,pares){
  const arq=v+"/f/"+nome;
  let s=readFileSync(arq,"utf8");
  for(const [a,b,n=1] of pares){
    assert.equal(s.split(a).length-1,n,a);
    s=s.replaceAll(a,b);
  }
  writeFileSync(arq,s);
}
adaptar("pagina-f85.mjs",[
  ["provar({ normal, worker,", "provar({ porteira, normal, worker,"],
  ['await quadro("porteira", 70);','await quadro("porteira", 70);\n  if (porteira) return {quadros,cortes,abertura:f69.rgbaAbertura,cameraAbertura:f69.cameraAbertura,camerasPintadas};',2]
]);
adaptar("provar.mjs",[
  ['tomar: async id => {\n      const r = await emPagina(browser, id, caso, provar);',
   'tomar: async (id,porteira=false) => {\n      const r = await emPagina(browser, id, {...caso,porteira}, provar);'],
  ['r.quadros.length, normal ?', 'r.quadros.length, porteira ? 3 : normal ?'],
  ['r.cortes.length, normal ?', 'r.cortes.length, porteira ? 0 : normal ?'],
  ['tipo: "fita", id, caso,','tipo: "fita", id, caso, porteira,'],
  ['cameraPintada: r.camerasPintadas[i], cortes: r.cortes','cameraPintada: r.camerasPintadas[i], cortes: i<3 ? [] : r.cortes']
]);
