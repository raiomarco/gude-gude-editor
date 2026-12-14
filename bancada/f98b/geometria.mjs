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
const caro=JSON.parse(readFileSync('/tmp/gude-f98b-aux/serie/bancada/pistas-estresse/tudo-caro.json'));
const {pista:tc}=montarPista(caro,{quantas:1000});
const refTC=JSON.parse(readFileSync('/tmp/gude-f98b-aux/64c88674.json'));
const olho=refTC.estados[1].cam;
for(const {bloco,centro:[u,v]} of tc.rotores){
  console.log(JSON.stringify({tipo:'rotorTC',bloco,x:1920+(u-olho.x)*olho.zoom*2,y:1080+(v-olho.y)*olho.zoom*2}));
}
