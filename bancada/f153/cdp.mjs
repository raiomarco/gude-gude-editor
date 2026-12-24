// Chrome sem janela pelo protocolo de depuração, com perfil novo por tomada. Sem dependências.
import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { homedir, tmpdir, loadavg } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";

export const CHROME = process.env.CHROME ||
  join(homedir(), "Library/Caches/ms-playwright/chromium-1255/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing");
export const carga = () => loadavg().map((x) => +x.toFixed(2));
export const naTomada = () => /AC Power/.test(execFileSync("pmset", ["-g", "batt"], { encoding: "utf8" }));
export const mediana = (v) => { const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
export const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms));

export async function abrirChrome(extras = []) {
  const perfil = await mkdtemp(join(tmpdir(), "gude-f153-"));
  const proc = spawn(CHROME, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${perfil}`, "--no-first-run",
    "--no-default-browser-check", "--disable-extensions", "--disable-component-update", "--disable-background-networking", "--disable-sync",
    "--use-mock-keychain", "--password-store=basic", "--mute-audio", "--window-size=1280,720", ...extras, "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
  const saiu = new Promise((ok) => proc.once("exit", ok));
  const endereco = await new Promise((ok, erro) => {
    let texto = "";
    const prazo = setTimeout(() => erro(Error("Chrome não abriu: " + texto.slice(-500))), 20000);
    proc.stderr.on("data", (d) => { texto += d; const m = texto.match(/DevTools listening on (ws:\S+)/); if (m) { clearTimeout(prazo); ok(m[1]); } });
    proc.once("error", erro);
  });
  const ws = new WebSocket(endereco);
  await new Promise((ok, erro) => { ws.onopen = ok; ws.onerror = erro; });
  let n = 0;
  const espera = new Map(), ouvintes = [];
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id) { const e = espera.get(d.id); espera.delete(d.id); d.error ? e.erro(Error(e.metodo + ": " + d.error.message)) : e.ok(d.result); }
    else for (const f of ouvintes) f(d);
  };
  const mandar = (metodo, params = {}, sessionId) => new Promise((ok, erro) => {
    espera.set(++n, { ok, erro, metodo }); ws.send(JSON.stringify({ id: n, method: metodo, params, sessionId }));
  });
  const { targetInfos } = await mandar("Target.getTargets");
  const { sessionId } = await mandar("Target.attachToTarget", { targetId: targetInfos.find((t) => t.type === "page").targetId, flatten: true });
  const pagina = (metodo, params) => mandar(metodo, params, sessionId);
  const avaliar = async (expression) => {
    const r = await pagina("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  const erros = [];
  ouvintes.push((d) => { if (d.method === "Runtime.exceptionThrown") erros.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); });
  await pagina("Page.enable"); await pagina("Runtime.enable");
  return { pagina, avaliar, erros, pid: proc.pid,
    versao: (await mandar("Browser.getVersion")).product,
    async fechar() {
      mandar("Browser.close").catch(() => {});
      await Promise.race([saiu, dormir(5000).then(() => proc.kill("SIGKILL"))]);
      ws.close();
      await rm(perfil, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    } };
}
