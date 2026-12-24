// F147, física: o Testar roda igual com a pista que veio da montagem guardada (congelada) e com uma montada agora?
// uso: node bancada/f147/fisica.mjs <árvore> <pista> [bolinhas=200] [segundos=20]     Sai com 1 se algo difere.
import { definicaoDaPista } from "../../pista.mjs";
import { congelar } from "./comum.mjs";
import { carregar, modulo } from "./dom.mjs";
const [arvore, id, n = "200", seg = "20"] = process.argv.slice(2), { E, T, temas } = await carregar(arvore), F = await modulo("R", "blocos.js"), S = await modulo("R", "fisica.js");
const RAPIER = (await modulo("R", "rapier2d-compat-0.14.0.es.js")).default; await RAPIER.init();
let montagens = 0; globalThis.sonda = { montou(_, o) { if (o.lados !== false) montagens++; } };
E.abrirDefinicao(structuredClone(definicaoDaPista(F, id)));
E.marcados = new Set([E.rascunho.blocos[1].id]); E.girarSelecao(45); E.desfazer(); E.rascunho.tema = temas.find((t) => t !== E.rascunho.tema); E.reanalisar();
E.testar(); const minha = T.teste.pista; if (!minha) { console.error(`${id}: o Testar recusou a pista`); process.exit(2); }
congelar(minha);
const nova = F.montarPista(structuredClone(T.teste.def), { quantas: 1000 }).pista;
const correr = (p) => { const sim = S.criarSimulacao(RAPIER, p, { quantas: Number(n), semente: 123456789 }), l = []; S.largar(sim); for (let k = 1; k <= Number(seg) * 60; k++) { S.passo(sim); if (k % 60 === 0) l.push(String(S.assinatura(sim))); } S.liberar(sim); return l; };
const a = correr(nova), b = correr(minha), dif = a.findIndex((x, i) => x !== b[i]);
console.log(JSON.stringify({ arvore, pista: id, bolinhas: Number(n), montagens, resumos: a.length, distintos: new Set(a).size, tema: [minha.tema, nova.tema], diferentes: dif < 0 ? 0 : 1, primeira: dif }));
process.exit(dif < 0 && minha.tema === nova.tema ? 0 : 1);
