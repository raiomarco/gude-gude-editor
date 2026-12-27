// W202 — Resumo consolidado dos arquivos JSONL/JSON em bancada/w202/dados/
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const dir = process.argv[2] || "bancada/w202/dados";
const arquivos = readdirSync(dir).filter((f) => f.endsWith(".jsonl")).sort();

const porMotor = { firefox: [], webkit: [] };

for (const arq of arquivos) {
  const linhas = readFileSync(join(dir, arq), "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l));
  const ult = linhas.at(-1);
  const motor = ult.motor || ult.navegador || (arq.includes("webkit") ? "webkit" : "firefox");
  porMotor[motor] = porMotor[motor] || [];
  porMotor[motor].push({ arq, ult, nLinhas: linhas.length });
}

for (const [motor, itens] of Object.entries(porMotor)) {
  if (!itens.length) continue;
  console.log(`\n=== ${motor.toUpperCase()} ===`);
  let totCenas = 0, totImg = 0, totEst = 0, totRuidoImg = 0, totRuidoEst = 0, totPx = 0;
  const controles = {};
  for (const { arq, ult, nLinhas } of itens) {
    if (ult.prova === "abertura") {
      const ok = ult.resultados.filter((r) => r.lado !== "P" && r.ok).length;
      const tot = ult.resultados.filter((r) => r.lado !== "P").length;
      if (ult.controleP?.acusado) controles.P = (controles.P || 0) + 1;
      console.log(`  ${arq}: abertura ${ok}/${tot} ok, P=${ult.controleP?.acusado}, passou=${ult.passou}`);
      continue;
    }
    if (ult.prova === "worker-falha") {
      const ok = ult.casos.filter((x) => x.passou).length;
      console.log(`  ${arq}: worker-falha ${ok}/${ult.casos.length} ok, passou=${ult.passou}`);
      continue;
    }
    const r = ult.resumo;
    if (!r) {
      console.log(`  ${arq}: em andamento (${nLinhas} linhas)`);
      continue;
    }
    totCenas += r.cenas;
    totImg += r.imagem;
    totEst += r.estado;
    totRuidoImg += r.ruidoImagem;
    totRuidoEst += r.ruidoEstado;
    totPx += r.pixel;
    if (r.pixel > 0) controles.X = (controles.X || 0) + r.pixel;
    if (r.mutantes) {
      for (const [k, v] of Object.entries(r.mutantes)) {
        if (v.imagem > 0 || v.estado > 0 || v.parou) {
          controles[k] = controles[k] || [];
          controles[k].push(`${arq}: img=${v.imagem} est=${v.estado}${v.parou ? " parou" : ""}`);
        }
      }
    }
    if (r.mutanteE && (r.mutanteE.imagem > 0 || r.mutanteE.estado > 0 || r.mutanteE.parou)) {
      controles.ME = controles.ME || [];
      controles.ME.push(`${arq}: img=${r.mutanteE.imagem} est=${r.mutanteE.estado}${r.mutanteE.parou ? " parou" : ""}`);
    }
    if (r.controleZ && (r.controleZ.imagem > 0 || r.controleZ.estado > 0)) {
      controles.Z = controles.Z || [];
      controles.Z.push(`${arq}: img=${r.controleZ.imagem} est=${r.controleZ.estado}`);
    }
    console.log(
      `  ${arq}: img=${r.imagem}/${r.cenas} est=${r.estado}/${r.cenas} ruido=${r.ruidoImagem}/${r.cenas} px=${r.pixel}/${r.cenas} passou=${ult.passou}` +
      (ult.ruins?.length ? ` RUINS=${ult.ruins.map((x) => `${x.nome}(img=${x.imagem},est=${x.estado},ri=${x.ruidoImagem},px=${x.VC?.n ?? 0})`).join("; ")}` : "")
    );
  }
  console.log(`  TOTAL ${motor}: img=${totImg}/${totCenas} est=${totEst}/${totCenas} ruidoImg=${totRuidoImg}/${totCenas} ruidoEst=${totRuidoEst}/${totCenas} px=${totPx}/${totCenas}`);
  console.log(`  CONTROLES ${motor}:`, JSON.stringify(controles));
}

const jsons = readdirSync(dir).filter((f) => f.endsWith(".json")).sort();
if (jsons.length) {
  console.log("\n=== DIAGNOSTICOS WEBKIT ===");
  for (const arq of jsons) {
    const j = JSON.parse(readFileSync(join(dir, arq), "utf8"));
    if (j.prova === "webkit-diag-pausa") {
      for (const [pista, d] of Object.entries(j.pistas)) {
        const resumo = d.cenas.map((c) => `${c.nome}[VV=${c.VV.difImg},V_VT=${c.V_VT.difImg}(${c.V_VT.maxPx}px),V_W=${c.V_W.difImg}(${c.V_W.maxPx}px),VT_W=${c.VT_W.difImg},naPura=${c.todosWNaPura}]`).join("; ");
        console.log(`  ${arq} (${pista}, difBolinhas=${d.snapCmp.difBolinhas}): ${resumo}`);
      }
    } else if (j.prova === "webkit-barreira-perto") {
      const resumo = j.cenas.map((c) => `${c.nome}[V_VT=${c.V_VT.difImg}/${c.V_VT.total}(${c.V_VT.maxPx}px),V_W=${c.V_W.difImg}/${c.V_W.total}(${c.V_W.maxPx}px),VT_W=${c.VT_W.difImg}/${c.VT_W.total},naPura=${c.todosWNaPura}]`).join("; ");
      console.log(`  ${arq}: ${resumo}`);
    } else if (j.prova === "webkit-sombra-taxas") {
      for (const [pista, cs] of Object.entries(j.pistas)) {
        const difs = cs.filter((c) => c.V_vs_W.difImg > 0 || c.V_vs_C.difImg > 0 || c.VV.difImg > 0)
          .map((c) => `${c.nome}[VV=${c.VV.difImg},V_C=${c.V_vs_C.difImg},V_W=${c.V_vs_W.difImg}(${c.V_vs_W.maxPx}px)]`);
        console.log(`  ${arq} (${pista}): ${difs.length ? difs.join("; ") : "0/10 em todas as cenas"}`);
      }
    }
  }
}
