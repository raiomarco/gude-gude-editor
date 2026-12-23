// F145, prova: as setas da candidata contra as da v2.97 em edições sorteadas. Sai com 1 se houver diferença.
// uso: node bancada/f145/prova.mjs <S|R|mut-...> <pista,pista|leves|pesadas> <semente> <edições por pista> [--parar] [--seco] [--pasta=...]
//   --parar: para na primeira diferença (controles) • --seco: só percorre as edições e monta, sem comparar seta nenhuma
import { preparar, carregar, blocosDe } from "./arvores.mjs";
import { conferir, congelar, novaConta } from "./comparar.mjs";
import { LEVES, PESADAS, editar, montar } from "./edicoes.mjs";
const args = process.argv.slice(2), livres = args.filter((a) => !a.startsWith("--")), tem = (n) => args.includes(n);
const [nome, quais, semente, n] = livres, pasta = preparar(args.find((a) => a.startsWith("--pasta="))?.slice(8));
const B = await blocosDe(pasta, "V"), V = await carregar(pasta, "V"), C = await carregar(pasta, nome);
const soma = { estados: 0, edicoes: 0, diferentes: 0 };
for (const id of quais === "leves" ? LEVES : quais === "pesadas" ? PESADAS : quais.split(",")) {
  const conta = novaConta(), ops = {}, t0 = Date.now(); let k = 0, semMontar = 0;
  for (const [op, def, ligada] of editar(B, id, semente, Number(n))) {
    k++; ops[op] = (ops[op] || 0) + 1;
    let pista; try { pista = congelar(montar(B, def)); } catch { semMontar++; continue; }   // (a montagem é a da v2.97 para as duas)
    if (tem("--seco")) continue;
    V.ligar(ligada); C.ligar(ligada);
    if (!conferir(V, C, pista, conta, { k, op }) && tem("--parar")) break;
  }
  console.log(JSON.stringify({ arvore: nome, pista: id, semente, edicoes: Number(n), passos: k, semMontar, ...conta, segundos: (Date.now() - t0) / 1000, ops }));
  soma.estados += conta.estados; soma.edicoes += Number(n); soma.diferentes += conta.diferentes;
}
console.log(tem("--seco") ? "SECO: nada comparado" : soma.diferentes ? `DIFERENTE: ${soma.diferentes} de ${soma.estados} estados` : `IGUAL: ${soma.estados} estados, ${soma.edicoes} edições`);
process.exit(soma.diferentes ? 1 : 0);
