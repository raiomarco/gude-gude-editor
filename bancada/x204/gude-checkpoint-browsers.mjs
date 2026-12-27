#!/usr/bin/env node
// Tarefa 2 + Tarefa 4 (controles de checkpoint-onda):
// Compara origin/pr/checkpoint-onda (d3aa3dfe) contra v3.0 pura (4c7ba5b6)
// em Firefox (2D/3D), WebKit (2D/3D) e Chromium (3D), com 30 e 500 bolinhas,
// nas pistas Maratona (cima4), Tudo Caro (tudo-caro) e freio-barreira-queda.
// Compara:
//   1. Lista e ordem exatas dos lugares (bits IEEE-754 / Object.is)
//   2. Estado completo da física após o clique (passo 0) e após 30 passos (largar)
//   3. Câmera efetiva (x, y, zoom) e imagem RGBA exata do canvas no mesmo quadro
//      (passo 0 em t=1000 e passo 30 em t=1500), com controle A/A da v3.0 pura (V vs V2)
//      e diagnóstico automático de autorrepetição da v3.0 pura se houver diff no WebKit.
//   4. 3 erros plantados distintos em fisica.js (C1_obstaculo, C2_redondo, C3_vizinha), todos acusados.
import assert from "node:assert/strict";
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import {
  REPO, REF_PURA, REF_CHECKPOINT,
  abrirNavegador, dataBrt, diffRgba, load1, servir, sha,
} from "./gude-comum.mjs";
import { definicaoDaPista } from "../pista.mjs";
import * as blocosV300 from "../../blocos.js";

const args = process.argv.slice(2);
const arg = (k, padrao) => {
  const i = args.indexOf(k);
  return i >= 0 ? args[i + 1] : padrao;
};

const motor = arg("--motor", "firefox");
const modos = arg("--modos", motor === "chromium" ? "3d" : "2d,3d").split(",");
const pistas = arg("--pistas", "cima4,tudo-caro,cima1,freio-barreira-queda").split(",");
const bolinhasLista = arg("--bolinhas", "30,500").split(",").map(Number);
const saida = arg("--saida", path.join(REPO, `bancada/x204/dados/checkpoint-${motor}.jsonl`));
const rodarControles = !args.includes("--sem-controles");

mkdirSync(path.dirname(saida), { recursive: true });
writeFileSync(saida, "");
const anotar = (obj) => appendFileSync(saida, JSON.stringify(obj) + "\n");

function prepararPista(id) {
  const def = structuredClone(definicaoDaPista(blocosV300, id));
  const { pista } = blocosV300.montarPista(def, { quantas: 1000 });
  const { entrada: e } = pista.blocos.find((b) => blocosV300.BLOCOS[b.tipo].final);
  const pt = [e.p[0] - 100 * Math.cos(e.t), e.p[1] - 100 * Math.sin(e.t)];
  return { def, pt };
}

const preparadas = Object.fromEntries(pistas.map((id) => [id, prepararPista(id)]));

