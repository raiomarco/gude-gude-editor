// (02/12) Os dois Testar só largam depois de pintar o primeiro quadro.
const porId = id => document.getElementById(id);
const largar = porId("largar"), situacao = porId("situacao"), comparacao = porId("comparacao");
const controles = ["pista", "bolinhas", "modo", "worker"].map(porId);
const lados = ["original", "otimizado"].map(nome => {
  const painel = porId(nome);
  return {
    nome, quadro: painel.querySelector("iframe"), motor: painel.querySelector(".motor"),
    medidas: [...painel.querySelectorAll("[data-medida]")],
    saida: painel.querySelector("output"), passo: painel.querySelector(".passo"),
    pronto: false, assinaturas: new Map(),
  };
});
const decimal = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1, minimumFractionDigits: 1 });
let rodada = 0, partiu = false, ultimoComum = -1, divergencia = null;

function preparar() {
  rodada++;
  partiu = false;
  ultimoComum = -1;
  divergencia = null;
  largar.disabled = true;
  delete situacao.dataset.estado;
  delete comparacao.dataset.estado;
  situacao.textContent = "Preparando as duas versões…";
  comparacao.textContent = "Aguardando o primeiro passo em comum.";
  const [pista, bolinhas, modo, worker] = controles;
  for (const lado of lados) {
    lado.pronto = false;
    lado.assinaturas.clear();
    lado.saida.value = "—";
    lado.passo.textContent = "";
    lado.motor.textContent = "Preparando…";
    for (const campo of lado.medidas) campo.textContent = "—";
    const parametros = new URLSearchParams({ demo: pista.value, bolinhas: bolinhas.value, modo: modo.value, semente: "123456789", rodada });
    if (worker.checked && lado.nome === "otimizado") parametros.set("worker", "1");
    lado.quadro.src = "./" + lado.nome + "/?" + parametros;
  }
}

function conferir(lado, novas) {
  const outro = lados.find(a => a !== lado);
  for (const [passo, hash] of novas) {
    lado.assinaturas.set(passo, hash);
    lado.saida.value = hash;
    lado.passo.textContent = "· passo " + passo;
    if (passo <= ultimoComum || !outro.assinaturas.has(passo)) continue;
    ultimoComum = passo;
    if (outro.assinaturas.get(passo) !== hash && divergencia === null) divergencia = passo;
    comparacao.dataset.estado = divergencia === null ? "igual" : "diferente";
    comparacao.textContent = divergencia === null
      ? "Assinaturas iguais no passo " + passo + "."
      : "Assinaturas diferentes no passo " + divergencia + ".";
    for (const a of lados) for (const anterior of a.assinaturas.keys()) {
      if (anterior <= passo) a.assinaturas.delete(anterior);
    }
  }
}

window.addEventListener("message", ({ origin, source, data }) => {
  if (origin !== location.origin || !data?.demoGude || data.rodada !== String(rodada)) return;
  const lado = lados.find(a => a.quadro.contentWindow === source);
  if (!lado) return;
  if (data.tipo === "erro") {
    situacao.dataset.estado = "erro";
    situacao.textContent = data.texto;
    return;
  }
  if (data.tipo === "pronto") {
    if (partiu) {
      situacao.dataset.estado = "erro";
      situacao.textContent = "Um motor reiniciou. Prepare as duas versões de novo.";
      return;
    }
    lado.pronto = true;
    lado.motor.textContent = data.noWorker ? "Web Worker" :
      lado.nome === "otimizado" && porId("worker").checked ? "Thread principal · Worker indisponível" : "Thread principal";
    if (lados.every(a => a.pronto)) {
      largar.disabled = false;
      situacao.textContent = "As duas versões estão prontas.";
    }
  }
  if (data.tipo === "medidas" && partiu && !situacao.dataset.estado) {
    for (const campo of lado.medidas) {
      const chave = campo.dataset.medida;
      campo.textContent = decimal.format(data[chave]) + (chave === "tempoReal" ? "%" : "");
    }
  }
  if (data.assinaturas?.length && !situacao.dataset.estado) conferir(lado, data.assinaturas);
});

porId("configuracao").addEventListener("submit", e => {
  e.preventDefault();
  if (largar.disabled) return;
  largar.disabled = true;
  const inicio = performance.timeOrigin + performance.now();
  const largadas = lados.map(a => a.quadro.contentWindow.largarDemoGude(inicio));
  partiu = largadas.every(Boolean);
  situacao.textContent = partiu ? "Corridas em andamento." : "A largada falhou. Prepare as duas versões de novo.";
  if (!partiu) situacao.dataset.estado = "erro";
});

porId("preparar").addEventListener("click", preparar);
for (const controle of controles) controle.addEventListener("change", preparar);
preparar();
