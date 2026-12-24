// Q161: a MESMA página mínima de alinhado.mjs, com o mouse vindo de dentro do Chrome (gpuBenchmarking), com e sem uma sessão do DevTools ligada à página.
// uso: CHROMIUM=… node bancada/q161/sem-inspetor.mjs
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
const dormir = (ms) => new Promise((k) => setTimeout(k, ms));
const PAGINA = `<!doctype html><body style="height:900px;margin:0"><script>
let o = ""; const gastar = () => { const t = performance.now(); while (performance.now() - t < 30); };
addEventListener("pointermove", () => { o += "m"; gastar(); }); const f = () => { o += "q"; gastar(); requestAnimationFrame(f); }; f();
setTimeout(() => {
  const g = window.chrome && chrome.gpuBenchmarking; if (!g) return fetch("/fim?sem-gpuBenchmarking");
  const acoes = [{ name: "pointerMove", x: 100, y: 100 }]; for (let i = 0; i < 120; i++) acoes.push({ name: "pointerMove", x: 101 + i, y: 100 + (i % 7) });
  o = ""; g.pointerActionSequence([{ source: "mouse", actions: acoes }], () => fetch("/fim?" + o));
}, 1500);
</script>`;
async function rodar(sessao) {
  let fim; const pronto = new Promise((ok) => (fim = ok));
  const s = createServer((q, r) => { if (q.url.startsWith("/fim")) { fim(q.url.slice(5)); r.end(); } else r.writeHead(200, { "Content-Type": "text/html" }).end(PAGINA); }); await new Promise((ok) => s.listen(0, "127.0.0.1", ok));
  const perfil = mkdtempSync(join(tmpdir(), "q161-")), p = spawn(process.env.CHROMIUM, [...(process.env.HEADLESS_NOVO ? ["--headless=new"] : []), "--enable-gpu-benchmarking", "--remote-debugging-port=0", `--user-data-dir=${perfil}`, "--no-first-run", "--window-size=1200,900", `http://127.0.0.1:${s.address().port}/`], { stdio: ["ignore", "ignore", "pipe"] });
  let ws;
  try {
    if (sessao) { const porta = await new Promise((ok) => { let t = ""; p.stderr.on("data", (d) => { t += d; const m = t.match(/127\.0\.0\.1:(\d+)/); if (m) ok(m[1]); }); }); await dormir(400); const alvo = (await (await fetch(`http://127.0.0.1:${porta}/json`)).json()).find((x) => x.type === "page"); ws = new WebSocket(alvo.webSocketDebuggerUrl); await new Promise((ok) => (ws.onopen = ok)); if (sessao === "comando") ws.send(JSON.stringify({ id: 1, method: "Runtime.evaluate", params: { expression: "1" } })); }
    else p.stderr.resume();
    const o = await Promise.race([pronto, dormir(25000).then(() => "NÃO TERMINOU")]);
    console.log(`sessão do DevTools: ${sessao || "nenhuma"} | movimentos ${o.split("m").length - 1} | mais seguidos sem quadro: ${Math.max(...o.split("q").map((x) => x.length))} | ${o}`);
  } finally { ws?.close(); p.kill(); await new Promise((k) => p.once("exit", k)); s.closeAllConnections(); s.close(); rmSync(perfil, { recursive: true, force: true, maxRetries: 5 }); }
}
for (const x of [null, "ligada", "comando", null]) await rodar(x);
