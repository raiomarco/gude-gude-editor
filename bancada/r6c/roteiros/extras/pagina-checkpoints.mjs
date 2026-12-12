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

function clicarBandeira(qual, antesDeSoltar) {
  const teste = window.testeDoEditor, tela = document.getElementById("teste-tela");
  const [x,y] = teste.checkpoints[qual];
  Object.assign(teste.cam, {x, y, zoom: window.f91Zoom ?? 0.48});
  const clientX = Math.round(innerWidth / 2), clientY = Math.round(innerHeight / 2);
  if (window.f91.bandeiraNoTeste(clientX, clientY) !== qual) throw Error("Bandeira sobreposta " + qual);
  for (const tipo of ["pointerdown", "pointerup"]) {
    if (tipo === "pointerup") antesDeSoltar?.();
    tela.dispatchEvent(new PointerEvent(tipo, {clientX, clientY, pointerId: 1, pointerType: "mouse", bubbles: true}));
  }
  if (teste.comeco !== qual) throw Error("Clique na bandeira ignorado");
}

export async function pixels({def, modo, worker, fimDaPista}) {
  await abrir({def, modo, worker});
  const teste = window.testeDoEditor, tela = document.getElementById("teste-tela");
  const $ = id => document.getElementById(id);
  const saida = [];
  async function capturar(fase, dt) {
    window.f91Camera = null;
    await window.f42Passo(dt);
    if (!window.f91Camera || !teste.sim || teste.erro || teste.modo !== modo) throw Error("Quadro ausente em " + fase);
    saida.push({fase, camera: window.f91Camera, checkpoint: teste.comeco, passos: teste.sim.passos,
      poses: teste.sim.bolinhas.map(b => [b.id, b.x, b.y, b.g, b.ax, b.ay, b.ag, b.viva, b.chegou]),
      rgba: await window.r5Hash(tela)});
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
  return saida;
}

export async function aquecerCamera() {
  const teste = window.testeDoEditor, {x1, y1, x2, y2} = teste.pista.caixa;
  const tamanho = Math.max(x2 - x1, y2 - y1) + 120;
  window.f91Zoom = Math.min(0.48, 2 ** Math.floor(Math.log2(2048 / tamanho)));
  const [x,y] = teste.checkpoints[0];
  Object.assign(teste.cam, {x, y, zoom:window.f91Zoom});
  await new Promise(ok => setTimeout(ok, 250));
  return window.f91Zoom;
}

export async function tempos({def, amostras, aquecer = 1, worker}) {
  await abrir({def, modo: "3d", worker});
  await aquecerCamera();
  const teste = window.testeDoEditor;
  const botao = document.getElementById("teste-recomecar");
  const tela = document.getElementById("teste-tela");
  const ultima = teste.checkpoints.length - 1;
  if (ultima < 1) throw Error("A medida precisa alternar duas bandeiras");
  if (teste.comeco !== 0) {
    clicarBandeira(0);
    await esperar(() => teste.comeco === 0 && teste.sim && teste.sim.bolinhas.length === 30 &&
      !document.getElementById("teste-largar").disabled);
  }
  const medidas = [];
  async function medir(acao, qual) {
    return new Promise((resolve, reject) => {
      const anterior = teste.sim;
      let inicio;
      const timeout = setTimeout(() => reject(Error("Primeiro quadro pronto ausente: " + acao)), 25000);
      window.f91Quadro = sim => {
        if (inicio === undefined || sim === anterior || sim !== teste.sim || teste.comeco !== qual ||
            sim.bolinhas.length !== 30 || document.getElementById("teste-largar").disabled) return;
        const quadro = performance.now() - inicio;
        clearTimeout(timeout);
        window.f91Quadro = null;
        resolve({acao, checkpoint: qual, quadro});
      };
      requestAnimationFrame(() => {
        if (acao === "bandeira") {
          clicarBandeira(qual, () => { inicio = performance.now(); });
        } else {
          botao.addEventListener("click", () => { inicio = performance.now(); }, {capture: true, once: true});
          botao.click();
        }
      });
    });
  }
  for (let n = 0; n < amostras + aquecer; n++) {
    const qual = teste.comeco === ultima ? 0 : ultima;
    const bandeira = await medir("bandeira", qual);
    console.info("F91-MARCA", JSON.stringify(bandeira));
    const recomeçar = await medir("recomeçar", qual);
    console.info("F91-MARCA", JSON.stringify(recomeçar));
    if (n >= aquecer) medidas.push(bandeira, recomeçar);
  }
  if (Boolean(teste.motor) !== worker || tela.width !== 1280) throw Error("Motor ou canvas incorreto");
  return medidas;
}

export async function suspender() {
  window.f91Suspenso = true;
  const limite = performance.now() + 45000;
  while (!window.f91Retomar) {
    if (performance.now() > limite) throw Error("O navegador não suspendeu o próximo quadro");
    await new Promise(ok => setTimeout(ok, 8));
  }
}

export function retomar() {
  if (!window.f91Retomar) throw Error("O Testar não estava suspenso");
  const retomar = window.f91Retomar;
  window.f91Retomar = null;
  window.f91Suspenso = false;
  retomar();
}
