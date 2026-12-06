export function abrirDesenhoRemoto(telaDeEntrada, pista, aoFalhar) {
  const tela = document.createElement("canvas");
  tela.className = "teste-tela-remota";
  tela.hidden = true;
  const offscreen = tela.transferControlToOffscreen();
  const worker = new Worker(new URL("./teste-desenho-worker.js", import.meta.url), { type: "module" });
  let rodando = true, pronto = false, rodada, pendente = null;

  function fechar() {
    rodando = false;
    worker.terminate();
    tela.remove();
    telaDeEntrada.style.opacity = "";
    pendente?.(false);
    pendente = null;
  }
  function falhou(mensagem) {
    if (!rodando) return;
    fechar();
    aoFalhar(mensagem);
  }
  function enviar(m, transferiveis) {
    try { worker.postMessage(m, transferiveis); }
    catch (erro) { falhou(erro.message); }
  }
  worker.addEventListener("error", e => { e.preventDefault(); falhou(e.message); });
  worker.addEventListener("messageerror", () => falhou("O quadro do Testar não abriu."));
  worker.addEventListener("message", ({ data: m }) => {
    if (m.tipo === "erro") { falhou(m.mensagem); return; }
    if (m.tipo === "pronto") { pronto = true; return; }
    if (m.tipo === "quadro") {
      const concluir = pendente;
      pendente = null;
      const atual = m.rodada === rodada;
      if (atual && tela.hidden) {
        tela.hidden = false;
        telaDeEntrada.style.opacity = "0";
      }
      concluir?.(atual && m);
    }
  });
  telaDeEntrada.after(tela);
  enviar({ tipo: "abrir", tela: offscreen, pista }, [offscreen]);
  if (!rodando) return null;

  return {
    tela,
    fechar,
    recomecar(novaRodada) {
      if (!rodando) return;
      rodada = novaRodada;
      enviar({ tipo: "recomecar", rodada });
    },
    retrato(retrato) {
      if (rodando) enviar({ tipo: "retrato", rodada, retrato }, [retrato.numeros.buffer]);
    },
    desenhar(quadro) {
      if (!rodando || !pronto) return false;
      if (pendente) return true;
      const pintou = new Promise(ok => { pendente = ok; });
      enviar({ tipo: "pintar", rodada, ...quadro });
      return pintou;
    },
  };
}
