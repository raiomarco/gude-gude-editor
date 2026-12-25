// P158, extra: a pista que o editor da árvore entrega ao Testar, na física da PRÓPRIA árvore (montagem guardada + preparo guardado + grade adiada), contra a v2.97 montada do zero.
// uso: node bancada/p158/f147-v297/corrida.mjs <C2|J> <pista> [segundos=15]     (R = v2.97; C2 = árvore R; J = árvore T). Por meio segundo: posição e velocidade exatas de cada bolinha, e a assinatura. Sai com 1 se difere.
import { createHash } from "node:crypto"; import { definicaoDaPista } from "../../pista.mjs"; import { carregar, modulo } from "./dom.mjs";
const [arvore, id, seg = "15"] = process.argv.slice(2), { E, T, temas } = await carregar(arvore), F = await modulo("R", "blocos.js"), SV = await modulo("R", "fisica.js"), SA = await modulo(arvore, "fisica.js");
const RV = (await modulo("R", "rapier2d-compat-0.14.0.es.js")).default, RA = (await modulo(arvore, "rapier2d-compat-0.14.0.es.js")).default; await RV.init(); await RA.init();
const estado = (sim) => { const v = [sim.passos]; for (const q of sim.bolinhas) { v.push(q.id, +!!q.viva, +!!q.chegou, +!!q.caiu, q.x, q.y, q.g ?? 0); if (q.viva && q.corpo) { const t = q.corpo.translation(), u = q.corpo.linvel(); v.push(t.x, t.y, u.x, u.y, q.corpo.angvel()); } } return createHash("sha256").update(new Uint8Array(new Float64Array(v).buffer)).digest("base64").slice(0, 12); };
const correr = (S, RAPIER, p, o) => { const sim = S.criarSimulacao(RAPIER, p, o), l = []; S.largar(sim); for (let k = 1; k <= Number(seg) * 60; k++) { if (o.fatia && k === o.fatia) sim.completarCelulas?.(); S.passo(sim); if (o.cai && k === 120) S.derrubarBlocos(sim, new Set(o.cai)); if (k % 30 === 0) l.push(estado(sim) + S.assinatura(sim)); } S.liberar(sim); return l; };
const R = { arvore, pista: id, corridas: 0, assinaturas: 0, distintas: 0, diferentes: 0, primeiras: [] }, vistas = new Set();
function testar(quando) {
  E.testar(); const minha = T.teste.pista; if (!minha) { console.error(`${id}: o Testar recusou (${quando})`); process.exit(2); }
  const nova = F.montarPista(structuredClone(T.teste.def), { quantas: 1000 }).pista, meio = nova.blocos[nova.blocos.length >> 1], ponto = [(meio.entrada?.p[0] ?? 0), (meio.entrada?.p[1] ?? 0)], doMeio = meio.id, segundo = nova.blocos[1].id;
  const casos = [["início", {}], ["checkpoint, grade adiada", { ck: 1, adiarCelulas: true }], ["checkpoint, grade pronta no passo 40", { ck: 1, adiarCelulas: true, fatia: 40 }], ["checkpoint com queda, grade adiada", { ck: 1, adiarCelulas: true, cai: [doMeio] }], ["início de novo", {}], ["início com queda", { cai: [segundo] }]];
  for (const [nome, { ck, ...o }] of casos) {
    const lug = (S, p) => ck ? S.lugaresNoCheckpoint(p, ponto, 30) : null, op = (S, p) => ({ quantas: ck ? 30 : 200, semente: 123456789, lugares: lug(S, p) }), { adiarCelulas, fatia, ...oV } = o;
    const a = correr(SV, RV, nova, { ...op(SV, nova), ...oV }), b = correr(SA, RA, minha, { ...op(SA, minha), ...o }), d = a.findIndex((x, i) => x !== b[i]);
    R.corridas++; R.assinaturas += a.length; for (const x of a) vistas.add(x); if (d >= 0) { R.diferentes++; R.primeiras.push(`${quando}, ${nome}: assinatura ${d + 1}`); }
  }
  T.sairDoTeste();
}
E.abrirDefinicao(structuredClone(definicaoDaPista(F, id))); testar("aberta");
const b = E.rascunho.blocos[1]; E.marcados = new Set([b.id]); E.girarSelecao(45); E.desfazer(); E.rascunho.tema = temas.find((t) => t !== E.rascunho.tema); E.reanalisar(); testar("girou, desfez e trocou o tema");
E.rascunho.blocos[1].x += 6; E.rascunho.blocos[E.rascunho.blocos.length >> 1].y += 6; E.reanalisar(); testar("duas peças andaram 6 px"); E.desfazer(); testar("desfeito");
R.distintas = vistas.size; console.log(JSON.stringify(R)); process.exit(R.diferentes ? 1 : 0);
