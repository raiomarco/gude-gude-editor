// W186 Prova 6: Restauração do canvas (contextlost e contextrestored) no Editor e no Testar (2D e 3D).
// Como Canvas 2D em software headless não tem mecanismo nativo para provocar crash real de GPU,
// testamos a resposta aos eventos contextlost / contextrestored + isContextLost() + limpeza real
// do backing store dos canvases (principal e offscreen), comparando a imagem restaurada contra:
//   (a) a mesma versão no mesmo instante F.agora SEM perda (para provar recuperação 100% sem poluição de animação),
//   (b) a v2.97 após a mesma perda+restauração (V vs C).
// Uso: node bancada/w186/prova6-contexto.mjs <saida.json> [--motor firefox] [--pista cima1] [--png <pasta>]
import { mkdirSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { diferenca, gerarDiffPng } from "./png.mjs";
import {
  BASE, CAND, RELOGIO, abrirNavegador, abrirPagina, abrirPista, clicar,
  lerLado, longe, rodar, servir, sha,
} from "./comum.mjs";

const { values: o, positionals: [saida] } = parseArgs({
  allowPositionals: true,
  options: {
    motor: { type: "string", default: "firefox" },
    pista: { type: "string", default: "cima1" },
    png: { type: "string", default: "" },
  },
});

const INIT_CTX = `
${RELOGIO}
window._todosCanvases = new Set();
{
  const origCreate = document.createElement.bind(document);
  document.createElement = (tag, opts) => {
    const el = origCreate(tag, opts);
    if (String(tag).toLowerCase() === "canvas") window._todosCanvases.add(el);
    return el;
  };
  const origGetContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function(tipo, ...resto) {
    if (tipo === "2d") window._todosCanvases.add(this);
    const c = origGetContext.call(this, tipo, ...resto);
    if (tipo === "2d" && c && !c._origIsLost) {
      c._origIsLost = typeof c.isContextLost === "function" ? c.isContextLost.bind(c) : () => false;
      c.isContextLost = () => (this._simularPerda ? true : c._origIsLost());
    }
    return c;
  };
}
`;

async function rodarFluxo(b, srv, lado, provocarPerda) {
  const p = await abrirPagina(b, srv, lado, { initScript: INIT_CTX });
  const { page } = p;
  const ler = (e, a) => page.evaluate(e, a);

  const infoCanvas = await ler(() => {
    const c = document.createElement("canvas");
    const ctx = c.getContext("2d");
    return {
      temIsContextLostNativo: typeof ctx._origIsLost === "function",
      perdaRealGpuPossivelEmSoftware: false,
    };
  });

  await abrirPista(page, o.pista);
  await page.mouse.move(...longe);
  await rodar(page, 4, 200);

  // --- 1. Editor ---
  let edPerda = null, edVazia = null;
  const edAntes = await page.screenshot({ animations: "disabled" });
  if (provocarPerda) {
    edPerda = await ler(() => {
      const tela = w186.telaEditor();
      const evLost = new Event("contextlost", { cancelable: true });
      tela._simularPerda = true;
      tela.dispatchEvent(evLost);
      for (const c of [...window._todosCanvases, tela]) {
        const g = c.getContext("2d");
        if (g) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); }
      }
      return { canvasesRastreados: window._todosCanvases.size, defaultPrevented: evLost.defaultPrevented };
    });
  }
  await rodar(page, 2, 100);
  if (provocarPerda) {
    edVazia = await page.screenshot({ animations: "disabled" });
    await ler(() => {
      const tela = w186.telaEditor();
      for (const c of [...window._todosCanvases, tela]) {
        c._simularPerda = false;
        c.dispatchEvent(new Event("contextrestored"));
      }
    });
  }
  await rodar(page, 6, 200);
  const edDepois = await page.screenshot({ animations: "disabled" });

  // --- 2. Testar 2D e 3D ---
  await clicar(p, "#ed-testar");
  await page.waitForFunction(() => window.testeDoEditor?.sim, null, { polling: 50, timeout: 60000 });
  await page.mouse.move(...longe);
  await rodar(page, 2);
  await clicar(p, "#teste-largar");
  await page.mouse.move(...longe);
  await ler(() => F.ate(180));

  const modosRes = {};
  for (const modo of ["simples", "3d"]) {
    await clicar(p, `[data-modo="${modo}"]`);
    await page.mouse.move(...longe);
    await rodar(page, 3, 200);
    if (!(await ler(() => testeDoEditor.pausado))) {
      await ler(() => document.querySelector('[data-teste="pausar"]').click());
      await rodar(page, 2);
    }

    if (provocarPerda) {
      await ler(() => {
        const telaT = document.getElementById("teste-tela");
        for (const c of [...window._todosCanvases, telaT]) {
          c._simularPerda = true;
          c.dispatchEvent(new Event("contextlost", { cancelable: true }));
          const g = c.getContext("2d");
          if (g) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); }
        }
      });
    }
    await rodar(page, 2);
    const durante = await ler(() => ({
      erro: !!testeDoEditor.erro,
      aviso: document.getElementById("teste-situacao").textContent,
      avisoVisivel: !document.getElementById("teste-situacao").hidden,
    }));

    if (provocarPerda) {
      await ler(() => {
        const telaT = document.getElementById("teste-tela");
        for (const c of [...window._todosCanvases, telaT]) {
          c._simularPerda = false;
          c.dispatchEvent(new Event("contextrestored"));
        }
      });
    }
    await rodar(page, 6, 200);
    await rodar(page, 12, 100);
    const aposEstado = await ler(() => ({
      erro: !!testeDoEditor.erro,
      aviso: document.getElementById("teste-situacao").textContent,
      avisoVisivel: !document.getElementById("teste-situacao").hidden,
    }));
    const depois = await page.screenshot({ animations: "disabled" });
    modosRes[modo] = { durante, aposEstado, depois };
  }

  const erros = [...p.erros];
  const consoleMsgs = [...p.console];
  await p.ctx.close();

  return {
    infoCanvas,
    editor: { perda: edPerda, vaziaDifDeAntes: edVazia ? diferenca(edAntes, edVazia).n : 0, depois: edDepois },
    testar: modosRes,
    erros,
    consoleMsgs,
  };
}

