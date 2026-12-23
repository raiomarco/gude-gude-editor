// F145: as setas de uma candidata contra as da v2.97, valor a valor, por Object.is, com a ordem; e setasDoPulo de 2, 3, 4 e 8.
const lista = (a, b) => {
  if (a.length !== b.length) return `${a.length} setas na v2.97, ${b.length} na candidata`;
  for (let i = 0; i < a.length; i++) {
    if (a[i].length !== b[i].length) return `seta ${i}: ${a[i].length} campos contra ${b[i].length}`;
    for (let k = 0; k < a[i].length; k++) if (!Object.is(a[i][k], b[i][k])) return `seta ${i}, campo ${k}: ${Object.is(a[i][k], -0) ? "-0" : a[i][k]} contra ${Object.is(b[i][k], -0) ? "-0" : b[i][k]}`;
  }
  return null;
};
export function congelar(pista) {   // (as duas leem a mesma montagem: quem escrever nela quebra na hora)
  for (const z of pista.zonas) { for (const q of z.poligono) Object.freeze(q); Object.freeze(z.poligono); Object.freeze(z); }
  Object.freeze(pista.zonas);
  return pista;
}
export function novaConta() { return { estados: 0, setas: 0, valores: 0, vazias: 0, diferentes: 0, primeira: null }; }
let anterior = null;   // (a lista da candidata na chamada de antes)
export function conferir(V, C, pista, conta, onde) {
  const a = V.preparar(pista), b = C.preparar(pista);
  let erro = lista(a, b);
  if (!erro && b === anterior) erro = "a lista é a mesma da chamada anterior (setasDoPulo guarda por identidade)";
  anterior = b;
  conta.estados++; conta.setas += a.length; if (!a.length) conta.vazias++;
  for (const s of a) conta.valores += s.length;
  for (const pulo of [2, 3, 4, 8]) if (!erro) { const e = lista(V.setasDoPulo(pulo), C.setasDoPulo(pulo)); if (e) erro = `pulo ${pulo}: ${e}`; }
  if (erro) { conta.diferentes++; conta.primeira ??= { ...onde, erro }; }
  return !erro;
}
