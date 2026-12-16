const porId = id => document.getElementById(id);
const largar = porId("largar"), cancelar = porId("cancelar"), situacao = porId("situacao"), comparacao = porId("comparacao");
const segundos = Number(porId("segundos").textContent);
const controles = ["ensaio", "pista", "bolinhas", "modo", "worker"].map(porId);
const lados = ["original", "otimizado"].map(nome => ({
  nome, titulo: nome === "original" ? "Original v2.97" : "Otimizado v2.97",
  painel: porId(nome), quadro: null, marcas: new Map(),
}));
const aoVivo = () => porId("ensaio").value === "vivo";
const decimal = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1, minimumFractionDigits: 1 });
let rodada = 0, etapa = "ociosa", temporizador, telaDoOriginal;
let passoAoVivo = -1, divergenciaAoVivo;

function removerQuadro(lado) {
  lado.quadro?.remove();
  lado.quadro = null;
}

function encerrar(texto, erro = false) {
  rodada++;
  clearTimeout(temporizador);
  lados.forEach(removerQuadro);
  etapa = "ociosa";
  porId("medicao").hidden = true;
  situacao.textContent = texto;
  if (erro) situacao.dataset.estado = "erro";
  largar.disabled = aoVivo();
  cancelar.hidden = !aoVivo();
  cancelar.disabled = !aoVivo();
  cancelar.textContent = aoVivo() ? "Preparar de novo" : "Cancelar";
}

function vigiar(ms) {
  clearTimeout(temporizador);
  temporizador = setTimeout(() => encerrar("A corrida não respondeu. Inicie a comparação de novo.", true), ms);
}

function abrir(lado) {
  const [, pista, bolinhas, modo, worker] = controles;
  const parametros = new URLSearchParams({ demo: pista.value, bolinhas: bolinhas.value, modo: modo.value, semente: "123456789", rodada });
  if (lado.nome === "otimizado" && worker.checked) parametros.set("worker", "1");
  if (!aoVivo()) parametros.set("medir", segundos * 1000);
  const quadro = document.createElement("iframe");
  quadro.title = "Testar · " + lado.titulo;
  quadro.src = "./" + lado.nome + "/?" + parametros;
  if (!aoVivo()) quadro.tabIndex = -1;
  lado.quadro = quadro;
  (aoVivo() ? lado.painel : porId("medicao")).append(quadro);
  vigiar(45000);
}

function preparar() {
  encerrar("Pronto para comparar.");
  delete situacao.dataset.estado;
  delete comparacao.dataset.estado;
  comparacao.textContent = "";
  porId("resultados").hidden = true;
  porId("paineis").hidden = !aoVivo();
  porId("aviso-vivo").hidden = !aoVivo();
  porId("aviso-medicao").hidden = aoVivo();
  largar.textContent = aoVivo() ? "Largar os dois juntos" : "Iniciar comparação";
  passoAoVivo = -1;
  divergenciaAoVivo = undefined;
  for (const lado of lados) {
    lado.pronto = false;
    lado.marcas.clear();
  }
  if (aoVivo()) {
    etapa = "preparando";
    situacao.textContent = "Preparando as duas versões…";
    lados.forEach(abrir);
  }
}

function iniciarMedicao(lado) {
  etapa = "preparando";
  porId("medicao").hidden = false;
  porId("medicao-titulo").textContent = lado.titulo;
  situacao.textContent = `Preparando · ${lado.titulo}…`;
  largar.disabled = true;
  cancelar.hidden = false;
  cancelar.disabled = false;
  abrir(lado);
}

function mostrarResultados() {
  const [original, otimizado] = lados;
  const comuns = [...original.marcas.keys()].filter(passo => passo > 0 && otimizado.marcas.has(passo));
  const largada = original.marcas.get(0)?.hash;
  if (!largada || largada !== otimizado.marcas.get(0)?.hash) {
    encerrar("As assinaturas divergiram na largada. A medição foi descartada.", true);
    return;
  }
  const divergencia = comuns.find(passo => original.marcas.get(passo).hash !== otimizado.marcas.get(passo).hash);
  if (divergencia !== undefined) {
    encerrar(`As assinaturas divergiram no passo ${divergencia}. A medição foi descartada.`, true);
    return;
  }
  if (comuns.length === 0) {
    encerrar("As corridas não avançaram o suficiente para comparar no mesmo passo.", true);
    return;
  }
  const passo = comuns.at(-1);
  encerrar("Comparação concluída.");
  comparacao.dataset.estado = "igual";
  comparacao.textContent = `Assinaturas iguais no passo ${passo}.`;
  const resultados = lados.map(lado => lado.marcas.get(passo));
  const maxFps = Math.max(...resultados.map(r => r.fps));
  for (const [i, lado] of lados.entries()) {
    const resultado = resultados[i];
    for (const linha of porId("resultados").querySelectorAll("[data-medida]")) {
      const chave = linha.dataset.medida;
      const celula = linha.cells[i + 1];
      const valor = resultado[chave];
      celula.textContent = chave === "hash" ? valor : decimal.format(chave === "ms" ? valor / 1000 : valor);
      if (chave === "fps") {
        const barra = document.createElement("div");
        barra.className = "barra-fps";
        barra.setAttribute("aria-hidden", "true");
        barra.style.width = `${100 * valor / maxFps}%`;
        celula.append(barra);
      }
    }
  }
  porId("motor-medicao").textContent = otimizado.motor;
  porId("resultados").hidden = false;
}

