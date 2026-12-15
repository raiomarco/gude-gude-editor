export async function medirCheckpoint({ nome, checkpoints, defExterna }) {
  const $ = id => document.getElementById(id), { B, aoTestar } = window.f46;
  const def = { ...(defExterna ?? B.PISTAS_OFICIAIS[nome]), checkpoints: [checkpoints.at(-1)] };
  const teste = window.testeDoEditor;
  Math.random = () => (123456789 - 100000000 + .25) / 4194967295;
  $("editor").hidden = true;
  const erro = aoTestar(def, () => {});
  if (erro) throw Error(erro);
  document.querySelector('[data-modo="simples"]').click();
  const dormir = ms => new Promise(ok => setTimeout(ok, ms));
  const limite = Date.now() + 120000;
  while (!teste.sim || $("teste-largar").disabled) {
    if (teste.erro || Date.now() > limite) throw Error($("teste-situacao").textContent);
    await dormir(10);
  }
  if (document.visibilityState !== "visible" || teste.comeco !== 0 || teste.sim.bolinhas.length !== 30) {
    throw Error("Janela ou checkpoint incorreto");
  }
  await new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok)));
  const tomadas = [];
  for (let i = 0; i <= 1; i++) {
    const anterior = teste.sim;
    tomadas.push(await new Promise((resolve, reject) => {
      let inicio;
      const alarme = setTimeout(() => reject(Error("Recomeçar não desenhou")), 120000);
      window.f46.quadro = (_, sim) => {
        if (inicio === undefined || sim === anterior || teste.sim !== sim || $("teste-largar").disabled) return;
        const ms = performance.now() - inicio;
        clearTimeout(alarme);
        window.f46.quadro = null;
        resolve({ i, ms, bolinhas: sim.bolinhas.length, checkpoint: def.checkpoints[0],
          assinatura: window.f46.F.assinatura(sim) });
      };
      requestAnimationFrame(() => {
        inicio = performance.now();
        $("teste-recomecar").click();
      });
    }));
  }
  $("teste-voltar").click();
  return tomadas;
}
