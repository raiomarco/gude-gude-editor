// Projeção em pixels físicos pela transformação de desenharQuadro.
import {readFileSync} from 'node:fs';
import {montarPista,PISTAS_OFICIAIS} from '/tmp/gude-f98b-aux/serie/base/blocos.js';
const ref=JSON.parse(readFileSync('/tmp/gude-f98b-aux/5482f003.json'));
const {cam}=ref.estados[0],{w,h,dpr}=ref.caso;
const {pista}=montarPista(PISTAS_OFICIAIS.cima4,{quantas:1000});
for(const [tipo,itens] of [['funil',pista.funis],['rotor',pista.rotores]]){
  for(const {bloco,centro,raio} of itens){
    if(!centro) continue;
    const [u,v]=centro;
    console.log(JSON.stringify({tipo,bloco,x:dpr*(w/2+(u-cam.x)*cam.zoom),y:dpr*(h/2+(v-cam.y)*cam.zoom),raio:raio*dpr*cam.zoom}));
  }
}
