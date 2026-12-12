import { createServer } from "node:http";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { spawn } from "node:child_process";

const raiz = process.argv[2];
const pasta = join(raiz, "bancada295/bancada");
const bancada = join(pasta, "diagnostico-r6b3.mjs");
const fonte = readFileSync(join(pasta, "diagnostico.mjs"), "utf8");
writeFileSync(bancada, fonte.replace("const navegador = await chromium.launch({",
  'const navegador = await chromium.launch({ headless: false,').replace('args: ["--enable-gpu"',
  'args: ["--ozone-platform=x11", "--enable-gpu"').replace("    await pagina.close();",
  '    await pagina.context().unrouteAll({ behavior: "ignoreErrors" });\n    await pagina.context().close();'));
const refs = { base: "b340a53", diag: "v295/diagnostico-testar", worker: "v295/worker-testar-a4" };
const cache = new Map();
const tipos = { js: "text/javascript", html: "text/html", json: "application/json", svg: "image/svg+xml", woff2: "font/woff2" };
const server = createServer((req, res) => {
  const url = new URL(req.url, "http://localhost").pathname;
  const [, alvo, ...partes] = url.split("/");
  const nome = partes.join("/");
  try {
    if (!Object.hasOwn(refs, alvo) || !/^[\w./-]+$/.test(nome) || partes.includes("..")) throw Error("Rota desconhecida");
    if (!cache.has(url)) cache.set(url, execFileSync("git", ["show", refs[alvo] + ":" + nome],
      { stdio: ["ignore", "pipe", "ignore"], maxBuffer: 8 * 1024 * 1024 }));
    res.setHeader("Content-Type", tipos[nome.split(".").at(-1)] ?? "application/octet-stream").end(cache.get(url));
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise(ok => server.listen(0, "127.0.0.1", ok));
const origem = "http://127.0.0.1:" + server.address().port;
try {
  const filho = spawn(process.execPath, [bancada, origem + "/base/index.html", origem + "/diag/index.html"], {
    stdio: "inherit",
    env: { ...process.env, CHROMIUM: process.env.R5_LAUNCHER ?? "/usr/bin/chromium",
      PLAYWRIGHT_MODULE: join(homedir(), ".cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core") },
  });
  process.exitCode = await new Promise((ok, falhar) => {
    filho.once("error", falhar);
    filho.once("exit", code => ok(code ?? 1));
  });
} finally {
  server.close();
}