async function executarTomada(browser, origem, lado, { id, modo, quantas }) {
  const { def, pt } = preparadas[id];
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const erros = [];
  const consoleMsgs = [];
  page.on("pageerror", (e) => erros.push(e.message));
  page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") consoleMsgs.push(`${m.type()}: ${m.text()}`); });
  page.setDefaultTimeout(60000);

  await page.addInitScript(() => {
    Math.random = () => 0.125;
  });

  try {
    await page.goto(`${origem}/${lado}/`, { waitUntil: "load" });
    await page.evaluate(() => document.fonts?.ready);

    // Abre o Testar pausado no modo desejado (2d = simples, 3d = 3d), com checkpoint perto do Final
    const xy = await page.evaluate(async ({ def, pt, modo, quantas }) => {
      const { t, tela, carregarRapier, aoTestar, escolherModoDoTeste, naTelaDoTeste, bandeiraNoTeste, quantasPorLugar } = window.x204Ex;
      await carregarRapier(t.vez);
      escolherModoDoTeste(modo === "3d" ? "3d" : "simples");
      quantasPorLugar.checkpoint = quantas;
      const erro = aoTestar(def, () => {});
      if (erro || !t.sim || t.erro) throw new Error(`aoTestar falhou: ${erro || "erro no teste"}`);
      t.checkpoints = [pt];
      t.comeco = -1;
      t.pausado = true;
      Object.assign(t.cam, { x: pt[0], y: pt[1], zoom: 0.4 });
      for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
      const [x, y] = naTelaDoTeste(...pt);
      if (bandeiraNoTeste(x + 10, y - 35) !== 0 || t.comeco !== -1) {
        throw new Error(`bandeira não encontrada em (${x + 10}, ${y - 35})`);
      }
      window.__x204Clique = new Promise((resolve) => {
        tela.addEventListener("pointerup", (e) => {
          const inicio = performance.now();
          requestAnimationFrame(() => resolve({
            ms: performance.now() - inicio,
            confiavel: e.isTrusted,
            erro: t.erro,
            selecionada: t.comeco,
            modoReal: t.modo,
            bolinhas: t.sim ? t.sim.bolinhas.length : -1,
          }));
        }, { capture: true, once: true });
      });
      return [x + 10, y - 35];
    }, { def, pt, modo, quantas });

    const loadAntes = load1();
    await page.mouse.click(xy[0], xy[1]);
    const clique = await page.evaluate(() => window.__x204Clique);
    const loadDepois = load1();

    assert(clique.confiavel, `clique não confiável: ${JSON.stringify(clique)}`);
    assert(!clique.erro, `erro no teste após clique: ${JSON.stringify(clique)}`);
    assert.equal(clique.selecionada, 0, `checkpoint não selecionado: ${JSON.stringify(clique)}`);
    assert.equal(clique.modoReal, modo === "3d" ? "3d" : "simples", `3D caiu para 2D! ${JSON.stringify(clique)}`);

    // Captura: lugares exatos (IEEE-754 bytes), física passo 0, quadro passo 0 (t=1000),
    // depois larga e anda 30 passos exatos, captura física passo 30 e quadro passo 30 (t=1500).
    const cap = await page.evaluate(() => {
      const { t, tela, desenharQuadroDoTeste, assinatura, largar, passo } = window.x204Ex;
      // Para o loop rAF automático para desenhar em quadros 100% determinísticos
      t.rodando = false;
      cancelAnimationFrame(t.quadro);
      t.pausado = true;

      const toBase64 = (u8) => {
        let s = "";
        for (let i = 0; i < u8.length; i += 0x8000) {
          s += String.fromCharCode(...u8.subarray(i, i + 0x8000));
        }
        return btoa(s);
      };

      const lugares = window.__x204UltimosLugares || [];
      const lugF64 = new Float64Array(lugares.length * 2);
      for (let i = 0; i < lugares.length; i++) {
        lugF64[i * 2] = lugares[i][0];
        lugF64[i * 2 + 1] = lugares[i][1];
      }

      const snapFisica = () => {
        const sim = t.sim;
        const vals = [];
        vals.push(sim.passos, sim.tempo, sim.bolinhas.length,
          (sim.chegaram || []).length, (sim.sairam || []).length, (sim.quedas || []).length,
          (sim.saltos || []).length, (sim.choques || []).length);
        for (const b of sim.bolinhas) {
          vals.push(b.id, b.viva ? 1 : 0, b.chegou ? 1 : 0, b.caiu ? 1 : 0,
            b.x, b.y, b.g, b.ax, b.ay, b.ag, b.lenta ? 1 : 0, b.parada ?? 0);
          if (b.viva && b.corpo) {
            const v = b.corpo.linvel(), tr = b.corpo.translation();
            vals.push(v.x, v.y, b.corpo.angvel(), tr.x, tr.y, b.corpo.rotation());
          }
        }
        const f64 = Float64Array.from(vals);
        return {
          assinatura: assinatura(sim),
          passos: sim.passos,
          bolinhas: sim.bolinhas.length,
          bytesB64: toBase64(new Uint8Array(f64.buffer)),
        };
      };

      const snapImagem = (tempo) => {
        t.pausado = true;
        t.acumulado = 0;
        t.ultimo = tempo;
        desenharQuadroDoTeste(tempo);
        if (t.erro) throw new Error("erro ao desenhar quadro");
        if (t.modo !== (window.__x204ModoEsperado ?? t.modo)) throw new Error("modo mudou no desenho");
        const rgba = tela.getContext("2d").getImageData(0, 0, tela.width, tela.height).data;
        return {
          w: tela.width,
          h: tela.height,
          cam: [t.cam.x, t.cam.y, t.cam.zoom],
          modo: t.modo,
          rgbaB64: toBase64(rgba),
        };
      };

      const fis0 = snapFisica();
      const img0 = snapImagem(1000);

      // Avança 30 passos determinísticos após largar
      largar(t.sim);
      for (let k = 0; k < 30; k++) passo(t.sim);
      const fis30 = snapFisica();
      const img30 = snapImagem(1500);

      return {
        semente: window.__x204UltimaSemente,
        nLugares: lugares.length,
        lugaresB64: toBase64(new Uint8Array(lugF64.buffer)),
        lugaresAmostra: lugares.slice(0, 3),
        fis0,
        fis30,
        img0,
        img30,
      };
    });

    const lugBuf = Buffer.from(cap.lugaresB64, "base64");
    const fis0Buf = Buffer.from(cap.fis0.bytesB64, "base64");
    const fis30Buf = Buffer.from(cap.fis30.bytesB64, "base64");
    const img0Buf = Buffer.from(cap.img0.rgbaB64, "base64");
    const img30Buf = Buffer.from(cap.img30.rgbaB64, "base64");

    assert.equal(cap.img0.modo, modo === "3d" ? "3d" : "simples", `modo mudou no desenho img0: ${cap.img0.modo}`);
    assert.equal(cap.img30.modo, modo === "3d" ? "3d" : "simples", `modo mudou no desenho img30: ${cap.img30.modo}`);

    return {
      lado,
      semente: cap.semente,
      nLugares: cap.nLugares,
      lugaresSha: sha(lugBuf),
      lugBuf,
      fis0: { assinatura: cap.fis0.assinatura, passos: cap.fis0.passos, bolinhas: cap.fis0.bolinhas, sha: sha(fis0Buf), buf: fis0Buf },
      fis30: { assinatura: cap.fis30.assinatura, passos: cap.fis30.passos, bolinhas: cap.fis30.bolinhas, sha: sha(fis30Buf), buf: fis30Buf },
      img0: { w: cap.img0.w, h: cap.img0.h, cam: cap.img0.cam, sha: sha(img0Buf), buf: img0Buf },
      img30: { w: cap.img30.w, h: cap.img30.h, cam: cap.img30.cam, sha: sha(img30Buf), buf: img30Buf },
      dimensionamento: { ms: Number(clique.ms.toFixed(2)), load1Antes: loadAntes, load1Depois: loadDepois },
      erros,
      consoleMsgs,
    };
  } finally {
    await ctx.close();
  }
}

