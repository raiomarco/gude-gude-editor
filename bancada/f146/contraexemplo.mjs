// F146: o caso que derruba a troca de UMA linha. Puxa um Canhão até cada ponta livre de uma pista com outros canhões e
// anota o lugar do «Choque no ar» que o editor desenha. uso: node contraexemplo.mjs <base> <pura> <cand> [--pista canhoes-8]
// Esperado: posição e giro iguais nos três; choque da `pura` diferente da base; choque da `cand` igual ao da base.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { carregar, definicaoPara, h, mouseParaPonta, pista, pontas } from "./editor-falso.mjs";
const { values: o, positionals: a } = parseArgs({ allowPositionals: true, options: { pista: { type: "string", default: "canhoes-8" }, lado: { type: "boolean", default: false } } });
if (!o.lado) {
  const l = a.map((pasta) => { const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url), pasta, "--lado", "--pista", o.pista], { encoding: "utf8", maxBuffer: 1 << 28 }); if (r.status) throw new Error(r.stderr.slice(-2000)); return JSON.parse(r.stdout); });
  const conta = (k, campo) => l[0].filter((v, i) => v[campo] !== l[k][i][campo]).length;
  const r = { pista: o.pista, movimentos: l[0].length, encaixados: l[0].filter((v) => v.encaixou).length, comChoque: l[0].filter((v) => v.centros.length).length };
  ["pura", "cand"].forEach((n, k) => { r[n] = { lugarDiferente: conta(k + 1, "lugar"), choqueDiferente: conta(k + 1, "choques"), outraDiferenca: conta(k + 1, "resto"), telaDiferente: conta(k + 1, "tela"), montagens: l[k + 1].reduce((s, v) => s + v.montagens, 0) }; });
  r.montagensDaBase = l[0].reduce((s, v) => s + v.montagens, 0);
  const i = l[0].findIndex((v, k) => v.choques !== l[1][k].choques);
  if (i >= 0) r.exemplo = { movimento: i, lugar: l[0][i].lugar, base: l[0][i].centros, pura: l[1][i].centros, cand: l[2][i].centros };
  console.log(JSON.stringify(r, null, 1)); process.exit(0);
}
const { E, B, R, conta, ev, imagem } = await carregar(a[0]), def = definicaoPara(pista(o.pista, B), "canhao", B), saida = [];
E.abrirDefinicao(def);
for (const p of pontas(E.rascunho.blocos, B)) {
  const w = mouseParaPonta("canhao", {}, p.lado, p.k.p, 45, B); if (!w) continue;
  E.abrirDefinicao(def); E.cam.zoom = 0.45; [E.cam.x, E.cam.y] = w;
  const de = new PointerEvent("pointerdown", { clientX: 5, clientY: 5 }); dispatchEvent(de); E.comecarArrasteDaBiblioteca("canhao", de);
  for (const espera of [17, 17, 130]) {
    R.agora += espera; const m0 = conta.montagens; ev("pointermove", 640 + saida.length % 3, 400);
    const an = E.analise, n = E.rascunho.blocos.at(-1), { msDosEncontros, ...q } = an.pista, meus = an.choques.filter((c) => c.a.bloco === n.id || c.b.bloco === n.id);
    saida.push({ lugar: [n.x, n.y, n.params.giro].join(), encaixou: an.ligacoes.some(([u, v]) => u === n.id || v === n.id), choques: h(an.choques), resto: h([q, an.erros, an.ligacoes, an.avisos.filter((v) => !v.choque)]), centros: meus.map((c) => c.centro.map((v) => Math.round(v))), montagens: conta.montagens - m0, tela: imagem() });
  }
  ev("pointerup", 640, 400);
}
console.log(JSON.stringify(saida));
