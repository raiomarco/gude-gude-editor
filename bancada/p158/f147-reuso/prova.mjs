// F147, prova: sequências sorteadas no editor.js e no externo.js de verdade, cada passo contra uma montagem nova feita pela base (árvore R).
// uso: node bancada/f147/prova.mjs <árvore> <pista> <semente> <sequências> [--acoes 12] [--so-contar]
// Compara por Object.is, depois de cada ação:
//   1. a montagem guardada, inteira; 2. a análise do editor (com campo e choques); 3. os comandos do quadro (e, em 1 de 4, o quadro com a imagem
//   pronta), desenhados com a análise guardada e com a nova; 4. no Testar, teste.pista e o quadro 2D dele.
// Toda montagem guardada é congelada em profundidade: quem escrever nela, já guardada ou depois de voltar, lança erro e conta como diferença.
// Uma linha JSON. Sai com 1 se algo difere.
import { definicaoDaPista } from "../../pista.mjs";
import { conta, congelar, diferenca, sorteador } from "./comum.mjs";
import { carregar, comecarQuadro, digitarNome, fimDoQuadro, ids, modulo, relogio } from "./dom.mjs";
const op = process.argv.slice(2), soContar = op.includes("--so-contar"), iA = op.indexOf("--acoes"), ACOES = iA < 0 ? 12 : Number(op[iA + 1]);
const [arvore, id, semente, quantas] = op, t0 = Date.now();
if (!quantas) { console.error("uso: node prova.mjs <árvore> <pista> <semente> <sequências> [--acoes 12] [--so-contar]"); process.exit(2); }
const { E, T, B, temas } = await carregar(arvore), F = arvore === "R" ? B : await modulo("R", "blocos.js");
const { r, ate, um } = sorteador(semente, id), def = structuredClone(definicaoDaPista(F, id)), campo = F.TAMANHO_DO_CAMPO;
const R = { arvore, pista: id, semente: Number(semente), sequencias: 0, passos: 0, acoes: {}, montagens: {}, rapidas: 0, comparacoes: 0, quadros: 0, testes: 0, testesRecusados: 0, comErros: 0, comChoques: 0, semChave: 0, diferentes: 0, primeiras: [] };
let acao = "";
globalThis.sonda = { montou(arquivo, o) { if (o.lados === false) R.rapidas++; else R.montagens[acao] = (R.montagens[acao] || 0) + 1; } };
const falhou = (parte, onde) => { R.diferentes++; if (R.primeiras.length < 5) R.primeiras.push({ sequencia: R.sequencias, acao, parte, onde }); };
const comparar = (parte, certa, nova) => { R.comparacoes++; const d = diferenca(certa, nova); if (d) falhou(parte, d); };
// (o chão dos blocos só existe na F144, para a montagem seguinte: não é resultado)
const semChao = ({ chaoDosBlocos, ...a }) => a;
// (ao abrir, o editor põe `choques` antes de `foraDoCampo`, porque o campo só ganha centro depois: a ordem dessas chaves não é resultado; chave a mais ou a menos continua acusada)
const naOrdemDe = (certa, a) => Object.fromEntries([...Object.keys(certa).filter((k) => k in a), ...Object.keys(a).filter((k) => !(k in certa))].map((k) => [k, a[k]]));
// (a imagem pronta é guardada por análise: sem nada para desfazer, a do editor já teria a dela, feita pelo passo anterior da prova, e a esperada não.
//  As duas são desenhadas numa cópia rasa nova, para partirem iguais)
const quadros = (an, comImagem) => {
  E.analise = { ...an }; E.prepararSetas(); E.zerarQuadro(); comecarQuadro(); E.quadro(relogio.agora); const l = [fimDoQuadro()];
  if (comImagem) { comecarQuadro(); E.quadro(relogio.agora + 300); l.push(fimDoQuadro()); }
  E.analise = an; R.quadros += l.length; return l;
};
function conferir() {
  relogio.agora += 1000; R.passos++;
  const g = E.guardada, an = E.analise;
  if (!g) return;
  if (g.chave === null) R.semChave++;
  if (g.outra?.outra) falhou("mais de duas montagens guardadas", []);
  if (an.pista !== g.analise.pista) falhou("a análise do editor não é a da montagem guardada", []);
  congelar(g.analise);
  const nova = F.montarPista(structuredClone(E.rascunho), { quantas: 1000, campo });
  comparar("guardada", nova, semChao(g.analise));
  const esperada = { ...nova, avisos: [...nova.avisos] };
  E.conferirCampo(esperada); esperada.choques = E.choquesDosCanhoes(esperada.pista);
  for (const q of esperada.choques) esperada.avisos.push({ texto: "Choque no ar", bloco: q.a.bloco, blocos: [q.a.bloco, q.b.bloco], ir: q.centro, choque: true });
  comparar("análise do editor", esperada, naOrdemDe(esperada, semChao(an)));
  if (!an.ok) R.comErros++; if (an.choques.length) R.comChoques++;
  const imagem = R.passos % 4 === 0;
  comparar("quadro", quadros(esperada, imagem), quadros(an, imagem));
}
function conferirTeste() {
  const { teste } = T;
  if (!teste.pista) { R.testesRecusados++; return; }
  R.testes++;
  const pista = F.montarPista(structuredClone(teste.def), { quantas: 1000 }).pista, minha = teste.pista, desenhar = (p) => { teste.pista = p; comecarQuadro(); T.desenhar(relogio.agora); return fimDoQuadro(); };
  comparar("teste.pista", pista, minha);
  comparar("quadro do Testar", desenhar(pista), desenhar(minha)); R.quadros += 2;
}
const nomes = ["", "Pista A", "  Pista   B ", "Ação ç 3", "Pista sem nome", "Pista"], quem = () => um(E.rascunho.blocos);
const mover = (b, k) => { b.x += k * (ate(181) - 90); b.y += k * (ate(181) - 90); };
const FAZER = {
  girar() { E.marcados = new Set([quem().id]); E.girarSelecao(um([45, -45, 90, 7])); },
  mover() { mover(quem(), 1); E.reanalisar(); },
  arrastar() { const b = quem(); E.encontros = r() < 0.3 ? 20 : 0; for (let k = 0; k < 3; k++) { mover(b, 0.5); E.reanalisarRapido(); relogio.agora += 130; } if (r() < 0.15) E.desfazer(); E.reanalisar(); },
  voltarAoLugar() { const b = quem(), x = b.x; b.x += 40; E.reanalisarRapido(); b.x = x; E.reanalisar(); },
  parametro() { const b = quem(), c = um(B.BLOCOS[b.tipo].params || []); if (!c) return; E.marcados = new Set([b.id]); E.mudarParametro(b.id, c.id, c.opcoes ? um(c.opcoes)[0] : c.min + (c.max - c.min) * r(), false); },
  colar() { E.marcados = new Set([quem().id]); E.copiar(false); E.colar([ate(400) - 200, ate(400) - 200]); },
  apagar() { E.apagar([quem().id]); },
  menosZero() { quem().x = -0; E.reanalisar(); },
  desfazer() { E.desfazer(); }, refazer() { E.refazer(); },
  tema() { E.rascunho.tema = um(temas); E.reanalisar(); },
  renomear() { digitarNome(um(nomes)); E.reanalisar(); },
  testar() { E.testar(); if (!soContar) conferirTeste(); if (T.teste.pista) T.sairDoTeste(); },
};
// (o que se faz mais: desfazer e refazer depois de editar)
const PESOS = [["girar", 10], ["mover", 8], ["arrastar", 8], ["voltarAoLugar", 2], ["parametro", 5], ["colar", 3], ["apagar", 3], ["menosZero", 1], ["desfazer", 24], ["refazer", 12], ["tema", 10], ["renomear", 6], ["testar", 8]], TOTAL = PESOS.reduce((t, p) => t + p[1], 0);
const escolher = () => { let k = r() * TOTAL; for (const [n, p] of PESOS) if ((k -= p) < 0) return n; return "girar"; };
for (; R.sequencias < Number(quantas); R.sequencias++) {
  acao = "abrir"; R.acoes.abrir = (R.acoes.abrir || 0) + 1;
  // (metade abre como «Abra um Código»: com a montagem da leitura)
  const lida = r() < 0.5 ? { chave: B.chaveDaMontagem(def), analise: B.montarPista(def, { quantas: 1000, campo }) } : undefined;
  E.abrirDefinicao(def, lida);
  // (a da leitura pode ficar de segunda, quando abrir completa os parâmetros dos blocos e a chave muda)
  if (E.guardada?.outra && E.guardada.outra !== lida) falhou("a segunda montagem é da pista de antes", []);
  if (!soContar) conferir();
  for (let k = 0; k < ACOES; k++) {
    acao = E.rascunho.blocos.length ? escolher() : "desfazer"; R.acoes[acao] = (R.acoes[acao] || 0) + 1;
    try { FAZER[acao](); if (!soContar) conferir(); else R.passos++; } catch (e) { falhou("erro", [String(e.stack || e).split("\n").slice(0, 3).join(" | ")]); T.teste.pista = null; ids.editor.hidden = false; }
  }
}
console.log(JSON.stringify({ ...R, valores: conta.valores, segundos: +((Date.now() - t0) / 1000).toFixed(1) }));
process.exit(R.diferentes ? 1 : 0);
