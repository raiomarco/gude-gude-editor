export async function abrir({def, modo, worker}) {
  const $ = id => document.getElementById(id);
  const teste = window.testeDoEditor;
  $("editor").hidden = true;
  const erro = window.f91.aoTestar(def, () => {});
  if (erro) throw Error(erro);
  document.querySelector('[data-modo="' + modo + '"]').click();
  await esperar(() => teste.sim && !$("teste-largar").disabled);
  if (Boolean(teste.motor) !== worker || teste.sim.bolinhas.length !== 30) throw Error("Motor ou quantidade incorreta");
}

async function esperar(pronto) {
  const limite = Date.now() + 90000;
  while (!pronto()) {
    if (window.testeDoEditor.erro || Date.now() > limite) throw Error(document.getElementById("teste-situacao").textContent || "Testar não respondeu");
    await new Promise(ok => setTimeout(ok, 8));
  }
}

function clicarBandeira(qual) {
  const teste = window.testeDoEditor, tela = document.getElementById("teste-tela");
  const [x,y] = teste.checkpoints[qual];
  Object.assign(teste.cam, {x, y, zoom: 0.48});
  const clientX = Math.round(innerWidth / 2), clientY = Math.round(innerHeight / 2);
  if (window.f91.bandeiraNoTeste(clientX, clientY) !== qual) throw Error("Bandeira sobreposta " + qual);
  for (const tipo of ["pointerdown", "pointerup"]) {
    tela.dispatchEvent(new PointerEvent(tipo, {clientX, clientY, pointerId: 1, pointerType: "mouse", bubbles: true}));
  }
  if (teste.comeco !== qual) throw Error("Clique na bandeira ignorado");
}

export async function pixels({def, modo, worker, fimDaPista}) {
  await abrir({def, modo, worker});
  const teste = window.testeDoEditor, tela = document.getElementById("teste-tela");
  const $ = id => document.getElementById(id);
  const saida = [];
  let raw;
  async function capturar(fase, dt) {
    window.f91Camera = null;
    await window.f42Passo(dt);
    if (!window.f91Camera || !teste.sim || teste.erro || teste.modo !== modo) throw Error("Quadro ausente em " + fase);
    const alvo = fase === "recomeçar/0", ler = window.r5Pixels;
    if (alvo) window.r5Pixels = canvas => (raw = ler(canvas));
    const rgba = await window.r5Hash(tela);
    if (alvo) window.r5Pixels = ler;
    const quadro = {fase, camera: window.f91Camera, checkpoint: teste.comeco, passos: teste.sim.passos,
      rgba, desenho: window.f91MetaQuadro};
    if (alvo && worker) {
      quadro.estado = JSON.stringify(teste.sim, (k, v) => k === "pista" ? undefined : v instanceof Map ? [...v] : v);
    }
    saida.push(quadro);
  }
  await capturar("abertura");
  const ultima = teste.checkpoints.length - 1;
  for (let i = ultima; i >= (fimDaPista ? ultima : 0); i--) {
    if (teste.sim.largou) {
      $("teste-recomecar").click();
      await esperar(() => teste.sim && !teste.sim.largou);
    }
    if (teste.comeco !== i) clicarBandeira(i);
    const [x,y] = teste.checkpoints[i];
    Object.assign(teste.cam, {x, y, zoom: 0.48});
    await esperar(() => teste.sim && !$("teste-largar").disabled);
    await capturar("bandeira/" + i);
    const anterior = teste.sim;
    $("teste-recomecar").click();
    await esperar(() => teste.sim && teste.sim !== anterior && !$("teste-largar").disabled);
    await capturar("recomeçar/" + i);
    $("teste-largar").click();
    await esperar(() => teste.sim.largou);
    for (let k = 0; k < 12; k++) {
      if (k >= 2 && k <= 7) tela.dispatchEvent(new WheelEvent("wheel", {clientX: innerWidth * 0.55, clientY: innerHeight * 0.6,
        deltaY: k < 5 ? -1 : 1, bubbles: true, cancelable: true}));
      if (k >= 8) { teste.cam.x += 4; teste.cam.y -= 2; }
      await capturar("largou/" + i + "/" + k);
    }
  }
  const gzip = new Blob([raw]).stream().pipeThrough(new CompressionStream("gzip"));
  saida[30].dadosComprimidos = new Uint8Array(await new Response(gzip).arrayBuffer()).toBase64();
  return saida;
}

export async function tempos({def, amostras}) {
  await abrir({def, modo: "simples", worker: false});
  const teste = window.testeDoEditor, botao = document.getElementById("teste-recomecar");
  const i = teste.checkpoints.length - 1;
  if (teste.comeco !== i) clicarBandeira(i);
  const [x,y] = teste.checkpoints[i];
  Object.assign(teste.cam, {x, y, zoom: 0.48});
  const medidas = [];
  for (let n = -2; n < amostras; n++) {
    const medida = await new Promise((resolve, reject) => {
      const anterior = teste.sim;
      let inicio, fimDoClique;
      const timeout = setTimeout(() => reject(Error("Primeiro quadro do Recomeçar ausente")), 25000);
      botao.addEventListener("click", () => { inicio = performance.now(); }, {capture: true, once: true});
      window.f91Quadro = sim => {
        if (sim === anterior || !sim.bolinhas.length) return;
        const fim = performance.now();
        clearTimeout(timeout);
        window.f91Quadro = null;
        resolve({quadro: fim - inicio, evento: fimDoClique - inicio});
      };
      requestAnimationFrame(() => {
        botao.click();
        fimDoClique = performance.now();
      });
    });
    if (!Number.isFinite(medida.quadro) || !Number.isFinite(medida.evento)) throw Error("Marca de tempo ausente");
    if (n >= 0) medidas.push(medida);
  }
  return medidas;
}
