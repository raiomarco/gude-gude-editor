import assert from 'node:assert/strict'
import {readFileSync, readdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {definicaoDaPista} from '../pista.mjs'
const raiz = resolve(process.argv[2])
const V = await import(raiz + '/V/blocos.js')
const ids = new Set(Object.keys(V.PISTAS_OFICIAIS))
for (const dir of ['pistas-estresse','pistas-teste']) {
  for (const f of readdirSync('bancada/'+dir)) if (f.endsWith('.json')) ids.add(f.slice(0,-5))
}
for (const f of readdirSync('bancada').filter(f=>/^referencia-d0b95ec.*json$/.test(f))) {
  const ref = JSON.parse(readFileSync('bancada/'+f))
  for (const c of Array.isArray(ref.casos) ? ref.casos : []) ids.add(c.pista)
}
for (const id of ids) {
  const def = definicaoDaPista(V,id)
  const ref = V.montarPista(structuredClone(def)).pista.ladoDasParedes
  for (const versao of ['B','BF','todos']) {
    const {montarPista, garantirLados} = await import(raiz+'/'+versao+'/blocos.js')
    const pronta = montarPista(structuredClone(def),{lados:true}).pista
    const p = montarPista(structuredClone(def),{lados:false}).pista
    assert.equal(p.ladoDasParedes,null)
    garantirLados(p)
    const lados = p.ladoDasParedes
    assert.deepEqual(lados,pronta.ladoDasParedes)
    assert.deepEqual(lados,ref)
    assert.equal(lados.length,p.paredes.length)
    garantirLados(p)
    assert.equal(p.ladoDasParedes,lados)
    const antes = pronta.ladoDasParedes
    garantirLados(pronta)
    assert.equal(pronta.ladoDasParedes,antes)
  }
  console.log(id,ref.length)
}
for (const f of readdirSync('bancada/pistas-estresse').filter(f=>f.endsWith('.txt'))) {
  const codigo = readFileSync('bancada/pistas-estresse/'+f,'utf8')
  const {lerPista} = await import(raiz+'/B/codigo.js')
  const {garantirLados} = await import(raiz+'/B/blocos.js')
  const {codificar} = await import(raiz+'/B/codigo.js')
  const base = await import(raiz+'/V/codigo.js')
  const {pista:def,analise:{pista:p}} = lerPista(codigo,{paraEditar:true})
  assert.equal(codificar(def,'Bancada'),base.codificar(def,'Bancada'))
  const corrida = lerPista(codigo).analise.pista
  assert.equal(p.ladoDasParedes,null)
  garantirLados(p)
  assert.deepEqual(p.ladoDasParedes,corrida.ladoDasParedes)
  console.log(f,corrida.ladoDasParedes.length)
}

const antigo = readFileSync('bancada/pistas-teste/codigo-fora-do-campo.txt','utf8')
const C = await import(raiz+'/B/codigo.js')
const B = await import(raiz+'/B/blocos.js')
const ed = C.lerPista(antigo,{paraEditar:true})
assert.equal(ed.grande,true)
assert.throws(()=>C.lerPista(antigo),C.ErroDeCodigo)
assert.equal(ed.analise.pista.ladoDasParedes,null)
B.garantirLados(ed.analise.pista)
assert.deepEqual(ed.analise.pista.ladoDasParedes,V.montarPista(ed.pista).pista.ladoDasParedes)
console.log('codigo-fora-do-campo.txt',ed.analise.pista.paredes.length)
