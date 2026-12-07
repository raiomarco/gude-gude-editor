import assert from "node:assert/strict";

function antes(texto, ponto, linha) {
  assert(texto.includes(ponto), `Gancho ausente: ${ponto}`);
  return texto.replace(ponto, linha + "\n  " + ponto);
}

function perfil(texto) {
  const inicio = texto.indexOf("function desenharSimples(");
  const fim = texto.indexOf("\n}", inicio);
  let simples = texto.slice(inicio, fim);
  for (const [ponto, nome] of [
    ["const p = teste.pista", "camaraInicio"],
    ["ctx.setTransform(1, 0, 0, 1, 0, 0);", "fundoInicio"],
    ["ctx.setTransform(z,", "camaraFim"],
    ["const caminhos = caminhosDaPista(p)", "camadas"],
    ["if (!base) {", "chao"],
    ["if (p.turbos.length) { ctx.save();", "turbos"],
    ["if (base) {\n    if (base.regioes.length)", "paredes"],
    ["const inteiras =", "soltos"],
    ["desenharPortaisSimples(ctx, p, cam.zoom", "portais"],
    ["const agoraNaFisica", "pedacos"],
    ["for (const ro of sim.rotores", "rotores"],
    ["for (const f of p.funis", "funis"],
    ["for (const c of p.canhoes", "canhoes"],
    ["if (p.arco)", "final"],
    ["const voando = [], pulando = []", "bolinhasCaminho"],
    ["for (const [cor, g] of porCor)", "bolinhasPreencher"],
    ["for (const [b, x, y, hq] of pulando)", "bolinhasArInicio"],
  ]) simples = antes(simples, ponto, `console.timeStamp("f69-${nome}");`);
  simples = simples.replaceAll('ctx.fillStyle = "rgba(0, 0, 0, 0.25)"; ctx.beginPath(); ctx.arc(x, y, RAIO, 0, Math.PI * 2); ctx.fill();',
    'console.timeStamp("f69-sombraInicio"); $& console.timeStamp("f69-sombraFim");');
  return texto.slice(0, inicio) + simples + '\n  console.timeStamp("f69-simplesFim");' + texto.slice(fim);
}

