export async function provarJogo({ versao, salvar }) {
  const $ = id => document.getElementById(id);
  const C = await import("./codigo.js");
  const ed = window.editorDeCima, { B } = window.f46;
  const def = await fetch("r5-portal-e-encontro.json").then(r => r.json());
  def.nome = "Portal e bumper";
  def.jogo = versao;
  def.blocos = def.blocos.filter(b => b.id !== 2 && b.id !== 7);
  const portal = def.blocos.find(b => b.tipo === "portal");
  portal.x = 400;
  portal.params.corredor = 160;
  def.blocos.push(B.blocoNovo("bumper", 8, 3400, 2000, 0));
  const outro = versao === "2.95" ? "2.9" : "2.95";
  const codigos = Object.fromEntries([versao, outro].map(jogo => [jogo, C.codificar({ ...def, jogo }, def.autor)]));
  const verificar = (ok, detalhe) => { if (!ok) throw Error("DIFERENTE: " + detalhe); };
  if (B.chaveDaMontagem) {
    verificar(B.chaveDaMontagem(def) !== B.chaveDaMontagem({ ...def, jogo: outro }), "a chave misturou versões");
  }
  const abrirCodigo = jogo => {
    document.querySelector(".ext-campo").value = codigos[jogo];
    document.querySelector(".ext-abrir button").click();
    verificar(ed.rascunho?.jogo === jogo, "abrir código: " + document.querySelector(".ext-erro").textContent);
  };
  const verificarMontagem = ({ jogo, portais, bumpers, blocos }, esperado) => {
    verificar(jogo === esperado && bumpers.length === 1, "versão ou bumper da montagem");
    const p = portais[0], { entrada } = blocos.find(b => b.id === p.bloco);
    const comprimento = Math.hypot(p.centro[0] - entrada.p[0], p.centro[1] - entrada.p[1]);
    verificar(p.W === 160 && (esperado === "2.95" ? comprimento > 600 : comprimento < 200), "geometria do portal");
    return comprimento;
  };
  if (salvar) {
    window.f42Ed.abrirDefinicao(C.decodificar(codigos[versao]));
    const esperar = async (pronto, detalhe) => {
      const limite = Date.now() + 10000;
      while (!pronto() && Date.now() < limite) await new Promise(ok => setTimeout(ok, 10));
      verificar(pronto(), detalhe);
    };
    await esperar(() => $("ed-bloqueio").dataset.pronto && !$("ed-bloqueio").textContent, "editor integrado indisponível");
    verificar(ed.rascunho.jogo === versao, "versão salva ao abrir");
    $("ed-salvar").click();
    await esperar(() => ed.rascunho.id === 73, "pedido de salvamento");
    verificar(ed.rascunho.id === 73 && ed.rascunho.jogo === versao, "salvar pelo editor integrado");
    return { versao, comprimento: verificarMontagem(ed.analise.pista, versao), id: ed.rascunho.id };
  }

  abrirCodigo(versao);
  const comprimento = verificarMontagem(ed.analise.pista, versao);
  $("ed-salvar").click();
  verificar(!$("nomes-externo").hidden, "Gerar código não abriu");
  $("nomes-ok").click();
  const codigo = $("codigo-texto").value;
  verificar(!$("codigo-externo").hidden && C.decodificar(codigo).jogo === versao, "versão do código gerado");
  $("codigo-fechar").click();
  const teste = window.testeDoEditor;
  const testar = esperado => {
    $("ed-testar").click();
    verificar(!($("teste-externo").hidden) && teste.def?.jogo === esperado, "versão da definição no Testar");
    const medida = verificarMontagem(teste.pista, esperado);
    $("teste-voltar").click();
    return medida;
  };
  verificar(Object.is(testar(versao), comprimento), "portal no Testar");
  $("ed-sair").click();
  abrirCodigo(outro);
  const comprimentoOutraVersao = testar(outro);
  const sha256 = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(codigo))).toHex();
  return { versao, comprimento, comprimentoOutraVersao, bytes: codigo.length, sha256, codigo };
}

