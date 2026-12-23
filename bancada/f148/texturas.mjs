// F148, prova 3: as texturas guardadas por tema (Node, sem imagem: compara os comandos que pintam cada textura).
// uso: node texturas.mjs <antes> <depois>
// Na v2.97 e em pr/desenho-cache não há limite: ali só vale a comparação das texturas, não as «falhas».
import { definicao } from "./pistas.mjs";
import { carregar, doisLados, umaVolta } from "./pagina.mjs";
const [a, b] = process.argv.slice(2);
if (b !== "--lado") doisLados(import.meta.url, a, b, [], ["--expose-gc"]);
const m = await carregar(a, ["desenho.js", "blocos.js", "temas.js"]), { D, criarDesenho, esquecerDesenhosProntos, liberarDesenho, TEMAS } = m;
const TEMAS_ID = Object.keys(TEMAS), LIMITE = 2;
const pista = m.montarPista(definicao(m.PISTAS_OFICIAIS, "bumper-e-caixa"), { quantas: 1000 }).pista;
const cara = (d) => [d.texturaDoChao, d.texturaDoCenario, d.manchasDoChao].map((c) => (c ? c.__h() : "nenhuma")).join(" ");
const viva = (d) => [d.texturaDoChao, d.texturaDoCenario, d.manchasDoChao].every((c) => !c || (c.width > 0 && c.height > 0));
const diz = (onde, mais, falhas = []) => console.log(JSON.stringify({ onde, ...mais, falhas }));
if (TEMAS_ID.length !== 8) diz("temas", { quantos: TEMAS_ID.length }, ["esperava 8 temas"]);
// 1) os 8 temas na mesma visita, com TODOS os desenhos ainda abertos: quem saiu da lista continua inteiro
const abertos = [], primeira = {};
for (const [k, tema] of TEMAS_ID.entries()) {
  const d = criarDesenho(pista, { tema }); primeira[tema] = cara(d); abertos.push([d, tema]);
  const falhas = [], certo = TEMAS_ID.slice(Math.max(0, k + 1 - LIMITE), k + 1).join();
  if (D.temas && [...D.temas.keys()].join() !== certo) falhas.push(`guardados: ${[...D.temas.keys()]} (certo: ${certo})`);
  for (const [q, t] of abertos) if (!viva(q) || cara(q) !== primeira[t]) falhas.push(`textura de ${t} estragada com o desenho aberto`);
  diz(`abrir ${tema}`, { texturas: primeira[tema], corDoCenario: String(d.corDoCenario) }, falhas);
}
// 2) 400 trocas sorteadas contra uma lista simples escrita à parte
if (D.prepararTexturas) {
  let s = 1481; const ri = (n) => ((s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff) >>> 8) % n;
  let modelo = [...D.temas.keys()]; const falhas = []; let achou = 0, refez = 0;
  const objeto = new Map([...D.temas].map(([t, q]) => [t, q.base]));
  for (let k = 0; k < 400; k++) {
    const tema = TEMAS_ID[ri(8) < 5 ? ri(3) : ri(8)], d = { arte: {} }, tinha = modelo.includes(tema), antes = objeto.get(tema);
    D.prepararTexturas(d, { chao: "granulado", cenario: "grade", tema });
    modelo = [...modelo.filter((t) => t !== tema), tema].slice(-LIMITE);
    if ([...D.temas.keys()].join() !== modelo.join()) falhas.push(`troca ${k}: ${[...D.temas.keys()]} (certo: ${modelo})`);
    if (tinha) { achou++; if (antes && d.texturaDoCenario !== antes) falhas.push(`troca ${k}: refez ${tema}, que estava guardado`); }
    else { refez++; if (antes && d.texturaDoCenario === antes) falhas.push(`troca ${k}: ${tema} não devia estar guardado`); }
    objeto.set(tema, D.temas.get(tema)?.base);
    if (!viva(d) || cara(d) !== primeira[tema]) falhas.push(`troca ${k}: textura de ${tema} diferente da primeira`);
  }
  if (!achou || !refez) falhas.push("o sorteio não passou pelos dois casos");
  diz("trocas", { soAchou: achou, soRefez: refez }, falhas.slice(0, 5));
} else diz("trocas", {});   // (sem o cache não há o que conferir, mas a linha mantém os dois lados alinhados)
// 3) sem ninguém usando, a textura que saiu da lista vai embora com a coleta de lixo
for (const [d] of abertos) liberarDesenho(d);
{
  abertos.length = 0; esquecerDesenhosProntos();   // (texturas novas: as de cima ainda têm quem as segure neste roteiro)
  const some = (() => { const d = criarDesenho(pista, { tema: "gelo" }), r = [new WeakRef(d.texturaDoCenario), new WeakRef(d.manchasDoChao)]; liberarDesenho(d); return r; })();
  for (const tema of ["praia", "neon"]) liberarDesenho(criarDesenho(pista, { tema }));
  for (let k = 0; k < 5; k++) { await umaVolta(); globalThis.gc(); }
  diz("coleta", {}, some.some((r) => r.deref()) ? ["a textura de um tema que saiu da lista continua presa"] : []);
}
// 4) o navegador devolveu o canvas vazio: tudo é esquecido e refeito igual
const antes = criarDesenho(pista, { tema: "gelo" }).texturaDoCenario; esquecerDesenhosProntos();
const falhas = D.temas && (D.temas.size || D.pisos.size || D.cenarios.size) ? [`sobrou: ${D.temas.size} temas, ${D.pisos.size} pisos, ${D.cenarios.size} cenários`] : [];
const d = criarDesenho(pista, { tema: "gelo" }); if (d.texturaDoCenario === antes) falhas.push("reaproveitou a textura de antes da restauração");
diz("restauração", { texturas: cara(d) }, falhas);
process.exit(0);
