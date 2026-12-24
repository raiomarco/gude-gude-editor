// node medir.mjs <saida.jsonl> <cima1|tudo-caro> [toques]
// Instrumenta só a cópia servida: envolve a mostrarPainel com um relógio e, no controle, 5 ms de espera ocupada.
// Os toques vêm em trios intercalados (a, b = iguais; plantado = +5 ms), com a ordem girando.
import { appendFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { abrirChrome, carga, dormir, naTomada } from "../f153/cdp.mjs";
import { arquivosDe, servir } from "../f153/servidor.mjs";

const [saida, pista, toques = "20"] = process.argv.slice(2);
const PECAS = { cima1: ["curva", "salao"], "tudo-caro": ["curva", "roleta", "salao"] }[pista];
const arquivos = arquivosDe("d0b95eca"), marca = "function mostrarPainel() {";
const editor = arquivos.get("editor.js").toString("utf8");
if (editor.split(marca).length !== 2) throw Error("mostrarPainel não encontrada");
arquivos.set("editor.js", Buffer.from(editor.replace(marca, `function mostrarPainel() {
  const t0 = performance.now();
  if (window.__plantado) while (performance.now() - t0 < window.__plantado);
  try { return mostrarPainelMedida(); } finally { window.__painel.push([t0, performance.now()]); }
}
function mostrarPainelMedida() {`)));
const servidor = await servir();
servidor.preparar(arquivos, 0);
const chrome = await abrirChrome();
const { pagina, avaliar } = chrome;
try {
  await pagina("Emulation.setDeviceMetricsOverride", { width: 412, height: 915, deviceScaleFactor: 2, mobile: true });
  await pagina("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  await pagina("Page.addScriptToEvaluateOnNewDocument", { source: `window.__painel = []; window.__plantado = 0;
    window.addEventListener("pointerup", (e) => { const m = window.__toque = { solto: performance.now(), tipo: e.pointerType };
      requestAnimationFrame(() => { const c = new MessageChannel(); c.port1.onmessage = () => { m.pintado = performance.now(); }; c.port2.postMessage(0); }); }, true);` });
  await pagina("Page.navigate", { url: servidor.url });
  const codigo = pista === "cima1" ? null : execFileSync("git", ["show", `origin/aud/3d-camera-pagina:bancada/pistas-estresse/${pista}.txt`], { encoding: "utf8" }).trim();
  await avaliar(`(async () => {
    while (!document.querySelector(".ext-abrir button")) await new Promise((ok) => setTimeout(ok, 20));
    const [B, C] = await Promise.all([import("./blocos.js"), import("./codigo.js")]);
    document.querySelector(".ext-abrir textarea").value = ${JSON.stringify(codigo)} || C.codificar(B.PISTAS_OFICIAIS.cima1, "F154");
    document.querySelector(".ext-abrir button").click();
    if (!window.editorDeCima.rascunho) throw Error("não abriu: " + document.querySelector(".ext-erro").textContent);
  })()`);
  const conta = () => avaliar(`(() => { const v = []; for (let k = 0; k < 9; k++) { const t = performance.now(); let s = 0; for (let i = 0; i < 2e7; i++) s += i % 7; v.push(performance.now() - t + s * 0); } return v.sort((a, b) => a - b)[4]; })()`);
  await conta(); const solta = await conta();
  await pagina("Emulation.setCPUThrottlingRate", { rate: 4 });
  const presa = await conta();
  console.log(JSON.stringify({ pista, chrome: chrome.versao, dpr: await avaliar("devicePixelRatio"), contaSolta: +solta.toFixed(1), conta4x: +presa.toFixed(1), razao: +(presa / solta).toFixed(2) }));
  await dormir(1500);
  for (const tipo of PECAS) {
    const alvo = await avaliar(`(() => {
      const E = editorDeCima, id = E.rascunho.blocos.find((b) => b.tipo === "${tipo}").id, b = E.analise.pista.blocos.find((x) => x.id === id);
      // (o ponto do piso mais longe das beiradas e de outra peça: o centro de uma curva cai fora dela)
      const caixa = b.caixa, dentro = (x, y, f) => { let d = false; for (let i = 0, j = f.length - 1; i < f.length; j = i++) if ((f[i][1] > y) !== (f[j][1] > y) && x < (f[j][0] - f[i][0]) * (y - f[i][1]) / (f[j][1] - f[i][1]) + f[i][0]) d = !d; return d; };
      const longe = (x, y, f) => { let m = Infinity; for (let i = 0, j = f.length - 1; i < f.length; j = i++) { const dx = f[j][0] - f[i][0], dy = f[j][1] - f[i][1], u = Math.max(0, Math.min(1, ((x - f[i][0]) * dx + (y - f[i][1]) * dy) / (dx * dx + dy * dy || 1))); m = Math.min(m, Math.hypot(f[i][0] + dx * u - x, f[i][1] + dy * u - y)); } return m; };
      const outras = E.analise.pista.blocos.filter((q) => q.id !== id).flatMap((q) => q.formas);
      let c = null, melhor = -1;
      for (let i = 1; i < 60; i++) for (let j = 1; j < 60; j++) {
        const x = caixa.x1 + (caixa.x2 - caixa.x1) * i / 60, y = caixa.y1 + (caixa.y2 - caixa.y1) * j / 60, f = b.formas.find((q) => dentro(x, y, q));
        if (!f || outras.some((q) => dentro(x, y, q))) continue;
        const d = longe(x, y, f); if (d > melhor) { melhor = d; c = [x, y]; }
      }
      const r = document.getElementById("ed-tela").getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height * 0.42;
      E.cam.zoom = Math.min(1, 300 / Math.max(caixa.x2 - caixa.x1, caixa.y2 - caixa.y1));
      E.cam.x = c[0]; E.cam.y = c[1] - (y - r.top - r.height / 2) / E.cam.zoom;
      return { id, x, y, zoom: E.cam.zoom, blocos: E.rascunho.blocos.length, emCima: document.elementFromPoint(x, y).id };
    })()`);
    if (alvo.emCima !== "ed-tela") throw Error("o ponto não está na pista: " + JSON.stringify(alvo));
    await dormir(800);
    for (let i = -2; i < +toques; i++) {   // (2 trios de aquecimento, descartados)
      if (!naTomada()) { console.error("SAIU DA TOMADA: parei"); process.exit(3); }
      const ordem = [["a", "b", "plantado"], ["b", "plantado", "a"], ["plantado", "a", "b"]][(i + 3) % 3];
      for (const lado of ordem) {
        await avaliar(`(async () => { editorDeCima.marcados.clear(); editorDeCima.mostrarPainel(); window.__plantado = ${lado === "plantado" ? 5 : 0};
          await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(ok, 60)))); window.__painel = []; window.__toque = null; })()`);
        const ponto = [{ x: alvo.x, y: alvo.y, id: 1 }];
        await pagina("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: ponto });
        await dormir(80);
        await pagina("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
        const r = await avaliar(`(async () => { const t0 = performance.now();
          while (!(window.__toque && __toque.pintado)) { if (performance.now() - t0 > 5000) throw Error("sem pintura"); await new Promise((ok) => setTimeout(ok, 10)); }
          return { painel: __painel, toque: __toque, marcados: [...editorDeCima.marcados], controles: document.querySelectorAll("#ed-opcoes-lado .ed-opcao-lado").length }; })()`);
        const antes = r.painel.filter(([t]) => t < r.toque.solto), depois = r.painel.filter(([t]) => t >= r.toque.solto);
        if (r.toque.tipo !== "touch" || r.marcados.join() !== String(alvo.id) || antes.length !== 1 || depois.length !== 1) throw Error("toque inesperado: " + JSON.stringify({ tipo, lado, r }));
        if (i >= 0) appendFileSync(saida, JSON.stringify({ pista, blocos: alvo.blocos, peca: tipo, controles: r.controles, lado, i,
          primeira: +(antes[0][1] - antes[0][0]).toFixed(2), segunda: +(depois[0][1] - depois[0][0]).toFixed(2), pintura: +(r.toque.pintado - r.toque.solto).toFixed(2), carga: carga() }) + "\n");
      }
    }
  }
  if (chrome.erros.length) throw Error(chrome.erros.join("\n"));
} finally { await chrome.fechar(); servidor.fechar(); }