export async function abrirEMontar(operacao) {
  const { B } = window.f46;
  const { preparar } = await import("./r5-editor.mjs");
  const C = await import("./codigo.js");
  const def = { ...preparar(200, B), jogo: "2.95" };
  const codigo = C.codificar(def, def.autor);
  const $ = id => document.getElementById(id);
  const tempo = window.f42RelogioReal;
  const ed = window.editorDeCima;
  if (document.visibilityState !== "visible") throw Error("A janela da medição está encoberta");
  window.f46.somenteMontagem = operacao === "testar";
  const tomadas = [];
  for (let i = 0; i <= 5; i++) {
    let antes, ms, analise;
    window.r5Montagens = 0;
    if (operacao === "montar") {
      antes = tempo();
      analise = B.montarPista(def, { quantas: 1000, lados: false, campo: B.TAMANHO_DO_CAMPO });
      ms = tempo() - antes;
    } else {
      document.querySelector(".ext-campo").value = codigo;
      if (operacao === "abrir") antes = tempo();
      document.querySelector(".ext-abrir button").click();
      analise = ed.analise;
      if (operacao === "testar") {
        const teste = window.testeDoEditor;
        $("teste-quantas").value = 30;
        window.r5Montagens = 0;
        antes = tempo();
        $("ed-testar").click();
        ms = tempo() - antes;
        if ($("teste-externo").hidden || teste.def?.jogo !== "2.95") throw Error("O Testar não abriu");
      } else ms = tempo() - antes;
    }
    if (!analise?.ok || analise.pista.blocos.length !== 200) throw Error("A montagem não abriu");
    tomadas.push({ i, ms, montagens: window.r5Montagens, blocos: analise.pista.blocos.length,
      paredes: analise.pista.paredes.length, ligacoes: analise.ligacoes.length, avisos: analise.avisos.length });
    if (operacao === "testar") $("teste-voltar").click();
    if (operacao !== "montar") $("ed-sair").click();
    await window.f42Passo();
  }
  return tomadas;
}

export async function medirMaratona(perfil) {
  const $ = id => document.getElementById(id);
  const { B, aoTestar } = window.f46, teste = window.testeDoEditor;
  Math.random = () => (123456789 - 100000000 + 0.25) / 4194967295;
  $("editor").hidden = true;
  $("teste-quantas").value = 1000;
  const erro = aoTestar(B.PISTAS_OFICIAIS.cima4, () => {});
  if (erro) throw Error(erro);
  document.querySelector('[data-modo="simples"]').click();
  const dormir = ms => new Promise(ok => setTimeout(ok, ms));
  const limite = Date.now() + 90000;
  while (!teste.sim || $("teste-largar").disabled) {
    if (teste.erro || Date.now() > limite) throw Error($("teste-situacao").textContent);
    await dormir(10);
  }
  if (teste.sim.bolinhas.length !== 1000 || document.visibilityState !== "visible") throw Error("Maratona fora do perfil");
  teste.aceitouLento = true;
  $("teste-largar").click();
  while (!teste.sim.largou) {
    if (teste.erro || Date.now() > limite) throw Error("Largar não soltou as bolinhas");
    await dormir(5);
  }
  await dormir(1500);
  const amostras = [], quadros = [];
  window.f46.temposDePasso = amostras;
  window.f46.quadro = (agora, sim) => quadros.push([agora, sim.passos]);
  await dormir(4500);
  window.f46.temposDePasso = null;
  window.f46.quadro = null;
  const duracao = quadros.at(-1)?.[0] - quadros[0]?.[0];
  const passos = quadros.at(-1)?.[1] - quadros[0]?.[1];
  if (!(duracao > 3500 && passos > 20 && amostras.length > 20) || teste.erro) throw Error("Maratona sem quadros ou passos suficientes");
  $("teste-voltar").click();
  return { perfil, duracao, passos, quadros: quadros.length, amostras, fps: 1000 * (quadros.length - 1) / duracao,
    passosPorSegundo: 1000 * passos / duracao };
}
