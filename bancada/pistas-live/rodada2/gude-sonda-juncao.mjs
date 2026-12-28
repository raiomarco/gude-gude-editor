import { PISTAS } from "./gude-catalogo.mjs";
import { carregarMotor, montarDefinicao } from "../gude-pista.mjs";

const { blocos } = await carregarMotor();
const def = montarDefinicao(PISTAS.ultima, blocos);
const analise = blocos.montarPista(def, { quantas: 1000 });
console.log(JSON.stringify({ avisos: analise.avisos, erros: analise.erros }, null, 2));
for (const b of def.blocos) {
  if (["divisao", "juncao", "reta", "turbo", "curva"].includes(b.tipo)) {
    const c = blocos.conexoesDoBloco(b, 1000);
    console.log(JSON.stringify({
      id: b.id, tipo: b.tipo, x: b.x, y: b.y, giro: b.params.giro,
      laterais: b.params.laterais, comprimento: b.params.comprimento,
      saida: c.saida, saidas: c.saidas, entradas: c.entradas,
    }));
  }
}
