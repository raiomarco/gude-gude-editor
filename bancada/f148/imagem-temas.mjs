// F148, prova de imagem da branch desenho-cache (navegador; só a liderança marca). Reusa o comum.mjs da F142.
// Na mesma visita: os 8 temas em 3D, ida e volta, e depois o PRIMEIRO desenho, ainda aberto, noutra câmera, com as texturas dele já fora da lista.
// uso: node imagem-temas.mjs <antes> <depois> [software|gpu] [dpr]      saída 0 = todas as imagens iguais
import { abrir, navegador, servir } from "../f142/comum.mjs";
const [antes, depois, raster = "software", dpr = "1"] = process.argv.slice(2);
const s = await servir({ antes, depois }, (fonte) => fonte), { b, info } = await navegador(raster), r = {};
for (const lado of ["antes", "depois"]) {
  const page = await abrir(b, s.origem, lado, Number(dpr));
  r[lado] = await page.evaluate(async ([lado, dpr]) => {
    const imp = (f) => import(`/${lado}/${f}`), D = await imp("desenho.js"), F = await imp("fisica.js"), B = await imp("blocos.js"), { TEMAS } = await imp("temas.js");
    const RAPIER = (await imp("rapier2d-compat-0.14.0.es.js")).default; await RAPIER.init();
    const pista = B.montarPista(B.PISTAS_OFICIAIS.cima1, { quantas: 1000 }).pista, sim = F.criarSimulacao(RAPIER, pista, { quantas: 200, semente: 1 });
    sim.bolinhas.forEach((q, i) => { q.skin = 1 + (i % 5); });
    const c = document.createElement("canvas"); c.width = 1280 * dpr; c.height = 800 * dpr; const daTela = c.getContext("2d");
    const l = pista.largada, cx = (pista.caixa.x1 + pista.caixa.x2) / 2, cy = (pista.caixa.y1 + pista.caixa.y2) / 2;
    const foto = async (d, cam, g = daTela) => {   // (60 quadros parados: os ladrilhos chegam aos poucos)
      for (let k = 0; k < 60; k++) { D.desenharQuadro(d, g, cam, c.width, c.height, dpr, sim, 0, 1000); await new Promise((ok) => requestAnimationFrame(ok)); }
      const h = await crypto.subtle.digest("SHA-256", g.getImageData(0, 0, c.width, c.height).data); return [...new Uint8Array(h)].slice(0, 8).map((x) => x.toString(16).padStart(2, "0")).join("");
    };
    const perto = { x: l?.x || cx, y: l?.y || cy, zoom: 0.9 }, longe = { x: cx, y: cy, zoom: 0.5 }, temas = Object.keys(TEMAS), saida = []; let primeiro = null;
    for (const tema of [...temas, ...temas.toReversed()]) {
      const d = D.criarDesenho(pista, { ...D.VISUAL_PADRAO, tema }); primeiro ??= d;
      saida.push([`${tema} perto`, await foto(d, perto)], [`${tema} longe`, await foto(d, longe)]); if (d !== primeiro) D.liberarDesenho(d);
    }
    // (a volta termina no primeiro tema: abre outros dois para ele sair da lista)
    for (const tema of temas.slice(1, 3)) D.liberarDesenho(D.criarDesenho(pista, { ...D.VISUAL_PADRAO, tema }));
    saida.push(["primeiro desenho, ainda aberto", await foto(primeiro, { ...perto, x: perto.x + 900, zoom: 1.3 })]);
    // (o padrão copia a textura no primeiro uso: só noutro canvas uma textura estragada aparece)
    const c2 = document.createElement("canvas"); c2.width = c.width; c2.height = c.height;
    saida.push(["primeiro desenho, noutro canvas", await foto(primeiro, { ...perto, x: perto.x + 900, zoom: 1.3 }, c2.getContext("2d"))]);
    return saida;
  }, [lado, Number(dpr)]);
  await page.context().close();
}
await b.close(); await s.fechar();
const dif = r.antes.filter(([n, h], i) => r.depois[i]?.[0] !== n || r.depois[i][1] !== h).map(([n]) => n), distintas = new Set(r.antes.map((q) => q[1])).size;
console.log(JSON.stringify({ ...info, raster, dpr, imagens: r.antes.length, distintas, diferentes: dif.length, dif }));
process.exit(dif.length || distintas < 16 || process.exitCode ? 1 : 0);
