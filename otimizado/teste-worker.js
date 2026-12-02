// TESTE no worker (02/12): o Rapier e o passo de verdade moram aqui. A página
// manda quanto tempo cabe no quadro e recebe só o que dá para desenhar.
import { assinatura, criarSimulacao, DURACAO_DO_QUIQUE, largar, passo } from "./fisica.js";

let sim, rapier, intervaloAssinatura = 0;
const assinaturasDemo = [];
function assinarDemo() {
  if (intervaloAssinatura && sim.passos % intervaloAssinatura === 0) assinaturasDemo.push([sim.passos, assinatura(sim)]);
}
const enviados = { chegaram: 0, sairam: 0, quedas: 0, mortes: 0, choques: 0 };

function retrato(dados, primeiro = false) {
  const tamanho = 7 * sim.bolinhas.length + 2 * sim.rotores.length + sim.caixas.length + sim.bumpers.length;
  const numeros = dados?.length === tamanho ? dados : new Float64Array(tamanho);
  const extras = [], eventos = {};
  let i = 0;
  for (const b of sim.bolinhas) {
    numeros[i++] = b.x; numeros[i++] = b.y; numeros[i++] = b.g;
    numeros[i++] = b.ax; numeros[i++] = b.ay; numeros[i++] = b.ag;
    numeros[i++] = b.viva ? 1 : b.chegou ? 2 : 0;
    const { voo, tubo, quique, saiuDoCano } = b;
    const pulinho = quique && sim.passos - quique.passo < DURACAO_DO_QUIQUE ? quique : null;
    const saiu = sim.passos - saiuDoCano < 15 ? saiuDoCano : undefined;
    if (b.viva && (voo || tubo || pulinho || saiu !== undefined)) {
      extras.push({
        id: b.id, quique: pulinho, saiuDoCano: saiu,
        voo: voo && { ...voo, canhao: sim.canhoes.indexOf(voo.canhao) },
        tubo: tubo && { ...tubo, funil: sim.funis.indexOf(tubo.funil) },
      });
    }
  }
  for (const r of sim.rotores) { numeros[i++] = r.angulo; numeros[i++] = r.anterior; }
  for (const c of sim.caixas) numeros[i++] = c.quebrou ?? NaN;
  for (const u of sim.bumpers) numeros[i++] = u.batida;

  for (const lista of Object.keys(enviados)) {
    const itens = sim[lista];
    if (itens && itens.length > enviados[lista]) {
      eventos[lista] = itens.slice(enviados[lista]);
      enviados[lista] = itens.length;
    }
  }
  // (as chegadas do desenho usam as MESMAS bolinhas do retrato, na ordem
  // da linha de chegada; nunca mandar o corpo do Rapier junto)
  if (eventos.chegaram) eventos.chegaram = eventos.chegaram.map(({ id, chegada, tempo }) => ({ id, chegada, tempo }));
  if (eventos.sairam) eventos.sairam = eventos.sairam.map(({ id }) => id);

  const pedacos = [];
  for (const { corpo, forma, x, y, ax, ay, g, inicio, cai, caiu, sumiu } of sim.pedacos) {
    if (sim.passos - (caiu ?? sumiu ?? sim.passos) < 40) {
      pedacos.push({ corpo: corpo ? true : null, forma, x, y, ax, ay, g, inicio, cai, caiu, sumiu });
    }
  }
  const { passos, tempo, tempoDaLargada, largou } = sim;
  postMessage({
    acao: primeiro ? "pronto" : "retrato", passos, tempo, tempoDaLargada, largou, porteira: !!sim.porteira,
    numeros, extras, eventos, pedacos, ...(intervaloAssinatura && { assinaturasDemo: assinaturasDemo.splice(0) }), ...(primeiro && { gradeDosPisos: sim.gradeDosPisos }),
  }, [numeros.buffer]);
}

self.onmessage = async ({ data: m }) => {
  try {
    if (m.acao === "criar") {
      rapier = (await import("./rapier2d-compat-0.14.0.es.js")).default;
      await rapier.init();
      sim = criarSimulacao(rapier, m.pista, m.opcoes);
      intervaloAssinatura = m.intervaloAssinatura;
      assinarDemo();
      retrato(null, true);
    } else if (m.acao === "avancar") {
      // (a largada entra na fila entre os passos de antes e os de depois)
      for (let i = 0; i < m.passos; i++) {
        if (i === m.largarDepois) largar(sim);
        passo(sim);
        assinarDemo();
      }
      if (m.largarDepois === m.passos) largar(sim);
      retrato(m.numeros);
    } else if (m.acao === "assinatura") {
      postMessage({ acao: "assinatura", passos: sim.passos, assinatura: assinatura(sim) });
    }
  } catch (erro) {
    postMessage({ acao: "falhou", mensagem: String(erro) });
  }
};
