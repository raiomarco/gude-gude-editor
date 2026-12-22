import {readFileSync,readdirSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const dir=import.meta.dirname+'/dados/'
const ler=f=>readFileSync(dir+f,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse)
const parcial=process.argv.includes('--parcial')
const alvo='aad3b9de4c9b8d2b41f3e056ca54898341e3540750b7385464ff66008eb44d40'
const trios=ler('alvo.jsonl').filter(r=>r.tipo==='trio')
if(!parcial)assert.equal(trios.length,600)
const h=[{},{},{}]
for(const r of trios){
 assert.deepEqual(r.ids,['base','local','treze'])
 assert.equal(new Set(r.estados).size,1)
 assert.equal(r.estados[0],trios[0].estados[0])
 r.hashes.forEach((x,i)=>h[i][x]=(h[i][x]||0)+1)
}
for(const hash of new Set(h.flatMap(x=>Object.keys(x)))){
 const rgba=gunzipSync(readFileSync(dir+hash+'-1280x720.rgba.gz'))
 assert.equal(rgba.length,1280*720*4)
 assert.equal(createHash('sha256').update(rgba).digest('hex'),hash)
}
console.log({trios:trios.length,h,alvo:h.map(d=>d[alvo]||0)})
for(const nome of ['recorte','vinte']){
 if(parcial&&!readdirSync(dir).includes(nome+'.jsonl'))continue
 const linhas=ler(nome+'.jsonl')
 const ed=new Map(),dados=new Map(),resultados={}
 for(const r of linhas){
  if(r.tipo==='edicoes'){
   assert.equal(r.dados.length,40)
   const p=ed.get(r.id)??{}
   if(p[r.lado])assert.deepEqual(p[r.lado],r.dados)
   p[r.lado]=r.dados;ed.set(r.id,p);continue
  }
  assert.equal(r.tipo,'imagem')
  for(const [c,f] of Object.entries(r.fotos)){
   const k=[r.perfil,r.dpr,r.worker,r.id,c].join('/')
   const d=dados.get(k)??{A:new Map(),B:new Map(),grupo:c.startsWith('duplicado')?'duplicado':nome==='recorte'?'f138':c.startsWith('inicio')?'inicio':c.startsWith('checkpoint')?'checkpoint':'editor'}
   assert.match(f.hash,/^[0-9a-f]{64}$/)
   assert(!d[r.lado].has(r.t))
   d[r.lado].set(r.t,f)
   dados.set(k,d)
  }
 }
 const pendentes=[]
 for(const [k,d] of dados){
  if(!d.A.size&&k.split('/')[2]==='1'){
   const chave=k.split('/');chave[2]='0'
   d.A=dados.get(chave.join('/'))?.A??new Map()
  }
  if(parcial&&(d.A.size<5||d.B.size<5))continue
  assert(d.A.size>=5&&d.B.size===5,k)
  const res=resultados[d.grupo]??={n:0,falhas:0}
  for(const [t,f] of d.B){
   res.n++
   const {hash,...estado}=f
   const {hash:ha,...ref}=d.A.get(t)
   assert.deepEqual(estado,ref,k)
   if(![...d.A.values()].some(a=>a.hash===hash)){
    res.falhas++;pendentes.push({k,t,hash,ha,controles:d.A.size})
   }
  }
 }
 console.log(nome,resultados,pendentes.length,pendentes.slice(0,10))
 if(!parcial)assert.equal(pendentes.length,0)
 if(!parcial&&nome==='vinte'){
  assert.equal(ed.size,3)
  assert.equal(resultados.editor.n,840)
  assert.equal(resultados.inicio.n,480)
  assert.equal(resultados.checkpoint.n,480)
 }
 if(!parcial&&nome==='recorte')assert.equal(resultados.duplicado.n,20)
 for(const [id,{A,B}] of ed){
  if(parcial&&(!A||!B))continue
  const brutos=B.filter((b,i)=>b.choques!==A[i].choques)
  console.log(id,'choques brutos diferentes',brutos.length)
  assert.deepEqual(A,B.map(({materializado,semContorno,...x})=>({...x,choques:materializado??x.choques})))
  console.log(id,A.length,'edições iguais',A.filter(e=>e.encaixe).length,'encaixes')
 }
}
if(!parcial){
 const horas=readFileSync(dir+'horas.tsv','utf8').trim().split('\n').slice(1).map(l=>l.split('\t'))
 assert.equal(horas.length,492)
 horas.forEach(([i,data,carga],j)=>{
  assert.equal(+i,j+108)
  assert(Date.parse(data)>Date.parse('2026-12-21T19:52:00-03:00')&&Number.isFinite(+carga))
 })
 trios.forEach((r,i)=>assert.equal(i,r.i))
 const antiga=ler('anterior.jsonl')
 assert.equal(antiga.length,2)
 for(const r of antiga){
  const base=ler('recorte.jsonl').find(b=>b.lado==='A'&&b.id===r.id&&b.perfil===r.perfil&&b.t===r.t)
  assert.equal(r.fotos['duplicado-0'].hash,base.fotos['duplicado-0'].hash)
  assert.notEqual(r.fotos['duplicado-1'].hash,base.fotos['duplicado-1'].hash)
  console.log(r.perfil,'controle anterior detectado')
 }
}
