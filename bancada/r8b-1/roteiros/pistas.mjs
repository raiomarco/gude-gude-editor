export function pistas(B) {
  const pista = (nome,blocos) => ({nome, tema:"classico", jogo:"2.95", blocos});
  const grande = Array.from({length:200}, (_,i) =>
    B.blocoNovo(i===0?"comeco":i===199?"final":i%10===1?"ligacao":"reta",i+1,(i%20)*1400-14000,Math.floor(i/20)*1400,0));
  for (let i=1;i<200;i+=10) {
    B.encaixar(grande[i],"entrada",0,B.conexoesDoBloco(grande[i-1]).saida);
    B.encaixar(grande[i+1],"entrada",0,B.conexoesDoBloco(grande[i]).saida);
  }
  const sequencia = ["comeco_reto","reta","ligacao","ligacao","reta","ligacao","reta","final"]
    .map((tipo,i)=>B.blocoNovo(tipo,i+1,0,0,0));
  for (let i=1;i<sequencia.length;i++) B.encaixar(sequencia[i],"entrada",0,B.conexoesDoBloco(sequencia[i-1]).saida);
  return [
    pista("Grande",grande), pista("Cadeia",sequencia), pista("Inversa",[...sequencia].reverse()),
    pista("Mistura",[3,0,6,2,7,4,1,5].map(i=>sequencia[i])),
    pista("Fracionaria",sequencia.map(b=>({...b,x:b.x+0.125,y:b.y-0.375}))),
  ];
}
