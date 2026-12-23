// O condutor da janela de 24/12: um lote por vez, na ordem do plano.json, até a hora de parar. Quem lança é o janela.ps1.
// A decisão (escolher, conduzir) não toca em nada: recebe um «mundo» (relógio, fila, processos, arquivos). O teste usa um mundo de mentira.
// - Só começa lote que cabe: agora + o que falta dele + a margem ≤ hora de parar. O que não cabe fica de fora e o próximo que couber entra.
// - Lote interrompido, parcial ou com erro ganha mais uma tentativa: na hora, se outros dependem dele («insistir»); senão, no fim da fila.
// - «PAROU CEDO» no T1 da F143b, ou a regra dela dizendo ARQUIVAR, tira da fila tudo o que falta da F143b.
// - Tudo o que ele sabe está em dados/estado.json: lançar de novo continua de onde parou, e um lote ainda vivo é esperado, não repetido.
// - Nunca encerra processo: cada lote para sozinho na hora limite (-Ate) e só fecha o que abriu.
import { execFile, execFileSync, spawnSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const MIN = 60000, TENTATIVAS = 2;
export const hora = (t) => new Date(t - 180 * MIN).toISOString().slice(11, 19);   // (Brasília, UTC−3 o ano todo)
const de = (estado, id) => (estado.lotes[id] ??= { situacao: "espera", tentativas: 0 });
const acabou = (e) => e.situacao === "feito" || e.tentativas >= TENTATIVAS;

// O próximo lote, ou null. Também diz por que cada um dos outros não entrou.
export function escolher(plano, estado, agora, fim, minutos, giro) {
  const fora = {}, podem = [];
  for (const l of plano.lotes) {
    const e = de(estado, l.id), motivo = e.situacao === "feito" ? "feito" : e.tentativas >= TENTATIVAS ? "duas tentativas sem completar"
      : !plano.frentes[l.frente] ? "frente desligada no plano.json" : estado.arquivadas?.[l.frente] ? "frente arquivada: " + estado.arquivadas[l.frente]
      : l.exige.find((x) => de(estado, x).situacao !== "feito") ? "precisa de " + l.exige.find((x) => de(estado, x).situacao !== "feito")
      : (l.depoisDe || []).find((x) => !acabou(de(estado, x))) ? "espera " + l.depoisDe.find((x) => !acabou(de(estado, x)))
      : l.seGiro && giro() !== l.seGiro ? "só se o giro der " + l.seGiro : null;
    if (motivo) { fora[l.id] = motivo; continue; }
    const m = minutos(l);
    if (agora + (m + plano.margemMin) * MIN > fim) { fora[l.id] = `não cabe: ${m} min`; continue; }
    podem.push({ l, m });
  }
  // (repetição de lote que ninguém espera vai para o fim)
  const melhor = podem.find(({ l }) => l.insistir || !de(estado, l.id).tentativas) || podem[0] || null;
  return { melhor, fora };
}
// O que o .FIM de um lote quer dizer
export function lerResultado(texto) {
  if (texto === null) return { situacao: "interrompido", resumo: "o processo acabou sem escrever o .FIM" };
  const [primeira, ...resto] = texto.trim().split("\n").map((x) => x.trim()), cedo = resto.find((x) => x.startsWith("PAROU CEDO"));
  if (cedo) return { situacao: "feito", resumo: cedo, cedo };
  if (primeira === "OK") return { situacao: "feito", resumo: "OK" };
  return { situacao: resto.some((x) => x.startsWith("PARCIAL")) ? "parcial" : "erro", resumo: resto.filter((x) => !/^de \d|^fila do arc/.test(x)).join("; ") || primeira };
}
export async function conduzir(plano, estado, m, inicio = Date.parse(plano.de), fim = Date.parse(plano.ate)) {
  const anotar = (t) => m.anotar(`${hora(m.agora())} ${t}`), salvar = () => m.salvar(estado);
  if (m.agora() < inicio) { anotar(`esperando até ${hora(inicio)}`); await m.dormir(inicio - m.agora()); }
  let ultimo = "";
  const avisar = (t) => { if (t !== ultimo) anotar(ultimo = t); };   // (motivo de espera repetido: uma linha só)
  while (m.agora() < fim) {
    // 1. havia um lote rodando quando o condutor parou (ou acabou de ser lançado): espera por ele
    const vivo = plano.lotes.find((l) => de(estado, l.id).situacao === "rodando");
    if (vivo) {
      const e = de(estado, vivo.id), r = lerResultado(await m.esperarFim(vivo, e.desde, fim + 3 * MIN));
      e.situacao = r.situacao; e.resumo = r.resumo; e.ate = m.agora(); if (r.situacao !== "feito") e.tentativas++;
      anotar(`${vivo.id}: ${r.situacao.toUpperCase()} (${r.resumo})`);
      const veredito = r.cedo || (vivo.decide && r.situacao === "feito" ? m.decidirInicio() : null);
      if (veredito) { (estado.arquivadas ??= {})[vivo.frente] = veredito; anotar(`${vivo.frente} ARQUIVADA pela regra dela: os outros lotes não rodam`); }
      salvar(); ultimo = ""; continue;
    }
    // 2. escolhe
    const { melhor, fora } = escolher(plano, estado, m.agora(), fim, m.minutos, m.giro);
    if (!melhor) { estado.fora = fora; break; }
    // 3. teste de entrada: jogo, CPU de terceiros, reserva, outro lote vivo
    const impede = m.entrada(); if (impede) { avisar(`esperando: ${impede}`); await m.dormir(MIN); continue; }
    const { l, m: min } = melhor, e = de(estado, l.id), folga = Math.floor((fim - m.agora()) / MIN - min - plano.margemMin);
    Object.assign(e, { situacao: "rodando", desde: m.agora() }); salvar();
    const r = m.lancar(l, Math.max(0, Math.min(5, folga)));
    if (r.ok) { anotar(`${l.id}: COMEÇOU, ~${min} min`); continue; }
    e.situacao = "espera"; if (!r.ocupada) { e.tentativas++; e.resumo = r.texto; } salvar();
    avisar(`${l.id}: ${r.ocupada ? "fila do arc ocupada" : "NÃO COMEÇOU"} (${r.texto})`); await m.dormir(MIN / 2);
  }
  estado.fora = escolher(plano, estado, m.agora(), fim, m.minutos, m.giro).fora; salvar();
  for (const l of plano.lotes) if (de(estado, l.id).situacao !== "feito") anotar(`FICOU DE FORA ${l.id}: ${estado.fora[l.id] || "a janela acabou"}`);
  anotar("FIM do condutor"); return estado;
}

// ---- daqui para baixo, o mundo de verdade
const AQUI = path.dirname(fileURLToPath(import.meta.url)), BANCADA = path.dirname(AQUI), RAIZ = path.dirname(BANCADA), DADOS = path.join(AQUI, "dados");
const F144 = path.join(BANCADA, "f144-navegador"), F143B = path.join(BANCADA, "f143b/navegador");
const pwsh = (...a) => spawnSync("pwsh", ["-NoProfile", "-NonInteractive", ...a], { encoding: "utf8", windowsHide: true, maxBuffer: 1e8 });
const noNode = (dir, ...a) => { const r = spawnSync(process.execPath, a, { cwd: dir, encoding: "utf8", windowsHide: true, maxBuffer: 1e8 }); if (r.status) throw new Error(`${a[0]}: ${r.stderr.slice(-400)}`); return r.stdout; };
const ultimas = (r) => (r.stdout + "\n" + r.stderr).split("\n").map((x) => x.replace(/\x1b\[[0-9;]*m/g, "").trim()).filter(Boolean).slice(-3).join(" | ").slice(0, 400);
// Lotes do GUDE vivos nesta máquina, de qualquer worktree (a mesma busca dos lote.ps1), e outros condutores
const BUSCA = "Get-CimInstance Win32_Process -Filter \"Name='pwsh.exe' OR Name='node.exe'\" | Where-Object { ($_.Name -eq 'pwsh.exe' -and $_.CommandLine -match '(f14\\d[a-z]?-navegador|f143b[\\\\/]navegador)[\\\\/]lote\\.ps1' -and $_.CommandLine -notmatch '-Iniciar') -or ($_.Name -eq 'node.exe' -and $_.CommandLine -match 'condutor\\.mjs') } | ForEach-Object { \"$($_.ProcessId)`t$($_.Name)`t$($_.CommandLine)\" }";
function lerVivos(r) {
  if (r.status) throw new Error("não consegui listar os processos: " + ultimas(r));
  const l = r.stdout.split("\n").filter((x) => x.trim()).map((x) => { const [pid, nome, linha] = x.split("\t"); return { pid: Number(pid), nome, linha }; });
  return { lotes: l.filter((x) => x.nome === "pwsh.exe"), condutores: l.filter((x) => x.nome === "node.exe" && x.pid !== process.pid) };
}
export const vivos = () => lerVivos(pwsh("-Command", BUSCA));
// A reserva do arc: a fila carga-arc recusa a GUDE se a janela estiver em nome de outra liderança (dona(), no carga-arc)
export function julgarReserva(json, inicio, fim) {
  const j = JSON.parse(json).janelas.filter((x) => x.maquina === "arc" && x.de * 1000 < fim && x.ate * 1000 > inicio), gude = (x) => /^gude(gude(editor)?)?$/.test(x.de_quem.toLowerCase().replace(/[^a-z]/g, "")), alheia = j.find((x) => !gude(x));
  if (alheia) return { impede: `a reserva do arc das ${hora(alheia.de * 1000)} às ${hora(alheia.ate * 1000)} está em nome de «${alheia.de_quem}»: a fila recusa a GUDE (ver JANELA.md, «Antes das 02h00»)` };
  return { impede: null, aviso: j.length ? null : "ninguém reservou o arc nesse horário: outra liderança pode entrar na fila" };
}
const reserva = (inicio, fim) => { const r = spawnSync("ssh", ["-o", "BatchMode=yes", "-o", "ConnectTimeout=15", "surge", "cat ~/liderancas/frota-quieta.json"], { encoding: "utf8", windowsHide: true, timeout: 40000 }); return r.status === 0 ? julgarReserva(r.stdout, inicio, fim) : { impede: "o surge não respondeu por ssh: sem ele não há fila" }; };
// Jogo, tela cheia, GPU e CPU de fora: a régua da F144, em modo de ensaio (mede uma vez e responde, sem esperar)
function regua() {
  const r = spawnSync("pwsh", ["-NoProfile", "-NonInteractive", "-File", path.join(F144, "regua/ambiente.ps1"), "-Raiz", String(process.pid)], { encoding: "utf8", windowsHide: true, timeout: 90000, env: { ...process.env, ARC_ENSAIO: "1", ARC_MOTIVO: "" } });
  if (r.status !== 0) return /JOGO_DETECTADO/.test(r.stderr) ? "jogo aberto, GPU em uso por outro programa ou janela em tela cheia" : "a régua falhou: " + ultimas(r);
  const x = JSON.parse(r.stdout.trim().split("\n").at(-1));
  if (x.cpuTotalPct <= 25 && x.vmmemWSLNucleos <= 1) return null;
  const quem = pwsh("-Command", "$a=@{}; Get-Process | ForEach-Object { $a[$_.Id]=$_.CPU }; Start-Sleep 2; (Get-Process | Where-Object { $a.ContainsKey($_.Id) } | Sort-Object { $_.CPU-$a[$_.Id] } -Descending | Select-Object -First 4 | ForEach-Object { \"$($_.Name) ($($_.Id))\" }) -join ', '");
  return `CPU em uso acima do limite (25% do total, ou 1 núcleo no WSL). Quem mais usa: ${quem.stdout.trim()}`;
}
function mundo(plano, thread) {
  const pasta = (l) => path.join(BANCADA, l.dir), saida = (l) => path.join(pasta(l), l.lote.startsWith("ensaio") ? "ensaio" : "dados"), fimDoLote = (l) => path.join(saida(l), l.lote + ".FIM");
  const ate = hora(Date.parse(plano.ate)).slice(0, 5), limites = [Date.parse(plano.de), Date.parse(plano.ate)], dormir = (ms) => new Promise((ok) => setTimeout(ok, ms)), planos = {};
  return {
    agora: Date.now, dormir,
    anotar: (t) => { console.log(t); appendFileSync(path.join(DADOS, "condutor.log"), t + "\n"); },
    salvar: (e) => { const a = path.join(DADOS, "estado.json"); writeFileSync(a + ".novo", JSON.stringify(e, null, 1) + "\n"); renameSync(a + ".novo", a); },
    // o que falta do lote: as unidades já gravadas não rodam de novo
    minutos: (l) => { const p = planos[l.id] ??= JSON.parse(l.lote.startsWith("ensaio") ? readFileSync(path.join(pasta(l), l.lote + ".json"), "utf8") : noNode(pasta(l), "lotes.mjs", l.lote)); if (!p.unidades[0].seg) return p.minutos;
      const falta = p.unidades.filter((u) => !existsSync(path.join(saida(l), u.nome + ".jsonl"))), soma = (v) => v.reduce((s, u) => s + u.seg, 0); return Math.max(1, Math.ceil(p.minutos * soma(falta) / soma(p.unidades))); },
    entrada: () => { try { const v = vivos(); return v.lotes.length ? `outro lote do GUDE vivo (PID ${v.lotes.map((x) => x.pid).join(", ")})` : reserva(...limites).impede || regua(); } catch (e) { return String(e.message || e); } },
    lancar: (l, esperar) => {
      const r = pwsh("-File", path.join(pasta(l), "lote.ps1"), "-Lote", l.lote, "-Thread", thread, "-Exclusiva", "-Ate", ate, "-Esperar", String(esperar), "-Iniciar");
      return { ok: r.status === 0 && /^PID=\d+/m.test(r.stdout), ocupada: [3, 4, 255].includes(r.status),   // (255: o ssh caiu; também só espera)
        texto: ultimas(r) };
    },
    esperarFim: async (l, desde, limite) => {
      const comeco = Date.now(), novo = () => existsSync(fimDoLote(l)) && statSync(fimDoLote(l)).mtimeMs >= desde, meu = () => vivos().lotes.some((x) => x.linha.toLowerCase().replaceAll("/", "\\").includes(path.join(pasta(l), "lote.ps1").toLowerCase()) && x.linha.includes(`-Lote ${l.lote} `));
      // (acabou = .FIM escrito e processo encerrado, para o commit dele terminar; sem .FIM, só conta como morto depois de 1 min)
      for (let volta = 0; Date.now() < limite; volta++) { if (novo() ? !meu() : volta % 12 === 0 && Date.now() - comeco > MIN && !meu() && !novo()) break; await dormir(5000); }
      return novo() ? readFileSync(fimDoLote(l), "utf8") : null;
    },
    decidirInicio: () => { const x = noNode(F143B, "decidir.mjs").split("\n").find((x) => x.startsWith("ARQUIVAR\tInício")); return x || null; },
    giro: () => noNode(F144, "decidir-giro.mjs").split("\t")[0],
  };
}
// Confere tudo o que não depende da hora, tudo ao mesmo tempo. Com a régua entram também jogo, CPU e as sondas da F143b (~15 s). Devolve a lista do que impede.
const solto = (exe, args, cwd = RAIZ, entrada = "") => new Promise((ok) => { const p = execFile(exe, args, { cwd, encoding: "utf8", windowsHide: true, timeout: 60000, maxBuffer: 1e8 }, (e, stdout, stderr) => ok({ status: e ? (typeof e.code === "number" ? e.code : 1) : 0, stdout, stderr })); p.stdin.end(entrada); });
export async function conferir(plano, comRegua) {
  const ruim = [], commits = ["d0b95eca", "d3f4d27f", "ba4cb599", "42702a83", "48c5c539", "3d067854", "7f104c5c", "8cb63297", "origin/bancada-2.97"], inicio = Date.parse(plano.de), fim = Date.parse(plano.ate);
  for (const a of ["C:/Users/mbenl/AppData/Local/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core/index.mjs", "C:/Program Files/Google/Chrome/Application/chrome.exe"]) if (!existsSync(a)) ruim.push("falta o arquivo " + a);
  const [ramo, sujo, objetos, sondas, decidir, quieta, processos, medida] = await Promise.all([
    solto("git", ["branch", "--show-current"]), solto("git", ["status", "--porcelain", "--untracked-files=no", "--", ":/", ":(top,exclude)bancada/janela-2412/dados"]),
    solto("git", ["cat-file", "--batch-check"], RAIZ, commits.map((c) => c + "^{commit}\n").join("")), comRegua ? solto(process.execPath, ["sondas.mjs"], F143B) : null, solto(process.execPath, ["teste-decidir.mjs"], F143B),
    solto("ssh", ["-o", "BatchMode=yes", "-o", "ConnectTimeout=15", "surge", "cat ~/liderancas/frota-quieta.json"]), solto("pwsh", ["-NoProfile", "-NonInteractive", "-Command", BUSCA]),
    comRegua ? solto(process.execPath, [fileURLToPath(import.meta.url), "--so-regua"]) : null]);
  if (!["aud/janela-2412", "janela-local"].includes(ramo.stdout.trim())) ruim.push(`a branch ativa é «${ramo.stdout.trim() || "nenhuma"}», e tem de ser aud/janela-2412 ou janela-local`);
  if (sujo.stdout.trim()) ruim.push("há arquivo modificado sem commit na worktree");
  objetos.stdout.trim().split("\n").forEach((x, k) => { if (!/ commit \d+/.test(x)) ruim.push("falta no git: " + commits[k]); });
  if (sondas?.status) ruim.push("sondas.mjs da F143b falhou: " + ultimas(sondas)); if (decidir.status) ruim.push("teste-decidir.mjs da F143b falhou: " + ultimas(decidir));
  const r = quieta.status ? { impede: "o surge não respondeu por ssh: sem ele não há fila" } : julgarReserva(quieta.stdout, inicio, fim); if (r.impede) ruim.push(r.impede); if (r.aviso) console.log("AVISO: " + r.aviso);
  const v = lerVivos(processos); if (v.lotes.length) ruim.push("lote do GUDE vivo agora: PID " + v.lotes.map((x) => x.pid).join(", ")); if (v.condutores.some((x) => /--thread/.test(x.linha))) ruim.push("já há um condutor vivo");
  if (medida?.stdout.trim()) ruim.push(medida.stdout.trim());
  return ruim;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL); mkdirSync(DADOS, { recursive: true });
  const plano = JSON.parse(readFileSync(path.join(AQUI, "plano.json"), "utf8")), thread = process.argv[process.argv.indexOf("--thread") + 1];
  if (process.argv.includes("--so-regua")) { console.log(regua() || ""); process.exit(0); }
  if (process.argv.includes("--conferir")) {
    const ruim = await conferir(plano, process.argv.includes("--regua"));
    console.log(ruim.length ? "BLOQUEADO\n- " + ruim.join("\n- ") : "PRONTO"); process.exit(ruim.length ? 1 : 0);
  }
  if (!process.argv.includes("--thread") || !/^[\w:.-]+$/.test(thread || "")) throw new Error("diga --thread <a sua>");
  if (vivos().condutores.some((x) => /--thread/.test(x.linha))) throw new Error("já há um condutor vivo");
  const arq = path.join(DADOS, "estado.json"), estado = existsSync(arq) ? JSON.parse(readFileSync(arq, "utf8")) : { lotes: {} };
  // (ensaio feito antes da janela, à mão: vale, se terminou OK)
  for (const l of plano.lotes.filter((x) => x.lote.startsWith("ensaio"))) { const f = path.join(BANCADA, l.dir, "ensaio", l.lote + ".FIM"); if (existsSync(f) && lerResultado(readFileSync(f, "utf8")).situacao === "feito") Object.assign(de(estado, l.id), { situacao: "feito", resumo: "ensaio OK" }); }
  await conduzir(plano, estado, mundo(plano, thread));
  // o resumo da manhã, o commit e o bundle (sem credencial do GitHub no arc)
  const rodar = (titulo, dir, ...a) => { let s; try { s = noNode(dir, ...a); } catch (e) { s = String(e.message); } return `## ${titulo}\n\n${s.trim() || "(vazio)"}\n`; };
  const linhas = plano.lotes.map((l) => { const e = de(estado, l.id); return `| ${l.id} | ${e.situacao} | ${e.desde ? hora(e.desde) : ""} | ${e.ate ? hora(e.ate) : ""} | ${e.resumo || estado.fora?.[l.id] || ""} |`; });
  writeFileSync(path.join(DADOS, "RELATORIO.md"), `# Janela de 24/12: o que rodou\n\n| Lote | Situação | De | Até | Resumo |\n|---|---|---|---|---|\n${linhas.join("\n")}\n\n` + [rodar("F144, giro", F144, "decidir-giro.mjs"), rodar("F144, tempo", F144, "resumo.mjs"), rodar("F143b, regras", F143B, "decidir.mjs"), rodar("F143b, tabelas", F143B, "resumo.mjs")].join("\n"));
  const git = (...a) => execFileSync("git", ["-C", RAIZ, ...a], { windowsHide: true, stdio: ["ignore", "ignore", "inherit"] });
  try { git("add", "--", "bancada/janela-2412"); git("commit", "-q", "-m", "Janela de 24/12: relatório do condutor", "-m", "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>", "--", "bancada/janela-2412"); } catch { console.error("o commit do relatório falhou"); }
  try { git("bundle", "create", "C:/Users/mbenl/gude-janela-dados.bundle", "origin/aud/f144-navegador.." + execFileSync("git", ["-C", RAIZ, "branch", "--show-current"], { encoding: "utf8", windowsHide: true }).trim()); } catch { console.error("o bundle falhou"); }
}
