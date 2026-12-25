// F179: pistas da prova — oficiais, de estresse e 3 sintéticas cobrindo todos os 25 tipos de bloco:
//   todos-blocos-fechado: 23 tipos sem juncao e sem entrada livre -> todos os não-giro agrupam!
//   todos-blocos-juncao: comeco_reto + divisao + juncao + final + soltos (cobre os outros 2 tipos e juncao)
//   encaixe-meio: reta (comprimento=60, degrau 1) com curva solta exatamente em degrau 3 (740 px -> encaixa no 2º passo!)
import { definicaoDaPista as oficial } from "../pista.mjs";

export function definicaoDaPista(B, nome) {
  if (nome === "todos-blocos-fechado") {
    const cadeia = [
      { tipo: "comeco" },
      { tipo: "reta" },
      { tipo: "curva", params: { angulo: 45 } },
      { tipo: "zigue" },
      { tipo: "funil" },
      { tipo: "salao" },
      { tipo: "salao_pinos" },
      { tipo: "bifurcacao" },
      { tipo: "roleta" },
      { tipo: "canhao" },
      { tipo: "funil3d" },
      { tipo: "ligacao" },
      { tipo: "turbo" },
      { tipo: "divisao" },
      { tipo: "final" },
    ];
    const blocos = B.encadear(cadeia, 1000).map((b, i) => ({ id: i + 1, ...b }));
    let prox = blocos.length + 1;
    // Encaixa outra divisão na 2ª saída da 1ª divisão para fechar arco e portal sem deixar entrada livre
    const div1 = blocos.find((b) => b.tipo === "divisao");
    const s1 = B.conexoesDoBloco(div1).saidas[1];
    const encaixarEm = (tipo, saida, extra = {}) => {
      const novo = B.blocoNovo(tipo, prox++, 0, 0, Math.round((saida.t * 180) / Math.PI));
      Object.assign(novo.params, extra);
      const ent = B.conexoesDoBloco(novo).entrada;
      novo.x += saida.p[0] - ent.p[0];
      novo.y += saida.p[1] - ent.p[1];
      blocos.push(novo);
      return novo;
    };
    const div2 = encaixarEm("divisao", s1);
    const sDiv2 = B.conexoesDoBloco(div2).saidas;
    encaixarEm("arco", sDiv2[0]);
    encaixarEm("portal", sDiv2[1], { numero: 1 });
    const soltos = [
      ["turbo_solto", 1200, -500, 30, {}],
      ["bumper", 1450, -500, 0, {}],
      ["caixa", 1700, -500, 30, {}],
      ["portal_saida", 1950, -500, 30, { numero: 1 }],
      ["botao", 2200, -500, 0, { numero: 1 }],
      ["porta", 2450, -500, 30, { numero: 1 }],
    ];
    for (const [tipo, x, y, giro, extra] of soltos) {
      const b = B.blocoNovo(tipo, prox++, x, y, giro);
      Object.assign(b.params, extra);
      blocos.push(b);
    }
    return { id: "todos-blocos-fechado", nome: "Todos os blocos (fechado)", tema: "neon", blocos };
  }
  if (nome === "todos-blocos-juncao") {
    const blocos = B.encadear([
      { tipo: "comeco_reto" },
      { tipo: "divisao" },
      { tipo: "reta" },
      { tipo: "juncao" },
      { tipo: "curva", params: { angulo: 60 } },
      { tipo: "final" },
    ], 1000).map((b, i) => ({ id: i + 1, ...b }));
    let prox = blocos.length + 1;
    for (const [tipo, x, y] of [["turbo_solto", 900, -400], ["bumper", 1150, -400], ["caixa", 1400, -400]]) {
      blocos.push(B.blocoNovo(tipo, prox++, x, y, 30));
    }
    return { id: "todos-blocos-juncao", nome: "Começo reto, divisão e junção", tema: "neon", blocos };
  }
  if (nome === "encaixe-meio") {
    // reta.comprimento em degraus: degrau 1 = 60, degrau 2 = 400, degrau 3 = 740, degrau 4 = 1080
    const blocos = B.encadear([
      { tipo: "comeco" },
      { tipo: "reta", params: { comprimento: 60 } },
    ], 1000).map((b, i) => ({ id: i + 1, ...b }));
    const reta = blocos[1];
    const reta740 = { ...reta, params: { ...reta.params, comprimento: 740 } };
    const saida740 = B.conexoesDoBloco(reta740).saidas[0];
    const curva = B.blocoNovo("curva", 3, 0, 0, reta.params.giro);
    const ent = B.conexoesDoBloco(curva).entrada;
    curva.x += saida740.p[0] - ent.p[0];
    curva.y += saida740.p[1] - ent.p[1];
    blocos.push(curva);
    blocos.push(B.blocoNovo("final", 4, 3400, 1200, 30));
    return { id: "encaixe-meio", nome: "Encaixe no meio da repetição", tema: "neon", blocos };
  }
  return oficial(B, nome);
}
