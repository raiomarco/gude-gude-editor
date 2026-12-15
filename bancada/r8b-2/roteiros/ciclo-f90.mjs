export async function provarCiclo(pista) {
  const $ = id => document.getElementById(id);
  const { B } = window.f46;
  const teste = window.testeDoEditor;
  const quadros = [];
  const esperar = async predicado => {
    const limite = Date.now() + 30000;
    while (!predicado()) {
      if (teste.erro || Date.now() > limite) throw Error($("teste-situacao").textContent || "O Testar não respondeu");
      await new Promise(ok => setTimeout(ok, 4));
    }
  };
  window.f42Ed.abrirDefinicao(pista === "maratona" ? B.PISTAS_OFICIAIS.cima4 : await fetch("f90-longa.json").then(r => r.json()));
  const tirar = async (nome, dt) => {
    await window.f42Passo(dt);
    window.f90Timers();
    const aberto = !$("teste-externo").hidden;
    const tela = $(aberto ? "teste-tela" : "ed-tela");
    const camera = aberto ? window.f90Cameras.at(-1) : null;
    if (aberto && (!camera || !tela.width || teste.erro)) throw Error("Quadro do Testar não desenhado");
    quadros.push({ nome, camera, aberto, rgba: await window.r5Hash(tela), passo: teste.sim?.passos ?? null,
      aviso: aberto && !$("teste-aviso-3d").hidden, situacao: aberto && !$("teste-situacao").hidden ? $("teste-situacao").innerText : "" });
  };
  await tirar("editor antes");
  $("ed-testar").click();
  document.querySelector('[data-modo="3d"]').click();
  teste.pausado = true;
  await tirar("carregando 0");
  await tirar("carregando 1");
  await tirar("carregando 2");
  if (teste.sim || quadros.at(-1).situacao !== "Carregando a física…") throw Error("A carga não ficou suspensa");
  await window.f90LiberarCarga();
  await esperar(() => teste.sim);
  const percorrer = async prefixo => {
    for (let i = 0; i < 8; i++) {
      if (i > 1) {
        $("teste-tela").dispatchEvent(new WheelEvent("wheel", {
          clientX: innerWidth * (i < 5 ? 0.45 : 0.6), clientY: innerHeight * 0.6,
          deltaY: i < 5 ? -1 : 1, bubbles: true, cancelable: true,
        }));
      }
      await tirar(prefixo + "/" + i);
      if (!teste.desenho) throw Error("Desenho 3D ausente");
    }
  };
  await percorrer("primeiro 3D");
  $("teste-voltar").click();
  await tirar("editor depois do primeiro 3D");
  $("ed-testar").click();
  await percorrer("reentrada 3D");
  if (!quadros.at(-1).aviso) throw Error("O aviso do 3D venceu antes do prazo");
  $("teste-voltar").click();
  await tirar("editor depois da reentrada");
  await tirar("editor depois de vencer o aviso", 30001);
  $("ed-testar").click();
  await percorrer("reentrada com aviso vencido");
  if (quadros.at(-1).aviso) throw Error("O aviso do 3D reapareceu depois de vencer");
  $("teste-voltar").click();
  await tirar("editor final");
  return quadros;
}
