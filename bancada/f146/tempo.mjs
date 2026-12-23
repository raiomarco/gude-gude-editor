// F146: tempo do pointermove inteiro ao puxar uma peça, em Node. Não inclui o desenho do quadro (canvas de mentira): isso é do navegador.mjs.
// uso: node tempo.mjs <A> <B> [--pistas tudo-caro,cima4,canhoes-198] [--pecas reta,turbo_solto,canhao] [--encontros sim|nao] [--movimentos 120] [--rodadas 2]
// Ordem A/B/B/A, um processo por tomada. O relógio do editor anda 17 ms por movimento, então a regra de 120 ms vale 1 vez a cada 8;
// a de 8 ms fica fixa: «sim» = encontros abertos, «nao» = já desligados, como fica no arrasto de uma pista pesada.
import { spawnSync } from "node:child_process";
import os from "node:os";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { carregar, definicaoPara, mouseParaPonta, pista, pontas } from "./editor-falso.mjs";
const { values: o, positionals: a } = parseArgs({ allowPositionals: true, options: { pistas: { type: "string", default: "tudo-caro,cima4,canhoes-198" }, pecas: { type: "string", default: "reta,turbo_solto,canhao" }, encontros: { type: "string", default: "sim" }, movimentos: { type: "string", default: "120" }, rodadas: { type: "string", default: "2" }, lado: { type: "boolean", default: false } } });
if (!o.lado) {
  const [A, B] = a; if (!B) throw new Error("uso: node tempo.mjs <A> <B> [opções]");
  const med = (l) => [...l].sort((x, y) => x - y)[l.length >> 1];
  for (const p of o.pistas.split(",")) for (const peca of o.pecas.split(",")) {
    const r = { A: [], B: [] }, montagens = {}, load = [];
    for (let k = 0; k < Number(o.rodadas); k++) for (const lado of ["A", "B", "B", "A"]) {
      load.push(+os.loadavg()[0].toFixed(1));
      const f = spawnSync(process.execPath, [fileURLToPath(import.meta.url), lado === "A" ? A : B, "--lado", "--pistas", p, "--pecas", peca, "--encontros", o.encontros, "--movimentos", o.movimentos], { encoding: "utf8" });
      if (f.status) throw new Error(f.stderr.slice(-2000));
      const x = JSON.parse(f.stdout); r[lado].push(x.mediana); montagens[lado] = x.montagens;
    }
    const mA = med(r.A), mB = med(r.B);
    console.log(JSON.stringify({ pista: p, peca, encontros: o.encontros, msA: mA, msB: mB, ganho: +(100 * (1 - mB / mA)).toFixed(1) + "%", ruidoAA: +(100 * (Math.max(...r.A) - Math.min(...r.A)) / mA).toFixed(1) + "%", montagensPorMovimento: montagens, tomadas: r, load1: [Math.min(...load), Math.max(...load)] }));
  }
  process.exit(0);
}
const { E, B, R, conta, ev } = await carregar(a[0]), tipo = o.pecas, def = definicaoPara(pista(o.pistas, B), tipo, B);
def.blocos.splice(def.blocos.length >> 1, 1);   // (uma peça a menos no meio: abre pontas livres)
E.abrirDefinicao(def); E.encontros = o.encontros === "nao" ? 20 : 0; E.cam.zoom = 0.45;
const ps = pontas(E.rascunho.blocos, B), livre = ps.find((p) => p.lado === "saida" && !ps.some((q) => q.id !== p.id && Math.hypot(q.k.p[0] - p.k.p[0], q.k.p[1] - p.k.p[1]) < 40)) || ps[0];
[E.cam.x, E.cam.y] = mouseParaPonta(tipo, {}, "saida", livre.k.p, 45, B) || livre.k.p;
const de = new PointerEvent("pointerdown", { clientX: 5, clientY: 5 }); dispatchEvent(de); E.comecarArrasteDaBiblioteca(tipo, de);
const N = Number(o.movimentos), t = []; let m0 = 0;
for (let i = -30; i < N; i++) {   // (30 de aquecimento; a volta passa por dentro e por fora do ímã)
  R.agora += 17; if (i === 0) m0 = conta.montagens;
  const ang = i * 0.13, raio = 60 + 50 * Math.sin(i * 0.05), t0 = process.hrtime.bigint();
  ev("pointermove", 640 + raio * Math.cos(ang), 400 + raio * Math.sin(ang));
  if (i >= 0) t.push(Number(process.hrtime.bigint() - t0) / 1e6);
}
t.sort((x, y) => x - y); console.log(JSON.stringify({ mediana: +t[N >> 1].toFixed(3), montagens: +((conta.montagens - m0) / N).toFixed(3) }));
