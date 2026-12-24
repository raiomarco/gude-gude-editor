// M162: a CPU dos OUTROS no macOS (% de todos os processadores) e a tela cheia. O cpu-alheia.mjs do n146 é do Windows.
// Alheia = tudo o que a máquina gastou menos a árvore de processos deste lote (node, Chrome e filhos), pelo tempo acumulado do `ps`.
import { execFileSync } from "node:child_process";
import os from "node:os";
const maquina = () => os.cpus().reduce((s, { times: t }) => ({ uso: s.uso + t.user + t.nice + t.sys, tudo: s.tudo + t.user + t.nice + t.sys + t.idle }), { uso: 0, tudo: 0 });
const emMs = (t) => { const [d, r] = t.includes("-") ? t.split("-") : [0, t]; return (r.split(":").reduce((s, x) => s * 60 + Number(x), 0) + d * 86400) * 1000; };
function arvore(raiz) {
  const l = execFileSync("ps", ["-Ao", "pid,ppid,time"]).toString().trim().split("\n").slice(1).map((x) => x.trim().split(/\s+/)), filhos = new Map();
  for (const x of l) (filhos.get(x[1]) || filhos.set(x[1], []).get(x[1])).push(x[0]);
  const meus = new Set([String(raiz)]); for (const p of meus) for (const f of filhos.get(p) || []) meus.add(f);
  return new Map(l.filter((x) => meus.has(x[0])).map((x) => [x[0], emMs(x[2])]));
}
export function medidor(raiz) {
  const a = { ...maquina(), a: arvore(raiz) }, hora = Date.now();
  return () => { const z = { ...maquina(), a: arvore(raiz) }, tudo = z.tudo - a.tudo, nosso = [...z.a].reduce((s, [p, t]) => s + t - (a.a.get(p) || 0), 0);
    return { cpuAlheia: +Math.max(0, (100 * (z.uso - a.uso - nosso)) / tudo).toFixed(1), cpuNossa: +((100 * nosso) / tudo).toFixed(1), segundos: +((Date.now() - hora) / 1000).toFixed(1) }; };
}
export async function alheiaAgora(ms = 700) { const fim = medidor(process.pid); await new Promise((ok) => setTimeout(ok, ms)); return fim().cpuAlheia; }
// Tela cheia: no macOS, a barra de menus (janela do sistema, camada 24, no alto) some da tela. Só sai sim ou não: nenhum nome de programa é guardado.
const JXA = `ObjC.import('CoreGraphics'); ObjC.deepUnwrap(ObjC.castRefToObject($.CGWindowListCopyWindowInfo(1, 0))).some(w => w.kCGWindowLayer === 24 && w.kCGWindowBounds.Height < 60) ? 'barra' : 'cheia'`;
export const telaCheia = () => execFileSync("osascript", ["-l", "JavaScript", "-e", JXA]).toString().trim() === "cheia";
// Jogo = Roblox com mais de 500 MB na memória, como no n146. (o macOS deixa um RobloxPlayer parado, de dias, sem jogo aberto: esse não conta)
export const jogo = () => execFileSync("ps", ["-Ao", "rss,comm"]).toString().split("\n").some((l) => (/\/RobloxPlayer$/.test(l) && parseInt(l) > 500 * 1024) || /steamapps\/common\//.test(l)); // A166: e qualquer jogo da Steam aberto