const specs = {
  V: { ref: REF_PURA },
  C: { ref: REF_CHECKPOINT },
};
if (rodarControles) {
  specs.C1_obstaculo = { ref: REF_CHECKPOINT, mutantes: ["C1_obstaculo"] };
  specs.C2_redondo = { ref: REF_CHECKPOINT, mutantes: ["C2_redondo"] };
  specs.C3_vizinha = { ref: REF_CHECKPOINT, mutantes: ["C3_vizinha"] };
}

const srv = await servir(specs);
const { b, info } = await abrirNavegador(motor);

let falhas = 0;
let casosTotal = 0;
let casosOk = 0;
let webkitPuraDivergencias = 0;

try {
  for (const modo of modos) {
    for (const id of pistas) {
      for (const quantas of bolinhasLista) {
        casosTotal++;
        const v1 = await executarTomada(b, srv.origem, "V", { id, modo, quantas });
        const c1 = await executarTomada(b, srv.origem, "C", { id, modo, quantas });
        const v2 = await executarTomada(b, srv.origem, "V", { id, modo, quantas });

        assert.equal(v1.semente, c1.semente, "semente divergiu");
        assert.equal(v1.semente, v2.semente, "semente divergiu em V2");
        assert.deepEqual(v1.erros, [], `erros V: ${v1.erros}`);
        assert.deepEqual(c1.erros, [], `erros C: ${c1.erros}`);
        assert.deepEqual(v2.erros, [], `erros V2: ${v2.erros}`);

        const lugIgual = v1.lugBuf.equals(c1.lugBuf);
        const lugAA = v1.lugBuf.equals(v2.lugBuf);
        const fis0Igual = v1.fis0.buf.equals(c1.fis0.buf) && v1.fis0.assinatura === c1.fis0.assinatura;
        const fis30Igual = v1.fis30.buf.equals(c1.fis30.buf) && v1.fis30.assinatura === c1.fis30.assinatura;
        const fis0AA = v1.fis0.buf.equals(v2.fis0.buf);
        const fis30AA = v1.fis30.buf.equals(v2.fis30.buf);
        const cam0Igual = JSON.stringify(v1.img0.cam) === JSON.stringify(c1.img0.cam);
        const cam30Igual = JSON.stringify(v1.img30.cam) === JSON.stringify(c1.img30.cam);

        const img0Igual = v1.img0.buf.equals(c1.img0.buf);
        const img30Igual = v1.img30.buf.equals(c1.img30.buf);
        const img0AA = v1.img0.buf.equals(v2.img0.buf);
        const img30AA = v1.img30.buf.equals(v2.img30.buf);

        const diffImg0VC = img0Igual ? null : diffRgba(v1.img0.buf, c1.img0.buf, v1.img0.w, v1.img0.h);
        const diffImg30VC = img30Igual ? null : diffRgba(v1.img30.buf, c1.img30.buf, v1.img30.w, v1.img30.h);
        const diffImg0VV2 = img0AA ? null : diffRgba(v1.img0.buf, v2.img0.buf, v1.img0.w, v1.img0.h);
        const diffImg30VV2 = img30AA ? null : diffRgba(v1.img30.buf, v2.img30.buf, v1.img30.w, v1.img30.h);

        // Se houver diferença de pixel (ex.: WebKit software 3D/2D), testa autorrepetição da v3.0 pura (6 tomadas extras)
        let diagPura = null;
        let imgAceitaPorConjuntoPura = false;
        if (!img0Igual || !img30Igual || !img0AA || !img30AA) {
          const hashes0 = new Set([v1.img0.sha, v2.img0.sha]);
          const hashes30 = new Set([v1.img30.sha, v2.img30.sha]);
          const reps = [];
          for (let r = 0; r < 6; r++) {
            const vr = await executarTomada(b, srv.origem, "V", { id, modo, quantas });
            hashes0.add(vr.img0.sha);
            hashes30.add(vr.img30.sha);
            reps.push({
              r,
              img0Sha: vr.img0.sha.slice(0, 16),
              img30Sha: vr.img30.sha.slice(0, 16),
              diff0VsV1: vr.img0.buf.equals(v1.img0.buf) ? 0 : diffRgba(v1.img0.buf, vr.img0.buf, v1.img0.w, v1.img0.h, 3),
              diff30VsV1: vr.img30.buf.equals(v1.img30.buf) ? 0 : diffRgba(v1.img30.buf, vr.img30.buf, v1.img30.w, v1.img30.h, 3),
            });
          }
          const c0NaPura = hashes0.has(c1.img0.sha);
          const c30NaPura = hashes30.has(c1.img30.sha);
          imgAceitaPorConjuntoPura = c0NaPura && c30NaPura;
          if (!img0AA || !img30AA || hashes0.size > 1 || hashes30.size > 1) webkitPuraDivergencias++;
          diagPura = {
            hashesPuraImg0: [...hashes0].map((h) => h.slice(0, 16)),
            hashesPuraImg30: [...hashes30].map((h) => h.slice(0, 16)),
            c0NaPura,
            c30NaPura,
            reps,
          };
        }

        const ok = lugIgual && lugAA && fis0Igual && fis30Igual && fis0AA && fis30AA
          && cam0Igual && cam30Igual
          && ((img0Igual && img30Igual) || imgAceitaPorConjuntoPura);

        if (ok) casosOk++; else falhas++;

        const registro = {
          tipo: "caso",
          data_brt: dataBrt(),
          ...info,
          modo,
          pista: id,
          quantas,
          semente: v1.semente,
          nLugaresV: v1.nLugares,
          nLugaresC: c1.nLugares,
          lugIgual,
          lugAA,
          fis0Igual,
          fis30Igual,
          fis0AA,
          fis30AA,
          cam0Igual,
          cam30Igual,
          img0Igual,
          img30Igual,
          img0AA,
          img30AA,
          imgAceitaPorConjuntoPura,
          ok,
          assinaturas: {
            v0: v1.fis0.assinatura, c0: c1.fis0.assinatura,
            v30: v1.fis30.assinatura, c30: c1.fis30.assinatura,
          },
          hashes: {
            lugV: v1.lugaresSha.slice(0, 16), lugC: c1.lugaresSha.slice(0, 16),
            img0V: v1.img0.sha.slice(0, 16), img0C: c1.img0.sha.slice(0, 16), img0V2: v2.img0.sha.slice(0, 16),
            img30V: v1.img30.sha.slice(0, 16), img30C: c1.img30.sha.slice(0, 16), img30V2: v2.img30.sha.slice(0, 16),
          },
          cam0: v1.img0.cam,
          dimensionamento: { V: v1.dimensionamento, C: c1.dimensionamento, V2: v2.dimensionamento },
          diffImg0VC,
          diffImg30VC,
          diffImg0VV2,
          diffImg30VV2,
          diagPura,
          consoleV: v1.consoleMsgs,
          consoleC: c1.consoleMsgs,
        };
        anotar(registro);
        console.log(
          `${ok ? "OK   " : "FALHA"} ${motor}/${info.versao} ${modo} ${id}/${quantas} lug=${lugIgual}(${v1.nLugares}) fis=${fis0Igual}/${fis30Igual} img=${img0Igual}/${img30Igual}(AA:${img0AA}/${img30AA})` +
          ` [dim V=${v1.dimensionamento.ms}ms C=${c1.dimensionamento.ms}ms load1=${v1.dimensionamento.load1Antes}]`
        );
      }
    }
  }

  // Controles plantados (Tarefa 4): testa os 3 mutantes em TODOS os modos pedidos para este motor,
  // escolhendo pista onde cada caminho é exercitado na onda:
  //   - C1_obstaculo em cima1/500 (tem obstáculos poligonais na área da onda)
  //   - C2_redondo e C3_vizinha em tudo-caro/500 (tem redondos e 500 bolinhas)
  if (rodarControles) {
    const casosControle = [
      ["C1_obstaculo", "cima1", 500],
      ["C2_redondo", "tudo-caro", 500],
      ["C3_vizinha", "tudo-caro", 500],
    ];
    for (const modo of modos) {
      const refs = {};
      for (const [mut, pistaCtrl, qCtrl] of casosControle) {
        const chave = `${pistaCtrl}/${qCtrl}`;
        refs[chave] ??= await executarTomada(b, srv.origem, "C", { id: pistaCtrl, modo, quantas: qCtrl });
        const ref = refs[chave];
        const m = await executarTomada(b, srv.origem, mut, { id: pistaCtrl, modo, quantas: qCtrl });
        const acusouLug = !ref.lugBuf.equals(m.lugBuf);
        const acusouFis0 = !ref.fis0.buf.equals(m.fis0.buf);
        const acusouFis30 = !ref.fis30.buf.equals(m.fis30.buf);
        const acusouImg0 = !ref.img0.buf.equals(m.img0.buf);
        const acusouImg30 = !ref.img30.buf.equals(m.img30.buf);
        const acusou = acusouLug && acusouFis0 && acusouFis30 && (acusouImg0 || acusouImg30);
        if (!acusou) falhas++;
        const reg = {
          tipo: "controle",
          data_brt: dataBrt(),
          ...info,
          modo,
          pista: pistaCtrl,
          quantas: qCtrl,
          controle: mut,
          acusou,
          acusouLug,
          acusouFis0,
          acusouFis30,
          acusouImg0,
          acusouImg30,
          nLugaresRef: ref.nLugares,
          nLugaresMut: m.nLugares,
          assRef30: ref.fis30.assinatura,
          assMut30: m.fis30.assinatura,
        };
        anotar(reg);
        console.log(
          `${acusou ? "CTRL OK" : "CTRL FALHOU"} ${motor} ${modo} ${mut} (${pistaCtrl}/${qCtrl}) lug=${acusouLug} fis=${acusouFis0}/${acusouFis30} img=${acusouImg0}/${acusouImg30}`
        );
      }
    }
  }

  const http404 = srv.pedidos.filter(([, s]) => s !== 200);
  anotar({
    tipo: "resumo",
    data_brt: dataBrt(),
    ...info,
    casosTotal,
    casosOk,
    falhas,
    webkitPuraDivergencias,
    http404: http404.length,
    passou: falhas === 0 && http404.length === 0,
  });
  console.log(`RESUMO ${motor}: ${casosOk}/${casosTotal} casos OK, falhas=${falhas}, http404=${http404.length}`);
  if (falhas > 0 || http404.length > 0) process.exitCode = 1;
} finally {
  await b.close();
  srv.fechar();
}
