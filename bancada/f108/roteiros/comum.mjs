import {readFileSync, readdirSync} from 'node:fs';
import {pistas} from './pistas.mjs';
export const t=process.argv[2], ler=(lado,arq)=>readFileSync(t+'/'+lado+'/'+arq+'.js','utf8');
export const B=await import(t+'/base/blocos.js');
const {definicaoDaPista}=await import(t+'/bancada295/bancada/pista.mjs');
export const ids=[...Object.keys(B.PISTAS_OFICIAIS),...readdirSync(t+'/bancada295/bancada/pistas-estresse').filter(x=>x.endsWith('.json')).map(x=>x.slice(0,-5))];
export const defs=Object.fromEntries([...ids,'botao-e-porta','portal-e-encontro','pecas-v25','funil-com-pinos','bumper-e-caixa'].map(id=>[id,definicaoDaPista(B,id)]));
defs.ligacao=pistas(B)[0];
export function fonte(lado,tipo) {
  if(tipo==='zoom') {
    const s=ler(lado,'externo');
    return s.slice(s.indexOf('function zoomDaPistaToda'),s.indexOf('// A engrenagem do TESTE'))+
      '\nreturn {zoomDaPistaToda,verPistaToda,zoomMinimoDoTeste,caixa:typeof caixaDoChao==="function"?caixaDoChao:null};';
  }
  const s=ler(lado,'editor');
  return 'const blocoPorId=id=>rascunho.blocos.find(b=>b.id===id), ehBotao=b=>!!b&&b.tipo==="botao", ehPorta=b=>!!b&&b.tipo==="porta";\n'+
    s.slice(s.indexOf(lado==='hover'?'const indicesDoMouse':'function blocoEm('),s.indexOf('// As ALÇAS (como no Photoshop)'))+'\nreturn blocoEm;';
}
export function montarFuncao(tipo,src,analise,rascunho,B) {
  const cam={zoom:.35},teste={pista:analise.pista,cam}, ouvintes={};
  const tela={addEventListener:(id,f)=>ouvintes[id]=f,setPointerCapture(){}};
  const barra=globalThis.document?.body??{getBoundingClientRect:()=>({bottom:45.875})};
  const fn=tipo==='zoom'?new Function('teste','$','tela',src)(teste,()=>barra,tela):
    new Function('analise','rascunho','cam','dentroDoPoligono',src)(analise,rascunho,cam,B.dentroDoPoligono);
  return {cam,fn,teste,ouvintes};
}
