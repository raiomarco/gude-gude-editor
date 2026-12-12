import {readFileSync} from "node:fs";
export function densa(n, curvas=109, toque=false) {
  const def=JSON.parse(readFileSync("bancada/pistas-teste/botao-e-porta.json"));
  def.jogo="2.95";
  def.blocos=def.blocos.slice(0,3);
  for(let i=0;i<curvas;i++) def.blocos.push({tipo:"curva",id:10+i,x:-11000+(i%12)*1800,y:2200+Math.floor(i/12)*1380,
    params:{raio:420,angulo:180,giro:0,corredor:160,lado:0}});
  for(let i=0;i<n;i++) def.blocos.push({tipo:"botao",id:200+i,x:1710+(i%8)*100,y:i===0||toque&&i%2===0?80+Math.floor(i/8)*0.5:-200-Math.floor(i/8)*140,
    params:{numero:1+i%9}});
  return def;
}
export const med=xs=>{const s=xs.toSorted((a,b)=>a-b);return (s[(s.length-1)>>1]+s[s.length>>1])/2};
