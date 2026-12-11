import { readdirSync } from "node:fs";
import * as B from "./base/blocos.js";
import { definicaoDaPista } from "./bancada/pista.mjs";
const ids = [...Object.keys(B.PISTAS_OFICIAIS), ...["pistas-teste", "pistas-estresse"].flatMap(pasta =>
  readdirSync(new URL("./bancada/" + pasta, import.meta.url)).filter(f => f.endsWith(".json")).map(f => f.slice(0, -5)))];
for (const id of ids) {
  const def = definicaoDaPista(B, id);
  const a = B.montarPista(def, { quantas: 1000 });
  console.log(JSON.stringify({id, ok:a.ok, testavel:B.podeTestar(a), erros:a.erros.map(q=>q.texto),
    fixos:a.pista.paredes.length + a.pista.postes.length, blocos:def.blocos.length}));
}
