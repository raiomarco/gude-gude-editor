import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";

function localizar(variavel, nome, opcoes) {
  const caminho = process.env[variavel] || opcoes.find(p => p && existsSync(p));
  if (!caminho || !existsSync(caminho)) throw new Error(`${nome} não encontrado. Defina ${variavel} com o caminho do arquivo.`);
  return caminho;
}

export const CHROME = localizar("GUDE_CHROME", "Chrome", [
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome-stable", "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser",
]);

function instalado() {
  try { return createRequire(import.meta.url).resolve("playwright-core"); }
  catch { return null; }
}

export const PLAYWRIGHT = localizar("GUDE_PLAYWRIGHT", "playwright-core", [
  instalado(),
  join(homedir(), ".local/share/busbar-mcp/node_modules/playwright-core/index.mjs"),
  join(homedir(), ".bun/install/cache/playwright-core/1.66.1@@@1/index.mjs"),
]);
