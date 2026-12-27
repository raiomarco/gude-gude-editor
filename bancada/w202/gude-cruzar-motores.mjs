// W202 — Compara marcos físicos entre Firefox, WebKit e Chromium (v300-navegador).
import { existsSync, readFileSync } from "node:fs";

const pares = [
  ["img-testar-fb-pag", "img-testar-fb-pag.jsonl", "img-testar-fb-pag-firefox.jsonl", "img-testar-fb-pag-webkit.jsonl"],
  ["img-testar-fb-wrk", "img-testar-fb-wrk.jsonl", "img-testar-fb-wrk-firefox.jsonl", "img-testar-fb-wrk-webkit.jsonl"],
  ["img-testar-fbq-pag", "img-testar-fbq-pag.jsonl", "img-testar-fbq-pag-firefox.jsonl", "img-testar-fbq-pag-webkit.jsonl"],
  ["img-testar-fbq-wrk", "img-testar-fbq-wrk.jsonl", "img-testar-fbq-wrk-firefox.jsonl", "img-testar-fbq-wrk-webkit.jsonl"],
  ["img-testar-tc-pag", "img-testar-tc-pag.jsonl", "img-testar-tc-pag-firefox.jsonl", "img-testar-tc-pag-webkit.jsonl"],
  ["img-testar-tc-wrk", "img-testar-tc-wrk.jsonl", "img-testar-tc-wrk-firefox.jsonl", "img-testar-tc-wrk-webkit.jsonl"],
  ["img-testar-cima4-pag", "img-testar-cima4-pag.jsonl", "img-testar-cima4-pag-firefox.jsonl", "img-testar-cima4-pag-webkit.jsonl"],
  ["img-testar-cima4-wrk", "img-testar-cima4-wrk.jsonl", "img-testar-cima4-wrk-firefox.jsonl", "img-testar-cima4-wrk-webkit.jsonl"],
];

function lerMarcos(arq, lado) {
  if (!existsSync(arq)) return null;
  const ls = readFileSync(arq, "utf8").trim().split("\n").filter(Boolean).map(JSON.parse);
  const reg = ls.find((x) => x.lado === lado);
  return reg?.dados?.marcos || null;
}

function iguaisNosComuns(a, b) {
  if (!a || !b) return null;
  const comuns = Object.keys(a).filter((k) => k in b);
  return comuns.length > 0 && comuns.every((k) => JSON.stringify(a[k]) === JSON.stringify(b[k]));
}

for (const [rot, ch, ff, wk] of pares) {
  const mCh = lerMarcos(`bancada/v300-navegador/dados/${ch}`, "C");
  const mFf = lerMarcos(`bancada/w202/dados/${ff}`, "C");
  const mWk = lerMarcos(`bancada/w202/dados/${wk}`, "C");
  console.log(rot, {
    FF_WK: iguaisNosComuns(mFf, mWk),
    FF_Chrome: iguaisNosComuns(mFf, mCh),
    WK_Chrome: iguaisNosComuns(mWk, mCh),
  });
}

function lerUso(arq) {
  if (!existsSync(arq)) return null;
  const ls = readFileSync(arq, "utf8").trim().split("\n").filter(Boolean).map(JSON.parse);
  const c = ls.find((x) => x.lado === "C");
  if (!c?.dados) return null;
  return {
    cod: c.dados.codigoGerado,
    vel: c.dados.velocidades,
    t300: c.dados.teste300 ? { passos: c.dados.teste300.passos, chegaram: c.dados.teste300.chegaram, sairam: c.dados.teste300.sairam } : null,
  };
}

for (const [rot, ch, ff, wk] of [
  ["uso-pag", "uso-pagina.jsonl", "uso-firefox-pag.jsonl", "uso-webkit-pag.jsonl"],
  ["uso-wrk", "uso-worker.jsonl", "uso-firefox-wrk.jsonl", "uso-webkit-wrk.jsonl"],
]) {
  const uCh = lerUso(`bancada/v300-navegador/dados/${ch}`);
  const uFf = lerUso(`bancada/w202/dados/${ff}`);
  const uWk = lerUso(`bancada/w202/dados/${wk}`);
  console.log(rot, {
    FF_WK: JSON.stringify(uFf) === JSON.stringify(uWk),
    FF_Chrome: JSON.stringify(uFf) === JSON.stringify(uCh),
    WK_Chrome: JSON.stringify(uWk) === JSON.stringify(uCh),
    resumo: uFf,
  });
}
