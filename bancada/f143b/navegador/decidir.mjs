// F143b: a regra de arquivar da §6 do desenho (d143.md), sobre os tempos gravados. Imagem e física têm prova própria e vêm antes.
// uso: node decidir.mjs [pasta=dados]            as regras, uma por linha: SIM, NÃO ou FALTA
//      node decidir.mjs <pasta> --parar          para o lote.ps1: sai com 10 se a regra do Início já não puder ser cumprida
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { casosDeTempo, comparar, ler } from "./comparar.mjs";
export const BLOCOS = 8, MINIMO_PARA_PARAR = 3, RUIDO_MAXIMO = 2;
const MAIOR = "maior intervalo desde o clique (ms)", MONTAGEM = "intervalo da montagem (ms)", MEDIANO = "intervalo mediano (ms)", P95 = "intervalo p95 (ms)", TARDE = "física por passo depois de 3 s (ms)";
export function decidir(linhas) {
  const casos = [...casosDeTempo(linhas)].map(([nome, blocos]) => ({ nome, blocos, t: blocos[0][0] })), saida = [];
  const barulhento = (c) => ["D", "E"].some((l) => (comparar(c.blocos, MEDIANO, "P", l)?.ruido ?? 0) > RUIDO_MAXIMO), falta = (c) => c.blocos.length < BLOCOS;
  const dizer = (regra, estado, texto) => saida.push({ regra, estado, texto });
  // 1. Início, CPU 4×, 200 bolinhas: o maior intervalo tem de cair na Tudo Caro ou na Cima4 (em D ou em E)
  const inicio = ["tudo-caro", "cima4"].map((p) => casos.find(({ t }) => t.pista === p && t.largada === "inicio" && t.cpu === 4 && t.bolinhas === 200 && (t.modo === "2d" || t.modo === "simples") && !t.espera));
  let parar = false;
  if (inicio.some((c) => !c)) dizer("Início 4×", "FALTA", "faltam tomadas da Tudo Caro ou da Cima4");
  else {
    const pares = inicio.flatMap((c) => ["D", "E"].map((l) => ({ c, l, maior: comparar(c.blocos, MAIOR, "P", l), montagem: comparar(c.blocos, MONTAGEM, "P", l) })));
    const texto = pares.map((x) => `${x.c.t.pista} ${x.l} ${x.maior.dif.toFixed(0)} ms (montagem ${x.montagem.dif.toFixed(0)} ms), ${x.maior.n} blocos`).join("; ");
    const perdido = pares.every((x) => x.maior.nuncaCai), escondido = pares.some((x) => !x.montagem.nuncaCai);
    const ruido = inicio.some(barulhento), pronto = !inicio.some(falta);
    // (a trava da montagem cai, mas outro intervalo igual ou maior a esconde: a letra manda arquivar, a causa não. Quem decide é a liderança)
    if (pronto && !pares.some((x) => x.maior.cai)) dizer("Início 4×", escondido ? "LIDERANÇA" : ruido ? "INCONCLUSIVO" : "ARQUIVAR", texto);
    else if (pronto) dizer("Início 4×", "PASSA", texto);
    else { parar = perdido && !escondido && !ruido && inicio.every((c) => c.blocos.length >= MINIMO_PARA_PARAR); dizer("Início 4×", parar ? "ARQUIVAR" : "FALTA", texto); }
  }
  // 2. e 3. o mediano (4×) e o mediano ou o p95 (1×) não podem subir em D e em E ao mesmo tempo
  for (const [cpu, medidas] of [[4, [MEDIANO]], [1, [MEDIANO, P95]]]) for (const c of casos.filter((c) => c.t.cpu === cpu)) {
    const sobe = Object.fromEntries(["D", "E"].map((l) => [l, medidas.filter((k) => comparar(c.blocos, k, "P", l)?.sobe)]));
    const texto = `${c.nome}: ` + ["D", "E"].map((l) => `${l} ` + medidas.map((k) => { const x = comparar(c.blocos, k, "P", l); return x ? `${x.dif >= 0 ? "+" : ""}${x.dif.toFixed(1)} (ruído ${x.ruido.toFixed(1)})` : "sem dado"; }).join(" / ")).join("; ") + `, ${c.blocos.length} blocos`;
    const ruins = ["D", "E"].filter((l) => sobe[l].length);
    dizer(`Quadro ${cpu}×`, barulhento(c) ? "INCONCLUSIVO" : falta(c) ? "FALTA" : ruins.length === 2 ? "ARQUIVAR" : ruins.length ? `${ruins[0]} FORA` : "PASSA", texto);
  }
  // 4. 1.000 bolinhas, dos 3 s em diante
  for (const c of casos.filter((c) => c.t.bolinhas === 1000 && c.t.segundos >= 10)) {
    const x = comparar(c.blocos, TARDE, "P", "D");
    if (x) dizer("1.000 bolinhas", falta(c) ? "FALTA" : x.sobe ? "TENTAR 1 ms FIXO" : "PASSA", `${c.nome}: física por passo ${x.de.toFixed(2)} → ${x.para.toFixed(2)} ms, ruído ${x.ruido.toFixed(2)}, ${x.n} blocos`);
  }
  // 5. D contra E: empate fica com a E, que é menor
  const vantagens = casos.flatMap((c) => [MEDIANO, P95, MAIOR, TARDE].filter((k) => comparar(c.blocos, k, "E", "D")?.cai).map((k) => `${c.nome}: ${k}`));
  dizer("D contra E", !casos.length || casos.some(falta) ? "FALTA" : vantagens.length ? "D SE PAGA" : "FICAR COM E", vantagens.join("; ") || "nenhuma vantagem da D acima do ruído");
  return { saida, parar };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { saida, parar } = decidir(ler(path.resolve(process.argv[2] || fileURLToPath(new URL("dados", import.meta.url)))));
  for (const l of saida) console.log(`${l.estado}\t${l.regra}\t${l.texto}`);
  if (process.argv.includes("--parar") && parar) process.exitCode = 10;
}