export function instrumentar(arquivo, texto, modo, sonda) {
  if (arquivo === "externo.js") {
    if (modo === "fita") {
      const inicio = texto.indexOf("function desenharSimples(");
      const fim = texto.indexOf("\n}", inicio);
      let simples = texto.slice(inicio, fim);
      if (simples.includes("cam = teste.cam) {")) {
        simples = simples.replace("cam = teste.cam) {", "cam = teste.cam, ambiente = null) {");
      } else {
        simples = simples.replace("dpr, agora) {", "dpr, agora, cam, ambiente) {")
          .replace("cam = teste.cam, z =", "z =");
      }
      simples = simples.replace("const p = teste.pista,", "const p = ambiente?.pista ?? teste.pista,");
      simples = simples.replace(/\b(ctx|tela|camadasDoTeste)\b/g, "$1F69")
        .replace("  const p =", "  const ctxF69 = ambiente?.ctx ?? ctx, telaF69 = ctxF69.canvas, camadasDoTesteF69 = ambiente?.camada ?? camadasDoTeste;\n  const p =");
      if (sonda) {
        const substituicoes = {
          chao: [["desenharChaoDaPista(ctxF69, caminhos, paleta);", "void 0;"]],
          paredes: [["desenharParedesDaPista(ctxF69, caminhos, paleta, 1.5 / cam.zoom);", "void 0;"]],
          turbos: [["const segundos = agora / 1000;", "$&\n  if (false) {"], ["// O caminho do piso recorta", "}\n  $&"]],
          bolinhas: [["const voando = [], pulando = []", "return;\n  $&"]],
        };
        for (const [a, b] of substituicoes[sonda]) {
          assert(simples.includes(a), a);
          simples = simples.replace(a, b);
        }
      }
      return texto.slice(0, inicio) + simples + texto.slice(fim) + `
window.f51CriarSimples = ctx => {
  const camada = fazerCamadas();
  return (sim, pista, cam, dpr, agora) => desenharSimples(sim, .375, dpr, agora, cam, { ctx, pista, camada });
};`;
    }
    texto += "\nwindow.f69 = { aoTestar, verPistaToda };\n";
    const seguirCamera = "if (window.f69.acompanhar) ";
    if (texto.includes("function pintarQuadroDoTeste")) {
      texto = texto.replace("function pintarQuadroDoTeste(sim, agora, cam, modo) {",
        '$&\n  ' + seguirCamera + 'cam = window.f69.camaraFinal = window.f69.camera(sim, cam, agora);');
    } else {
      texto = texto.replace("    medirLentidao(performance.now() - inicio);",
        '$&\n    ' + seguirCamera + 'teste.cam = window.f69.camaraFinal = window.f69.camera(sim, teste.cam, agora);');
    }
    texto = texto.replace(/const lugares = (noCheckpoint\(\).*?);/g, "const lugares = window.f69.lugares?.(teste.pista) ?? ($1);");
    const placar = '$("teste-chegaram").textContent = sim.chegaram.length;';
    const fim = /^( +)\$\("teste-tempo"\)\.textContent = .+;$/m;
    assert.match(texto, fim);
    texto = texto.replace(fim, '$&\n$1window.f69.quadro?.(agora, sim, fracao);');
    if (modo === "perfil") {
      texto = perfil(texto);
      texto = antes(texto, "const { sim, motor, modo } = teste;", 'console.timeStamp("f69-copiaCamara");');
      texto = texto.replace("const cam = { ...teste.cam }, { width, height } = tela;",
        '$&\n  console.timeStamp("f69-workerInicio");');
      texto = antes(texto, "pintarQuadroDoTeste(sim, agora, cam, modo);", 'console.timeStamp("f69-workerFim");');
      texto = antes(texto, placar, 'console.timeStamp("f69-placar");');
      texto = antes(texto, "desenharBandeirasDoTeste(sim, dpr, cam);", 'console.timeStamp("f69-bandeiras");');
      texto = texto.replace('  if (window.f69.acompanhar) cam =',
        '  console.timeStamp("f69-calcularCamera");\n  if (window.f69.acompanhar) cam =');
      texto = texto.replace(fim, '$&\n$1console.timeStamp("f69-fim");');
    }
  } else if (modo === "perfil" && arquivo === "teste-no-worker.js") {
    texto = texto.replace("function aplicarRetrato(sim, m) {", '$&\n  console.timeStamp("f69-retratoInicio");');
    texto = texto.replace('\n}\n\nlet sessao;', '\n  console.timeStamp("f69-retratoFim");\n}\n\nlet sessao;');
  } else if ((modo === "prova" || modo === "fita") && arquivo === "teste-worker.js") {
    texto = antes(texto, "numeros, extras, eventos, pedacos,", "provaF69: assinatura(sim),");
  } else if ((modo === "prova" || modo === "fita") && arquivo === "teste-no-worker.js") {
    texto = texto.replace("function aplicarRetrato(sim, m) {", "$&\n  sim.provaF69 = m.provaF69;");
  }
  return texto;
}

