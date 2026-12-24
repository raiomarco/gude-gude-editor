// Q161: página mínima, SEM o editor. Cada movimento e cada quadro custam 30 ms. A ordem mostra se o Chrome entrega 1 movimento por quadro (mqmq) ou se congela os quadros (mmmm).
// uso: CHROMIUM=… node bancada/q161/alinhado.mjs      CDP cru (sem playwright); liga um domínio do protocolo por vez.
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const dormir = (ms) => new Promise((k) => setTimeout(k, ms));
async function rodar(nome, args, antes, depois = []) {
  const perfil = mkdtempSync(join(tmpdir(), "q161-")), p = spawn(process.env.CHROMIUM, ["--remote-debugging-port=0", `--user-data-dir=${perfil}`, "--no-first-run", "--window-size=1200,900", ...args, "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
  try {
    const porta = await new Promise((ok) => { let s = ""; p.stderr.on("data", (d) => { s += d; const m = s.match(/127\.0\.0\.1:(\d+)/); if (m) ok(m[1]); }); });
    let alvo; for (let i = 0; i < 50 && !alvo; i++) { alvo = (await (await fetch(`http://127.0.0.1:${porta}/json`)).json()).find((x) => x.type === "page"); await dormir(50); }
    const ws = new WebSocket(alvo.webSocketDebuggerUrl); await new Promise((ok) => (ws.onopen = ok)); let n = 0; const esperas = new Map();
    ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) { esperas.get(m.id)?.(m); esperas.delete(m.id); } };
    const c = (method, params = {}) => new Promise((ok) => { esperas.set(++n, ok); ws.send(JSON.stringify({ id: n, method, params })); });
    for (const [m, x] of antes) { const r = await c(m, x); if (r.error) console.log("  erro", m, r.error.message); }
    const js = async (expression) => (await c("Runtime.evaluate", { expression, returnByValue: true })).result?.result?.value;
    await js(`document.body.style.height = "900px"; window.o = ""; { const gastar = () => { const t = performance.now(); while (performance.now() - t < 30); }; addEventListener("pointermove", () => { o += "m"; gastar(); }); const f = () => { o += "q"; gastar(); requestAnimationFrame(f); }; f(); } 1`);
    for (const [m, x] of depois) await c(m, x);
    const r = []; for (let i = 0; i < 125; i++) { r.push(c("Input.dispatchMouseEvent", { type: "mouseMoved", x: 100 + i, y: 100, button: "none", buttons: 0 })); await dormir(8); } await Promise.all(r);
    const o = await js("o"), maior = Math.max(...o.split("q").map((x) => x.length)); console.log(`${nome} | mais movimentos seguidos sem quadro: ${maior} | ${o}`); ws.close();
  } finally { p.kill(); await new Promise((k) => p.once("exit", k)); rmSync(perfil, { recursive: true, force: true, maxRetries: 5 }); }
}
const casos = { "cru": [[], []], "Page.enable": [[], [["Page.enable"]]], "Runtime.enable": [[], [["Runtime.enable"]]], "Debugger.enable": [[], [["Debugger.enable"]]], "Emulation.setFocusEmulationEnabled": [[], [["Emulation.setFocusEmulationEnabled", { enabled: true }]]], "Emulation.setDeviceMetricsOverride": [[], [["Emulation.setDeviceMetricsOverride", { width: 1200, height: 900, deviceScaleFactor: 1, mobile: false }]]], "setCPUThrottlingRate 1": [[], [["Emulation.setCPUThrottlingRate", { rate: 1 }]]], "sem alinhar pela opção": [["--disable-blink-features=x"], []] };
const quais = process.argv[2] ? process.argv[2].split(",") : Object.keys(casos);
for (const k of quais) await rodar(k, [...(process.env.HEADLESS_NOVO ? ["--headless=new"] : []), ...casos[k][0]], casos[k][1]);
