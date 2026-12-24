// P158, prova 5: memória presa depois da coleta. Testar, voltar, mover uma peça, Testar de novo, no editor e no Testar de verdade (DOM de mentira; a simulação é criada aqui, com 1.000 bolinhas).
// uso: node --expose-gc bancada/p158/memoria/memoria.mjs <V|R|S> <pista> <rodada>     MiB de heap + ArrayBuffers acima da base (o editor com a pista pequena botao-e-porta).
import { definicaoDaPista } from "../../pista.mjs"; import { carregar, modulo, relogio } from "./dom.mjs";
const [lado, id, rodada] = process.argv.slice(2), { E, T, B } = await carregar(lado), F = await modulo(lado, "fisica.js"), RAPIER = (await modulo(lado, "rapier2d-compat-0.14.0.es.js")).default; await RAPIER.init();
const fotos = {}, vigias = []; let base = 0;
const foto = async (nome) => { for (let i = 0; i < 6; i++) { globalThis.gc(); await new Promise((ok) => setImmediate(ok)); } const m = process.memoryUsage(); fotos[nome] = +((m.heapUsed + m.arrayBuffers) / 1048576 - base).toFixed(2); fotos[nome + " (pistas vivas)"] = vigias.filter((w) => w.deref()).length; await new Promise((ok) => setImmediate(ok)); };
const quadro = () => { relogio.agora += 1000; E.quadro(relogio.agora); };
const testar = () => { E.testar(); if (!T.teste.pista) throw new Error("o Testar não abriu: " + E.analise.erros.map((e) => e.texto).join(" | ")); if (!vigias.some((w) => w.deref() === T.teste.pista)) vigias.push(new WeakRef(T.teste.pista)); T.teste.sim = F.criarSimulacao(RAPIER, T.teste.pista, { quantas: 1000, semente: 123456789, lugares: null }); relogio.agora += 17; T.desenhar(T.teste.sim, relogio.agora); };
const voltar = () => { T.sairDoTeste(); if (T.teste.sim || T.teste.pista) throw new Error("o Testar não soltou"); quadro(); };
const mover = (k, dx = 40) => { const b = E.rascunho.blocos.filter((q) => !/^(comeco|final|arco|portal|botao|porta)/.test(q.tipo))[k]; b.x += dx; E.reanalisar(); quadro(); };
const abrir = (p) => { E.abrirDefinicao(structuredClone(definicaoDaPista(B, p))); quadro(); };
abrir(id); testar(); voltar(); mover(0); testar(); voltar();   // (aquece o código e os caches de módulo)
abrir("botao-e-porta"); testar(); voltar(); vigias.length = 0;
{ await foto("base"); base = fotos.base; fotos.base = 0; }
abrir(id); await foto("editor aberto");
testar(); await foto("1º Testar"); voltar(); await foto("1ª volta");
mover(0); await foto("moveu"); testar(); await foto("2º Testar"); voltar(); await foto("2ª volta");
mover(0, -15); testar(); await foto("3º Testar"); voltar(); await foto("3ª volta");
console.log(JSON.stringify({ lado, pista: id, rodada: +rodada, baseMiB: +base.toFixed(1), fotos })); process.exit(0);
