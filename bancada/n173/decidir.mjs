// N173: a regra. ESCRITA EM 25/12/2026, ANTES DE QUALQUER TOMADA NO ARC. Não mudar depois de ver dado.
// uso: node decidir.mjs [pasta=dados]        os vereditos; sai com 1 se algum controle completo reprovou
//
// BLOCO: cada versão tem duas tomadas espelhadas (A B B A). Valor do bloco = média das duas. d = candidata − base, no mesmo bloco.
// RUÍDO = mediana de |1ª − 2ª| da mesma versão no mesmo bloco, sobre os blocos e as duas versões.
// GANHO ou PIORA = a mediana de d passa do ruído E pelo menos k(n) dos n blocos apontam para o mesmo lado, com k(n) o menor número que o acaso alcança em até 5%
//   das vezes (6 de 6, 7 de 8, 10 de 12). DENTRO DO RUÍDO = o resto. INCOMPLETO = menos blocos do que o lote pede (6 nas roletas e nos controles, 8 no giro).
// CONTROLES, um par para as roletas em 4x, um para 1x e um para o giro, todos na Tudo Caro:
//   IGUAL (I contra a base, o mesmo código): cada medida tem de dar DENTRO DO RUÍDO. A medida que não der fica SEM VALIDADE naquele grupo; as outras seguem.
//   ATRASO (A contra a base, tempo plantado): a medida que decide (*) tem de dar PIORA. Se não der, o grupo inteiro fica SEM VALIDADE: a prova é cega.
//     Nas outras medidas, se o atraso não aparece, «dentro do ruído» não prova que são iguais: sai marcado «sem poder».
//   Controle reprovado repete UMA vez, com mais 6 blocos (7 a 12), e vale a conta dos 12. Não há terceira.
// FÍSICA POR PASSO (*): média do tempo de cada passo, do passo DE até o último que TODAS as tomadas do bloco andaram. Sem isso a versão mais rápida, que anda mais,
//   seria medida num trecho diferente da corrida. Antes de DE as bolinhas ainda estão na largada.
// FÍSICA IGUAL: as assinaturas (a cada 60 passos) de todas as tomadas da mesma pista têm de bater. Uma diferença anula a pista.
// COMO LER O INTERVALO EM 4x: o Testar dá passos até gastar ~25 ms e aí desenha. Passo mais barato pode fazer caber mais um passo no quadro: o intervalo SOBE e a corrida
//   anda mais. PIORA no intervalo com GANHO em «passos andados» sai com esse aviso, mas continua escrita como PIORA. Em 1x o quadro fica preso em 60 Hz.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { DE, MINIMO_DE_PASSOS, ondeDifere } from "./roletas/tempo.mjs";
export const REPETE = 6;
export const med = (v) => { const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
export function minimo(n) { let p = 0, c = 1; for (let k = n; k >= 0; k--) { p += c / 2 ** n; if (p > 0.05) return k + 1; c = (c * k) / (n - k + 1); } return 0; }
const FISICA = "física por passo, mesmo trecho (ms)";
// [medida, sentido em que é ganho (−1 = menor é melhor)]; a primeira é a que decide
export const MEDIDAS = {
  roletas: [[FISICA, -1], ["passos por quadro", 1], ["intervalo mediano (ms)", -1], ["intervalo P95 (ms)", -1], ["passos andados", 1]],
  giro: [["girar no ponto 1, mediana das vezes (ms)", -1], ["girar no ponto 1, 1ª vez (ms)", -1], ["girar no ponto 1, só reanalisar (ms)", -1]],
};
export const GRUPOS = [
  { nome: "roletas em CPU 4x", lote: "roletas", cpu: 4, controle: { bracos: "BIA", base: "B" }, provas: ["tudo-caro", "roletas", "cima4"].map((pista) => ({ pista, bracos: "BN", pares: [["B", "N"]], blocos: 6 })) },
  { nome: "roletas em CPU 1x", lote: "roletas", cpu: 1, controle: { bracos: "BIA", base: "B" }, provas: ["tudo-caro", "roletas", "cima4"].map((pista) => ({ pista, bracos: "BN", pares: [["B", "N"]], blocos: 6 })) },
  { nome: "giro da F144 no ponto 1, CPU 4x", lote: "giro", cpu: 4, controle: { bracos: "PIA", base: "P" }, provas: [{ pista: "tudo-caro", bracos: "VPC", pares: [["P", "C"], ["V", "C"]], blocos: 8 }] },
];
// Blocos inteiros de um caso, cada um com a medida de cada tomada já pronta
export function blocosDe(linhas, { lote, cpu, pista, bracos }) {
  const r = [];
  for (const [bloco, t] of Map.groupBy(linhas.filter((l) => l.tipo === "tomada" && l.lote === lote && l.cpu === cpu && l.pista === pista && l.bracos === bracos && l.bloco !== "fisica"), (l) => l.bloco)) {
    if (t.length !== 2 * bracos.length || [...bracos].some((b) => t.filter((x) => x.lado === b).length !== 2)) continue;
    const ate = lote === "roletas" ? Math.min(...t.map((x) => x.passosMs.length)) : 0;
    r.push({ bloco, ate, tomadas: t.map((x) => ({ lado: x.lado, v: { ...x.res, ...(lote === "roletas" ? { [FISICA]: ate - DE >= MINIMO_DE_PASSOS ? x.passosMs.slice(DE, ate).reduce((a, b) => a + b, 0) / (ate - DE) : null } : {}) } })) });
  }
  return r.sort((a, b) => a.bloco - b.bloco);
}
export function julgar(blocos, medida, sentido, de, para, pedidos) {
  const m = blocos.map((b) => [de, para].map((l) => b.tomadas.filter((t) => t.lado === l).map((t) => t.v[medida]))).filter((p) => p.flat().every((x) => Number.isFinite(x))), n = m.length;
  if (!n) return { estado: "INCOMPLETO", n, pedidos };
  const media = (x) => (x[0] + x[1]) / 2, d = m.map(([a, b]) => media(b) - media(a)), dif = med(d), ruido = med(m.flat().map((x) => Math.abs(x[0] - x[1]))), k = minimo(n);
  const lado = Math.sign(dif), doLado = d.filter((x) => Math.sign(x) === lado).length, real = Math.abs(dif) > ruido && doLado >= k;
  return { estado: n < pedidos ? "INCOMPLETO" : real ? (lado === sentido ? "GANHO" : "PIORA") : "DENTRO DO RUÍDO", n, pedidos, k, doLado, dif, ruido, min: Math.min(...d), max: Math.max(...d), de: med(m.map(([a]) => media(a))), para: med(m.map(([, b]) => media(b))) };
}
export function fisicaIgual(linhas, pista) {
  const t = linhas.filter((l) => l.lote === "roletas" && l.pista === pista && l.lado !== "X" && l.assinaturas), maior = t.reduce((a, b) => (b.assinaturas.length > (a?.assinaturas.length ?? 0) ? b : a), null);
  for (const x of t) { const p = ondeDifere(maior.assinaturas, x.assinaturas); if (p !== null) return { ok: false, texto: `${x.tomada} do bloco ${x.bloco} (${x.bracos}, ${x.cpu}x) se separa até o passo ${p}` }; }
  return { ok: true, tomadas: t.length, passos: t.length ? Math.min(...t.map((x) => x.assinaturas.length)) * 60 : 0 };
}
export function decidir(linhas) {
  const saida = [];
  for (const g of GRUPOS) {
    const medidas = MEDIDAS[g.lote], { bracos, base } = g.controle, bc = blocosDe(linhas, { ...g, pista: "tudo-caro", bracos }), pedidos = bc.length > 6 ? 6 + REPETE : 6;
    const igual = medidas.map(([m, s]) => julgar(bc, m, s, base, "I", pedidos)), atraso = medidas.map(([m, s]) => julgar(bc, m, s, base, "A", pedidos));
    const cego = atraso[0].estado !== "PIORA", falta = [igual[0], atraso[0]].some((x) => x.estado === "INCOMPLETO");
    const controle = falta ? "INCOMPLETO" : cego ? "REPROVADO: não acusou o atraso" : igual[0].estado !== "DENTRO DO RUÍDO" ? "REPROVADO: igual contra igual deu diferença" : "APROVADO";
    const provas = g.provas.flatMap((p) => { const bs = blocosDe(linhas, { ...g, ...p }), f = g.lote === "roletas" ? fisicaIgual(linhas, p.pista) : { ok: true }; return p.pares.map(([de, para]) => {
      const rs = medidas.map(([m, s]) => julgar(bs, m, s, de, para, p.blocos)), passos = rs[medidas.findIndex(([m]) => m === "passos andados")];
      return { pista: p.pista, de, para, fisica: f, medidas: medidas.map(([m], i) => { const r = rs[i], notas = [];
        let estado = r.estado;
        if (estado !== "INCOMPLETO") {
          if (!f.ok) estado = "SEM VALIDADE (física diferente)";
          else if (falta) notas.push("controle incompleto: ainda não vale");
          else if (cego) estado = "SEM VALIDADE (controle cego)";
          else if (igual[i].estado !== "DENTRO DO RUÍDO") estado = "SEM VALIDADE (igual contra igual deu diferença)";
          else if (estado === "DENTRO DO RUÍDO" && atraso[i].estado !== "PIORA") notas.push("sem poder: o atraso plantado também não apareceu");
          if (estado === "PIORA" && m.startsWith("intervalo") && passos?.estado === "GANHO") notas.push("o quadro passou a levar mais passos; a corrida anda mais");
        }
        return { medida: m, ...r, estado, notas }; }) };
    }); });
    saida.push({ grupo: g.nome, controle, blocosDoControle: bc.length, igual: medidas.map(([m], i) => ({ medida: m, ...igual[i] })), atraso: medidas.map(([m], i) => ({ medida: m, ...atraso[i] })), provas });
  }
  return saida;
}
export const ler = (pasta) => (existsSync(pasta) ? readdirSync(pasta) : []).filter((a) => a.endsWith(".jsonl")).sort().flatMap((a) => readFileSync(path.join(pasta, a), "utf8").split("\n").filter(Boolean).map((x) => JSON.parse(x)));
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const linhas = ler(path.resolve(process.argv[2] || fileURLToPath(new URL("dados", import.meta.url)))), r = decidir(linhas), f = (x) => (x > 0 ? "+" : "") + x.toFixed(2);
  const linha = (x, i) => `| ${i ? "" : "* "}${x.medida} | ${x.n ? `${x.de.toFixed(2)} → ${x.para.toFixed(2)} | ${f(x.dif)} [${f(x.min)}..${f(x.max)}] | ${x.ruido.toFixed(2)} | ${x.doLado} de ${x.n} (pede ${x.k})` : "sem dado | | |"} | ${x.estado}${x.estado === "INCOMPLETO" ? ` (${x.n} de ${x.pedidos})` : ""}${x.notas?.length ? "; " + x.notas.join("; ") : ""} |`;
  const tabela = (t, l) => console.log(`\n### ${t}\n\n| Medida (* decide) | Mediana dos blocos | Diferença [menor..maior] | Ruído | Blocos do mesmo lado | Veredito |\n|---|---|---|---|---|---|\n${l.map(linha).join("\n")}`);
  const ambientes = new Set(linhas.map((l) => `Chrome ${l.chrome}, ${l.renderer}, motor ${l.motor}`)); if (ambientes.size > 1) console.log(`ATENÇÃO: ${ambientes.size} ambientes misturados: ${[...ambientes].join(" / ")}`);
  for (const g of r) {
    console.log(`\n## ${g.grupo}\n\nControle: **${g.controle}** (${g.blocosDoControle} blocos)`);
    if (g.blocosDoControle) { tabela("Controle: igual contra igual", g.igual); tabela("Controle: atraso plantado", g.atraso); }
    for (const p of g.provas) if (p.medidas.some((m) => m.n)) { tabela(`${p.pista}: ${p.de} → ${p.para}`, p.medidas); if (p.fisica.tomadas) console.log(`\nFísica: igual em ${p.fisica.tomadas} tomadas, pelo menos ${p.fisica.passos} passos.`); else if (!p.fisica.ok) console.log(`\nFÍSICA DIFERENTE: ${p.fisica.texto}`); } else console.log(`\n${p.pista}: ${p.de} → ${p.para}: sem dado.`);
  }
  const pausas = linhas.filter((l) => l.pausaria).length; if (pausas) console.log(`\nEm ${pausas} tomadas o Testar teria pausado por lentidão (a pausa fica dispensada em todas as versões).`);
  if (r.some((g) => g.controle.startsWith("REPROVADO"))) process.exitCode = 1;
}
