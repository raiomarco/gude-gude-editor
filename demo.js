// A ponte da demo usa o Testar do editor dos dois lados.
export function prepararDemo(parametros, teste, assinatura, pistas) {
  const pista = parametros.get("demo");
  const quantas = Number(parametros.get("bolinhas"));
  const semente = Number(parametros.get("semente"));
  const modo = parametros.get("modo");
  const rodada = parametros.get("rodada");
  const duracao = Number(parametros.get("medir"));
  const intervaloAssinatura = 60;
  const enviar = (tipo, dados = {}) => parent.postMessage({ demoGude: true, rodada, tipo, ...dados }, location.origin);
  const porId = nome => document.getElementById(nome);
  let assinaturas = [], pintado = false, partiu = false, noWorker = false, inicioLocal, falhou = false;
  const tempos = [], marcas = [];
  let soma = 0;

  function informarErro(texto) {
    if (falhou) return;
    falhou = true;
    teste.pausado = true;
    enviar("erro", { texto });
  }

  function abrir(aoTestar) {
    if (!/^cima[1-4]$/.test(pista) || !pistas[pista] || !Number.isInteger(quantas) || quantas < 10 || quantas > 1000 ||
        !Number.isInteger(semente) || semente < 1 || semente > 0xffffffff || !["simples", "3d"].includes(modo) ||
        !Number.isFinite(duracao) || duracao < 0 || duracao > 30000) {
      informarErro("Os parâmetros da corrida são inválidos.");
      return;
    }
    const estilo = document.createElement("style");
    estilo.textContent = `
      #teste-barra .teste-direita, #teste-barra .espaco, #teste-externo .gaveta-do-teste,
      #teste-aviso-3d, #teste-centralizar, #teste-fim, #teste-ritmo { display: none; }
      #teste-barra { display: flex; flex-direction: row; justify-content: space-between; }
    `;
    document.head.append(estilo);
    window.addEventListener("keydown", (e) => {
      if (duracao || [" ", "Escape", "Tab", "c", "C", "1", "2", "3", "4"].includes(e.key)) e.stopImmediatePropagation();
    }, true);
    window.addEventListener("unhandledrejection", e => {
      informarErro(`Falha na simulação. ${e.reason?.message || e.reason}`);
    });
    window.addEventListener("error", e => {
      if (e.error) informarErro(`Falha na simulação. ${e.message}`);
    });
    porId("teste-quantas").value = quantas;
    document.querySelector(`[data-modo="${modo}"]`).click();
    teste.pausado = true;
    const erro = aoTestar(pistas[pista], (falha) => {
      if (falha) informarErro(falha);
    });
    if (erro) informarErro(erro);
  }

  function pronta(sim, motor) {
    teste.pausado = true;
    assinaturas = [];
    tempos.length = marcas.length = soma = 0;
    pintado = partiu = false;
    noWorker = !!motor;
    if (!noWorker) passou(sim);
  }

  function passou(sim) {
    if (sim.passos % intervaloAssinatura === 0) assinaturas.push([sim.passos, assinatura(sim)]);
  }

  window.largarDemoGude = (inicio) => {
    if (falhou || !pintado || partiu || !teste.sim || teste.velocidade !== 1) return false;
    porId("teste-largar").click();
    inicioLocal = inicio - performance.timeOrigin;
    teste.acumulado = 0;
    teste.ultimo = inicioLocal;
    teste.pausado = false;
    partiu = true;
    return true;
  };

  function quadro(sim, trabalho) {
    if (falhou) return;
    if (teste.modo !== modo) {
      informarErro(porId("teste-aviso-3d").querySelector("span").textContent);
      return;
    }
    if (sim.assinaturasDemo?.length) assinaturas.push(...sim.assinaturasDemo.splice(0));
    if (!pintado) {
      pintado = true;
      enviar("pronto", { noWorker, assinaturas: assinaturas.splice(0), tela: [innerWidth, innerHeight, devicePixelRatio] });
    }
    if (!partiu) return;
    if (!duracao) {
      if (assinaturas.length) enviar("assinaturas", { assinaturas: assinaturas.splice(0) });
      return;
    }
    const ms = performance.now() - inicioLocal;
    if (ms > duracao) {
      partiu = false;
      teste.pausado = true;
      enviar("fim", { marcas });
      return;
    }
    tempos.push(trabalho);
    soma += trabalho;
    for (const [passo, hash] of assinaturas.splice(0)) {
      const ordenados = tempos.slice().sort((a, b) => a - b);
      marcas.push({ passo, hash, ms, fps: tempos.length * 1000 / ms, media: soma / tempos.length,
        p95: ordenados[Math.ceil(tempos.length * .95) - 1], tempoReal: passo * 100000 / (60 * ms) });
    }
  }
  return { abrir, pronta, passou, quadro, erro: informarErro, semente, intervaloAssinatura };
}
