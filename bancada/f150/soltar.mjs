// F150, prova em Node: as imagens guardadas são soltas na hora certa, e nenhum quadro muda.
// Compara, quadro a quadro, todos os comandos da tela visível (a imagem pronta entra pelo conteúdo dela) e quantos canvas
// já foram criados. No lado «depois» confere também o que ficou vivo. Como no navegador, mudar a largura limpa o canvas e
// desenhar um canvas de 0 px lança InvalidStateError.
// uso: node soltar.mjs <antes> <depois>      saída 0 = igual; 1 = acusou; 2 = o roteiro quebrou
import { definicao } from "../f148/pistas.mjs";
import { carregar, doisLados, esperarAte, fila, ids, porDom, relogio, telas } from "../f148/pagina.mjs";
const [a, b] = process.argv.slice(2);
if (b !== "--lado") doisLados(import.meta.url, a, b);

porDom();
const P = globalThis.Element.prototype, prontas = { "ed-tela": new Set(), "teste-tela": new Set() };
for (const lado of ["width", "height"]) Object.defineProperty(P, lado, { configurable: true, get() { return this["_" + lado]; }, set(v) { this["_" + lado] = v; this._c = undefined; } });
const caixa = P.getBoundingClientRect, contexto = P.getContext;
P.getBoundingClientRect = function () {
  if (this !== ids["ed-tela"]) return caixa.call(this);
  const v = ids["editor"].hidden || ids["ed-construcao"].hidden ? [0, 0] : [1280, 800];
  return { left: 0, top: 0, right: v[0], bottom: v[1], width: v[0], height: v[1], x: 0, y: 0 };
};
P.getContext = function () {
  if (this.comGuarda) return this.comGuarda;
  const deQuem = () => Object.keys(prontas).find((id) => ids[id] === this);
  const vazia = (q) => { if (q && (q.width === 0 || q.height === 0)) throw new DOMException("a imagem tem 0 px", "InvalidStateError"); };
  return this.comGuarda = new Proxy(contexto.call(this), {
    get: (t, k) => k === "drawImage" ? (q, ...v) => { vazia(q); if (v.length === 4 && deQuem()) prontas[deQuem()].add(q); return t.drawImage(q, ...v); }
      : k === "createPattern" ? (q, ...v) => { vazia(q); return t.createPattern(q, ...v); } : t[k],
    set: (t, k, v) => { t[k] = v; return true; } });
};
console.error = () => {};   // (o Testar escreve ali o erro que a prova já conta)
const { E, X, PISTAS_OFICIAIS } = await carregar(a), WA = globalThis.WebAssembly;

const visivel = () => !ids["teste-externo"].hidden ? "teste-tela" : !ids["editor"].hidden && !ids["ed-construcao"].hidden ? "ed-tela" : null;
const estado = (onde, falhas = [], mais = {}) => {
  const v = visivel(), t = v && ids[v];
  console.log(JSON.stringify({ onde, visivel: v, tamanho: t && `${t.width}x${t.height}`, tela: t && t.__h(), criadas: telas.criadas, marcados: fila.map((q) => q[1].name).join(), ...mais, falhas }));
};
function quadros(onde, n) {
  for (let k = 0; k < n; k++) {
    const falhas = []; relogio.agora += 17;
    for (const [, f] of fila.splice(0)) try { f(relogio.agora); } catch (e) { falhas.push(`quadro lançou ${e.name}`); }
    if (visivel() === "teste-tela" && X.teste.erro) falhas.push("o Testar mostrou erro");
    estado(`${onde} q${k}`, falhas);
  }
}
const vivas = (id) => [...prontas[id]].filter((c) => c.width * c.height > 0).length;
const soltou = (...qs) => qs.flatMap((id) => [...(vivas(id) ? [`${id}: ${vivas(id)} imagens prontas vivas`] : []), ...(ids[id].width * ids[id].height > 300 * 150 ? [`${id} escondida com ${ids[id].width}x${ids[id].height}`] : [])]);
const roda = (id, deltaY, vezes) => { for (let k = 0; k < vezes; k++) ids[id].dispatchEvent({ type: "wheel", deltaY, clientX: 640, clientY: 400, preventDefault() {}, stopPropagation() {} }); };
// (perto o bastante para a imagem não caber, e de volta: a mesma imagem tem de servir)
const irEVoltar = (id, onde) => { roda(id, -100, 24); quadros(`${onde} perto`, 25); roda(id, 100, 24); quadros(`${onde} longe`, 25); };
const usou = (id, espera) => (espera && !prontas[id].size ? [`${id}: nenhuma imagem pronta foi usada (a prova não valeria)`] : []);

for (const [pista, dpr, noEditor, noTestar] of [["cima1", 1, true, true], ["cima3", 1, true, true], ["cima3", 2, false, false], ["tudo-caro", 2, true, true]]) {
  globalThis.devicePixelRatio = dpr; for (const s of Object.values(prontas)) s.clear();
  const onde = `${pista} ${dpr}x`;
  E.abrirDefinicao(definicao(PISTAS_OFICIAIS, pista)); quadros(`${onde} aberta`, 14);
  estado(`${onde} aberta`, usou("ed-tela", noEditor));
  irEVoltar("ed-tela", `${onde} editor`);
  for (const volta of [1, 2]) {
    E.testar(); await esperarAte(() => X.teste.sim, `simulação de ${pista}`);
    estado(`${onde} testando ${volta}`, soltou("ed-tela"));
    quadros(`${onde} testando ${volta}`, 14); ids["teste-largar"].click(); quadros(`${onde} largou ${volta}`, 6);
    estado(`${onde} testou ${volta}`, usou("teste-tela", noTestar));
    if (volta === 1) irEVoltar("teste-tela", `${onde} Testar`);
    ids["teste-voltar"].click(); estado(`${onde} voltou ${volta}`, soltou("teste-tela"));
    quadros(`${onde} voltou ${volta}`, 14);
  }
  E.reanalisar(); quadros(`${onde} editou`, 14);
  // (o Testar recusou: o editor continua na tela, do mesmo tamanho)
  globalThis.WebAssembly = undefined; try { E.testar(); } finally { globalThis.WebAssembly = WA; }
  estado(`${onde} recusou`, ids["ed-tela"].width === 1280 * dpr && ids["ed-tela"].height === 800 * dpr ? [] : ["o editor ficou com a tela encolhida"]);
  quadros(`${onde} recusou`, 14);
  for (let k = 0; k < 2 && !ids["ed-construcao"].hidden; k++) ids["ed-sair"].click();   // (o 1º pode pedir confirmação)
  estado(`${onde} início`, [...(ids["ed-construcao"].hidden ? [] : ["não saiu da pista"]), ...soltou("ed-tela", "teste-tela")]);
  quadros(`${onde} início`, 2);
  // (a placa caiu com as duas telas escondidas: a próxima pista tem de sair igual)
  for (const id of ["ed-tela", "teste-tela"]) ids[id].dispatchEvent({ type: "contextrestored" });
}
process.exit(0);
