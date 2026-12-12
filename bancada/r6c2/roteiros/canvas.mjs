// Guarda, em ordem, criação, mutações e chamadas da API 2D até o primeiro RAF.
function rastrearCanvas() {
  const eventos = [], ids = new WeakMap();
  let contador = 0;
  const valor = x => {
    if (typeof x === "number" && (!Number.isFinite(x) || Object.is(x,-0))) return String(x) + (Object.is(x,-0) ? " negativo" : "");
    if (x === undefined) return "undefined";
    if (x === null || typeof x !== "object") return x;
    if (Array.isArray(x) || ArrayBuffer.isView(x)) return Array.from(x,valor);
    if (x instanceof DOMMatrixReadOnly) return Array.from(x.toFloat64Array());
    if (Object.getPrototypeOf(x) === Object.prototype)
      return Object.fromEntries(Object.entries(x).map(([k,v])=>[k,valor(v)]));
    if (!ids.has(x)) ids.set(x,++contador);
    return [x.constructor.name,ids.get(x)];
  };
  for (const nome of ["Path2D","OffscreenCanvas"]) {
    const original = globalThis[nome];
    globalThis[nome] = new Proxy(original, {construct(alvo,args,newTarget) {
      const obj=Reflect.construct(alvo,args,newTarget);
      eventos.push([valor(obj),"criar",args.map(valor)]);
      return obj;
    }});
  }
  for (const tipo of [HTMLCanvasElement,OffscreenCanvas,Path2D,CanvasRenderingContext2D,
                      OffscreenCanvasRenderingContext2D,CanvasGradient,CanvasPattern]) {
    const proto=tipo.prototype;
    for (const [nome,d] of Object.entries(Object.getOwnPropertyDescriptors(proto))) {
      if (!d.configurable || nome==="constructor") continue;
      const campo=typeof d.value==="function" ? "value" : d.set ? "set" : null;
      if (!campo) continue;
      const original=d[campo];
      d[campo]=function(...args) {
        const evento=[valor(this),nome,args.map(valor)];
        eventos.push(evento);
        const result=Reflect.apply(original,this,args);
        if (result && typeof result==="object") evento.push(valor(result));
        return result;
      };
      Object.defineProperty(proto,nome,d);
    }
  }
  window.lerEventosCanvas = () => eventos.slice();
}
