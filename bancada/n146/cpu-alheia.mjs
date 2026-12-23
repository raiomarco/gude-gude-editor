// N146 no arc: no Windows o load1 é sempre 0. Aqui a trava é a CPU dos OUTROS processos (% dos 32 processadores), medida durante cada tomada:
// tudo o que a máquina gastou menos este node e menos todos os processos do Chrome da tomada (o próprio Chrome diz o que cada um gastou).
// Processo do Chrome que morre no meio conta como alheio: erra para o lado de invalidar.
import os from "node:os";
export const WINDOWS = process.platform === "win32";
if (WINDOWS) os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);
// (irq fica fora da soma: no Windows ele já está dentro de sys)
const maquina = () => os.cpus().reduce((s, { times: t }) => ({ uso: s.uso + t.user + t.sys, tudo: s.tudo + t.user + t.sys + t.idle }), { uso: 0, tudo: 0 });
const meu = () => { const c = process.cpuUsage(); return (c.user + c.system) / 1000; };
async function foto(cdp) { const chrome = cdp ? (await cdp.send("SystemInfo.getProcessInfo")).processInfo : []; return { hora: Date.now(), ...maquina(), node: meu(), chrome: new Map(chrome.map((p) => [p.id, p.cpuTime * 1000])) }; }
const soma = (m) => [...m.values()].reduce((s, x) => s + x, 0);
export async function medidor(b) {
  const cdp = b ? await b.newBrowserCDPSession() : null, a = await foto(cdp);
  return async () => { const z = await foto(cdp), tudo = z.tudo - a.tudo, nosso = z.node - a.node + soma(z.chrome) - soma(a.chrome);
    return { inicioMedida: a.hora, fimMedida: z.hora, cpuAlheia: +(100 * (z.uso - a.uso - nosso) / tudo).toFixed(2), cpuNossa: +(100 * nosso / tudo).toFixed(2) }; };
}
// CPU alheia agora, sem Chrome aberto, por 2 s
export async function alheiaAgora() { const fim = await medidor(null); await new Promise((ok) => setTimeout(ok, 2000)); return (await fim()).cpuAlheia; }
