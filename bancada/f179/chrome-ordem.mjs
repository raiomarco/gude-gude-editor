// F179: mede no Chrome sem janela a ordem real de keydown, microtask, input, change, keyup e blur
// num <input type="range"> do painel do editor de verdade, para todas as 8 teclas, limites e mouse.
// uso: node bancada/f179/chrome-ordem.mjs <saida.jsonl>
import { writeFileSync } from "node:fs";
import { abrir, chrome, dormir, load1, servir, TECLAS } from "./chrome-comum.mjs";

const saida = process.argv[2] || "bancada/f179/dados-medida/chrome-ordem.jsonl";
const srv = await servir(["V", "C"]);
const { b, info } = await chrome();
const linhas = [];

try {
  for (const lado of ["V", "C"]) {
    const { page, cdp, erros } = await abrir(b, srv.origem, lado, { pista: "cima1" });
    const aberto = await page.evaluate(() => f179.abrirBarra("turbo", "comprimento", 0.3));

    await page.evaluate(() => {
      const faixa = document.activeElement;
      window.__log = [];
      const reg = (ev, extra = {}) => window.__log.push({ ev, t: +performance.now().toFixed(2), val: Number(faixa.value), ...extra });
      window.addEventListener("keydown", (e) => {
        reg("keydown", { key: e.key, repeat: e.repeat, trusted: e.isTrusted });
        queueMicrotask(() => reg("microtask_apos_keydown", { key: e.key, repeat: e.repeat }));
      }, true);
      faixa.addEventListener("input", () => reg("input"));
      faixa.addEventListener("change", () => reg("change"));
      window.addEventListener("keyup", (e) => reg("keyup", { key: e.key }), true);
      window.addEventListener("blur", (e) => { if (e.target === faixa) reg("blur"); }, true);
      faixa.addEventListener("pointerdown", () => reg("pointerdown"));
      faixa.addEventListener("pointerup", () => reg("pointerup"));
      faixa.addEventListener("click", () => reg("click"));
    });

    const mandar = async (key, repeat) => {
      const [code, vk] = TECLAS[key];
      await cdp.send("Input.dispatchKeyEvent", { type: "rawKeyDown", key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, autoRepeat: repeat });
    };
    const soltar = async (key) => {
      const [code, vk] = TECLAS[key];
      await cdp.send("Input.dispatchKeyEvent", { type: "keyUp", key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
    };

    const casos = {};
    for (const key of ["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown", "PageUp", "PageDown", "End", "Home"]) {
      await page.evaluate(() => { window.__log = []; F.limpar(); });
      await mandar(key, false);
      await mandar(key, true);
      await soltar(key);
      await dormir(40);
      casos[key] = await page.evaluate(() => ({
        ordem: window.__log.map((x) => x.ev + (x.repeat ? "(rep)" : "") + "@" + x.val),
        montagens: F.montagens.length,
        foco: document.activeElement?.type === "range",
      }));
    }

    // No limite máximo (End já está no min depois do Home acima; vamos para End e repetimos End + ArrowRight)
    await page.evaluate(() => { window.__log = []; F.limpar(); });
    await mandar("End", false);
    await mandar("End", true);
    await mandar("ArrowRight", true);
    await soltar("ArrowRight");
    await dormir(40);
    casos.limite_max = await page.evaluate(() => ({
      ordem: window.__log.map((x) => x.ev + (x.key ? ":" + x.key : "") + (x.repeat ? "(rep)" : "") + "@" + x.val),
      montagens: F.montagens.length,
    }));

    // Arraste de mouse na barra
    const caixa = await page.locator('#ed-opcoes-lado [data-param="comprimento"] input[type=range]').boundingBox();
    await page.evaluate(() => { window.__log = []; F.limpar(); });
    await page.mouse.move(caixa.x + caixa.width * 0.2, caixa.y + caixa.height / 2);
    await page.mouse.down();
    await page.mouse.move(caixa.x + caixa.width * 0.5, caixa.y + caixa.height / 2, { steps: 4 });
    await page.mouse.move(caixa.x + caixa.width * 0.7, caixa.y + caixa.height / 2, { steps: 4 });
    await page.mouse.up();
    await dormir(40);
    casos.mouse = await page.evaluate(() => ({
      ordem: window.__log.map((x) => x.ev + "@" + x.val),
      montagens: F.montagens.length,
    }));

    // Perda de foco (blur) com repetição pendente
    await page.evaluate(() => {
      const f = document.querySelector('#ed-opcoes-lado [data-param="comprimento"] input[type=range]');
      f.focus(); window.__log = []; F.limpar();
    });
    await mandar("ArrowLeft", false);
    await mandar("ArrowLeft", true);
    await page.evaluate(() => document.activeElement.blur());
    await dormir(40);
    casos.blur = await page.evaluate(() => ({
      ordem: window.__log.map((x) => x.ev + (x.repeat ? "(rep)" : "") + "@" + x.val),
      montagens: F.montagens.length,
      focoAposBlur: document.activeElement?.tagName,
    }));

    if (erros.length) throw new Error(erros.join("; "));
    const reg = { lado, aberto, casos, ...info, load1: load1() };
    linhas.push(JSON.stringify(reg));
    console.log(JSON.stringify({ lado, ArrowRight: casos.ArrowRight, PageUp: casos.PageUp, Home: casos.Home, limite_max: casos.limite_max, mouse: casos.mouse, blur: casos.blur }));
    await page.close();
  }
  writeFileSync(saida, linhas.join("\n") + "\n");
} finally {
  await b.close();
  srv.fechar();
}