function conferirAoVivo(lado, assinaturas) {
  const outro = lados.find(a => a !== lado);
  for (const [passo, hash] of assinaturas) {
    lado.marcas.set(passo, hash);
    if (passo <= passoAoVivo || !outro.marcas.has(passo)) continue;
    passoAoVivo = passo;
    if (outro.marcas.get(passo) !== hash) divergenciaAoVivo ??= passo;
    comparacao.dataset.estado = divergenciaAoVivo === undefined ? "igual" : "diferente";
    comparacao.textContent = divergenciaAoVivo === undefined
      ? `Assinaturas iguais no passo ${passo}.` : `Assinaturas diferentes no passo ${divergenciaAoVivo}.`;
    for (const a of lados) for (const anterior of a.marcas.keys()) {
      if (anterior <= passo) a.marcas.delete(anterior);
    }
  }
}

window.addEventListener("message", ({ origin, source, data }) => {
  if (origin !== location.origin || !data?.demoGude || data.rodada !== String(rodada)) return;
  const lado = lados.find(a => a.quadro?.contentWindow === source);
  if (!lado) return;
  if (data.tipo === "erro") {
    encerrar(`${lado.titulo} · ${data.texto}`, true);
    return;
  }
  if (data.tipo === "pronto") {
    if (etapa !== "preparando") {
      encerrar("Um motor reiniciou durante a corrida. Inicie a comparação de novo.", true);
      return;
    }
    lado.pronto = true;
    lado.motor = data.noWorker ? "Web Worker" :
      lado.nome === "otimizado" && porId("worker").checked ? "Thread principal · Worker indisponível" : "Thread principal";
    if (aoVivo()) {
      lado.painel.querySelector(".motor").textContent = lado.motor;
      conferirAoVivo(lado, data.assinaturas);
      if (lados.every(a => a.pronto)) {
        clearTimeout(temporizador);
        largar.disabled = false;
        situacao.textContent = "As duas versões estão prontas.";
      }
      return;
    }
    if (lado === lados[0]) telaDoOriginal = String(data.tela);
    else if (String(data.tela) !== telaDoOriginal) {
      encerrar("O tamanho do quadro mudou. Inicie a comparação de novo.", true);
      return;
    }
    for (const [passo, hash] of data.assinaturas) lado.marcas.set(passo, { hash });
    situacao.textContent = `Medindo · ${lado.titulo} por ${segundos} s…`;
    if (!lado.quadro.contentWindow.largarDemoGude(performance.timeOrigin + performance.now())) {
      encerrar("A largada falhou. Inicie a comparação de novo.", true);
      return;
    }
    etapa = "medindo";
    vigiar(segundos * 1000 + 5000);
  }
  if (data.tipo === "assinaturas" && aoVivo()) conferirAoVivo(lado, data.assinaturas);
  if (data.tipo === "fim" && etapa === "medindo") {
    for (const marca of data.marcas) lado.marcas.set(marca.passo, marca);
    removerQuadro(lado);
    if (lado === lados[0]) iniciarMedicao(lados[1]);
    else mostrarResultados();
  }
});

porId("configuracao").addEventListener("submit", e => {
  e.preventDefault();
  if (largar.disabled) return;
  if (!aoVivo()) {
    preparar();
    iniciarMedicao(lados[0]);
    return;
  }
  largar.disabled = true;
  etapa = "ao vivo";
  const inicio = performance.timeOrigin + performance.now();
  const largadas = lados.map(lado => lado.quadro.contentWindow.largarDemoGude(inicio));
  if (largadas.every(Boolean)) situacao.textContent = "Corridas em andamento.";
  else encerrar("A largada falhou. Prepare as duas versões de novo.", true);
});

function cancelarMedicao(texto) {
  if (!aoVivo() && etapa !== "ociosa") encerrar(texto, true);
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) cancelarMedicao("A aba ficou em segundo plano. Inicie a comparação de novo.");
});
window.addEventListener("resize", () => cancelarMedicao("O tamanho da janela mudou. Inicie a comparação de novo."));
cancelar.addEventListener("click", preparar);
for (const controle of controles) controle.addEventListener("change", preparar);
preparar();
