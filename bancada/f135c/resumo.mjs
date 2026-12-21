import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const linhas=process.argv.slice(2).flatMap(f=>readFileSync(f,'utf8').trim().split('\n').map(x=>JSON.parse(x)))
const mediana=lista=>lista.toSorted((a,b)=>a-b)[Math.floor(lista.length/2)]
for (const grupo of Object.values(Object.groupBy(linhas,l=>[l.modo,l.perfil,l.pista,l.atraso].join('/')))) {
  const {modo,perfil,pista}=grupo[0]
  console.log('atraso',grupo[0].atraso,'maior lote',Math.max(0,...grupo.flatMap(l=>l.lotes)),'pendentes',grupo.filter(l=>!l.pronta).length)
  const cargas=grupo.map(l=>l.load1)
  console.log(modo,perfil,pista,'load1',Math.min(...cargas),mediana(cargas),Math.max(...cargas))
  if (modo==='ganho') {
    assert.equal(grupo.length,21)
    for (const op of ['abrir','girar','historico','testar']) {
      const trios=[]
      for(let i=1;i<=7;i++) {
        const trio=grupo.filter(l=>l.i===i)
        assert.deepEqual(trio.map(l=>l.versao),i%2?['A','B',"A'"]:["A'",'B','A'])
        const [a,b,ap]=trio.map(l=>l.ms[op])
        const m=(a+ap)/2
        trios.push({m,b,delta:b-m,ganho:100*(m-b)/m,ruido:100*Math.abs(a-ap)/m})
      }
      console.log(op,...['m','b','delta','ganho','ruido'].map(k=>mediana(trios.map(t=>t[k])).toFixed(2)))
    }
  } else if (modo==='imagem') {
    const v=grupo.filter(l=>l.versao==='V'), b=grupo.filter(l=>l.versao==='B')
    assert(v.length>=5 && b.length>=5)
    for(const k of ['editor','simples','tresD']) {
      const hashes=new Set(v.map(l=>l.hashes[k]))
      assert(b.every(l=>l.hashes[k] && hashes.has(l.hashes[k])),pista+' '+perfil+' '+k)
      console.log(k,hashes.size,'variantes',b.length,'iguais')
    }
  } else {
    assert.deepEqual(grupo.map(l=>l.versao),['V','B','VW','BW'])
    assert(grupo.every(l=>l.corrida.passos===3600 && l.corrida.assinatura===grupo[0].corrida.assinatura))
    console.log(grupo[0].corrida.assinatura)
  }
}
