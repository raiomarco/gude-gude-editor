export async function medirCodigo() {
  const { preparar } = await import("./r5-editor.mjs");
  const B = await import("./blocos.js");
  const $ = id => document.getElementById(id);
  const def = { ...preparar(200, B), jogo: "2.95" };
  window.f42Ed.abrirDefinicao(def);
  if (document.visibilityState !== "visible") throw Error("A página não está visível");
  const tomadas = [];
  for (let i = 0; i <= 3; i++) {
    $("ed-salvar").click();
    if ($("nomes-externo").hidden) throw Error("Gerar código não abriu o diálogo");
    $("nomes-pista").value = def.nome;
    $("nomes-autor").value = def.autor;
    for (const campo of ["nomes-pista", "nomes-autor"]) $(campo).dispatchEvent(new Event("input", { bubbles: true }));
    if ($("nomes-ok").disabled) throw Error("O nome não foi aceito");
    const t = performance.now();
    $("nomes-ok").click();
    const ms = performance.now() - t;
    const codigo = $("codigo-texto").value;
    if ($("codigo-externo").hidden || !codigo) throw Error($("nomes-erro").textContent);
    const sha256 = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(codigo))).toHex();
    tomadas.push({ i, ms, bytes: codigo.length, sha256 });
    $("codigo-fechar").click();
  }
  return tomadas;
}

export async function medirCheckpoint({ nome, checkpoints, defExterna }) {
  const $ = id => document.getElementById(id), { B, aoTestar } = window.f46;
  const def = { ...(defExterna ?? B.PISTAS_OFICIAIS[nome]), checkpoints: [checkpoints.at(-1)] };
  const teste = window.testeDoEditor;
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
  for (let i = 0; i <= 3; i++) {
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
