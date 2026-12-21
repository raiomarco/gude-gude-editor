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
let seed = 135
const B = await import(raiz+'/B/blocos.js')
function cortes(def,ref) {
  const total=2*ref.length
  assert(total>=50)
  const pontos=[]
  while(pontos.length<50) {
    seed=(Math.imul(1664525,seed)+1013904223)>>>0
    const ponto=1+Math.floor(seed/2**32*total)
    if(pontos.includes(ponto)) continue
    pontos.push(ponto)
    const p=B.montarPista(structuredClone(def),{lados:false}).pista
    let chamadas=0
    assert.equal(B.adiantarLados(p,()=>++chamadas===ponto),false)
    assert.equal(chamadas,ponto)
    assert.equal(p.ladoDasParedes,null)
    B.garantirLados(p)
    assert.deepEqual(p.ladoDasParedes,ref)
  }
  console.log('cortes',pontos.join(','))
}
for (const id of ids) {
  const def = definicaoDaPista(V,id)
  const ref = V.montarPista(structuredClone(def)).pista.ladoDasParedes
  for (const versao of ['B','todos']) {
    const {montarPista, garantirLados} = await import(raiz+'/'+versao+'/blocos.js')
    const pronta = montarPista(structuredClone(def),{lados:true}).pista
    if(versao==='B') cortes(def,pronta.ladoDasParedes)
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
  cortes(def,B.montarPista(structuredClone(def),{lados:true}).pista.ladoDasParedes)
  console.log(f,corrida.ladoDasParedes.length)
}

const antigo = readFileSync('bancada/pistas-teste/codigo-fora-do-campo.txt','utf8')
const C = await import(raiz+'/B/codigo.js')
const ed = C.lerPista(antigo,{paraEditar:true})
assert.equal(ed.grande,true)
assert.throws(()=>C.lerPista(antigo),C.ErroDeCodigo)
assert.equal(ed.analise.pista.ladoDasParedes,null)
B.garantirLados(ed.analise.pista)
assert.deepEqual(ed.analise.pista.ladoDasParedes,V.montarPista(ed.pista).pista.ladoDasParedes)
cortes(ed.pista,ed.analise.pista.ladoDasParedes)
console.log('codigo-fora-do-campo.txt',ed.analise.pista.paredes.length)
