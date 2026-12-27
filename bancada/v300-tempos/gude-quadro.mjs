// O mesmo movimento do ponteiro e o quadro em que o editor aplica a montagem.
// A escolha inicial das peças não entra no relógio.
export const arrasto=`
window.arrastar=(n,encaixe)=>{
  const livres=rascunho.blocos.filter(b=>! /^(comeco|final|arco|portal|botao|porta)/.test(b.tipo)&&!BLOCOS[b.tipo].semGiro);
  const grupo=livres.filter((_,i)=>i%2===0).slice(0,n);
  if(grupo.length!==n)throw Error("grupo");
  const b=grupo[0], c=infoDe(b.id).caixa, r=tela.getBoundingClientRect();
  cam.zoom=.45;cam.x=(c.x1+c.x2)/2;cam.y=(c.y1+c.y2)/2;
  marcados=new Set(grupo.map(b=>b.id));
  const sx=r.width/2,sy=r.height/2;
  comecarAMover(b.id,...paraMundo(sx,sy),true);
  $("ed-ima").checked=true;
  const mover=i=>{
    const dx=(encaixe?6:130)+i;
    tela.dispatchEvent(new PointerEvent("pointermove",{clientX:r.left+sx+dx,clientY:r.top+sy+2,pointerType:"mouse",buttons:1}));
    if(!montagemPendente)throw Error("sem movimento");
    quadro(performance.now());
    return Number(arraste.encaixou);
  };
  mover(0);
  let comIma=0;
  const a=performance.now();
  for(let i=1;i<=3;i++)comIma+=mover(i);
  return {tempo:(performance.now()-a)/3,comIma};
};
`;
export function quadro({pr,def}){
  const r={};
  for(const n of pr==="arrasto-reuso"?[1,20]:def.nome==="Circuito Espacial"?[1]:[1,20,50]){
    ed.abrirDefinicao(def);
    const {tempo,comIma}=arrastar(n,pr==="ima-grade");
    r["quadro"+n]=tempo;r["encaixou"+n]=comIma;
  }
  return r;
}