const srv = await servir({ V: lerLado(BASE), C: lerLado(CAND) });
const { b, info } = await abrirNavegador(o.motor);
let V, C, Vref, Cref;
try {
  V = await rodarFluxo(b, srv, "V", true);
  C = await rodarFluxo(b, srv, "C", true);
  Vref = await rodarFluxo(b, srv, "V", false);
  Cref = await rodarFluxo(b, srv, "C", false); // mesmo relógio F.agora, sem perda
} finally {
  await b.close();
  srv.fechar();
}

if (o.png) mkdirSync(o.png, { recursive: true });

const editorVC = diferenca(V.editor.depois, C.editor.depois);
const editorCvsRef = diferenca(C.editor.depois, Cref.editor.depois);
const editorVvsRef = diferenca(V.editor.depois, Vref.editor.depois);
const testar2dVC = diferenca(V.testar.simples.depois, C.testar.simples.depois);
const testar2dCvsRef = diferenca(C.testar.simples.depois, Cref.testar.simples.depois);
const testar2dVvsRef = diferenca(V.testar.simples.depois, Vref.testar.simples.depois);
const testar3dVC = diferenca(V.testar["3d"].depois, C.testar["3d"].depois);
const testar3dCvsRef = diferenca(C.testar["3d"].depois, Cref.testar["3d"].depois);
const testar3dVvsRef = diferenca(V.testar["3d"].depois, Vref.testar["3d"].depois);

if (o.png) {
  for (const [tag, pA, pB, d] of [
    ["editor-VC", V.editor.depois, C.editor.depois, editorVC],
    ["testar-2d-VC", V.testar.simples.depois, C.testar.simples.depois, testar2dVC],
    ["testar-3d-VC", V.testar["3d"].depois, C.testar["3d"].depois, testar3dVC],
  ]) {
    if (d.n > 0) {
      writeFileSync(`${o.png}/p6-${o.motor}-${o.pista}-${tag}-V.png`, pA);
      writeFileSync(`${o.png}/p6-${o.motor}-${o.pista}-${tag}-C.png`, pB);
      const diff = gerarDiffPng(pA, pB);
      if (diff) writeFileSync(`${o.png}/p6-${o.motor}-${o.pista}-${tag}-DIFF.png`, diff);
    }
  }
}

const resumo = {
  editorLimpouAntesDeRestaurar: C.editor.vaziaDifDeAntes > 1000,
  editorRecuperouExato: editorCvsRef.n === 0,
  editorDepoisIgualVC: editorVC.n === 0,
  testar2dDetectouPerda: C.testar.simples.durante.erro && C.testar.simples.durante.avisoVisivel,
  testar2dRecuperouExato: !C.testar.simples.aposEstado.erro && !C.testar.simples.aposEstado.avisoVisivel && testar2dCvsRef.n === 0,
  testar2dDepoisIgualVC: testar2dVC.n === 0,
  testar3dDetectouPerda: C.testar["3d"].durante.erro && C.testar["3d"].durante.avisoVisivel,
  testar3dRecuperouSemErro: !C.testar["3d"].aposEstado.erro && !C.testar["3d"].aposEstado.avisoVisivel,
  testar3dRecuperouIgualABase: testar3dVC.n === 0 && testar3dCvsRef.n === testar3dVvsRef.n,
  semErrosC: C.erros.length === 0,
};

const passou = Object.values(resumo).every(Boolean);

const limpar = (r) => ({
  infoCanvas: r.infoCanvas,
  editor: { perda: r.editor.perda, vaziaDifDeAntes: r.editor.vaziaDifDeAntes },
  testar: {
    simples: { durante: r.testar.simples.durante, aposEstado: r.testar.simples.aposEstado },
    "3d": { durante: r.testar["3d"].durante, aposEstado: r.testar["3d"].aposEstado },
  },
  erros: r.erros,
  consoleMsgs: r.consoleMsgs,
});

const obj = {
  prova: "prova6-contexto",
  ...info,
  base: BASE,
  candidata: CAND,
  pista: o.pista,
  metodo: "Simulação de perda via isContextLost()=true + evento contextlost + limpeza do backing store + evento contextrestored (sem perda real de GPU em software headless); comparado no mesmo instante F.agora contra controle sem perda (Vref e Cref) e contra v2.97 (V vs C).",
  comparacao: { editorVC, editorCvsRef, editorVvsRef, testar2dVC, testar2dCvsRef, testar2dVvsRef, testar3dVC, testar3dCvsRef, testar3dVvsRef },
  resumo,
  V: limpar(V),
  C: limpar(C),
  passou,
};

writeFileSync(saida, JSON.stringify(obj, null, 2) + "\n");
console.log("prova6-contexto", o.motor, o.pista, JSON.stringify(resumo), passou ? "PASSOU" : "REPROVOU");
process.exitCode = passou ? 0 : 1;
