import {createHash} from "node:crypto";
import { conferir, novaCena } from "./captura.mjs";
import assert from "node:assert/strict";

export async function compararImagem({ tomar, nomes, emitir, minimo, rtx, bloqueadas, tomarAbertura, prefixo, antecipar }) {
  novaCena();
  const base = await tomar("base");
  assert(base.length > 0);
  const hashes = base.map(() => new Map());
  let controles = 0, aberturas = 0;
  function registrar(quadros, parcial=false) {
    if(parcial) assert(quadros.length<=base.length && quadros.length>0);
    quadros.forEach(({hash,estado},i)=>{
      const diverge=hash!==base[i]?.hash || estado!==base[i]?.estado;
      conferir(hash,diverge);
      if (diverge && base[i]) conferir(base[i].hash,true);
    });
    assert.deepEqual(quadros.map(q => q.estado), (parcial ? base.slice(0,quadros.length) : base).map(q => q.estado), "Estado ou câmera divergiu no A/A");
    for (const [i, { hash }] of quadros.entries()) {
      assert.match(hash, /^[0-9a-f]{64}$/);
      hashes[i].set(hash, (hashes[i].get(hash) ?? 0) + 1);
    }
    controles++;
    aberturas++;
    emitir({ tipo: "controle", tomada: controles, parcial, estadoSHA256: createHash("sha256").update(JSON.stringify(quadros.map(q=>q.estado))).digest("hex"), hashes: quadros.map(q => q.hash) });
  }
  async function registrarAbertura(quadro = null) {
    quadro ??= await tomarAbertura();
    if (quadro.hash !== base[0].hash) {
      conferir(quadro.hash, true); conferir(base[0].hash,true);
    }
    assert.equal(quadro.estado, base[0].estado, "A câmera da abertura divergiu no A/A");
    assert.match(quadro.hash, /^[0-9a-f]{64}$/);
    const controlesDaAbertura = hashes[0];
    controlesDaAbertura.set(quadro.hash, (controlesDaAbertura.get(quadro.hash) ?? 0) + 1);
    emitir({ tipo: "controle-abertura", tomada: ++aberturas, hash: quadro.hash });
  }
  registrar(base);
  registrar(await tomar("base"));
  // Duas tomadas estáveis bastam. Se a abertura oscilar, forme antes
  // o conjunto de pelo menos cinco controles. Ausências exigem 300.
  if (hashes.some(h=>h.size>1)) minimo=Math.max(minimo,5);
  else minimo=2;
  while (aberturas < minimo) {
    if (tomarAbertura && hashes.slice(1).every(h=>h.size===1)) await registrarAbertura();
    else registrar(await tomar("base"));
  }

  // Cada tomada tem página e contexto próprios. A/A primeiro. A janela
  // composta precisa ser a ativa durante o hover, portanto roda sozinha.
  const lote = base[0].estado.includes('"nome":"início"') ? 1 : Number(process.env.PAGINAS ?? 2);
  // Composição acelerada da F52 e ciclo de reentrada. Além das duas tomadas sequenciais,
  // submeter a base à mesma concorrência das candidatas.
  if (rtx && (prefixo || antecipar || base[0].estado.includes('"nome":"editor antes"')) && lote > 1) {
    for(const q of await Promise.all(Array.from({length:lote},()=>tomar("base")))) registrar(q);
  }
  for (let j = 0; j < nomes.length; j += lote) {
    const ids = nomes.slice(j, j+lote).filter(id=>!bloqueadas.has(id));
    const resultados = await Promise.allSettled(ids.map(tomar));
    // Salve todas as variantes do lote antes de iniciar qualquer repetição.
    for (const r of resultados) if (r.status==="fulfilled") {
      for (let i=0;i<Math.max(base.length,r.value.length);i++) {
        if (r.value[i]?.hash === base[i]?.hash && r.value[i]?.estado === base[i]?.estado) continue;
        if(base[i]) conferir(base[i].hash,true);
        if(r.value[i]) conferir(r.value[i].hash,true);
      }
    }
    for (const [k, nome] of ids.entries()) {
      if (resultados[k].status === "rejected") continue;
      const alvo = resultados[k].value;
      const indices = Array.from({ length: Math.max(alvo.length, base.length) }, (_, i) => i);
      const estados = indices.filter(i => alvo[i]?.estado !== base[i]?.estado);
      const ausentes = () => indices.filter(i => !hashes[i]?.has(alvo[i]?.hash));
      if (ausentes().length || estados.length) {
        emitir({ tipo: "investigacao", nome, estados, controles, aberturas,
          ausentes: ausentes().map(i => [i, alvo[i]?.hash, [...(hashes[i] ?? [])]]) });
      }
      // Guardamos os dois RGBA antes de investigar. A série vai até 300
      // controles mesmo que a variante apareça já na primeira repetição.
      const faltam = ausentes();
      if (!estados.length && faltam.length) {
        if (tomarAbertura && faltam.every(i => i === 0)) {
          while (aberturas < 300) {
            const n = Math.min(3, 300 - aberturas);
            const grupo = await Promise.all(Array.from({length:n}, () => tomarAbertura()));
            for (const q of grupo) await registrarAbertura(q);
          }
        } else {
          // Uma tomada parcial conta apenas para os quadros efetivamente lidos.
          const fim=Math.max(...faltam);
          const total=()=>[...hashes[fim].values()].reduce((a,b)=>a+b,0);
          while (total()<300) {
            const quantas=Math.min(lote === 1 ? 1 : 3,300-total());
            const grupo=await Promise.all(Array.from({length:quantas},()=>prefixo?prefixo(fim):tomar("base")));
            for(const quadros of grupo) {
              if(prefixo)assert.equal(quadros.length,fim+1);
              registrar(quadros,!!prefixo);
            }
          }
        }
      }
      const rgba = ausentes();
      emitir({ tipo: "prova", nome, quadros: alvo.length, controles, aberturas, estados, rgba,
        variantes: hashes.flatMap((h, i) => h.size > 1 ? [[i, Object.fromEntries(h)]] : []),
        quadrosB: alvo.map(q => q.hash) });
      if (estados.length || rgba.length) bloqueadas.add(nome);
    }
    for(const r of resultados) if (r.status === "rejected") throw r.reason;
  }
}
