let mod = null;
let carregando = null;
export function garantirDesenho() {
  if (mod) return Promise.resolve(mod);
  if (!carregando) carregando = import("./desenho.js").then((m) => { mod = m; return m; });
  return carregando;
}
export function desenhoCarregado() { return !!mod; }
