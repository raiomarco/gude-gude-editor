import {createHash} from 'node:crypto'
import {loadavg} from 'node:os'
import assert from 'node:assert/strict'
import {novaCena,finalizarTrio,conferir} from './captura.mjs'
export async function compararImagem({tomar,emitir}){
 const ids=['base','local','treze'], salvos=new Set()
 for(let i=0;i<Number(process.env.N||600);i++){
  while(loadavg()[0]>60)await new Promise(r=>setTimeout(r,15000))
  const ref=[];ref[10]='guardar'
  novaCena(3,ref)
  const fitas=await Promise.all(ids.map(id=>tomar(id)))
  finalizarTrio()
  const hashes=fitas.map(f=>f[10].hash)
  for(const h of hashes)if(!salvos.has(h)){conferir(h,true);salvos.add(h)}
  const estados=fitas.map(f=>f.map(q=>q.estado))
  emitir({tipo:'trio',i,ids,hashes,estados:estados.map(e=>createHash('sha256').update(JSON.stringify(e)).digest('hex')),quadro:i===0||new Set(hashes).size>1?estados.map(e=>JSON.parse(e[10])):undefined})
  for(const e of estados)assert.deepEqual(e,estados[0])
 }
}
