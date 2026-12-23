// F150, prova de imagem no Chrome: editor, Testar, volta, início e outra pista, quadro a quadro, com relógio e sorteio fixos.
// uso: node imagem.mjs <antes> <depois> <software|gpu> <dpr> [pista]     saída 0 = todas iguais
import { navegador } from "../f142/comum.mjs";
import { abrir, abrirPista, sair, servidor, testar, voltar } from "./pagina.mjs";
const [antes, depois, raster = "software", dpr = "1", id = "cima1"] = process.argv.slice(2);
const s = await servidor({ antes, depois }), { b, info } = await navegador(raster), r = {};
for (const lado of ["antes", "depois"]) {
  const page = await abrir(b, s.origem, lado, Number(dpr), "pc", true), fotos = r[lado] = [];
  // (a foto passa por uma cópia: ler a própria tela faria o Chrome tirá-la da placa)
  const quadros = async (onde, tela, n) => { fotos.push(...await page.evaluate(async ([onde, tela, n]) => {
    const t = document.getElementById(tela), saida = [];
    for (let k = 0; k < n; k++) {
      await __quadro();
      const c = new OffscreenCanvas(t.width, t.height), g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(t, 0, 0);
      const h = await crypto.subtle.digest("SHA-256", g.getImageData(0, 0, c.width, c.height).data);
      saida.push([`${onde} q${k} ${t.width}x${t.height}`, [...new Uint8Array(h)].slice(0, 8).map((x) => x.toString(16).padStart(2, "0")).join("")]);
    }
    return saida;
  }, [onde, tela, n])); };
  const roda = async (tela, y) => { await page.evaluate(([tela, y]) => { for (let k = 0; k < 24; k++) document.getElementById(tela).dispatchEvent(new WheelEvent("wheel", { deltaY: y, clientX: 640, clientY: 400, cancelable: true })); }, [tela, y]); };
  for (const pista of [id, "cima3"]) {
    await abrirPista(page, pista); await quadros(`${pista} editor`, "ed-tela", 14);
    for (const volta of [1, 2]) {
      await testar(page); await quadros(`${pista} testando ${volta}`, "teste-tela", 14);
      await roda("teste-tela", -100); await quadros(`${pista} Testar perto ${volta}`, "teste-tela", 4); await roda("teste-tela", 100); await quadros(`${pista} Testar longe ${volta}`, "teste-tela", 4);
      await voltar(page); await quadros(`${pista} voltou ${volta}`, "ed-tela", 14);
    }
    await roda("ed-tela", -100); await quadros(`${pista} editor perto`, "ed-tela", 25); await roda("ed-tela", 100); await quadros(`${pista} editor longe`, "ed-tela", 25);
    await sair(page);
  }
  await page.context().close();
}
await b.close(); await s.fechar();
const dif = r.antes.filter(([n, h], i) => r.depois[i]?.[0] !== n || r.depois[i][1] !== h).map(([n]) => n), distintas = new Set(r.antes.map((q) => q[1])).size;
console.log(JSON.stringify({ ...info, raster, dpr, pista: id, imagens: r.antes.length, distintas, diferentes: dif.length, dif: dif.slice(0, 10) }));
process.exit(dif.length || r.antes.length !== r.depois.length || distintas < 20 || process.exitCode ? 1 : 0);
