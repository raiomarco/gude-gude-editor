// I160: a cima4 inteira não cabe no campo da v2.97 e o Testar recusa. Aqui sai o maior começo dela, com o Final no fim, que o Testar aceita.
// uso: node corte.mjs > cima4-corte.json   (blocos.js da base, em /tmp ou na árvore: a montagem é a mesma)
import { PISTAS_OFICIAIS, TAMANHO_DO_CAMPO, encadear, montarPista } from "../../blocos.js";
const p = PISTAS_OFICIAIS.cima4, fim = p.blocos.at(-1);
for (let k = 199; k > 10; k--) {   // (199 + o Final = 200 peças, o limite do editor)
  const def = { nome: "Maratona, começo", autor: "Bancada", tema: p.tema, modo: "cima", blocos: encadear([...p.blocos.slice(0, k), fim]).map((b, i) => ({ ...b, id: i + 1 })) };
  const a = montarPista(def, { quantas: 1000, campo: TAMANHO_DO_CAMPO });
  if (a.ok) { console.error(`${k + 1} de ${p.blocos.length} peças, ${a.avisos.length} avisos`); console.log(JSON.stringify(def)); break; }
}
