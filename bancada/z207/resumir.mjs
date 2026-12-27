// Resume os resultados dos JSONs da auditoria Z207 (v3.0 pura, limite-par, v300/defeitos-editor)
import { readFileSync } from "node:fs";

const [fV300, fLim, fFix] = process.argv.slice(2);
const v300 = JSON.parse(readFileSync(fV300, "utf8"));
const lim = fLim ? JSON.parse(readFileSync(fLim, "utf8")) : null;
const fix = fFix ? JSON.parse(readFileSync(fFix, "utf8")) : null;

console.log("=== Chrome:", v300.chrome, "===");
console.log("\n--- CASO A (pointercancel no arrasto) ---");
console.log("v3.0 :", JSON.stringify({ existe: v300.casos.A.existe, caso: v300.casos.A.caso, controle: v300.casos.A.controle }, null, 2));
if (fix) console.log("fix  :", JSON.stringify({ existe: fix.casos.A.existe, caso: fix.casos.A.caso, controle: fix.casos.A.controle }, null, 2));

console.log("\n--- CASO B (celular deitado + teclado corta #nomes-ok) ---");
for (const [rot, obj] of [["v3.0", v300.casos.B], ...(fix ? [["fix ", fix.casos.B]] : [])]) {
  console.log(rot, JSON.stringify({
    existe: obj.existe,
    c844: { antes: obj.caso844.medAntesScroll, aposScroll: obj.caso844.medAposScroll, gerou: obj.caso844.gerouComTeclado },
    c740: { antes: obj.caso740.medAntesScroll, aposScroll: obj.caso740.medAposScroll, gerou: obj.caso740.gerouComTeclado },
    ctrl390: { antes: obj.controlePe390.medAntesScroll, gerou: obj.controlePe390.gerouComTeclado },
  }, null, 2));
}

console.log("\n--- CASO C (aba escondida no arrasto) ---");
for (const [rot, obj] of [["v3.0", v300.casos.C], ...(fix ? [["fix ", fix.casos.C]] : [])]) {
  console.log(rot, JSON.stringify({
    existe: obj.existe,
    soVisibility: obj.soVisibility,
    visibilityEBlur: obj.visibilityEBlur,
    controle: obj.controle,
  }, null, 2));
}

console.log("\n--- CASO D (tela baixa: painel cobre botões de toque) ---");
for (const [rot, obj] of [["v3.0", v300.casos.D], ...(fix ? [["fix ", fix.casos.D]] : [])]) {
  console.log(rot, JSON.stringify({
    existe: obj.existe,
    cel740Slider: { cobertos: obj.cel740Slider.med.cobertos, opcoesLado: obj.cel740Slider.med.opcoesLado, sliderRect: obj.cel740Slider.med.sliderRect, fer: obj.cel740Slider.med.ferramentas, sliderMudou: obj.cel740Slider.sliderMudou },
    cel667Fechado: { cobertos: obj.cel667Fechado.med.cobertos, opcoesLado: obj.cel667Fechado.med.opcoesLado, fer: obj.cel667Fechado.med.ferramentas },
    cel740Aviso: { cobertos: obj.cel740Aviso.med.cobertos, painel: obj.cel740Aviso.med.painel, opcoesLado: obj.cel740Aviso.med.opcoesLado, fer: obj.cel740Aviso.med.ferramentas },
    controle390: { cobertos: obj.controle390.med.cobertos, sliderMudou: obj.controle390.sliderMudou },
  }, null, 2));
}

console.log("\n--- CASO E (Escape no arrasto) ---");
console.log("v3.0 :", JSON.stringify(v300.casos.E, null, 2));

console.log("\n--- CASO F (colar Porta com 199 blocos) ---");
for (const [rot, obj] of [["v3.0      ", v300.casos.F], ...(lim ? [["limite-par", lim.casos.F]] : []), ...(fix ? [["fix       ", fix.casos.F]] : [])]) {
  const resumo = (x) => ({ n: x.totalBlocos, tipo: x.tipoAlvo, id: x.idAlvo, aposClique: x.aposClique, aposColar: x.aposColar });
  console.log(rot, JSON.stringify({
    existe: obj.existe,
    porta199: resumo(obj.porta199),
    botao199: resumo(obj.botao199),
    rosa199: resumo(obj.rosa199),
    reta200: resumo(obj.reta200),
    retaEPorta198: obj.retaEPorta198 ? resumo(obj.retaEPorta198) : undefined,
    controlePorta198: resumo(obj.controlePorta198),
  }, null, 2));
}
