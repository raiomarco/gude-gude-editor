import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const ler=nome=>readFileSync('dados/'+nome+'.jsonl','utf8').trim().split('\n').map(JSON.parse)
const fitas=nome=>ler(nome).filter(x=>x.tipo==='fita')
const sha=a=>createHash('sha256').update(a).digest('hex')
const rgba=new Map()
for(const f of readdirSync('dados/rgba')){
 const a=gunzipSync(readFileSync('dados/rgba/'+f))
 assert.equal(sha(a)+'.gz',f)
 assert.equal(a.length,520*520*4)
 rgba.set(sha(a),a)
}
const ref=fitas('foto').find(x=>x.id==='base')
const rara=fitas('foto').find(x=>x.id==='antes')
assert.deepEqual(rara.hashes.map(x=>x.slice(0,12)),['a9888de71451','20e05bc0dc76','a6b9cf809539'])
const evento=fitas('captura-6').find(x=>x.id==='antes')
assert.deepEqual(evento.hashes,rara.hashes)
assert.equal(evento.dados.real,rara.dados.real)
const a=evento.dados.novas,b=evento.dados.fontes
assert.equal(a[2],b[2])
assert.equal(evento.dados.repetir,ref.dados.real)
for(const x of [...fitas('mascara'),...fitas('geometria')]){
 const alvo=x.dados.meio?rara:ref
 assert.deepEqual(x.hashes,alvo.hashes)
 assert.equal(x.dados.real,alvo.dados.real)
 assert.deepEqual(x.dados.fontes,x.dados.meio?b:a)
 assert.equal(x.dados.repetir,x.dados.real)
 assert.deepEqual(x.cameras,ref.cameras)
}
const varredura=fitas('varrer').flatMap(x=>x.dados.serie)
assert.deepEqual(varredura.map(x=>x[0]).sort((a,b)=>a-b),Array.from({length:828},(_,i)=>i))
assert(!varredura.some(x=>x[1]===rara.dados.real))
const foto=ref.dados.serie.find(x=>x[0]===769)[1]
assert(fitas('captura-5').some(x=>x.id==='base'&&x.dados.real===foto))
for(const [nome,h1,h2] of [['máscara',a[1],b[1]],['rampa',a[0],b[0]],['ladrilho',ref.dados.real,rara.dados.real]]){
 const u=rgba.get(h1),v=rgba.get(h2)
 let n=0,alfa=0,max=0
 for(let i=0;i<u.length;i+=4){
  if(u.readUInt32LE(i)!==v.readUInt32LE(i))n++
  if(u[i+3]!==v[i+3])alfa++
  for(let k=i;k<i+4;k++)max=Math.max(max,Math.abs(u[k]-v[k]))
 }
 console.log(nome,{n,alfa,max})
}
function contar(lista){
 const m={}
 for(const x of lista)m[x]=(m[x]??0)+1
 return m
}
const minimo=ler('minimo').filter(x=>x.modo)
assert.equal(minimo.length,450)
for(const x of minimo){
 if(['junto','antes','depois','criar','micro','inverso','limpar'].includes(x.modo))assert.equal(x.h,a[1])
 if(['meio','ler','tarefa','raf','pattern','limpar-tarefa'].includes(x.modo))assert.equal(x.h,b[1])
}
console.log('Mínimo',contar(minimo.map(x=>x.h.slice(0,8))))
const isoladas=ler('alfas')
const [f,s]=['so-fill','so-stroke'].map(modo=>{
 const bytes=gunzipSync(readFileSync('dados/'+modo+'.gz'))
 const ensaios=isoladas.filter(x=>x.modo===modo)
 assert.equal(ensaios.length,10)
 assert(ensaios.every(x=>x.h===sha(bytes)))
 return bytes
})
const previsto=Buffer.alloc(f.length)
for(let i=3;i<f.length;i+=4)previsto[i]=Math.round(f[i]+s[i]*(1-f[i]/255))
assert.equal(sha(previsto),b[1])
console.log('Composição independente',sha(previsto))
const base=ler('base')
const registros=base.filter(x=>x.tipo==='base').sort((u,v)=>u.n-v.n)
const controles=base.filter(x=>x.tipo==='controle')
assert.equal(registros.length,300)
assert.equal(controles.length,300)
assert.equal(new Set(controles.map(x=>x.estadoSHA256)).size,1)
assert.equal(controles[0].estadoSHA256,ler('foto').find(x=>x.tipo==='prova').estadoSHA256)
for(const [i,x] of registros.entries()){
 assert.equal(x.n,i)
 assert.deepEqual(x.hashes,controles[i].hashes)
 assert(!x.hashes.some(h=>rara.hashes.includes(h)))
}
console.log('Base',contar(registros.map(x=>[x.camadas['-8|-1|0'],...x.hashes].map(h=>h.slice(0,8)).join(' '))))
const provas=readdirSync('dados').filter(x=>x.startsWith('recuperar-')).flatMap(x=>fitas(x.slice(0,-6)))
assert.equal(provas.length,18)
assert.equal(provas.filter(x=>x.dados.meio).length,6)
assert(provas.some(x=>x.fatias===13&&x.dados.meio))
for(const x of provas){
 assert.deepEqual(x.dados.diagnostico,[x.dados.meio?1018:0,0])
 assert.equal(x.dados.real,ref.dados.real)
 assert.deepEqual(x.hashes,ref.hashes)
 assert.deepEqual(x.dados.fontes,a)
}
console.log('Recuperação',provas.length)
const outros=fitas('f121')
assert.equal(outros.length,6)
const original=outros.find(x=>x.diagnostico.op==='controle')
for(const x of outros){
 assert.equal(x.diagnostico.copiou,x.diagnostico.op!=='controle')
 assert.deepEqual(x.cameras,original.cameras)
 assert(!x.hashes.some(h=>/^(1d6af7dbb45b|bcd6f21d2357|2540bd95817d)/.test(h)))
 const mudou=Object.keys(x.diagnostico.ladrilhos).filter(k=>x.diagnostico.ladrilhos[k]!==original.diagnostico.ladrilhos[k])
 assert.deepEqual(mudou,x.diagnostico.copiou?['-6|0|0']:[])
}
console.log('F121',contar(outros.map(x=>x.diagnostico.op)))
