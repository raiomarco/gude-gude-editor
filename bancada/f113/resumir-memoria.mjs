import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {join} from "node:path";
const ler = (lado, w) => {
  const [perfil,...dados]=readFileSync(join(process.argv[2],`memoria-${lado}-${w}.jsonl`),"utf8").trim().split("\n").map(JSON.parse);
  assert.match(perfil.renderer,/ANGLE \(NVIDIA, Vulkan/);
  const esperado=[["inicio",0],["editor",0]];
  for(let i=1;i<=10;i++) esperado.push(["testar",i],["voltar",i]);
  esperado.push(["lista",0]);
  for(const n of [40,80,120,160,200]) esperado.push(["abrir",n],["lista",n]);
  assert.deepEqual(dados.map(x=>[x.fase,x.n]),esperado);
  for(const x of dados) {
    assert(x.lado===lado && x.worker===!!w && x.carga<10 && x.fim<10 && !x.estado.erro);
    if(x.fase==="testar") assert(x.estado.passos>=48 && x.estado.ativo===!!w && !!x.motor===!!w && x.estado.modo===(x.n%2?"simples":"3d"));
    if(x.fase==="abrir") assert.equal(x.estado.blocos,x.n);
    if(!w || (lado==="opt" && ["voltar","lista"].includes(x.fase))) assert.equal(x.motor,null);
    for(const k of ["heap","buffers"]) assert.equal(x[k],x.pagina[k]+(x.motor?.[k]??0));
  }
  return dados;
};
console.log("worker\tfase\tn\theap_A\theap_B\tbuffers_A\tbuffers_B\tdelta_heap\tdelta_buffers");
for(const w of [0,1]) {
  const a=ler("antes",w),b=ler("opt",w);
  for(const [i,x] of a.entries()){
    const y=b[i];
    console.log([w,x.fase,x.n,x.heap,y.heap,x.buffers,y.buffers,y.heap-x.heap,y.buffers-x.buffers].join("\t"));
  }
}
