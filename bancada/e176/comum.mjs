// Utilitários comuns da E176: servidor local, Chrome headless BelowNormal,
// guarda de horário (silêncio 05h45–08h15 Brasília), guarda de jogo e carga alheia (<= 25%).
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { createServer } from "node:http";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { BASE, git, montarFontes } from "./variantes.mjs";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".woff2": "font/woff2",
  ".svg": "image/svg+xml",
  ".png": "image/png",
};

export function horaBrasilia(d = new Date()) {
  const b = new Date(d.getTime() - 3 * 3600 * 1000);
  return {
    texto: b.toISOString().slice(11, 19),
    minutos: b.getUTCHours() * 60 + b.getUTCMinutes() + b.getUTCSeconds() / 60,
  };
}

// Janela de silêncio: 05h45 às 08h15 (Brasília). Paramos em 05h38 por margem.
export function emSilencio(margemMin = 7) {
  const { minutos, texto } = horaBrasilia();
  const ini = 5 * 60 + 45 - margemMin;
  const fim = 8 * 60 + 15;
  return { bloqueado: minutos >= ini && minutos < fim, texto };
}

export function exigirForaDoSilencio() {
  const s = emSilencio();
  if (s.bloqueado) throw new Error(`JANELA_SILENCIO: agora são ${s.texto} (Brasília). Parando.`);
}

export function lerCpuSistema() {
  return os.cpus().reduce(
    (s, c) => {
      const t = c.times.user + c.times.nice + c.times.sys + c.times.idle + c.times.irq;
      return [s[0] + t - c.times.idle, s[1] + t];
    },
    [0, 0]
  );
}

export function usoCpuPct(a, b) {
  return +(100 * (b[0] - a[0]) / Math.max(1, b[1] - a[1])).toFixed(2);
}

export async function medirCpuAlheia(ms = 1500) {
  const a = lerCpuSistema();
  await new Promise((ok) => setTimeout(ok, ms));
  const b = lerCpuSistema();
  return usoCpuPct(a, b);
}

// Tempo total de CPU (segundos, kernel + user) consumido pela árvore de processos do PID dado.
export function cpuArvoreSegs(rootPid) {
  if (!rootPid) return 0;
  try {
    const cmd = `$r=${Number(rootPid)};$all=@(Get-CimInstance Win32_Process | Select-Object ProcessId,ParentProcessId,KernelModeTime,UserModeTime);$s=[System.Collections.Generic.HashSet[int]]::new();[void]$s.Add($r);do{$m=$false;foreach($p in $all){if($s.Contains([int]$p.ParentProcessId) -and $s.Add([int]$p.ProcessId)){$m=$true}}}while($m);$t=0.0;foreach($p in $all){if($s.Contains([int]$p.ProcessId)){$t+=([double]$p.KernelModeTime+[double]$p.UserModeTime)/1e7}};[Console]::Write($t.ToString('F4',[Globalization.CultureInfo]::InvariantCulture))`;
    const out = execFileSync("pwsh", ["-NoProfile", "-NonInteractive", "-Command", cmd], {
      encoding: "utf8",
      windowsHide: true,
      timeout: 10000,
    }).trim();
    const v = Number(out);
    return Number.isFinite(v) ? v : 0;
  } catch {
    return 0;
  }
}

export function jogoAberto() {
  // Checagem rápida (sem janela) de Roblox ativo (>500 MB) ou jogos pesados
  try {
    const out = execFileSync(
      "pwsh",
      [
        "-NoProfile",
        "-NonInteractive",
        "-Command",
        "Get-Process -ErrorAction SilentlyContinue | Where-Object { ($_.Name -eq 'RobloxPlayerBeta' -and $_.WorkingSet64 -gt 500MB) -or ($_.Name -match '^(VALORANT|League of Legends|cs2|dota2|FortniteClient|GenshinImpact|eldenring|Cyberpunk2077|helldivers2|Overwatch)$') } | Select-Object -ExpandProperty Name",
      ],
      { encoding: "utf8", windowsHide: true, timeout: 10000 }
    ).trim();
    return out ? out.split(/\r?\n/).filter(Boolean) : [];
  } catch {
    return [];
  }
}

export async function esperarMaquinaQuieta(limitePct = 25, maxEsperaMs = 120000) {
  const t0 = Date.now();
  while (true) {
    exigirForaDoSilencio();
    const jogos = jogoAberto();
    if (jogos.length) throw new Error(`JOGO_ABERTO: ${jogos.join(", ")}`);
    const cpu = await medirCpuAlheia(1500);
    if (cpu <= limitePct) return cpu;
    if (Date.now() - t0 >= maxEsperaMs) return cpu;
    await new Promise((ok) => setTimeout(ok, 3000));
  }
}

