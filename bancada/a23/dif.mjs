import { pathToFileURL } from "node:url"; import path from "node:path";
const imp = (r, f) => import(pathToFileURL(path.join(r, f)).href);
const RAPIER = (await imp("/tmp/gude-a23-pilha", "rapier2d-compat-0.14.0.es.js")).default; await RAPIER.init();
const B = await imp("/tmp/gude-a23-pilha", "blocos.js");
const an = B.montarPista(B.PISTAS_OFICIAIS[process.argv[2]], { quantas: 1000 });
const A = await imp("/tmp/gude-a23-pilha", "fisica.js"), P = await imp("/tmp/gude-a23-proto", "fisica.js");
const a = A.criarMundo(RAPIER, an.pista, {}).celulas;
// preparo é guardado por pista: refaz uma pista nova para o proto
const an2 = B.montarPista(B.PISTAS_OFICIAIS[process.argv[2]], { quantas: 1000 });
const b = P.criarMundo(RAPIER, an2.pista, {}).celulas;
let n = 0; for (let i = 0; i < a.valores.length; i++) if (a.valores[i] !== b.valores[i]) { if (n++ < 5) console.log("dif", i, a.valores[i], b.valores[i]); }
console.log("tam", a.valores.length, b.valores.length, "difs", n);