export function usarWorkerNaFita(texto) {
  texto = 'import { prepararCamera } from "/apoio/camera.mjs";\n' + texto;
  texto = antes(texto, "const { pista: p, sim, F, agenda } = await prepararQueda(importar, ler, pista, n, roteiro);",
    "const preparo = {};");
  texto = texto.replace("const { pista: p, sim, F, agenda } = await prepararQueda(importar, ler, pista, n, roteiro);", `
  const { pista: p, sim: temporaria, F, agenda } = await prepararQueda(importar, ler, pista, n, roteiro, preparo);
  F.liberar(temporaria);
  const { abrirMotorDoTeste } = await importar("teste-no-worker.js");
  let falha;
  const motor = abrirMotorDoTeste(p, { quantas: n, lugares: preparo.lugares, semente: 123456789 },
    mensagem => { falha = mensagem; });
  await motor.pronto;
  const sim = motor.sim;
  const avancar = async () => {
    const espera = motor.avancar();
    if ((espera && !await espera) || falha) throw Error(falha || "Worker interrompido");
    motor.adiantar();
  };
  let cortePendente;
  const encenarQueda = { derrubarBlocos: (_, ids) => { cortePendente = motor.derrubarBlocos(ids); } };
`);
  return texto.replace("F.largar(sim);", 'if (!await motor.largar()) throw Error("O Worker não largou");\n  const seguir = prepararCamera(p);')
    .replace("fita.push({ cam, queda, estado, grade, aquecendo: i < 0, agora: 1800 + passoRelogio * (1000 / 60) });", `
      const agora = 1800 + passoRelogio * (1000 / 60);
      fita.push({ cam: seguir(sim, cam, agora), queda, estado, grade, aquecendo: i < 0, agora });
    `)
    .replaceAll("F.passo(sim);", "await avancar();")
    .replace("if (ativa && agenda.avancar(sim, F, i * passosPorQuadro + j + 1, true)) corte = true;", `
        if (ativa && agenda.avancar(sim, encenarQueda, i * passosPorQuadro + j + 1, true)) {
          if (!await cortePendente) throw Error("O Worker perdeu o corte");
          corte = true;
        }`)
    .replace("pedacos: pedacos.map(({ corpo, colisor, ...b }) => b),", "pedacos,")
    .replace("assinatura: F.assinatura(sim)", "assinatura: sim.provaF69")
    .replace("F.liberar(sim);", "motor.fechar();")
    .replace("iframe.src = '/' + id + '/index.html';", "iframe.src = '/' + id + '/index.html?worker=1';")
    .replace("  return { cobertura, assinatura };", `
  window.f71PrimeiroDiff = (id, indice) => {
    const contextos = [criarTela(true), criarTela(true)];
    const tomadas = [base, id].map((lado, i) => criarTomada(lado, contextos[i]));
    const leitura = new OffscreenCanvas(largura, altura).getContext("2d", { willReadFrequently: true });
    try {
      let agora = 0;
      Object.defineProperty(performance, "now", { configurable: true, value: () => agora });
      for (let i = 0; i <= indice; i++) {
        agora = fita[i].agora;
        for (const tomada of tomadas) tomada.desenhar(i, fita[i]);
      }
      const [a, b] = contextos.map(cx => {
        leitura.globalCompositeOperation = "copy";
        leitura.drawImage(cx.canvas, 0, 0);
        return leitura.getImageData(0, 0, largura, altura).data;
      });
      let quantidade = 0, maior = 0, exemplos = [];
      for (let i = 0; i < a.length; i += 4) {
        let dif = 0;
        for (let k = 0; k < 4; k++) dif = Math.max(dif, Math.abs(a[i + k] - b[i + k]));
        if (!dif) continue;
        quantidade++;
        maior = Math.max(maior, dif);
        if (exemplos.length < 8) exemplos.push([i / 4 % largura, Math.floor(i / 4 / largura),
          [...a.subarray(i, i + 4)], [...b.subarray(i, i + 4)]]);
      }
      return { quantidade, maior, exemplos, cam: fita[indice].cam };
    } finally {
      delete performance.now;
      for (const tomada of tomadas) tomada.liberar();
      for (const cx of contextos) { cx.canvas.width = 0; cx.canvas.remove(); }
    }
  };
  return { cobertura, assinatura,
    camera: { posicoes: new Set(fita.map(q => q.cam.x + ":" + q.cam.y)).size,
      zooms: new Set(fita.map(q => q.cam.zoom)).size } };
`);
}