export function acharPlaywright() {
  if (process.env.PLAYWRIGHT_CORE && existsSync(process.env.PLAYWRIGHT_CORE)) return process.env.PLAYWRIGHT_CORE;
  const conhecido = "C:/Users/mbenl/AppData/Local/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core/index.mjs";
  if (existsSync(conhecido)) return conhecido;
  const npx = path.join(process.env.LOCALAPPDATA || "", "npm-cache", "_npx");
  for (const d of existsSync(npx) ? readdirSync(npx) : []) {
    const f = path.join(npx, d, "node_modules/playwright-core/index.mjs");
    if (existsSync(f)) return f;
  }
  throw new Error("playwright-core não encontrado");
}

export function acharChrome() {
  const cands = [
    process.env.CHROMIUM,
    process.env.CHROME,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
  ];
  const achado = cands.find((c) => c && existsSync(c));
  if (!achado) throw new Error("Chrome não encontrado");
  return achado;
}

// Cria um mapa de arquivos prontos para servir a partir de um spec:
// spec pode ser: { tipo: "variante", opcoes: { texturas, atlas, miniaturas } }
// ou { tipo: "ref", ref: "<git-ref>" }
// ou { tipo: "arquivos", base: "<git-ref>", overrides: { "desenho.js": "..." } }
export function carregarLado(spec, transformadores = {}) {
  const refBase = spec.tipo === "ref" ? spec.ref : spec.base || BASE;
  const lista = git("ls-tree", "-r", "--full-tree", "--name-only", refBase)
    .toString("utf8")
    .split(/\r?\n/)
    .filter((n) => /\.(html|js|mjs|css|woff2?|svg|png)$/.test(n) && !n.startsWith("bancada/"));

  const overrides = {};
  if (spec.tipo === "variante") {
    const f = montarFontes(spec.opcoes);
    overrides["desenho.js"] = f.desenho;
    overrides["editor.js"] = f.editor;
  } else if (spec.tipo === "arquivos") {
    Object.assign(overrides, spec.overrides || {});
  }

  const mapa = new Map();
  for (const nome of lista) {
    let buf = nome in overrides ? Buffer.from(overrides[nome], "utf8") : git("show", `${refBase}:${nome}`);
    if (transformadores[nome]) {
      buf = Buffer.from(transformadores[nome](buf.toString("utf8"), spec), "utf8");
    }
    mapa.set(nome, buf);
  }
  return mapa;
}

export async function servirLados(ladosMapa) {
  const srv = createServer((req, res) => {
    const u = new URL(req.url, "http://127.0.0.1");
    const [lado, ...resto] = decodeURIComponent(u.pathname).slice(1).split("/");
    const nome = resto.join("/");
    const mapa = ladosMapa[lado];
    const corpo = mapa?.get(nome);
    if (!corpo) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, {
      "Content-Type": MIME[path.extname(nome)] || "application/octet-stream",
      "Cross-Origin-Opener-Policy": "same-origin",
      "Cross-Origin-Embedder-Policy": "require-corp",
      "Cache-Control": "no-store",
    });
    res.end(corpo);
  });
  await new Promise((ok, err) => srv.once("error", err).listen(0, "127.0.0.1", ok));
  return {
    origem: `http://127.0.0.1:${srv.address().port}`,
    fechar: () =>
      new Promise((ok) => {
        srv.closeAllConnections();
        srv.close(ok);
      }),
  };
}

let playwrightMod = null;
export async function abrirChrome(motor = "placa") {
  assert(["placa", "software"].includes(motor), `motor inválido: ${motor}`);
  os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);
  if (!playwrightMod) playwrightMod = await import(pathToFileURL(acharPlaywright()).href);
  const b = await playwrightMod.chromium.launch({
    headless: true,
    executablePath: acharChrome(),
    args: [
      "--mute-audio",
      "--disable-background-timer-throttling",
      "--disable-renderer-backgrounding",
      ...(motor === "placa"
        ? ["--enable-gpu", "--ignore-gpu-blocklist"]
        : ["--disable-gpu", "--disable-accelerated-2d-canvas", "--disable-gpu-rasterization"]),
    ],
  });
  try {
    const cdp = await b.newBrowserCDPSession();
    const { gpu } = await cdp.send("SystemInfo.getInfo");
    await cdp.detach();
    const canvas = gpu.featureStatus?.["2d_canvas"] || "";
    const renderer = gpu.auxAttributes?.glRenderer || "";
    if (motor === "placa" && !/^enabled/.test(canvas)) {
      throw new Error(`esperava placa (enabled), veio canvas=${canvas}, renderer=${renderer}`);
    }
    if (motor === "software" && canvas !== "disabled_software") {
      throw new Error(`esperava software (disabled_software), veio canvas=${canvas}, renderer=${renderer}`);
    }
    return { b, info: { chrome: b.version(), motor, canvas, renderer } };
  } catch (e) {
    await b.close();
    throw e;
  }
}

export function mediana(v) {
  const s = [...v].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export function pct(v, p) {
  const s = [...v].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.max(0, Math.ceil(p * s.length) - 1))];
}
