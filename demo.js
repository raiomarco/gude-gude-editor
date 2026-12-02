// (02/12) A ponte da demo usa o Testar do editor dos dois lados.
export function prepararDemo(parametros, teste, assinatura, pistas) {
  const pista = parametros.get("demo");
  const quantas = Number(parametros.get("bolinhas"));
  const semente = Number(parametros.get("semente"));
  const modo = parametros.get("modo");
  const rodada = parametros.get("rodada");
  const intervaloAssinatura = 60;
  const enviar = (tipo, dados = {}) => parent.postMessage({ demoGude: true, rodada, tipo, ...dados }, location.origin);
  const porId = nome => document.getElementById(nome);
  let amostras = [], assinaturas = [], ultimoEnvio = 0, pintado = false, partiu = false, noWorker = false;

  function abrir(aoTestar) {
    if (!/^cima[1-4]$/.test(pista) || !pistas[pista] || !Number.isInteger(quantas) || quantas < 10 || quantas > 1000 ||
        !Number.isInteger(semente) || semente < 1 || semente > 0xffffffff || !["simples", "3d"].includes(modo)) {
      enviar("erro", { texto: "Os parâmetros da corrida são inválidos." });
      return;
    }
    const estilo = document.createElement("style");
    estilo.textContent = `
      #teste-barra .teste-direita, #teste-barra .espaco, #teste-externo .gaveta-do-teste,
      #teste-aviso-3d, #teste-centralizar { display: none; }
      #teste-barra { display: flex; flex-direction: row; justify-content: space-between; }
    `;
    document.head.append(estilo);
    // (os controles compartilhados ficam na página de comparação)
    window.addEventListener("keydown", (e) => {
      if ([" ", "Escape", "Tab", "c", "C"].includes(e.key)) e.stopImmediatePropagation();
    }, true);
    porId("teste-quantas").value = quantas;
    document.querySelector(`[data-modo="${modo}"]`).click();
    teste.pausado = true;
    const erro = aoTestar(pistas[pista], () => {});
    if (erro) enviar("erro", { texto: erro });
  }

  function pronta(sim, motor) {
    teste.pausado = true;
    amostras = [];
    assinaturas = [];
    pintado = partiu = false;
    noWorker = !!motor;
    if (!noWorker) passou(sim);
  }

  function passou(sim) {
    if (sim.passos % intervaloAssinatura === 0) assinaturas.push([sim.passos, assinatura(sim)]);
  }

  // O pai chama os dois quadros na mesma tarefa do navegador, com o mesmo relógio.
  window.largarDemoGude = (inicio) => {
    if (!pintado || partiu || !teste.sim) return false;
    porId("teste-largar").click();
    teste.acumulado = 0;
    teste.ultimo = inicio - performance.timeOrigin;
    teste.pausado = false;
    partiu = true;
    return true;
  };

  function quadro(sim, agora, trabalho) {
    if (sim.assinaturasDemo?.length) assinaturas.push(...sim.assinaturasDemo.splice(0));
    if (!pintado) {
      pintado = true;
      enviar("pronto", { noWorker, assinaturas: assinaturas.splice(0) });
    }
    if (!partiu) return;
    amostras.push({ agora, trabalho, passos: sim.passos });
    while (amostras.length > 2 && agora - amostras[0].agora > 2000) amostras.shift();
    if (amostras.length < 2 || agora - ultimoEnvio < 250) return;
    ultimoEnvio = agora;
    const janela = agora - amostras[0].agora;
    if (janela <= 0) return;
    const tempos = amostras.slice(1).map(a => a.trabalho).sort((a, b) => a - b);
    enviar("medidas", {
      fps: tempos.length * 1000 / janela,
      media: tempos.reduce((a, b) => a + b, 0) / tempos.length,
      p95: tempos[Math.ceil(tempos.length * .95) - 1],
      tempoReal: (sim.passos - amostras[0].passos) * 100000 / (60 * janela),
      passos: sim.passos,
      assinaturas: assinaturas.splice(0),
    });
  }
  return { abrir, pronta, passou, quadro, semente, intervaloAssinatura };
}
