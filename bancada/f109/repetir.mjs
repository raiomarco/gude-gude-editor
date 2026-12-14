// Cada caso é compartilhado entre candidatas. Novas tomadas da base só
// começam depois da captura dos bytes da matriz, inclusive das variantes A/A.
import {readFileSync,existsSync} from 'node:fs'
import {loadavg} from 'node:os'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
export async function repetir({browser,casos,emPagina,provar,emitir,preservar}){
  const serie=process.env.F98C_REPETIR
  const tempo=!!process.env.F98C_TEMPO
  assert.equal(serie,'f73-'+process.env.GUDE_RTX3_PERFIL+'-w'+process.env.F93_WORKER+'-'+process.env.F93_CUSTO+'-d12')
  const fita=gunzipSync(readFileSync('dados/'+serie+'.jsonl.gz')).toString().trim().split('\n').map(JSON.parse)
  const fila=[],ms=[0.125,1,35.4,0.2,2,0.1,40,80,0.25,4]
  const chave=c=>[c.nome,c.w,c.h].join(':')
  const linhas=process.env.F109_RETOMAR
  const feitos=new Set(existsSync(linhas)?readFileSync(linhas,'utf8').split('\n').filter(l=>l.includes('"tipo":"base-extra"')).map(l=>{const r=JSON.parse(l);return chave(r.caso)+':'+r.j}):[])
  const alvos=new Map()
  for(const d of fita.filter(x=>x.tipo==='tomada'&&x.variantes.length)){
    const k=chave(d.caso)
    const grupo=alvos.get(k)??new Set()
    for(const v of d.variantes)grupo.add(v.quadro)
    alvos.set(k,grupo)
  }
  for(let j=0;j<300;j++)for(const [k,indices] of alvos){
    if(feitos.has(k+':'+j))continue
    const caso=casos.find(c=>chave(c)===k)
    const ref=fita.find(r=>r.tipo==='referencia'&&chave(r.caso)===k)
    assert.deepEqual(ref.caso,caso)
    const limite=Math.max(...indices)
    const atraso=ms[j%ms.length]
    const pausa=tempo?(!limite||atraso>=35?{A:atraso,O:0}:{A:0,O:atraso}):undefined
    fila.push(async()=>{
      const t=await emPagina(browser,'v27',caso,provar,false,{limite,alvos:[],pausa,alvoAbertura:limite===0?'':undefined})
      const {cam,efetiva,espera}=t.config.abertura
      assert.deepEqual(cam,ref.cam);assert.deepEqual(efetiva,ref.cam)
      assert.deepEqual(t.cortes,ref.cortes.slice(0,t.cortes.length))
      assert.deepEqual(t.quadros.map(({rgba,...q})=>q),ref.estados.slice(0,limite))
      const hashes=[t.abertura,...t.quadros.map(q=>q.rgba)]
      assert.equal(hashes.length,limite+1)
      if(tempo)assert('A' in espera&&(!limite||'O' in espera))
      preservar(hashes.map((h,i)=>[h,ref.ref[i]]))
      emitir({tipo:'base-extra',serie,caso,j,tempo,pausa,espera,cam,efetiva,hashes,carga:loadavg()[0]})
    })
  }
  const rodar=async()=>{while(fila.length){
    while(loadavg()[0]>60)await new Promise(ok=>setTimeout(ok,5000))
    const proxima=fila.shift()
    if(proxima)await proxima()
  }}
  await Promise.all(Array.from({length:3},rodar))
}
