// F149: a contagem que mostra o efeito, sem sorteio. uso: node bancada/f149/dirigido.mjs <árvore> [pista=cima1]
// 1 toque + 60 repetições, com um quadro a cada 4. A v2.97 monta 61 vezes; a candidata, 1 + 15 = 16. O desfazer ganha 61 passos nas duas.
// E o toque simples (sem repetição) monta na hora nas duas.
import { definicaoDaPista } from "../../pista.mjs";
let n = 0; globalThis.montou = () => { n++; };
const { carregar, despachar, relogio } = await import("./dom.mjs");
const [arvore = "C", pista = "cima1"] = process.argv.slice(2), { E, B } = await carregar(arvore);
E.abrirDefinicao(structuredClone(definicaoDaPista(B, pista)));
const b = E.rascunho.blocos[E.rascunho.blocos.length >> 1], x0 = b.x; E.marcados = new Set([b.id]); E.mostrarPainel();
const tecla = (repeat) => despachar("keydown", { key: "ArrowRight", repeat, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false });
n = 0; tecla(false); const toque = n;
for (let k = 1; k <= 60; k++) { tecla(true); if (k % 4 === 0) { relogio.agora += 17; E.quadro(relogio.agora); } }
despachar("keyup", { key: "ArrowRight" });
const r = { arvore, pista, toque, montagens: n, passos: E.historico.length, andou: E.rascunho.blocos.find((q) => q.id === b.id).x - x0 }, certo = { toque: 1, montagens: arvore === "V" ? 61 : 16, passos: 61, andou: 610 };
const ok = Object.entries(certo).every(([k, v]) => r[k] === v);
console.log(JSON.stringify({ ...r, certo, ok })); process.exit(ok ? 0 : 1);
