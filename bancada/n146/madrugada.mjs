// N146 na madrugada: espera a hora e o fim do condutor da janela, entra na fila do arc, roda os controles, julga, e só então mede. Quem lança é o madrugada.ps1.
// A decisão (conduzir) recebe um «mundo» (relógio, fila, condutor, blocos): o teste-madrugada.mjs usa um de mentira; o ensaio, o de verdade com blocos falsos.
// - Nenhum bloco passa de ate − 2 min. A fila é liberada em qualquer saída daqui, e de novo pelo cmd que chama este node, mesmo se ele for morto.
// - Controle reprovado: não mede nada. Estado, montagem ou placa errada numa frente: larga essa frente. Outro erro: mais uma tentativa e pula a célula.
// - Rodada com mais de 25% de CPU alheia não conta e é refeita. Nunca vira indício.
import { spawn } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { resumir, rodadas } from "./contas.mjs";
const MIN = 60000, SEG = 1000;
export const hora = (t) => new Date(t - 180 * MIN).toISOString().slice(11, 19);   // (Brasília)
const cel = (frente, pista, cpu = 4) => ({ id: `${frente} ${pista} CPU ${cpu}x`, frente, pista, cpu, rodadas: 8, arquivo: frente === "F145" ? "f145.jsonl" : "tempo.jsonl" });
export const CELULAS = [cel("F147", "cima1"), cel("F147", "cima1", 1), cel("F146", "cima1"), cel("F146", "tudo-caro"), cel("F146", "canhoes-198"), cel("F147", "tudo-caro"), cel("F147", "canhoes-198"), cel("F145", "maratona"), cel("F145", "tudo-caro"), cel("F145", "longa")];
const controle = (tipo, n, vez = "") => ({ id: `controle ${tipo}${vez && " " + vez}`, controle: tipo, rodadas: n, arquivo: `${tipo}${vez && "-" + vez}.jsonl`, ids: ["F146", "F147"].map((f) => `${f}-${tipo} cima1 CPU 4x`) });
const ids = (c) => c.ids || [c.id];
export const completa = (c, linhas) => { const r = rodadas(linhas); return ids(c).every((id) => Array.from({ length: c.rodadas }, (_, k) => k + 1).every((n) => r.has(`${id}|${n}`))); };
// Seção 2 do RODAR.md. Devolve o motivo da reprovação, ou null.
const PRINCIPAL = /evento \(ms\)$|até o quadro \(ms\)$/;
export function julgarIgual(linhas) {
  const r = resumir(linhas, 4), ruim = r.filter((x) => x.veredito === "GANHO" || (x.veredito === "PIORA" && PRINCIPAL.test(x.metrica)));
  if (r.filter((x) => PRINCIPAL.test(x.metrica)).length !== 7) return "faltam métricas no controle igual";
  return ruim.length ? "o controle igual acusou " + ruim.map((x) => `${x.veredito} em ${x.metrica}`).join(", ") : null;
}
export function julgarAtraso(linhas) {
  const r = resumir(linhas, 2).filter((x) => PRINCIPAL.test(x.metrica)); if (r.length !== 7) return "faltam métricas no controle atraso";
  const cegas = r.filter((x) => x.veredito !== "PIORA"); return cegas.length ? "o controle atraso não acusou piora em " + cegas.map((x) => x.metrica).join(", ") : null;
}
class Parar extends Error {}
export async function conduzir(m, { de, ate, igualVezes = 1, celulas = CELULAS, reserva = 10 }) {
  const limite = ate - 2 * MIN, situacao = {}; let fim = "ERRO", ultimo = "";
  const avisar = (t) => { if (t !== ultimo) m.anotar(ultimo = t); };   // (motivo de espera repetido: uma linha só)
  const tempo = () => { if (m.agora() >= limite) throw new Parar("PRAZO: chegou a hora de parar"); };
  async function rodar(c) {
    let erros = 0;
    while (!completa(c, m.linhas(c.arquivo))) {
      tempo();
      const { codigo, texto } = await m.bloco(c, Math.min(limite, m.agora() + 4 * MIN));
      if (codigo === 2 || ![-3, -1, 0, 1, 3, 4].includes(codigo)) {
        const grave = /ESTADO DIFERENTE|SETAS DIFERENTE|montagens inesperadas|placa errada/.exec(texto)?.[0]; situacao[c.id] = `ERRO: ${grave || texto.slice(-200)}`; avisar(`${c.id}: ${situacao[c.id]}`);
        if (grave || ++erros >= 2) return grave ? "grave" : "erro";
        await m.dormir(5 * SEG);
      } else if (codigo === -3) { avisar(`${c.id}: esperando, ${texto || "jogo ou tela cheia"}`); await m.dormir(MIN); }
      else if (codigo === 3) { avisar(`${c.id}: esperando, CPU dos outros acima de 25%`); await m.dormir(20 * SEG); }
      else { ultimo = ""; m.anotar(`${c.id}: bloco com saída ${codigo}, ${ids(c).map((id) => [...rodadas(m.linhas(c.arquivo)).keys()].filter((k) => k.startsWith(id + "|")).length).join("+")} rodadas válidas`); }
    }
    situacao[c.id] = "completa"; m.anotar(`${c.id}: COMPLETA`); return "ok";
  }
  try {
    if (m.agora() < de) { m.anotar(`esperando até ${hora(de)}`); while (m.agora() < de) await m.dormir(Math.min(MIN, de - m.agora())); }
    for (let v; (v = await m.condutor());) { tempo(); avisar(`esperando o condutor da janela: ${v}`); await m.dormir(30 * SEG); }
    m.anotar("condutor da janela terminado");
    for (;;) {
      tempo(); const sobra = Math.floor((limite - m.agora()) / MIN) - reserva; if (sobra < 0) throw new Parar("PRAZO: a fila não liberou a tempo");
      const c = await m.entrar(Math.ceil((ate - m.agora()) / MIN), sobra); if (c === 0) break;
      avisar(`a fila não deixou entrar (saída ${c})`); await m.dormir(30 * SEG);
    }
    m.anotar("ENTROU na fila do arc"); ultimo = "";
    let motivo;
    for (let v = 1; v <= igualVezes; v++) {
      const c = controle("igual", 4, v > 1 ? String(v) : ""); if ((await rodar(c)) !== "ok") throw new Parar("CONTROLE COM ERRO: igual. Nada foi medido");
      motivo = julgarIgual(m.linhas(c.arquivo)); situacao[c.id] = motivo ? "REPROVADO: " + motivo : "passou"; m.anotar(`${c.id}: ${situacao[c.id]}`); if (!motivo) break;
    }
    if (motivo) throw new Parar("CONTROLE REPROVADO: " + motivo + ". Nada foi medido");
    const a = controle("atraso", 2); if ((await rodar(a)) !== "ok") throw new Parar("CONTROLE COM ERRO: atraso. Nada foi medido");
    motivo = julgarAtraso(m.linhas(a.arquivo)); situacao[a.id] = motivo ? "REPROVADO: " + motivo : "passou"; m.anotar(`${a.id}: ${situacao[a.id]}`); if (motivo) throw new Parar("CONTROLE REPROVADO: " + motivo + ". Nada foi medido");
    const largadas = new Set(); let falhou = false;
    for (const c of celulas) { if (largadas.has(c.frente)) { situacao[c.id] = "não medida: a frente parou por erro"; continue; } const r = await rodar(c); if (r !== "ok") falhou = true; if (r === "grave") largadas.add(c.frente); m.resumo(situacao, "em andamento"); }
    fim = falhou ? "TERMINOU COM ERRO em alguma célula" : "COMPLETO";
  } catch (e) { fim = e instanceof Parar ? e.message : "ERRO do lançador: " + (e.stack || e); }
  finally {
    let sair; try { sair = await m.sair(); } catch (e) { sair = String(e); } m.anotar(`saiu da fila: ${sair}`);
    m.anotar("FIM: " + fim); m.resumo(situacao, fim); await m.guardar();
  }
  return { fim, situacao };
}
// A tabela do brief
export function escreverResumo(situacao, fim, ler, celulas = CELULAS) {
  const f = (x) => (x == null ? "?" : x.toFixed(2)), NOME = { GANHO: "GANHO", PIORA: "PIORA", "sem ganho": "ruído ou sem ganho pela regra", incompleta: "incompleta" }, l = [`# N146 na madrugada, no arc`, "", `**${fim}**`, "", "A leitura e a decisão ficam para a liderança. Regra: `RODAR.md`, sem mudança. Tempos em ms, menos «quadros perdidos». Diferença positiva = a candidata é mais rápida.", ""];
  l.push("## Controles", "", ...(Object.entries(situacao).filter(([k]) => k.startsWith("controle")).map(([k, v]) => `- ${k}: ${v}`)), "");
  const pioras = [], faltou = [];
  for (const frente of ["F147", "F146", "F145"]) {
    l.push(`## ${frente}`, "", "| Pista | CPU | Ação | Base | Candidata | Diferença | Ruído | A favor | Acima do ruído | Inválidas | Veredito |", "|---|---|---|---:|---:|---:|---:|---:|---:|---:|---|");
    for (const c of celulas.filter((x) => x.frente === frente)) {
      const linhas = ler(c.arquivo).filter((x) => x.celula === c.id), boas = rodadas(linhas), tentativas = new Set(linhas.map((x) => `${x.rodada}|${x.tentativa}`)).size, r = resumir(linhas, 8);
      if (!completa(c, linhas)) faltou.push(`${c.id}: ${boas.size} de 8 rodadas válidas${situacao[c.id] ? ` (${situacao[c.id]})` : ""}`);
      for (const x of r) { l.push(`| ${c.pista} | ${c.cpu}× | ${x.metrica} | ${f(x.base)} | ${f(x.candidata)} | ${f(x.diferenca)} | ${f(x.ruido)} | ${x.favoraveis} de ${x.n} | ${x.acima} | ${tentativas - boas.size} | ${NOME[x.veredito]}${x.regime ? `; encontros diferentes em ${x.regime}` : ""} |`); if (x.veredito === "PIORA") pioras.push(`${c.id}, ${x.metrica}: ${f(x.base)} → ${f(x.candidata)} (ruído ${f(x.ruido)}, ${x.n} rodadas)`); }
      if (!r.length) l.push(`| ${c.pista} | ${c.cpu}× | sem rodada válida | | | | | 0 | | ${tentativas} | não medida |`);
    }
    l.push("");
  }
  l.push("## Pioras acima do ruído", "", ...(pioras.length ? pioras.map((x) => "- " + x) : ["- nenhuma"]), "", "## Incompleto ou não medido", "", ...(faltou.length ? faltou.map((x) => "- " + x) : ["- nada"]), "- F145: o roteiro mede só o cálculo das setas; o arrasto de grupo não é medido por ele", "");
  return l.join("\n");
}
// ---- o mundo de verdade
const AQUI = path.dirname(fileURLToPath(import.meta.url)), RAIZ = path.resolve(AQUI, "../..");
const rodarProcesso = (exe, args, { prazo, cwd = RAIZ, env = process.env } = {}) => new Promise((ok) => {
  const p = spawn(exe, args, { cwd, env, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] }); let s = "", e = "";
  p.stdout.on("data", (x) => (s += x)); p.stderr.on("data", (x) => (e += x)); const t = prazo && setTimeout(() => p.kill(), prazo);   // (só o filho que este node abriu)
  p.on("error", (x) => ok({ codigo: 999, s, e: String(x) })); p.on("close", (c) => { clearTimeout(t); ok({ codigo: c ?? 998, s, e }); });
});
// O condutor (o PID combinado, ou outro que alguém tenha lançado), os lotes dele e os Chromes das pastas dele
const BUSCA = `$p=@(Get-CimInstance Win32_Process); $a=@($p | Where-Object { ($_.Name -eq 'node.exe' -and $_.CommandLine -match 'janela-2412[\\\\/]condutor\\.mjs') -or ($_.Name -eq 'pwsh.exe' -and $_.CommandLine -match '(f14\\d[a-z]?-navegador|f143b[\\\\/]navegador)[\\\\/]lote\\.ps1') -or ($_.Name -eq 'chrome.exe' -and $_.CommandLine -match 'gude-f14') }); "total=$($p.Count)"; $a | ForEach-Object { "$($_.ProcessId) $($_.Name)" }`;
function mundo(o, dados, temp) {
  const thread = o.ensaio ? "m147-ensaio" : "m147", ssh = (cmd, prazo) => rodarProcesso("ssh", ["-o", "BatchMode=yes", "-o", "ConnectTimeout=15", "-o", "ServerAliveInterval=30", "surge", cmd], { prazo });
  const linhas = (a) => { const f = path.join(dados, a); return existsSync(f) ? readFileSync(f, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)) : []; }; let n = 0;
  return {
    agora: Date.now, dormir: (ms) => new Promise((ok) => setTimeout(ok, o.ensaio ? Math.min(ms, 1000) : ms)), linhas,
    anotar: (t) => { const x = `${hora(Date.now())} ${t}`; console.log(x); appendFileSync(path.join(dados, "madrugada.log"), x + "\n"); },
    condutor: async () => { if (o.ensaio && o.ensaio !== "condutor") return null; const r = await rodarProcesso("pwsh", ["-NoProfile", "-NonInteractive", "-Command", BUSCA], { prazo: 60000 }), l = r.s.trim().split(/\r?\n/); if (r.codigo || !/^total=\d{2,}/.test(l[0])) return "não consegui listar os processos"; return l.slice(1).join(", ") || null; },
    entrar: async (min, esperar) => (await ssh(o.ensaio ? "exit " + (o.ensaio === "fila" ? 3 : 0) : `~/busbar/bin/carga-arc entrar --lideranca GUDE --thread ${thread} --min ${min} --descricao 'tempo no Chrome F145-F147' --esperar ${esperar}`, (esperar + 1) * MIN)).codigo,
    sair: async () => { for (let k = 1; ; k++) { const r = await ssh(`~/busbar/bin/carga-arc sair --thread ${thread}`, 30000); if (r.codigo === 0 || k === 3) return `saída ${r.codigo} ${(r.s + r.e).trim().slice(0, 100)}`; await new Promise((ok) => setTimeout(ok, 5000)); } },
    bloco: async (c, ateQuando) => {
      const reg = path.join(dados, `bloco-${String(++n).padStart(3, "0")}`), saida = path.join(dados, c.arquivo), trava = ["--alheia-max", "25", "--esperar", "1", "--minutos", "1.8"];
      const args = o.ensaio ? [path.join(AQUI, "bloco-falso.mjs"), saida, o.ensaio, JSON.stringify(c)] : c.frente === "F145" ? [path.join(AQUI, "f145-arc.mjs"), saida, "--pistas", c.pista, ...trava]
        : [path.join(AQUI, "tempo.mjs"), saida, ...(c.controle ? ["--controle", c.controle, "--pistas", "cima1", "--rodadas", String(c.rodadas)] : ["--frentes", c.frente, "--pistas", c.pista, "--cpu", String(c.cpu)]), ...trava];
      writeFileSync(reg + ".pedido.json", JSON.stringify(args));
      const r = await rodarProcesso("pwsh", ["-NoProfile", "-NonInteractive", "-File", path.join(AQUI, "bloco-arc.ps1"), "-Registro", reg, "-Limite", new Date(ateQuando).toISOString(), "-Pai", String(process.pid)], { prazo: ateQuando - Date.now() + 25000,
        env: { ...process.env, TEMP: temp, TMP: temp, ARGS_DO_CHROME: "", CHROMIUM: "C:/Program Files/Google/Chrome/Application/chrome.exe", PLAYWRIGHT_CORE: "C:/Users/mbenl/AppData/Local/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core/index.mjs" } });
      const f = reg + ".carga.json", j = existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : { codigo: 997 }, ler = (x) => (existsSync(reg + x) ? readFileSync(reg + x, "utf8") : "");
      return { codigo: j.codigo, texto: j.codigo === -3 ? j.jogo : (ler(".out.log") + ler(".err.log") + (j.codigo === 997 ? r.e : "")).trim() };
    },
    resumo: (s, fim) => writeFileSync(path.join(dados, "RESUMO.md"), escreverResumo(s, fim, linhas)),
    guardar: async () => {
      try { rmSync(temp, { recursive: true, force: true, maxRetries: 5 }); } catch (e) { console.error("a pasta temporária ficou: " + e.message); }
      if (o.ensaio) return; const git = (...a) => rodarProcesso("git", ["-C", RAIZ, "-c", "core.safecrlf=false", ...a], { prazo: 60000 }), pasta = "bancada/n146/dados-medida-arc";
      await git("add", "--", pasta); const c = await git("commit", "-q", "-m", "n146: medida da madrugada no arc", "-m", "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>", "--", pasta), b = await git("bundle", "create", "C:/Users/mbenl/gude-m147.bundle", "origin/aud/n146.." + (await git("branch", "--show-current")).s.trim());
      if (c.codigo || b.codigo) console.error("commit", c.codigo, c.e, "bundle", b.codigo, b.e);
    },
  };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { values: o } = parseArgs({ options: { de: { type: "string" }, ate: { type: "string" }, ensaio: { type: "string", default: "" }, "igual-vezes": { type: "string", default: "1" } } }), de = Date.parse(o.de), ate = Date.parse(o.ate);
  if (!(ate > de)) throw new Error("diga --de e --ate");
  os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);
  const base = "C:/Users/mbenl/AppData/Local/Temp/", dados = o.ensaio ? `${base}gude-m147-ensaio/${o.ensaio}` : path.join(AQUI, "dados-medida-arc/madrugada"), temp = o.ensaio ? dados + "/temp" : base + "gude-m147";
  mkdirSync(dados, { recursive: true }); mkdirSync(temp, { recursive: true });
  const m = mundo(o, dados, temp); m.anotar(`lançador PID ${process.pid}${o.ensaio ? ", ENSAIO " + o.ensaio : ""}`);
  const { fim } = await conduzir(m, { de, ate, igualVezes: Number(o["igual-vezes"]), reserva: o.ensaio ? 0 : 10 }); process.exit(fim === "COMPLETO" ? 0 : 1);
}
