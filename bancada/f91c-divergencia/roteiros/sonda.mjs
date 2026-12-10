export function instalarSonda() {
  const caminhos = new WeakMap(), tintas = new WeakMap(), superf = new WeakMap();
  let idSuperficie = 0, fase, comandos = [], eventos = [], estado, desenho;
  const agora = () => (window.f42RelogioReal ?? performance.now.bind(performance))();
  function valor(v) {
    if (v == null || typeof v !== "object") return v;
    if (caminhos.has(v)) return ["Path2D", caminhos.get(v).slice()];
    if (tintas.has(v)) return tintas.get(v);
    if (v instanceof DOMMatrixReadOnly) return v.toFloat64Array().join(",");
    if (typeof v.width === "number" && typeof v.height === "number") {
      if (!superf.has(v)) superf.set(v, ++idSuperficie);
      return [v.constructor.name, v.id || superf.get(v), v.width, v.height];
    }
    if (Array.isArray(v)) return v.map(valor);
    return v.constructor?.name ?? "objeto";
  }
  const Path = window.Path2D;
  window.Path2D = new Proxy(Path, {
    construct(Alvo, args) {
      const caminho = new Alvo(...args);
      caminhos.set(caminho, [["novo", ...args.map(valor)]]);
      return caminho;
    },
  });
  for (const nome of Object.getOwnPropertyNames(Path.prototype)) {
    if (nome === "constructor") continue;
    const fn = Path.prototype[nome];
    if (typeof fn !== "function") continue;
    Path.prototype[nome] = function (...args) {
      caminhos.get(this)?.push([nome, ...args.map(valor)]);
      return fn.apply(this, args);
    };
  }
  const relevante = ctx => fase && (ctx.canvas.id === "teste-tela" || fase === "recomeçar/0");
  for (const tipo of [CanvasRenderingContext2D, OffscreenCanvasRenderingContext2D]) {
    for (const nome of Object.getOwnPropertyNames(tipo.prototype)) {
      if (nome === "constructor") continue;
      const prop = Object.getOwnPropertyDescriptor(tipo.prototype, nome);
      if (!prop.configurable) continue;
      if (typeof prop.value === "function") {
        Object.defineProperty(tipo.prototype, nome, {...prop, value: function (...args) {
          const resultado = prop.value.apply(this, args);
          if (nome.startsWith("create") && (resultado instanceof CanvasGradient || resultado instanceof CanvasPattern)) {
            tintas.set(resultado, [nome, args.map(valor), []]);
          }
          if (relevante(this)) comandos.push([valor(this.canvas), nome, ...args.map(valor)]);
          return resultado;
        }});
      } else if (prop.set) {
        Object.defineProperty(tipo.prototype, nome, {...prop, set: function (v) {
          prop.set.call(this, v);
          if (relevante(this)) comandos.push([valor(this.canvas), nome + "=", valor(v)]);
        }});
      }
    }
  }
  for (const [tipo, nome] of [[CanvasGradient, "addColorStop"], [CanvasPattern, "setTransform"]]) {
    const fn = tipo.prototype[nome];
    tipo.prototype[nome] = function (...args) {
      tintas.get(this)?.[2].push([nome, ...args.map(valor)]);
      return fn.apply(this, args);
    };
  }
  const canonico = v => {
    if (v instanceof Map) return [...v].map(([k, item]) => [k, canonico(item)]);
    if (v instanceof Set || ArrayBuffer.isView(v)) return [...v].map(item => canonico(item));
    if (Array.isArray(v)) return v.map(item => canonico(item));
    if (!v || typeof v !== "object") return v;
    return Object.fromEntries(Object.keys(v).sort().filter(k => k !== "pista" && typeof v[k] !== "function")
      .map(k => [k, canonico(v[k])]));
  };
  window.f91Sonda = {
    marcar(evento, dado) { eventos.push({evento, ms: agora(), dado}); },
    iniciar(nome) { fase = nome; comandos = []; estado = null; desenho = null; },
    desenhar(d, sim, fracao, agora) {
      desenho = {limparSuperficie: d.limparSuperficie, fracao, agora,
        esperouEmCorrida: window.testeDoEditor.motor?.esperouEmCorrida};
      if (fase === "recomeçar/0") {
        estado = canonico({sim, fracao, agora, limparSuperficie: d.limparSuperficie});
        this.marcar("desenharQuadro");
      }
    },
    async terminar() {
      const nome = fase;
      fase = null;
      const tamanho = comandos.length;
      const comandosSha = await hash(comandos);
      if (nome !== "recomeçar/0") return {tamanho, comandosSha, desenho};
      return {tamanho, comandosSha, desenho, estadoSha: await hash(estado), estado, comandos, eventos};
    },
  };
  async function hash(dado) {
    const bytes = new TextEncoder().encode(JSON.stringify(dado));
    return new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)).toHex();
  }
}
