// Gestos da série v300-tempos. Esta sonda fica no escopo do módulo editor.js.
export const editor = `
window.medirArrasto = def => {
  abrirDefinicao(def);
  const b = rascunho.blocos.find(b => !/^(comeco|final|arco|portal|botao|porta)/.test(b.tipo) && !BLOCOS[b.tipo].semGiro);
  const c = infoDe(b.id).caixa, r = tela.getBoundingClientRect();
  cam.zoom = .45; cam.x = (c.x1+c.x2)/2; cam.y = (c.y1+c.y2)/2;
  marcados = new Set([b.id]);
  const sx = r.width/2, sy = r.height/2;
  comecarAMover(b.id, ...paraMundo(sx,sy), true);
  $("ed-ima").checked = true;
  if (arraste.ids.length !== 1) throw Error("grupo inesperado");
  const mover = i => {
    const anterior = ultimoDesenho;
    tela.dispatchEvent(new PointerEvent("pointermove", { clientX: r.left+sx+130+i, clientY: r.top+sy+2, pointerType: "mouse", buttons: 1 }));
    if (!montagemPendente) throw Error("sem movimento");
    quadro(performance.now());
    if (montagemPendente || anterior === ultimoDesenho) throw Error("sem desenho");
    return Number(arraste.encaixou);
  };
  mover(0);
  let encaixes = 0;
  const a = performance.now();
  for (let i=1; i<=3; i++) encaixes += mover(i);
  const quadro1 = (performance.now()-a)/3;
  const origem = arraste.origens.get(b.id);
  if (origem.x === b.x && origem.y === b.y) throw Error("peça parada");
  return { ms: { quadro1 }, estado: { id: b.id, x: b.x, y: b.y, encaixes, cam: [cam.x,cam.y,cam.zoom] } };
};
`;
export const externo = "\nwindow.ext = { aoTestar, desenharQuadroDoTeste, escolherModoDoTeste, sairDoTeste };\n";

// Executada pelo Playwright na página. Testar já carregou o Rapier quando começa o relógio.
export async function medir({ pr, pista, def }) {
  await document.fonts.ready;
  if (pr === "arrasto-reuso") return window.medirArrasto(def);
  const { ext, testeDoEditor: t } = window, cache = pr === "desenho-cache";
  if (cache) {
    def = structuredClone((await import("./blocos.js")).PISTAS_OFICIAIS.cima1);
    def.tema = "floresta";
  }
  const n = cache ? 1000 : 200;
  document.getElementById("teste-quantas").value = String(n);
  ext.escolherModoDoTeste(cache ? "3d" : "simples");
  const abrir = () => {
    const erro = ext.aoTestar(def, () => {});
    if (erro || t.erro) throw Error(erro || "erro no Testar");
  };
  abrir();
  const limite = performance.now() + 30000;
  while (!t.sim) {
    if (t.erro || performance.now() >= limite) throw Error("Testar não abriu");
    await new Promise(r => setTimeout(r, 5));
  }
  if (cache && !t.desenho) ext.desenharQuadroDoTeste(performance.now());
  if (cache && !t.desenho) throw Error("3D inicial");
  ext.escolherModoDoTeste("3d");
  ext.sairDoTeste();
  const desenhar = () => ext.desenharQuadroDoTeste(1000);
  const inicio = performance.now();
  abrir();
  if (!t.sim || t.desenho) throw Error("montagem não está pronta");
  t.pausado = true;
  const antes = performance.now();
  desenhar();
  const fim = performance.now();
  const ms = cache ? { reabrir: fim-inicio } : { primeiro: fim-antes };
  const estado = { cam: [t.cam.x,t.cam.y,t.cam.zoom], canhoes: t.pista.canhoes?.length || 0, bolinhas: t.sim.bolinhas.length };
  if (estado.bolinhas !== n || (!cache && estado.canhoes !== (pista === "canhoes-198" ? 198 : 18))) throw Error("pista inesperada");
  if (cache) {
    const b = t.sim.bolinhas[0];
    t.cam.x = b.x; t.cam.y = b.y;
    estado.centro = [b.x,b.y];
    const zoom = i => { t.cam.zoom = i%2 ? 1.5 : 1; desenhar(); };
    zoom(0); zoom(1);
    const a = performance.now();
    for (let i=0; i<6; i++) zoom(i);
    ms.zoom = (performance.now()-a)/6;
  } else if (pr === "cores-canhao") {
    const a = performance.now();
    for (let i=0; i<8; i++) desenhar();
    ms.quadro = (performance.now()-a)/8;
  }
  if (t.erro || t.modo !== "3d" || !t.desenho || t.sim.passos !== 0) throw Error("3D parado não confirmado");
  return { ms, estado };
}
