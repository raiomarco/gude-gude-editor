// M162: o lote. Um Chrome por vez, um processo por tomada; grava em JSONL a cada tomada e continua de onde parou.
// uso: node bancada/m162/lote.mjs [--minutos 2.5] [--ate 2026-12-24T08:30:00-03:00] [--so puxar-igual]
// saída 0 = terminou; 2 = erro ou estado diferente; 3 = máquina ocupada; 4 = o tempo do bloco acabou; 5 = tela cheia ou jogo: parar
import { execFile, execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import { createServer } from "node:http";
import os from "node:os";
import { extname } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { MIME } from "../n146/arvores.mjs";
import { servir as servirF146 } from "../n146/comum.mjs";
import { ordem, rodadas } from "../n146/contas.mjs";
import { ler } from "./contas.mjs";
import { alheiaAgora, jogo, telaCheia } from "./maquina.mjs";
const { values: o } = parseArgs({ options: { minutos: { type: "string", default: "2.5" }, ate: { type: "string", default: "" }, so: { type: "string", default: "" } } });
const MAX = 25, TENTATIVAS = 3, inicio = Date.now(), fim = Math.min(inicio + Number(o.minutos) * 60000, o.ate ? Date.parse(o.ate) : Infinity), repo = fileURLToPath(new URL("../../", import.meta.url)), aqui = (f) => fileURLToPath(new URL(f, import.meta.url));
const git = (...a) => execFileSync("git", a, { cwd: repo, maxBuffer: 1 << 28 });
const PLANO = [   // [arquivo, medida, pistas, CPUs, rodadas, controle]
  ["puxar-igual", "puxar", ["cima1"], [4], 8, "igual"], ["puxar-atraso", "puxar", ["cima1"], [4], 2, "atraso"],
  ["setas-igual", "setas", ["maratona", "tudo-caro", "longa"], [4], 8, "igual"], ["setas-atraso", "setas", ["maratona", "tudo-caro", "longa"], [4], 2, "atraso"],
  ["setas", "setas", ["maratona", "tudo-caro", "longa"], [4], 8, ""],
  ["puxar", "puxar", ["tudo-caro"], [4], 8, ""], ["puxar", "puxar", ["cima1"], [4], 8, ""], ["puxar", "puxar", ["canhoes-198"], [4], 8, ""], ["puxar", "puxar", ["tudo-caro"], [1], 8, ""],
];
async function servirSetas() {
  const arquivos = new Map(), ponto = "function prepararSetas() {";
  for (const [lado, sha] of [["V", "d0b95eca"], ["C", "c73eca2c"]]) {
    for (const nome of git("ls-tree", "-r", "--full-tree", "--name-only", sha).toString().split("\n").filter((n) => MIME[extname(n)] && !n.startsWith("bancada/"))) arquivos.set(`/${lado}/${nome}`, git("show", `${sha}:${nome}`));
    const t = arquivos.get(`/${lado}/editor.js`).toString("utf8"); if (t.split(ponto).length !== 2) throw new Error("prepararSetas não encontrada");
    arquivos.set(`/${lado}/editor.js`, Buffer.from(t.replace(ponto, () => "function prepararSetas() { const __t = performance.now(); try { return __prepararSetas0(); } finally { window.__queimar(); (window.__setasMs ||= []).push(performance.now() - __t); window.__verSetas ||= () => setas; } }\nfunction __prepararSetas0() {")));
    arquivos.set(`/${lado}/__vazio.html`, Buffer.from("<!doctype html><title>m162</title>"));
  }
  const s = createServer((req, res) => { const u = decodeURIComponent(req.url.split("?")[0]), c = arquivos.get(u); if (!c) return res.writeHead(404).end();
    res.writeHead(200, { "Content-Type": MIME[extname(u)], "Cross-Origin-Opener-Policy": "same-origin", "Cross-Origin-Embedder-Policy": "require-corp", "Cache-Control": "no-store" }).end(c); });
  await new Promise((ok) => s.listen(0, "127.0.0.1", ok));
  return { origem: `http://127.0.0.1:${s.address().port}`, fechar: () => { s.closeAllConnections(); s.close(); } };
}
const tomada = (pedido) => new Promise((ok, erro) => execFile(process.execPath, [aqui("tomada.mjs"), JSON.stringify(pedido)], { cwd: repo, maxBuffer: 1 << 26, timeout: 120000 }, (e, out, err) => (e ? erro(new Error(`${err || e.message}`.slice(0, 1500))) : ok(JSON.parse(out.trim().split("\n").at(-1))))));
const servidores = {}; process.exitCode = 0;
try {
  laco: for (const [nome, medida, pistas, cpus, total, controle] of PLANO) {
    if (o.so && o.so !== nome) continue; const saida = aqui(`dados-medida/${nome}.jsonl`);
    for (const pista of pistas) for (const cpu of cpus) for (let rodada = 1; rodada <= total; rodada++) {
      const celula = `${pista} CPU ${cpu}x`;
      const linhas = ler(saida).filter((l) => l.celula === celula && l.rodada === rodada); if (rodadas(linhas).has(`${celula}|${rodada}`)) continue;
      // Tomada inválida é gravada como descartada e refeita NA MESMA POSIÇÃO da ordem espelhada. Rodada cortada pelo fim do bloco continua, se a última tomada tem menos de 10 min.
      const meio = linhas.filter((l) => l.valida), recente = meio.length && Date.now() - Date.parse(meio.at(-1).hora) < 600000 ? meio.at(-1).tentativa : null;
      const l = recente ? meio.filter((x) => x.tentativa === recente) : [], tentativa = recente ?? `${Date.now()}`, lados = ordem(rodada); let ruins = 0;
      while (l.length < 4) {
        if (Date.now() > fim) { process.exitCode = 4; break laco; }
        if (telaCheia() || jogo()) { console.log("TELA CHEIA OU JOGO: parei"); process.exitCode = 5; break laco; }
        let antes; while ((antes = await alheiaAgora()) > MAX) { if (Date.now() > fim) { console.log(`outros processos em ${antes}%`); process.exitCode = 3; break laco; } await new Promise((r) => setTimeout(r, 1500)); }
        const lado = lados[l.length], s = (servidores[medida] ||= await (medida === "setas" ? servirSetas() : servirF146(["F146"])));
        const r = await tomada({ medida, origem: s.origem, lado: controle ? "V" : lado, pista, cpu, plantar: controle === "atraso" && lado === "C" ? 5 : 0, raiz: process.pid }), depois = await alheiaAgora(400), doRoteiro = r.motivos.length;
        for (const [q, v] of [["antes", antes], ["durante", r.cpuAlheia], ["depois", depois]]) if (v > MAX) r.motivos.push(`CPU alheia acima de ${MAX}% ${q}`);
        const valida = !r.motivos.length, linha = { celula, rodada, tentativa: valida ? tentativa : `${tentativa}-descartada`, posicao: l.length + 1, lado, valida, ...r, cpuAntes: antes, cpuDepois: depois, load1: +os.loadavg()[0].toFixed(1), hora: new Date().toISOString() }; appendFileSync(saida, JSON.stringify(linha) + "\n");
        console.log(new Date().toLocaleTimeString("pt-BR"), nome, celula, `${rodada}.${l.length + 1} ${lado}`, Object.values(r.res).map((x) => x.toFixed(1)).join(" "), "| encontros", Object.values(r.regime).join(","), `| alheia ${antes}/${r.cpuAlheia}/${depois}% nossa ${r.cpuNossa}%`, r.motivos.join("; "));
        if (valida) l.push(linha); else if (doRoteiro && ++ruins >= TENTATIVAS) { console.log(`${nome} ${celula} rodada ${rodada}: ${ruins} tomadas com envio inválido, segue`); break; }
        if (new Set([...l, linha].map((x) => x.estados.join())).size > 1) { console.log("ESTADO DIFERENTE: pare e avise a liderança"); process.exitCode = 2; break laco; }
      }
    }
  }
} catch (e) { console.error(e); process.exitCode = 2; } finally { for (const s of Object.values(servidores)) s.fechar(); }
